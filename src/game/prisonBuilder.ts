import * as THREE from 'three';
import { GANGS, GangId, HandSignPose } from './types';
import { WorldBoxCollider } from './mapBuilder';
import { buildCashFanProp, CharacterPbrMaps, CharacterRig, WeaponRig } from './models';
import { getCharacterFaceTexture } from './characterTextures';

function buildLimbSegment(
  radiusTop: number,
  radiusBottom: number,
  length: number,
  radialSegments = 10
): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments);
}

export const PRISON_ORIGIN_X = 600;
export const PRISON_ORIGIN_Z = 0;
export const PRISON_FLOOR2_Y = 3.6;

export interface PrisonWalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Constant height if flat, or start height along rampAxis if stair */
  yStart: number;
  yEnd: number;
  rampAxis?: 'z' | 'x';
  /** For ramps: z (or x) coordinate corresponding to yStart and yEnd */
  rampFrom?: number;
  rampTo?: number;
}

export interface PrisonShankSpawn {
  id: string;
  x: number;
  y: number;
  z: number;
  block: 'Block A' | 'Block B';
  floor: 1 | 2;
  locationLabel: string;
  mesh: THREE.Group;
  collected: boolean;
  respawnTimer: number;
}

export interface PrisonSpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
  block: 'Block A' | 'Block B';
  floor: 1 | 2;
  cellLabel: string;
}

export interface PrisonInteractiveStation {
  id: string;
  kind: 'prison_bail' | 'prison_work' | 'prison_meal';
  x: number;
  y: number;
  z: number;
  label: string;
  sublabel: string;
}

export interface BuiltPrison {
  root: THREE.Group;
  lights: THREE.PointLight[];
  lockdownBeaconMats: THREE.MeshBasicMaterial[];
  colliders: WorldBoxCollider[];
  surfaces: PrisonWalkSurface[];
  playerSpawns: PrisonSpawnPoint[];
  inmateSpawns: PrisonSpawnPoint[];
  guardSpawns: PrisonSpawnPoint[];
  patrolWaypoints: { x: number; y: number; z: number; block: 'Block A' | 'Block B'; floor: 1 | 2 }[];
  shankSpawns: PrisonShankSpawn[];
  stations: PrisonInteractiveStation[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface InmateRig extends CharacterRig {
  shankMesh: THREE.Group;
  inmateNumber: string;
}

export interface PrisonGuardRig extends CharacterRig {
  batonMesh: THREE.Group;
  badgeNumber: string;
}

export interface FpsPrisonMeleeRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  shankMesh: THREE.Group;
  cashProp: THREE.Group;
  applyHandPose: (pose: HandSignPose) => void;
}

/** Generate a realistic 5-digit Fulton County Corrections inmate ID (e.g., "48291"). */
export function generateInmateNumber(seed?: number): string {
  const n =
    seed !== undefined
      ? 10000 + ((Math.abs(Math.floor(seed * 7919 + 13477)) * 37) % 89999)
      : 10000 + Math.floor(Math.random() * 89999);
  return String(n);
}

/** Procedurally paints the institutional orange jumpsuit back with random inmate ID number. */
function makeInmateBackTexture(inmateNumber: string, gangId: GangId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  // Institutional orange cotton jumpsuit fabric
  g.fillStyle = '#ea580c';
  g.fillRect(0, 0, 256, 256);

  // Subtle woven cotton texture & shoulder/side seams
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < 256; y += 6) {
    g.fillRect(0, y, 256, 2);
  }
  g.strokeStyle = '#9a3412';
  g.lineWidth = 5;
  g.strokeRect(8, 8, 240, 240);

  // Top institutional stencil header
  g.fillStyle = '#111114';
  g.font = 'bold 20px "JetBrains Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FULTON CO. DOC', 128, 48);

  // Subtle divider line
  g.fillStyle = '#18181b';
  g.fillRect(36, 68, 184, 4);

  // Bold stenciled random 5-digit inmate number across the back
  g.fillStyle = '#09090b';
  g.font = 'bold 62px "JetBrains Mono", monospace';
  g.fillText(inmateNumber, 128, 132);

  // Bottom INMATE stamp
  g.fillStyle = '#18181b';
  g.fillRect(36, 174, 184, 3);
  g.font = 'bold 22px "Oswald", sans-serif';
  g.fillText('INMATE', 128, 200);

  // Small gang marker bar at bottom hem (subtle institutional colored wrist/hem tag)
  g.fillStyle = GANGS[gangId].primaryHex;
  g.fillRect(58, 224, 140, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedurally paints crisp institutional signs ("BLOCK A", "BLOCK B", "A-101", etc.). */
function makePrisonSignTexture(
  title: string,
  subtitle: string,
  accentHex = '#f97316',
  bgHex = '#181c24'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d')!;

  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 192);

  g.fillStyle = accentHex;
  g.fillRect(0, 0, 512, 16);
  g.fillRect(0, 176, 512, 16);

  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 4;
  g.strokeRect(10, 22, 492, 148);

  g.fillStyle = '#f8fafc';
  g.font = 'bold 74px "Oswald", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(title, 256, 84);

  g.fillStyle = '#cbd5e1';
  g.font = 'bold 26px "JetBrains Mono", monospace';
  g.fillText(subtitle, 256, 142);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedurally paints concrete cinderblock wall texture for prison blocks. */
function makeCinderblockTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  g.fillStyle = '#6c727a';
  g.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 104 + ((r * 17 + col * 31) & 15) - 7;
      g.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 8})`;
      g.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  // Subtle institutional grime & mortar lines
  g.fillStyle = 'rgba(20, 24, 28, 0.14)';
  for (let i = 0; i < 65; i++) {
    g.fillRect((i * 43) % 256, (i * 71) % 256, 6, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

/** Procedurally paints polished institutional prison concrete floor texture. */
function makePrisonFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  g.fillStyle = '#4c525a';
  g.fillRect(0, 0, 256, 256);

  // Expansion joint concrete tiles
  g.strokeStyle = '#333840';
  g.lineWidth = 3;
  g.strokeRect(2, 2, 124, 124);
  g.strokeRect(130, 2, 124, 124);
  g.strokeRect(2, 130, 124, 124);
  g.strokeRect(130, 130, 124, 124);

  g.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 90; i++) {
    g.fillRect((i * 53) % 256, (i * 29) % 256, 10, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.needsUpdate = true;
  return tex;
}

/** Composite 5-part 3D Prison Shank (ground steel blade + electrical tape wrap + pommel). */
export function buildShankModel(scale = 1): THREE.Group {
  const grp = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd4dbe4,
    metalness: 0.9,
    roughness: 0.24,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.96,
    roughness: 0.14,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    metalness: 0.05,
    roughness: 0.85,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0xc2b280,
    metalness: 0.02,
    roughness: 0.92,
  });

  // 1. Wrapped grip handle (along -Z so tip points forward when held)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.125, 10), tapeMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.02;
  grp.add(handle);

  // 2. Cloth wrap rings for grip texture
  const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0045, 6, 12), clothMat);
  wrap1.position.z = -0.01;
  grp.add(wrap1);
  const wrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0045, 6, 12), clothMat);
  wrap2.position.z = 0.045;
  grp.add(wrap2);

  // 3. Improvised steel guard collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.022, 0.014), steelMat);
  collar.position.z = -0.044;
  grp.add(collar);

  // 4. Sharpened flat steel shank shaft
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.14), steelMat);
  blade.position.z = -0.118;
  grp.add(blade);

  // 5. Tapered razor tip (4-sided pyramid cone)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.068, 4), edgeMat);
  tip.rotation.x = -Math.PI / 2;
  tip.rotation.z = Math.PI / 4;
  tip.scale.set(0.65, 1, 1.15);
  tip.position.z = -0.218;
  grp.add(tip);

  grp.scale.setScalar(scale);
  return grp;
}

/**
 * Resolves exact floor/stair elevation inside the 2-floor Fulton County Jail.
 * Smoothly handles Floor 1 (0m), Floor 2 catwalks/cells/skybridge (3.6m), and both staircases.
 */
export function getPrisonFloorHeight(
  surfaces: PrisonWalkSurface[],
  x: number,
  z: number,
  currentY: number
): number {
  let bestY = 0;
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    let h = s.yStart;
    if (s.rampAxis === 'z' && s.rampFrom !== undefined && s.rampTo !== undefined) {
      const t = THREE.MathUtils.clamp((z - s.rampFrom) / (s.rampTo - s.rampFrom), 0, 1);
      h = THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
    } else if (s.rampAxis === 'x' && s.rampFrom !== undefined && s.rampTo !== undefined) {
      const t = THREE.MathUtils.clamp((x - s.rampFrom) / (s.rampTo - s.rampFrom), 0, 1);
      h = THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
    }
    // Only snap onto surfaces we can step up to (<= 0.95m above current feet)
    if (h <= currentY + 0.95 && h > bestY) {
      bestY = h;
    }
  }
  return bestY;
}

/** Returns which wing ("Block A", "Block B", or "Guard Hall") and floor (1 or 2) a coordinate is in. */
export function getPrisonLocationInfo(
  x: number,
  y: number
): { block: 'Block A' | 'Block B' | 'Guard Hall'; floor: 1 | 2 } {
  const localX = x - PRISON_ORIGIN_X;
  const block: 'Block A' | 'Block B' | 'Guard Hall' =
    localX < -2.6 ? 'Block A' : localX > 2.6 ? 'Block B' : 'Guard Hall';
  const floor: 1 | 2 = y >= PRISON_FLOOR2_Y * 0.55 ? 2 : 1;
  return { block, floor };
}

/**
 * Constructs the complete 2-floor, 2-block (Block A & Block B) Fulton County Jail interior
 * centered at (PRISON_ORIGIN_X = 600, 0, 0).
 */
export function buildPrisonInterior(): BuiltPrison {
  const root = new THREE.Group();
  root.name = 'fulton_county_prison';
  const ox = PRISON_ORIGIN_X;
  const oz = PRISON_ORIGIN_Z;

  const colliders: WorldBoxCollider[] = [];
  const surfaces: PrisonWalkSurface[] = [];
  const playerSpawns: PrisonSpawnPoint[] = [];
  const inmateSpawns: PrisonSpawnPoint[] = [];
  const patrolWaypoints: BuiltPrison['patrolWaypoints'] = [];
  const shankSpawns: PrisonShankSpawn[] = [];
  const lights: THREE.PointLight[] = [];

  const cinderTex = makeCinderblockTexture();
  const floorTex = makePrisonFloorTexture();

  const wallMat = new THREE.MeshStandardMaterial({
    map: cinderTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.9,
    metalness: 0.05,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2a303a,
    roughness: 0.42,
    metalness: 0.78,
  });
  const steelChromeMat = new THREE.MeshStandardMaterial({
    color: 0xb8c2ce,
    roughness: 0.28,
    metalness: 0.88,
  });
  const catwalkMat = new THREE.MeshStandardMaterial({
    color: 0x454c56,
    roughness: 0.52,
    metalness: 0.65,
  });
  const mattressMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.92,
    metalness: 0.0,
  });
  const pillowMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.9,
    metalness: 0.0,
  });
  const tableTopMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.48,
    metalness: 0.55,
  });
  const safetyOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.58,
    metalness: 0.12,
  });
  const guardGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.16,
    metalness: 0.65,
    transparent: true,
    opacity: 0.76,
  });
  const lightTubeMat = new THREE.MeshBasicMaterial({
    color: 0xf0f6ff,
  });

  const addBox = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    solid = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(ox + cx, cy, oz + cz);
    root.add(mesh);
    if (solid) {
      colliders.push({
        minX: ox + cx - w / 2,
        maxX: ox + cx + w / 2,
        minY: cy - h / 2,
        maxY: cy + h / 2,
        minZ: oz + cz - d / 2,
        maxZ: oz + cz + d / 2,
      });
    }
    return mesh;
  };

  // --- OUTER SHELL: 44m wide (X: -22..+22) x 32m deep (Z: -16..+16) x 8.4m tall ---
  // Main Ground Floor Slab (Y = 0)
  addBox(0, -0.2, 0, 45, 0.4, 33, floorMat, false);
  // Industrial Concrete Ceiling (Y = 8.4)
  addBox(0, 8.5, 0, 45, 0.3, 33, ceilingMat, false);

  // Perimeter Exterior Walls
  addBox(-22.25, 4.2, 0, 0.5, 8.6, 33, wallMat, true); // West Wall (back of Block A cells)
  addBox(22.25, 4.2, 0, 0.5, 8.6, 33, wallMat, true); // East Wall (back of Block B cells)
  addBox(0, 4.2, -16.25, 45, 8.6, 0.5, wallMat, true); // North Wall
  addBox(0, 4.2, 16.25, 45, 8.6, 0.5, wallMat, true); // South Wall

  // Painted Orange Institutional Stripe around North & South walls
  addBox(0, 1.35, -15.96, 44, 0.24, 0.04, safetyOrangeMat, false);
  addBox(0, 1.35, 15.96, 44, 0.24, 0.04, safetyOrangeMat, false);
  addBox(0, PRISON_FLOOR2_Y + 1.35, -15.96, 44, 0.24, 0.04, safetyOrangeMat, false);
  addBox(0, PRISON_FLOOR2_Y + 1.35, 15.96, 44, 0.24, 0.04, safetyOrangeMat, false);

  // --- HELPER: BUILD ONE WING (BLOCK A = side -1, BLOCK B = side +1) ---
  // 5 Cells on Floor 1 (Y = 0) + 5 Cells on Floor 2 (Y = 3.6) = 10 cells per block (20 total!)
  const cellZCenters = [-12, -6, 0, 6, 12];
  const cellDepth = 5.0; // X depth of each cell (Block A: -22..-17, Block B: +17..+22)

  for (const side of [-1, 1] as const) {
    const blockName: 'Block A' | 'Block B' = side === -1 ? 'Block A' : 'Block B';
    const blockLetter = side === -1 ? 'A' : 'B';
    const cellBackX = side * 22;
    const cellFrontX = side * 17;
    const cellMidX = side * 19.5;
    const catwalkOuterX = side * 13.2; // Catwalk spans X from 13.2 to 17.0 (3.8m wide!)
    const catwalkMidX = side * 15.1;

    // 2nd Floor Slab over Cells + Catwalk (X from 13.2 to 22.0, thickness 0.22m, top at Y = 3.6)
    const slabCenterX = side * 17.6;
    const slabWidth = 8.8;
    addBox(slabCenterX, PRISON_FLOOR2_Y - 0.11, 0, slabWidth, 0.22, 32, catwalkMat, false);

    // Register Floor 2 walkable surface for cells + catwalk
    surfaces.push({
      minX: ox + Math.min(catwalkOuterX, cellBackX),
      maxX: ox + Math.max(catwalkOuterX, cellBackX),
      minZ: oz - 15.9,
      maxZ: oz + 15.9,
      yStart: PRISON_FLOOR2_Y,
      yEnd: PRISON_FLOOR2_Y,
    });

    // Steel Catwalk Railing along Dayroom Edge (X = side * 13.2, Y = 3.6..4.7)
    // Leave clean openings at Z = -2.4..+2.4 (Floor 2 Skybridge) and Z = 6.2..9.4 (Stair Landing)
    const railSegments: [number, number][] = [
      [-15.8, -2.5],
      [2.5, 6.2],
      [9.4, 15.8],
    ];
    for (const [z1, z2] of railSegments) {
      const len = z2 - z1;
      const midZ = (z1 + z2) * 0.5;
      // Top & mid horizontal steel rails
      addBox(catwalkOuterX, PRISON_FLOOR2_Y + 1.02, midZ, 0.1, 0.08, len, steelDarkMat, false);
      addBox(catwalkOuterX, PRISON_FLOOR2_Y + 0.55, midZ, 0.08, 0.06, len, steelDarkMat, false);
      // Collision barrier on Floor 2 only (minY = 3.6, maxY = 4.8) so player doesn't accidentally slip off
      colliders.push({
        minX: ox + catwalkOuterX - 0.15,
        maxX: ox + catwalkOuterX + 0.15,
        minY: PRISON_FLOOR2_Y,
        maxY: PRISON_FLOOR2_Y + 1.2,
        minZ: oz + z1,
        maxZ: oz + z2,
      });
      // Vertical railing posts
      const postCount = Math.max(2, Math.round(len / 1.8));
      for (let p = 0; p <= postCount; p++) {
        const pz = z1 + (len * p) / postCount;
        addBox(catwalkOuterX, PRISON_FLOOR2_Y + 0.52, pz, 0.07, 1.05, 0.07, steelDarkMat, false);
      }
    }

    // Steel Support Columns beneath the Floor 2 Catwalk
    for (const cz of [-14, -7, 0, 7, 14]) {
      addBox(catwalkOuterX, PRISON_FLOOR2_Y * 0.5, cz, 0.24, PRISON_FLOOR2_Y, 0.24, steelDarkMat, true);
    }

    // --- WALKABLE STEEL STAIRCASE (Floor 1 -> Floor 2) ---
    // Positioned alongside catwalk edge: X from side*10.4 to side*13.2 (2.8m wide!)
    // Starts at Z = +14.6 (Y = 0) and climbs smoothly to Z = +7.4 (Y = 3.6)
    const stairCenterX = side * 11.8;
    const stairWidth = 2.6;
    const stairZBottom = 14.6;
    const stairZTop = 7.4;
    const stepCount = 14;
    for (let s = 0; s < stepCount; s++) {
      const frac = (s + 0.5) / stepCount;
      const stepY = frac * PRISON_FLOOR2_Y;
      const stepZ = THREE.MathUtils.lerp(stairZBottom, stairZTop, frac);
      addBox(stairCenterX, stepY - 0.06, stepZ, stairWidth, 0.12, 0.56, catwalkMat, false);
    }
    // Side stringer rails on staircase
    const stairLen = Math.hypot(stairZBottom - stairZTop, PRISON_FLOOR2_Y);
    const stairAngle = Math.atan2(PRISON_FLOOR2_Y, stairZBottom - stairZTop);
    for (const edgeOff of [-1.25, 1.25]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, stairLen), steelDarkMat);
      rail.position.set(ox + stairCenterX + edgeOff, PRISON_FLOOR2_Y * 0.5 + 0.9, oz + (stairZBottom + stairZTop) * 0.5);
      rail.rotation.x = stairAngle;
      root.add(rail);
    }
    // Upper stair landing platform joining staircase directly into Floor 2 catwalk
    addBox(stairCenterX, PRISON_FLOOR2_Y - 0.11, 6.9, stairWidth, 0.22, 1.2, catwalkMat, false);

    // Register smooth stair ramp + landing surface
    surfaces.push({
      minX: ox + stairCenterX - stairWidth * 0.52,
      maxX: ox + stairCenterX + stairWidth * 0.52,
      minZ: oz + stairZTop - 0.2,
      maxZ: oz + stairZBottom + 0.35,
      yStart: 0,
      yEnd: PRISON_FLOOR2_Y,
      rampAxis: 'z',
      rampFrom: oz + stairZBottom,
      rampTo: oz + stairZTop,
    });
    surfaces.push({
      minX: ox + Math.min(stairCenterX - stairWidth * 0.52, catwalkOuterX),
      maxX: ox + Math.max(stairCenterX + stairWidth * 0.52, catwalkOuterX),
      minZ: oz + 6.2,
      maxZ: oz + 9.4,
      yStart: PRISON_FLOOR2_Y,
      yEnd: PRISON_FLOOR2_Y,
    });

    // --- BUILD 10 CELLS (5 on Floor 1, 5 on Floor 2) ---
    for (const floorIdx of [0, 1] as const) {
      const floorNum: 1 | 2 = floorIdx === 0 ? 1 : 2;
      const baseY = floorIdx === 0 ? 0 : PRISON_FLOOR2_Y;
      const cellHeight = 3.35;

      // Partition walls between cells at Z = -9, -3, +3, +9
      for (const divZ of [-9, -3, 3, 9]) {
        addBox(cellMidX, baseY + cellHeight * 0.5, divZ, cellDepth, cellHeight, 0.24, wallMat, true);
      }

      for (let ci = 0; ci < cellZCenters.length; ci++) {
        const cz = cellZCenters[ci];
        const cellLabel = `${blockLetter}-${floorNum}0${ci + 1}`;

        // Steel-bar front wall along cellFrontX with wide open 2.0m center doorway (cz - 1.0 .. cz + 1.0)
        // Left & right barred wings (each 2.0m wide)
        for (const wingSign of [-1, 1]) {
          const wingCenterZ = cz + wingSign * 2.0;
          // Top transom bar & bottom sill
          addBox(cellFrontX, baseY + cellHeight - 0.14, wingCenterZ, 0.14, 0.24, 1.9, steelDarkMat, false);
          // 6 vertical iron prison bars per wing
          for (let b = 0; b < 5; b++) {
            const bz = wingCenterZ - 0.8 + b * 0.4;
            const bar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.032, 0.032, cellHeight, 6),
              steelDarkMat
            );
            bar.position.set(ox + cellFrontX, baseY + cellHeight * 0.5, oz + bz);
            root.add(bar);
          }
          // Solid collision for the barred section (leaves 2.0m doorway completely clear!)
          colliders.push({
            minX: ox + cellFrontX - 0.16,
            maxX: ox + cellFrontX + 0.16,
            minY: baseY,
            maxY: baseY + cellHeight,
            minZ: oz + wingCenterZ - 0.95,
            maxZ: oz + wingCenterZ + 0.95,
          });
        }
        // Overhead lintel above open cell doorway
        addBox(cellFrontX, baseY + cellHeight - 0.24, cz, 0.16, 0.48, 2.05, steelDarkMat, false);

        // Cell Number Stencil Plate above doorway
        const plateTex = makePrisonSignTexture(cellLabel, `TIER ${floorNum}`, side === -1 ? '#f97316' : '#38bdf8', '#141820');
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(1.3, 0.44),
          new THREE.MeshBasicMaterial({ map: plateTex })
        );
        plate.position.set(ox + cellFrontX - side * 0.1, baseY + cellHeight - 0.24, oz + cz);
        plate.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        root.add(plate);

        // --- CELL INTERIOR FURNITURE: BUNK BED + STAINLESS TOILET/SINK ---
        const bunkX = cellBackX - side * 1.15;
        const bunkZ = cz - 1.55;
        // Bunk steel posts
        for (const px of [-0.55, 0.55]) {
          for (const pz of [-0.92, 0.92]) {
            addBox(bunkX + px, baseY + 0.92, bunkZ + pz, 0.07, 1.84, 0.07, steelDarkMat, false);
          }
        }
        // Lower & Upper Bunk Slabs + Mattresses + Pillows
        for (const bunkH of [0.46, 1.48]) {
          addBox(bunkX, baseY + bunkH, bunkZ, 1.12, 0.08, 1.88, steelDarkMat, false);
          addBox(bunkX, baseY + bunkH + 0.1, bunkZ, 1.02, 0.14, 1.78, mattressMat, false);
          addBox(bunkX, baseY + bunkH + 0.2, bunkZ - 0.62, 0.72, 0.11, 0.36, pillowMat, false);
        }
        // Bunk collider (walkable around it inside cell)
        colliders.push({
          minX: ox + bunkX - 0.62,
          maxX: ox + bunkX + 0.62,
          minY: baseY,
          maxY: baseY + 1.9,
          minZ: oz + bunkZ - 0.98,
          maxZ: oz + bunkZ + 0.98,
        });

        // Stainless Steel Institutional Toilet & Sink Combo in opposite back corner
        const toiletX = cellBackX - side * 0.62;
        const toiletZ = cz + 1.95;
        addBox(toiletX, baseY + 0.44, toiletZ, 0.64, 0.88, 0.68, steelChromeMat, true);
        addBox(toiletX - side * 0.36, baseY + 0.24, toiletZ, 0.34, 0.42, 0.44, steelChromeMat, false);

        // Register cell spawn points (right inside the cell doorway facing the dayroom)
        const sp: PrisonSpawnPoint = {
          x: ox + cellFrontX + side * 2.1,
          y: baseY,
          z: oz + cz + 0.35,
          yaw: side === -1 ? -Math.PI / 2 : Math.PI / 2,
          block: blockName,
          floor: floorNum,
          cellLabel,
        };
        if (side === -1 && floorNum === 1 && ci <= 2) {
          playerSpawns.push(sp);
        }
        inmateSpawns.push(sp);

        // Register Floor 2 catwalk patrol waypoints right outside cells
        if (floorNum === 2 && ci % 2 === 0) {
          patrolWaypoints.push({
            x: ox + catwalkMidX,
            y: PRISON_FLOOR2_Y,
            z: oz + cz,
            block: blockName,
            floor: 2,
          });
        }
      }
    }

    // --- DAYROOM FURNITURE (Ground Floor Y = 0) ---
    const dayroomX = side * 8.2;
    for (const tz of [-9.5, -2.5, 4.5]) {
      // Steel cafeteria/rec table
      addBox(dayroomX, 0.76, tz, 1.5, 0.08, 2.8, tableTopMat, false);
      addBox(dayroomX, 0.38, tz - 0.95, 0.14, 0.76, 0.14, steelDarkMat, false);
      addBox(dayroomX, 0.38, tz + 0.95, 0.14, 0.76, 0.14, steelDarkMat, false);
      // Attached steel benches
      addBox(dayroomX - 1.05, 0.44, tz, 0.42, 0.06, 2.7, tableTopMat, false);
      addBox(dayroomX + 1.05, 0.44, tz, 0.42, 0.06, 2.7, tableTopMat, false);
      colliders.push({
        minX: ox + dayroomX - 1.25,
        maxX: ox + dayroomX + 1.25,
        minY: 0,
        maxY: 0.85,
        minZ: oz + tz - 1.45,
        maxZ: oz + tz + 1.45,
      });
    }

    // Dayroom Patrol Waypoints (Floor 1)
    for (const wz of [-12, -5.5, 1.0, 9.5]) {
      patrolWaypoints.push({
        x: ox + side * 14.5,
        y: 0,
        z: oz + wz,
        block: blockName,
        floor: 1,
      });
    }
    patrolWaypoints.push({
      x: ox + side * 5.2,
      y: 0,
      z: oz + 0,
      block: blockName,
      floor: 1,
    });

    // Large Painted Wing Signage on North Wall & Floor Decal ("BLOCK A" / "BLOCK B")
    const signTex = makePrisonSignTexture(
      blockName.toUpperCase(),
      'TIER 1 & TIER 2 · FULTON CO.',
      side === -1 ? '#f97316' : '#38bdf8'
    );
    const northSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 2.4),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    northSign.position.set(ox + side * 11, 6.2, oz - 15.92);
    root.add(northSign);

    const floorDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 2.0),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, opacity: 0.82 })
    );
    floorDecal.rotation.x = -Math.PI / 2;
    floorDecal.position.set(ox + side * 11.5, 0.02, oz - 12.6);
    root.add(floorDecal);
  }

  // --- CENTRAL GUARD HALL & BLOCK A <-> BLOCK B CONNECTING BREEZEWAY (X = -3..+3) ---
  // Dividing security bars at X = -3.0 and X = +3.0 with wide open passages at Z = -3..+3 (both floors) and Z = 8..13 (Floor 1)
  for (const wallX of [-3.0, 3.0]) {
    // North solid/barred divider (Z = -16..-3.0)
    addBox(wallX, 4.2, -9.5, 0.28, 8.4, 13.0, wallMat, true);
    // Mid-South divider (Z = +3.0..+8.2)
    addBox(wallX, 4.2, 5.6, 0.28, 8.4, 5.2, wallMat, true);
    // Far-South divider (Z = +13.0..+16.0)
    addBox(wallX, 4.2, 14.5, 0.28, 8.4, 3.0, wallMat, true);
    // Overhead beam over passages
    addBox(wallX, 7.6, 0, 0.34, 1.6, 6.2, steelDarkMat, false);
    addBox(wallX, 5.6, 10.6, 0.34, 5.4, 4.8, wallMat, false);
    // Floor 2 solid wall blocking the south opening on floor 2 (so passage is on Floor 1 & Skybridge at Z=0)
    colliders.push({
      minX: ox + wallX - 0.2,
      maxX: ox + wallX + 0.2,
      minY: PRISON_FLOOR2_Y,
      maxY: 8.4,
      minZ: oz + 8.2,
      maxZ: oz + 13.0,
    });
  }

  // --- FLOOR 2 SKYBRIDGE CONNECTING BLOCK A CATWALK <-> BLOCK B CATWALK (Z = -2.4..+2.4, Y = 3.6) ---
  addBox(0, PRISON_FLOOR2_Y - 0.11, 0, 26.8, 0.22, 4.8, catwalkMat, false);
  // Skybridge steel railings along Z = -2.4 and Z = +2.4 (X = -13.2..+13.2)
  for (const rz of [-2.4, 2.4]) {
    addBox(0, PRISON_FLOOR2_Y + 1.02, rz, 26.4, 0.08, 0.08, steelDarkMat, false);
    addBox(0, PRISON_FLOOR2_Y + 0.55, rz, 26.4, 0.06, 0.06, steelDarkMat, false);
    for (let px = -12; px <= 12; px += 3) {
      addBox(px, PRISON_FLOOR2_Y + 0.52, rz, 0.07, 1.05, 0.07, steelDarkMat, false);
    }
    colliders.push({
      minX: ox - 13.2,
      maxX: ox + 13.2,
      minY: PRISON_FLOOR2_Y,
      maxY: PRISON_FLOOR2_Y + 1.2,
      minZ: oz + rz - 0.14,
      maxZ: oz + rz + 0.14,
    });
  }
  surfaces.push({
    minX: ox - 13.5,
    maxX: ox + 13.5,
    minZ: oz - 2.35,
    maxZ: oz + 2.35,
    yStart: PRISON_FLOOR2_Y,
    yEnd: PRISON_FLOOR2_Y,
  });

  // Central Guard Control Booth (Z = -14.8..-9.2, X = -2.4..+2.4)
  addBox(0, 1.4, -12.0, 4.6, 2.8, 5.2, wallMat, true);
  addBox(0, 3.6, -12.0, 4.7, 1.6, 5.3, guardGlassMat, false);
  addBox(0, 4.6, -12.0, 4.9, 0.4, 5.5, steelDarkMat, false);
  // Central Overhead Sign: "FULTON COUNTY JAIL · ← BLOCK A | BLOCK B →"
  const hallTex = makePrisonSignTexture('FULTON COUNTY JAIL', '<- BLOCK A  |  BLOCK B ->', '#ef4444', '#11151d');
  const hallSignFront = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 1.8),
    new THREE.MeshBasicMaterial({ map: hallTex })
  );
  hallSignFront.position.set(ox, 6.7, oz - 2.8);
  root.add(hallSignFront);

  // --- INSTITUTIONAL FLUORESCENT CEILING LIGHTS ---
  const lightPositions: [number, number][] = [
    [-12, -8],
    [-12, 8],
    [12, -8],
    [12, 8],
  ];
  for (const [lx, lz] of lightPositions) {
    // Ceiling housing + glowing fluorescent tubes
    addBox(lx, 8.22, lz, 0.65, 0.16, 4.2, steelDarkMat, false);
    addBox(lx, 8.12, lz, 0.48, 0.06, 3.9, lightTubeMat, false);

    // PointLight (kept off/detached until player enters prison so city FPS stays 100% untouched!)
    const pl = new THREE.PointLight(0xeef4ff, 26, 34, 1.45);
    pl.position.set(ox + lx, 7.6, oz + lz);
    lights.push(pl);
  }
  // Central Guard Hall subtle amber security light
  const guardLight = new THREE.PointLight(0xffcfa0, 14, 24, 1.5);
  guardLight.position.set(ox, 7.2, oz);
  lights.push(guardLight);

  // --- HIDDEN PRISON SHANK SPAWNS (6 contraband spots across Block A & Block B, Floor 1 & Floor 2) ---
  const rawShankSpots: {
    x: number;
    y: number;
    z: number;
    block: 'Block A' | 'Block B';
    floor: 1 | 2;
    label: string;
  }[] = [
    { x: -20.4, y: 0.48, z: -10.2, block: 'Block A', floor: 1, label: 'Cell A-101 Bunk' },
    { x: -20.5, y: 0.92, z: 13.8, block: 'Block A', floor: 1, label: 'Cell A-105 Sink' },
    { x: -19.8, y: PRISON_FLOOR2_Y + 0.48, z: -4.2, block: 'Block A', floor: 2, label: 'Cell A-202 Bunk' },
    { x: 20.4, y: 0.48, z: 1.8, block: 'Block B', floor: 1, label: 'Cell B-103 Bunk' },
    { x: 20.5, y: PRISON_FLOOR2_Y + 0.92, z: -10.0, block: 'Block B', floor: 2, label: 'Cell B-201 Sink' },
    { x: 20.3, y: PRISON_FLOOR2_Y + 0.48, z: 10.3, block: 'Block B', floor: 2, label: 'Cell B-205 Bunk' },
  ];

  const glowRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  rawShankSpots.forEach((spot, idx) => {
    const holder = new THREE.Group();
    const shank = buildShankModel(1.55);
    shank.rotation.set(0.18, 0.4, 0.12);
    holder.add(shank);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 18), glowRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.14;
    holder.add(ring);

    holder.position.set(ox + spot.x, spot.y + 0.18, oz + spot.z);
    root.add(holder);

    shankSpawns.push({
      id: `shank_${idx}`,
      x: ox + spot.x,
      y: spot.y,
      z: oz + spot.z,
      block: spot.block,
      floor: spot.floor,
      locationLabel: spot.label,
      mesh: holder,
      collected: false,
      respawnTimer: 0,
    });
  });

  // --- REALISTIC PRISON STATIONS: PAYPHONE BAIL DESK, LAUNDRY WORK CARTS & CHOW WINDOW ---
  const stations: PrisonInteractiveStation[] = [];
  const chromeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb8c2cc,
    roughness: 0.34,
    metalness: 0.78,
  });
  const trayOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.55,
    metalness: 0.05,
  });
  const foldedClothMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.88,
    metalness: 0.02,
  });

  // 1. Cellblock Payphone & Bail Kiosk on front face of Central Guard Control Booth (z = -9.15)
  addBox(0, 1.45, -9.28, 1.15, 0.95, 0.24, steelDarkMat, false);
  addBox(-0.28, 1.48, -9.12, 0.26, 0.42, 0.14, chromeSteelMat, false);
  addBox(0.24, 1.48, -9.12, 0.26, 0.42, 0.14, chromeSteelMat, false);
  const bailSignTex = makePrisonSignTexture('BAIL & CALLS', 'PAYPHONE · POST BAIL [F]', '#38bdf8', '#0f172a');
  const bailSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.52),
    new THREE.MeshBasicMaterial({ map: bailSignTex })
  );
  bailSign.position.set(ox, 2.28, oz - 9.25);
  root.add(bailSign);
  stations.push({
    id: 'station_bail',
    kind: 'prison_bail',
    x: ox,
    y: 0,
    z: oz - 8.2,
    label: 'Post Bail / Lawyer Call',
    sublabel: 'Pay bail from Stash Bank for immediate release',
  });

  // 2. Prison Laundry & Maintenance Work Carts (Block A & Block B North Dayroom)
  for (const [idx, wx] of ([-5.4, 5.4] as const).entries()) {
    addBox(wx, 0.45, -13.6, 1.35, 0.78, 0.85, chromeSteelMat, true);
    addBox(wx - 0.2, 0.94, -13.6, 0.52, 0.22, 0.56, foldedClothMat, false);
    addBox(wx + 0.26, 0.92, -13.6, 0.46, 0.18, 0.52, foldedClothMat, false);
    const workSignTex = makePrisonSignTexture('WORK DUTY', 'SHAVE -12s + $25 [F]', '#facc15', '#17191f');
    const workSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.54),
      new THREE.MeshBasicMaterial({ map: workSignTex })
    );
    workSign.position.set(ox + wx, 1.85, oz - 15.88);
    root.add(workSign);
    stations.push({
      id: `station_work_${idx}`,
      kind: 'prison_work',
      x: ox + wx,
      y: 0,
      z: oz - 12.4,
      label: 'Prison Laundry Shift',
      sublabel: 'Work duty · cuts 12s off sentence & pays $25',
    });
  }

  // 3. Cafeteria Chow & Meal Tray Window (South Guard Hall Wall)
  addBox(0, 0.98, 15.55, 3.2, 0.12, 0.78, chromeSteelMat, true);
  addBox(0, 1.85, 15.88, 2.6, 1.1, 0.18, steelDarkMat, false);
  for (let ti = 0; ti < 4; ti++) {
    addBox(-0.8 + ti * 0.52, 1.07, 15.48, 0.42, 0.05, 0.32, trayOrangeMat, false);
  }
  const chowSignTex = makePrisonSignTexture('CHOW WINDOW', 'FREE JAIL MEAL TRAY [F]', '#22c55e', '#11161d');
  const chowSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.68),
    new THREE.MeshBasicMaterial({ map: chowSignTex })
  );
  chowSign.position.set(ox, 2.85, oz + 15.86);
  chowSign.rotation.y = Math.PI;
  root.add(chowSign);
  stations.push({
    id: 'station_meal',
    kind: 'prison_meal',
    x: ox,
    y: 0,
    z: oz + 14.4,
    label: 'Grab Jail Meal Tray',
    sublabel: 'Restores +45 Food/Drink & +20 Health',
  });

  // 4. Overhead Cellblock Lockdown Strobe Beacons (pulse bright crimson/amber during Lockdown!)
  const lockdownBeaconMats: THREE.MeshBasicMaterial[] = [];
  for (const [bx, bz] of [
    [-11, 0],
    [11, 0],
    [0, -5],
    [0, 8],
  ] as [number, number][]) {
    addBox(bx, 8.28, bz, 0.36, 0.12, 0.36, steelDarkMat, false);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x3b1818 });
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10), beaconMat);
    dome.position.set(ox + bx, 8.1, oz + bz);
    root.add(dome);
    lockdownBeaconMats.push(beaconMat);
  }

  // 5. Correctional Officer (CO) Guard Spawn Posts (Floor 1 Dayroom + Floor 2 Overwatch)
  const guardSpawns: PrisonSpawnPoint[] = [
    { x: ox, y: 0, z: oz - 5.2, yaw: Math.PI, block: 'Block A', floor: 1, cellLabel: 'Control Desk' },
    { x: ox - 7.8, y: 0, z: oz + 3.2, yaw: 0.4, block: 'Block A', floor: 1, cellLabel: 'Block A Floor' },
    { x: ox + 7.8, y: 0, z: oz - 3.2, yaw: -2.5, block: 'Block B', floor: 1, cellLabel: 'Block B Floor' },
    { x: ox, y: PRISON_FLOOR2_Y, z: oz, yaw: 0, block: 'Block A', floor: 2, cellLabel: 'Tier 2 Bridge' },
  ];

  // Hide prison geometry until player actually gets sent to jail (zero city FPS overhead!)
  root.visible = false;

  return {
    root,
    lights,
    lockdownBeaconMats,
    colliders,
    surfaces,
    playerSpawns,
    inmateSpawns,
    guardSpawns,
    patrolWaypoints,
    shankSpawns,
    stations,
    bounds: {
      minX: ox - 21.6,
      maxX: ox + 21.6,
      minZ: oz - 15.6,
      maxZ: oz + 15.6,
    },
  };
}

/**
 * Builds an articulated 3D Prison Inmate Rig wearing a Fulton County orange jumpsuit
 * with a crisp random 5-digit inmate number stenciled on the back and a gang-colored
 * bandana/wristband so friendly & rival gang members are unmistakably recognizable!
 */
export function buildInmateModel(
  gangId: GangId,
  inmateNumber: string,
  contactShadowTex: THREE.Texture,
  variantIndex: number,
  npcId?: string,
  pbrMaps?: CharacterPbrMaps
): InmateRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.88;
  root.add(bodyGroup);

  const gang = GANGS[gangId];
  const skinTones = [0x6e4120, 0x8d5524, 0xc7956d, 0x7a4822, 0xb8865c, 0xd8a882];
  const skinColor = skinTones[variantIndex % skinTones.length];

  const orangeJumpsuitMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.2,
    normalMap: pbrMaps?.fabricNormal || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });
  const orangeDarkMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });
  const backNumberMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: makeInmateBackTexture(inmateNumber, gangId),
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });
  const whiteTeeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const gangAccentMat = new THREE.MeshStandardMaterial({
    color: gang.primaryColor,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.74,
    metalness: 0.0,
    envMapIntensity: 0.22,
    normalMap: pbrMaps?.skinNormal || null,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getCharacterFaceTexture({
      skinHex: skinColor,
      hairHex: 0x131110,
      isFemale: false,
      facialHair: variantIndex % 3 === 0 ? 'beard' : variantIndex % 3 === 1 ? 'goatee' : 'stubble',
    }),
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151311,
    roughness: 0.92,
    envMapIntensity: 0.18,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe0e8,
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });

  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [
    orangeJumpsuitMat,
    backNumberMat,
    gangAccentMat,
    skinMat,
  ];

  // Soft contact shadow disk
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Pelvis / Waistband
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.23), orangeDarkMat);
  pelvis.position.y = 0.02;
  bodyGroup.add(pelvis);

  // --- LEGS (2-bone thigh + knee + shin + prison white sneakers) ---
  const makeLeg = (sideX: number) => {
    const hip = new THREE.Group();
    hip.position.set(sideX * 0.11, -0.04, 0);
    bodyGroup.add(hip);

    const thigh = new THREE.Mesh(buildLimbSegment(0.095, 0.082, 0.42, 10), orangeJumpsuitMat);
    thigh.position.y = -0.21;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(buildLimbSegment(0.08, 0.072, 0.41, 10), orangeJumpsuitMat);
    shin.position.y = -0.205;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.25), shoeMat);
    shoe.position.set(0, -0.41, -0.045);
    knee.add(shoe);

    return { hip, knee };
  };
  const leftL = makeLeg(-1);
  const rightL = makeLeg(1);

  // --- TORSO (Orange Jumpsuit + Stenciled Random Inmate Number on Back + White Collar Tee) ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.1, 0);
  bodyGroup.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.54, 0.24), orangeJumpsuitMat);
  torso.position.y = 0.27;
  torsoPivot.add(torso);

  // Stenciled Inmate Number Panel cleanly mapped to the BACK (+Z face, since character faces -Z!)
  const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.46), backNumberMat);
  backPanel.position.set(0, 0.28, 0.124);
  torsoPivot.add(backPanel);

  // Front jumpsuit V-neck white undershirt + zipper seam + pocket + front inmate tag
  const vNeck = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.02), whiteTeeMat);
  vNeck.position.set(0, 0.48, -0.118);
  torsoPivot.add(vNeck);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.015), orangeDarkMat);
  zip.position.set(0, 0.23, -0.122);
  torsoPivot.add(zip);
  // Chest gang stripe badge (front identification)
  const chestBadge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.018), gangAccentMat);
  chestBadge.position.set(0.12, 0.39, -0.122);
  torsoPivot.add(chestBadge);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.12, 10), skinMat);
  neck.position.set(0, 0.57, 0);
  torsoPivot.add(neck);

  // --- HEAD + GANG-COLORED BANDANA / HEADBAND ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 0);
  torsoPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), faceMat);
  head.position.y = 0.12;
  head.rotation.y = Math.PI; // Align painted face forward (-Z)
  headGroup.add(head);

  // Close-cropped fade / hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.136, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.y = 0.128;
  headGroup.add(hair);

  // Distinct Gang-Colored Headband / Bandana around forehead (instant Ally vs Rival visual read!)
  const headband = new THREE.Mesh(
    new THREE.CylinderGeometry(0.137, 0.137, 0.048, 14, 1, true),
    gangAccentMat
  );
  headband.position.y = 0.165;
  headGroup.add(headband);
  // Trailing bandana knot at back of head
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.03), gangAccentMat);
  knot.position.set(0, 0.145, 0.14);
  knot.rotation.x = 0.35;
  headGroup.add(knot);

  // --- ARMS (Short-sleeve orange jumpsuit + muscular forearms + gang wristband + articulated 5-finger hands) ---
  const makeArticulatedHand = (sideSign: -1 | 1, handMat: THREE.Material, scale = 1) => {
    const handGroup = new THREE.Group();
    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(0.036 * scale, 0.064 * scale, 0.068 * scale),
      handMat
    );
    palm.position.set(0, -0.026 * scale, 0);
    handGroup.add(palm);

    const fingerPivots: { prox: THREE.Group; dist: THREE.Group }[] = [];
    for (let fi = 0; fi < 4; fi++) {
      const fz = (-0.024 + fi * 0.016) * scale;
      const proxLen = (fi === 3 ? 0.028 : 0.036) * scale;
      const distLen = (fi === 3 ? 0.022 : 0.028) * scale;

      const prox = new THREE.Group();
      prox.position.set(0.004 * sideSign * scale, -0.056 * scale, fz);
      const proxMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0068 * scale, proxLen * 0.56, 3, 6),
        handMat
      );
      proxMesh.position.y = -proxLen * 0.5;
      prox.add(proxMesh);

      const dist = new THREE.Group();
      dist.position.y = -proxLen * 0.92;
      const distMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0056 * scale, distLen * 0.54, 3, 6),
        handMat
      );
      distMesh.position.y = -distLen * 0.48;
      dist.add(distMesh);
      prox.add(dist);

      handGroup.add(prox);
      fingerPivots.push({ prox, dist });
    }

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-sideSign * 0.01 * scale, -0.018 * scale, -0.03 * scale);
    const thumbBase = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008 * scale, 0.024 * scale, 3, 6),
      handMat
    );
    thumbBase.position.set(0, -0.015 * scale, -0.006 * scale);
    thumbPivot.add(thumbBase);

    const thumbTipPivot = new THREE.Group();
    thumbTipPivot.position.set(0, -0.026 * scale, -0.01 * scale);
    const thumbTip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0066 * scale, 0.02 * scale, 3, 6),
      handMat
    );
    thumbTip.position.set(0, -0.012 * scale, -0.004 * scale);
    thumbTipPivot.add(thumbTip);
    thumbPivot.add(thumbTipPivot);
    handGroup.add(thumbPivot);

    return { handGroup, fingerPivots, thumbPivot, thumbTipPivot, sideSign };
  };

  const applyPrisonPairHandPose = (
    leftH: ReturnType<typeof makeArticulatedHand>,
    rightH: ReturnType<typeof makeArticulatedHand>,
    pose: HandSignPose,
    cashMesh?: THREE.Group
  ) => {
    if (cashMesh) cashMesh.visible = pose === 'cash_hold';
    const setF = (
      h: ReturnType<typeof makeArticulatedHand>,
      idx: number,
      curlZ: number,
      distZ: number,
      spreadX = 0
    ) => {
      const f = h.fingerPivots[idx];
      f.prox.rotation.set(spreadX, 0, -h.sideSign * curlZ);
      f.dist.rotation.set(0, 0, -h.sideSign * distZ);
    };
    const setT = (
      h: ReturnType<typeof makeArticulatedHand>,
      rx: number,
      rz: number,
      tipZ: number
    ) => {
      h.thumbPivot.rotation.set(rx, 0, -h.sideSign * rz);
      h.thumbTipPivot.rotation.set(0, 0, -h.sideSign * tipZ);
    };

    if (pose === 'open_palm') {
      for (const h of [leftH, rightH]) {
        setF(h, 0, 0.05, 0.04, -0.18);
        setF(h, 1, 0.05, 0.04, -0.05);
        setF(h, 2, 0.06, 0.05, 0.06);
        setF(h, 3, 0.08, 0.06, 0.18);
        setT(h, 0.55, -0.1, 0.05);
      }
    } else if (pose === 'fist') {
      for (const h of [leftH, rightH]) {
        setF(h, 0, 1.35, 1.3, 0);
        setF(h, 1, 1.4, 1.35, 0);
        setF(h, 2, 1.42, 1.35, 0);
        setF(h, 3, 1.45, 1.38, 0);
        setT(h, 0.18, 0.95, 0.65);
      }
    } else if (pose === 'cash_hold') {
      setF(leftH, 0, 0.16, 0.14, -0.08);
      setF(leftH, 1, 0.2, 0.18, -0.02);
      setF(leftH, 2, 0.24, 0.2, 0.04);
      setF(leftH, 3, 0.28, 0.24, 0.1);
      setT(leftH, 0.35, 0.18, 0.12);
      setF(rightH, 0, 0.38, 0.32, -0.08);
      setF(rightH, 1, 0.46, 0.38, 0.02);
      setF(rightH, 2, 0.95, 0.9, 0.05);
      setF(rightH, 3, 1.05, 0.95, 0.08);
      setT(rightH, 0.28, 0.62, 0.42);
    } else if (pose === 'sign_westend') {
      setF(leftH, 0, 0.68, 0.72, -0.1);
      setF(leftH, 1, 0.72, 0.76, -0.02);
      setF(leftH, 2, 0.76, 0.8, 0.04);
      setF(leftH, 3, 0.8, 0.84, 0.08);
      setT(leftH, 0.78, 0.38, 0.58);
      setF(rightH, 0, 0.04, 0.04, -0.26);
      setF(rightH, 1, 0.04, 0.04, -0.02);
      setF(rightH, 2, 0.06, 0.05, 0.24);
      setF(rightH, 3, 1.45, 1.38, 0.06);
      setT(rightH, 0.15, 1.05, 0.72);
    } else if (pose === 'sign_eastside') {
      setF(leftH, 0, 0.04, 0.04, -0.2);
      setF(leftH, 1, 0.04, 0.04, -0.06);
      setF(leftH, 2, 0.04, 0.04, 0.07);
      setF(leftH, 3, 0.06, 0.05, 0.2);
      setT(leftH, 0.05, 1.25, 0.85);
      setF(rightH, 0, 0.92, 1.05, -0.08);
      setF(rightH, 1, 0.06, 0.06, -0.06);
      setF(rightH, 2, 0.08, 0.08, 0.1);
      setF(rightH, 3, 0.1, 0.08, 0.24);
      setT(rightH, 0.42, 0.72, 0.65);
    } else if (pose === 'sign_edgewood') {
      setF(leftH, 0, 0.04, 0.04, -0.24);
      setF(leftH, 1, 1.44, 1.38, 0);
      setF(leftH, 2, 1.46, 1.4, 0.02);
      setF(leftH, 3, 0.06, 0.05, 0.24);
      setT(leftH, 0.14, 1.05, 0.7);
      setF(rightH, 0, 0.04, 0.04, -0.04);
      setF(rightH, 1, 0.04, 0.04, 0.04);
      setF(rightH, 2, 1.45, 1.38, 0.04);
      setF(rightH, 3, 1.48, 1.4, 0.08);
      setT(rightH, 0.14, 1.05, 0.68);
    } else if (pose === 'sign_oldnatl') {
      setF(leftH, 0, 0.04, 0.04, -0.24);
      setF(leftH, 1, 0.04, 0.04, 0);
      setF(leftH, 2, 0.06, 0.05, 0.24);
      setF(leftH, 3, 1.46, 1.4, 0.06);
      setT(leftH, 0.12, 1.12, 0.74);
      setF(rightH, 0, 0.04, 0.04, -0.24);
      setF(rightH, 1, 0.04, 0.04, 0.22);
      setF(rightH, 2, 1.44, 1.38, 0.04);
      setF(rightH, 3, 1.46, 1.4, 0.08);
      setT(rightH, 0.38, 0.62, 0.42);
    } else {
      for (const h of [leftH, rightH]) {
        setF(h, 0, 0.85, 0.95, 0);
        setF(h, 1, 0.9, 1.0, 0);
        setF(h, 2, 0.95, 1.05, 0);
        setF(h, 3, 1.0, 1.1, 0);
        setT(h, 0.28, 0.7, 0.5);
      }
    }
  };

  const makeArm = (sideX: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideX * 0.275, 0.48, 0);
    torsoPivot.add(shoulder);

    const upperArm = new THREE.Mesh(buildLimbSegment(0.068, 0.06, 0.28, 10), orangeJumpsuitMat);
    upperArm.position.y = -0.14;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(buildLimbSegment(0.056, 0.046, 0.27, 10), skinMat);
    forearm.position.y = -0.135;
    elbow.add(forearm);

    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 10), gangAccentMat);
    wristBand.position.y = -0.24;
    elbow.add(wristBand);

    const hand = makeArticulatedHand(sideX, skinMat, 1.05);
    hand.handGroup.position.set(0, -0.265, -0.004);
    elbow.add(hand.handGroup);

    return { shoulder, elbow, hand };
  };
  const leftA = makeArm(-1);
  const rightA = makeArm(1);

  const inmateCashProp = buildCashFanProp(1.15);
  inmateCashProp.position.set(-0.02, -0.072, -0.03);
  inmateCashProp.rotation.set(Math.PI * 0.48, 0.25, -0.2);
  inmateCashProp.visible = false;
  rightA.hand.handGroup.add(inmateCashProp);

  let currentInmatePose: HandSignPose | '' = '';
  const applyHandPose = (pose: HandSignPose) => {
    if (pose === currentInmatePose) return;
    currentInmatePose = pose;
    applyPrisonPairHandPose(leftA.hand, rightA.hand, pose, inmateCashProp);
  };
  applyHandPose('fist');

  // Weapon / Shank mount on right hand
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.3, -0.04);
  rightA.elbow.add(weaponMount);

  const shankMesh = buildShankModel(1.15);
  shankMesh.visible = false;
  weaponMount.add(shankMesh);

  // Minimal dummy WeaponRig so CharacterRig interface & animateCharacterRig stay 100% compatible
  const dummyMuzzle = new THREE.Group();
  dummyMuzzle.visible = false;
  const dummyRig: WeaponRig = {
    group: shankMesh,
    muzzle: new THREE.Object3D(),
    muzzleFlash: dummyMuzzle,
    slideRestZ: 0,
    sightY: 0,
    adsZ: 0,
    leftHandOffset: new THREE.Vector3(),
    fpsHipPos: new THREE.Vector3(),
    fpsHipRot: new THREE.Euler(),
    rightHandPos: new THREE.Vector3(),
    rightHandRot: new THREE.Euler(),
    leftHandPos: new THREE.Vector3(),
    leftHandRot: new THREE.Euler(),
    gripStyle: 'pistol_support',
    tpsMountOffset: new THREE.Vector3(),
    tpsArmPose: {
      rightArmX: 0.72,
      leftArmX: 0.65,
      leftArmZ: 0.16,
      rightElbowX: 0.92,
      leftElbowX: 0.96,
    },
  };

  // Hitboxes for melee hits & camera raycasts
  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  const headHitbox = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), hitboxMat);
  headHitbox.position.set(0, 1.66, 0);
  if (npcId) headHitbox.userData = { npcId, isHead: true };
  root.add(headHitbox);

  const bodyHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 1.25, 8), hitboxMat);
  bodyHitbox.position.set(0, 0.92, 0);
  if (npcId) bodyHitbox.userData = { npcId, isHead: false };
  root.add(bodyHitbox);

  return {
    root,
    bodyGroup,
    torsoPivot,
    headGroup,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftKnee: leftL.knee,
    rightKnee: rightL.knee,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftElbow: leftA.elbow,
    rightElbow: rightA.elbow,
    leftHand: leftA.hand.handGroup,
    rightHand: rightA.hand.handGroup,
    cashProp: inmateCashProp,
    applyHandPose,
    weaponMount,
    weaponRig: dummyRig,
    headHitbox,
    bodyHitbox,
    hitFlashMaterials,
    contactShadow,
    addWound: (_wp, isHead) => (isHead ? 'head' : 'torso'),
    clearWounds: () => {},
    shankMesh,
    inmateNumber,
  };
}

/**
 * Builds the first-person Prison Melee Viewmodel (orange jumpsuit sleeves + articulated 5-finger hands + toggleable 3D shank).
 */
export function buildFpsPrisonMeleeRig(gangId: GangId): FpsPrisonMeleeRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a26,
    roughness: 0.74,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });
  const gangBandMat = new THREE.MeshStandardMaterial({
    color: GANGS[gangId].primaryColor,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.2,
  });

  const makeFpsArm = (sideX: -1 | 1) => {
    const grp = new THREE.Group();
    grp.position.set(sideX * 0.24, -0.25, -0.34);

    // Rolled orange sleeve cuff
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.22, 10), sleeveMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.z = 0.2;
    grp.add(sleeve);

    // Forearm
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.22, 10), skinMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.z = 0.03;
    grp.add(forearm);

    // Gang wristband
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.036, 10), gangBandMat);
    band.rotation.x = Math.PI / 2;
    band.position.z = -0.05;
    grp.add(band);

    // Articulated 5-finger hand pointing forward (-Z) for prison fights & gang signs
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0.008, -0.088);
    // Rotate so -Y finger axis aligns with forward -Z
    handGroup.rotation.x = Math.PI / 2;

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.072, 0.078), skinMat);
    palm.position.set(0, -0.03, 0);
    handGroup.add(palm);

    const fingerPivots: { prox: THREE.Group; dist: THREE.Group }[] = [];
    for (let fi = 0; fi < 4; fi++) {
      const fz = -0.028 + fi * 0.0185;
      const proxLen = fi === 3 ? 0.032 : 0.042;
      const distLen = fi === 3 ? 0.026 : 0.034;

      const prox = new THREE.Group();
      prox.position.set(0.005 * sideX, -0.064, fz);
      const proxMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0085, proxLen * 0.56, 3, 6),
        skinMat
      );
      proxMesh.position.y = -proxLen * 0.5;
      prox.add(proxMesh);

      const dist = new THREE.Group();
      dist.position.y = -proxLen * 0.92;
      const distMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0072, distLen * 0.54, 3, 6),
        skinMat
      );
      distMesh.position.y = -distLen * 0.48;
      dist.add(distMesh);
      prox.add(dist);

      handGroup.add(prox);
      fingerPivots.push({ prox, dist });
    }

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-sideX * 0.014, -0.02, -0.036);
    const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.0096, 0.028, 3, 6), skinMat);
    thumbBase.position.set(0, -0.018, -0.008);
    thumbPivot.add(thumbBase);

    const thumbTipPivot = new THREE.Group();
    thumbTipPivot.position.set(0, -0.03, -0.012);
    const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.024, 3, 6), skinMat);
    thumbTip.position.set(0, -0.014, -0.005);
    thumbTipPivot.add(thumbTip);
    thumbPivot.add(thumbTipPivot);
    handGroup.add(thumbPivot);

    grp.add(handGroup);
    root.add(grp);
    return { grp, handGroup, fingerPivots, thumbPivot, thumbTipPivot, sideSign: sideX };
  };

  const leftBuilt = makeFpsArm(-1);
  const rightBuilt = makeFpsArm(1);

  const shankMesh = buildShankModel(1.25);
  shankMesh.position.set(-0.02, 0.03, -0.15);
  shankMesh.rotation.set(-0.18, 0.14, -0.12);
  shankMesh.visible = false;
  rightBuilt.grp.add(shankMesh);

  const cashProp = buildCashFanProp(1.0);
  cashProp.position.set(-0.015, 0.02, -0.14);
  cashProp.rotation.set(0.2, 0.3, -0.2);
  cashProp.visible = false;
  rightBuilt.grp.add(cashProp);

  let currentFpsPrisonPose: HandSignPose | '' = '';
  const setF = (
    h: typeof leftBuilt,
    idx: number,
    curlZ: number,
    distZ: number,
    spreadX = 0
  ) => {
    const f = h.fingerPivots[idx];
    f.prox.rotation.set(spreadX, 0, -h.sideSign * curlZ);
    f.dist.rotation.set(0, 0, -h.sideSign * distZ);
  };
  const setT = (h: typeof leftBuilt, rx: number, rz: number, tipZ: number) => {
    h.thumbPivot.rotation.set(rx, 0, -h.sideSign * rz);
    h.thumbTipPivot.rotation.set(0, 0, -h.sideSign * tipZ);
  };

  const applyHandPose = (pose: HandSignPose) => {
    if (pose === currentFpsPrisonPose) return;
    currentFpsPrisonPose = pose;
    cashProp.visible = pose === 'cash_hold';

    if (pose === 'open_palm') {
      for (const h of [leftBuilt, rightBuilt]) {
        setF(h, 0, 0.05, 0.04, -0.18);
        setF(h, 1, 0.05, 0.04, -0.05);
        setF(h, 2, 0.06, 0.05, 0.06);
        setF(h, 3, 0.08, 0.06, 0.18);
        setT(h, 0.55, -0.1, 0.05);
      }
    } else if (pose === 'sign_westend') {
      setF(leftBuilt, 0, 0.68, 0.72, -0.1);
      setF(leftBuilt, 1, 0.72, 0.76, -0.02);
      setF(leftBuilt, 2, 0.76, 0.8, 0.04);
      setF(leftBuilt, 3, 0.8, 0.84, 0.08);
      setT(leftBuilt, 0.78, 0.38, 0.58);
      setF(rightBuilt, 0, 0.04, 0.04, -0.26);
      setF(rightBuilt, 1, 0.04, 0.04, -0.02);
      setF(rightBuilt, 2, 0.06, 0.05, 0.24);
      setF(rightBuilt, 3, 1.45, 1.38, 0.06);
      setT(rightBuilt, 0.15, 1.05, 0.72);
    } else if (pose === 'sign_eastside') {
      setF(leftBuilt, 0, 0.04, 0.04, -0.2);
      setF(leftBuilt, 1, 0.04, 0.04, -0.06);
      setF(leftBuilt, 2, 0.04, 0.04, 0.07);
      setF(leftBuilt, 3, 0.06, 0.05, 0.2);
      setT(leftBuilt, 0.05, 1.25, 0.85);
      setF(rightBuilt, 0, 0.92, 1.05, -0.08);
      setF(rightBuilt, 1, 0.06, 0.06, -0.06);
      setF(rightBuilt, 2, 0.08, 0.08, 0.1);
      setF(rightBuilt, 3, 0.1, 0.08, 0.24);
      setT(rightBuilt, 0.42, 0.72, 0.65);
    } else if (pose === 'sign_edgewood') {
      setF(leftBuilt, 0, 0.04, 0.04, -0.24);
      setF(leftBuilt, 1, 1.44, 1.38, 0);
      setF(leftBuilt, 2, 1.46, 1.4, 0.02);
      setF(leftBuilt, 3, 0.06, 0.05, 0.24);
      setT(leftBuilt, 0.14, 1.05, 0.7);
      setF(rightBuilt, 0, 0.04, 0.04, -0.04);
      setF(rightBuilt, 1, 0.04, 0.04, 0.04);
      setF(rightBuilt, 2, 1.45, 1.38, 0.04);
      setF(rightBuilt, 3, 1.48, 1.4, 0.08);
      setT(rightBuilt, 0.14, 1.05, 0.68);
    } else if (pose === 'sign_oldnatl') {
      setF(leftBuilt, 0, 0.04, 0.04, -0.24);
      setF(leftBuilt, 1, 0.04, 0.04, 0);
      setF(leftBuilt, 2, 0.06, 0.05, 0.24);
      setF(leftBuilt, 3, 1.46, 1.4, 0.06);
      setT(leftBuilt, 0.12, 1.12, 0.74);
      setF(rightBuilt, 0, 0.04, 0.04, -0.24);
      setF(rightBuilt, 1, 0.04, 0.04, 0.22);
      setF(rightBuilt, 2, 1.44, 1.38, 0.04);
      setF(rightBuilt, 3, 1.46, 1.4, 0.08);
      setT(rightBuilt, 0.38, 0.62, 0.42);
    } else if (pose === 'cash_hold') {
      setF(leftBuilt, 0, 0.16, 0.14, -0.08);
      setF(leftBuilt, 1, 0.2, 0.18, -0.02);
      setF(leftBuilt, 2, 0.24, 0.2, 0.04);
      setF(leftBuilt, 3, 0.28, 0.24, 0.1);
      setT(leftBuilt, 0.35, 0.18, 0.12);
      setF(rightBuilt, 0, 0.38, 0.32, -0.08);
      setF(rightBuilt, 1, 0.46, 0.38, 0.02);
      setF(rightBuilt, 2, 0.95, 0.9, 0.05);
      setF(rightBuilt, 3, 1.05, 0.95, 0.08);
      setT(rightBuilt, 0.28, 0.62, 0.42);
    } else {
      // Clenched fist default for prison brawl
      for (const h of [leftBuilt, rightBuilt]) {
        setF(h, 0, 1.35, 1.3, 0);
        setF(h, 1, 1.4, 1.35, 0);
        setF(h, 2, 1.42, 1.35, 0);
        setF(h, 3, 1.45, 1.38, 0);
        setT(h, 0.18, 0.95, 0.65);
      }
    }
  };
  applyHandPose('fist');

  root.visible = false;
  return {
    root,
    leftArm: leftBuilt.grp,
    rightArm: rightBuilt.grp,
    shankMesh,
    cashProp,
    applyHandPose,
  };
}

/**
 * Builds an articulated 3D Fulton County DOC Correctional Officer (CO Guard)
 * wearing a navy tactical uniform, gold chest badge, duty belt, radio mic,
 * officer cap, and carrying a PR-24 baton in the right hand.
 */
export function buildPrisonGuardModel(
  badgeNumber: string,
  contactShadowTex: THREE.Texture,
  variant = 0,
  guardId?: string
): PrisonGuardRig {
  const root = new THREE.Group();
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];

  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const skinPalette = [0x8d5524, 0xc68642, 0x6b3e1f, 0xd8a47f];
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinPalette[variant % skinPalette.length],
    roughness: 0.74,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const uniformShirtMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.2,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x111114,
    roughness: 0.76,
    metalness: 0.04,
    envMapIntensity: 0.24,
  });
  const badgeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.42,
    metalness: 0.68,
    envMapIntensity: 0.5,
  });
  const batonMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.74,
    metalness: 0.14,
    envMapIntensity: 0.24,
  });
  hitFlashMaterials.push(uniformShirtMat, vestMat, skinMat);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.92;
  root.add(bodyGroup);

  // Pelvis & duty belt with radio / handcuff pouches
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.24), pantsMat);
  bodyGroup.add(pelvis);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.065, 0.265), bootMat);
  belt.position.y = 0.07;
  bodyGroup.add(belt);
  for (const px of [-0.18, 0.18]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.09), bootMat);
    pouch.position.set(px, 0.055, 0.06);
    bodyGroup.add(pouch);
  }

  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.08;
  bodyGroup.add(torsoPivot);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.56, 0.26), uniformShirtMat);
  chest.position.y = 0.28;
  torsoPivot.add(chest);

  const tacVest = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.44, 0.295), vestMat);
  tacVest.position.y = 0.27;
  torsoPivot.add(tacVest);

  // Gold DOC chest badge + shoulder patches
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.015), badgeGoldMat);
  badge.position.set(-0.13, 0.4, -0.155);
  torsoPivot.add(badge);

  // Head + Officer Peaked Cap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, 0);
  torsoPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const faceTex = getCharacterFaceTexture({
    skinHex: skinPalette[variant % skinPalette.length],
    hairHex: 0x161412,
    isFemale: false,
    facialHair: variant % 2 === 0 ? 'stubble' : 'goatee',
    faceTattoos: 'none',
  });
  const headFaceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 12, 10), headFaceMat);
  head.position.y = 0.18;
  head.scale.set(0.95, 1.06, 0.98);
  headGroup.add(head);

  // Dark DOC Peaked Patrol Cap + gold crest
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.13, 0.09, 12), vestMat);
  capCrown.position.set(0, 0.285, 0.005);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.02, 0.12), bootMat);
  capBrim.position.set(0, 0.245, -0.12);
  capBrim.rotation.x = 0.15;
  const capBadge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.014), badgeGoldMat);
  capBadge.position.set(0, 0.28, -0.132);
  headGroup.add(capCrown, capBrim, capBadge);

  // Articulated Legs
  const makeLeg = (sideX: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(sideX * 0.115, -0.06, 0);
    bodyGroup.add(hip);

    const thigh = new THREE.Mesh(buildLimbSegment(0.088, 0.074, 0.43, 10), pantsMat);
    thigh.position.y = -0.215;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(buildLimbSegment(0.072, 0.06, 0.42, 10), pantsMat);
    shin.position.y = -0.21;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.25), bootMat);
    boot.position.set(0, -0.4, -0.045);
    knee.add(boot);

    return { hip, knee };
  };
  const leftL = makeLeg(-1);
  const rightL = makeLeg(1);

  // Articulated Arms
  const makeArm = (sideX: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideX * 0.28, 0.48, 0);
    torsoPivot.add(shoulder);

    const upperArm = new THREE.Mesh(buildLimbSegment(0.07, 0.062, 0.28, 10), uniformShirtMat);
    upperArm.position.y = -0.14;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(buildLimbSegment(0.056, 0.046, 0.27, 10), skinMat);
    forearm.position.y = -0.135;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.075), skinMat);
    hand.position.set(0, -0.275, -0.005);
    elbow.add(hand);

    return { shoulder, elbow };
  };
  const leftA = makeArm(-1);
  const rightA = makeArm(1);

  // PR-24 Tactical Baton mounted in right hand
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.28, -0.04);
  rightA.elbow.add(weaponMount);

  const batonMesh = new THREE.Group();
  const batonShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.54, 8), batonMat);
  batonShaft.rotation.x = Math.PI / 2;
  batonShaft.position.set(0, 0, -0.2);
  const batonSideHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), batonMat);
  batonSideHandle.position.set(0, 0.06, -0.05);
  batonMesh.add(batonShaft, batonSideHandle);
  weaponMount.add(batonMesh);

  const dummyMuzzle = new THREE.Group();
  dummyMuzzle.visible = false;
  const dummyRig: WeaponRig = {
    group: batonMesh,
    muzzle: new THREE.Object3D(),
    muzzleFlash: dummyMuzzle,
    slideRestZ: 0,
    sightY: 0,
    adsZ: 0,
    leftHandOffset: new THREE.Vector3(),
    fpsHipPos: new THREE.Vector3(),
    fpsHipRot: new THREE.Euler(),
    rightHandPos: new THREE.Vector3(),
    rightHandRot: new THREE.Euler(),
    leftHandPos: new THREE.Vector3(),
    leftHandRot: new THREE.Euler(),
    gripStyle: 'pistol_support',
    tpsMountOffset: new THREE.Vector3(),
    tpsArmPose: {
      rightArmX: 0.72,
      leftArmX: 0.65,
      leftArmZ: 0.16,
      rightElbowX: 0.92,
      leftElbowX: 0.96,
    },
  };

  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  const headHitbox = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), hitboxMat);
  headHitbox.position.set(0, 1.66, 0);
  if (guardId) headHitbox.userData = { npcId: guardId, isHead: true };
  root.add(headHitbox);

  const bodyHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 1.25, 8), hitboxMat);
  bodyHitbox.position.set(0, 0.92, 0);
  if (guardId) bodyHitbox.userData = { npcId: guardId, isHead: false };
  root.add(bodyHitbox);

  return {
    root,
    bodyGroup,
    torsoPivot,
    headGroup,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftKnee: leftL.knee,
    rightKnee: rightL.knee,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftElbow: leftA.elbow,
    rightElbow: rightA.elbow,
    weaponMount,
    weaponRig: dummyRig,
    headHitbox,
    bodyHitbox,
    hitFlashMaterials,
    contactShadow,
    addWound: (_wp, isHead) => (isHead ? 'head' : 'torso'),
    clearWounds: () => {},
    batonMesh,
    badgeNumber,
  };
}
