import * as THREE from 'three';
import initJolt from 'jolt-physics';
import type Jolt from 'jolt-physics';
import { WorldBoxCollider } from './mapBuilder';
import { getCityElevation } from './terrain3d';

const LAYER_NON_MOVING = 0;
const LAYER_MOVING = 1;
const NUM_OBJECT_LAYERS = 2;

export type DynamicPropKind = 'cone' | 'crate' | 'drum';

interface JoltDynamicProp {
  bodyId: Jolt.BodyID;
  mesh: THREE.Object3D;
  kind: DynamicPropKind;
  radius: number;
  halfH: number;
  homeX: number;
  homeY: number;
  homeZ: number;
}

interface JoltDebrisBody {
  bodyId: Jolt.BodyID;
  mesh: THREE.Mesh;
  life: number;
}

/**
 * Real Jolt Physics (WASM) rigid-body simulation layer integrated with Three.js.
 * Registers static city building colliders + ground plane, simulates dynamic street props
 * (traffic cones, crates, drums) and physical impact debris with true gravity, bounce,
 * angular momentum, bullet impulses, and vehicle/player collisions.
 */
export class JoltPhysicsWorld {
  private scene: THREE.Scene;
  private jolt: typeof Jolt | null = null;
  private joltInterface: Jolt.JoltInterface | null = null;
  private physicsSystem: Jolt.PhysicsSystem | null = null;
  private bodyInterface: Jolt.BodyInterface | null = null;
  private ready = false;
  private disposed = false;

  private rootGroup = new THREE.Group();
  private dynamicProps: JoltDynamicProp[] = [];
  private debris: JoltDebrisBody[] = [];
  private staticBodyIds: Jolt.BodyID[] = [];
  private maxDebris = 28;

  // Shared strictly-matte PBR geometries & materials for dynamic street props & debris
  private coneMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.76,
    metalness: 0.02,
    envMapIntensity: 0.06,
  });
  private coneBandMat = new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    roughness: 0.72,
    metalness: 0.02,
    envMapIntensity: 0.06,
  });
  private coneBaseMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });
  private crateMat = new THREE.MeshStandardMaterial({
    color: 0x85603f,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });
  private crateTrimMat = new THREE.MeshStandardMaterial({
    color: 0x5c4028,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });
  private drumMat = new THREE.MeshStandardMaterial({
    color: 0x2f4858,
    roughness: 0.82,
    metalness: 0.16,
    envMapIntensity: 0.06,
  });
  private debrisGeo = new THREE.BoxGeometry(0.14, 0.1, 0.12);
  private debrisMats = new Map<number, THREE.MeshStandardMaterial>();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.rootGroup.name = 'JoltPhysicsDynamicProps';
    this.scene.add(this.rootGroup);
  }

  public isReady(): boolean {
    return this.ready;
  }

  public getActiveBodyCount(): number {
    return this.dynamicProps.length + this.debris.length;
  }

  public getRoot(): THREE.Group {
    return this.rootGroup;
  }

  public setVisible(visible: boolean): void {
    this.rootGroup.visible = visible;
  }

  /**
   * Asynchronously boots Jolt Physics WASM, registers city static colliders, and spawns
   * physical street props along open plazas, curbs, and alleys.
   */
  public async init(colliders: WorldBoxCollider[]): Promise<void> {
    if (this.disposed || this.ready) return;
    try {
      const JoltLib = await initJolt();
      if (this.disposed) return;
      this.jolt = JoltLib;

      const settings = new JoltLib.JoltSettings();
      settings.mMaxBodies = 2048;
      settings.mMaxBodyPairs = 4096;
      settings.mMaxContactConstraints = 2048;

      const objectFilter = new JoltLib.ObjectLayerPairFilterTable(NUM_OBJECT_LAYERS);
      objectFilter.EnableCollision(LAYER_NON_MOVING, LAYER_MOVING);
      objectFilter.EnableCollision(LAYER_MOVING, LAYER_MOVING);

      const BP_NON_MOVING = new JoltLib.BroadPhaseLayer(0);
      const BP_MOVING = new JoltLib.BroadPhaseLayer(1);
      const bpInterface = new JoltLib.BroadPhaseLayerInterfaceTable(NUM_OBJECT_LAYERS, 2);
      bpInterface.MapObjectToBroadPhaseLayer(LAYER_NON_MOVING, BP_NON_MOVING);
      bpInterface.MapObjectToBroadPhaseLayer(LAYER_MOVING, BP_MOVING);
      JoltLib.destroy(BP_NON_MOVING);
      JoltLib.destroy(BP_MOVING);

      const objVsBp = new JoltLib.ObjectVsBroadPhaseLayerFilterTable(
        bpInterface,
        2,
        objectFilter,
        NUM_OBJECT_LAYERS
      );

      settings.mObjectLayerPairFilter = objectFilter;
      settings.mBroadPhaseLayerInterface = bpInterface;
      settings.mObjectVsBroadPhaseLayerFilter = objVsBp;

      this.joltInterface = new JoltLib.JoltInterface(settings);
      JoltLib.destroy(settings);

      this.physicsSystem = this.joltInterface.GetPhysicsSystem();
      this.bodyInterface = this.physicsSystem.GetBodyInterface();

      // 1. Register sculpted 3D Piedmont terrain MeshShape so dynamic cones/crates/drums roll downhill!
      this.addTerrainMesh();

      // 2. Register static world building & wall colliders (filter valid dimensions)
      for (const col of colliders) {
        const hx = (col.maxX - col.minX) * 0.5;
        const hy = (col.maxY - col.minY) * 0.5;
        const hz = (col.maxZ - col.minZ) * 0.5;
        if (hx < 0.08 || hy < 0.08 || hz < 0.08) continue;
        const cx = (col.minX + col.maxX) * 0.5;
        const cy = (col.minY + col.maxY) * 0.5;
        const cz = (col.minZ + col.maxZ) * 0.5;
        this.addStaticBox(cx, cy, cz, hx, hy, hz);
      }

      // 3. Spawn interactive Jolt dynamic street props on clean sidewalk/plaza edges
      this.spawnStreetProps();

      this.physicsSystem.OptimizeBroadPhase();
      this.ready = true;
    } catch (err) {
      console.warn('[JoltPhysics] Initialization skipped:', err);
    }
  }

  private addStaticBox(
    cx: number,
    cy: number,
    cz: number,
    hx: number,
    hy: number,
    hz: number
  ): void {
    if (!this.jolt || !this.bodyInterface) return;
    const J = this.jolt;
    const halfExt = new J.Vec3(hx, hy, hz);
    const shape = new J.BoxShape(halfExt, 0.04);
    const pos = new J.RVec3(cx, cy, cz);
    const rot = new J.Quat(0, 0, 0, 1);
    const bcs = new J.BodyCreationSettings(
      shape,
      pos,
      rot,
      J.EMotionType_Static,
      LAYER_NON_MOVING
    );
    bcs.mFriction = 0.72;
    bcs.mRestitution = 0.18;
    const rawId = this.bodyInterface.CreateAndAddBody(bcs, J.EActivation_DontActivate);
    const bodyId = new J.BodyID(rawId.GetIndexAndSequenceNumber());
    this.staticBodyIds.push(bodyId);
    J.destroy(bcs);
    J.destroy(pos);
    J.destroy(rot);
    J.destroy(halfExt);
  }

  private addTerrainMesh(): void {
    if (!this.jolt || !this.bodyInterface) return;
    const J = this.jolt;
    const segX = 44;
    const segZ = 36;
    const minX = -224;
    const maxX = 224;
    const minZ = -184;
    const maxZ = 184;
    const stepX = (maxX - minX) / segX;
    const stepZ = (maxZ - minZ) / segZ;

    const heights = new Float32Array((segX + 1) * (segZ + 1));
    for (let iz = 0; iz <= segZ; iz++) {
      const z = minZ + iz * stepZ;
      for (let ix = 0; ix <= segX; ix++) {
        const x = minX + ix * stepX;
        heights[iz * (segX + 1) + ix] = getCityElevation(x, z);
      }
    }

    const triangles = new J.TriangleList();
    triangles.reserve(segX * segZ * 2);
    const v00 = new J.Vec3(0, 0, 0);
    const v10 = new J.Vec3(0, 0, 0);
    const v01 = new J.Vec3(0, 0, 0);
    const v11 = new J.Vec3(0, 0, 0);

    for (let iz = 0; iz < segZ; iz++) {
      const z0 = minZ + iz * stepZ;
      const z1 = z0 + stepZ;
      for (let ix = 0; ix < segX; ix++) {
        const x0 = minX + ix * stepX;
        const x1 = x0 + stepX;
        const h00 = heights[iz * (segX + 1) + ix];
        const h10 = heights[iz * (segX + 1) + ix + 1];
        const h01 = heights[(iz + 1) * (segX + 1) + ix];
        const h11 = heights[(iz + 1) * (segX + 1) + ix + 1];

        v00.Set(x0, h00, z0);
        v10.Set(x1, h10, z0);
        v01.Set(x0, h01, z1);
        v11.Set(x1, h11, z1);

        const t1 = new J.Triangle(v00, v01, v11);
        const t2 = new J.Triangle(v00, v11, v10);
        triangles.push_back(t1);
        triangles.push_back(t2);
        J.destroy(t1);
        J.destroy(t2);
      }
    }

    const meshSettings = new J.MeshShapeSettings(triangles);
    const shapeResult = meshSettings.Create();
    const shape = shapeResult.Get();
    const pos = new J.RVec3(0, 0, 0);
    const rot = new J.Quat(0, 0, 0, 1);
    const bcs = new J.BodyCreationSettings(
      shape,
      pos,
      rot,
      J.EMotionType_Static,
      LAYER_NON_MOVING
    );
    bcs.mFriction = 0.78;
    bcs.mRestitution = 0.16;
    const rawId = this.bodyInterface.CreateAndAddBody(bcs, J.EActivation_DontActivate);
    const bodyId = new J.BodyID(rawId.GetIndexAndSequenceNumber());
    this.staticBodyIds.push(bodyId);

    J.destroy(bcs);
    J.destroy(pos);
    J.destroy(rot);
    J.destroy(meshSettings);
    J.destroy(triangles);
    J.destroy(v00);
    J.destroy(v10);
    J.destroy(v01);
    J.destroy(v11);
  }

  private buildPropMesh(kind: DynamicPropKind): THREE.Object3D {
    const g = new THREE.Group();
    if (kind === 'cone') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), this.coneBaseMat);
      base.position.y = -0.32;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, 0.64, 10), this.coneMat);
      cone.position.y = 0.02;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.125, 0.14, 10), this.coneBandMat);
      band.position.y = 0.08;
      cone.castShadow = true;
      g.add(base, cone, band);
    } else if (kind === 'crate') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), this.crateMat);
      core.castShadow = true;
      core.receiveShadow = true;
      const slatT = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.8), this.crateTrimMat);
      slatT.position.y = 0.34;
      const slatB = slatT.clone();
      slatB.position.y = -0.34;
      g.add(core, slatT, slatB);
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.92, 12), this.drumMat);
      body.castShadow = true;
      body.receiveShadow = true;
      const rib1 = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 6, 14), this.coneBaseMat);
      rib1.rotation.x = Math.PI / 2;
      rib1.position.y = 0.18;
      const rib2 = rib1.clone();
      rib2.position.y = -0.18;
      g.add(body, rib1, rib2);
    }
    return g;
  }

  private spawnStreetProps(): void {
    if (!this.jolt || !this.bodyInterface) return;
    const J = this.jolt;

    // Carefully placed on clean sidewalk/work-zone shoulders (zero road or doorway obstruction!)
    const specs: { kind: DynamicPropKind; x: number; z: number }[] = [
      // Peachtree construction cones near road shoulders
      { kind: 'cone', x: -11.2, z: -53.5 },
      { kind: 'cone', x: -11.2, z: -51.5 },
      { kind: 'cone', x: 11.2, z: 53.5 },
      { kind: 'cone', x: 11.2, z: 51.5 },
      { kind: 'cone', x: 12.2, z: -72.0 },
      { kind: 'cone', x: -12.2, z: 72.0 },
      // Eastside & Westend alley supply crates (shootable & knockable!)
      { kind: 'crate', x: -42.5, z: -12.5 },
      { kind: 'crate', x: -43.5, z: -12.5 },
      { kind: 'crate', x: 42.5, z: 12.5 },
      { kind: 'crate', x: 43.5, z: 12.5 },
      { kind: 'crate', x: -62.5, z: -16.5 },
      { kind: 'crate', x: 62.5, z: 16.5 },
      // Alley steel drums
      { kind: 'drum', x: -57.5, z: -13.5 },
      { kind: 'drum', x: 57.5, z: 13.5 },
      { kind: 'drum', x: -13.5, z: -98.5 },
      { kind: 'drum', x: 13.5, z: 98.5 },
      { kind: 'drum', x: -134.5, z: -14.5 },
      { kind: 'drum', x: 134.5, z: 14.5 },
    ];

    for (const sp of specs) {
      const halfH = sp.kind === 'cone' ? 0.35 : sp.kind === 'crate' ? 0.38 : 0.46;
      const radius = sp.kind === 'cone' ? 0.22 : sp.kind === 'crate' ? 0.42 : 0.32;
      const y = getCityElevation(sp.x, sp.z) + 0.16 + halfH + 0.04;

      let shape: Jolt.Shape;
      if (sp.kind === 'drum') {
        shape = new J.CylinderShape(halfH, 0.31, 0.03);
      } else if (sp.kind === 'cone') {
        const he = new J.Vec3(0.2, halfH, 0.2);
        shape = new J.BoxShape(he, 0.03);
        J.destroy(he);
      } else {
        const he = new J.Vec3(0.38, 0.38, 0.38);
        shape = new J.BoxShape(he, 0.03);
        J.destroy(he);
      }

      const pos = new J.RVec3(sp.x, y, sp.z);
      const rot = new J.Quat(0, 0, 0, 1);
      const bcs = new J.BodyCreationSettings(
        shape,
        pos,
        rot,
        J.EMotionType_Dynamic,
        LAYER_MOVING
      );
      bcs.mFriction = sp.kind === 'cone' ? 0.65 : 0.72;
      bcs.mRestitution = sp.kind === 'cone' ? 0.28 : 0.22;
      bcs.mLinearDamping = 0.18;
      bcs.mAngularDamping = 0.22;
      const rawId = this.bodyInterface.CreateAndAddBody(bcs, J.EActivation_DontActivate);
      const bodyId = new J.BodyID(rawId.GetIndexAndSequenceNumber());
      J.destroy(bcs);
      J.destroy(pos);
      J.destroy(rot);

      const mesh = this.buildPropMesh(sp.kind);
      mesh.position.set(sp.x, y, sp.z);
      this.rootGroup.add(mesh);
      this.dynamicProps.push({
        bodyId,
        mesh,
        kind: sp.kind,
        radius,
        halfH,
        homeX: sp.x,
        homeY: y,
        homeZ: sp.z,
      });
    }
  }

  /**
   * Applies a real Jolt Physics directional impulse to any dynamic street prop hit near a bullet impact.
   */
  public applyBulletImpulse(
    hitPos: THREE.Vector3,
    dir: THREE.Vector3,
    strength = 18
  ): boolean {
    if (!this.ready || !this.jolt || !this.bodyInterface) return false;
    const J = this.jolt;
    let hitAny = false;
    for (const p of this.dynamicProps) {
      const dx = p.mesh.position.x - hitPos.x;
      const dy = p.mesh.position.y - hitPos.y;
      const dz = p.mesh.position.z - hitPos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= p.radius + 0.65) {
        const imp = new J.Vec3(dir.x * strength, Math.max(2.5, dir.y * strength + 3.4), dir.z * strength);
        const ang = new J.Vec3(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6
        );
        this.bodyInterface.ActivateBody(p.bodyId);
        this.bodyInterface.AddImpulse(p.bodyId, imp);
        this.bodyInterface.AddAngularImpulse(p.bodyId, ang);
        J.destroy(imp);
        J.destroy(ang);
        hitAny = true;
      }
    }
    return hitAny;
  }

  /**
   * Knocks dynamic Jolt street props cleanly when bumped by the player or a moving vehicle.
   */
  public applySphereBump(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    radius: number,
    forceScale = 1.0
  ): void {
    if (!this.ready || !this.jolt || !this.bodyInterface) return;
    const J = this.jolt;
    for (const p of this.dynamicProps) {
      const dx = p.mesh.position.x - x;
      const dz = p.mesh.position.z - z;
      const dy = Math.abs(p.mesh.position.y - y);
      if (dy > 2.2) continue;
      const dist = Math.hypot(dx, dz);
      const minDist = radius + p.radius;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        const speed = Math.max(3.5, Math.hypot(vx, vz));
        const mag = Math.min(48, speed * 2.2 * forceScale);
        const imp = new J.Vec3(nx * mag + vx * 0.45, Math.min(12, 2.4 + speed * 0.35), nz * mag + vz * 0.45);
        const ang = new J.Vec3(-nz * mag * 0.16, (Math.random() - 0.5) * 3, nx * mag * 0.16);
        this.bodyInterface.ActivateBody(p.bodyId);
        this.bodyInterface.AddImpulse(p.bodyId, imp);
        this.bodyInterface.AddAngularImpulse(p.bodyId, ang);
        J.destroy(imp);
        J.destroy(ang);
      }
    }
  }

  /**
   * Spawns real Jolt rigid-body physical debris chunks (concrete chips, metal shards)
   * that tumble and bounce off roads, curbs, and buildings.
   */
  public spawnDebrisBurst(
    pos: THREE.Vector3,
    normal: THREE.Vector3,
    count = 3,
    colorHex = 0x71717a
  ): void {
    if (!this.ready || !this.jolt || !this.bodyInterface || !this.rootGroup.visible) return;
    const J = this.jolt;

    let mat = this.debrisMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.9,
        metalness: 0.08,
        envMapIntensity: 0.04,
      });
      this.debrisMats.set(colorHex, mat);
    }

    for (let i = 0; i < count; i++) {
      if (this.debris.length >= this.maxDebris) {
        const oldest = this.debris.shift();
        if (oldest) {
          this.bodyInterface.RemoveBody(oldest.bodyId);
          this.bodyInterface.DestroyBody(oldest.bodyId);
          J.destroy(oldest.bodyId);
          this.rootGroup.remove(oldest.mesh);
        }
      }

      const he = new J.Vec3(0.07, 0.05, 0.06);
      const shape = new J.BoxShape(he, 0.01);
      const sx = pos.x + normal.x * 0.12 + (Math.random() - 0.5) * 0.14;
      const sy = Math.max(0.24, pos.y + normal.y * 0.12 + Math.random() * 0.08);
      const sz = pos.z + normal.z * 0.12 + (Math.random() - 0.5) * 0.14;
      const rpos = new J.RVec3(sx, sy, sz);
      const rot = new J.Quat(0, 0, 0, 1);
      const bcs = new J.BodyCreationSettings(
        shape,
        rpos,
        rot,
        J.EMotionType_Dynamic,
        LAYER_MOVING
      );
      bcs.mFriction = 0.68;
      bcs.mRestitution = 0.38;
      const rawId = this.bodyInterface.CreateAndAddBody(bcs, J.EActivation_Activate);
      const bodyId = new J.BodyID(rawId.GetIndexAndSequenceNumber());
      J.destroy(bcs);
      J.destroy(rpos);
      J.destroy(rot);
      J.destroy(he);

      const vx = normal.x * (2.6 + Math.random() * 3.8) + (Math.random() - 0.5) * 3.6;
      const vy = Math.max(1.8, normal.y * 3.4 + 1.8 + Math.random() * 2.8);
      const vz = normal.z * (2.6 + Math.random() * 3.8) + (Math.random() - 0.5) * 3.6;
      const vel = new J.Vec3(vx, vy, vz);
      const ang = new J.Vec3(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14
      );
      this.bodyInterface.SetLinearAndAngularVelocity(bodyId, vel, ang);
      J.destroy(vel);
      J.destroy(ang);

      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(sx, sy, sz);
      const sc = 0.65 + Math.random() * 0.7;
      mesh.scale.setScalar(sc);
      this.rootGroup.add(mesh);

      this.debris.push({
        bodyId,
        mesh,
        life: 3.4 + Math.random() * 1.4,
      });
    }
  }

  public step(dt: number): void {
    if (!this.ready || !this.joltInterface || !this.bodyInterface || !this.rootGroup.visible) return;
    const clampedDt = Math.min(dt, 1 / 30);
    const subSteps = clampedDt > 1 / 55 ? 2 : 1;
    this.joltInterface.Step(clampedDt, subSteps);

    for (const p of this.dynamicProps) {
      if (!this.bodyInterface.IsActive(p.bodyId)) continue;
      const pos = this.bodyInterface.GetPosition(p.bodyId);
      const rot = this.bodyInterface.GetRotation(p.bodyId);
      p.mesh.position.set(pos.GetX(), pos.GetY(), pos.GetZ());
      p.mesh.quaternion.set(rot.GetX(), rot.GetY(), rot.GetZ(), rot.GetW());
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= clampedDt;
      if (d.life <= 0) {
        this.bodyInterface.RemoveBody(d.bodyId);
        this.bodyInterface.DestroyBody(d.bodyId);
        this.jolt?.destroy(d.bodyId);
        this.rootGroup.remove(d.mesh);
        this.debris.splice(i, 1);
        continue;
      }
      const pos = this.bodyInterface.GetPosition(d.bodyId);
      const rot = this.bodyInterface.GetRotation(d.bodyId);
      d.mesh.position.set(pos.GetX(), pos.GetY(), pos.GetZ());
      d.mesh.quaternion.set(rot.GetX(), rot.GetY(), rot.GetZ(), rot.GetW());
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    this.scene.remove(this.rootGroup);
    if (this.jolt && this.bodyInterface) {
      for (const d of this.debris) {
        this.bodyInterface.RemoveBody(d.bodyId);
        this.bodyInterface.DestroyBody(d.bodyId);
        this.jolt.destroy(d.bodyId);
      }
      for (const p of this.dynamicProps) {
        this.bodyInterface.RemoveBody(p.bodyId);
        this.bodyInterface.DestroyBody(p.bodyId);
        this.jolt.destroy(p.bodyId);
      }
      for (const sid of this.staticBodyIds) {
        this.bodyInterface.RemoveBody(sid);
        this.bodyInterface.DestroyBody(sid);
        this.jolt.destroy(sid);
      }
    }
    this.debris = [];
    this.dynamicProps = [];
    this.staticBodyIds = [];
    if (this.jolt && this.joltInterface) {
      this.jolt.destroy(this.joltInterface);
      this.joltInterface = null;
    }
    this.coneMat.dispose();
    this.coneBandMat.dispose();
    this.coneBaseMat.dispose();
    this.crateMat.dispose();
    this.crateTrimMat.dispose();
    this.drumMat.dispose();
    this.debrisGeo.dispose();
    this.debrisMats.forEach((m) => m.dispose());
    this.debrisMats.clear();
  }
}
