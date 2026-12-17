import * as THREE from 'three';

/**
 * Enterable buildings & flat court pads that sit cleanly on leveled hillside terraces
 * at their local hill elevation so interiors, furniture, doors, and courts remain 100% level
 * while surrounding streets and neighborhoods undulate organically around them.
 */
interface FlatTerracePad {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  blend: number;
}

const TERRACE_PADS: FlatTerracePad[] = [
  // 4 Walk-in Gang Hideouts
  { x: -95.5, z: -44.2, halfX: 11.5, halfZ: 10.5, blend: 12 },
  { x: 94.5, z: 44.2, halfX: 14.5, halfZ: 11.5, blend: 12 },
  { x: 50.5, z: -136, halfX: 14.0, halfZ: 13.5, blend: 12 },
  { x: -50.5, z: 136, halfX: 13.0, halfZ: 12.0, blend: 12 },
  // 5 Enterable Walk-in Commercial Shops
  { x: -26, z: -24, halfX: 9.5, halfZ: 9.5, blend: 10 },
  { x: -17.5, z: -80, halfX: 7.0, halfZ: 8.5, blend: 9 },
  { x: 26, z: 24, halfX: 9.5, halfZ: 9.5, blend: 10 },
  { x: -17.5, z: 80, halfX: 7.0, halfZ: 8.5, blend: 9 },
  { x: 17.5, z: 80, halfX: 7.0, halfZ: 8.5, blend: 9 },
  // Central Peachtree Traffic Circle Roundabout crown
  { x: 0, z: 0, halfX: 13.5, halfZ: 13.5, blend: 15 },
];

function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let o = 0; o < octaves; o++) {
    val += amp * noise2D(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

/**
 * Raw un-terraced Atlanta Piedmont urban elevation inside the playable city.
 * Produces unmistakable, driveable rolling hills (~-2.4m valley hollows up to +6.4m ridges)
 * inspired by real Atlanta's Peachtree Ridge, West End knolls, Bankhead bluffs, and Southside creek dip.
 */
function sampleRawCityHill(x: number, z: number): number {
  // 1. North Peachtree Ridge & Midtown Crest (rises organically northward & curves NW-NE)
  const ridgeCurve = Math.sin(x * 0.014) * 26;
  const northRidge = THREE.MathUtils.smoothstep(-(z - ridgeCurve), 22, 168) * 5.2;

  // 2. West End / Bouldercrest Rolling Knoll (NW/W district hill)
  const westDist = Math.hypot((x + 128) * 0.85, (z + 24) * 1.05);
  const westKnoll = Math.max(0, 1 - westDist / 118);
  const westHill = westKnoll * westKnoll * 4.4;

  // 3. Bankhead / Grape St. East Bluff (E/SE terraced rise)
  const eastDist = Math.hypot((x - 132) * 0.88, (z - 28) * 1.02);
  const eastKnoll = Math.max(0, 1 - eastDist / 116);
  const eastHill = eastKnoll * eastKnoll * 4.1;

  // 4. Southside Creek Hollow / Old Nat'l Valley Dip (gentle wide basin dipping to -2.2m)
  const valleyDist = Math.hypot((x + 12) * 0.72, (z - 96) * 1.15);
  const valleyMask = Math.max(0, 1 - valleyDist / 96);
  const valleyDip = -valleyMask * valleyMask * 2.35;

  // 5. Central Peachtree Roundabout gentle crown (+0.65m so avenues slope naturally down from center)
  const centerDist = Math.hypot(x, z);
  const centerCrown = Math.max(0, 1 - centerDist / 48);
  const crown = centerCrown * centerCrown * 0.72;

  // 6. Broad diagonal Piedmont undulations (angled at ~32 deg so hills NEVER align with the street grid!)
  const rx = x * 0.848 + z * 0.53;
  const rz = -x * 0.53 + z * 0.848;
  const undulation =
    Math.sin(rx * 0.024 + 0.6) * Math.cos(rz * 0.021 - 0.4) * 1.35 +
    (fbm(rx * 0.0085 + 3.7, rz * 0.0085 - 2.1, 3) - 0.5) * 2.2;

  return northRidge + westHill + eastHill + valleyDip + crown + undulation;
}

// Precompute exact terrace elevations for each flat pad
const TERRACE_PAD_HEIGHTS: number[] = TERRACE_PADS.map((p) => sampleRawCityHill(p.x, p.z));

/**
 * Shared Analytic City Ground Elevation (meters) used across the entire game:
 * - mapBuilder.ts (subdivided roads, sidewalks, roundabout, BeltLine trails, buildings, colliders)
 * - engine.ts (player walking/jumping, vehicles with slope pitch/roll, NPCs, cops, pickups, VFX)
 * - joltPhysics.ts (rigid-body terrain mesh so cones/crates/debris roll downhill)
 * - recastNav.ts (3D sloped NavMesh pathfinding)
 * - Terrain3DSystem (seamless transition into outer Georgia Piedmont foothills & Stone Mountain)
 */
export function getCityElevation(x: number, z: number): number {
  let h = sampleRawCityHill(x, z);

  // Smoothly terrace enterable hideouts, shops & the central roundabout crown
  for (let i = 0; i < TERRACE_PADS.length; i++) {
    const p = TERRACE_PADS[i];
    const dx = Math.max(0, Math.abs(x - p.x) - p.halfX);
    const dz = Math.max(0, Math.abs(z - p.z) - p.halfZ);
    const d = Math.hypot(dx, dz);
    if (d < p.blend) {
      const t = 1 - THREE.MathUtils.smoothstep(d, 0, p.blend);
      h = THREE.MathUtils.lerp(h, TERRACE_PAD_HEIGHTS[i], t);
    }
  }

  return h;
}

/**
 * Fast finite-difference surface normal of the playable city topography at (x, z).
 * Used to align vehicle pitch/roll suspension, road markings, and physics rebounds to hill slopes.
 */
export function getCityNormal(
  x: number,
  z: number,
  target = new THREE.Vector3()
): THREE.Vector3 {
  const eps = 1.25;
  const hL = getCityElevation(x - eps, z);
  const hR = getCityElevation(x + eps, z);
  const hD = getCityElevation(x, z - eps);
  const hU = getCityElevation(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

/**
 * Terrain3D: Multi-layer sculpted 3D heightfield terrain system seamlessly extending
 * Zone 6 Atlanta's undulating playable hills into surrounding Georgia Piedmont ridges,
 * red clay bluffs, Stone Mountain granite dome, creek valleys, and instanced Piedmont pine groves.
 */
export class Terrain3DSystem {
  private group = new THREE.Group();
  private terrainMesh: THREE.Mesh;
  private terrainMat: THREE.MeshStandardMaterial;
  private pineTrunkMesh: THREE.InstancedMesh;
  private pineCrownMesh: THREE.InstancedMesh;
  private pineTrunkMat: THREE.MeshStandardMaterial;
  private pineCrownMat: THREE.MeshStandardMaterial;

  // Playable city half-extents (seamless elevation handoff right at the expanded 1.6x city edge)
  private readonly cityHalfX = 296;
  private readonly cityHalfZ = 242;
  private readonly size = 1720;
  private readonly segs = 168;

  constructor(scene: THREE.Scene) {
    this.group.name = 'Terrain3DLandscape';

    const geo = new THREE.PlaneGeometry(this.size, this.size, this.segs, this.segs);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;
    const colors = new Float32Array(count * 3);

    // 1. Sculpt 3D heightfield vertices (matches getCityElevation inside city, rises into foothills outside)
    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const h = this.sampleHeight(x, z);
      posAttr.setY(i, h);
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();

    // 2. Slope + elevation + FBM biome splat-blending (Georgia Red Clay, Piedmont Grass, Granite Ridge, Creek Loam)
    const normAttr = geo.attributes.normal as THREE.BufferAttribute;
    const cVerge = new THREE.Color(0x3a3e44);     // Urban gravel/asphalt shoulder
    const cLoam = new THREE.Color(0x3a4431);      // Creek valley dark loam
    const cGrass = new THREE.Color(0x495e39);     // Piedmont meadow grass
    const cRedClay = new THREE.Color(0x804b33);   // Iconic Georgia red clay slopes
    const cGranite = new THREE.Color(0x6b6f75);   // Stone Mountain granite ridge
    const cTmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const ny = Math.max(0, Math.min(1, normAttr.getY(i)));
      const slope = 1.0 - ny;

      const outerMask = this.getOuterHillBlend(x, z);
      const patch = fbm(x * 0.018 + 7.1, z * 0.018 - 3.4, 4);

      const elevT = THREE.MathUtils.clamp((y + 2.0) / 14.0, 0, 1);
      cTmp.copy(cLoam).lerp(cGrass, THREE.MathUtils.clamp(elevT * 0.85 + patch * 0.35, 0, 1));

      // Steep bluffs expose Georgia red clay
      const clayT = THREE.MathUtils.smoothstep(slope, 0.07, 0.28);
      cTmp.lerp(cRedClay, clayT * 0.84);

      // High ridges expose weathered Piedmont granite
      const graniteT =
        THREE.MathUtils.smoothstep(y, 16, 36) * THREE.MathUtils.clamp(0.45 + slope * 2.2, 0, 1);
      cTmp.lerp(cGranite, graniteT * 0.88);

      // Blend cleanly into dark urban gravel shoulder right along the city edge
      cTmp.lerp(cVerge, 1.0 - outerMask);

      const micro = 0.92 + hash2(Math.floor(x * 0.25), Math.floor(z * 0.25)) * 0.16;
      colors[i * 3] = Math.min(1, cTmp.r * micro);
      colors[i * 3 + 1] = Math.min(1, cTmp.g * micro);
      colors[i * 3 + 2] = Math.min(1, cTmp.b * micro);
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Strictly matte PBR material (zero clearcoat / zero plastic gloss!)
    this.terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.06,
    });

    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.group.add(this.terrainMesh);

    // 3. Populate sculpted rolling foothills with instanced Georgia Piedmont pine trees
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 4.4, 6);
    trunkGeo.translate(0, 2.2, 0);
    const crownGeo = new THREE.ConeGeometry(2.6, 8.8, 7);
    crownGeo.translate(0, 7.6, 0);

    this.pineTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x4b382a,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.04,
    });
    this.pineCrownMat = new THREE.MeshStandardMaterial({
      color: 0x2d452c,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.05,
    });

    const treePositions: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
    for (let i = 0; i < 620; i++) {
      const angle = (i / 620) * Math.PI * 2 + hash2(i, 19) * 0.09;
      const dist = 310 + hash2(i, 41) * 390;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      // Leave the North Downtown skyline corridor & suspension bridge view cleanly framed
      if (tz < -265 && Math.abs(tx) < 235) continue;
      if (Math.abs(tx) < this.cityHalfX + 14 && Math.abs(tz) < this.cityHalfZ + 14) continue;
      const ty = this.sampleHeight(tx, tz);
      if (ty < -2.0 || ty > 36) continue;
      treePositions.push({
        x: tx,
        y: ty - 0.35,
        z: tz,
        scale: 0.85 + hash2(i, 73) * 1.0,
        rot: hash2(i, 97) * Math.PI * 2,
      });
    }

    this.pineTrunkMesh = new THREE.InstancedMesh(trunkGeo, this.pineTrunkMat, treePositions.length);
    this.pineCrownMesh = new THREE.InstancedMesh(crownGeo, this.pineCrownMat, treePositions.length);
    const dummy = new THREE.Object3D();
    const shadeCol = new THREE.Color();

    for (let i = 0; i < treePositions.length; i++) {
      const tp = treePositions[i];
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.rot, 0);
      dummy.scale.set(tp.scale, tp.scale * (0.92 + hash2(i, 13) * 0.28), tp.scale);
      dummy.updateMatrix();
      this.pineTrunkMesh.setMatrixAt(i, dummy.matrix);
      this.pineCrownMesh.setMatrixAt(i, dummy.matrix);

      shadeCol.setHSL(0.31 + (hash2(i, 59) - 0.5) * 0.04, 0.24, 0.2 + hash2(i, 83) * 0.07);
      this.pineCrownMesh.setColorAt(i, shadeCol);
    }
    this.pineTrunkMesh.instanceMatrix.needsUpdate = true;
    this.pineCrownMesh.instanceMatrix.needsUpdate = true;
    if (this.pineCrownMesh.instanceColor) this.pineCrownMesh.instanceColor.needsUpdate = true;
    this.pineTrunkMesh.computeBoundingSphere();
    this.pineCrownMesh.computeBoundingSphere();

    this.group.add(this.pineTrunkMesh, this.pineCrownMesh);
    scene.add(this.group);
  }

  public getRoot(): THREE.Group {
    return this.group;
  }

  public setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  /**
   * 0 inside the playable city perimeter; smoothly ramps to 1 across the outer Piedmont hills.
   */
  private getOuterHillBlend(x: number, z: number): number {
    const dx = Math.max(0, Math.abs(x) - this.cityHalfX);
    const dz = Math.max(0, Math.abs(z) - this.cityHalfZ);
    const edgeDist = Math.hypot(dx, dz);
    return THREE.MathUtils.smoothstep(edgeDist, 2, 72);
  }

  /**
   * Continuous world heightfield (meters):
   * - Inside playable city: tracks getCityElevation(x, z) - 0.12 (tucked cleanly beneath subdivided asphalt)
   * - Beyond city edge: rises seamlessly into dramatic Georgia Piedmont hills & Stone Mountain dome
   */
  public sampleHeight(x: number, z: number): number {
    const cityH = getCityElevation(
      THREE.MathUtils.clamp(x, -this.cityHalfX, this.cityHalfX),
      THREE.MathUtils.clamp(z, -this.cityHalfZ, this.cityHalfZ)
    );
    const outerBlend = this.getOuterHillBlend(x, z);
    if (outerBlend <= 0.0001) {
      // Deeply recess Terrain3D inside playable city so 9m triangles never poke through asphalt/valleys,
      // rising smoothly only right at the outer city edge where foothills begin.
      const edgeMarginX = this.cityHalfX - Math.abs(x);
      const edgeMarginZ = this.cityHalfZ - Math.abs(z);
      const minMargin = Math.min(edgeMarginX, edgeMarginZ);
      const sinkDepth = THREE.MathUtils.lerp(0.24, 2.8, THREE.MathUtils.smoothstep(minMargin, 0, 22));
      return cityH - sinkDepth;
    }

    const broad = fbm(x * 0.0045 + 11.3, z * 0.0045 - 5.7, 4) * 30.0 - 4.0;
    const ridges = Math.abs(fbm(x * 0.011 - 4.2, z * 0.011 + 8.9, 4) * 2 - 1) * 11.5;

    // Iconic East Atlanta Stone Mountain granite dome silhouette on the eastern horizon
    const smDist = Math.hypot(x - 450, z - 85);
    const stoneMountain = Math.max(0, 1 - smDist / 235);
    const dome = stoneMountain * stoneMountain * 48.0;

    // Keep the North skyline/bridge corridor gently terraced so towers & bridge stand proud
    const northCorridor =
      z < -185 ? 1.0 - 0.62 * THREE.MathUtils.smoothstep(220 - Math.abs(x), 0, 150) : 1.0;

    const outerH = (broad + ridges) * northCorridor + dome;
    return cityH - 0.24 * (1 - outerBlend) + outerH * outerBlend;
  }

  public sampleNormal(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
    const eps = 1.5;
    const hL = this.sampleHeight(x - eps, z);
    const hR = this.sampleHeight(x + eps, z);
    const hD = this.sampleHeight(x, z - eps);
    const hU = this.sampleHeight(x, z + eps);
    return target.set(hL - hR, 2 * eps, hD - hU).normalize();
  }

  public dispose(): void {
    this.terrainMesh.geometry.dispose();
    this.terrainMat.dispose();
    this.pineTrunkMesh.geometry.dispose();
    this.pineCrownMesh.geometry.dispose();
    this.pineTrunkMat.dispose();
    this.pineCrownMat.dispose();
    this.group.parent?.remove(this.group);
  }
}
