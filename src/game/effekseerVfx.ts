import * as THREE from 'three';

export type EffekseerEffectName =
  | 'muzzle_flash'
  | 'bullet_impact'
  | 'blood_burst'
  | 'tire_burnout'
  | 'barrel_embers'
  | 'explosion'
  | 'cash_shimmer'
  | 'blunt_wisp';

interface EfkParticle {
  active: boolean;
  kind: 'sprite' | 'ring' | 'spark';
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  gravity: number;
  startScale: number;
  endScale: number;
  rot: number;
  rotSpeed: number;
  pitch: number;
  yaw: number;
  colorStart: THREE.Color;
  colorEnd: THREE.Color;
  opacity: number;
}

const MAX_SPRITES = 180;
const MAX_RINGS = 72;
const MAX_SPARKS = 220;

/**
 * Effekseer-architecture multi-track GPU particle & shockwave VFX engine.
 * Drives compiled multi-track effects (SpriteTrack + RingTrack + SparkTrack with F-curve
 * size/color/alpha easing, drag, and gravity) via three batched InstancedMeshes for 60fps.
 */
export class EffekseerManager {
  private group = new THREE.Group();
  private spriteMesh: THREE.InstancedMesh;
  private ringMesh: THREE.InstancedMesh;
  private sparkMesh: THREE.InstancedMesh;

  private spritePool: EfkParticle[] = [];
  private ringPool: EfkParticle[] = [];
  private sparkPool: EfkParticle[] = [];
  private spriteCursor = 0;
  private ringCursor = 0;
  private sparkCursor = 0;

  private spriteTex: THREE.CanvasTexture;
  private ringTex: THREE.CanvasTexture;
  private sparkTex: THREE.CanvasTexture;
  private spriteMat: THREE.MeshBasicMaterial;
  private ringMat: THREE.MeshBasicMaterial;
  private sparkMat: THREE.MeshBasicMaterial;

  private dummy = new THREE.Object3D();
  private tmpColor = new THREE.Color();
  private tmpQuat = new THREE.Quaternion();
  private tmpScale = new THREE.Vector3();
  private tmpPos = new THREE.Vector3();
  private hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  constructor(scene: THREE.Scene) {
    this.group.name = 'EffekseerVfxRuntime';

    this.spriteTex = this.createSoftSpriteTexture();
    this.ringTex = this.createShockwaveRingTexture();
    this.sparkTex = this.createSparkStreakTexture();

    this.spriteMat = new THREE.MeshBasicMaterial({
      map: this.spriteTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      map: this.ringTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.sparkMat = new THREE.MeshBasicMaterial({
      map: this.sparkTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const planeGeo = new THREE.PlaneGeometry(1, 1);
    this.spriteMesh = new THREE.InstancedMesh(planeGeo, this.spriteMat, MAX_SPRITES);
    this.ringMesh = new THREE.InstancedMesh(planeGeo.clone(), this.ringMat, MAX_RINGS);
    this.sparkMesh = new THREE.InstancedMesh(planeGeo.clone(), this.sparkMat, MAX_SPARKS);

    this.spriteMesh.frustumCulled = false;
    this.ringMesh.frustumCulled = false;
    this.sparkMesh.frustumCulled = false;

    for (let i = 0; i < MAX_SPRITES; i++) {
      this.spritePool.push(this.createEmptyParticle('sprite'));
      this.spriteMesh.setMatrixAt(i, this.hiddenMatrix);
      this.spriteMesh.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    for (let i = 0; i < MAX_RINGS; i++) {
      this.ringPool.push(this.createEmptyParticle('ring'));
      this.ringMesh.setMatrixAt(i, this.hiddenMatrix);
      this.ringMesh.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparkPool.push(this.createEmptyParticle('spark'));
      this.sparkMesh.setMatrixAt(i, this.hiddenMatrix);
      this.sparkMesh.setColorAt(i, new THREE.Color(1, 1, 1));
    }

    this.group.add(this.spriteMesh, this.ringMesh, this.sparkMesh);
    scene.add(this.group);
  }

  private createEmptyParticle(kind: 'sprite' | 'ring' | 'spark'): EfkParticle {
    return {
      active: false,
      kind,
      age: 0,
      life: 1,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      drag: 0.94,
      gravity: 0,
      startScale: 0.2,
      endScale: 0.8,
      rot: 0,
      rotSpeed: 0,
      pitch: 0,
      yaw: 0,
      colorStart: new THREE.Color(1, 1, 1),
      colorEnd: new THREE.Color(0.5, 0.5, 0.5),
      opacity: 1,
    };
  }

  private createSoftSpriteTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.42, 'rgba(235,235,235,0.45)');
    g.addColorStop(0.78, 'rgba(180,180,180,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  private createShockwaveRingTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 16, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.58, 'rgba(255,255,255,0.14)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.82)');
    g.addColorStop(0.92, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  private createSparkStreakTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 16, 1, 32, 16, 28);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,220,150,0.75)');
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  private alloc(kind: 'sprite' | 'ring' | 'spark'): EfkParticle {
    if (kind === 'sprite') {
      const p = this.spritePool[this.spriteCursor];
      this.spriteCursor = (this.spriteCursor + 1) % MAX_SPRITES;
      return p;
    }
    if (kind === 'ring') {
      const p = this.ringPool[this.ringCursor];
      this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;
      return p;
    }
    const p = this.sparkPool[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
    return p;
  }

  /**
   * Plays a compiled multi-track Effekseer effect at a world position + optional normal/direction.
   */
  public play(
    effect: EffekseerEffectName,
    pos: THREE.Vector3,
    dir?: THREE.Vector3,
    scale = 1.0
  ): void {
    const nx = dir?.x ?? 0;
    const ny = dir?.y ?? 1;
    const nz = dir?.z ?? 0;

    if (effect === 'muzzle_flash') {
      // Track 1: Expanding muzzle gas shockwave ring
      const ring = this.alloc('ring');
      ring.active = true;
      ring.age = 0;
      ring.life = 0.085;
      ring.x = pos.x + nx * 0.08;
      ring.y = pos.y + ny * 0.08;
      ring.z = pos.z + nz * 0.08;
      ring.vx = nx * 2.4;
      ring.vy = ny * 2.4;
      ring.vz = nz * 2.4;
      ring.drag = 0.85;
      ring.gravity = 0;
      ring.startScale = 0.12 * scale;
      ring.endScale = 0.56 * scale;
      ring.rot = Math.random() * Math.PI * 2;
      ring.rotSpeed = 6;
      ring.colorStart.setHex(0xffd27a);
      ring.colorEnd.setHex(0xc2410c);
      ring.opacity = 0.72;

      // Track 2: Hot powder sparks streaking forward
      for (let i = 0; i < 4; i++) {
        const sp = this.alloc('spark');
        sp.active = true;
        sp.age = 0;
        sp.life = 0.09 + Math.random() * 0.08;
        sp.x = pos.x;
        sp.y = pos.y;
        sp.z = pos.z;
        const spd = (5.5 + Math.random() * 6.5) * scale;
        sp.vx = nx * spd + (Math.random() - 0.5) * 2.4;
        sp.vy = ny * spd + (Math.random() - 0.5) * 1.8;
        sp.vz = nz * spd + (Math.random() - 0.5) * 2.4;
        sp.drag = 0.88;
        sp.gravity = -4.5;
        sp.startScale = 0.14 * scale;
        sp.endScale = 0.04 * scale;
        sp.rot = Math.random() * Math.PI;
        sp.rotSpeed = 0;
        sp.colorStart.setHex(0xfff1c1);
        sp.colorEnd.setHex(0xea580c);
        sp.opacity = 0.88;
      }
      return;
    }

    if (effect === 'bullet_impact') {
      // Track 1: Surface impact shockwave ring
      const ring = this.alloc('ring');
      ring.active = true;
      ring.age = 0;
      ring.life = 0.16;
      ring.x = pos.x + nx * 0.04;
      ring.y = pos.y + ny * 0.04;
      ring.z = pos.z + nz * 0.04;
      ring.vx = nx * 0.5;
      ring.vy = ny * 0.5;
      ring.vz = nz * 0.5;
      ring.drag = 0.9;
      ring.gravity = 0;
      ring.startScale = 0.08 * scale;
      ring.endScale = 0.52 * scale;
      ring.rot = Math.random() * Math.PI * 2;
      ring.rotSpeed = 2;
      ring.colorStart.setHex(0xfdba74);
      ring.colorEnd.setHex(0x78716c);
      ring.opacity = 0.65;

      // Track 2: Concrete / dust cloud puff
      for (let i = 0; i < 2; i++) {
        const s = this.alloc('sprite');
        s.active = true;
        s.age = 0;
        s.life = 0.38 + Math.random() * 0.22;
        s.x = pos.x + nx * 0.08;
        s.y = pos.y + ny * 0.08;
        s.z = pos.z + nz * 0.08;
        s.vx = nx * (1.0 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.9;
        s.vy = ny * (0.9 + Math.random() * 1.2) + 0.5;
        s.vz = nz * (1.0 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.9;
        s.drag = 0.91;
        s.gravity = 0.2;
        s.startScale = 0.18 * scale;
        s.endScale = 0.82 * scale;
        s.rot = Math.random() * Math.PI * 2;
        s.rotSpeed = (Math.random() - 0.5) * 1.5;
        s.colorStart.setHex(0xb8b2a6);
        s.colorEnd.setHex(0x6b6760);
        s.opacity = 0.45;
      }

      // Track 3: Ricochet sparks
      for (let i = 0; i < 5; i++) {
        const sp = this.alloc('spark');
        sp.active = true;
        sp.age = 0;
        sp.life = 0.16 + Math.random() * 0.14;
        sp.x = pos.x + nx * 0.05;
        sp.y = pos.y + ny * 0.05;
        sp.z = pos.z + nz * 0.05;
        const spd = 3.2 + Math.random() * 5.2;
        sp.vx = nx * spd + (Math.random() - 0.5) * 4.2;
        sp.vy = Math.max(1.2, ny * spd + 1.4 + Math.random() * 2.5);
        sp.vz = nz * spd + (Math.random() - 0.5) * 4.2;
        sp.drag = 0.92;
        sp.gravity = -11.5;
        sp.startScale = 0.16 * scale;
        sp.endScale = 0.03 * scale;
        sp.rot = Math.random() * Math.PI;
        sp.rotSpeed = 0;
        sp.colorStart.setHex(0xfef08a);
        sp.colorEnd.setHex(0xea580c);
        sp.opacity = 0.85;
      }
      return;
    }

    if (effect === 'blood_burst') {
      for (let i = 0; i < 4; i++) {
        const s = this.alloc('sprite');
        s.active = true;
        s.age = 0;
        s.life = 0.24 + Math.random() * 0.18;
        s.x = pos.x;
        s.y = pos.y;
        s.z = pos.z;
        s.vx = nx * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.8;
        s.vy = ny * 1.2 + 0.6 + Math.random() * 1.2;
        s.vz = nz * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.8;
        s.drag = 0.89;
        s.gravity = -4.2;
        s.startScale = 0.18 * scale;
        s.endScale = 0.56 * scale;
        s.rot = Math.random() * Math.PI * 2;
        s.rotSpeed = (Math.random() - 0.5) * 3;
        s.colorStart.setHex(0xb91c1c);
        s.colorEnd.setHex(0x450a0a);
        s.opacity = 0.62;
      }
      return;
    }

    if (effect === 'tire_burnout') {
      const s = this.alloc('sprite');
      s.active = true;
      s.age = 0;
      s.life = 0.72 + Math.random() * 0.3;
      s.x = pos.x + (Math.random() - 0.5) * 0.35;
      s.y = Math.max(0.18, pos.y);
      s.z = pos.z + (Math.random() - 0.5) * 0.35;
      s.vx = nx * 1.4 + (Math.random() - 0.5) * 0.8;
      s.vy = 0.65 + Math.random() * 0.55;
      s.vz = nz * 1.4 + (Math.random() - 0.5) * 0.8;
      s.drag = 0.94;
      s.gravity = 0.35;
      s.startScale = 0.42 * scale;
      s.endScale = 1.85 * scale;
      s.rot = Math.random() * Math.PI * 2;
      s.rotSpeed = (Math.random() - 0.5) * 1.2;
      s.colorStart.setHex(0xcbd5e1);
      s.colorEnd.setHex(0x475569);
      s.opacity = 0.34;
      return;
    }

    if (effect === 'barrel_embers') {
      const sp = this.alloc('spark');
      sp.active = true;
      sp.age = 0;
      sp.life = 0.85 + Math.random() * 0.65;
      sp.x = pos.x + (Math.random() - 0.5) * 0.36;
      sp.y = pos.y;
      sp.z = pos.z + (Math.random() - 0.5) * 0.36;
      sp.vx = (Math.random() - 0.5) * 0.65;
      sp.vy = 1.4 + Math.random() * 1.4;
      sp.vz = (Math.random() - 0.5) * 0.65;
      sp.drag = 0.97;
      sp.gravity = 0.25;
      sp.startScale = 0.11 * scale;
      sp.endScale = 0.02 * scale;
      sp.rot = Math.random() * Math.PI;
      sp.rotSpeed = 2;
      sp.colorStart.setHex(0xfde047);
      sp.colorEnd.setHex(0xdc2626);
      sp.opacity = 0.85;
      return;
    }

    if (effect === 'explosion') {
      // Twin shockwave rings
      for (let r = 0; r < 2; r++) {
        const ring = this.alloc('ring');
        ring.active = true;
        ring.age = 0;
        ring.life = 0.32 + r * 0.18;
        ring.x = pos.x;
        ring.y = pos.y + 0.5;
        ring.z = pos.z;
        ring.vx = 0;
        ring.vy = 0.4;
        ring.vz = 0;
        ring.drag = 0.94;
        ring.gravity = 0;
        ring.startScale = 0.5 * scale;
        ring.endScale = (5.4 + r * 2.8) * scale;
        ring.rot = Math.random() * Math.PI * 2;
        ring.rotSpeed = 1.5;
        ring.colorStart.setHex(r === 0 ? 0xfef08a : 0xf97316);
        ring.colorEnd.setHex(0x7c2d12);
        ring.opacity = 0.82;
      }
      // Billowing smoke & fire sprites
      for (let i = 0; i < 10; i++) {
        const s = this.alloc('sprite');
        s.active = true;
        s.age = 0;
        s.life = 0.75 + Math.random() * 0.65;
        s.x = pos.x + (Math.random() - 0.5) * 1.4;
        s.y = pos.y + 0.4 + Math.random() * 0.8;
        s.z = pos.z + (Math.random() - 0.5) * 1.4;
        const a = Math.random() * Math.PI * 2;
        const sp = 1.2 + Math.random() * 3.4;
        s.vx = Math.cos(a) * sp;
        s.vy = 2.4 + Math.random() * 3.6;
        s.vz = Math.sin(a) * sp;
        s.drag = 0.92;
        s.gravity = 0.8;
        s.startScale = 0.85 * scale;
        s.endScale = 3.2 * scale;
        s.rot = Math.random() * Math.PI * 2;
        s.rotSpeed = (Math.random() - 0.5) * 1.8;
        s.colorStart.setHex(i < 5 ? 0xf97316 : 0x3f3f46);
        s.colorEnd.setHex(0x18181b);
        s.opacity = 0.65;
      }
      // Incandescent sparks
      for (let i = 0; i < 14; i++) {
        const sp = this.alloc('spark');
        sp.active = true;
        sp.age = 0;
        sp.life = 0.45 + Math.random() * 0.45;
        sp.x = pos.x;
        sp.y = pos.y + 0.6;
        sp.z = pos.z;
        const a = Math.random() * Math.PI * 2;
        const spd = 4.5 + Math.random() * 9.0;
        sp.vx = Math.cos(a) * spd;
        sp.vy = 4.2 + Math.random() * 7.2;
        sp.vz = Math.sin(a) * spd;
        sp.drag = 0.94;
        sp.gravity = -13.5;
        sp.startScale = 0.24 * scale;
        sp.endScale = 0.04 * scale;
        sp.rot = Math.random() * Math.PI;
        sp.rotSpeed = 0;
        sp.colorStart.setHex(0xfef9c3);
        sp.colorEnd.setHex(0xdc2626);
        sp.opacity = 0.9;
      }
      return;
    }

    if (effect === 'cash_shimmer') {
      const ring = this.alloc('ring');
      ring.active = true;
      ring.age = 0;
      ring.life = 0.42;
      ring.x = pos.x;
      ring.y = pos.y + 0.35;
      ring.z = pos.z;
      ring.vx = 0;
      ring.vy = 0.6;
      ring.vz = 0;
      ring.drag = 0.95;
      ring.gravity = 0;
      ring.startScale = 0.25 * scale;
      ring.endScale = 1.65 * scale;
      ring.rot = 0;
      ring.rotSpeed = 2.2;
      ring.colorStart.setHex(0x4ade80);
      ring.colorEnd.setHex(0xfacc15);
      ring.opacity = 0.72;

      for (let i = 0; i < 6; i++) {
        const sp = this.alloc('spark');
        sp.active = true;
        sp.age = 0;
        sp.life = 0.48 + Math.random() * 0.32;
        sp.x = pos.x + (Math.random() - 0.5) * 0.5;
        sp.y = pos.y + 0.25;
        sp.z = pos.z + (Math.random() - 0.5) * 0.5;
        sp.vx = (Math.random() - 0.5) * 1.4;
        sp.vy = 1.8 + Math.random() * 1.6;
        sp.vz = (Math.random() - 0.5) * 1.4;
        sp.drag = 0.95;
        sp.gravity = -1.2;
        sp.startScale = 0.14 * scale;
        sp.endScale = 0.03 * scale;
        sp.rot = Math.random() * Math.PI;
        sp.rotSpeed = 3;
        sp.colorStart.setHex(0x86efac);
        sp.colorEnd.setHex(0xfde047);
        sp.opacity = 0.85;
      }
      return;
    }

    if (effect === 'blunt_wisp') {
      const s = this.alloc('sprite');
      s.active = true;
      s.age = 0;
      s.life = 1.15 + Math.random() * 0.45;
      s.x = pos.x;
      s.y = pos.y;
      s.z = pos.z;
      s.vx = (Math.random() - 0.5) * 0.28;
      s.vy = 0.42 + Math.random() * 0.25;
      s.vz = (Math.random() - 0.5) * 0.28;
      s.drag = 0.97;
      s.gravity = 0.08;
      s.startScale = 0.1 * scale;
      s.endScale = 0.52 * scale;
      s.rot = Math.random() * Math.PI * 2;
      s.rotSpeed = (Math.random() - 0.5) * 0.8;
      s.colorStart.setHex(0xd4d4d8);
      s.colorEnd.setHex(0x71717a);
      s.opacity = 0.24;
    }
  }

  private stepPool(
    pool: EfkParticle[],
    mesh: THREE.InstancedMesh,
    dt: number,
    camQuat: THREE.Quaternion
  ): void {
    let dirty = false;
    const damp = Math.pow(0.5, dt * 10);

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        mesh.setMatrixAt(i, this.hiddenMatrix);
        continue;
      }

      const t = p.age / p.life;
      const easeOut = 1 - (1 - t) * (1 - t);
      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.vz *= dragPow;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.rotSpeed * dt;

      const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, easeOut);
      const fade = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
      const lum = Math.max(0.02, fade * p.opacity);

      this.tmpPos.set(p.x, p.y, p.z);
      this.tmpQuat.copy(camQuat);
      if (p.rot !== 0) {
        this.dummy.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), p.rot);
        this.tmpQuat.multiply(this.dummy.quaternion);
      }
      if (p.kind === 'spark') {
        const stretch = 1.0 + Math.min(2.6, Math.hypot(p.vx, p.vy, p.vz) * 0.22);
        this.tmpScale.set(sc * stretch, sc * 0.45, 1);
      } else {
        this.tmpScale.set(sc, sc, 1);
      }
      this.dummy.matrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      mesh.setMatrixAt(i, this.dummy.matrix);

      this.tmpColor.copy(p.colorStart).lerp(p.colorEnd, easeOut).multiplyScalar(lum + damp * 0);
      mesh.setColorAt(i, this.tmpColor);
    }

    if (dirty) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  public getRoot(): THREE.Group {
    return this.group;
  }

  public update(dt: number, camera: THREE.Camera): void {
    const clampedDt = Math.min(dt, 0.05);
    const camQuat = camera.quaternion;
    this.stepPool(this.spritePool, this.spriteMesh, clampedDt, camQuat);
    this.stepPool(this.ringPool, this.ringMesh, clampedDt, camQuat);
    this.stepPool(this.sparkPool, this.sparkMesh, clampedDt, camQuat);
  }

  public dispose(): void {
    this.spriteMesh.geometry.dispose();
    this.ringMesh.geometry.dispose();
    this.sparkMesh.geometry.dispose();
    this.spriteMat.dispose();
    this.ringMat.dispose();
    this.sparkMat.dispose();
    this.spriteTex.dispose();
    this.ringTex.dispose();
    this.sparkTex.dispose();
    this.group.parent?.remove(this.group);
  }
}
