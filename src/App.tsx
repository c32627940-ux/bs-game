import { useEffect, useRef, useState } from 'react';
import { TrenchesEngine } from './game/engine';
import {
  CameraPerspective,
  CapturedPhoto,
  GANGS,
  GangId,
  GraphicsQuality,
  HudSnapshot,
  TimeOfDay,
  WeaponId,
  WeatherMode,
} from './game/types';
import { GangSelectOverlay } from './components/GangSelectOverlay';
import { HUD } from './components/HUD';
import {
  getDesktopInfo,
  isDesktopRuntime,
  isRustNativeRuntime,
  loadPersistedSettings,
  quitDesktopApp,
  savePersistedSettings,
  subscribeFullscreenChange,
  syncRustPlayerState,
  toggleAppFullscreen,
} from './desktop/bridge';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TrenchesEngine | null>(null);
  const settingsLoadedRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [selectedGang, setSelectedGang] = useState<GangId>('westend');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('overcast');
  const [weather, setWeather] = useState<WeatherMode>('clear');
  const [perspective, setPerspective] = useState<CameraPerspective>('tps');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [sensitivity, setSensitivity] = useState<number>(1.0);
  const [muted, setMuted] = useState<boolean>(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => isDesktopRuntime());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [engineRetryKey, setEngineRetryKey] = useState<number>(0);

  // Mount Three.js engine once inside isolated ref container
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    setWebglError(null);
    let engine: TrenchesEngine;
    try {
      engine = new TrenchesEngine(el, (snapshot) => {
        setHud(snapshot);
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'WebGL graphics context could not be initialized.';
      setWebglError(msg);
      return;
    }
    engineRef.current = engine;
    setGraphicsQuality(engine.getGraphicsQuality());

    // Hydrate persisted desktop/local settings once engine is mounted
    let cancelled = false;
    void Promise.all([getDesktopInfo(), loadPersistedSettings()]).then(
      ([info, saved]) => {
        if (cancelled) return;
        setIsDesktop(info.isDesktop);
        setIsFullscreen(info.isFullscreen);

        if (saved) {
          if (saved.selectedGang) {
            setSelectedGang(saved.selectedGang);
            engine.previewGang(saved.selectedGang);
          } else {
            engine.previewGang('westend');
          }
          if (saved.timeOfDay) {
            setTimeOfDay(saved.timeOfDay);
            engine.setTimeOfDay(saved.timeOfDay);
          }
          if (saved.perspective) {
            setPerspective(saved.perspective);
            engine.setPerspective(saved.perspective);
          }
          if (saved.graphicsQuality) {
            setGraphicsQuality(saved.graphicsQuality);
            engine.setGraphicsQuality(saved.graphicsQuality);
          }
          if (typeof saved.sensitivity === 'number') {
            setSensitivity(saved.sensitivity);
            engine.setSensitivity(saved.sensitivity);
          }
          if (typeof saved.muted === 'boolean') {
            setMuted(saved.muted);
            engine.setMuted(saved.muted);
          }
        } else {
          engine.previewGang('westend');
        }
        settingsLoadedRef.current = true;
      }
    );

    const unsubFs = subscribeFullscreenChange((fs) => {
      setIsFullscreen(fs);
      engine.syncViewport();
      requestAnimationFrame(() => engine.syncViewport());
    });

    return () => {
      cancelled = true;
      unsubFs();
      engine.dispose();
      engineRef.current = null;
    };
  }, [engineRetryKey]);

  // Persist user settings automatically to %APPDATA% (EXE) or localStorage (Web)
  useEffect(() => {
    if (!settingsLoadedRef.current) return;
    void savePersistedSettings({
      selectedGang,
      timeOfDay,
      perspective,
      graphicsQuality,
      sensitivity,
      muted,
    });
  }, [selectedGang, timeOfDay, perspective, graphicsQuality, sensitivity, muted]);

  // Sync live gameplay state into native Rust zone6-core engine when running inside the Rust .exe
  const lastRustSyncRef = useRef(0);
  useEffect(() => {
    if (!hud || !isRustNativeRuntime()) return;
    const now = performance.now();
    if (now - lastRustSyncRef.current < 1200) return;
    lastRustSyncRef.current = now;
    void syncRustPlayerState({
      gang: hud.playerGang,
      cash: hud.cash,
      rep: hud.rep,
      hp: hud.health,
      armor: hud.armor,
      kills: hud.kills,
    });
  }, [hud]);

  const handleSelectGang = (gang: GangId) => {
    setSelectedGang(gang);
    engineRef.current?.previewGang(gang);
  };

  const handleSelectTimeOfDay = (tod: TimeOfDay) => {
    setTimeOfDay(tod);
    engineRef.current?.setTimeOfDay(tod);
  };

  const handleSelectWeather = (mode: WeatherMode) => {
    setWeather(mode);
    engineRef.current?.setWeather(mode);
  };

  const handleSelectPerspective = (p: CameraPerspective) => {
    setPerspective(p);
    engineRef.current?.setPerspective(p);
  };

  const handleSelectGraphicsQuality = (q: GraphicsQuality) => {
    setGraphicsQuality(q);
    engineRef.current?.setGraphicsQuality(q);
  };

  const handleDeploy = () => {
    engineRef.current?.setPerspective(perspective);
    engineRef.current?.setWeather(weather);
    engineRef.current?.startGame(selectedGang, timeOfDay);
  };

  const handleSensitivityChange = (val: number) => {
    setSensitivity(val);
    engineRef.current?.setSensitivity(val);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  };

  const handleSelectWeapon = (wid: WeaponId) => {
    engineRef.current?.selectWeapon(wid);
  };

  const handleCapturePhoto = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = await engine.captureGamePhoto();
    if (!dataUrl) return;
    const snap: CapturedPhoto = {
      id: `snap_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      dataUrl,
      zone: hud?.inPrison ? 'Fulton County Jail' : hud?.zoneName || 'Zone 6 ATL',
      timestamp: hud?.clockText || 'Live',
      caption: `${GANGS[hud?.playerGang ?? selectedGang].shortName} Street Snap`,
    };
    setCapturedPhotos((prev) => [snap, ...prev].slice(0, 16));
  };

  const handleDeletePhoto = (id: string) => {
    setCapturedPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleFullscreen = async () => {
    const next = await toggleAppFullscreen();
    setIsFullscreen(next);
    engineRef.current?.syncViewport();
    requestAnimationFrame(() => engineRef.current?.syncViewport());
  };

  // Support F11 fullscreen toggle cleanly in browser/web mode
  useEffect(() => {
    if (isDesktop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        void handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesktop]);

  const activeQuality = hud?.graphicsQuality ?? graphicsQuality;
  const activeWeather: WeatherMode = hud?.weather ?? weather;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090b10]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* WebGL Recovery Overlay (prevents blank screen if browser blocked or lost WebGL context) */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b10] p-6">
          <div className="w-full max-w-md bg-[#111520] border border-white/15 p-6 flex flex-col gap-4 shadow-2xl">
            <div className="border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                3D Graphics Unavailable
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Your browser paused or blocked the WebGL graphics context for this tab.
              </p>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed bg-black/40 border border-white/10 p-3 font-mono-num break-words">
              {webglError}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEngineRetryKey((k) => k + 1)}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-display text-sm font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Retry 3D Graphics
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gang Selection Screen (over live 3D city flyover) */}
      {!webglError && (!hud || hud.phase === 'select') && (
        <GangSelectOverlay
          selectedGang={selectedGang}
          onSelectGang={handleSelectGang}
          timeOfDay={timeOfDay}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          weather={activeWeather}
          onSelectWeather={handleSelectWeather}
          perspective={perspective}
          onSelectPerspective={handleSelectPerspective}
          graphicsQuality={activeQuality}
          onSelectGraphicsQuality={handleSelectGraphicsQuality}
          isDesktop={isDesktop}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onQuitDesktop={() => void quitDesktopApp()}
          onDeploy={handleDeploy}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && (hud.phase === 'playing' || hud.phase === 'dead') && (
        <HUD
          hud={hud}
          onLockPointer={() => engineRef.current?.lockPointer()}
          onOpenPause={() => engineRef.current?.pauseGame()}
          onToggleTerritoryMap={() => engineRef.current?.toggleTerritoryMap()}
          onSelectWeapon={handleSelectWeapon}
          onSelectPrisonWeapon={(wid) => engineRef.current?.selectPrisonWeapon(wid)}
          onBuyStoreItem={(item) => engineRef.current?.buyStoreItem(item)}
          onCloseStore={() => engineRef.current?.closeStore()}
          onTogglePhone={() => engineRef.current?.togglePhone()}
          onClosePhone={() => engineRef.current?.closePhone()}
          onToggleEmoteWheel={() => engineRef.current?.toggleEmoteWheel()}
          onCloseEmoteWheel={() => engineRef.current?.closeEmoteWheel()}
          onPlayEmote={(emote) => engineRef.current?.playEmote(emote)}
          onToggleMask={() => engineRef.current?.toggleSkiMask()}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          onToggleScanner={() => engineRef.current?.togglePoliceScanner()}
          onSetWeather={handleSelectWeather}
          onSetAlias={(alias) => engineRef.current?.setStreetAlias(alias)}
          onDepositCash={(amt) => engineRef.current?.depositCash(amt)}
          onWithdrawCash={(amt) => engineRef.current?.withdrawCash(amt)}
          onStartHustle={(type) => engineRef.current?.startHustle(type)}
          onCancelHustle={() => engineRef.current?.cancelHustle()}
          onCallService={(svc) => engineRef.current?.phoneCallService(svc)}
          onBuyBlackMarketWeapon={(wid) => engineRef.current?.buyBlackMarketWeapon(wid)}
          onBuyBlackMarketGear={(item) => engineRef.current?.buyBlackMarketGear(item)}
          capturedPhotos={capturedPhotos}
          onCapturePhoto={handleCapturePhoto}
          onDeletePhoto={handleDeletePhoto}
          onToggleStudioBeat={() => engineRef.current?.toggleStudioBeat()}
          onSelectStudioBeat={(idx) => engineRef.current?.selectStudioBeat(idx)}
          onRallyFromRing={() => engineRef.current?.rallyHomiesFromRing()}
          onSetCustomWaypoint={(x, z, label) => engineRef.current?.setCustomWaypoint(x, z, label)}
          onClearCustomWaypoint={() => engineRef.current?.clearCustomWaypoint()}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleRpHub={() => engineRef.current?.toggleRpHub()}
          onCloseRpHub={() => engineRef.current?.closeRpHub()}
          onCloseRpChat={() => engineRef.current?.closeRpChat()}
          onSubmitRpChat={(mode, text) => engineRef.current?.submitRpChat(mode, text)}
          onEquipOrBuyOutfit={(id) => engineRef.current?.equipOrBuyOutfit(id)}
          onEquipOrBuyChain={(id) => engineRef.current?.equipOrBuyChain(id)}
          onEquipOrBuyHat={(id) => engineRef.current?.equipOrBuyHat(id)}
          onSetWalkStyle={(style) => engineRef.current?.setWalkStyle(style)}
          onSetStreetBio={(bio) => engineRef.current?.setStreetBio(bio)}
          onSetCrewOrderMode={(mode) => engineRef.current?.setCrewOrderMode(mode)}
          onUseRpItem={(item) => engineRef.current?.useRpInventoryItem(item)}
          onSprayGraffiti={() => engineRef.current?.sprayGraffitiTag()}
          onOpenCeeLoDice={() => engineRef.current?.openCeeLoDice()}
          onCloseCeeLoDice={() => engineRef.current?.closeCeeLoDice()}
          onSetCeeLoStake={(stake) => engineRef.current?.setCeeLoStake(stake)}
          onRollCeeLoDice={() => engineRef.current?.rollCeeLoDice()}
          onSelectNpcOption={(optionId) => engineRef.current?.selectNpcInteractionOption(optionId)}
          onCloseNpcMenu={() => engineRef.current?.closeNpcInteractionMenu()}
          onCloseAutoCustoms={() => engineRef.current?.closeAutoCustoms()}
          onApplyAutoPaint={(hex, num, cost) => engineRef.current?.applyAutoPaint(hex, num, cost)}
          onApplyAutoUnderglow={(hex, num, cost) =>
            engineRef.current?.applyAutoUnderglow(hex, num, cost)
          }
          onUpgradeAutoArmor={() => engineRef.current?.upgradeAutoArmor()}
          onUpgradeAutoTurbo={() => engineRef.current?.upgradeAutoTurbo()}
          onRepairAndSwapPlates={() => engineRef.current?.repairAndSwapPlates()}
          onRefuelActiveVehicle={() => engineRef.current?.refuelActiveVehicle()}
          onLaunderDirtyCash={() => engineRef.current?.launderDirtyCash()}
        />
      )}

      {/* Pause & Settings Menu */}
      {hud && hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05070c]/82 p-4">
          <div className="w-full max-w-[30rem] max-h-[92vh] overflow-y-auto ui-scroll hud-glass-strong hud-cut flex flex-col animate-ui-pop">
            <div
              className="h-[3px] w-full"
              style={{
                background: `linear-gradient(90deg, ${GANGS[hud.playerGang].primaryHex} 0%, ${GANGS[hud.playerGang].accentHex} 70%, transparent 100%)`,
              }}
            />
            <div className="p-6 flex flex-col gap-5">
              <div className="flex items-start justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-3xl font-bold tracking-wide text-white uppercase leading-none">
                    Paused
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1.5">
                    {GANGS[hud.playerGang].name} · {GANGS[hud.playerGang].blockName}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-lg font-bold text-emerald-400 leading-none">
                    ${hud.cash.toLocaleString()}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">{hud.rank}</div>
                </div>
              </div>

              {/* Match Summary Strip */}
              <div className="grid grid-cols-3 divide-x divide-white/10 text-center bg-black/35 border border-white/10 py-2.5">
                <div className="px-2">
                  <div className="text-[11px] text-zinc-400">Hoods</div>
                  <div
                    className="font-mono-num text-base font-bold mt-0.5"
                    style={{ color: GANGS[hud.playerGang].accentHex }}
                  >
                    {hud.ownedHoodCount}/{hud.totalHoodCount}
                  </div>
                </div>
                <div className="px-2">
                  <div className="text-[11px] text-zinc-400">Bodies</div>
                  <div className="font-mono-num text-base font-bold text-white mt-0.5">
                    {hud.bodiesThisLife}{' '}
                    <span className="text-[11px] text-zinc-400 font-normal">
                      / {hud.bestBodiesInLife}
                    </span>
                  </div>
                </div>
                <div className="px-2">
                  <div className="text-[11px] text-zinc-400">Rep</div>
                  <div className="font-mono-num text-base font-bold text-amber-300 mt-0.5">
                    {hud.rep}
                  </div>
                </div>
              </div>

              {/* Settings Controls */}
              <div className="flex flex-col gap-3.5">
                {/* Camera View */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-300">Camera</span>
                  <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                    {(['tps', 'fps'] as CameraPerspective[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleSelectPerspective(p)}
                        className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          hud.perspective === p
                            ? 'bg-white text-zinc-950'
                            : 'text-zinc-300 hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {p === 'tps' ? 'Third-Person' : 'First-Person'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time of Day */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-300">Lighting</span>
                  <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                    {(
                      [
                        ['overcast', 'ATL Day'],
                        ['dusk', 'Dusk'],
                        ['midnight', 'Night'],
                      ] as [TimeOfDay, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectTimeOfDay(id)}
                        className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          timeOfDay === id
                            ? 'bg-white text-zinc-950'
                            : 'text-zinc-300 hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Weather */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-300">Weather</span>
                  <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                    {(
                      [
                        ['clear', 'Clear'],
                        ['rain', 'Rainstorm'],
                        ['snow', 'Snowfall'],
                      ] as [WeatherMode, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectWeather(id)}
                        className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          hud.weather === id
                            ? 'bg-white text-zinc-950'
                            : 'text-zinc-300 hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Graphics Quality Preset */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-zinc-300">Graphics</span>
                  <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                    {(
                      [
                        ['low', 'Low'],
                        ['medium', 'Med'],
                        ['high', 'High'],
                        ['ultra', 'Ultra'],
                      ] as [GraphicsQuality, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectGraphicsQuality(id)}
                        className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          activeQuality === id
                            ? 'bg-white text-zinc-950'
                            : 'text-zinc-300 hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mouse Sensitivity */}
                <div className="flex flex-col gap-2 pt-0.5">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span className="font-medium">Aim Sensitivity</span>
                    <span className="font-mono-num font-bold text-white">
                      {sensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.2}
                    step={0.1}
                    value={sensitivity}
                    onChange={(e) => handleSensitivityChange(parseFloat(e.target.value))}
                    className="w-full ui-slider cursor-pointer"
                  />
                </div>

                {/* Display Mode & Audio */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-xs font-medium text-zinc-300">Display &amp; Audio</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleFullscreen()}
                      className="px-3 py-1.5 text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 text-white cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {isFullscreen ? 'Windowed' : 'Fullscreen'}
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="px-3 py-1.5 text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 text-white cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {muted ? 'Unmute' : 'Mute'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => engineRef.current?.resumeGame()}
                  className="hud-cut-sm w-full py-3 font-display text-base font-bold uppercase tracking-wider text-white cursor-pointer hover:brightness-110 transition-all shadow-[0_10px_26px_rgba(0,0,0,0.5)]"
                  style={{ backgroundColor: GANGS[hud.playerGang].primaryHex }}
                >
                  Resume Game
                </button>
                <div className={`grid gap-2 ${isDesktop ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.returnToGangSelect()}
                    className="w-full py-2 text-xs font-semibold text-zinc-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 cursor-pointer transition-colors"
                  >
                    Change Crew
                  </button>
                  {isDesktop && (
                    <button
                      type="button"
                      onClick={() => void quitDesktopApp()}
                      className="w-full py-2 text-xs font-semibold text-red-300 hover:text-white bg-red-500/12 hover:bg-red-600/35 border border-red-500/30 cursor-pointer transition-colors"
                    >
                      Quit to Desktop
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
