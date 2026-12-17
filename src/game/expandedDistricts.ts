import * as THREE from 'three';
import { GangId, MinimapBuilding, StoreLocation } from './types';
import { ProceduralTextureSet } from './textures';
import { getCityElevation } from './terrain3d';
import { HangoutSeat, WorldBoxCollider } from './mapBuilder';
import { buildTerrainConformedPlane } from './organicCityFeatures';

export interface ExpandedDistrictsContext {
  scene: THREE.Scene;
  textures: ProceduralTextureSet;
  colliders: WorldBoxCollider[];
  raycastMeshes: THREE.Object3D[];
  minimapBuildings: MinimapBuilding[];
  coverSpots: { x: number; z: number }[];
  stores: StoreLocation[];
  hangoutSeats: HangoutSeat[];
  blockHangouts: Record<GangId, { x: number; z: number }[]>;
  cutWaypoints: { x: number; z: number }[];
  civilianWaypoints: { x: number; z: number }[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  wetSurfaceMaterials: { mat: THREE.MeshStandardMaterial; dryRoughness: number; dryEnv: number }[];
  registerSnowSurface: (mat: THREE.MeshStandardMaterial, snowBlend: number) => void;
  walkableInteriorStoreIds: Set<string>;
  buildUrbanTree: (seed: number, barkTex: THREE.CanvasTexture, barkNormal: THREE.CanvasTexture) => THREE.Group;
  sidewalkMat: THREE.MeshStandardMaterial;
  curbStoneMat: THREE.MeshStandardMaterial;
  grassMat: THREE.MeshStandardMaterial;
  intersectionAsphaltMat: THREE.MeshStandardMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  fenceMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
}

/**
 * Generates a crisp procedural matte canvas sign texture (gas prices, car wash fascia,
 * strip mall storefronts, food truck menus, or Atlanta alley murals).
 */
function createSignCanvasTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  accentHex: string,
  width = 512,
  height = 160
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);

    // Subtle matte weathered border frame
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(4, Math.round(height * 0.045));
    ctx.strokeRect(8, 8, width - 16, height - 16);

    ctx.fillStyle = accentHex;
    ctx.fillRect(14, height - 22, width - 28, 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fgHex;
    ctx.font = `900 ${Math.round(height * 0.34)}px Impact, "Arial Black", sans-serif`;
    ctx.fillText(title, width / 2, height * (subtitle ? 0.38 : 0.5));

    if (subtitle) {
      ctx.fillStyle = accentHex;
      ctx.font = `700 ${Math.round(height * 0.16)}px "DM Sans", Arial, sans-serif`;
      ctx.fillText(subtitle, width / 2, height * 0.72);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a vibrant yet strictly matte Atlanta street mural canvas texture for skate ledges & alleys.
 */
function createMuralCanvasTexture(
  headline: string,
  subline: string,
  palette: [string, string, string, string]
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Brick base wash
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, 512, 256);

    // Geometric street art diagonal color blocks
    ctx.fillStyle = palette[1];
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(185, 0);
    ctx.lineTo(340, 0);
    ctx.lineTo(155, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette[2];
    ctx.beginPath();
    ctx.arc(415, 118, 82, 0, Math.PI * 2);
    ctx.fill();

    // Stylized Atlanta skyline silhouette along bottom
    ctx.fillStyle = 'rgba(12, 15, 22, 0.78)';
    const bars = [26, 48, 36, 72, 42, 96, 54, 62, 34, 80, 44, 30];
    for (let i = 0; i < bars.length; i++) {
      ctx.fillRect(i * 44, 256 - bars[i], 38, bars[i]);
    }

    // Bold graffiti stencil lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0d1016';
    ctx.font = '900 68px Impact, "Arial Black", sans-serif';
    ctx.strokeText(headline, 256, 108);
    ctx.fillStyle = palette[3];
    ctx.fillText(headline, 256, 108);

    ctx.font = '800 24px "DM Sans", Arial, sans-serif';
    ctx.strokeStyle = '#0d1016';
    ctx.lineWidth = 5;
    ctx.strokeText(subline, 256, 166);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(subline, 256, 166);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 4 new outer 1.6x Atlanta districts (Kirkwood Residential Cul-de-Sac & Trap Houses,
 * Bankhead Strip Mall Plaza / Gas Station / Drive-Through Car Wash, Grant Park Urban Skate &
 * Basketball Courts + Food-Truck Courtyard, and Mechanicsville Open Auto Garage & Container Alleys)
 * plus a city-wide instanced architectural, street-prop, and road-infrastructure detail pass.
 */
export function buildExpandedOuterDistrictsAndDetails(ctx: ExpandedDistrictsContext): void {
  const {
    scene,
    textures,
    colliders,
    raycastMeshes,
    minimapBuildings,
    coverSpots,
    stores,
    hangoutSeats,
    blockHangouts,
    cutWaypoints,
    civilianWaypoints,
    emissiveMaterials,
    registerSnowSurface,
    walkableInteriorStoreIds,
    buildUrbanTree,
    curbStoneMat,
    grassMat,
    intersectionAsphaltMat,
    stripeMat,
    fenceMat,
    ironMat,
  } = ctx;

  // All custom structures placed in this module explicitly compute exact getCityElevation(x, z),
  // so mark root as terrainConformed = true to avoid double-elevation sweeps.
  const root = new THREE.Group();
  root.name = 'ExpandedOuterDistricts16x';
  root.userData.terrainConformed = true;
  scene.add(root);

  // --- Shared Strictly Matte PBR Materials (Zero Shiny Plastic!) ---
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x8e9298,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.08,
  });
  const darkConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x555b63,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.06,
  });
  const skateConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xb3b7bc,
    roughness: 0.91,
    metalness: 0.02,
    envMapIntensity: 0.08,
  });
  const brickWarmMat = new THREE.MeshStandardMaterial({
    map: textures.brickEast,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0x8d5345,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const stuccoCreamMat = new THREE.MeshStandardMaterial({
    color: 0xc9bfa8,
    roughness: 0.93,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const sidingSageMat = new THREE.MeshStandardMaterial({
    color: 0x768577,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const sidingTanMat = new THREE.MeshStandardMaterial({
    color: 0xb7a68a,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const sidingSlateMat = new THREE.MeshStandardMaterial({
    color: 0x62707d,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const woodPorchMat = new THREE.MeshStandardMaterial({
    color: 0x6c533c,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.05,
  });
  const woodFenceMat = new THREE.MeshStandardMaterial({
    color: 0x7a6249,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.05,
  });
  const roofShingleMat = new THREE.MeshStandardMaterial({
    color: 0x33373e,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.05,
  });
  const canopyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce2,
    roughness: 0.88,
    metalness: 0.06,
    envMapIntensity: 0.08,
  });
  const carWashBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d5f8a,
    roughness: 0.86,
    metalness: 0.08,
    envMapIntensity: 0.08,
  });
  const yellowSafetyMat = new THREE.MeshStandardMaterial({
    color: 0xd99b18,
    roughness: 0.86,
    metalness: 0.06,
    envMapIntensity: 0.08,
  });
  const steelGalvMat = new THREE.MeshStandardMaterial({
    color: 0x8d959e,
    roughness: 0.82,
    metalness: 0.25,
    envMapIntensity: 0.12,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262a31,
    roughness: 0.86,
    metalness: 0.22,
    envMapIntensity: 0.1,
  });
  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0x9b9488,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.05,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffc66b,
    emissiveIntensity: 0.95,
    roughness: 0.4,
    metalness: 0.0,
  });
  warmGlowMat.userData.emissiveScale = 1.15;
  emissiveMaterials.push(warmGlowMat);

  const glassWindowMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b4c,
    roughness: 0.42,
    metalness: 0.18,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 0.2,
  });
  const courtGreenMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a44,
    roughness: 0.93,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const courtKeyMat = new THREE.MeshStandardMaterial({
    color: 0x8a382c,
    roughness: 0.93,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x355432,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.05,
  });
  registerSnowSurface(roofShingleMat, 0.82);
  registerSnowSurface(shrubMat, 0.68);

  // --- Geometry & Collider Helpers ---
  const addBoxCollider = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    minY: number,
    maxY: number,
    vaultable = false
  ) => {
    const gy = getCityElevation(cx, cz);
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: gy + minY,
      maxY: gy + maxY,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      vaultable,
    });
  };

  const addSolidBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    lx: number,
    ly: number,
    lz: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  };

  /**
   * Builds an enterable walk-in structure with wide open doorway on any chosen face
   * (zero blocking colliders across door threshold so player & NPCs walk right in!).
   */
  const buildEnterableBuilding = (opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    doorFace: 'N' | 'S' | 'E' | 'W';
    doorW: number;
    wallMat: THREE.Material;
    roofMat: THREE.Material;
    floorMat: THREE.Material;
    pitchedRoof?: boolean;
    gang?: GangId;
    registerMinimap?: boolean;
    sign?: { title: string; subtitle: string; bg: string; fg: string; accent: string };
    awningColor?: number;
  }): { group: THREE.Group; baseY: number } => {
    const baseY = getCityElevation(opts.x, opts.z);
    const g = new THREE.Group();
    g.position.set(opts.x, baseY, opts.z);
    root.add(g);

    const wallT = 0.36;
    const floorH = 0.24;
    const hw = opts.w / 2;
    const hd = opts.d / 2;
    const doorH = Math.min(opts.h - 0.65, 3.0);

    // Foundation plinth (reaches down 2.8m into sloped hillsides so building never floats!)
    addSolidBox(g, opts.w + 0.3, 2.8 + floorH, opts.d + 0.3, 0, floorH - (2.8 + floorH) / 2, 0, darkConcreteMat, false, true);
    // Clean interior floor slab
    addSolidBox(g, opts.w - 0.2, 0.08, opts.d - 0.2, 0, floorH + 0.04, 0, opts.floorMat, false, true);

    // Build all 4 exterior walls, splitting the doorFace cleanly around the open doorway!
    const buildWallNS = (sideZ: number, hasDoor: boolean) => {
      if (!hasDoor) {
        const m = addSolidBox(g, opts.w, opts.h, wallT, 0, floorH + opts.h / 2, sideZ, opts.wallMat);
        raycastMeshes.push(m);
        addBoxCollider(opts.x, opts.z + sideZ, opts.w, wallT, 0, opts.h + 0.4);
      } else {
        const sideSegW = Math.max(0.8, (opts.w - opts.doorW) / 2);
        const leftX = -hw + sideSegW / 2;
        const rightX = hw - sideSegW / 2;
        const mL = addSolidBox(g, sideSegW, opts.h, wallT, leftX, floorH + opts.h / 2, sideZ, opts.wallMat);
        const mR = addSolidBox(g, sideSegW, opts.h, wallT, rightX, floorH + opts.h / 2, sideZ, opts.wallMat);
        const lintelH = Math.max(0.45, opts.h - doorH);
        addSolidBox(g, opts.doorW, lintelH, wallT, 0, floorH + doorH + lintelH / 2, sideZ, opts.wallMat);
        raycastMeshes.push(mL, mR);
        addBoxCollider(opts.x + leftX, opts.z + sideZ, sideSegW, wallT, 0, opts.h + 0.4);
        addBoxCollider(opts.x + rightX, opts.z + sideZ, sideSegW, wallT, 0, opts.h + 0.4);
      }
    };

    const buildWallEW = (sideX: number, hasDoor: boolean) => {
      if (!hasDoor) {
        const m = addSolidBox(g, wallT, opts.h, opts.d, sideX, floorH + opts.h / 2, 0, opts.wallMat);
        raycastMeshes.push(m);
        addBoxCollider(opts.x + sideX, opts.z, wallT, opts.d, 0, opts.h + 0.4);
      } else {
        const sideSegD = Math.max(0.8, (opts.d - opts.doorW) / 2);
        const northZ = -hd + sideSegD / 2;
        const southZ = hd - sideSegD / 2;
        const mN = addSolidBox(g, wallT, opts.h, sideSegD, sideX, floorH + opts.h / 2, northZ, opts.wallMat);
        const mS = addSolidBox(g, wallT, opts.h, sideSegD, sideX, floorH + opts.h / 2, southZ, opts.wallMat);
        const lintelH = Math.max(0.45, opts.h - doorH);
        addSolidBox(g, wallT, lintelH, opts.doorW, sideX, floorH + doorH + lintelH / 2, 0, opts.wallMat);
        raycastMeshes.push(mN, mS);
        addBoxCollider(opts.x + sideX, opts.z + northZ, wallT, sideSegD, 0, opts.h + 0.4);
        addBoxCollider(opts.x + sideX, opts.z + southZ, wallT, sideSegD, 0, opts.h + 0.4);
      }
    };

    buildWallNS(-hd + wallT / 2, opts.doorFace === 'N');
    buildWallNS(hd - wallT / 2, opts.doorFace === 'S');
    buildWallEW(-hw + wallT / 2, opts.doorFace === 'W');
    buildWallEW(hw - wallT / 2, opts.doorFace === 'E');

    // Roof (either flat commercial parapet or pitched Southern bungalow roof)
    if (opts.pitchedRoof) {
      addSolidBox(g, opts.w + 0.8, 0.24, opts.d + 0.8, 0, floorH + opts.h + 0.12, 0, opts.roofMat);
      const ridgeGeo = new THREE.CylinderGeometry(0.15, Math.max(opts.w, opts.d) * 0.68, 2.2, 4);
      ridgeGeo.rotateY(Math.PI / 4);
      const ridge = new THREE.Mesh(ridgeGeo, opts.roofMat);
      ridge.scale.set(opts.w / Math.max(opts.w, opts.d), 1, opts.d / Math.max(opts.w, opts.d));
      ridge.position.set(0, floorH + opts.h + 1.28, 0);
      ridge.castShadow = true;
      g.add(ridge);
    } else {
      addSolidBox(g, opts.w + 0.35, 0.34, opts.d + 0.35, 0, floorH + opts.h + 0.17, 0, opts.roofMat);
      // Rooftop parapet lips
      addSolidBox(g, opts.w + 0.35, 0.55, 0.26, 0, floorH + opts.h + 0.58, -hd, darkConcreteMat, false, true);
      addSolidBox(g, opts.w + 0.35, 0.55, 0.26, 0, floorH + opts.h + 0.58, hd, darkConcreteMat, false, true);
      addSolidBox(g, 0.26, 0.55, opts.d + 0.35, -hw, floorH + opts.h + 0.58, 0, darkConcreteMat, false, true);
      addSolidBox(g, 0.26, 0.55, opts.d + 0.35, hw, floorH + opts.h + 0.58, 0, darkConcreteMat, false, true);
    }

    // Interior warm ceiling light fixture so walk-in rooms are welcoming & readable
    addSolidBox(g, Math.min(3.2, opts.w * 0.4), 0.12, 0.55, 0, floorH + opts.h - 0.12, 0, warmGlowMat, false, false);

    // Optional storefront fascia sign & angled striped awning over doorFace
    if (opts.sign) {
      const sTex = createSignCanvasTexture(opts.sign.title, opts.sign.subtitle, opts.sign.bg, opts.sign.fg, opts.sign.accent);
      const sMat = new THREE.MeshStandardMaterial({
        map: sTex,
        emissiveMap: sTex,
        emissive: new THREE.Color(opts.sign.fg),
        emissiveIntensity: 0.45,
        roughness: 0.72,
        metalness: 0.04,
      });
      sMat.userData.emissiveScale = 0.8;
      emissiveMaterials.push(sMat);
      const signLen = Math.min((opts.doorFace === 'N' || opts.doorFace === 'S' ? opts.w : opts.d) - 1.2, 8.8);
      const signH = 1.35;
      const signY = floorH + opts.h + 0.2;
      const signMesh = new THREE.Mesh(new THREE.BoxGeometry(signLen, signH, 0.24), [
        darkMetalMat, darkMetalMat, darkMetalMat, darkMetalMat, sMat, sMat,
      ]);
      if (opts.doorFace === 'N') {
        signMesh.position.set(0, signY, -hd - 0.18);
      } else if (opts.doorFace === 'S') {
        signMesh.position.set(0, signY, hd + 0.18);
      } else if (opts.doorFace === 'E') {
        signMesh.rotation.y = Math.PI / 2;
        signMesh.position.set(hw + 0.18, signY, 0);
      } else {
        signMesh.rotation.y = Math.PI / 2;
        signMesh.position.set(-hw - 0.18, signY, 0);
      }
      g.add(signMesh);
    }

    if (opts.awningColor !== undefined) {
      const awningMat = new THREE.MeshStandardMaterial({
        color: opts.awningColor,
        roughness: 0.9,
        metalness: 0.02,
        envMapIntensity: 0.06,
      });
      const awnLen = Math.min((opts.doorFace === 'N' || opts.doorFace === 'S' ? opts.w : opts.d) - 0.8, 10.2);
      const awn = new THREE.Mesh(new THREE.BoxGeometry(awnLen, 0.14, 1.55), awningMat);
      const awnY = floorH + doorH + 0.22;
      if (opts.doorFace === 'N') {
        awn.position.set(0, awnY, -hd - 0.72);
        awn.rotation.x = -0.26;
      } else if (opts.doorFace === 'S') {
        awn.position.set(0, awnY, hd + 0.72);
        awn.rotation.x = 0.26;
      } else if (opts.doorFace === 'E') {
        awn.rotation.y = Math.PI / 2;
        awn.rotation.z = -0.26;
        awn.position.set(hw + 0.72, awnY, 0);
      } else {
        awn.rotation.y = Math.PI / 2;
        awn.rotation.z = 0.26;
        awn.position.set(-hw - 0.72, awnY, 0);
      }
      g.add(awn);
    }

    if (opts.registerMinimap !== false) {
      minimapBuildings.push({ x: opts.x, z: opts.z, w: opts.w, d: opts.d, gang: opts.gang });
    }
    return { group: g, baseY };
  };

  /**
   * Adds an enterable-house living room sofa + coffee table + glowing TV + registered HangoutSeat.
   */
  const furnishTrapInterior = (
    g: THREE.Group,
    wx: number,
    wz: number,
    baseY: number,
    seatId: string,
    gang: GangId
  ) => {
    const floorY = 0.28;
    const couchMat = new THREE.MeshStandardMaterial({ color: 0x4b3d36, roughness: 0.94, metalness: 0.0 });
    // Couch against west wall facing east
    addSolidBox(g, 1.0, 0.46, 3.2, -3.6, floorY + 0.23, 0, couchMat, true, true);
    addSolidBox(g, 0.28, 0.88, 3.2, -4.02, floorY + 0.44, 0, couchMat, true, true);
    // Coffee table + purple lean cups + rolling tray
    addSolidBox(g, 0.95, 0.42, 1.9, -1.7, floorY + 0.21, 0, woodPorchMat, true, true);
    addSolidBox(g, 0.12, 0.18, 0.12, -1.6, floorY + 0.51, -0.35, canopyWhiteMat, false, false);
    addSolidBox(g, 0.12, 0.18, 0.12, -1.8, floorY + 0.51, 0.4, canopyWhiteMat, false, false);
    // Flatscreen TV console against north interior wall
    addSolidBox(g, 2.2, 0.62, 0.55, 0.4, floorY + 0.31, -4.2, darkMetalMat, true, true);
    const tvGlow = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    tvGlow.userData.emissiveScale = 0.9;
    emissiveMaterials.push(tvGlow);
    addSolidBox(g, 1.85, 1.05, 0.1, 0.4, floorY + 1.24, -4.35, tvGlow, false, false);

    // Register 2 clean couch seats facing east (+X)
    for (let si = 0; si < 2; si++) {
      const lz = si === 0 ? -0.75 : 0.75;
      hangoutSeats.push({
        id: `${seatId}_${si}`,
        gang,
        x: wx - 3.4,
        z: wz + lz,
        baseY: baseY + floorY,
        seatY: 0.46,
        yaw: -Math.PI / 2,
        standX: wx - 2.35,
        standZ: wz + lz,
        kind: 'couch',
        preferredHabit: si === 0 ? 'both' : 'smoke',
      });
    }
  };

  // =========================================================================
  // DISTRICT 1 (WEST OUTER RING): KIRKWOOD RESIDENTIAL CUL-DE-SAC & TRAP HOUSES
  // X = -286..-236, Z = -176..+176
  // =========================================================================
  {
    const culX = -261;
    const culZ = 0;
    const culY = getCityElevation(culX, culZ);

    // Feeder street from Outer West Blvd (X = -228) directly into the cul-de-sac circle
    const feeder = buildTerrainConformedPlane(26, 10.5, -242, 0, 0.048, intersectionAsphaltMat, 0, 3.0);
    scene.add(feeder);

    // Circular asphalt turnaround pad (radius 17.5m)
    const culDiskGeo = new THREE.CylinderGeometry(17.5, 17.8, 0.24, 32);
    const culDisk = new THREE.Mesh(culDiskGeo, intersectionAsphaltMat);
    culDisk.position.set(culX, culY - 0.07, culZ);
    culDisk.receiveShadow = true;
    root.add(culDisk);

    // Central raised granite-curbed grassy oak tree island (radius 6.2m)
    const islandCurb = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.5, 0.34, 24), curbStoneMat);
    islandCurb.position.set(culX, culY + 0.14, culZ);
    islandCurb.receiveShadow = true;
    root.add(islandCurb);

    const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 6.0, 0.38, 24), grassMat);
    islandGrass.position.set(culX, culY + 0.16, culZ);
    islandGrass.receiveShadow = true;
    root.add(islandGrass);
    addBoxCollider(culX, culZ, 6.4, 6.4, 0, 1.2, true);

    const islandOak = buildUrbanTree(611, textures.barkTex, textures.barkNormal);
    islandOak.position.set(culX, culY + 0.32, culZ);
    islandOak.scale.setScalar(1.22);
    root.add(islandOak);

    // Cul-de-sac island park bench (registered hangout seat!)
    const benchG = new THREE.Group();
    benchG.position.set(culX + 4.3, culY + 0.34, culZ);
    addSolidBox(benchG, 0.56, 0.1, 2.2, 0, 0.46, 0, woodPorchMat);
    addSolidBox(benchG, 0.1, 0.45, 2.2, -0.24, 0.72, 0, woodPorchMat);
    addSolidBox(benchG, 0.52, 0.46, 0.12, 0, 0.23, -0.85, darkMetalMat);
    addSolidBox(benchG, 0.52, 0.46, 0.12, 0, 0.23, 0.85, darkMetalMat);
    root.add(benchG);
    hangoutSeats.push({
      id: 'kirkwood_culdesac_bench',
      gang: 'eastside',
      x: culX + 4.35,
      z: culZ,
      baseY: culY + 0.34,
      seatY: 0.48,
      yaw: -Math.PI / 2,
      standX: culX + 5.2,
      standZ: culZ,
      kind: 'porch_bench',
      preferredHabit: 'smoke',
    });

    // Enterable Trap House #1 (North Kirkwood Row, X = -268, Z = -76, faces East +X)
    const trap1 = buildEnterableBuilding({
      x: -268,
      z: -76,
      w: 13.5,
      d: 11.5,
      h: 4.1,
      doorFace: 'E',
      doorW: 3.4,
      wallMat: sidingSageMat,
      roofMat: roofShingleMat,
      floorMat: woodPorchMat,
      pitchedRoof: true,
      gang: 'eastside',
    });
    furnishTrapInterior(trap1.group, -268, -76, trap1.baseY, 'kirkwood_trap1', 'eastside');
    // Front wooden porch & columns
    addSolidBox(trap1.group, 3.0, 0.26, 9.6, 8.2, 0.15, 0, woodPorchMat, true, true);
    addSolidBox(trap1.group, 3.1, 0.18, 9.8, 8.2, 3.65, 0, roofShingleMat);
    for (const pz of [-4.2, -1.9, 1.9, 4.2]) {
      addSolidBox(trap1.group, 0.2, 3.4, 0.2, 9.45, 1.9, pz, canopyWhiteMat);
    }

    // Enterable Trap House #2 (South Kirkwood Row, X = -268, Z = +72, faces East +X, has supply stash!)
    const trap2 = buildEnterableBuilding({
      x: -268,
      z: 72,
      w: 13.5,
      d: 11.5,
      h: 4.1,
      doorFace: 'E',
      doorW: 3.4,
      wallMat: sidingTanMat,
      roofMat: roofShingleMat,
      floorMat: woodPorchMat,
      pitchedRoof: true,
      gang: 'eastside',
      sign: { title: 'KIRKWOOD TRAP', subtitle: 'ZONE 6 4L STASH HOUSE', bg: '#221414', fg: '#f8fafc', accent: '#ef4444' },
    });
    furnishTrapInterior(trap2.group, -268, 72, trap2.baseY, 'kirkwood_trap2', 'eastside');
    addSolidBox(trap2.group, 3.0, 0.26, 9.6, 8.2, 0.15, 0, woodPorchMat, true, true);
    addSolidBox(trap2.group, 3.1, 0.18, 9.8, 8.2, 3.65, 0, roofShingleMat);
    stores.push({
      id: 'kirkwood_trap_stash',
      name: 'Kirkwood Trap Stash',
      subtitle: 'Neighborhood Supplies & Drinks',
      shopType: 'bodega',
      x: -265.2,
      z: 72,
      gang: 'eastside',
    });
    walkableInteriorStoreIds.add('kirkwood_trap_stash');

    // Enterable Open Backyard Garage (X = -266, Z = +28, faces East +X)
    const kGarage = buildEnterableBuilding({
      x: -266,
      z: 28,
      w: 10.0,
      d: 8.8,
      h: 3.9,
      doorFace: 'E',
      doorW: 5.2,
      wallMat: sidingSlateMat,
      roofMat: roofShingleMat,
      floorMat: concreteMat,
      pitchedRoof: false,
      gang: 'eastside',
    });
    // Rolled-up ribbed metal shutter at top of open bay + workbench + tire stack
    addSolidBox(kGarage.group, 0.24, 0.52, 5.1, 4.75, 3.35, 0, steelGalvMat);
    addSolidBox(kGarage.group, 1.1, 0.92, 4.2, -3.9, 0.72, -1.6, woodPorchMat);
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(tireGeo, darkMetalMat);
      tire.position.set(-3.6, 0.42 + t * 0.29, 2.8);
      kGarage.group.add(tire);
    }

    // 3 Residential Bungalows framing the outer West lots (with concrete driveways & wide alleys between them!)
    const bungalows: { x: number; z: number; mat: THREE.Material }[] = [
      { x: -268, z: -134, mat: brickWarmMat },
      { x: -272, z: -32, mat: sidingTanMat },
      { x: -268, z: 132, mat: sidingSlateMat },
    ];
    for (const bh of bungalows) {
      const by = getCityElevation(bh.x, bh.z);
      const bg = new THREE.Group();
      bg.position.set(bh.x, by, bh.z);
      root.add(bg);
      addSolidBox(bg, 12.8, 2.4, 10.6, 0, -1.0, 0, darkConcreteMat, false, true);
      const body = addSolidBox(bg, 12.4, 4.0, 10.2, 0, 2.2, 0, bh.mat);
      raycastMeshes.push(body);
      addBoxCollider(bh.x, bh.z, 12.6, 10.4, 0, 4.4);
      minimapBuildings.push({ x: bh.x, z: bh.z, w: 12.6, d: 10.4, gang: 'eastside' });

      // Pitched shingle roof + chimney + front porch + driveway + mailbox
      const rGeo = new THREE.CylinderGeometry(0.15, 8.8, 2.3, 4);
      rGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(rGeo, roofShingleMat);
      roof.scale.set(1.0, 1, 0.82);
      roof.position.set(0, 5.3, 0);
      bg.add(roof);
      addSolidBox(bg, 0.9, 2.4, 0.9, -2.8, 5.8, -2.2, brickWarmMat);
      addSolidBox(bg, 2.4, 0.25, 6.2, 7.2, 0.2, 0, woodPorchMat);
      // Warm front windows
      addSolidBox(bg, 0.12, 1.25, 1.6, 6.22, 2.2, -2.5, glassWindowMat, false, false);
      addSolidBox(bg, 0.12, 1.25, 1.6, 6.22, 2.2, 2.5, glassWindowMat, false, false);
      // Concrete driveway apron stretching toward Outer West Blvd
      addSolidBox(bg, 14.0, 0.12, 4.0, 13.8, 0.08, -2.6, concreteMat, false, true);
      // Wooden privacy fence sections framing backyard cut-through alleys
      addSolidBox(bg, 0.18, 2.0, 11.0, -7.2, 1.0, 0, woodFenceMat);
      addBoxCollider(bh.x - 7.2, bh.z, 0.4, 11.0, 0, 2.1);
    }

    // Backyard cut-through alley waypoints & Kirkwood gang hangouts
    cutWaypoints.push(
      { x: -248, z: -106 },
      { x: -248, z: -52 },
      { x: -248, z: 50 },
      { x: -248, z: 104 }
    );
    blockHangouts.eastside.push(
      { x: -254, z: -76 },
      { x: -254, z: 72 },
      { x: -246, z: 0 }
    );
    civilianWaypoints.push(
      { x: -240, z: -120 },
      { x: -240, z: 0 },
      { x: -240, z: 118 }
    );
  }

  // =========================================================================
  // DISTRICT 2 (EAST OUTER RING): BANKHEAD STRIP MALL, GAS STATION & CAR WASH
  // X = +236..+286, Z = -176..+176
  // =========================================================================
  {
    // 2A. ATL FUEL GAS STATION & WALK-IN QUICK-MART (X = 256..282, Z = -126..-84)
    const gsX = 256;
    const gsZ = -104;
    const gsY = getCityElevation(gsX, gsZ);
    const gsGroup = new THREE.Group();
    gsGroup.position.set(gsX, gsY, gsZ);
    root.add(gsGroup);

    // Concrete gas station forecourt pad
    const gsPad = buildTerrainConformedPlane(44, 38, 260, -104, 0.09, concreteMat, 0, 4.0);
    scene.add(gsPad);

    // Illuminated Overhead Fuel Canopy (15m x 22m, high 5.1m clearance so SUVs/trucks drive right under!)
    const canopyTex = createSignCanvasTexture('ATL FUEL 24/7', 'UNLEADED · DIESEL · QUICK MART', '#132842', '#ffffff', '#f59e0b');
    const canopySignMat = new THREE.MeshStandardMaterial({
      map: canopyTex,
      emissiveMap: canopyTex,
      emissive: new THREE.Color(0xfff3d6),
      emissiveIntensity: 0.42,
      roughness: 0.7,
    });
    canopySignMat.userData.emissiveScale = 0.85;
    emissiveMaterials.push(canopySignMat);

    addSolidBox(gsGroup, 14.5, 0.85, 22.0, -3.5, 5.45, 0, canopyWhiteMat);
    // Illuminated fascia strips on West & North/South edges of canopy
    addSolidBox(gsGroup, 0.14, 0.92, 22.1, -10.78, 5.45, 0, canopySignMat, false, false);
    addSolidBox(gsGroup, 14.6, 0.92, 0.14, -3.5, 5.45, -11.02, canopySignMat, false, false);
    addSolidBox(gsGroup, 14.6, 0.92, 0.14, -3.5, 5.45, 11.02, canopySignMat, false, false);
    // Warm under-canopy ceiling LED panels
    for (const lz of [-6.5, 0, 6.5]) {
      addSolidBox(gsGroup, 9.0, 0.08, 1.4, -3.5, 4.98, lz, warmGlowMat, false, false);
    }

    // 4 Canopy Steel Columns & 4 Fuel Pump Islands (generous 6m drive lanes between islands!)
    const islandCoords: [number, number][] = [
      [-6.8, -5.2],
      [-6.8, 5.2],
      [-0.2, -5.2],
      [-0.2, 5.2],
    ];
    for (const [ix, iz] of islandCoords) {
      // Concrete pump island curb
      addSolidBox(gsGroup, 1.35, 0.26, 4.2, ix, 0.18, iz, curbStoneMat);
      // Canopy pillar
      addSolidBox(gsGroup, 0.56, 5.0, 0.56, ix, 2.6, iz, canopyWhiteMat);
      // Dual gas dispenser boxes
      for (const pz of [-1.25, 1.25]) {
        addSolidBox(gsGroup, 0.72, 1.85, 0.88, ix, 1.15, iz + pz, carWashBlueMat);
        addSolidBox(gsGroup, 0.76, 0.46, 0.62, ix, 1.55, iz + pz, darkMetalMat, false, false);
      }
      // Yellow safety bollards protecting island ends
      addSolidBox(gsGroup, 0.22, 1.05, 0.22, ix, 0.58, iz - 2.25, yellowSafetyMat);
      addSolidBox(gsGroup, 0.22, 1.05, 0.22, ix, 0.58, iz + 2.25, yellowSafetyMat);
      addBoxCollider(gsX + ix, gsZ + iz, 1.45, 4.6, 0, 2.2);
      coverSpots.push({ x: gsX + ix - 1.4, z: gsZ + iz });
    }

    // Tall Roadside Gas Price Pylon Sign at corner (240, -124)
    const pylonY = getCityElevation(240, -124);
    const pylonG = new THREE.Group();
    pylonG.position.set(240, pylonY, -124);
    root.add(pylonG);
    addSolidBox(pylonG, 0.55, 8.8, 0.55, 0, 4.4, 0, darkMetalMat);
    const priceTex = createSignCanvasTexture('ATL FUEL', 'REG $2.89 · MID $3.19 · PREM $3.49', '#101826', '#facc15', '#38bdf8', 320, 320);
    const priceMat = new THREE.MeshStandardMaterial({
      map: priceTex,
      emissiveMap: priceTex,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.55,
      roughness: 0.65,
    });
    priceMat.userData.emissiveScale = 0.95;
    emissiveMaterials.push(priceMat);
    addSolidBox(pylonG, 3.0, 3.4, 0.45, 0, 7.6, 0, priceMat);
    addBoxCollider(240, -124, 0.9, 0.9, 0, 5.0);

    // Enterable Gas Station Quick-Mart behind canopy (X = 274, Z = -104, faces West -X)
    const gasMart = buildEnterableBuilding({
      x: 274,
      z: -104,
      w: 12.5,
      d: 16.0,
      h: 4.4,
      doorFace: 'W',
      doorW: 3.4,
      wallMat: stuccoCreamMat,
      roofMat: darkConcreteMat,
      floorMat: concreteMat,
      gang: 'westend',
      sign: { title: 'ATL QUICK-MART', subtitle: 'SNACKS · DRINKS · 24HR', bg: '#15233a', fg: '#ffffff', accent: '#f59e0b' },
      awningColor: 0x1d4ed8,
    });
    // Interior checkout counter & cooler wall
    addSolidBox(gasMart.group, 1.2, 1.05, 5.6, 3.6, 0.8, -3.5, darkMetalMat);
    addSolidBox(gasMart.group, 0.9, 2.4, 8.8, 5.2, 1.48, 2.2, glassWindowMat);
    addSolidBox(gasMart.group, 1.1, 1.6, 5.4, -0.4, 1.08, 3.2, stuccoCreamMat);
    stores.push({
      id: 'bankhead_gas_mart',
      name: 'ATL Fuel Quick-Mart',
      subtitle: '24/7 Gas Station Snacks & Drinks',
      shopType: 'bodega',
      x: 273.5,
      z: -104,
      gang: 'westend',
    });
    walkableInteriorStoreIds.add('bankhead_gas_mart');

    // 2B. ZONE 6 SUDS DRIVE-THROUGH CAR WASH (X = 262, Z = -34)
    // Open tunnel along X axis (cars drive straight through from X = 238 <-> 282!)
    const cwX = 262;
    const cwZ = -34;
    const cwY = getCityElevation(cwX, cwZ);
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cwX, cwY, cwZ);
    root.add(cwGroup);

    const cwPad = buildTerrainConformedPlane(44, 24, cwX, cwZ, 0.085, darkConcreteMat, 0, 4.0);
    scene.add(cwPad);

    // North & South tunnel walls ONLY (East & West ends 100% OPEN for driving straight through!)
    const cwLen = 19.0;
    const cwHalfSpan = 4.4;
    const cwH = 4.8;
    const cwNorthWall = addSolidBox(cwGroup, cwLen, cwH, 0.48, 0, cwH / 2, -cwHalfSpan, stuccoCreamMat);
    const cwSouthWall = addSolidBox(cwGroup, cwLen, cwH, 0.48, 0, cwH / 2, cwHalfSpan, stuccoCreamMat);
    raycastMeshes.push(cwNorthWall, cwSouthWall);
    addBoxCollider(cwX, cwZ - cwHalfSpan, cwLen, 0.56, 0, cwH);
    addBoxCollider(cwX, cwZ + cwHalfSpan, cwLen, 0.56, 0, cwH);
    // Roof deck & blue car-wash fascia band
    addSolidBox(cwGroup, cwLen + 0.6, 0.55, cwHalfSpan * 2 + 1.0, 0, cwH + 0.25, 0, carWashBlueMat);
    const cwTex = createSignCanvasTexture('ZONE 6 SUDS', 'DRIVE-THRU EXPRESS CAR WASH', '#0e3654', '#ffffff', '#38bdf8');
    const cwSignMat = new THREE.MeshStandardMaterial({
      map: cwTex,
      emissiveMap: cwTex,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.48,
      roughness: 0.68,
    });
    cwSignMat.userData.emissiveScale = 0.9;
    emissiveMaterials.push(cwSignMat);
    addSolidBox(cwGroup, 0.2, 1.25, 8.6, -cwLen / 2 - 0.14, cwH + 0.35, 0, cwSignMat, false, false);
    addSolidBox(cwGroup, 0.2, 1.25, 8.6, cwLen / 2 + 0.14, cwH + 0.35, 0, cwSignMat, false, false);

    // Interior foam brush cylinders tucked tightly along side walls (leaving wide 5.6m center drive clearance!)
    const brushMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.92, metalness: 0.0 });
    const brushGeo = new THREE.CylinderGeometry(0.62, 0.62, 3.2, 12);
    for (const bx of [-4.2, 3.6]) {
      for (const bz of [-3.35, 3.35]) {
        const br = new THREE.Mesh(brushGeo, brushMat);
        br.position.set(bx, 1.75, bz);
        cwGroup.add(br);
      }
      // Overhead rinse bar
      addSolidBox(cwGroup, 0.3, 0.24, 7.8, bx, 4.25, 0, steelGalvMat, false, false);
    }
    // 3 Self-Serve Vacuum Stalls on South apron
    for (let v = 0; v < 3; v++) {
      const vx = -5.5 + v * 5.5;
      addSolidBox(cwGroup, 0.75, 1.7, 0.65, vx, 0.85, 7.6, yellowSafetyMat);
      addBoxCollider(cwX + vx, cwZ + 7.6, 0.9, 0.8, 0, 1.8);
    }
    minimapBuildings.push({ x: cwX, z: cwZ, w: cwLen, d: cwHalfSpan * 2, gang: 'westend' });

    // 2C. BANKHEAD L-SHAPED STRIP MALL PLAZA (X = 264..284, Z = +28..+136)
    const smPad = buildTerrainConformedPlane(46, 114, 260, 82, 0.085, concreteMat, 0, 4.5);
    scene.add(smPad);

    // North Bay: Enterable Bankhead Pawn & Armory Annex (X = 272, Z = +50, faces West -X)
    const pawnShop = buildEnterableBuilding({
      x: 272,
      z: 50,
      w: 14.5,
      d: 18.0,
      h: 5.2,
      doorFace: 'W',
      doorW: 3.6,
      wallMat: brickWarmMat,
      roofMat: darkConcreteMat,
      floorMat: concreteMat,
      gang: 'westend',
      sign: { title: 'BANKHEAD PAWN & GEAR', subtitle: 'ARMOR · MAGS · MODS', bg: '#201315', fg: '#fde047', accent: '#ef4444' },
      awningColor: 0x991b1b,
    });
    addSolidBox(pawnShop.group, 1.3, 1.05, 8.2, 3.8, 0.78, 0, darkMetalMat);
    addSolidBox(pawnShop.group, 0.5, 2.4, 9.6, 6.2, 1.5, 0, woodPorchMat);
    stores.push({
      id: 'bankhead_strip_armory',
      name: 'Bankhead Pawn & Gear',
      subtitle: 'Strip Mall Armory & Tactical Mods',
      shopType: 'armory',
      x: 271.5,
      z: 50,
      gang: 'westend',
    });
    walkableInteriorStoreIds.add('bankhead_strip_armory');

    // Center & South Retail Bays (Barber, Wings, Liquor — with striped awnings & rooftop HVAC)
    const stripBays: { z: number; d: number; wall: THREE.Material; awn: number; title: string; sub: string; bg: string; acc: string }[] = [
      { z: 78, d: 24, wall: stuccoCreamMat, awn: 0x0f766e, title: 'ZONE 6 CUTS & WINGS', sub: 'BARBERSHOP · HOT LEMON PEPPER', bg: '#102626', acc: '#2dd4bf' },
      { z: 108, d: 24, wall: brickWarmMat, awn: 0xb45309, title: 'BANKHEAD LIQUOR & LOTTO', sub: 'COLD DRINKS · CHECK CASHING', bg: '#26180d', acc: '#f59e0b' },
    ];
    for (const bay of stripBays) {
      const by = getCityElevation(272, bay.z);
      const bg = new THREE.Group();
      bg.position.set(272, by, bay.z);
      root.add(bg);
      addSolidBox(bg, 14.8, 2.6, bay.d + 0.3, 0, -1.1, 0, darkConcreteMat, false, true);
      const body = addSolidBox(bg, 14.5, 5.2, bay.d, 0, 2.6, 0, bay.wall);
      raycastMeshes.push(body);
      addBoxCollider(272, bay.z, 14.6, bay.d, 0, 5.4);
      minimapBuildings.push({ x: 272, z: bay.z, w: 14.6, d: bay.d, gang: 'westend' });
      // Storefront display glass & striped awning
      addSolidBox(bg, 0.16, 2.6, bay.d - 3.6, -7.3, 1.75, 0, glassWindowMat, false, false);
      const awnMat = new THREE.MeshStandardMaterial({ color: bay.awn, roughness: 0.9, metalness: 0.02 });
      const awn = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, bay.d - 1.4), awnMat);
      awn.position.set(-8.0, 3.45, 0);
      awn.rotation.z = 0.25;
      bg.add(awn);
      // Storefront fascia sign
      const bTex = createSignCanvasTexture(bay.title, bay.sub, bay.bg, '#ffffff', bay.acc);
      const bMat = new THREE.MeshStandardMaterial({
        map: bTex,
        emissiveMap: bTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.35,
        roughness: 0.72,
      });
      bMat.userData.emissiveScale = 0.75;
      emissiveMaterials.push(bMat);
      addSolidBox(bg, 0.22, 1.35, bay.d - 3.0, -7.38, 4.75, 0, bMat, false, false);
      // Rooftop HVAC condensers
      addSolidBox(bg, 2.4, 1.15, 2.6, 1.5, 5.75, -3.5, steelGalvMat);
      addSolidBox(bg, 2.1, 1.0, 2.2, -1.2, 5.68, 4.0, steelGalvMat);
    }

    // Parking lot wheel stops & alley cover spots
    for (let pz = 38; pz <= 116; pz += 10) {
      const py = getCityElevation(252, pz);
      addSolidBox(root, 0.28, 0.16, 2.2, 252, py + 0.16, pz, curbStoneMat, false, true);
    }
    cutWaypoints.push(
      { x: 284, z: 50 },
      { x: 284, z: 92 },
      { x: 262, z: -34 }
    );
    blockHangouts.westend.push(
      { x: 256, z: 50 },
      { x: 254, z: -84 },
      { x: 256, z: 96 }
    );
    civilianWaypoints.push(
      { x: 246, z: -104 },
      { x: 246, z: -34 },
      { x: 246, z: 76 }
    );
  }

  // =========================================================================
  // DISTRICT 3 (NORTH OUTER RING): GRANT PARK, SKATE PLAZA, COURTS & FOOD TRUCKS
  // X = -210..+210, Z = -232..-195
  // =========================================================================
  {
    // Lush continuous Grant Park lawn carpet framing the entire North outer ring
    const parkLawn = buildTerrainConformedPlane(410, 38, 0, -214, 0.06, grassMat, 0, 5.0);
    scene.add(parkLawn);

    // Pedestrian paved park promenade running East-West along Z = -199
    const promenade = buildTerrainConformedPlane(390, 4.4, 0, -198.5, 0.09, concreteMat, 0, 5.0);
    scene.add(promenade);

    // 3A. GRANT SKATE PLAZA (X = -104, Z = -214, 44m x 24m sun-bleached concrete!)
    const skX = -104;
    const skZ = -214;
    const skY = getCityElevation(skX, skZ);
    const skGroup = new THREE.Group();
    skGroup.position.set(skX, skY, skZ);
    root.add(skGroup);

    const skSlab = buildTerrainConformedPlane(44, 24, skX, skZ, 0.11, skateConcreteMat, 0, 4.0);
    scene.add(skSlab);

    // Sculpted Quarter Pipes at West & East ends (clean wedge extrusions!)
    const buildQuarterPipe = (lx: number, lz: number, widthZ: number, facingDir: 1 | -1) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(3.6, 0);
      shape.lineTo(3.6, 2.2);
      shape.lineTo(2.4, 2.2);
      shape.quadraticCurveTo(2.0, 0.45, 0, 0.06);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: widthZ, bevelEnabled: false });
      geo.translate(-1.8, 0, -widthZ / 2);
      const mesh = new THREE.Mesh(geo, skateConcreteMat);
      mesh.position.set(lx, 0.12, lz);
      if (facingDir === -1) mesh.rotation.y = Math.PI;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      skGroup.add(mesh);
      // Coping steel rail along lip
      const coping = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, widthZ, 8), steelGalvMat);
      coping.rotation.x = Math.PI / 2;
      coping.position.set(lx + (facingDir === 1 ? 0.6 : -0.6), 2.34, lz);
      skGroup.add(coping);
      // Back platform collider (keeps ramp climbable while preventing clipping through rear deck)
      addBoxCollider(skX + lx + (facingDir === 1 ? 1.15 : -1.15), skZ + lz, 1.35, widthZ, 0, 2.25);
    };
    buildQuarterPipe(-17.5, 0, 14.0, -1);
    buildQuarterPipe(17.5, 0, 14.0, 1);

    // Central Pyramid Funbox + Steel Grind Ledge & Rails
    addSolidBox(skGroup, 7.6, 0.95, 5.8, 0, 0.58, 0, skateConcreteMat);
    addBoxCollider(skX, skZ, 7.6, 5.8, 0, 0.98, true);
    // Angled bank aprons on 4 sides of funbox
    const bankGeoX = new THREE.BoxGeometry(2.6, 0.24, 5.6);
    const bankL = new THREE.Mesh(bankGeoX, skateConcreteMat);
    bankL.position.set(-4.85, 0.52, 0);
    bankL.rotation.z = 0.34;
    const bankR = new THREE.Mesh(bankGeoX, skateConcreteMat);
    bankR.position.set(4.85, 0.52, 0);
    bankR.rotation.z = -0.34;
    skGroup.add(bankL, bankR);

    // 3 Galvanized Flat Grind Rails
    for (const [rx, rz, len] of [[-7.5, -7.2, 6.2], [7.5, -7.2, 6.2], [0, 7.6, 8.4]] as [number, number, number][]) {
      addSolidBox(skGroup, len, 0.08, 0.08, rx, 0.54, rz, steelGalvMat);
      addSolidBox(skGroup, 0.08, 0.52, 0.08, rx - len * 0.42, 0.26, rz, darkMetalMat);
      addSolidBox(skGroup, 0.08, 0.52, 0.08, rx + len * 0.42, 0.26, rz, darkMetalMat);
      addBoxCollider(skX + rx, skZ + rz, len, 0.35, 0, 0.6, true);
    }

    // Graffiti Mural Feature Wall along North edge of Skate Plaza
    const muralTex1 = createMuralCanvasTexture('ZONE 6 ATL', 'GRANT PARK SKATE PLAZA', ['#3b363a', '#c2410c', '#eab308', '#f8fafc']);
    const muralMat1 = new THREE.MeshStandardMaterial({ map: muralTex1, roughness: 0.92, metalness: 0.0 });
    const muralWall = addSolidBox(skGroup, 16.0, 3.2, 0.45, 0, 1.7, -11.4, muralMat1);
    raycastMeshes.push(muralWall);
    addBoxCollider(skX, skZ - 11.4, 16.0, 0.6, 0, 3.3);
    coverSpots.push({ x: skX - 6, z: skZ - 10.2 }, { x: skX + 6, z: skZ - 10.2 });

    // 3B. PARKED ATL FOOD-TRUCK COURTYARD (X = -22, Z = -214)
    const buildFoodTruck = (
      tx: number,
      tz: number,
      rotY: number,
      bodyHex: number,
      title: string,
      sub: string,
      accentHex: string
    ) => {
      const ty = getCityElevation(tx, tz);
      const fg = new THREE.Group();
      fg.position.set(tx, ty, tz);
      fg.rotation.y = rotY;
      root.add(fg);

      const paintMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.86, metalness: 0.08, envMapIntensity: 0.08 });
      // Main serving box + cab nose
      const box = addSolidBox(fg, 6.4, 2.55, 2.45, -0.4, 1.75, 0, paintMat);
      addSolidBox(fg, 1.65, 1.65, 2.35, 3.55, 1.32, 0, paintMat);
      addSolidBox(fg, 0.14, 0.88, 2.05, 4.38, 1.62, 0, glassWindowMat, false, false);
      raycastMeshes.push(box);
      // Raised serving awning + illuminated menu board on +Z side
      const awn = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.45), yellowSafetyMat);
      awn.position.set(-0.6, 2.55, 1.85);
      awn.rotation.x = 0.28;
      fg.add(awn);
      // Counter ledge
      addSolidBox(fg, 3.6, 0.12, 0.48, -0.6, 1.25, 1.42, steelGalvMat);
      const menuTex = createSignCanvasTexture(title, sub, '#12151e', '#ffffff', accentHex);
      const menuMat = new THREE.MeshStandardMaterial({
        map: menuTex,
        emissiveMap: menuTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.42,
        roughness: 0.7,
      });
      menuMat.userData.emissiveScale = 0.85;
      emissiveMaterials.push(menuMat);
      addSolidBox(fg, 4.4, 0.95, 0.12, -0.5, 2.75, 1.26, menuMat, false, false);
      // Rooftop exhaust vent & 4 rubber wheels
      addSolidBox(fg, 1.4, 0.42, 1.1, -1.2, 3.22, 0, steelGalvMat);
      const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 12);
      wGeo.rotateX(Math.PI / 2);
      for (const [wx, wz] of [[-2.2, -1.18], [-2.2, 1.18], [2.8, -1.18], [2.8, 1.18]] as [number, number][]) {
        const w = new THREE.Mesh(wGeo, darkMetalMat);
        w.position.set(wx, 0.46, wz);
        fg.add(w);
      }
      addBoxCollider(tx, tz, 8.2, 2.9, 0, 3.3);
      minimapBuildings.push({ x: tx, z: tz, w: 8.0, d: 2.8, gang: 'edgewood' });
    };

    const truckPad = buildTerrainConformedPlane(34, 20, -24, -214, 0.1, concreteMat, 0, 3.5);
    scene.add(truckPad);
    buildFoodTruck(-32, -218, 0.1, 0x9b1c1c, 'ZONE 6 WINGS', 'LEMON PEPPER · SWEET TEA · $8', '#f59e0b');
    buildFoodTruck(-14, -218, -0.08, 0x0f766e, 'PEACHTREE TACOS', 'BIRRIA · STREET CORN · AGUAS', '#fde047');

    // Register Grant Park Wing Truck as a walk-up food bodega!
    stores.push({
      id: 'grant_park_wing_truck',
      name: 'Zone 6 Wing Truck',
      subtitle: 'Grant Park Hot Wings & Drinks',
      shopType: 'bodega',
      x: -32,
      z: -214.2,
      gang: 'edgewood',
    });

    // Picnic tables & benches in Food-Truck Courtyard (with HangoutSeats!)
    for (let pt = 0; pt < 3; pt++) {
      const ptx = -34 + pt * 10;
      const ptz = -208;
      const pty = getCityElevation(ptx, ptz);
      const tg = new THREE.Group();
      tg.position.set(ptx, pty, ptz);
      addSolidBox(tg, 2.4, 0.12, 1.1, 0, 0.82, 0, woodPorchMat);
      addSolidBox(tg, 2.4, 0.1, 0.42, 0, 0.46, -0.82, woodPorchMat);
      addSolidBox(tg, 2.4, 0.1, 0.42, 0, 0.46, 0.82, woodPorchMat);
      addSolidBox(tg, 0.14, 0.8, 1.8, -0.85, 0.4, 0, darkMetalMat);
      addSolidBox(tg, 0.14, 0.8, 1.8, 0.85, 0.4, 0, darkMetalMat);
      root.add(tg);
      addBoxCollider(ptx, ptz, 2.5, 2.0, 0, 0.88, true);
      hangoutSeats.push({
        id: `grant_picnic_${pt}`,
        gang: 'edgewood',
        x: ptx,
        z: ptz + 0.84,
        baseY: pty,
        seatY: 0.48,
        yaw: 0,
        standX: ptx,
        standZ: ptz + 1.75,
        kind: 'porch_bench',
        preferredHabit: pt % 2 === 0 ? 'both' : 'lean',
      });
    }

    // 3C. TWIN LIT FULL-COURT BASKETBALL COURTS (X = +36 & +78, Z = -214)
    const hoopRimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72, metalness: 0.2 });
    const buildHoopsCourt = (cx: number, cz: number, idx: number) => {
      const cy = getCityElevation(cx, cz);
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      root.add(cg);

      // Oxidized forest-green asphalt court surface + red painted keys + crisp white lines
      const surf = buildTerrainConformedPlane(32, 20, cx, cz, 0.11, courtGreenMat, 0, 4.0);
      scene.add(surf);
      addSolidBox(cg, 5.2, 0.04, 5.4, -12.6, 0.13, 0, courtKeyMat, false, true);
      addSolidBox(cg, 5.2, 0.04, 5.4, 12.6, 0.13, 0, courtKeyMat, false, true);
      // White perimeter & half-court lines
      addSolidBox(cg, 30.8, 0.045, 0.18, 0, 0.14, -9.4, stripeMat, false, false);
      addSolidBox(cg, 30.8, 0.045, 0.18, 0, 0.14, 9.4, stripeMat, false, false);
      addSolidBox(cg, 0.18, 0.045, 19.0, -15.4, 0.14, 0, stripeMat, false, false);
      addSolidBox(cg, 0.18, 0.045, 19.0, 15.4, 0.14, 0, stripeMat, false, false);
      addSolidBox(cg, 0.18, 0.045, 19.0, 0, 0.14, 0, stripeMat, false, false);
      const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.28, 24), stripeMat);
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.set(0, 0.145, 0);
      cg.add(centerRing);

      // West & East Steel Gooseneck Hoops + Glass Backboards + Orange Rims
      for (const dir of [-1, 1] as const) {
        const hx = dir * 14.8;
        addSolidBox(cg, 0.24, 3.65, 0.24, hx, 1.85, 0, darkMetalMat);
        addSolidBox(cg, 1.2, 0.18, 0.18, hx - dir * 0.55, 3.55, 0, darkMetalMat);
        addSolidBox(cg, 0.1, 1.15, 1.85, hx - dir * 1.1, 3.55, 0, glassWindowMat, false, false);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 16), hoopRimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(hx - dir * 1.42, 3.12, 0);
        cg.add(rim);
        addBoxCollider(cx + hx, cz, 0.5, 0.5, 0, 3.6);
      }

      // Court Stadium Floodlight Poles at North corners
      for (const lx of [-15.2, 15.2]) {
        addSolidBox(cg, 0.26, 9.2, 0.26, lx, 4.6, -10.5, darkMetalMat);
        addSolidBox(cg, 1.5, 0.45, 0.45, lx, 9.1, -10.1, warmGlowMat, false, false);
        addBoxCollider(cx + lx, cz - 10.5, 0.5, 0.5, 0, 6.0);
      }

      // Courtside Wooden Bleacher Bench (with HangoutSeat!)
      addSolidBox(cg, 6.4, 0.44, 0.58, 0, 0.24, 11.1, woodPorchMat);
      addSolidBox(cg, 6.4, 0.84, 0.58, 0, 0.44, 11.75, woodPorchMat);
      addBoxCollider(cx, cz + 11.4, 6.5, 1.35, 0, 0.9, true);
      hangoutSeats.push({
        id: `grant_court_bleacher_${idx}`,
        gang: 'edgewood',
        x: cx,
        z: cz + 11.1,
        baseY: cy,
        seatY: 0.48,
        yaw: 0,
        standX: cx,
        standZ: cz + 9.9,
        kind: 'porch_bench',
        preferredHabit: 'smoke',
      });
    };

    buildHoopsCourt(36, -214, 0);
    buildHoopsCourt(76, -214, 1);

    // 3D. GRANT PARK AMPHITHEATER LAWN & ACOUSTIC STAGE (X = +148, Z = -214)
    const amX = 148;
    const amZ = -214;
    const amY = getCityElevation(amX, amZ);
    const amGroup = new THREE.Group();
    amGroup.position.set(amX, amY, amZ);
    root.add(amGroup);
    // Raised concrete stage deck + timber acoustic backdrop
    addSolidBox(amGroup, 14.0, 0.95, 7.2, 0, 0.48, -6.5, concreteMat);
    addSolidBox(amGroup, 13.6, 4.4, 0.45, 0, 3.1, -9.8, woodPorchMat);
    addSolidBox(amGroup, 14.4, 0.32, 6.2, 0, 5.25, -7.2, darkMetalMat);
    addBoxCollider(amX, amZ - 9.8, 14.0, 0.8, 0, 5.4);
    // 4 Stepped Concrete Lawn Seating Tiers
    for (let t = 0; t < 4; t++) {
      const tz = 1.4 + t * 2.45;
      const th = 0.42 + t * 0.36;
      addSolidBox(amGroup, 18.0 + t * 3.4, th, 1.35, 0, th / 2, tz, curbStoneMat);
    }

    // Lush Grant Park Oak & Shade Tree Groves (strictly outside skate/court/truck footprints!)
    const grantTreeSpots: [number, number][] = [
      [-188, -216], [-172, -206], [-152, -220], [-138, -208],
      [-58, -222], [6, -222], [112, -220], [116, -205],
      [178, -218], [194, -206], [202, -222],
    ];
    grantTreeSpots.forEach(([tx, tz], i) => {
      const tr = buildUrbanTree(720 + i, textures.barkTex, textures.barkNormal);
      tr.position.set(tx, getCityElevation(tx, tz) - 0.1, tz);
      const s = 0.95 + (i % 3) * 0.14;
      tr.scale.setScalar(s);
      root.add(tr);
    });

    blockHangouts.edgewood.push(
      { x: -104, z: -206 },
      { x: -24, z: -204 },
      { x: 56, z: -204 },
      { x: 148, z: -208 }
    );
    civilianWaypoints.push(
      { x: -104, z: -199 },
      { x: -24, z: -199 },
      { x: 56, z: -199 },
      { x: 148, z: -199 }
    );
  }

  // =========================================================================
  // DISTRICT 4 (SOUTH OUTER RING): MECHANICSVILLE AUTO YARD & CONTAINER ALLEYS
  // X = -210..+210, Z = +195..+232
  // =========================================================================
  {
    const yardApron = buildTerrainConformedPlane(404, 38, 0, 214, 0.065, darkConcreteMat, 0, 5.0);
    scene.add(yardApron);

    // 4A. ENTERABLE MECHANICSVILLE AUTO REPAIR GARAGE (X = -72, Z = +215, faces North -Z)
    // Wide 9.2m open service bay so player can walk or pull right inside!
    const mech = buildEnterableBuilding({
      x: -72,
      z: 215,
      w: 22.0,
      d: 16.0,
      h: 5.4,
      doorFace: 'N',
      doorW: 9.2,
      wallMat: concreteMat,
      roofMat: darkConcreteMat,
      floorMat: darkConcreteMat,
      gang: 'oldnatl',
      sign: { title: 'MECHANICSVILLE AUTO', subtitle: 'CUSTOM MODS · LIFT BAYS · TIRES', bg: '#1e1912', fg: '#facc15', accent: '#f97316' },
      awningColor: 0xb45309,
    });
    // Interior twin-post hydraulic lift, red tool chest, tire stacks & work bench
    addSolidBox(mech.group, 0.35, 3.6, 0.35, -3.2, 2.05, 1.5, yellowSafetyMat);
    addSolidBox(mech.group, 0.35, 3.6, 0.35, 0.2, 2.05, 1.5, yellowSafetyMat);
    addSolidBox(mech.group, 3.6, 0.24, 0.35, -1.5, 3.85, 1.5, yellowSafetyMat);
    const toolRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.82, metalness: 0.16 });
    addSolidBox(mech.group, 2.2, 1.35, 0.95, 7.8, 0.92, 4.2, toolRedMat);
    addSolidBox(mech.group, 1.4, 0.95, 4.6, 8.8, 0.72, -1.2, woodPorchMat);
    addSolidBox(mech.group, 9.0, 0.55, 0.28, 0, 4.35, -7.7, steelGalvMat);
    stores.push({
      id: 'mechanicsville_garage',
      name: 'Mechanicsville Auto & Gear',
      subtitle: 'Armor Plates, Ammo & Tactical Mods',
      shopType: 'armory',
      x: -72,
      z: 214,
      gang: 'oldnatl',
    });
    walkableInteriorStoreIds.add('mechanicsville_garage');

    // 4B. SHIPPING-CONTAINER COMBAT CUT-THROUGH ALLEYS (X = +14..+106, Z = +200..+228)
    const containerPalette = [0x8b2626, 0x1e3a5f, 0xb4631e, 0x28544b, 0x475569, 0x7c2d12];
    const containerSpecs: { x: number; z: number; w: number; d: number; yOff: number; colIdx: number }[] = [
      { x: 24, z: 206, w: 12.2, d: 2.6, yOff: 0, colIdx: 0 },
      { x: 24, z: 220, w: 12.2, d: 2.6, yOff: 0, colIdx: 1 },
      { x: 46, z: 213, w: 2.6, d: 12.2, yOff: 0, colIdx: 2 },
      { x: 64, z: 205, w: 12.2, d: 2.6, yOff: 0, colIdx: 3 },
      { x: 64, z: 205, w: 12.2, d: 2.6, yOff: 2.85, colIdx: 4 }, // Double-stacked container tower!
      { x: 68, z: 222, w: 12.2, d: 2.6, yOff: 0, colIdx: 5 },
      { x: 92, z: 212, w: 2.6, d: 12.2, yOff: 0, colIdx: 0 },
      { x: 108, z: 220, w: 10.0, d: 2.6, yOff: 0, colIdx: 1 },
    ];
    for (const cs of containerSpecs) {
      const cy = getCityElevation(cs.x, cs.z);
      const cMat = new THREE.MeshStandardMaterial({
        color: containerPalette[cs.colIdx % containerPalette.length],
        roughness: 0.9,
        metalness: 0.14,
        envMapIntensity: 0.08,
      });
      const m = addSolidBox(root, cs.w, 2.8, cs.d, cs.x, cy + cs.yOff + 1.4, cs.z, cMat);
      raycastMeshes.push(m);
      if (cs.yOff === 0) {
        addBoxCollider(cs.x, cs.z, cs.w, cs.d, 0, 2.95);
        minimapBuildings.push({ x: cs.x, z: cs.z, w: cs.w, d: cs.d, gang: 'oldnatl' });
        coverSpots.push({ x: cs.x, z: cs.z - cs.d / 2 - 1.3 });
      }
    }

    // Alley Street Mural on Mechanicsville Garage East Wall
    const muralTex2 = createMuralCanvasTexture('SOUTHSIDE 30s', 'MECHANICSVILLE · ATLANTA GA', ['#242730', '#b45309', '#f59e0b', '#ffffff']);
    const muralMat2 = new THREE.MeshStandardMaterial({ map: muralTex2, roughness: 0.92, metalness: 0.0 });
    addSolidBox(mech.group, 0.14, 3.4, 9.6, 11.08, 2.4, 0, muralMat2, false, false);

    // 4C. SOUTHSIDE QUICK-STOP CORNER BODEGA (X = +154, Z = +215, faces North -Z)
    const southStop = buildEnterableBuilding({
      x: 154,
      z: 215,
      w: 15.0,
      d: 13.0,
      h: 4.5,
      doorFace: 'N',
      doorW: 3.4,
      wallMat: brickWarmMat,
      roofMat: darkConcreteMat,
      floorMat: concreteMat,
      gang: 'oldnatl',
      sign: { title: 'SOUTHSIDE QUICK STOP', subtitle: 'COLD DRINKS · HOT GRILL · ATM', bg: '#26140c', fg: '#ffffff', accent: '#f97316' },
      awningColor: 0xc2410c,
    });
    addSolidBox(southStop.group, 5.2, 1.05, 1.1, 0, 0.78, 3.4, darkMetalMat);
    addSolidBox(southStop.group, 2.2, 1.15, 0.9, -4.8, 0.82, -7.2, canopyWhiteMat); // Outdoor ice chest!
    stores.push({
      id: 'mechanicsville_quickstop',
      name: 'Southside Quick Stop',
      subtitle: 'Mechanicsville Corner Bodega',
      shopType: 'bodega',
      x: 154,
      z: 214,
      gang: 'oldnatl',
    });
    walkableInteriorStoreIds.add('mechanicsville_quickstop');

    // West South Yard Warehouse Block (X = -158, Z = +215)
    const wy = getCityElevation(-158, 215);
    const wWare = addSolidBox(root, 34, 6.8, 16, -158, wy + 3.4, 215, sidingSlateMat);
    raycastMeshes.push(wWare);
    addBoxCollider(-158, 215, 34, 16, 0, 7.0);
    minimapBuildings.push({ x: -158, z: 215, w: 34, d: 16, gang: 'oldnatl' });
    // Industrial loading dock shutters along North facade
    for (const dx of [-10, 0, 10]) {
      addSolidBox(root, 4.2, 3.4, 0.18, -158 + dx, wy + 2.1, 206.9, steelGalvMat, false, false);
    }

    cutWaypoints.push(
      { x: 36, z: 213 },
      { x: 56, z: 213 },
      { x: 80, z: 213 },
      { x: -72, z: 204 }
    );
    blockHangouts.oldnatl.push(
      { x: -72, z: 202 },
      { x: 56, z: 213 },
      { x: 154, z: 204 }
    );
    civilianWaypoints.push(
      { x: -72, z: 199 },
      { x: 56, z: 199 },
      { x: 154, z: 199 }
    );
  }

  // =========================================================================
  // CITY-WIDE ENVIRONMENTAL DETAIL PASS (INSTANCED FOR MAX FPS & ZERO OVERLAP!)
  // Covers BOTH existing inner Atlanta core AND the new 1.6x outer districts!
  // =========================================================================
  const dummy = new THREE.Object3D();
  const commitInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    castShadow = false,
    receiveShadow = true
  ) => {
    if (matrices.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    root.add(im);
  };

  // 1. RAISED CONCRETE ROAD MEDIANS + LOW SHRUBS + REFLECTORS (Segmented cleanly between intersections!)
  const medianCurbMats: THREE.Matrix4[] = [];
  const medianShrubMats: THREE.Matrix4[] = [];
  const medianReflectorMats: THREE.Matrix4[] = [];
  const addMedianSegment = (x: number, z: number, len: number, alongZ: boolean) => {
    const gy = getCityElevation(x, z);
    dummy.position.set(x, gy + 0.14, z);
    dummy.rotation.set(0, alongZ ? 0 : Math.PI / 2, 0);
    dummy.scale.set(1.15, 0.24, len);
    dummy.updateMatrix();
    medianCurbMats.push(dummy.matrix.clone());

    // Low planted shrubs spaced neatly inside median
    const shrubCount = Math.max(2, Math.floor(len / 9.5));
    for (let s = 0; s < shrubCount; s++) {
      const offset = -len * 0.42 + (shrubCount > 1 ? (s / (shrubCount - 1)) * len * 0.84 : 0);
      const sx = alongZ ? x : x + offset;
      const sz = alongZ ? z + offset : z;
      const sgy = getCityElevation(sx, sz);
      dummy.position.set(sx, sgy + 0.42, sz);
      dummy.rotation.set(0, s * 1.1, 0);
      dummy.scale.set(0.68, 0.46, 0.68);
      dummy.updateMatrix();
      medianShrubMats.push(dummy.matrix.clone());
    }

    // Yellow reflectors at both median ends
    for (const endSign of [-1, 1]) {
      const rx = alongZ ? x : x + endSign * (len * 0.5 - 0.35);
      const rz = alongZ ? z + endSign * (len * 0.5 - 0.35) : z;
      dummy.position.set(rx, getCityElevation(rx, rz) + 0.36, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.22, 0.34, 0.22);
      dummy.updateMatrix();
      medianReflectorMats.push(dummy.matrix.clone());
    }
  };

  // Outer North & South Parkway Medians (Z = ±188, cleanly between N-S intersections!)
  for (const mz of [-188, 188]) {
    for (const [x0, x1] of [[-212, -162], [-134, -86], [-58, -16], [16, 58], [86, 134], [162, 212]] as [number, number][]) {
      addMedianSegment((x0 + x1) / 2, mz, x1 - x0, false);
    }
  }
  // Outer West & East Parkway Medians (X = ±228, cleanly between E-W intersections!)
  for (const mx of [-228, 228]) {
    for (const [z0, z1] of [[-172, -126], [-98, -76], [-48, -16], [16, 48], [76, 98], [126, 172]] as [number, number][]) {
      addMedianSegment(mx, (z0 + z1) / 2, z1 - z0, true);
    }
  }
  // Inner Peachtree Ave Medians north & south of central roundabout (X = 0)
  addMedianSegment(0, -148, 42, true);
  addMedianSegment(0, 148, 42, true);

  commitInst(new THREE.BoxGeometry(1, 1, 1), curbStoneMat, medianCurbMats, false, true);
  commitInst(new THREE.DodecahedronGeometry(1, 0), shrubMat, medianShrubMats, true, true);
  commitInst(new THREE.BoxGeometry(1, 1, 1), yellowSafetyMat, medianReflectorMats, false, false);

  // 2. CRISP ZEBRA CROSSWALKS & STOP BARS AT EVERY NEW OUTER INTERSECTION
  const crosswalkMats: THREE.Matrix4[] = [];
  const addOuterCrosswalk = (cx: number, cz: number, roadW: number, alongX: boolean) => {
    const gy = getCityElevation(cx, cz) + 0.055;
    const stripeCount = Math.max(4, Math.floor(roadW / 1.9));
    for (let i = 0; i < stripeCount; i++) {
      const off = -roadW * 0.42 + (i / (stripeCount - 1)) * roadW * 0.84;
      const sx = alongX ? cx : cx + off;
      const sz = alongX ? cz + off : cz;
      dummy.position.set(sx, gy, sz);
      dummy.rotation.set(0, alongX ? 0 : Math.PI / 2, 0);
      dummy.scale.set(2.3, 0.02, 0.65);
      dummy.updateMatrix();
      crosswalkMats.push(dummy.matrix.clone());
    }
  };
  for (const rx of [-228, -148, -72, 0, 72, 148, 228]) {
    for (const rz of [-188, 188]) {
      addOuterCrosswalk(rx, rz - 9.5, 11.5, false);
      addOuterCrosswalk(rx, rz + 9.5, 11.5, false);
      addOuterCrosswalk(rx - 9.5, rz, 12.0, true);
      addOuterCrosswalk(rx + 9.5, rz, 12.0, true);
    }
  }
  for (const rx of [-228, 228]) {
    for (const rz of [-112, 0, 112]) {
      addOuterCrosswalk(rx, rz - 9.5, 12.0, false);
      addOuterCrosswalk(rx, rz + 9.5, 12.0, false);
      addOuterCrosswalk(rx - 9.5, rz, 12.0, true);
      addOuterCrosswalk(rx + 9.5, rz, 12.0, true);
    }
  }
  commitInst(new THREE.BoxGeometry(1, 1, 1), stripeMat, crosswalkMats, false, true);

  // 3. GALVANIZED W-BEAM STEEL GUARDRAILS ALONG OUTER BOULEVARD SHOULDERS & CORNERS
  const railBeamMats: THREE.Matrix4[] = [];
  const railPostMats: THREE.Matrix4[] = [];
  const addGuardrailRun = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const gy = getCityElevation(mx, mz);
    dummy.position.set(mx, gy + 0.66, mz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(0.14, 0.34, len);
    dummy.updateMatrix();
    railBeamMats.push(dummy.matrix.clone());

    const posts = Math.max(2, Math.floor(len / 3.8));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = THREE.MathUtils.lerp(x0, x1, t);
      const pz = THREE.MathUtils.lerp(z0, z1, t);
      dummy.position.set(px, getCityElevation(px, pz) + 0.42, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(0.12, 0.84, 0.12);
      dummy.updateMatrix();
      railPostMats.push(dummy.matrix.clone());
    }
  };
  // Outer North Grant Park roadside curb guardrails (with wide park walk-in openings!)
  addGuardrailRun(-212, -196.2, -162, -196.2);
  addGuardrailRun(164, -196.2, 212, -196.2);
  // Outer South roadside guardrails
  addGuardrailRun(-212, 196.2, -168, 196.2);
  addGuardrailRun(176, 196.2, 212, 196.2);
  // Outer East & West parkway corner guardrails
  addGuardrailRun(-236.2, -172, -236.2, -148);
  addGuardrailRun(-236.2, 148, -236.2, 172);
  addGuardrailRun(236.2, -172, 236.2, -146);
  addGuardrailRun(236.2, 146, 236.2, 172);

  commitInst(new THREE.BoxGeometry(1, 1, 1), steelGalvMat, railBeamMats, true, true);
  commitInst(new THREE.BoxGeometry(1, 1, 1), darkMetalMat, railPostMats, true, true);

  // 4. INSTANCED WROUGHT-IRON ZIG-ZAG FIRE ESCAPES & EXTERIOR AC CONDENSER UNITS
  // Placed cleanly on multi-story inner & outer buildings (strictly flush to walls, zero road intrusion!)
  const feLandingMats: THREE.Matrix4[] = [];
  const feRailMats: THREE.Matrix4[] = [];
  const feStairMats: THREE.Matrix4[] = [];
  const acBoxMats: THREE.Matrix4[] = [];
  const acFanMats: THREE.Matrix4[] = [];

  const addFireEscapeStack = (wx: number, wz: number, facing: 'N' | 'S' | 'E' | 'W', floors: number) => {
    const gy = getCityElevation(wx, wz);
    const rotY = facing === 'S' ? 0 : facing === 'N' ? Math.PI : facing === 'E' ? Math.PI / 2 : -Math.PI / 2;
    const nx = facing === 'E' ? 1 : facing === 'W' ? -1 : 0;
    const nz = facing === 'S' ? 1 : facing === 'N' ? -1 : 0;
    for (let f = 1; f <= floors; f++) {
      const fy = gy + 3.4 + (f - 1) * 3.3;
      const lx = wx + nx * 0.62;
      const lz = wz + nz * 0.62;
      // Balcony deck
      dummy.position.set(lx, fy, lz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(3.2, 0.1, 1.15);
      dummy.updateMatrix();
      feLandingMats.push(dummy.matrix.clone());
      // Front guardrail bar
      dummy.position.set(lx + nx * 0.54, fy + 0.55, lz + nz * 0.54);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(3.2, 0.95, 0.08);
      dummy.updateMatrix();
      feRailMats.push(dummy.matrix.clone());
      // Diagonal stair stringer connecting to next landing
      if (f < floors) {
        dummy.position.set(lx, fy + 1.65, lz);
        dummy.rotation.set(0, rotY, f % 2 === 0 ? 0.68 : -0.68);
        dummy.scale.set(0.28, 4.1, 0.55);
        dummy.updateMatrix();
        feStairMats.push(dummy.matrix.clone());
      }
    }
  };

  // Attach wrought-iron fire escapes & AC condenser boxes to inner multi-story blocks (strictly off roadways!)
  const fireEscapeTargets: [number, number, 'N' | 'S' | 'E' | 'W', number][] = [
    [-40, -18, 'S', 3],
    [40, 18, 'N', 3],
    [-108, -76, 'S', 2],
    [108, 76, 'N', 2],
    [-108, 76, 'N', 2],
    [108, -76, 'S', 2],
    [-42, -124, 'N', 2],
    [42, 124, 'S', 2],
    [279.6, 78, 'E', 1],
    [279.6, 108, 'E', 1],
  ];
  for (const [fx, fz, dir, fl] of fireEscapeTargets) {
    addFireEscapeStack(fx, fz, dir, fl);
  }

  // Exterior AC condenser units along outer residential houses, strip mall & inner alleys
  const acSpots: [number, number, number][] = [
    [-274.5, -76, 0.55], [-274.5, 72, 0.55], [-274.5, -134, 0.55],
    [-274.5, 132, 0.55], [-278.5, -32, 0.55], [279.5, -104, 0.6],
    [279.5, 50, 0.6], [-83.5, 215, 0.6], [161.8, 215, 0.6],
    [-58, -18, 4.2], [58, 18, 4.2], [-96, -78, 4.2], [96, 78, 4.2],
  ];
  for (const [ax, az, ayOff] of acSpots) {
    const gy = getCityElevation(ax, az);
    dummy.position.set(ax, gy + ayOff, az);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.92, 0.78, 0.85);
    dummy.updateMatrix();
    acBoxMats.push(dummy.matrix.clone());

    dummy.position.set(ax, gy + ayOff + 0.41, az);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.62, 0.05, 0.62);
    dummy.updateMatrix();
    acFanMats.push(dummy.matrix.clone());
  }

  commitInst(new THREE.BoxGeometry(1, 1, 1), ironMat, feLandingMats, true, true);
  commitInst(new THREE.BoxGeometry(1, 1, 1), ironMat, feRailMats, false, false);
  commitInst(new THREE.BoxGeometry(1, 1, 1), ironMat, feStairMats, true, false);
  commitInst(new THREE.BoxGeometry(1, 1, 1), steelGalvMat, acBoxMats, true, true);
  commitInst(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), darkMetalMat, acFanMats, false, false);

  // 5. GLASS-SHELTER MARTA BUS STOPS, DUMPSTERS & HYDRANTS ALONG THE NEW OUTER RING
  const buildBusShelter = (bx: number, bz: number, rotY: number) => {
    const by = getCityElevation(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = rotY;
    root.add(bg);
    addSolidBox(bg, 3.8, 0.14, 1.65, 0, 2.48, 0, darkMetalMat);
    addSolidBox(bg, 3.6, 2.35, 0.1, 0, 1.24, -0.76, glassWindowMat, false, false);
    addSolidBox(bg, 0.1, 2.35, 1.5, -1.8, 1.24, 0, darkMetalMat);
    addSolidBox(bg, 0.1, 2.35, 1.5, 1.8, 1.24, 0, darkMetalMat);
    addSolidBox(bg, 2.6, 0.12, 0.48, 0, 0.48, -0.32, woodPorchMat);
    // MARTA transit stripe accent
    addSolidBox(bg, 3.7, 0.2, 0.12, 0, 2.38, 0.78, yellowSafetyMat, false, false);
    addBoxCollider(bx, bz, 3.8, 1.7, 0, 2.5);
  };

  // Placed strictly on outer boulevard sidewalks, clear of crosswalks & driveways
  buildBusShelter(-219.5, -42, Math.PI / 2);
  buildBusShelter(219.5, 42, -Math.PI / 2);
  buildBusShelter(-42, -179.5, 0);
  buildBusShelter(42, 179.5, Math.PI);

  // Instanced Green Steel Dumpsters & Red Fire Hydrants across outer alleys & street corners
  const dumpsterMats: THREE.Matrix4[] = [];
  const hydrantMats: THREE.Matrix4[] = [];
  const dumpsterSpots: [number, number, number][] = [
    [-276, -62, 0], [-276, 86, 0], [282, 40, Math.PI / 2], [282, 92, Math.PI / 2],
    [282, -92, Math.PI / 2], [-86, 224, 0], [166, 222, 0], [-134, -222, 0],
  ];
  for (const [dx, dz, rot] of dumpsterSpots) {
    const gy = getCityElevation(dx, dz);
    dummy.position.set(dx, gy + 0.72, dz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(2.1, 1.38, 1.35);
    dummy.updateMatrix();
    dumpsterMats.push(dummy.matrix.clone());
    addBoxCollider(dx, dz, 2.1, 1.5, 0, 1.45, true);
    coverSpots.push({ x: dx, z: dz + 1.6 });
  }
  const hydrantSpots: [number, number][] = [
    [-219, -92], [-219, 92], [219, -92], [219, 92],
    [-112, -179], [112, -179], [-112, 179], [112, 179],
    [-236, -24], [236, 24],
  ];
  for (const [hx, hz] of hydrantSpots) {
    const gy = getCityElevation(hx, hz);
    dummy.position.set(hx, gy + 0.44, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.28, 0.86, 0.28);
    dummy.updateMatrix();
    hydrantMats.push(dummy.matrix.clone());
  }

  const dumpsterMat = new THREE.MeshStandardMaterial({ color: 0x264b3b, roughness: 0.9, metalness: 0.14 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85, metalness: 0.12 });
  commitInst(new THREE.BoxGeometry(1, 1, 1), dumpsterMat, dumpsterMats, true, true);
  commitInst(new THREE.CylinderGeometry(0.45, 0.55, 1, 8), hydrantMat, hydrantMats, true, true);

  // 6. OUTER PERIMETER STREETLAMPS ALONG THE NEW OUTER RING BOULEVARDS (X = ±228, Z = ±188)
  const lampPoleMats: THREE.Matrix4[] = [];
  const lampBulbMats: THREE.Matrix4[] = [];
  const addOuterLamp = (lx: number, lz: number) => {
    const gy = getCityElevation(lx, lz);
    dummy.position.set(lx, gy + 3.6, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.18, 7.2, 0.18);
    dummy.updateMatrix();
    lampPoleMats.push(dummy.matrix.clone());

    dummy.position.set(lx, gy + 7.15, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.55, 0.22, 0.55);
    dummy.updateMatrix();
    lampBulbMats.push(dummy.matrix.clone());
  };
  for (let lz = -168; lz <= 168; lz += 42) {
    addOuterLamp(-219.5, lz);
    addOuterLamp(219.5, lz);
  }
  for (let lx = -196; lx <= 196; lx += 44) {
    addOuterLamp(lx, -179.5);
    addOuterLamp(lx, 179.5);
  }
  commitInst(new THREE.CylinderGeometry(0.5, 0.65, 1, 6), darkMetalMat, lampPoleMats, true, true);
  commitInst(new THREE.BoxGeometry(1, 1, 1), warmGlowMat, lampBulbMats, false, false);

  // Keep unused fenceMat import referenced cleanly via a perimeter chain-link gate accent in Mechanicsville Yard
  const gateMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.8), fenceMat);
  gateMesh.position.set(-22, getCityElevation(-22, 224) + 1.4, 224);
  root.add(gateMesh);
}
