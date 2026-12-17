import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import type { WorldBoxCollider } from './mapBuilder';
import { getCityElevation } from './terrain3d';

interface PropBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Road asphalt half-widths matching mapBuilder.ts (with extra 1.1m curb buffer so props stay strictly on sidewalks/plazas!)
const NS_ROADS: { x: number; halfW: number; zMin: number; zMax: number }[] = [
  { x: 0, halfW: 11.2, zMin: -168, zMax: 168 },
  { x: -72, halfW: 6.8, zMin: -168, zMax: 168 },
  { x: 72, halfW: 6.8, zMin: -168, zMax: 168 },
  { x: -152, halfW: 6.8, zMin: -168, zMax: 168 },
  { x: 152, halfW: 6.8, zMin: -168, zMax: 168 },
];

const EW_ROADS: { z: number; halfD: number; xMin: number; xMax: number }[] = [
  { z: 0, halfD: 9.2, xMin: -206, xMax: 206 },
  { z: -62, halfD: 7.0, xMin: -206, xMax: 206 },
  { z: 62, halfD: 7.0, xMin: -206, xMax: 206 },
  { z: -112, halfD: 8.2, xMin: -206, xMax: 206 },
  { z: 112, halfD: 8.2, xMin: -206, xMax: 206 },
];

/**
 * Generates a crisp matte-backlit Atlanta MARTA transit map poster texture for Bus Stop Shelters.
 */
function createBusAdPosterTexture(variant: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const palettes = [
      { bg: '#182436', accent: '#e08b32', title: 'MARTA ZONE 6', sub: 'PEACHTREE · EDGEWOOD' },
      { bg: '#1c2b24', accent: '#d9a441', title: 'ATL BELTLINE', sub: 'EASTSIDE TRAIL LOOP' },
      { bg: '#281d2a', accent: '#6fa4d8', title: 'MIDTOWN EXPRESS', sub: 'ROUTE 110 · EVERY 10M' },
    ];
    const p = palettes[variant % palettes.length];
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, 256, 384);

    // Subtle transit header stripe
    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 0, 256, 54);
    ctx.fillStyle = '#0f141c';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(p.title, 18, 36);

    // Stylized Atlanta transit route line diagram
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(42, 92);
    ctx.lineTo(42, 290);
    ctx.moveTo(42, 188);
    ctx.lineTo(212, 188);
    ctx.stroke();

    ctx.strokeStyle = '#5da4d6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(126, 98);
    ctx.lineTo(126, 300);
    ctx.stroke();

    // Station dots
    const stops = [
      [42, 110],
      [42, 188],
      [42, 266],
      [126, 130],
      [126, 188],
      [126, 256],
      [196, 188],
    ];
    for (const [sx, sy] of stops) {
      ctx.fillStyle = '#edf1f5';
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#141922';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Footer label
    ctx.fillStyle = '#dce2ea';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(p.sub, 18, 344);
    ctx.fillStyle = '#9aa6b5';
    ctx.font = '13px sans-serif';
    ctx.fillText('ATLANTA TRANSIT AUTHORITY', 18, 366);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a weathered matte industrial decal for street utility cabinets & hazard barricades.
 */
function createUtilityPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7b8289';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle weathered panel seam & grime
    ctx.strokeStyle = '#4c5258';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.beginPath();
    ctx.moveTo(128, 10);
    ctx.lineTo(128, 246);
    ctx.stroke();

    // Cooling louver slots
    ctx.fillStyle = '#383d42';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(28, 162 + i * 11, 74, 5);
      ctx.fillRect(154, 162 + i * 11, 74, 5);
    }

    // Yellow/black high-voltage warning placard
    ctx.fillStyle = '#d4a328';
    ctx.fillRect(34, 42, 68, 46);
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 42, 68, 46);
    ctx.fillStyle = '#1b1d20';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('CAUTION', 38, 60);
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('HIGH VOLT', 39, 77);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates matte diagonal orange/white hazard stripes for Urban Props Pack A-frame barricades.
 */
function createBarricadeStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d95f26';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#e5e7eb';
    for (let x = -64; x < 320; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 22, 64);
      ctx.lineTo(x + 44, 0);
      ctx.lineTo(x + 22, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Urban Props Pack (inspired by Rozity Urban Props Pack 377016) — strictly matte low-poly PBR
 * exterior street furniture placed automatically with ZERO overlap against every building,
 * residential house, road lane, and Peachtree Traffic Circle!
 */
export function buildUrbanPropsPack(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  colliders: WorldBoxCollider[],
  emissiveMaterials: THREE.MeshStandardMaterial[]
): { placedCount: number } {
  const root = new THREE.Group();
  root.name = 'UrbanPropsPack';
  root.userData.terrainConformed = true;

  // Snapshot existing colliders so we check every new prop cleanly against every building & road
  const existingColliders = colliders.slice();
  const placedProps: PropBounds[] = [];

  // Explicit doorway clearance aprons (all 4 hideout front+back doors & all 5 walk-in shop entrances)
  const PROTECTED_ENTRANCES: [number, number, number][] = [
    [-86.0, -44.2, 5.2], [-105.0, -44.2, 4.5], // Eastside Pirus HQ front & rear
    [82.0, 44.2, 5.2], [107.0, 44.2, 4.5],     // Westend Crips HQ front & rear
    [50.5, -124.5, 5.2], [50.5, -147.5, 4.5],  // Edgewood Slime HQ front & rear
    [-50.5, 126.0, 5.2], [-50.5, 146.0, 4.5],  // Old Nat'l Hoover HQ front & rear
    [-20.0, -24.0, 4.2], [-12.0, -80.0, 4.2], [20.0, 24.0, 4.2],
    [-12.0, 80.0, 4.2], [12.0, 80.0, 4.2],     // 5 Walk-in shops
  ];

  const isSpotClear = (x: number, z: number, halfW: number, halfD: number): boolean => {
    // Keep outside Peachtree Traffic Circle island & apron
    if (Math.hypot(x, z) < 19.2) return false;
    // Keep all turf & shop entrances 100% unobstructed
    for (let i = 0; i < PROTECTED_ENTRANCES.length; i++) {
      const [ex, ez, er] = PROTECTED_ENTRANCES[i];
      if (Math.hypot(x - ex, z - ez) < er + Math.max(halfW, halfD)) return false;
    }
    // Keep within playable city blocks
    if (Math.abs(x) > 192 || Math.abs(z) > 152) return false;

    const minX = x - halfW;
    const maxX = x + halfW;
    const minZ = z - halfD;
    const maxZ = z + halfD;

    // 1. Check all road lanes (never place props onto driving asphalt!)
    for (const r of NS_ROADS) {
      if (maxZ > r.zMin && minZ < r.zMax && maxX > r.x - r.halfW && minX < r.x + r.halfW) {
        return false;
      }
    }
    for (const r of EW_ROADS) {
      if (maxX > r.xMin && minX < r.xMax && maxZ > r.z - r.halfD && minZ < r.z + r.halfD) {
        return false;
      }
    }

    // 2. Check every existing building, house, porch, fence, and prop collider (0.85m clearance buffer)
    const pad = 0.85;
    for (let i = 0; i < existingColliders.length; i++) {
      const c = existingColliders[i];
      if (
        maxX > c.minX - pad &&
        minX < c.maxX + pad &&
        maxZ > c.minZ - pad &&
        minZ < c.maxZ + pad
      ) {
        return false;
      }
    }

    // 3. Check previously placed Urban Props Pack items (1.1m spacing buffer)
    const propPad = 1.1;
    for (let i = 0; i < placedProps.length; i++) {
      const p = placedProps[i];
      if (
        maxX > p.minX - propPad &&
        minX < p.maxX + propPad &&
        maxZ > p.minZ - propPad &&
        minZ < p.maxZ + propPad
      ) {
        return false;
      }
    }

    return true;
  };

  const reserveProp = (
    x: number,
    z: number,
    halfW: number,
    halfD: number,
    height: number,
    registerCollider: boolean,
    vaultable = false
  ): number => {
    placedProps.push({
      minX: x - halfW,
      maxX: x + halfW,
      minZ: z - halfD,
      maxZ: z + halfD,
    });
    const groundY = getCityElevation(x, z) + 0.16;
    if (registerCollider) {
      colliders.push({
        minX: x - halfW,
        maxX: x + halfW,
        minY: groundY - 0.5,
        maxY: groundY + height,
        minZ: z - halfD,
        maxZ: z + halfD,
        vaultable,
      });
    }
    return groundY;
  };

  // --- STRICTLY MATTE PBR MATERIALS (Zero shiny plastic glare!) ---
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x262b32,
    roughness: 0.88,
    metalness: 0.24,
    envMapIntensity: 0.06,
  });
  const concretePlinthMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: 0x8f9296,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.04,
  });
  const cedarWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrain,
    color: 0x7b563a,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.04,
  });
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x728a9c,
    roughness: 0.72,
    metalness: 0.06,
    transparent: true,
    opacity: 0.34,
    envMapIntensity: 0.08,
  });
  const hydrantRedMat = new THREE.MeshStandardMaterial({
    color: 0xa82a24,
    roughness: 0.86,
    metalness: 0.16,
    envMapIntensity: 0.06,
  });
  const hydrantCapMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a6,
    roughness: 0.82,
    metalness: 0.28,
    envMapIntensity: 0.07,
  });
  const dumpsterGreenMat = new THREE.MeshStandardMaterial({
    color: 0x2b4a3a,
    roughness: 0.9,
    metalness: 0.14,
    envMapIntensity: 0.05,
  });
  const dumpsterBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2c4257,
    roughness: 0.9,
    metalness: 0.14,
    envMapIntensity: 0.05,
  });
  const dumpsterLidMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.04,
  });
  const utilityTex = createUtilityPanelTexture();
  const utilityCabinetMat = new THREE.MeshStandardMaterial({
    map: utilityTex,
    color: 0xbac0c6,
    roughness: 0.88,
    metalness: 0.18,
    envMapIntensity: 0.06,
  });
  const mailboxBlueMat = new THREE.MeshStandardMaterial({
    color: 0x254878,
    roughness: 0.86,
    metalness: 0.16,
    envMapIntensity: 0.06,
  });
  const newsBoxMats = [
    new THREE.MeshStandardMaterial({ color: 0x9c2e2b, roughness: 0.88, metalness: 0.12, envMapIntensity: 0.05 }),
    new THREE.MeshStandardMaterial({ color: 0xc29329, roughness: 0.88, metalness: 0.12, envMapIntensity: 0.05 }),
    new THREE.MeshStandardMaterial({ color: 0x2b6b4d, roughness: 0.88, metalness: 0.12, envMapIntensity: 0.05 }),
  ];
  const bollardYellowMat = new THREE.MeshStandardMaterial({
    color: 0xd4a428,
    roughness: 0.86,
    metalness: 0.12,
    envMapIntensity: 0.05,
  });
  const coneOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xd65c20,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.05,
  });
  const reflectiveBandMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.06,
  });
  const barricadeStripeMat = new THREE.MeshStandardMaterial({
    map: createBarricadeStripeTexture(),
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.05,
  });

  const busAdMats: THREE.MeshStandardMaterial[] = [0, 1, 2].map((v) => {
    const tex = createBusAdPosterTexture(v);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xd9cdb8),
      emissiveIntensity: 0.32,
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: 0.05,
    });
    emissiveMaterials.push(mat);
    return mat;
  });

  // Shared geometries for fast low-poly batching
  const postGeo = new THREE.BoxGeometry(0.11, 2.55, 0.11);
  const hydrantBodyGeo = new THREE.CylinderGeometry(0.145, 0.165, 0.68, 10);
  const hydrantBaseGeo = new THREE.CylinderGeometry(0.21, 0.22, 0.08, 10);
  const hydrantBonnetGeo = new THREE.CylinderGeometry(0.11, 0.155, 0.12, 8);
  const hydrantNozzleGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.36, 8);
  const trashDrumGeo = new THREE.CylinderGeometry(0.27, 0.24, 0.82, 12);
  const trashHoodGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.24, 12);
  const bollardGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.86, 10);
  const bollardStripeGeo = new THREE.CylinderGeometry(0.099, 0.099, 0.14, 10);
  const coneGeo = new THREE.ConeGeometry(0.17, 0.56, 10);
  const coneBaseGeo = new THREE.BoxGeometry(0.38, 0.05, 0.38);

  let placedCount = 0;

  // =========================================================================
  // 1. MODERN BUS STOP SHELTERS (Along major Peachtree & Cross Boulevards)
  // =========================================================================
  const busStopCandidates: { x: number; z: number; rotY: number }[] = [
    { x: 13.8, z: -34, rotY: -Math.PI / 2 },
    { x: -13.8, z: 34, rotY: Math.PI / 2 },
    { x: 13.8, z: 86, rotY: -Math.PI / 2 },
    { x: -13.8, z: -86, rotY: Math.PI / 2 },
    { x: -38, z: 11.8, rotY: Math.PI },
    { x: 38, z: -11.8, rotY: 0 },
    { x: -108, z: -11.8, rotY: 0 },
    { x: 108, z: 11.8, rotY: Math.PI },
    { x: -79.8, z: -34, rotY: Math.PI / 2 },
    { x: 79.8, z: 34, rotY: -Math.PI / 2 },
  ];

  busStopCandidates.forEach((cand, idx) => {
    const isNS = Math.abs(Math.sin(cand.rotY)) > 0.5;
    const hw = isNS ? 1.15 : 2.35;
    const hd = isNS ? 2.35 : 1.15;
    if (!isSpotClear(cand.x, cand.z, hw, hd)) return;

    const gy = reserveProp(cand.x, cand.z, hw, hd, 2.75, true, false);
    const g = new THREE.Group();
    g.position.set(cand.x, gy, cand.z);
    g.rotation.y = cand.rotY;

    // 3 matte charcoal steel posts
    for (const px of [-2.0, 0, 2.0]) {
      const post = new THREE.Mesh(postGeo, darkIronMat);
      post.position.set(px, 1.28, -0.72);
      post.castShadow = true;
      g.add(post);
    }
    // Cantilevered sloped shelter canopy roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.14, 1.82), darkIronMat);
    roof.position.set(0, 2.58, 0.02);
    roof.rotation.x = 0.05;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Matte-tinted windbreak back glass panels
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.15, 0.06), shelterGlassMat);
    backGlass.position.set(0, 1.32, -0.72);
    g.add(backGlass);

    // Side illuminated MARTA route lightbox case
    const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 1.32), darkIronMat);
    adBox.position.set(2.02, 1.22, -0.05);
    adBox.castShadow = true;
    g.add(adBox);

    const posterFaceGeo = new THREE.PlaneGeometry(1.12, 1.88);
    const adMat = busAdMats[idx % busAdMats.length];
    const posterL = new THREE.Mesh(posterFaceGeo, adMat);
    posterL.position.set(1.92, 1.24, -0.05);
    posterL.rotation.y = -Math.PI / 2;
    const posterR = new THREE.Mesh(posterFaceGeo, adMat);
    posterR.position.set(2.12, 1.24, -0.05);
    posterR.rotation.y = Math.PI / 2;
    g.add(posterL, posterR);

    // Timber-slat waiting bench inside shelter
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.48), cedarWoodMat);
    seat.position.set(-0.42, 0.48, -0.34);
    seat.castShadow = true;
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.34, 0.06), cedarWoodMat);
    backSlat.position.set(-0.42, 0.82, -0.58);
    for (const lx of [-1.45, 0.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.42), darkIronMat);
      leg.position.set(lx, 0.24, -0.34);
      g.add(leg);
    }
    g.add(seat, backSlat);

    root.add(g);
    placedCount++;
  });

  // =========================================================================
  // 2. LIDDED ALLEY & CURBSIDE DUMPSTERS (Vaultable tactical cover!)
  // =========================================================================
  const dumpsterCandidates: { x: number; z: number; rotY: number }[] = [
    { x: -34, z: -48, rotY: 0 },
    { x: 36, z: -48, rotY: Math.PI },
    { x: -38, z: 48, rotY: 0 },
    { x: 38, z: 48, rotY: Math.PI },
    { x: -112, z: -46, rotY: Math.PI / 2 },
    { x: 112, z: -46, rotY: -Math.PI / 2 },
    { x: -114, z: 46, rotY: Math.PI / 2 },
    { x: 114, z: 46, rotY: -Math.PI / 2 },
    { x: -46, z: -132, rotY: 0 },
    { x: 46, z: -132, rotY: 0 },
    { x: -46, z: 132, rotY: Math.PI },
    { x: 46, z: 132, rotY: Math.PI },
    { x: -124, z: -132, rotY: 0 },
    { x: 124, z: 132, rotY: Math.PI },
  ];

  dumpsterCandidates.forEach((cand, idx) => {
    const isNS = Math.abs(Math.sin(cand.rotY)) > 0.5;
    const hw = isNS ? 0.72 : 1.15;
    const hd = isNS ? 1.15 : 0.72;
    if (!isSpotClear(cand.x, cand.z, hw, hd)) return;

    const gy = reserveProp(cand.x, cand.z, hw, hd, 1.32, true, true);
    const g = new THREE.Group();
    g.position.set(cand.x, gy, cand.z);
    g.rotation.y = cand.rotY;

    const bodyMat = idx % 2 === 0 ? dumpsterGreenMat : dumpsterBlueMat;
    const hopper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.12, 1.26), bodyMat);
    hopper.position.y = 0.64;
    hopper.castShadow = true;
    hopper.receiveShadow = true;
    g.add(hopper);

    // Top steel reinforcement rim + side fork pockets
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.34), darkIronMat);
    rim.position.y = 1.2;
    g.add(rim);
    for (const sx of [-1.08, 1.08]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.42), darkIronMat);
      pocket.position.set(sx, 0.52, 0);
      g.add(pocket);
    }
    // Dual hinged matte black polymer lids
    for (const lx of [-0.52, 0.52]) {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.32), dumpsterLidMat);
      lid.position.set(lx, 1.28, 0);
      lid.rotation.x = 0.07;
      lid.castShadow = true;
      g.add(lid);
    }
    // 4 heavy caster wheels
    for (const [wx, wz] of [[-0.82, -0.46], [0.82, -0.46], [-0.82, 0.46], [0.82, 0.46]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), dumpsterLidMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.08, wz);
      g.add(wheel);
    }

    root.add(g);
    placedCount++;
  });

  // =========================================================================
  // 3. STREET UTILITY / ELECTRICAL TRANSFORMER CABINETS
  // =========================================================================
  const utilityCandidates: { x: number; z: number; rotY: number }[] = [
    { x: 14.5, z: -50, rotY: -Math.PI / 2 },
    { x: -14.5, z: 50, rotY: Math.PI / 2 },
    { x: -62.5, z: -14.5, rotY: 0 },
    { x: 62.5, z: 14.5, rotY: Math.PI },
    { x: -62.5, z: 100.5, rotY: 0 },
    { x: 62.5, z: -100.5, rotY: Math.PI },
    { x: -142.5, z: -14.5, rotY: 0 },
    { x: 142.5, z: 14.5, rotY: Math.PI },
    { x: 14.5, z: 124.5, rotY: -Math.PI / 2 },
    { x: -14.5, z: -124.5, rotY: Math.PI / 2 },
  ];

  for (const cand of utilityCandidates) {
    if (!isSpotClear(cand.x, cand.z, 0.78, 0.68)) continue;
    const gy = reserveProp(cand.x, cand.z, 0.72, 0.58, 1.55, true, true);
    const g = new THREE.Group();
    g.position.set(cand.x, gy, cand.z);
    g.rotation.y = cand.rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.2, 0.92), concretePlinthMat);
    plinth.position.y = 0.1;
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.32, 0.76), utilityCabinetMat);
    cabinet.position.y = 0.86;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.82), darkIronMat);
    cap.position.y = 1.55;
    g.add(plinth, cabinet, cap);

    root.add(g);
    placedCount++;
  }

  // =========================================================================
  // 4. CORNER MAILBOXES & NEWSPAPER DISPENSER CLUSTERS
  // =========================================================================
  const mailClusterCandidates: { x: number; z: number; rotY: number }[] = [
    { x: -13.2, z: -22, rotY: Math.PI / 2 },
    { x: 13.2, z: 22, rotY: -Math.PI / 2 },
    { x: -26, z: -11.6, rotY: 0 },
    { x: 26, z: 11.6, rotY: Math.PI },
    { x: -80.4, z: 13.4, rotY: Math.PI },
    { x: 80.4, z: -13.4, rotY: 0 },
    { x: -80.4, z: -99.5, rotY: Math.PI },
    { x: 80.4, z: 99.5, rotY: 0 },
    { x: -13.2, z: 98, rotY: Math.PI / 2 },
    { x: 13.2, z: -98, rotY: -Math.PI / 2 },
  ];

  mailClusterCandidates.forEach((cand, idx) => {
    const isNS = Math.abs(Math.sin(cand.rotY)) > 0.5;
    const hw = isNS ? 0.52 : 1.05;
    const hd = isNS ? 1.05 : 0.52;
    if (!isSpotClear(cand.x, cand.z, hw, hd)) return;

    const gy = reserveProp(cand.x, cand.z, hw, hd, 1.25, true, true);
    const g = new THREE.Group();
    g.position.set(cand.x, gy, cand.z);
    g.rotation.y = cand.rotY;

    // Classic blue city mailbox with curved barrel roof & chute
    const mbLegs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), darkIronMat);
    mbLegs.position.set(-0.56, 0.12, 0);
    const mbBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.82, 0.54), mailboxBlueMat);
    mbBody.position.set(-0.56, 0.65, 0);
    mbBody.castShadow = true;
    const mbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.54, 12, 1, false, 0, Math.PI), mailboxBlueMat);
    mbTop.rotation.z = Math.PI / 2;
    mbTop.rotation.y = Math.PI / 2;
    mbTop.position.set(-0.56, 1.06, 0);
    const mbChute = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.1), darkIronMat);
    mbChute.position.set(-0.56, 0.92, 0.28);
    g.add(mbLegs, mbBody, mbTop, mbChute);

    // Twin colorful matte newspaper dispenser boxes beside mailbox
    for (let ni = 0; ni < 2; ni++) {
      const nx = 0.08 + ni * 0.54;
      const nMat = newsBoxMats[(idx + ni) % newsBoxMats.length];
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.36), darkIronMat);
      ped.position.set(nx, 0.15, 0);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.44), nMat);
      box.position.set(nx, 0.66, 0);
      box.castShadow = true;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.28), reflectiveBandMat);
      win.position.set(nx, 0.74, 0.225);
      const coinTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), darkIronMat);
      coinTop.position.set(nx, 1.08, 0.04);
      g.add(ped, box, win, coinTop);
    }

    root.add(g);
    placedCount++;
  });

  // =========================================================================
  // 5. CAST-IRON FIRE HYDRANTS & STEEL STREET TRASH BINS (Along major curbs)
  // =========================================================================
  const curbCoords: { x: number; z: number; kind: 'hydrant' | 'trash' | 'bollard' }[] = [
    // Peachtree Ave curbs (X = +-12.6)
    { x: 12.6, z: -24, kind: 'hydrant' },
    { x: -12.6, z: -42, kind: 'trash' },
    { x: 12.6, z: -78, kind: 'trash' },
    { x: -12.6, z: -96, kind: 'hydrant' },
    { x: 12.6, z: 24, kind: 'trash' },
    { x: -12.6, z: 42, kind: 'hydrant' },
    { x: 12.6, z: 78, kind: 'hydrant' },
    { x: -12.6, z: 96, kind: 'trash' },
    { x: 12.6, z: -130, kind: 'hydrant' },
    { x: -12.6, z: 130, kind: 'trash' },
    // Central EW Corridor (Z = +-10.8)
    { x: -24, z: 10.8, kind: 'hydrant' },
    { x: -50, z: -10.8, kind: 'trash' },
    { x: 24, z: -10.8, kind: 'hydrant' },
    { x: 50, z: 10.8, kind: 'trash' },
    { x: -94, z: 10.8, kind: 'hydrant' },
    { x: -126, z: -10.8, kind: 'trash' },
    { x: 94, z: -10.8, kind: 'hydrant' },
    { x: 126, z: 10.8, kind: 'trash' },
    // West & East Avenues (X = +-79.6)
    { x: -79.6, z: -24, kind: 'trash' },
    { x: -79.6, z: 24, kind: 'hydrant' },
    { x: -79.6, z: -84, kind: 'hydrant' },
    { x: -79.6, z: 84, kind: 'trash' },
    { x: 79.6, z: -24, kind: 'hydrant' },
    { x: 79.6, z: 24, kind: 'trash' },
    { x: 79.6, z: -84, kind: 'trash' },
    { x: 79.6, z: 84, kind: 'hydrant' },
    // Outer Ring & Residential Crossings
    { x: -144.4, z: -36, kind: 'hydrant' },
    { x: -144.4, z: 36, kind: 'trash' },
    { x: 144.4, z: -36, kind: 'trash' },
    { x: 144.4, z: 36, kind: 'hydrant' },
    { x: -34, z: -102.8, kind: 'trash' },
    { x: 34, z: 102.8, kind: 'trash' },
    { x: -106, z: -102.8, kind: 'hydrant' },
    { x: 106, z: 102.8, kind: 'hydrant' },
    // Corner protective safety bollards
    { x: 12.6, z: -12.6, kind: 'bollard' },
    { x: -12.6, z: -12.6, kind: 'bollard' },
    { x: 12.6, z: 12.6, kind: 'bollard' },
    { x: -12.6, z: 12.6, kind: 'bollard' },
    { x: -64.2, z: -11.4, kind: 'bollard' },
    { x: 64.2, z: 11.4, kind: 'bollard' },
    { x: -64.2, z: 53.5, kind: 'bollard' },
    { x: 64.2, z: -53.5, kind: 'bollard' },
  ];

  for (const item of curbCoords) {
    if (!isSpotClear(item.x, item.z, 0.38, 0.38)) continue;
    const gy = reserveProp(item.x, item.z, 0.32, 0.32, 0.95, false);
    const g = new THREE.Group();
    g.position.set(item.x, gy, item.z);

    if (item.kind === 'hydrant') {
      const base = new THREE.Mesh(hydrantBaseGeo, hydrantRedMat);
      base.position.y = 0.04;
      const body = new THREE.Mesh(hydrantBodyGeo, hydrantRedMat);
      body.position.y = 0.38;
      body.castShadow = true;
      const bonnet = new THREE.Mesh(hydrantBonnetGeo, hydrantCapMat);
      bonnet.position.y = 0.78;
      const sideNozzles = new THREE.Mesh(hydrantNozzleGeo, hydrantCapMat);
      sideNozzles.rotation.z = Math.PI / 2;
      sideNozzles.position.y = 0.54;
      const frontNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.14, 8), hydrantCapMat);
      frontNozzle.rotation.x = Math.PI / 2;
      frontNozzle.position.set(0, 0.44, 0.14);
      g.add(base, body, bonnet, sideNozzles, frontNozzle);
    } else if (item.kind === 'trash') {
      const drum = new THREE.Mesh(trashDrumGeo, darkIronMat);
      drum.position.y = 0.41;
      drum.castShadow = true;
      const hood = new THREE.Mesh(trashHoodGeo, darkIronMat);
      hood.position.y = 0.96;
      const rimBand = new THREE.Mesh(new THREE.CylinderGeometry(0.276, 0.276, 0.06, 12), bollardYellowMat);
      rimBand.position.y = 0.76;
      g.add(drum, hood, rimBand);
    } else {
      const post = new THREE.Mesh(bollardGeo, bollardYellowMat);
      post.position.y = 0.43;
      post.castShadow = true;
      const band = new THREE.Mesh(bollardStripeGeo, darkIronMat);
      band.position.y = 0.68;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), darkIronMat);
      cap.position.y = 0.86;
      g.add(post, band, cap);
    }

    root.add(g);
    placedCount++;
  }

  // =========================================================================
  // 6. ROADWORK A-FRAME BARRICADES & TRAFFIC CONE SETS (Curbside Maintenance)
  // =========================================================================
  const roadworkSpots: { x: number; z: number; rotY: number }[] = [
    { x: -13.4, z: -72, rotY: 0.25 },
    { x: 13.4, z: 50, rotY: -0.22 },
    { x: -46, z: 11.4, rotY: 0.14 },
    { x: 96, z: -11.4, rotY: -0.18 },
    { x: -79.4, z: 48, rotY: 1.48 },
    { x: 79.4, z: -48, rotY: -1.42 },
  ];

  for (const rw of roadworkSpots) {
    if (!isSpotClear(rw.x, rw.z, 1.05, 0.85)) continue;
    const gy = reserveProp(rw.x, rw.z, 0.95, 0.55, 0.95, true, true);
    const g = new THREE.Group();
    g.position.set(rw.x, gy, rw.z);
    g.rotation.y = rw.rotY;

    // A-frame metal legs + matte hazard striped boards
    for (const sx of [-0.62, 0.62]) {
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), darkIronMat);
      legA.position.set(sx, 0.45, -0.16);
      legA.rotation.x = 0.26;
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), darkIronMat);
      legB.position.set(sx, 0.45, 0.16);
      legB.rotation.x = -0.26;
      g.add(legA, legB);
    }
    const boardTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 0.05), barricadeStripeMat);
    boardTop.position.set(0, 0.74, 0);
    boardTop.castShadow = true;
    const boardLow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.18, 0.05), barricadeStripeMat);
    boardLow.position.set(0, 0.42, 0);
    g.add(boardTop, boardLow);

    // 2 weighted matte safety traffic cones flanking the barricade
    for (const [cx, cz] of [[-1.02, 0.22], [1.02, -0.18]]) {
      const cBase = new THREE.Mesh(coneBaseGeo, darkIronMat);
      cBase.position.set(cx, 0.025, cz);
      const cone = new THREE.Mesh(coneGeo, coneOrangeMat);
      cone.position.set(cx, 0.31, cz);
      cone.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.115, 0.11, 10), reflectiveBandMat);
      band.position.set(cx, 0.38, cz);
      g.add(cBase, cone, band);
    }

    root.add(g);
    placedCount++;
  }

  // =========================================================================
  // 7. TIMBER & CAST-IRON SIDEWALK PLAZA BENCHES (Along open promenade curbs)
  // =========================================================================
  const benchSpots: { x: number; z: number; rotY: number }[] = [
    { x: -13.6, z: 22, rotY: Math.PI / 2 },
    { x: 13.6, z: -22, rotY: -Math.PI / 2 },
    { x: -34, z: -11.8, rotY: 0 },
    { x: 34, z: 11.8, rotY: Math.PI },
    { x: -94, z: -11.8, rotY: 0 },
    { x: 94, z: 11.8, rotY: Math.PI },
    { x: -79.8, z: -18, rotY: Math.PI / 2 },
    { x: 79.8, z: 18, rotY: -Math.PI / 2 },
  ];

  for (const bs of benchSpots) {
    const isNS = Math.abs(Math.sin(bs.rotY)) > 0.5;
    const hw = isNS ? 0.48 : 1.02;
    const hd = isNS ? 1.02 : 0.48;
    if (!isSpotClear(bs.x, bs.z, hw, hd)) continue;
    const gy = reserveProp(bs.x, bs.z, hw, hd, 0.85, true, true);

    const g = new THREE.Group();
    g.position.set(bs.x, gy, bs.z);
    g.rotation.y = bs.rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), cedarWoodMat);
    seat.position.set(0, 0.44, 0.04);
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.07), cedarWoodMat);
    back.position.set(0, 0.74, -0.2);
    back.rotation.x = -0.18;
    back.castShadow = true;
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.48), darkIronMat);
      leg.position.set(lx, 0.22, 0.02);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.44), darkIronMat);
      arm.position.set(lx, 0.62, 0.02);
      g.add(leg, arm);
    }
    g.add(seat, back);
    root.add(g);
    placedCount++;
  }

  scene.add(root);
  return { placedCount };
}
