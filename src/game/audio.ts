import { WeaponId } from './types';

export const CAR_RADIO_STATIONS = [
  'OFF',
  '87.9 ZONE 6 FM',
  '94.5 EASTSIDE PHONK',
  '101.3 PEACHTREE LO-FI',
  'APD SCANNER 10-4',
] as const;

export type CarRadioStation = (typeof CAR_RADIO_STATIONS)[number];

/**
 * Procedural Web Audio sound engine for Zone 6: ATL Trenches.
 * Studio-mastered signal chain designed for punchy, realistic firearms with zero speaker breakup:
 *  - Separate clean sub-bass punch and warm-saturated midrange bark (prevents intermodulation / "blown speaker" rattle)
 *  - 2ms anti-click attack ramps on every transient (eliminates digital DC pops on rapid-fire bursts)
 *  - Subsonic DC blocker (38Hz HPF) + gentle high-frequency air smoother (12.5kHz LPF)
 *  - Transparent bus compressor + smooth tanh safety ceiling clamped below 0.88 (-1.1 dBFS)
 *  - Smart polyphony & NPC gunfire throttling to prevent overlapping voice clipping during big shootouts
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private warmSatCurve: Float32Array<ArrayBuffer> | null = null;
  private punchSatCurve: Float32Array<ArrayBuffer> | null = null;
  private ceilingCurve: Float32Array<ArrayBuffer> | null = null;

  private lastSwitchShotTime = 0;
  private switchBurstCount = 0;
  private lastArpShotTime = 0;
  private arpBurstCount = 0;
  private lastDracoShotTime = 0;
  private dracoBurstCount = 0;
  private lastNpcShotTime = 0;

  private muted = false;
  private sfxBus: GainNode | null = null;
  private dcBlocker: BiquadFilterNode | null = null;
  private airSmoother: BiquadFilterNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private safetyClipper: WaveShaperNode | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientStarted = false;

  // Continuous player vehicle engine & tire screech synthesizer
  private engineActive = false;
  private engineIsTruck = false;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private screechSrc: AudioBufferSourceNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private lastCrashSoundTime = 0;

  // Procedural ATL Car Radio sequencer
  private radioGain: GainNode | null = null;
  private radioTimer: number | null = null;
  private radioStep = 0;
  private radioStationIdx = 0;

  // Spatialized Grape St. Recording Studio 142 BPM Trap Beat & Living City Ambience
  private studioBeatAcc = 0;
  private studioBeatStep = 0;
  private cityLifeTimer = 14.0;

  // Interactive Burner Phone Snippets Beat Player (3 Atlanta Studio Tracks)
  private phoneBeatTimer: number | null = null;
  private phoneBeatStep = 0;
  private phoneBeatTrack = 0;
  private phoneBeatPlaying = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Pre-compute smooth analog tanh saturation curves (zero harsh square-wave aliasing)
      this.warmSatCurve = this.makeTanhCurve(2.2, 0.92);
      this.punchSatCurve = this.makeTanhCurve(3.1, 0.92);
      // Master safety ceiling: linear up to ~0.55, silky soft-rounding above, never exceeds ±0.88
      this.ceilingCurve = this.makeCeilingCurve(0.88);

      // Master bus chain:
      // sfxBus -> 38Hz HPF (removes speaker-rattling DC/subsonic) -> 12.5kHz LPF (tames Nyquist fizz)
      // -> DynamicsCompressor (glues rapid fire & gunfights) -> tanh safety ceiling -> masterGain -> destination
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.85;

      this.dcBlocker = this.ctx.createBiquadFilter();
      this.dcBlocker.type = 'highpass';
      this.dcBlocker.frequency.value = 38;
      this.dcBlocker.Q.value = 0.707;

      this.airSmoother = this.ctx.createBiquadFilter();
      this.airSmoother.type = 'lowpass';
      this.airSmoother.frequency.value = 12500;
      this.airSmoother.Q.value = 0.65;

      this.masterLimiter = this.ctx.createDynamicsCompressor();
      this.masterLimiter.threshold.value = -12;
      this.masterLimiter.knee.value = 10;
      this.masterLimiter.ratio.value = 12;
      this.masterLimiter.attack.value = 0.002;
      this.masterLimiter.release.value = 0.075;

      // 0.5x pre-scale lets the WaveShaper [-1, 1] table smoothly soft-clip up to ±2.0 (+6dB) overshoot
      const preCeilingGain = this.ctx.createGain();
      preCeilingGain.gain.value = 0.5;

      this.safetyClipper = this.ctx.createWaveShaper();
      this.safetyClipper.curve = this.ceilingCurve;
      this.safetyClipper.oversample = '4x';

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;

      this.sfxBus.connect(this.dcBlocker);
      this.dcBlocker.connect(this.airSmoother);
      this.airSmoother.connect(this.masterLimiter);
      this.masterLimiter.connect(preCeilingGain);
      preCeilingGain.connect(this.safetyClipper);
      this.safetyClipper.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted && this.ctx && this.sfxBus) {
      this.startCityAmbience();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.03);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Smooth analog tanh saturator for thick, musical firearm punch without square-wave breakup. */
  private makeTanhCurve(drive: number, ceiling: number): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const norm = Math.tanh(drive);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = (Math.tanh(x * drive) / norm) * ceiling;
    }
    return curve;
  }

  /** Transparent soft-knee brickwall ceiling covering up to ±2.0 (+6dB) pre-scaled input without hard clipping. */
  private makeCeilingCurve(ceiling: number): Float32Array<ArrayBuffer> {
    const samples = 2048;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      const u = x * 2; // Compensate for 0.5x preCeilingGain -> exact 1:1 unity gain at normal levels
      curve[i] = ceiling * Math.tanh(u / ceiling);
    }
    return curve;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Gentle DC-removed white noise (simple 1-pole HPF at generation time prevents subsonic thumps)
    let prevIn = 0;
    let prevOut = 0;
    const r = 0.995;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      const hp = white - prevIn + r * prevOut;
      prevIn = white;
      prevOut = hp;
      data[i] = Math.max(-0.95, Math.min(0.95, hp * 0.78));
    }
    return buffer;
  }

  private startCityAmbience(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    this.ambientStarted = true;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 165;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.04;

      src.connect(lowpass);
      lowpass.connect(this.ambientGain);
      this.ambientGain.connect(this.sfxBus);
      src.start();
    } catch {
      // Ignore audio startup failure
    }
  }

  public playGunshot(weaponId: WeaponId, distance = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    // Throttle overlapping NPC shots so big gang shootouts stay crisp and never overload speakers
    if (distance > 1.5) {
      if (now - this.lastNpcShotTime < 0.032) {
        return;
      }
      this.lastNpcShotTime = now;
    }

    const falloffRate =
      weaponId === 'draco'
        ? 0.038
        : weaponId === 'arp'
        ? 0.04
        : weaponId === 'shotgun'
        ? 0.045
        : 0.048;
    const attenuation = distance <= 2 ? 1 : Math.max(0.05, 1 / (1 + distance * falloffRate));
    if (attenuation < 0.055) return;

    const out = this.ctx.createGain();
    out.connect(this.sfxBus);

    if (weaponId === 'draco') {
      // MICRO DRACO 7.62 — HEAVY SHORT-BARREL 7.62x39 BARK (CLEAN SUB + WARM-SATURATED BARK)
      const sinceLast = now - this.lastDracoShotTime;
      this.dracoBurstCount = sinceLast < 0.14 ? this.dracoBurstCount + 1 : 0;
      this.lastDracoShotTime = now;

      const burstScale = this.dracoBurstCount > 0 ? 0.86 : 1.0;
      out.gain.value = attenuation * (distance > 1 ? 0.56 : 0.74) * burstScale;
      const jitter = 0.96 + Math.random() * 0.08;

      const barkShaper = this.ctx.createWaveShaper();
      if (this.punchSatCurve) barkShaper.curve = this.punchSatCurve;
      barkShaper.oversample = '2x';
      barkShaper.connect(out);

      // 1. Clean 52-160Hz chest-thumping muzzle concussion (routed directly to out -> ZERO IMD rattle)
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(160 * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(58, now + 0.046);
      sub.frequency.exponentialRampToValueAtTime(44, now + 0.11);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.68, now + 0.0025);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      sub.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.13);

      // 2. Warm-saturated 350-1600Hz short-barrel 7.62x39 AK muzzle bark
      const bark = this.ctx.createBufferSource();
      bark.buffer = this.noiseBuffer;
      const barkFilter = this.ctx.createBiquadFilter();
      barkFilter.type = 'bandpass';
      barkFilter.frequency.setValueAtTime((distance > 18 ? 640 : 920) * jitter, now);
      barkFilter.Q.value = 0.78;
      const barkGain = this.ctx.createGain();
      barkGain.gain.setValueAtTime(0.0001, now);
      barkGain.gain.linearRampToValueAtTime(0.76, now + 0.002);
      barkGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);
      bark.connect(barkFilter);
      barkFilter.connect(barkGain);
      barkGain.connect(barkShaper);
      bark.start(now, Math.random() * 0.7, 0.145);

      // 3. Crisp 2.6-4.5kHz unburnt-powder muzzle crack
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const crackFilter = this.ctx.createBiquadFilter();
      crackFilter.type = 'bandpass';
      crackFilter.frequency.setValueAtTime((distance > 20 ? 1750 : 2950) * jitter, now);
      crackFilter.Q.value = 1.15;
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.linearRampToValueAtTime(distance > 15 ? 0.24 : 0.48, now + 0.0018);
      crackGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);
      crack.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(out);
      crack.start(now, Math.random() * 0.7, 0.072);

      // 4. Stamped-steel AK bolt carrier metallic snap (close range)
      if (distance < 6) {
        const clank = this.ctx.createOscillator();
        const clankGain = this.ctx.createGain();
        clank.type = 'triangle';
        clank.frequency.setValueAtTime(1540 * jitter, now + 0.012);
        clank.frequency.exponentialRampToValueAtTime(590, now + 0.042);
        clankGain.gain.setValueAtTime(0.0001, now + 0.012);
        clankGain.gain.linearRampToValueAtTime(0.11, now + 0.014);
        clankGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.046);
        clank.connect(clankGain);
        clankGain.connect(out);
        clank.start(now + 0.012);
        clank.stop(now + 0.05);
      }

      // 5. Tight 42ms residential house-wall slapback echo (throttled on rapid dumps)
      if (this.dracoBurstCount === 0 || this.dracoBurstCount % 2 === 0) {
        const echo = this.ctx.createBufferSource();
        echo.buffer = this.noiseBuffer;
        const echoBp = this.ctx.createBiquadFilter();
        echoBp.type = 'bandpass';
        echoBp.frequency.value = 500;
        echoBp.Q.value = 0.72;
        const echoGain = this.ctx.createGain();
        const echoPeak = this.dracoBurstCount === 0 ? 0.24 : 0.16;
        echoGain.gain.setValueAtTime(0.0001, now + 0.042);
        echoGain.gain.linearRampToValueAtTime(echoPeak, now + 0.068);
        echoGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
        echo.connect(echoBp);
        echoBp.connect(echoGain);
        echoGain.connect(out);
        echo.start(now + 0.042, Math.random() * 0.6, 0.39);
      }
      return;
    }

    if (weaponId === 'glock_switch') {
      // GLOCK 19 GEN 5 SWITCH — CRISP 1,350 RPM FULL-AUTO 9MM "BRRRRRRT" (ZERO SPEAKER BREAKUP)
      const sinceLast = now - this.lastSwitchShotTime;
      this.switchBurstCount = sinceLast < 0.12 ? this.switchBurstCount + 1 : 0;
      this.lastSwitchShotTime = now;

      // Slight level tuck during sustained 22.5 RPS bursts keeps every round crisp and non-clipping
      const burstScale = this.switchBurstCount > 0 ? 0.82 : 1.0;
      out.gain.value = attenuation * (distance > 1 ? 0.52 : 0.72) * burstScale;
      const jitter = 0.95 + Math.random() * 0.1;

      const barkShaper = this.ctx.createWaveShaper();
      if (this.punchSatCurve) barkShaper.curve = this.punchSatCurve;
      barkShaper.oversample = '2x';
      barkShaper.connect(out);

      // 1. Tight 9mm chamber pressure thump (clean triangle routed directly -> snappy, zero speaker buzz)
      const punch = this.ctx.createOscillator();
      const punchGain = this.ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(235 * jitter, now);
      punch.frequency.exponentialRampToValueAtTime(76, now + 0.02);
      punch.frequency.exponentialRampToValueAtTime(52, now + 0.042);
      punchGain.gain.setValueAtTime(0.0001, now);
      punchGain.gain.linearRampToValueAtTime(0.62, now + 0.002);
      punchGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.046);
      punch.connect(punchGain);
      punchGain.connect(out);
      punch.start(now);
      punch.stop(now + 0.05);

      // 2. Warm-saturated wideband 9mm muzzle bark (signature rapid "BRRRRRRT" zipper body)
      const bark = this.ctx.createBufferSource();
      bark.buffer = this.noiseBuffer;
      const barkBp = this.ctx.createBiquadFilter();
      barkBp.type = 'bandpass';
      barkBp.frequency.setValueAtTime((distance > 18 ? 760 : 1180) * jitter, now);
      barkBp.Q.value = 0.72;
      const barkGain = this.ctx.createGain();
      barkGain.gain.setValueAtTime(0.0001, now);
      barkGain.gain.linearRampToValueAtTime(0.78, now + 0.0018);
      barkGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.054);
      bark.connect(barkBp);
      barkBp.connect(barkGain);
      barkGain.connect(barkShaper);
      bark.start(now, Math.random() * 0.75, 0.062);

      // 3. Sharp high-pressure 9mm supersonic snap (28ms transient separates every round cleanly)
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const crackBp = this.ctx.createBiquadFilter();
      crackBp.type = 'bandpass';
      crackBp.frequency.setValueAtTime((distance > 20 ? 1950 : 3450) * jitter, now);
      crackBp.Q.value = 1.15;
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.linearRampToValueAtTime(distance > 16 ? 0.28 : 0.56, now + 0.0015);
      crackGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.03);
      crack.connect(crackBp);
      crackBp.connect(crackGain);
      crackGain.connect(out);
      crack.start(now, Math.random() * 0.75, 0.036);

      // 4. Mechanical Gen 5 steel slide clack + polymer frame knock (smooth filtered oscillators)
      if (distance < 6) {
        const slide = this.ctx.createOscillator();
        const slideGain = this.ctx.createGain();
        slide.type = 'triangle';
        slide.frequency.setValueAtTime(2850 * jitter, now + 0.008);
        slide.frequency.exponentialRampToValueAtTime(1280, now + 0.023);
        slideGain.gain.setValueAtTime(0.0001, now + 0.008);
        slideGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
        slideGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.025);
        slide.connect(slideGain);
        slideGain.connect(out);
        slide.start(now + 0.008);
        slide.stop(now + 0.028);

        const frame = this.ctx.createOscillator();
        const frameGain = this.ctx.createGain();
        frame.type = 'triangle';
        frame.frequency.setValueAtTime(840 * jitter, now + 0.005);
        frame.frequency.exponentialRampToValueAtTime(340, now + 0.018);
        frameGain.gain.setValueAtTime(0.0001, now + 0.005);
        frameGain.gain.linearRampToValueAtTime(0.11, now + 0.007);
        frameGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02);
        frame.connect(frameGain);
        frameGain.connect(out);
        frame.start(now + 0.005);
        frame.stop(now + 0.023);
      }

      // 5. Outdoor block slapback echo (throttled cleanly during mag dumps)
      if (this.switchBurstCount === 0 || this.switchBurstCount % 4 === 0) {
        const echo = this.ctx.createBufferSource();
        echo.buffer = this.noiseBuffer;
        const echoBp = this.ctx.createBiquadFilter();
        echoBp.type = 'bandpass';
        echoBp.frequency.value = 620;
        echoBp.Q.value = 0.75;
        const echoGain = this.ctx.createGain();
        const echoLevel = this.switchBurstCount === 0 ? 0.22 : 0.14;
        echoGain.gain.setValueAtTime(0.0001, now + 0.036);
        echoGain.gain.linearRampToValueAtTime(echoLevel, now + 0.058);
        echoGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
        echo.connect(echoBp);
        echoBp.connect(echoGain);
        echoGain.connect(out);
        echo.start(now + 0.036, Math.random() * 0.6, 0.31);
      }
      return;
    }

    if (weaponId === 'arp') {
      // AR-P 5.56 / AR-15 — CRISP HIGH-PRESSURE 5.56 RIFLE CRACK, CONCUSSIVE THUMP & BCG CLACK
      const sinceLast = now - this.lastArpShotTime;
      this.arpBurstCount = sinceLast < 0.18 ? this.arpBurstCount + 1 : 0;
      this.lastArpShotTime = now;

      const burstScale = this.arpBurstCount > 0 ? 0.86 : 1.0;
      out.gain.value = attenuation * (distance > 1 ? 0.56 : 0.74) * burstScale;
      const jitter = 0.96 + Math.random() * 0.08;

      const blastShaper = this.ctx.createWaveShaper();
      if (this.warmSatCurve) blastShaper.curve = this.warmSatCurve;
      blastShaper.oversample = '2x';
      blastShaper.connect(out);

      // 1. Clean high-pressure 5.56 short-barrel concussive thump (separate from waveshaper -> zero rattle)
      const thump = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(190 * jitter, now);
      thump.frequency.exponentialRampToValueAtTime(64, now + 0.026);
      thump.frequency.exponentialRampToValueAtTime(46, now + 0.072);
      thumpGain.gain.setValueAtTime(0.0001, now);
      thumpGain.gain.linearRampToValueAtTime(0.64, now + 0.002);
      thumpGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      thump.connect(thumpGain);
      thumpGain.connect(out);
      thump.start(now);
      thump.stop(now + 0.086);

      // 2. Dense warm-saturated 5.56 rifle muzzle report body
      const blast = this.ctx.createBufferSource();
      blast.buffer = this.noiseBuffer;
      const blastBp = this.ctx.createBiquadFilter();
      blastBp.type = 'bandpass';
      blastBp.frequency.setValueAtTime((distance > 20 ? 720 : 1080) * jitter, now);
      blastBp.Q.value = 0.68;
      const blastGain = this.ctx.createGain();
      blastGain.gain.setValueAtTime(0.0001, now);
      blastGain.gain.linearRampToValueAtTime(0.76, now + 0.002);
      blastGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.125);
      blast.connect(blastBp);
      blastBp.connect(blastGain);
      blastGain.connect(blastShaper);
      blast.start(now, Math.random() * 0.7, 0.138);

      // 3. Signature AR-15 supersonic 5.56 whip-crack ("KRAK!!" razor transient at 3.1-4.6kHz)
      const whip = this.ctx.createBufferSource();
      whip.buffer = this.noiseBuffer;
      const whipBp = this.ctx.createBiquadFilter();
      whipBp.type = 'bandpass';
      whipBp.frequency.setValueAtTime((distance > 22 ? 2050 : 3450) * jitter, now);
      whipBp.Q.value = 1.0;
      const whipGain = this.ctx.createGain();
      whipGain.gain.setValueAtTime(0.0001, now);
      whipGain.gain.linearRampToValueAtTime(distance > 18 ? 0.34 : 0.64, now + 0.0016);
      whipGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);
      whip.connect(whipBp);
      whipBp.connect(whipGain);
      whipGain.connect(out);
      whip.start(now, Math.random() * 0.7, 0.06);

      // 4. Mechanical AR-15 Bolt-Carrier Group (BCG) clack + subtle buffer spring hum
      if (distance < 6) {
        const bcg = this.ctx.createOscillator();
        const bcgGain = this.ctx.createGain();
        bcg.type = 'triangle';
        bcg.frequency.setValueAtTime(2550 * jitter, now + 0.01);
        bcg.frequency.exponentialRampToValueAtTime(1120, now + 0.032);
        bcgGain.gain.setValueAtTime(0.0001, now + 0.01);
        bcgGain.gain.linearRampToValueAtTime(0.13, now + 0.012);
        bcgGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
        bcg.connect(bcgGain);
        bcgGain.connect(out);
        bcg.start(now + 0.01);
        bcg.stop(now + 0.038);

        const spring = this.ctx.createOscillator();
        const springGain = this.ctx.createGain();
        spring.type = 'sine';
        spring.frequency.setValueAtTime(640 * jitter, now + 0.016);
        spring.frequency.exponentialRampToValueAtTime(520, now + 0.095);
        springGain.gain.setValueAtTime(0.0001, now + 0.016);
        springGain.gain.linearRampToValueAtTime(0.032, now + 0.02);
        springGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
        spring.connect(springGain);
        springGain.connect(out);
        spring.start(now + 0.016);
        spring.stop(now + 0.11);
      }

      // 5. Rolling outdoor 5.56 rifle slapback & street echo
      if (this.arpBurstCount === 0 || this.arpBurstCount % 3 === 0) {
        const echo = this.ctx.createBufferSource();
        echo.buffer = this.noiseBuffer;
        const echoBp = this.ctx.createBiquadFilter();
        echoBp.type = 'bandpass';
        echoBp.frequency.value = 670;
        echoBp.Q.value = 0.72;
        const echoGain = this.ctx.createGain();
        const echoPeak = this.arpBurstCount === 0 ? 0.26 : 0.16;
        echoGain.gain.setValueAtTime(0.0001, now + 0.044);
        echoGain.gain.linearRampToValueAtTime(echoPeak, now + 0.072);
        echoGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
        echo.connect(echoBp);
        echoBp.connect(echoGain);
        echoGain.connect(out);
        echo.start(now + 0.044, Math.random() * 0.6, 0.43);
      }
      return;
    }

    // MOSSBERG 500 PUMP — DEEP 12-GAUGE CANNON BOOM + CHICK-CHACK PUMP RACK
    out.gain.value = attenuation * (distance > 1 ? 0.54 : 0.76);

    const blastShaper = this.ctx.createWaveShaper();
    if (this.warmSatCurve) blastShaper.curve = this.warmSatCurve;
    blastShaper.oversample = '2x';
    blastShaper.connect(out);

    // Clean deep 12-gauge cannon punch (kept above 42Hz so small speakers stay tight & clean)
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(128, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.linearRampToValueAtTime(0.74, now + 0.003);
    boomGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    boom.connect(boomGain);
    boomGain.connect(out);
    boom.start(now);
    boom.stop(now + 0.3);

    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(distance > 16 ? 760 : 1220, now);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.76, now + 0.0025);
    bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
    blast.connect(lp);
    lp.connect(bGain);
    bGain.connect(blastShaper);
    blast.start(now, Math.random() * 0.6, 0.4);

    // Delayed iconic "chick-chack" pump action for player
    if (distance < 3) {
      this.playPumpRack(now + 0.26);
    }
  }

  private playPumpRack(startAt: number): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    for (const [offset, freq] of [
      [0, 1450],
      [0.11, 1850],
    ] as [number, number][]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, startAt + offset);
      g.gain.linearRampToValueAtTime(0.22, startAt + offset + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, startAt + offset + 0.065);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      src.start(startAt + offset, Math.random() * 0.5, 0.075);
    }
  }

  public playHitmarker(headshot: boolean, kill: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = headshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(headshot ? 1620 : 920, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 2350 : 480, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(headshot ? 0.26 : 0.2, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.085);

    if (kill) {
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(headshot ? 900 : 640, now + 0.03);
      osc2.frequency.exponentialRampToValueAtTime(headshot ? 1750 : 1280, now + 0.15);
      gain2.gain.setValueAtTime(0.0001, now + 0.03);
      gain2.gain.linearRampToValueAtTime(0.2, now + 0.033);
      gain2.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      osc2.connect(gain2);
      gain2.connect(this.sfxBus);
      osc2.start(now + 0.03);
      osc2.stop(now + 0.19);
    }
  }

  public playReload(stage: 'start' | 'end'): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const playClick = (offset: number, freqStart: number, freqEnd: number, vol: number) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + offset + 0.04);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    };

    if (stage === 'start') {
      playClick(0, 420, 180, 0.16);
      playClick(0.11, 260, 140, 0.13);
    } else {
      playClick(0, 320, 560, 0.16);
      playClick(0.1, 680, 380, 0.2);
    }
  }

  public playHolster(holstering: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(holstering ? 700 : 1200, now);
    bp.frequency.exponentialRampToValueAtTime(holstering ? 350 : 1850, now + 0.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random() * 0.5, 0.13);
  }

  public playDistantSiren(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;

    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(840, now + 0.65);
    osc.frequency.linearRampToValueAtTime(520, now + 1.35);

    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.25);
    g.gain.linearRampToValueAtTime(0.04, now + 1.0);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  public playEmptyClick(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.03);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playFootstep(sprint: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = sprint ? 340 : 250;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(sprint ? 0.095 : 0.055, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now, Math.random() * 0.8, 0.08);
  }

  public playDiveVault(isFence = false): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 1. Cloth/jacket air whoosh
    const whoosh = this.ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isFence ? 540 : 420, now);
    bp.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.34);
    bp.Q.value = 1.2;
    const wGain = this.ctx.createGain();
    wGain.gain.setValueAtTime(0.0008, now);
    wGain.gain.linearRampToValueAtTime(0.22, now + 0.09);
    wGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    whoosh.connect(bp);
    bp.connect(wGain);
    wGain.connect(this.sfxBus);
    whoosh.start(now, Math.random() * 0.5, 0.38);

    // 2. Iron fence hand-slap metallic clink if vaulting fence
    if (isFence) {
      const clink = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      clink.type = 'triangle';
      clink.frequency.setValueAtTime(840, now + 0.04);
      clink.frequency.exponentialRampToValueAtTime(360, now + 0.12);
      cGain.gain.setValueAtTime(0.0001, now + 0.04);
      cGain.gain.linearRampToValueAtTime(0.13, now + 0.043);
      cGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      clink.connect(cGain);
      cGain.connect(this.sfxBus);
      clink.start(now + 0.04);
      clink.stop(now + 0.15);
    }

    // 3. Athletic landing thud
    const land = this.ctx.createOscillator();
    const lGain = this.ctx.createGain();
    land.type = 'sine';
    land.frequency.setValueAtTime(110, now + 0.32);
    land.frequency.exponentialRampToValueAtTime(46, now + 0.44);
    lGain.gain.setValueAtTime(0.0001, now + 0.32);
    lGain.gain.linearRampToValueAtTime(0.2, now + 0.324);
    lGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    land.connect(lGain);
    lGain.connect(this.sfxBus);
    land.start(now + 0.32);
    land.stop(now + 0.48);
  }

  public playBushRustle(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650 + Math.random() * 500, now);
    bp.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.088, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random() * 0.7, 0.26);
  }

  public playPickup(kind: 'cash' | 'armor'): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const notes = kind === 'cash' ? [587, 880] : [440, 660];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.0001, now + i * 0.065);
      gain.gain.linearRampToValueAtTime(0.16, now + i * 0.065 + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.065 + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.15);
    });
  }

  public playRallySignal(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(510, now + 0.14);
    osc.frequency.linearRampToValueAtTime(440, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playDamageTaken(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.15);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playDriveByAlert(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 1. V8 Muscle Car Rev Rumble
    const rev = this.ctx.createOscillator();
    const revLp = this.ctx.createBiquadFilter();
    revLp.type = 'lowpass';
    revLp.frequency.value = 340;
    const revGain = this.ctx.createGain();
    rev.type = 'sawtooth';
    rev.frequency.setValueAtTime(62, now);
    rev.frequency.exponentialRampToValueAtTime(145, now + 0.42);
    rev.frequency.exponentialRampToValueAtTime(92, now + 0.95);
    revGain.gain.setValueAtTime(0.0008, now);
    revGain.gain.linearRampToValueAtTime(0.2, now + 0.12);
    revGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.0);
    rev.connect(revLp);
    revLp.connect(revGain);
    revGain.connect(this.sfxBus);
    rev.start(now);
    rev.stop(now + 1.05);

    // 2. Tire Screech on Asphalt
    const screech = this.ctx.createBufferSource();
    screech.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now + 0.08);
    bp.frequency.linearRampToValueAtTime(2150, now + 0.45);
    bp.Q.value = 7.5;
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.0008, now + 0.08);
    sGain.gain.linearRampToValueAtTime(0.14, now + 0.16);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
    screech.connect(bp);
    bp.connect(sGain);
    sGain.connect(this.sfxBus);
    screech.start(now + 0.08, Math.random() * 0.4, 0.58);

    // 3. Low Urban Car Horn Double-Tap
    for (const offset of [0.18, 0.36]) {
      const horn1 = this.ctx.createOscillator();
      const horn2 = this.ctx.createOscillator();
      const hGain = this.ctx.createGain();
      horn1.type = 'sawtooth';
      horn2.type = 'sawtooth';
      horn1.frequency.value = 311;
      horn2.frequency.value = 392;
      const hFilter = this.ctx.createBiquadFilter();
      hFilter.type = 'lowpass';
      hFilter.frequency.value = 950;
      hGain.gain.setValueAtTime(0.0001, now + offset);
      hGain.gain.linearRampToValueAtTime(0.08, now + offset + 0.005);
      hGain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.13);
      horn1.connect(hFilter);
      horn2.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(this.sfxBus);
      horn1.start(now + offset);
      horn2.start(now + offset);
      horn1.stop(now + offset + 0.14);
      horn2.stop(now + offset + 0.14);
    }
  }

  public playEventWarning(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    for (const [offset, freq] of [
      [0, 220],
      [0.14, 165],
    ] as [number, number][]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, now + offset + 0.18);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(0.16, now + offset + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.22);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    }
  }

  public playEventCleared(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.15, now + idx * 0.06 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.06 + 0.24);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.26);
    });
  }

  public playVehicleExplosion(distance = 12): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.16, 1 / (1 + distance * 0.026));

    const out = this.ctx.createGain();
    out.gain.value = atten * 0.78;
    out.connect(this.sfxBus);

    const blastShaper = this.ctx.createWaveShaper();
    if (this.warmSatCurve) blastShaper.curve = this.warmSatCurve;
    blastShaper.oversample = '2x';
    blastShaper.connect(out);

    // Clean sub-bass shockwave (routed directly to out -> deep punch without blowing out speakers)
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(40, now + 0.5);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.76, now + 0.004);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + 0.58);
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + 0.62);

    // Warm-saturated fireball roar
    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(880, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.88);
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.0001, now);
    bG.gain.linearRampToValueAtTime(0.78, now + 0.004);
    bG.gain.exponentialRampToValueAtTime(0.0008, now + 0.92);
    blast.connect(lp);
    lp.connect(bG);
    bG.connect(blastShaper);
    blast.start(now, Math.random() * 0.4, 0.96);
  }

  public playMeleeSwing(isShank: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isShank ? 2400 : 520, now);
    bp.frequency.exponentialRampToValueAtTime(isShank ? 980 : 190, now + (isShank ? 0.11 : 0.14));
    bp.Q.value = isShank ? 2.4 : 1.3;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isShank ? 0.22 : 0.2, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (isShank ? 0.12 : 0.15));

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random() * 0.6, 0.16);
  }

  public playMeleeHit(isShank: boolean, kill: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Punch body thump or sharp shank impact
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = isShank ? 'triangle' : 'sine';
    thud.frequency.setValueAtTime(isShank ? 220 : 145, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.09);
    thudG.gain.setValueAtTime(0.0001, now);
    thudG.gain.linearRampToValueAtTime(isShank ? 0.34 : 0.44, now + 0.003);
    thudG.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    thud.connect(thudG);
    thudG.connect(this.sfxBus);
    thud.start(now);
    thud.stop(now + 0.12);

    // Crisp slap / stab flesh transient
    const slap = this.ctx.createBufferSource();
    slap.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isShank ? 2900 : 1150, now);
    bp.Q.value = isShank ? 1.8 : 1.1;
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(isShank ? 0.36 : 0.28, now + 0.002);
    sG.gain.exponentialRampToValueAtTime(0.0008, now + (isShank ? 0.075 : 0.06));
    slap.connect(bp);
    bp.connect(sG);
    sG.connect(this.sfxBus);
    slap.start(now, Math.random() * 0.5, 0.09);

    if (kill) {
      this.playHitmarker(isShank, true);
    }
  }

  public playHandcuffs(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Metallic ratchet "chk-chk-chk-clack"
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2400 + i * 260, t);
      osc.frequency.exponentialRampToValueAtTime(1100, t + 0.025);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.032);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.036);
    }
  }

  public playCellDoorSlam(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Heavy iron slam boom
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(112, now);
    sub.frequency.exponentialRampToValueAtTime(40, now + 0.32);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.56, now + 0.004);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    sub.connect(subG);
    subG.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 0.38);

    // Metallic cage clatter & echoing hall tail
    const clang = this.ctx.createBufferSource();
    clang.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(780, now);
    bp.Q.value = 3.6;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(0.0001, now);
    cG.gain.linearRampToValueAtTime(0.32, now + 0.004);
    cG.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    clang.connect(bp);
    bp.connect(cG);
    cG.connect(this.sfxBus);
    clang.start(now, Math.random() * 0.5, 0.5);
  }

  public playPhoneChime(incoming = true): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = incoming ? [660, 880, 1174] : [520, 680];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playEatDrink(isDrink: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (isDrink) {
      // Crisp soda can hiss + gulp
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
      hiss.connect(hp);
      hp.connect(g);
      g.connect(this.sfxBus);
      hiss.start(now, Math.random() * 0.4, 0.24);
    } else {
      // Two warm crunch bites
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.14;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1150 + i * 240;
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxBus);
        src.start(t, Math.random() * 0.5, 0.09);
      }
    }
  }

  public playDapUp(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Crisp palm slap clap
    const slap = this.ctx.createBufferSource();
    slap.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    slap.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    slap.start(now, Math.random() * 0.4, 0.08);

    const bass = this.ctx.createOscillator();
    const bG = this.ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(165, now);
    bass.frequency.exponentialRampToValueAtTime(72, now + 0.06);
    bG.gain.setValueAtTime(0.0001, now);
    bG.gain.linearRampToValueAtTime(0.22, now + 0.003);
    bG.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
    bass.connect(bG);
    bG.connect(this.sfxBus);
    bass.start(now);
    bass.stop(now + 0.08);
  }

  public playRadioSquelch(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100;
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random() * 0.5, 0.14);

    const beep = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    beep.type = 'sine';
    beep.frequency.value = 1480;
    bg.gain.setValueAtTime(0.0001, now + 0.08);
    bg.gain.linearRampToValueAtTime(0.08, now + 0.084);
    bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
    beep.connect(bg);
    bg.connect(this.sfxBus);
    beep.start(now + 0.08);
    beep.stop(now + 0.16);
  }

  public playThunder(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(75, now + 1.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
    rumble.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    rumble.start(now, Math.random() * 0.2, 1.9);
  }

  public playFlashlightClick(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.025);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.03);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playKillConfirm(isHeadshot: boolean, multiKillLevel = 1): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitchBoost = 1 + Math.min(4, Math.max(0, multiKillLevel - 1)) * 0.11;

    // Tactile sub-thump body confirmation
    const thump = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(195 * pitchBoost, now);
    thump.frequency.exponentialRampToValueAtTime(64, now + 0.085);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.24, now + 0.003);
    tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);
    thump.connect(tGain);
    tGain.connect(this.sfxBus);
    thump.start(now);
    thump.stop(now + 0.1);

    // Crisp metallic double-harmonic kill ping (elevated bell harmonic on headshot or multi-kill!)
    const freqs = isHeadshot
      ? [1180 * pitchBoost, 1780 * pitchBoost]
      : [760 * pitchBoost, 1140 * pitchBoost];
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const start = now + idx * 0.032;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isHeadshot ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, start + 0.14);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(isHeadshot ? 0.16 : 0.12, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.16);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(start);
      osc.stop(start + 0.17);
    });
  }

  public playCarHorn(isTruck = false): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Deep air-horn chord for trucks, dual-tone American sedan horn for cars
    const freqs = isTruck ? [230, 290] : [400, 500];
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      lp.type = 'lowpass';
      lp.frequency.value = isTruck ? 950 : 1450;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isTruck ? 0.09 : 0.075, now + 0.018);
      g.gain.setValueAtTime(isTruck ? 0.085 : 0.07, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  }

  public playCarDoor(closing = true): void {
    if (this.muted || !this.ctx || !this.sfxBus || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Heavy metallic door thud + latch click
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(closing ? 132 : 95, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    thudG.gain.setValueAtTime(0.0001, now);
    thudG.gain.linearRampToValueAtTime(closing ? 0.22 : 0.14, now + 0.005);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thud.connect(thudG);
    thudG.connect(this.sfxBus);
    thud.start(now);
    thud.stop(now + 0.12);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = closing ? 1850 : 2400;
      bp.Q.value = 2.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now + 0.015);
      ng.gain.linearRampToValueAtTime(0.11, now + 0.022);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxBus);
      n.start(now + 0.015);
      n.stop(now + 0.085);
    }
  }

  public playVehicleCrash(intensity = 0.6): void {
    if (this.muted || !this.ctx || !this.sfxBus || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - this.lastCrashSoundTime < 0.16) return;
    this.lastCrashSoundTime = now;
    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Low structural bass impact
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.32 * clamped, now + 0.006);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    sub.connect(subG);
    subG.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 0.24);

    // Metallic crunch burst
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.24);
      bp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.28 * clamped, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxBus);
      n.start(now);
      n.stop(now + 0.28);
    }
  }

  public startVehicleEngine(isTruck = false): void {
    this.stopVehicleEngine();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    this.engineIsTruck = isTruck;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const baseHz = isTruck ? 42 : 54;
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseHz, now);
    osc2.frequency.setValueAtTime(baseHz * 2.01, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isTruck ? 210 : 280, now);
    filter.Q.value = 1.8;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(this.muted ? 0.0001 : 0.065, now + 0.18);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    osc1.start(now);
    osc2.start(now);

    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = filter;
    this.engineGain = gain;

    // Continuous subtle tire-screech voice (gain stays 0 unless drifting/hard braking)
    if (this.noiseBuffer) {
      const screech = this.ctx.createBufferSource();
      screech.buffer = this.noiseBuffer;
      screech.loop = true;
      const sf = this.ctx.createBiquadFilter();
      sf.type = 'bandpass';
      sf.frequency.setValueAtTime(1480, now);
      sf.Q.value = 9.5;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      screech.connect(sf);
      sf.connect(sg);
      sg.connect(this.sfxBus);
      screech.start(now);
      this.screechSrc = screech;
      this.screechFilter = sf;
      this.screechGain = sg;
    }

    this.engineActive = true;
  }

  public updateVehicleEngine(speedRatio: number, throttle: number, driftIntensity: number): void {
    if (!this.engineActive || !this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const absSpeed = Math.max(0, Math.min(1.25, Math.abs(speedRatio)));
    const absThrottle = Math.max(0, Math.min(1, Math.abs(throttle)));
    // Simulated multi-gear RPM modulation
    const gearSaw = (absSpeed * 3.6) % 1;
    const rpmNorm = Math.min(1, absSpeed * 0.65 + gearSaw * 0.25 + absThrottle * 0.22);
    const baseHz = this.engineIsTruck ? 40 : 52;
    const freq = baseHz + rpmNorm * (this.engineIsTruck ? 68 : 108);

    this.engineOsc1.frequency.setTargetAtTime(freq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(freq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(
      (this.engineIsTruck ? 180 : 240) + rpmNorm * (this.engineIsTruck ? 420 : 620),
      now,
      0.06
    );
    const targetVol = this.muted ? 0.0001 : 0.048 + absThrottle * 0.042 + absSpeed * 0.025;
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.07);

    if (this.screechGain && this.screechFilter) {
      const screechLevel = this.muted ? 0.0001 : Math.max(0.0001, Math.min(0.07, driftIntensity * 0.065));
      this.screechGain.gain.setTargetAtTime(screechLevel, now, 0.05);
      this.screechFilter.frequency.setTargetAtTime(1250 + absSpeed * 420, now, 0.06);
    }
  }

  public stopVehicleEngine(): void {
    this.engineActive = false;
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.screechSrc?.stop();
    } catch {
      // already stopped
    }
    this.engineOsc1?.disconnect();
    this.engineOsc2?.disconnect();
    this.engineFilter?.disconnect();
    this.engineGain?.disconnect();
    this.screechSrc?.disconnect();
    this.screechFilter?.disconnect();
    this.screechGain?.disconnect();
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.screechSrc = null;
    this.screechFilter = null;
    this.screechGain = null;
  }

  public playRadioStatic(): void {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random() * 0.6, 0.14);
  }

  public playDeploySwoop(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 1. GTA V signature camera-zoom sub drop
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.55);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.36, now + 0.025);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
    sub.connect(subG);
    subG.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 0.66);

    // 2. Descending aerial wind swoop into street arrival
    if (this.noiseBuffer) {
      const whoosh = this.ctx.createBufferSource();
      whoosh.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, now);
      bp.frequency.exponentialRampToValueAtTime(240, now + 0.92);
      bp.Q.value = 1.8;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.0001, now);
      wg.gain.linearRampToValueAtTime(0.22, now + 0.22);
      wg.gain.exponentialRampToValueAtTime(0.0008, now + 0.98);
      whoosh.connect(bp);
      bp.connect(wg);
      wg.connect(this.sfxBus);
      whoosh.start(now, Math.random() * 0.4, 1.02);
    }

    // 3. Tactile lock-in arrival punch at swoop end
    const land = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    land.type = 'triangle';
    land.frequency.setValueAtTime(98, now + 0.88);
    land.frequency.exponentialRampToValueAtTime(48, now + 1.08);
    lg.gain.setValueAtTime(0.0001, now + 0.88);
    lg.gain.linearRampToValueAtTime(0.26, now + 0.895);
    lg.gain.exponentialRampToValueAtTime(0.0008, now + 1.12);
    land.connect(lg);
    lg.connect(this.sfxBus);
    land.start(now + 0.88);
    land.stop(now + 1.14);
  }

  public playWastedDrop(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Cinematic sub-bass impact + ominous low-passed chord drop
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.95);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.linearRampToValueAtTime(0.46, now + 0.015);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
    sub.connect(subG);
    subG.connect(this.sfxBus);
    sub.start(now);
    sub.stop(now + 1.2);

    const chord = [110, 130.81, 164.81]; // dark A minor low brass pad
    for (const freq of chord) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.91, now + 1.45);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, now + 0.08);
      lp.frequency.exponentialRampToValueAtTime(140, now + 1.45);
      g.gain.setValueAtTime(0.0001, now + 0.08);
      g.gain.linearRampToValueAtTime(0.085, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + 0.08);
      osc.stop(now + 1.55);
    }
  }

  public playDistrictChime(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 493.88]; // E4 -> B4 warm urban fifth
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public setCarRadioStation(stationIndex: number, silent = false): void {
    const idx = ((stationIndex % CAR_RADIO_STATIONS.length) + CAR_RADIO_STATIONS.length) % CAR_RADIO_STATIONS.length;
    this.stopCarRadio();
    this.radioStationIdx = idx;
    if (!silent) {
      this.playRadioStatic();
    }
    if (idx === 0 || !this.ctx || !this.sfxBus) return;

    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.value = this.muted ? 0.0001 : 0.34;
    this.radioGain.connect(this.sfxBus);
    this.radioStep = 0;

    // Step duration per station genre (16th notes)
    const stepMs =
      idx === 1 ? 107 : // 87.9 ZONE 6 FM — 140 BPM ATL Trap
      idx === 2 ? 119 : // 94.5 EASTSIDE PHONK — 126 BPM Phonk
      idx === 3 ? 178 : // 101.3 PEACHTREE LO-FI — 84 BPM Midnight Lo-Fi
      620;              // APD SCANNER 10-4 — live dispatch pulse

    this.radioTimer = window.setInterval(() => {
      this.tickCarRadioStep();
    }, stepMs);
  }

  public stopCarRadio(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (this.radioGain) {
      try {
        this.radioGain.disconnect();
      } catch {
        // already disconnected
      }
      this.radioGain = null;
    }
  }

  private tickCarRadioStep(): void {
    if (this.muted || !this.ctx || !this.radioGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.015;
    const step = this.radioStep % 32;
    this.radioStep++;

    if (this.radioStationIdx === 1) {
      // 87.9 ZONE 6 FM — ATL 808 Trap Beat (E minor)
      // 808 Kick / Sub Bass pattern
      const bassNotes: Record<number, number> = {
        0: 41.2,   // E1
        6: 41.2,
        10: 48.99, // G1
        16: 41.2,
        22: 43.65, // F1
        26: 36.71, // D1
      };
      if (bassNotes[step] !== undefined) {
        const sub = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        sub.type = 'sine';
        const f = bassNotes[step];
        sub.frequency.setValueAtTime(f * 1.9, now);
        sub.frequency.exponentialRampToValueAtTime(f, now + 0.045);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.55, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        sub.connect(g);
        g.connect(this.radioGain);
        sub.start(now);
        sub.stop(now + 0.36);
      }

      // Snare / Clap on 4, 12, 20, 28
      if ((step === 4 || step === 12 || step === 20 || step === 28) && this.noiseBuffer) {
        const sn = this.ctx.createBufferSource();
        sn.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1950;
        bp.Q.value = 1.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.28, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
        sn.connect(bp);
        bp.connect(g);
        g.connect(this.radioGain);
        sn.start(now, Math.random() * 0.5, 0.12);
      }

      // Crisp trap hi-hats + 32nd roll on steps 14 & 30
      if (this.noiseBuffer && (step % 2 === 0 || step === 13 || step === 14 || step === 15 || step === 30)) {
        const hat = this.ctx.createBufferSource();
        hat.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7600;
        const g = this.ctx.createGain();
        const accent = step % 4 === 0 ? 0.11 : 0.065;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(accent, now + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
        hat.connect(hp);
        hp.connect(g);
        g.connect(this.radioGain);
        hat.start(now, Math.random() * 0.6, 0.045);
      }

      // Dark ATL bell plucks
      const bellMap: Record<number, number> = {
        0: 659.25, // E5
        3: 783.99, // G5
        8: 987.77, // B5
        12: 783.99,
        16: 659.25,
        19: 698.46, // F5
        24: 587.33, // D5
      };
      if (bellMap[step] !== undefined) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bellMap[step], now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        osc.connect(g);
        g.connect(this.radioGain);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } else if (this.radioStationIdx === 2) {
      // 94.5 EASTSIDE PHONK — Drift Cowbell & Heavy Kick
      if (step % 4 === 0) {
        const k = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        k.type = 'sine';
        k.frequency.setValueAtTime(118, now);
        k.frequency.exponentialRampToValueAtTime(42, now + 0.08);
        kg.gain.setValueAtTime(0.0001, now);
        kg.gain.linearRampToValueAtTime(0.54, now + 0.004);
        kg.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        k.connect(kg);
        kg.connect(this.radioGain);
        k.start(now);
        k.stop(now + 0.24);
      }
      if ((step === 4 || step === 12 || step === 20 || step === 28) && this.noiseBuffer) {
        const sn = this.ctx.createBufferSource();
        sn.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1600;
        bp.Q.value = 1.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.26, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
        sn.connect(bp);
        bp.connect(g);
        g.connect(this.radioGain);
        sn.start(now, Math.random() * 0.5, 0.11);
      }
      // Classic 808 Phonk cowbell hook
      const cowbellRatio: Record<number, number> = {
        0: 1.0,
        2: 1.0,
        4: 1.189,
        6: 1.0,
        8: 1.335,
        10: 1.189,
        12: 1.0,
        16: 1.0,
        18: 1.189,
        20: 1.335,
        22: 1.498,
        24: 1.335,
        26: 1.189,
        28: 0.891,
      };
      if (cowbellRatio[step] !== undefined) {
        const r = cowbellRatio[step];
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 820 * r;
        bp.Q.value = 2.8;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
        bp.connect(g);
        g.connect(this.radioGain);
        for (const base of [540, 800]) {
          const osc = this.ctx.createOscillator();
          osc.type = 'square';
          osc.frequency.value = base * r;
          osc.connect(bp);
          osc.start(now);
          osc.stop(now + 0.15);
        }
      }
    } else if (this.radioStationIdx === 3) {
      // 101.3 PEACHTREE LO-FI — Midnight Smooth Chords
      const chords: Record<number, number[]> = {
        0: [220, 261.63, 329.63, 392.0],    // Am7
        8: [174.61, 220, 261.63, 329.63],   // Fmaj7
        16: [196.0, 246.94, 293.66, 349.23], // G7
        24: [164.81, 196.0, 246.94, 293.66], // Em7
      };
      if (chords[step]) {
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 980;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.08, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);
        lp.connect(g);
        g.connect(this.radioGain);
        for (const freq of chords[step]) {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          osc.connect(lp);
          osc.start(now);
          osc.stop(now + 1.28);
        }
      }
      if (step % 8 === 0 || step % 8 === 3) {
        const k = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        k.type = 'sine';
        k.frequency.setValueAtTime(92, now);
        k.frequency.exponentialRampToValueAtTime(44, now + 0.08);
        kg.gain.setValueAtTime(0.0001, now);
        kg.gain.linearRampToValueAtTime(0.32, now + 0.005);
        kg.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        k.connect(kg);
        kg.connect(this.radioGain);
        k.start(now);
        k.stop(now + 0.18);
      }
      if ((step % 8 === 4) && this.noiseBuffer) {
        const rim = this.ctx.createBufferSource();
        rim.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 2.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
        rim.connect(bp);
        bp.connect(g);
        g.connect(this.radioGain);
        rim.start(now, Math.random() * 0.4, 0.07);
      }
    } else if (this.radioStationIdx === 4) {
      // APD SCANNER 10-4 — Occasional Police Dispatch Squelch & Tone
      if (step % 7 === 0 || (step % 11 === 0 && Math.random() < 0.65)) {
        this.playRadioSquelch();
      }
    }
  }

  /**
   * Drives spatialized 142 BPM studio trap beat inside/near Grape St. Recording Studio
   * plus subtle occasional distant Atlanta street sounds (distant sirens, hood dogs, passing bass).
   */
  public updateLivingWorldAmbience(dt: number, studioProximity: number, inPrison: boolean): void {
    if (!this.ctx || !this.sfxBus || this.muted || this.ctx.state !== 'running') return;

    // 1) Spatialized Grape Street Studio 142 BPM Beat (muffled through walls, crisp inside!)
    if (!inPrison && studioProximity > 0.04 && this.radioStationIdx === 0) {
      const stepDur = 60 / 142 / 4; // 16th note at 142 BPM
      this.studioBeatAcc += dt;
      if (this.studioBeatAcc >= stepDur) {
        this.studioBeatAcc %= stepDur;
        this.playStudioBeatStep(this.studioBeatStep, studioProximity);
        this.studioBeatStep = (this.studioBeatStep + 1) % 32;
      }
    }

    // 2) Subtle organic Atlanta neighborhood life every 16..30s when outdoors
    if (!inPrison && studioProximity < 0.45) {
      this.cityLifeTimer -= dt;
      if (this.cityLifeTimer <= 0) {
        this.cityLifeTimer = 17 + Math.random() * 16;
        const roll = Math.random();
        if (roll < 0.38) {
          this.playDistantCitySiren();
        } else if (roll < 0.72) {
          this.playDistantDogBark();
        } else {
          this.playDistantPassingBass();
        }
      }
    }
  }

  private playStudioBeatStep(step: number, prox: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(1, prox * prox) * 0.28;
    const cutoff = 240 + prox * 3800; // muffled sub outside, clear studio monitors inside!

    // Heavy ATL 808 Sub Bass Pattern
    const bassNotes: Record<number, number> = {
      0: 46.25,  // F#1
      6: 46.25,
      10: 55.0,  // A1
      16: 46.25,
      22: 41.2,  // E1
      26: 49.0,  // G1
    };
    if (bassNotes[step] !== undefined) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassNotes[step] * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(bassNotes[step], now + 0.045);
      lp.type = 'lowpass';
      lp.frequency.value = Math.min(480, cutoff);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * 0.85, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    // Crisp Trap Clap/Snare on beats 2 & 4 (steps 4, 12, 20, 28)
    if (step % 8 === 4 && this.noiseBuffer && prox > 0.2) {
      const sn = this.ctx.createBufferSource();
      sn.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(1850, cutoff);
      bp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * 0.42, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      sn.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      sn.start(now, Math.random() * 0.4, 0.12);
    }

    // Rapid Atlanta Trap Hi-Hats (audible closer to & inside the studio!)
    if ((step % 2 === 0 || step === 15 || step === 29 || step === 31) && this.noiseBuffer && prox > 0.32) {
      const hh = this.ctx.createBufferSource();
      hh.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * 0.16, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
      hh.connect(hp);
      hp.connect(g);
      g.connect(this.sfxBus);
      hh.start(now, Math.random() * 0.6, 0.042);
    }

    // Dark atmospheric trap bell synth pad on bars 1 & 3
    if ((step === 0 || step === 16) && prox > 0.28) {
      const freq = step === 0 ? 369.99 : 329.63; // F#4 -> E4
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      lp.type = 'lowpass';
      lp.frequency.value = cutoff;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * 0.18, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.58);
    }
  }

  private playDistantCitySiren(): void {
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(790, now + 1.15);
    osc.frequency.linearRampToValueAtTime(500, now + 2.4);
    lp.type = 'lowpass';
    lp.frequency.value = 920;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.016, now + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 2.45);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  private playDistantDogBark(): void {
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    for (let b = 0; b < 2; b++) {
      const t = now + b * 0.28;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(290 + b * 22, t);
      osc.frequency.exponentialRampToValueAtTime(165, t + 0.13);
      bp.type = 'bandpass';
      bp.frequency.value = 540;
      bp.Q.value = 2.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.022, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.14);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  private playDistantPassingBass(): void {
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    for (let b = 0; b < 4; b++) {
      const t = now + b * 0.36;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b % 2 === 0 ? 52 : 44, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.25);
    }
  }

  public playCameraShutter(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxBus) return;
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    // Two-stage crisp mechanical iOS camera shutter click
    for (const [offset, freq, dur, amp] of [
      [0, 2600, 0.022, 0.14],
      [0.042, 1850, 0.028, 0.11],
    ] as [number, number, number, number][]) {
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 3.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(amp, now + offset + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + offset + dur);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxBus);
        src.start(now + offset, Math.random() * 0.3, dur + 0.01);
      }
    }
  }

  public isStudioBeatPlaying(): boolean {
    return this.phoneBeatPlaying;
  }

  public getStudioBeatTrack(): number {
    return this.phoneBeatTrack;
  }

  public toggleStudioBeat(): boolean {
    if (this.phoneBeatPlaying) {
      this.stopStudioBeat();
      return false;
    }
    this.startStudioBeat(this.phoneBeatTrack);
    return true;
  }

  public selectStudioBeat(trackIdx: number): void {
    const safeIdx = ((trackIdx % 3) + 3) % 3;
    this.phoneBeatTrack = safeIdx;
    if (this.phoneBeatPlaying) {
      this.startStudioBeat(safeIdx);
    }
  }

  public startStudioBeat(trackIdx = this.phoneBeatTrack): void {
    this.unlock();
    this.stopStudioBeat();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => {});
    }
    this.phoneBeatTrack = ((trackIdx % 3) + 3) % 3;
    this.phoneBeatStep = 0;
    this.phoneBeatPlaying = true;
    const bpms = [142, 136, 128];
    const stepMs = Math.round((60000 / bpms[this.phoneBeatTrack]) / 4);
    this.triggerPhoneBeatStep();
    this.phoneBeatTimer = window.setInterval(() => {
      if (!this.phoneBeatPlaying) return;
      this.triggerPhoneBeatStep();
    }, stepMs);
  }

  public stopStudioBeat(): void {
    this.phoneBeatPlaying = false;
    if (this.phoneBeatTimer !== null) {
      window.clearInterval(this.phoneBeatTimer);
      this.phoneBeatTimer = null;
    }
  }

  private triggerPhoneBeatStep(): void {
    if (this.muted || !this.ctx || !this.sfxBus || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const step = this.phoneBeatStep % 32;
    this.phoneBeatStep++;
    const trk = this.phoneBeatTrack;

    // 1. Punchy 808 Sub Bass Pattern (unique per track)
    const kickSteps =
      trk === 0
        ? [0, 6, 10, 16, 22, 26]
        : trk === 1
        ? [0, 3, 10, 16, 19, 24, 29]
        : [0, 8, 14, 16, 24, 30];
    if (kickSteps.includes(step)) {
      const subNotes =
        trk === 0
          ? [46.25, 46.25, 51.91, 41.2]
          : trk === 1
          ? [43.65, 49.0, 41.2, 38.89]
          : [55.0, 49.0, 43.65, 41.2];
      const baseFreq = subNotes[Math.floor(step / 8) % subNotes.length];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 2.1, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.055);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    // 2. Crisp Trap Snare / Clap
    const snareSteps = trk === 1 ? [6, 14, 22, 30] : [4, 12, 20, 28];
    if (snareSteps.includes(step) && this.noiseBuffer) {
      const sn = this.ctx.createBufferSource();
      sn.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = trk === 1 ? 1850 : 1480;
      bp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      sn.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      sn.start(now, Math.random() * 0.4, 0.12);
    }

    // 3. Atlanta Rolling Hi-Hats
    if (
      this.noiseBuffer &&
      (step % 2 === 0 || step === 15 || step === 29 || step === 31 || (trk === 1 && step % 3 === 0))
    ) {
      const hh = this.ctx.createBufferSource();
      hh.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.042, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.032);
      hh.connect(hp);
      hp.connect(g);
      g.connect(this.sfxBus);
      hh.start(now, Math.random() * 0.5, 0.038);
    }

    // 4. Dark Atmospheric Studio Synth Bell / Keys Melody
    const melodyMap: Record<number, Record<number, number>> = {
      0: { 0: 369.99, 6: 440.0, 12: 329.63, 16: 369.99, 24: 293.66 },
      1: { 0: 329.63, 4: 349.23, 10: 293.66, 16: 329.63, 22: 261.63 },
      2: { 0: 440.0, 8: 392.0, 16: 349.23, 24: 329.63, 28: 392.0 },
    };
    const note = melodyMap[trk][step];
    if (note) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = trk === 2 ? 'triangle' : 'sine';
      osc.frequency.value = note;
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.068, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.48);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  }

  public dispose(): void {
    this.stopVehicleEngine();
    this.stopCarRadio();
    this.stopStudioBeat();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
