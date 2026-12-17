import * as THREE from 'three';
import {
  GANGS,
  GangId,
  HideoutLocation,
  MinimapBuilding,
  SHOP_TYPE_META,
  ShopType,
  StoreLocation,
  TerritoryZone,
  TrainStationLocation,
  WeaponId,
} from './types';
import { ProceduralTextureSet } from './textures';
import {
  buildAlleyClutter,
  buildAlleyShutterMural,
  buildArchedBrickWallRun,
  buildArchedFootbridge,
  buildBmxBike,
  buildBuildingEntranceStoop,
  buildBurnBarrel,
  buildBusStop,
  buildChinatownGate,
  buildCurbsideMailboxAndBins,
  buildCurvedGrassMedian,
  buildElevatedTrainCar,
  buildExposedWallStudFrame,
  buildFireHydrant,
  buildGarageBasketballHoop,
  buildGlockCaseAndClearMags,
  buildTacticalWarboard,
  buildHoodDog,
  buildLushBushCluster,
  buildMailbox,
  buildPagodaGazebo,
  buildPlazaFountain,
  buildPorchHouse,
  buildProjectingBayShaft,
  buildRoofChimneyCluster,
  buildRoofPedimentCrown,
  buildRooftopNeonSign,
  buildRooftopWaterTower,
  buildSidingGableHouse,
  buildSkyViewFerrisWheel,
  buildStreetlight,
  buildStreetSignPost,
  buildTrafficSignal,
  buildTrashCan,
  buildTreeGrate,
  buildUrbanTree,
  buildUtilityPole,
  buildVehicleModel,
  buildVerticalBladeSign,
  buildWallBulkheadLight,
  buildWeaponModel,
  buildWroughtIronFenceRun,
  getSharedFoliageMaterials,
  HoodDogRig,
} from './models';
import { getCityElevation } from './terrain3d';
import {
  buildAtlantaBeltLineAndOrganicParks,
  buildPeachtreeRoundabout,
  buildTerrainConformedPlane,
  buildTerrainConformedSidewalk,
  conformRemainingWorldToTerrain,
} from './organicCityFeatures';
import {
  buildDemoCityHighwayAndSkyline,
  DemoCityHighwayBundle,
} from './demoCityHighway';
import { buildUrbanPropsPack } from './urbanPropsPack';
import { buildExpandedOuterDistrictsAndDetails } from './expandedDistricts';

export interface WorldBoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  vaultable?: boolean;
}

export interface CoverSpot {
  x: number;
  z: number;
  gangBias?: GangId;
  role?: 'cut' | 'block' | 'avenue';
}

export interface BushZone {
  x: number;
  z: number;
  r: number;
}

export type HangoutSeatKind =
  | 'couch'
  | 'barstool'
  | 'studio_chair'
  | 'studio_booth'
  | 'porch_bench'
  | 'cot';

export type ChillHabit = 'smoke' | 'lean' | 'both' | 'mic';

export interface HangoutSeat {
  id: string;
  gang: GangId;
  x: number;
  z: number;
  /** World-space Y of the floor/surface the seat rests on (hideout room floor or porch ground). */
  baseY: number;
  /** Local height above baseY of the seat cushion top (used for bodyGroup.position.y). */
  seatY: number;
  yaw: number;
  standX: number;
  standZ: number;
  kind: HangoutSeatKind;
  preferredHabit: ChillHabit;
}

export interface BuiltCityMap {
  colliders: WorldBoxCollider[];
  raycastMeshes: THREE.Object3D[];
  minimapBuildings: MinimapBuilding[];
  coverSpots: CoverSpot[];
  bushZones: BushZone[];
  cutWaypoints: { x: number; z: number }[];
  civilianWaypoints: { x: number; z: number }[];
  blockHangouts: Record<GangId, { x: number; z: number }[]>;
  hangoutSeats: HangoutSeat[];
  spawns: Record<GangId, { x: number; z: number }[]>;
  stores: StoreLocation[];
  hideouts: HideoutLocation[];
  trainStations: TrainStationLocation[];
  territories: TerritoryZone[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  streetLightHalos: THREE.Sprite[];
  streetLightCones: THREE.Mesh[];
  wetSurfaceMaterials: { mat: THREE.MeshStandardMaterial; dryRoughness: number; dryEnv: number }[];
  snowSurfaceMaterials: {
    mat: THREE.MeshStandardMaterial;
    dryColor: THREE.Color;
    dryRoughness: number;
    dryEnv: number;
    snowBlend: number;
  }[];
  puddleMat: THREE.MeshPhysicalMaterial;
  burnBarrelFlames: THREE.Sprite[];
  burnBarrelLights: THREE.PointLight[];
  elTrainGroup: THREE.Group;
  elTrainWaypoints: { x: number; z: number }[];
  skylineBeacons: THREE.Mesh[];
  ferrisWheelGroup: THREE.Group;
  ferrisWheelRotor: THREE.Group;
  hoodDogs: { rig: HoodDogRig; phase: number; baseHeadY: number }[];
  demoCityHighway: DemoCityHighwayBundle;
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/**
 * Constructs a sprawling 440m x 360m Atlanta big city built around the original main blocks:
 *  - Core West (-136..-22): Bouldercrest Blocks (Eastside 4L) — brick projects, courts, Eastside Mart & back cuts
 *  - Core Center (-22..+22): Peachtree Crossroad — 4-lane avenue, ATL Wings & Cutz Plaza, South Car Wash
 *  - Core East (+22..+136): Bankhead Ave (Westend 60s) — concrete apartments, 24H Liquor, Sixty Hangout Lot & cuts
 *  - North City (Z = -112..-174): Edgewood Midtown Plaza — mid-rise blocks, Edgewood Market, parking cuts
 *  - South City (Z = +112..+174): Old Nat'l Strip / Mechanicsville — warehouses, Quick Stop, fenced alleys
 *  - Far West (X = -148..-214): Kirkwood & Moreland Ave duplexes & backyard cuts
 *  - Far East (X = +148..+214): West Lake & Hollowell Pkwy walk-ups & strip plazas
 *  - Surrounded by an illuminated Downtown Atlanta skyscraper skyline perimeter.
 */
export function buildAtlantaMap(
  scene: THREE.Scene,
  textures: ProceduralTextureSet
): BuiltCityMap {
  const colliders: WorldBoxCollider[] = [];
  const raycastMeshes: THREE.Object3D[] = [];
  const minimapBuildings: MinimapBuilding[] = [];
  const coverSpots: CoverSpot[] = [];
  const bushZones: BushZone[] = [];
  const hangoutSeats: HangoutSeat[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const streetLightHalos: THREE.Sprite[] = [];
  const streetLightCones: THREE.Mesh[] = [];
  const wetSurfaceMaterials: { mat: THREE.MeshStandardMaterial; dryRoughness: number; dryEnv: number }[] = [];
  const snowSurfaceMaterials: {
    mat: THREE.MeshStandardMaterial;
    dryColor: THREE.Color;
    dryRoughness: number;
    dryEnv: number;
    snowBlend: number;
  }[] = [];
  const registerSnowSurface = (mat: THREE.MeshStandardMaterial, snowBlend: number) => {
    if (snowSurfaceMaterials.some((e) => e.mat === mat)) return;
    snowSurfaceMaterials.push({
      mat,
      dryColor: mat.color.clone(),
      dryRoughness: mat.roughness,
      dryEnv: mat.envMapIntensity,
      snowBlend,
    });
  };
  const burnBarrelFlames: THREE.Sprite[] = [];
  const burnBarrelLights: THREE.PointLight[] = [];
  const skylineBeacons: THREE.Mesh[] = [];

  const sceneStartChildCount = scene.children.length;
  let activeBuildBaseY: number | null = null;
  const proxyUnitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const proxyColliderMat = new THREE.MeshBasicMaterial({ visible: false });

  const registerBox = (
    mesh: THREE.Object3D,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    addToMinimap = false,
    gang?: GangId,
    vaultable = false
  ) => {
    const baseY = activeBuildBaseY !== null ? activeBuildBaseY : getCityElevation(cx, cz);
    const adjCy = cy + baseY;
    // Only extend grounded colliders downward into hillside slopes (-1.5m).
    // Overhead colliders (doorway lintels, ceiling/roof slabs, bridges with localBottom > 0.35m)
    // MUST keep their exact bottom Y so players & NPCs walk freely underneath every doorway!
    const localBottom = cy - h / 2;
    const minY = localBottom <= 0.35 ? adjCy - h / 2 - 1.5 : adjCy - h / 2;
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY,
      maxY: adjCy + h / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      vaultable,
    });
    if (mesh instanceof THREE.Mesh) {
      raycastMeshes.push(mesh);
    } else if (!vaultable) {
      // Lightweight single-box raycast proxy avoids recursively testing 30+ sub-meshes per vehicle/prop
      // (Vaultable iron fences allow clean gunfire through the vertical wrought-iron pickets!)
      const proxy = new THREE.Mesh(proxyUnitBoxGeo, proxyColliderMat);
      proxy.position.set(cx, adjCy, cz);
      proxy.scale.set(w, h, d);
      proxy.matrixAutoUpdate = false;
      proxy.updateMatrix();
      proxy.updateMatrixWorld(true);
      proxy.userData.terrainConformed = true;
      scene.add(proxy);
      raycastMeshes.push(proxy);
    }
    if (addToMinimap) {
      minimapBuildings.push({ x: cx, z: cz, w, d, gang });
    }
  };

  // --- 1. EXPANSIVE HILLY PIEDMONT CITY GROUND, AVENUES, BOULEVARDS & BACK CUTS ---
  // Note: Terrain3DSystem renders the continuous sculpted foothills beyond the city edge,
  // so we omit the old flat gray outer plane that would otherwise clip through valleys.

  // Playable city asphalt base (444m x 364m) subdivided onto Atlanta's rolling Piedmont heightfield
  const asphaltTex = textures.asphalt.clone();
  asphaltTex.needsUpdate = true;
  asphaltTex.repeat.set(32, 26);
  const asphaltNorm = textures.asphaltNormal.clone();
  asphaltNorm.needsUpdate = true;
  asphaltNorm.repeat.set(32, 26);
  const asphaltRough = textures.asphaltRoughness.clone();
  asphaltRough.needsUpdate = true;
  asphaltRough.repeat.set(32, 26);

  const playGroundMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    normalMap: asphaltNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: asphaltRough,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.34,
  });
  wetSurfaceMaterials.push({ mat: playGroundMat, dryRoughness: 0.95, dryEnv: 0.34 });

  const playGround = buildTerrainConformedPlane(444, 364, 0, 0, 0, playGroundMat, 0, 4.5);
  scene.add(playGround);
  raycastMeshes.push(playGround);

  // Material caches for cleanly segmented non-overlapping road strips & seamless intersection asphalt
  const avenueMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const makeAvenueMat = (repY: number) => {
    const key = Math.max(1, Math.round(repY));
    const cached = avenueMatCache.get(key);
    if (cached) return cached;
    const tex = textures.avenueRoad.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, key);
    const norm = textures.asphaltNormal.clone();
    norm.needsUpdate = true;
    norm.repeat.set(2, key * 2);
    const rough = textures.asphaltRoughness.clone();
    rough.needsUpdate = true;
    rough.repeat.set(2, key * 2);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: norm,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: rough,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    wetSurfaceMaterials.push({ mat, dryRoughness: 0.9, dryEnv: 0.42 });
    avenueMatCache.set(key, mat);
    return mat;
  };

  const resRoadMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const makeResidentialRoadMat = (repY: number) => {
    const key = Math.max(1, Math.round(repY));
    const cached = resRoadMatCache.get(key);
    if (cached) return cached;
    const tex = textures.residentialRoad.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, key);
    const norm = textures.asphaltNormal.clone();
    norm.needsUpdate = true;
    norm.repeat.set(2, key * 2);
    const rough = textures.residentialRoadRoughness.clone();
    rough.needsUpdate = true;
    rough.repeat.set(1, key);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: norm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: rough,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.44,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    wetSurfaceMaterials.push({ mat, dryRoughness: 0.88, dryEnv: 0.44 });
    resRoadMatCache.set(key, mat);
    return mat;
  };

  const interAsphaltTex = textures.asphalt.clone();
  interAsphaltTex.needsUpdate = true;
  interAsphaltTex.repeat.set(2, 2);
  const interAsphaltNorm = textures.asphaltNormal.clone();
  interAsphaltNorm.needsUpdate = true;
  interAsphaltNorm.repeat.set(2, 2);
  const interAsphaltRough = textures.asphaltRoughness.clone();
  interAsphaltRough.needsUpdate = true;
  interAsphaltRough.repeat.set(2, 2);
  const intersectionAsphaltMat = new THREE.MeshStandardMaterial({
    map: interAsphaltTex,
    normalMap: interAsphaltNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: interAsphaltRough,
    color: 0xb6bbc2,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  wetSurfaceMaterials.push({ mat: intersectionAsphaltMat, dryRoughness: 0.9, dryEnv: 0.42 });

  // Exact non-overlapping road grid: 7 North-South avenues x 7 East-West streets (1.6x expanded Atlanta perimeter!)
  const nsRoads: { x: number; w: number; kind: 'ave' | 'res'; minZ: number; maxZ: number }[] = [
    { x: -228, w: 14, kind: 'ave', minZ: -236, maxZ: 236 },
    { x: -148, w: 14, kind: 'res', minZ: -236, maxZ: 236 },
    { x: -72, w: 11, kind: 'res', minZ: -236, maxZ: 236 },
    { x: 0, w: 20, kind: 'ave', minZ: -236, maxZ: 236 },
    { x: 72, w: 11, kind: 'res', minZ: -236, maxZ: 236 },
    { x: 148, w: 14, kind: 'res', minZ: -236, maxZ: 236 },
    { x: 228, w: 14, kind: 'ave', minZ: -236, maxZ: 236 },
  ];
  const ewRoads: { z: number; w: number; kind: 'ave' | 'res'; minX: number; maxX: number }[] = [
    { z: -188, w: 14, kind: 'ave', minX: -290, maxX: 290 },
    { z: -112, w: 14, kind: 'ave', minX: -290, maxX: 290 },
    { z: -62, w: 11.6, kind: 'res', minX: -290, maxX: 290 },
    { z: 0, w: 16, kind: 'ave', minX: -290, maxX: 290 },
    { z: 62, w: 11.6, kind: 'res', minX: -290, maxX: 290 },
    { z: 112, w: 14, kind: 'ave', minX: -290, maxX: 290 },
    { z: 188, w: 14, kind: 'ave', minX: -290, maxX: 290 },
  ];

  const ROAD_Y = 0.032;

  // Helper to subtract blocked intervals from [start, end] so zero road strips ever overlap!
  const splitIntervals = (start: number, end: number, cuts: [number, number][]): [number, number][] => {
    let segs: [number, number][] = [[start, end]];
    for (const [c0, c1] of cuts) {
      const next: [number, number][] = [];
      for (const [s0, s1] of segs) {
        if (c1 <= s0 || c0 >= s1) {
          next.push([s0, s1]);
        } else {
          if (c0 > s0 + 0.1) next.push([s0, c0]);
          if (c1 < s1 - 0.1) next.push([c1, s1]);
        }
      }
      segs = next;
    }
    return segs;
  };

  // 1a. Build segmented North-South road strips conformed vertex-by-vertex onto Atlanta's hills
  const ewCuts: [number, number][] = ewRoads.map((r) => [r.z - r.w / 2, r.z + r.w / 2]);
  for (const ns of nsRoads) {
    const segs = splitIntervals(ns.minZ, ns.maxZ, ewCuts);
    for (const [z0, z1] of segs) {
      const len = z1 - z0;
      const rep = Math.max(1, Math.round(len / 11));
      const mat = ns.kind === 'ave' ? makeAvenueMat(rep) : makeResidentialRoadMat(rep);
      const strip = buildTerrainConformedPlane(ns.w, len, ns.x, (z0 + z1) / 2, ROAD_Y, mat, 0, 3.5);
      scene.add(strip);
    }
  }

  // 1b. Build segmented East-West road strips conformed onto Atlanta's rolling slopes
  const nsCuts: [number, number][] = nsRoads.map((r) => [r.x - r.w / 2, r.x + r.w / 2]);
  for (const ew of ewRoads) {
    const segs = splitIntervals(ew.minX, ew.maxX, nsCuts);
    for (const [x0, x1] of segs) {
      const len = x1 - x0;
      const rep = Math.max(1, Math.round(len / 11));
      const mat = ew.kind === 'ave' ? makeAvenueMat(rep) : makeResidentialRoadMat(rep);
      const strip = buildTerrainConformedPlane(ew.w, len, (x0 + x1) / 2, ew.z, ROAD_Y, mat, Math.PI / 2, 3.5);
      scene.add(strip);
    }
  }

  // 1c. Build 25 terrain-conformed asphalt intersection pads flush with all sloped road segments
  for (const ns of nsRoads) {
    for (const ew of ewRoads) {
      const box = buildTerrainConformedPlane(ns.w, ew.w, ns.x, ew.z, ROAD_Y, intersectionAsphaltMat, 0, 3.5);
      scene.add(box);
    }
  }

  // Raised Sidewalk Islands framing every core & outer city block
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.sidewalkRoughness,
    roughness: 0.95,
    metalness: 0.01,
    envMapIntensity: 0.32,
  });
  wetSurfaceMaterials.push({ mat: sidewalkMat, dryRoughness: 0.95, dryEnv: 0.32 });

  // Raised Sidewalk Islands tiled seamlessly flush against every road curb (zero gutter gaps!)
  // 8 X-bands x 8 Z-bands computed directly from nsRoads & ewRoads exact asphalt edges:
  const sidewalkXBands: [number, number][] = [
    [-290, -235],    // Outer West Kirkwood Cul-de-Sac & Trap Houses
    [-221, -155],    // Far West Kirkwood Porch Row
    [-141, -77.5],   // Outer West Projects / Piru
    [-66.5, -10],    // Inner West Bouldercrest
    [10, 66.5],      // Inner East Bankhead / Chinatown
    [77.5, 141],     // Outer East Grape St. Row
    [155, 221],      // Far East West Lake
    [235, 290],      // Outer East Bankhead Strip Mall, Gas Station & Car Wash
  ];
  const sidewalkZBands: [number, number][] = [
    [-236, -195],    // Outer North Grant Park, Skate Plaza & Basketball Courts
    [-181, -119],    // North Edgewood Midtown
    [-105, -67.8],   // Inner North Trenches
    [-56.2, -8],     // Core North Main Blocks
    [8, 56.2],       // Core South Main Blocks
    [67.8, 105],     // Inner South Trenches
    [119, 181],      // South Old Nat'l / Hoover
    [195, 236],      // Outer South Mechanicsville Auto Yard & Cut-Throughs
  ];
  const sidewalkPads: [number, number, number, number][] = [];
  for (const [x0, x1] of sidewalkXBands) {
    for (const [z0, z1] of sidewalkZBands) {
      sidewalkPads.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]);
    }
  }

  for (const [sx, sz, sw, sd] of sidewalkPads) {
    const swMesh = buildTerrainConformedSidewalk(sx, sz, sw, sd, sidewalkMat);
    scene.add(swMesh);
  }

  // Crosswalks & STOP threshold bars strictly fitted to all 13 major intersections!
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d5dc,
    roughness: 0.9,
    metalness: 0.01,
    envMapIntensity: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const majorIntersections: { ix: number; iz: number; nsW: number; ewW: number }[] = [
    { ix: 0, iz: 0, nsW: 20, ewW: 16 },
    { ix: 0, iz: -62, nsW: 20, ewW: 11.6 },
    { ix: 0, iz: 62, nsW: 20, ewW: 11.6 },
    { ix: 0, iz: -112, nsW: 20, ewW: 14 },
    { ix: 0, iz: 112, nsW: 20, ewW: 14 },
    { ix: -72, iz: 0, nsW: 11, ewW: 16 },
    { ix: 72, iz: 0, nsW: 11, ewW: 16 },
    { ix: -72, iz: -112, nsW: 11, ewW: 14 },
    { ix: 72, iz: -112, nsW: 11, ewW: 14 },
    { ix: -72, iz: 112, nsW: 11, ewW: 14 },
    { ix: 72, iz: 112, nsW: 11, ewW: 14 },
    { ix: -148, iz: 0, nsW: 14, ewW: 16 },
    { ix: 148, iz: 0, nsW: 14, ewW: 16 },
  ];
  for (const { ix, iz, nsW, ewW } of majorIntersections) {
    // Center (0, 0) is the curved Peachtree Traffic Circle Roundabout — place crosswalks cleanly outside its 12.2m apron!
    const isRoundabout = ix === 0 && iz === 0;
    const halfNS = isRoundabout ? 13.0 : nsW / 2;
    const halfEW = isRoundabout ? 13.0 : ewW / 2;
    const nsStripes = nsW >= 18 ? 5 : 4;
    const nsSpacing = (nsW - 3.6) / (nsStripes - 1);
    for (let i = 0; i < nsStripes; i++) {
      const offX = -(nsW - 3.6) / 2 + i * nsSpacing;
      for (const sideZ of [-1, 1]) {
        const s = buildTerrainConformedPlane(1.05, 2.6, ix + offX, iz + sideZ * (halfEW + 1.7), 0.058, stripeMat, 0, 2.5);
        scene.add(s);
      }
    }
    const ewStripes = ewW >= 15 ? 5 : 4;
    const ewSpacing = (ewW - 3.4) / (ewStripes - 1);
    for (let i = 0; i < ewStripes; i++) {
      const offZ = -(ewW - 3.4) / 2 + i * ewSpacing;
      for (const sideX of [-1, 1]) {
        const s = buildTerrainConformedPlane(2.6, 1.05, ix + sideX * (halfNS + 1.7), iz + offZ, 0.058, stripeMat, 0, 2.5);
        scene.add(s);
      }
    }
    // Crisp thermoplastic white STOP threshold bars strictly inside road lanes before each crosswalk
    const nsLaneW = Math.max(3.6, nsW / 2 - 2.4);
    const ewLaneW = Math.max(3.4, ewW / 2 - 2.2);
    for (const [bx, bz, bw, bd] of [
      [ix - (nsW / 2) * 0.48, iz - (halfEW + 3.8), nsLaneW, 0.55],
      [ix + (nsW / 2) * 0.48, iz + (halfEW + 3.8), nsLaneW, 0.55],
      [ix - (halfNS + 3.8), iz + (ewW / 2) * 0.46, 0.55, ewLaneW],
      [ix + (halfNS + 3.8), iz - (ewW / 2) * 0.46, 0.55, ewLaneW],
    ] as [number, number, number, number][]) {
      const stopBar = buildTerrainConformedPlane(bw, bd, bx, bz, 0.058, stripeMat, 0, 2.5);
      scene.add(stopBar);
    }
  }

  // Directional weathered white thermoplastic road arrows placed cleanly in open Peachtree & Cross Ave lanes
  const roadArrowMat = new THREE.MeshStandardMaterial({
    map: textures.roadArrowTex,
    transparent: true,
    roughness: 0.88,
    metalness: 0.01,
    envMapIntensity: 0.32,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const arrowPlacements: [number, number, number][] = [
    [-4.6, -24.5, Math.PI], [4.6, 24.5, 0],
    [-4.6, -48, Math.PI], [4.6, 48, 0],
    [-4.6, -98, Math.PI], [4.6, 98, 0],
    [-23, 3.8, -Math.PI / 2], [23, -3.8, Math.PI / 2],
    [-58, 3.8, -Math.PI / 2], [58, -3.8, Math.PI / 2],
  ];
  for (const [ax, az, arot] of arrowPlacements) {
    const arr = buildTerrainConformedPlane(1.65, 4.0, ax, az, 0.064, roadArrowMat, arot, 2.0);
    scene.add(arr);
  }

  // --- 2. COMPOSITE MULTI-PART ARCHITECTURAL BUILDING BUILDER ---
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3b3837,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const trimConcreteMat = new THREE.MeshStandardMaterial({ color: 0xd4cab9, roughness: 0.82 });
  const stoneMasonryMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMasonry,
    normalMap: textures.stoneMasonryNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    color: 0xd2c9bc,
    roughness: 0.88,
    metalness: 0.04,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grassTurf,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94,
    metalness: 0.02,
  });
  const curbStoneMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0xc2b9ac,
    roughness: 0.86,
  });
  const bronzePlaqueMat = new THREE.MeshStandardMaterial({
    color: 0x4d3c33,
    roughness: 0.58,
    metalness: 0.45,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMasonry,
    normalMap: textures.stoneMasonryNormal,
    color: 0x8f887f,
    roughness: 0.9,
  });
  const metalUnitMat = new THREE.MeshStandardMaterial({ color: 0x747980, metalness: 0.62, roughness: 0.44 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.74, roughness: 0.46 });
  const shutterGraffitiMat = new THREE.MeshStandardMaterial({
    map: textures.shutterGraffiti,
    normalMap: textures.shutterNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.72,
    metalness: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const storeGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e2c3e,
    emissive: 0x2c2519,
    emissiveIntensity: 0.28,
    metalness: 0.06,
    roughness: 0.82,
    clearcoat: 0,
    specularIntensity: 0.10,
    envMapIntensity: 0.06,
  });

  // 6 distinct architectural masonry variants (pure tileable matte brick, brownstone, ochre brick, cream sandstone, sage masonry & travertine!)
  const brickWallMat = new THREE.MeshStandardMaterial({
    map: textures.brickEast,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: textures.brickRoughness,
    color: 0xe6c8be,
    roughness: 0.93,
    metalness: 0.01,
    envMapIntensity: 0.32,
  });
  const brickUmberMat = new THREE.MeshStandardMaterial({
    map: textures.brickEast,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: textures.brickRoughness,
    color: 0xb69689,
    roughness: 0.94,
    metalness: 0.01,
    envMapIntensity: 0.3,
  });
  const brickOchreMat = new THREE.MeshStandardMaterial({
    map: textures.brickEast,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: textures.brickRoughness,
    color: 0xe5cca8,
    roughness: 0.92,
    metalness: 0.01,
    envMapIntensity: 0.32,
  });
  const stuccoWallMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoWest,
    normalMap: textures.stuccoNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.stuccoRoughness,
    color: 0xe8dfd0,
    roughness: 0.92,
    metalness: 0.01,
    envMapIntensity: 0.32,
  });
  const stuccoSageMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoWest,
    normalMap: textures.stuccoNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.stuccoRoughness,
    color: 0xc9d0c6,
    roughness: 0.92,
    metalness: 0.01,
    envMapIntensity: 0.32,
  });
  const neutralWallMat = new THREE.MeshStandardMaterial({
    map: textures.neutralConcrete,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.stuccoRoughness,
    color: 0xd9d2c7,
    roughness: 0.91,
    metalness: 0.02,
    envMapIntensity: 0.34,
  });

  // Shared materials for world-space InstancedMesh 3D windows, storefronts, awnings, corbels & downspouts
  const winFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1c2028,
    roughness: 0.62,
    metalness: 0.28,
  });
  const winSillMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMasonry,
    normalMap: textures.stoneMasonryNormal,
    color: 0xd9d0c1,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.32,
  });
  const winGlassDarkMat = new THREE.MeshPhysicalMaterial({
    color: 0x162230,
    metalness: 0.06,
    roughness: 0.82,
    clearcoat: 0,
    specularIntensity: 0.10,
    envMapIntensity: 0.06,
  });
  const winGlassWarmMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd796,
    emissive: 0xffb34d,
    emissiveIntensity: 0.34,
    metalness: 0.04,
    roughness: 0.84,
    clearcoat: 0,
    specularIntensity: 0.08,
    envMapIntensity: 0.05,
  });
  const winGlassCoolMat = new THREE.MeshPhysicalMaterial({
    color: 0xa4cdf0,
    emissive: 0x6baee8,
    emissiveIntensity: 0.26,
    metalness: 0.04,
    roughness: 0.84,
    clearcoat: 0,
    specularIntensity: 0.08,
    envMapIntensity: 0.05,
  });
  const winAcMat = new THREE.MeshStandardMaterial({
    color: 0x8c929a,
    metalness: 0.58,
    roughness: 0.46,
  });
  const winAwningMat = new THREE.MeshStandardMaterial({
    map: textures.awningStripe,
    roughness: 0.84,
    metalness: 0.04,
  });
  const storePierMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMasonry,
    normalMap: textures.stoneMasonryNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0x5c5752,
    roughness: 0.88,
    metalness: 0.08,
  });
  const downspoutMat = new THREE.MeshStandardMaterial({
    color: 0x484e57,
    metalness: 0.66,
    roughness: 0.44,
  });
  emissiveMaterials.push(winGlassWarmMat, winGlassCoolMat);

  // World-space InstancedMesh transform collectors (batched into ~13 draw calls for the entire city!)
  const winFrameMatrices: THREE.Matrix4[] = [];
  const winMullionHMatrices: THREE.Matrix4[] = [];
  const winMullionVMatrices: THREE.Matrix4[] = [];
  const winSillMatrices: THREE.Matrix4[] = [];
  const winLintelMatrices: THREE.Matrix4[] = [];
  const winGlassDarkMatrices: THREE.Matrix4[] = [];
  const winGlassWarmMatrices: THREE.Matrix4[] = [];
  const winGlassCoolMatrices: THREE.Matrix4[] = [];
  const winAcMatrices: THREE.Matrix4[] = [];
  const winAwningMatrices: THREE.Matrix4[] = [];
  const corbelMatrices: THREE.Matrix4[] = [];
  const storePierMatrices: THREE.Matrix4[] = [];
  const storeGlassMatrices: THREE.Matrix4[] = [];
  const downspoutMatrices: THREE.Matrix4[] = [];

  const instDummy = new THREE.Object3D();
  const pushInst = (
    list: THREE.Matrix4[],
    x: number,
    y: number,
    z: number,
    rotY = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    rotX = 0
  ) => {
    instDummy.position.set(x, y + (activeBuildBaseY ?? 0), z);
    instDummy.rotation.set(0, rotY, 0);
    if (rotX !== 0) instDummy.rotateX(rotX);
    instDummy.scale.set(sx, sy, sz);
    instDummy.updateMatrix();
    list.push(instDummy.matrix.clone());
  };

  type FaceDir = 'north' | 'south' | 'east' | 'west';
  const getFaceBasis = (face: FaceDir) => {
    if (face === 'south') return { nx: 0, nz: 1, tx: 1, tz: 0, rotY: 0 };
    if (face === 'north') return { nx: 0, nz: -1, tx: -1, tz: 0, rotY: Math.PI };
    if (face === 'east') return { nx: 1, nz: 0, tx: 0, tz: -1, rotY: Math.PI / 2 };
    return { nx: -1, nz: 0, tx: 0, tz: 1, rotY: -Math.PI / 2 };
  };

  const pushWindowUnit = (
    wx: number,
    wy: number,
    wz: number,
    nx: number,
    nz: number,
    rotY: number,
    seed: number,
    allowAc: boolean,
    allowAwning: boolean,
    scaleY = 1
  ) => {
    // Deep dark outer sash casing + recessed glossy glass pane + cross mullions + projecting stone sill & lintel
    pushInst(winFrameMatrices, wx + nx * 0.04, wy, wz + nz * 0.04, rotY, 1, scaleY, 1);
    pushInst(winMullionHMatrices, wx + nx * 0.14, wy + 0.12 * scaleY, wz + nz * 0.14, rotY);
    pushInst(winMullionVMatrices, wx + nx * 0.135, wy, wz + nz * 0.135, rotY, 1, scaleY, 1);
    pushInst(winSillMatrices, wx + nx * 0.14, wy - 1.04 * scaleY, wz + nz * 0.14, rotY);
    pushInst(winLintelMatrices, wx + nx * 0.12, wy + 1.06 * scaleY, wz + nz * 0.12, rotY);

    const litRoll = ((seed * 2654435761) >>> 0) % 100;
    if (litRoll < 31) {
      pushInst(winGlassWarmMatrices, wx + nx * 0.10, wy, wz + nz * 0.10, rotY, 1, scaleY, 1);
    } else if (litRoll < 44) {
      pushInst(winGlassCoolMatrices, wx + nx * 0.10, wy, wz + nz * 0.10, rotY, 1, scaleY, 1);
    } else {
      pushInst(winGlassDarkMatrices, wx + nx * 0.10, wy, wz + nz * 0.10, rotY, 1, scaleY, 1);
    }

    if (allowAc && litRoll >= 74 && litRoll <= 86) {
      pushInst(winAcMatrices, wx + nx * 0.3, wy - 0.72 * scaleY, wz + nz * 0.3, rotY);
    } else if (allowAwning && litRoll >= 87 && litRoll <= 98) {
      pushInst(winAwningMatrices, wx + nx * 0.38, wy + 0.84 * scaleY, wz + nz * 0.38, rotY, 1, 1, 1, 0.34);
    }
  };

  const addBuilding = (opts: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    facade: 'brick' | 'stucco' | 'concrete';
    gang?: GangId;
    signTex?: THREE.Texture;
    signFace?: 'east' | 'west' | 'south' | 'north';
    muralTex?: THREE.Texture;
    muralFace?: 'east' | 'west' | 'south' | 'north';
    shutterFace?: 'east' | 'west' | 'south' | 'north';
    neonSign?: 'blue' | 'orange' | 'purple';
    neonFace?: 'north' | 'south' | 'east' | 'west';
    waterTower?: boolean;
    detailed?: boolean;
  }) => {
    const baseY = getCityElevation(opts.x, opts.z);
    activeBuildBaseY = baseY;
    const group = new THREE.Group();
    group.position.set(opts.x, baseY, opts.z);
    group.userData.terrainConformed = true;

    const hash = Math.abs(Math.round(opts.x * 13 + opts.z * 29 + opts.w * 5 + opts.d * 3));

    // Rich neighborhood architectural palette variation across the 6 masonry materials
    const wallMat =
      opts.facade === 'brick'
        ? hash % 5 === 0
          ? brickUmberMat
          : hash % 5 === 1
          ? brickOchreMat
          : brickWallMat
        : opts.facade === 'stucco'
        ? hash % 4 === 0
          ? stuccoSageMat
          : hash % 4 === 1
          ? brickOchreMat
          : stuccoWallMat
        : hash % 3 === 0
        ? stuccoWallMat
        : neutralWallMat;

    const body = new THREE.Mesh(new THREE.BoxGeometry(opts.w, opts.h, opts.d), wallMat);
    body.position.y = opts.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Sculpted ashlar stone base plinth + automatic hillside retaining foundation down to lowest corner!
    const hC0 = getCityElevation(opts.x - opts.w / 2, opts.z - opts.d / 2);
    const hC1 = getCityElevation(opts.x + opts.w / 2, opts.z - opts.d / 2);
    const hC2 = getCityElevation(opts.x - opts.w / 2, opts.z + opts.d / 2);
    const hC3 = getCityElevation(opts.x + opts.w / 2, opts.z + opts.d / 2);
    const slopeDrop = Math.max(0, baseY - Math.min(hC0, hC1, hC2, hC3));
    const plinthH = 0.88 + slopeDrop + 0.85;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.44, plinthH, opts.d + 0.44),
      plinthMat
    );
    plinth.position.y = 0.88 - plinthH / 2;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    group.add(plinth);

    // Bold carved stone belt course separating ground-floor commercial frontage from upper residential stories
    if (opts.h >= 6.4) {
      const beltLower = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w + 0.56, 0.32, opts.d + 0.56),
        trimConcreteMat
      );
      beltLower.position.y = 3.85;
      beltLower.castShadow = true;
      beltLower.receiveShadow = true;
      group.add(beltLower);
    }

    // Multi-story horizontal stone stringcourse ledges
    const storyStep = 3.4;
    for (let sy = 7.25; sy < opts.h - 1.2; sy += storyStep) {
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w + 0.28, 0.2, opts.d + 0.28),
        trimConcreteMat
      );
      ledge.position.y = sy;
      ledge.castShadow = true;
      ledge.receiveShadow = true;
      group.add(ledge);
    }

    // Stepped 3-tier Stilwater overhanging cornice & open perimeter parapet crown (zero roof Z-fighting!)
    const corniceLower = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.48, 0.28, opts.d + 0.48),
      stoneMasonryMat
    );
    corniceLower.position.y = opts.h - 0.14;
    const corniceUpper = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.94, 0.34, opts.d + 0.94),
      trimConcreteMat
    );
    corniceUpper.position.y = opts.h + 0.16;
    corniceUpper.castShadow = true;
    // Open 4-wall perimeter parapet + stone coping rim around the tar roof deck (never overlaps roof center!)
    const pThick = 0.46;
    const pOuterW = opts.w + 0.56;
    const pOuterD = opts.d + 0.56;
    for (const sz of [-1, 1]) {
      const pBar = new THREE.Mesh(new THREE.BoxGeometry(pOuterW, 0.62, pThick), wallMat);
      pBar.position.set(0, opts.h + 0.62, sz * (pOuterD / 2 - pThick / 2));
      pBar.castShadow = true;
      const cBar = new THREE.Mesh(new THREE.BoxGeometry(pOuterW + 0.2, 0.16, pThick + 0.18), trimConcreteMat);
      cBar.position.set(0, opts.h + 1.0, sz * (pOuterD / 2 - pThick / 2));
      group.add(pBar, cBar);
    }
    for (const sx of [-1, 1]) {
      const innerD = Math.max(0.5, pOuterD - pThick * 2);
      const pSide = new THREE.Mesh(new THREE.BoxGeometry(pThick, 0.62, innerD), wallMat);
      pSide.position.set(sx * (pOuterW / 2 - pThick / 2), opts.h + 0.62, 0);
      pSide.castShadow = true;
      const cSide = new THREE.Mesh(new THREE.BoxGeometry(pThick + 0.18, 0.16, innerD), trimConcreteMat);
      cSide.position.set(sx * (pOuterW / 2 - pThick / 2), opts.h + 1.0, 0);
      group.add(pSide, cSide);
    }
    group.add(corniceLower, corniceUpper);

    // Determine primary street-facing facade (towards nearest main avenue)
    const primaryFace: FaceDir =
      Math.abs(opts.z) < 62
        ? opts.z < 0
          ? 'south'
          : 'north'
        : opts.x < 0
        ? 'east'
        : 'west';

    // Track features placed on faces so 3D windows never clip bay shafts, fire escapes, or signs
    const balconyFace: FaceDir | null =
      opts.detailed !== false && opts.h >= 10.5 ? (opts.x < 0 ? 'east' : 'west') : null;
    let bayFace: FaceDir | null = null;
    const bayOffsets: number[] = [];

    // Vertical masonry corner quoined pilasters, intermediate bay ribs, corbel brackets & rainwater downspouts
    if (opts.detailed !== false) {
      for (const [px, pz] of [
        [-opts.w / 2, -opts.d / 2],
        [opts.w / 2, -opts.d / 2],
        [-opts.w / 2, opts.d / 2],
        [opts.w / 2, opts.d / 2],
      ]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.76, opts.h + 0.64, 0.76), stoneMasonryMat);
        pilaster.position.set(px, (opts.h + 0.64) / 2, pz);
        pilaster.castShadow = true;
        pilaster.receiveShadow = true;
        group.add(pilaster);
      }

      // Corner zinc rainwater downspouts (instanced)
      for (const [dx, dz] of [
        [opts.w / 2 + 0.24, -opts.d / 2 + 0.62],
        [-opts.w / 2 - 0.24, opts.d / 2 - 0.62],
      ]) {
        pushInst(downspoutMatrices, opts.x + dx, opts.h * 0.5, opts.z + dz, 0, 1, opts.h, 1);
      }

      // Instanced carved stone cornice corbel brackets around all 4 eaves
      const bracketStep = 2.6;
      for (let bx = -opts.w / 2 + 1.3; bx <= opts.w / 2 - 1.3; bx += bracketStep) {
        pushInst(corbelMatrices, opts.x + bx, opts.h - 0.26, opts.z + opts.d / 2 + 0.28, 0);
        pushInst(corbelMatrices, opts.x + bx, opts.h - 0.26, opts.z - opts.d / 2 - 0.28, Math.PI);
      }
      for (let bz = -opts.d / 2 + 1.3; bz <= opts.d / 2 - 1.3; bz += bracketStep) {
        pushInst(corbelMatrices, opts.x + opts.w / 2 + 0.28, opts.h - 0.26, opts.z + bz, Math.PI / 2);
        pushInst(corbelMatrices, opts.x - opts.w / 2 - 0.28, opts.h - 0.26, opts.z + bz, -Math.PI / 2);
      }

      // 3-Sided Chamfered Projecting Bay Window Shafts on mid-rise blocks (breaks flat walls!)
      const candidateBayFace: FaceDir =
        primaryFace !== balconyFace && primaryFace !== opts.signFace && primaryFace !== opts.muralFace
          ? primaryFace
          : primaryFace === 'south' || primaryFace === 'north'
          ? opts.x < 0
            ? 'west'
            : 'east'
          : opts.z < 0
          ? 'south'
          : 'north';
      const bayFaceLen = candidateBayFace === 'north' || candidateBayFace === 'south' ? opts.w : opts.d;
      if (
        opts.h >= 10 &&
        bayFaceLen >= 14 &&
        candidateBayFace !== balconyFace &&
        candidateBayFace !== opts.muralFace &&
        hash % 5 !== 4
      ) {
        bayFace = candidateBayFace;
        const { nx, nz, tx, tz, rotY } = getFaceBasis(bayFace);
        const halfDepth = bayFace === 'north' || bayFace === 'south' ? opts.d / 2 : opts.w / 2;
        const offsets = bayFaceLen >= 19 ? [-bayFaceLen * 0.25, bayFaceLen * 0.25] : [0];
        const bayH = opts.h - 4.15;
        for (const off of offsets) {
          bayOffsets.push(off);
          const bay = buildProjectingBayShaft({
            height: bayH,
            width: 3.6,
            wallMat,
            stoneMat: trimConcreteMat,
            glassMat: hash % 3 === 0 ? winGlassWarmMat : winGlassDarkMat,
            trimMat: winFrameMat,
          });
          bay.position.set(
            nx * halfDepth + tx * off,
            4.05,
            nz * halfDepth + tz * off
          );
          bay.rotation.y = rotY;
          group.add(bay);
        }
      }

      // Architectural Entrance Stoop & Marquee Canopy on street-facing ground floor
      const stoopFace: FaceDir | null =
        primaryFace !== opts.signFace &&
        primaryFace !== opts.muralFace &&
        primaryFace !== opts.shutterFace
          ? primaryFace
          : null;
      if (stoopFace && opts.h >= 7.5 && hash % 4 !== 3) {
        const { nx, nz, rotY } = getFaceBasis(stoopFace);
        const halfDepth = stoopFace === 'north' || stoopFace === 'south' ? opts.d / 2 : opts.w / 2;
        const canopyHex =
          opts.gang === 'eastside'
            ? 0x7f2626
            : opts.gang === 'westend'
            ? 0x56297a
            : opts.gang === 'edgewood'
            ? 0x1d4f34
            : opts.gang === 'oldnatl'
            ? 0x7a5b1e
            : 0x3b4454;
        const stoop = buildBuildingEntranceStoop({
          stoneMat: trimConcreteMat,
          ironMat,
          glassMat: storeGlassMat,
          canopyColor: canopyHex,
          awningTex: hash % 2 === 0 ? textures.awningStripe : undefined,
        });
        stoop.position.set(nx * halfDepth, 0, nz * halfDepth);
        stoop.rotation.y = rotY;
        group.add(stoop);
      }

      // Projecting Vertical Corner Blade Signs on select downtown & avenue blocks
      if (opts.h >= 11 && hash % 4 === 0 && primaryFace !== balconyFace) {
        const { nx, nz, tx, tz, rotY } = getFaceBasis(primaryFace);
        const halfDepth = primaryFace === 'north' || primaryFace === 'south' ? opts.d / 2 : opts.w / 2;
        const faceLen = primaryFace === 'north' || primaryFace === 'south' ? opts.w : opts.d;
        const cornerSign = (hash % 2 === 0 ? 1 : -1) * (faceLen / 2 - 1.15);
        const bladePick = hash % 3;
        const blade = buildVerticalBladeSign({
          signTex:
            bladePick === 0
              ? textures.bladeHotel
              : bladePick === 1
              ? textures.bladePawn
              : textures.bladeLounge,
          glowColor: bladePick === 0 ? 0xf59e0b : bladePick === 1 ? 0x38bdf8 : 0xc084fc,
          ironMat,
        });
        blade.position.set(
          nx * halfDepth + tx * cornerSign,
          Math.min(opts.h - 2.6, 7.6),
          nz * halfDepth + tz * cornerSign
        );
        blade.rotation.y = rotY;
        group.add(blade);
      }
    }

    // =========================================================================
    // TRUE 3D INSTANCED WINDOW GRIDS & GROUND-FLOOR COMMERCIAL STOREFRONTS
    // =========================================================================
    const allFaces: FaceDir[] = ['south', 'north', 'east', 'west'];
    for (const face of allFaces) {
      const { nx, nz, tx, tz, rotY } = getFaceBasis(face);
      const faceLen = face === 'north' || face === 'south' ? opts.w : opts.d;
      const halfDepth = face === 'north' || face === 'south' ? opts.d / 2 : opts.w / 2;

      // Upper-story 3D recessed windows (every floor from y = 5.45 up to opts.h - 1.35)
      const usableLen = faceLen - 3.6;
      const colCount = Math.max(2, Math.floor(usableLen / 3.25) + 1);
      const colSpan = colCount > 1 ? usableLen / (colCount - 1) : 0;

      let floorIdx = 0;
      for (let wy = 5.45; wy + 1.15 <= opts.h; wy += storyStep) {
        floorIdx++;
        for (let ci = 0; ci < colCount; ci++) {
          const along = colCount === 1 ? 0 : -usableLen / 2 + ci * colSpan;

          // Skip bays occupied by projecting bay shafts, fire escapes, or upper signs
          if (face === bayFace && bayOffsets.some((bo) => Math.abs(along - bo) < 2.5)) continue;
          if (face === balconyFace && wy < 9.5 && Math.abs(along) < 2.65) continue;
          if (face === opts.muralFace && wy < 5.7 && Math.abs(along) < 4.5) continue;
          if (face === opts.signFace && wy < 5.9 && Math.abs(along) < 5.2) continue;

          const wx = opts.x + nx * halfDepth + tx * along;
          const wz = opts.z + nz * halfDepth + tz * along;
          const winSeed = hash + floorIdx * 37 + ci * 17 + (face === 'north' ? 11 : face === 'east' ? 23 : face === 'west' ? 31 : 5);
          pushWindowUnit(
            wx,
            wy,
            wz,
            nx,
            nz,
            rotY,
            winSeed,
            opts.detailed !== false,
            opts.detailed !== false && floorIdx === 1
          );
        }
      }

      // Ground-floor commercial retail storefront piers & tall reflective shop windows
      // (skip faces that already have explicit storefront signs, murals, or roll-up garage shutters)
      const hasCustomGround =
        face === opts.signFace || face === opts.muralFace || face === opts.shutterFace;
      const hasStoopCenter =
        opts.detailed !== false &&
        face === primaryFace &&
        !hasCustomGround &&
        opts.h >= 7.5 &&
        hash % 4 !== 3;

      if (!hasCustomGround && faceLen >= 11) {
        const bayCount = Math.max(2, Math.floor((faceLen - 2.6) / 3.6));
        const bayStep = (faceLen - 2.4) / bayCount;
        // Rusticated stone storefront piers framing each ground-floor display bay
        for (let pi = 0; pi <= bayCount; pi++) {
          const along = -(faceLen - 2.4) / 2 + pi * bayStep;
          if (hasStoopCenter && Math.abs(along) < 1.9) continue;
          pushInst(
            storePierMatrices,
            opts.x + nx * (halfDepth + 0.12) + tx * along,
            2.02,
            opts.z + nz * (halfDepth + 0.12) + tz * along,
            rotY
          );
        }
        // Tall glossy storefront display windows + optional striped shop awnings on street fronts
        for (let bi = 0; bi < bayCount; bi++) {
          const along = -(faceLen - 2.4) / 2 + (bi + 0.5) * bayStep;
          if (hasStoopCenter && Math.abs(along) < 2.2) continue;
          const sx = opts.x + nx * (halfDepth + 0.07) + tx * along;
          const sz = opts.z + nz * (halfDepth + 0.07) + tz * along;
          if (face === primaryFace || opts.detailed !== false) {
            pushInst(storeGlassMatrices, sx, 2.02, sz, rotY);
            if (face === primaryFace && (hash + bi) % 2 === 0) {
              pushInst(
                winAwningMatrices,
                opts.x + nx * (halfDepth + 0.42) + tx * along,
                3.42,
                opts.z + nz * (halfDepth + 0.42) + tz * along,
                rotY,
                1.45,
                1.0,
                1.2,
                0.32
              );
            }
          }
        }
      }
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(opts.w - 0.42, 0.18, opts.d - 0.42), roofMat);
    roof.position.y = opts.h + 0.46;
    group.add(roof);

    // Stepped Upper Architectural Setback Penthouse / Mechanical Crown (breaks rectangular silhouette!)
    let topCrownY = opts.h + 0.82;
    if (opts.h >= 10) {
      const setW = opts.w * (0.52 + (hash % 3) * 0.08);
      const setD = opts.d * (0.52 + ((hash + 1) % 3) * 0.08);
      const setH = opts.h >= 13 ? 2.8 : 2.1;
      const setOffX = (hash % 2 === 0 ? -1 : 1) * (opts.w - setW) * 0.18;
      const setOffZ = (hash % 3 === 0 ? -1 : 1) * (opts.d - setD) * 0.16;

      const setback = new THREE.Mesh(new THREE.BoxGeometry(setW, setH, setD), wallMat);
      setback.position.set(setOffX, topCrownY + setH / 2, setOffZ);
      setback.castShadow = true;
      setback.receiveShadow = true;
      const setCap = new THREE.Mesh(new THREE.BoxGeometry(setW + 0.5, 0.26, setD + 0.5), trimConcreteMat);
      setCap.position.set(setOffX, topCrownY + setH + 0.1, setOffZ);
      group.add(setback, setCap);
      topCrownY += setH + 0.22;
    }

    // Rooftop HVAC unit + Brick Chimney & Exhaust Duct Cluster
    const ac1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 1.8), metalUnitMat);
    ac1.position.set(-opts.w * 0.24, opts.h + 1.32, -opts.d * 0.2);
    group.add(ac1);

    if (opts.detailed !== false && hash % 2 === 0) {
      const chimney = buildRoofChimneyCluster({
        brickMat: brickUmberMat,
        stoneMat: trimConcreteMat,
        metalMat: metalUnitMat,
      });
      chimney.position.set(opts.w * 0.22, opts.h + 0.85, opts.d * 0.18);
      group.add(chimney);
    } else {
      const ventPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.5, 8), metalUnitMat);
      ventPipe.position.set(opts.w * 0.26, opts.h + 1.48, opts.d * 0.2);
      group.add(ventPipe);
    }

    // Iconic Stilwater Rooftop Water Towers & Stairwell Bulkheads
    const shouldAddWaterTower =
      opts.waterTower === true || (opts.detailed !== false && opts.h >= 10.5 && hash % 2 === 0);
    if (shouldAddWaterTower) {
      const wt = buildRooftopWaterTower(textures.woodFence);
      wt.position.set(-opts.w * 0.22, opts.h + 0.85, opts.d * 0.18);
      group.add(wt);
    } else if (opts.detailed !== false && opts.h >= 12) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 4.2, 6), ironMat);
      mast.position.set(opts.w * 0.18, topCrownY + 2.0, -opts.d * 0.14);
      group.add(mast);
    }

    // Glowing Stilwater Rooftop Neon Skyline Signs (cyan-blue, orange-red, purple — exact reference skyline!)
    const autoNeon: 'blue' | 'orange' | 'purple' | undefined =
      opts.neonSign ??
      (opts.detailed !== false && opts.h >= 11 && hash % 5 === 0
        ? hash % 15 === 0
          ? 'orange'
          : hash % 10 === 0
          ? 'purple'
          : 'blue'
        : undefined);
    const nFace: FaceDir =
      opts.neonFace ?? primaryFace;

    if (autoNeon) {
      const tex =
        autoNeon === 'orange'
          ? textures.neonRoofOrange
          : autoNeon === 'purple'
          ? textures.neonRoofPurple
          : textures.neonRoofBlue;
      const glowHex = autoNeon === 'orange' ? 0xff7038 : autoNeon === 'purple' ? 0xc084fc : 0x38e4ff;
      const signW = Math.min(opts.w * 0.72, 9.6);
      const neonRoof = buildRooftopNeonSign({
        signTex: tex,
        glowColor: glowHex,
        width: signW,
        height: 3.15,
      });
      if (nFace === 'south') {
        neonRoof.position.set(0, opts.h + 0.88, opts.d * 0.32);
      } else if (nFace === 'north') {
        neonRoof.rotation.y = Math.PI;
        neonRoof.position.set(0, opts.h + 0.88, -opts.d * 0.32);
      } else if (nFace === 'east') {
        neonRoof.rotation.y = Math.PI / 2;
        neonRoof.position.set(opts.w * 0.32, opts.h + 0.88, 0);
      } else {
        neonRoof.rotation.y = -Math.PI / 2;
        neonRoof.position.set(-opts.w * 0.32, opts.h + 0.88, 0);
      }
      group.add(neonRoof);
    } else if (opts.detailed !== false && opts.h >= 7.2) {
      // Sculpted Arched or Stepped Masonry Rooftop Pediment Crown along the primary street parapet!
      const { nx, nz, rotY } = getFaceBasis(primaryFace);
      const halfDepth = primaryFace === 'north' || primaryFace === 'south' ? opts.d / 2 : opts.w / 2;
      const faceLen = primaryFace === 'north' || primaryFace === 'south' ? opts.w : opts.d;
      const pediment = buildRoofPedimentCrown({
        width: Math.min(faceLen * 0.54, 8.6),
        wallMat,
        stoneMat: trimConcreteMat,
        arched: hash % 2 === 0,
      });
      pediment.position.set(nx * (halfDepth + 0.14), opts.h + 0.94, nz * (halfDepth + 0.14));
      pediment.rotation.y = rotY;
      group.add(pediment);
    }

    // 3D iron fire-escape balconies + diagonal ladder on mid-rise blocks
    if (opts.detailed !== false && opts.h >= 10.5) {
      const balconySide = opts.x < 0 ? 1 : -1;
      for (const fy of [4.2, 7.8]) {
        if (fy + 1.5 > opts.h) continue;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 4.6), ironMat);
        deck.position.set(balconySide * (opts.w / 2 + 0.56), fy, 0);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 4.6), ironMat);
        rail.position.set(balconySide * (opts.w / 2 + 1.08), fy + 0.45, 0);
        group.add(deck, rail);
      }
      if (9.3 <= opts.h) {
        const stair = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.45), ironMat);
        stair.position.set(balconySide * (opts.w / 2 + 0.62), 6.0, 0);
        stair.rotation.x = 0.56;
        group.add(stair);
      }
    }

    // Storefront Sign + 3D Sloped Awning + Lit Glass Windows
    if (opts.signTex && opts.signFace) {
      const signMat = new THREE.MeshBasicMaterial({ map: opts.signTex });
      const awningColor =
        opts.gang === 'eastside'
          ? 0x7f1d1d
          : opts.gang === 'westend'
          ? 0x581c87
          : opts.gang === 'edgewood'
          ? 0x14532d
          : 0x854d0e;
      const awningMat = new THREE.MeshStandardMaterial({
        color: awningColor,
        roughness: 0.65,
        metalness: 0.15,
      });
      const signW = Math.min(opts.w, opts.d) * 0.78;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(signW, 1.9, 0.26), signMat);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.8, 0.16, 2.2), awningMat);
      const glassFront = new THREE.Mesh(new THREE.BoxGeometry(signW - 0.6, 2.75, 0.14), storeGlassMat);

      if (opts.signFace === 'east') {
        sign.rotation.y = Math.PI / 2;
        sign.position.set(opts.w / 2 + 0.18, 4.45, 0);
        awning.rotation.y = Math.PI / 2;
        awning.rotation.x = 0.2;
        awning.position.set(opts.w / 2 + 0.95, 3.25, 0);
        glassFront.rotation.y = Math.PI / 2;
        glassFront.position.set(opts.w / 2 + 0.08, 1.65, 0);
      } else if (opts.signFace === 'west') {
        sign.rotation.y = -Math.PI / 2;
        sign.position.set(-opts.w / 2 - 0.18, 4.45, 0);
        awning.rotation.y = -Math.PI / 2;
        awning.rotation.x = 0.2;
        awning.position.set(-opts.w / 2 - 0.95, 3.25, 0);
        glassFront.rotation.y = -Math.PI / 2;
        glassFront.position.set(-opts.w / 2 - 0.08, 1.65, 0);
      } else if (opts.signFace === 'south') {
        sign.position.set(0, 4.45, opts.d / 2 + 0.18);
        awning.rotation.x = 0.2;
        awning.position.set(0, 3.25, opts.d / 2 + 0.95);
        glassFront.position.set(0, 1.65, opts.d / 2 + 0.08);
      } else {
        sign.rotation.y = Math.PI;
        sign.position.set(0, 4.45, -opts.d / 2 - 0.18);
        awning.rotation.y = Math.PI;
        awning.rotation.x = 0.2;
        awning.position.set(0, 3.25, -opts.d / 2 - 0.95);
        glassFront.rotation.y = Math.PI;
        glassFront.position.set(0, 1.65, -opts.d / 2 - 0.08);
      }
      group.add(sign, awning, glassFront);
    }

    if (opts.muralTex && opts.muralFace) {
      const muralMat = new THREE.MeshStandardMaterial({
        map: opts.muralTex,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 4.2), muralMat);
      if (opts.muralFace === 'east') {
        mural.rotation.y = Math.PI / 2;
        mural.position.set(opts.w / 2 + 0.08, 3.1, 0);
      } else if (opts.muralFace === 'west') {
        mural.rotation.y = -Math.PI / 2;
        mural.position.set(-opts.w / 2 - 0.08, 3.1, 0);
      } else if (opts.muralFace === 'south') {
        mural.position.set(0, 3.1, opts.d / 2 + 0.08);
      } else {
        mural.rotation.y = Math.PI;
        mural.position.set(0, 3.1, -opts.d / 2 - 0.08);
      }
      group.add(mural);
    }

    // Corrugated Skull & Crown Graffiti Roll-Up Garage Shutter + Warm Amber Bulkhead Sconce (Image 1!)
    if (opts.shutterFace) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.14), shutterGraffitiMat);
      const sconce = buildWallBulkheadLight(textures.glowHalo);
      if (opts.shutterFace === 'east') {
        shutter.rotation.y = Math.PI / 2;
        shutter.position.set(opts.w / 2 + 0.08, 2.0, 0);
        sconce.rotation.y = Math.PI / 2;
        sconce.position.set(opts.w / 2 + 0.18, 4.3, 0);
      } else if (opts.shutterFace === 'west') {
        shutter.rotation.y = -Math.PI / 2;
        shutter.position.set(-opts.w / 2 - 0.08, 2.0, 0);
        sconce.rotation.y = -Math.PI / 2;
        sconce.position.set(-opts.w / 2 - 0.18, 4.3, 0);
      } else if (opts.shutterFace === 'south') {
        shutter.position.set(0, 2.0, opts.d / 2 + 0.08);
        sconce.position.set(0, 4.3, opts.d / 2 + 0.18);
      } else {
        shutter.rotation.y = Math.PI;
        shutter.position.set(0, 2.0, -opts.d / 2 - 0.08);
        sconce.rotation.y = Math.PI;
        sconce.position.set(0, 4.3, -opts.d / 2 - 0.18);
      }
      group.add(shutter, sconce);
    }

    scene.add(group);
    registerBox(body, opts.x, opts.h / 2, opts.z, opts.w, opts.h, opts.d, true, opts.gang);
    activeBuildBaseY = null;
  };

  // =========================================================================
  // A. ORIGINAL MAIN BLOCKS (EXACT SAME CORE LAYOUT AT THE HEART OF THE CITY)
  // =========================================================================

  // --- CORE WEST: BOULDERCREST BLOCKS (EASTSIDE 4L MAIN BLOCK) ---
  // Note: Eastside Mart at (-26, -24) is built below as a fully enterable 3D walkable Bodega interior!
  addBuilding({ x: -51, z: -24, w: 18, h: 10.5, d: 16, facade: 'brick', gang: 'eastside', shutterFace: 'south' });
  addBuilding({
    x: -40, z: -48, w: 24, h: 9.5, d: 12, facade: 'brick', gang: 'eastside',
    muralTex: textures.muralEast, muralFace: 'south',
  });
  addBuilding({
    x: -94, z: -26, w: 18, h: 14, d: 14, facade: 'brick', gang: 'eastside',
    muralTex: textures.muralEast, muralFace: 'east', shutterFace: 'south',
  });
  addBuilding({ x: -121.5, z: -42, w: 16, h: 13, d: 20, facade: 'brick', gang: 'eastside' });
  addBuilding({
    x: -94, z: 26, w: 18, h: 13.5, d: 15, facade: 'brick', gang: 'eastside',
    muralTex: textures.muralEast, muralFace: 'east', shutterFace: 'north',
  });
  addBuilding({ x: -118, z: 44, w: 18, h: 12, d: 18, facade: 'brick', gang: 'eastside' });
  addBuilding({ x: -30, z: 48, w: 18, h: 9, d: 13, facade: 'brick', gang: 'eastside' });
  addBuilding({ x: -54, z: 46, w: 14, h: 10, d: 14, facade: 'brick', gang: 'eastside', shutterFace: 'north' });

  // Upgraded Eastside Streetball Court Complex (SW Inner Plaza at x:-34, z:22) — terrain conformed!
  const courtMat = new THREE.MeshStandardMaterial({
    map: textures.courtSurface,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.36,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const court = buildTerrainConformedPlane(18, 20, -34, 22, 0.195, courtMat, 0, 3.0);
  scene.add(court);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x22262c, metalness: 0.22, roughness: 0.84, envMapIntensity: 0.04 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.02 });
  const glassBackboardMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.72,
    metalness: 0.04,
    transparent: true,
    opacity: 0.48,
    clearcoat: 0,
    envMapIntensity: 0.04,
  });
  const boardBorderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.03 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.22, roughness: 0.78, envMapIntensity: 0.04 });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.88,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    wireframe: true,
  });

  for (const [hz, dir] of [[13.2, 1], [30.8, -1]] as [number, number][]) {
    const hoop = new THREE.Group();
    hoop.position.set(-34, 0.16, hz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.65, 0.22), poleMat);
    post.position.y = 1.825;
    post.castShadow = true;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.32), padMat);
    pad.position.y = 1.02;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.72), poleMat);
    arm.position.set(0, 3.35, dir * 0.32);
    const boardGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.07), glassBackboardMat);
    boardGlass.position.set(0, 3.45, dir * 0.62);
    // Crisp outer frame & red shooter's square
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 0.09), boardBorderMat);
    frameTop.position.set(0, 4.05, dir * 0.62);
    const frameBot = frameTop.clone();
    frameBot.position.y = 2.85;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.24, 0.09), boardBorderMat);
    frameL.position.set(-1.0, 3.45, dir * 0.62);
    const frameR = frameL.clone();
    frameR.position.x = 1.0;
    const shooterSq = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.09), rimMat);
    shooterSq.position.set(0, 3.24, dir * 0.62);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.08, dir * 0.96);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.48, 10, 3, true), netMat);
    net.position.set(0, 2.82, dir * 0.96);
    hoop.add(post, pad, arm, boardGlass, frameTop, frameBot, frameL, frameR, shooterSq, rim, net);
    scene.add(hoop);
    registerBox(hoop, -34, 1.9, hz, 0.4, 3.8, 0.4, false);
  }

  // Streetball Court Perimeter Chain-Link Fences (with wide open center entrances on both sides)
  const courtFenceMat = new THREE.MeshStandardMaterial({
    map: textures.chainLink,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.75,
  });
  for (const fx of [-43.2, -24.8]) {
    for (const fz of [15.4, 28.6]) {
      const fMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.4), courtFenceMat);
      fMesh.position.set(fx, 1.86, fz);
      fMesh.rotation.y = Math.PI / 2;
      scene.add(fMesh);
      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.6, 6), poleMat);
      topRail.rotation.x = Math.PI / 2;
      topRail.position.set(fx, 3.55, fz);
      scene.add(topRail);
      registerBox(fMesh, fx, 1.86, fz, 0.22, 3.4, 6.6, false);
    }
  }

  // 3-Tier Aluminum Spectator Bleachers along West Sideline of Streetball Court
  const bleacherMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.22, roughness: 0.78, envMapIntensity: 0.04 });
  const bleacherGroup = new THREE.Group();
  bleacherGroup.position.set(-45.1, 0.16, 22);
  for (let tier = 0; tier < 3; tier++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 9.6), bleacherMat);
    plank.position.set(-tier * 0.56, 0.45 + tier * 0.42, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bleacherGroup.add(plank);
  }
  for (const bz of [-4.2, 0, 4.2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 0.12), poleMat);
    frame.position.set(-0.56, 0.62, bz);
    bleacherGroup.add(frame);
  }
  scene.add(bleacherGroup);
  registerBox(bleacherGroup, -45.65, 0.85, 22, 1.9, 1.4, 9.8, false);
  coverSpots.push({ x: -44.2, z: 22, gangBias: 'eastside', role: 'block' });

  // 4 Tall Streetball Court LED Floodlight Towers + Court Banner Arch
  const floodLampMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffe8b8,
    emissiveIntensity: 0.65,
    roughness: 0.28,
  });
  floodLampMat.userData.emissiveScale = 0.85;
  emissiveMaterials.push(floodLampMat);
  for (const [lx, lz] of [[-43.2, 12.2], [-24.8, 12.2], [-43.2, 31.8], [-24.8, 31.8]]) {
    const towerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.6, 8), poleMat);
    towerPole.position.set(lx, 4.46, lz);
    towerPole.castShadow = true;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), poleMat);
    crossBar.position.set(lx, 8.65, lz);
    crossBar.rotation.y = Math.atan2(-34 - lx, 22 - lz);
    const lampFace = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.34, 0.22), floodLampMat);
    lampFace.position.set(lx, 8.55, lz);
    lampFace.rotation.y = crossBar.rotation.y;
    scene.add(towerPole, crossBar, lampFace);

    const haloMat = new THREE.SpriteMaterial({
      map: textures.glowHalo,
      color: 0xffe0a4,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(lx, 8.45, lz);
    halo.scale.set(3.0, 3.0, 1);
    halo.raycast = () => {};
    scene.add(halo);
    streetLightHalos.push(halo);
  }

  // Court Entrance Arch Banner ("BOULDERCREST COURTS")
  const courtBannerMat = new THREE.MeshStandardMaterial({
    map: textures.courtMuralBanner,
    emissive: 0xffffff,
    emissiveMap: textures.courtMuralBanner,
    emissiveIntensity: 0.28,
    roughness: 0.52,
  });
  courtBannerMat.userData.emissiveScale = 0.55;
  emissiveMaterials.push(courtBannerMat);
  const courtBanner = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.35, 0.22), courtBannerMat);
  courtBanner.position.set(-34, 4.4, 32.2);
  scene.add(courtBanner);
  for (const px of [-37.3, -30.7]) {
    const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 8), poleMat);
    bp.position.set(px, 2.46, 32.2);
    scene.add(bp);
    registerBox(bp, px, 2.4, 32.2, 0.35, 4.6, 0.35, false);
  }

  // --- CORE CENTER STRIP: WALK-IN ATL WINGS & CUTZ, ZONE 6 ARMORY & PEACHTREE CLINIC ---
  // Note: ATL Wings & Cutz (0, -80), Zone 6 Street Armory (-17.5, 80), Peachtree Street Clinic (+17.5, 80),
  // and Bankhead 24H Liquor (+26, +24) are built below as fully enterable 3D walkable commercial interiors!

  // --- CORE EAST: 3RD ST. & BANKHEAD AVE (3RD ST. SAINTS 60s MAIN BLOCK) ---
  addBuilding({ x: 51, z: 24, w: 18, h: 11.2, d: 16, facade: 'brick', gang: 'westend', shutterFace: 'north', neonSign: 'purple', neonFace: 'north' });
  addBuilding({
    x: 40, z: 48, w: 24, h: 11.5, d: 12, facade: 'stucco', gang: 'westend',
    muralTex: textures.muralWest, muralFace: 'north', waterTower: true,
  });
  // Mid-rise brick skyline directly behind the Stilwater Chinatown Arched-Wall Garden Plaza (matching reference skyline!)
  addBuilding({
    x: 30, z: -48, w: 18, h: 13.5, d: 13, facade: 'brick', gang: 'westend',
    neonSign: 'blue', neonFace: 'south', waterTower: true,
  });
  addBuilding({
    x: 54, z: -44, w: 16, h: 15.2, d: 15, facade: 'brick', gang: 'westend', shutterFace: 'south',
    neonSign: 'orange', neonFace: 'south', waterTower: true,
  });
  addBuilding({
    x: 94, z: -26, w: 18, h: 14.5, d: 15, facade: 'brick', gang: 'westend',
    muralTex: textures.muralWest, muralFace: 'west', shutterFace: 'south', neonSign: 'orange', neonFace: 'west',
  });
  addBuilding({ x: 118, z: -44, w: 18, h: 13.8, d: 18, facade: 'stucco', gang: 'westend' });
  addBuilding({
    x: 94, z: 26, w: 18, h: 13.5, d: 14, facade: 'stucco', gang: 'westend',
    muralTex: textures.muralWest, muralFace: 'west', shutterFace: 'north', neonSign: 'purple', neonFace: 'west',
  });
  addBuilding({ x: 121.5, z: 42, w: 16, h: 12.5, d: 20, facade: 'stucco', gang: 'westend' });

  // =========================================================================
  // A2. AUTHENTIC ATLANTA RESIDENTIAL TRENCHES CORRIDORS (Z = +62 & Z = -62!)
  // Wood-siding gable houses + green front lawns + vaultable black wrought-iron
  // picket fences + lush dark-green concealment bushes + side-yard hiding cuts!
  // =========================================================================
  const housePalette = [0xe4e2dc, 0xcfd3d8, 0xd9cfc0, 0xc3cabf, 0xd4c7b4, 0xb8c2cc];
  const residentialLawnMat = new THREE.MeshStandardMaterial({
    map: textures.grassTurf,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0x5c7c40,
    roughness: 0.95,
    metalness: 0.01,
    envMapIntensity: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const addResidentialRowBlock = (opts: {
    houseXs: number[];
    houseZ: number;
    fenceZ: number;
    faceSouth: boolean; // true = faces +Z (north side of street), false = faces -Z (south side of street)
    gang: GangId;
    seedBase: number;
  }) => {
    const dir = opts.faceSouth ? 1 : -1;
    const rotY = opts.faceSouth ? 0 : Math.PI;
    const minX = Math.min(...opts.houseXs) - 5.8;
    const maxX = Math.max(...opts.houseXs) + 5.8;
    const lawnSpanX = maxX - minX;
    const lawnCenterX = (minX + maxX) / 2;
    const lawnDepth = Math.abs(opts.houseZ - opts.fenceZ) + 12.2;
    const lawnCenterZ = (opts.houseZ + opts.fenceZ) / 2 - dir * 3.5;

    // Lush suburban grass lawn conformed onto rolling Piedmont hillside cleanly above sidewalk (0.16)
    const lawn = buildTerrainConformedPlane(lawnSpanX, lawnDepth, lawnCenterX, lawnCenterZ, 0.19, residentialLawnMat, 0, 3.5);
    scene.add(lawn);

    opts.houseXs.forEach((hx, idx) => {
      const s = opts.seedBase + idx * 17;
      const stories: 1 | 2 = (s % 3 === 0) ? 1 : 2;
      const hw = 9.4 + (s % 3) * 0.6;
      const hd = 11.2 + ((s + 1) % 2) * 1.1;
      const built = buildSidingGableHouse({
        x: hx,
        z: opts.houseZ,
        rotY,
        sidingTex: textures.woodSiding,
        sidingNormal: textures.woodSidingNormal,
        sidingTint: housePalette[s % housePalette.length],
        stories,
        width: hw,
        depth: hd,
      });
      built.group.userData.needsFoundationSkirt = true;
      built.group.userData.foundationFootprint = { x: hx, z: opts.houseZ, w: hw, d: hd };
      scene.add(built.group);
      registerBox(built.group, hx, built.h / 2, opts.houseZ, hw, built.h, hd, true, opts.gang);

      // Vaultable black wrought-iron picket fence lining the front yard along the sidewalk!
      const fenceLen = 13.4;
      const fence = buildWroughtIronFenceRun({
        length: fenceLen,
        height: 1.22,
        withGateGap: idx % 2 === 1,
      });
      fence.position.set(hx, 0.16, opts.fenceZ);
      scene.add(fence);
      if (idx % 2 === 1) {
        // Two fence halves around front walkway gate (both vaultable!)
        const halfSeg = (fenceLen - 2.3) / 2;
        registerBox(fence, hx - (1.15 + halfSeg / 2), 0.77, opts.fenceZ, halfSeg, 1.22, 0.24, false, undefined, true);
        registerBox(fence, hx + (1.15 + halfSeg / 2), 0.77, opts.fenceZ, halfSeg, 1.22, 0.24, false, undefined, true);
      } else {
        registerBox(fence, hx, 0.77, opts.fenceZ, fenceLen, 1.22, 0.24, false, undefined, true);
      }

      // Dense lush green front-yard bushes right behind the black wrought-iron fence!
      for (const bOff of [-3.6, 3.6]) {
        const bx = hx + bOff;
        const bz = opts.fenceZ - dir * 1.55;
        const bush = buildLushBushCluster({ seed: s + Math.round(bOff * 3), width: 3.8, depth: 2.1, height: 1.48 });
        bush.position.set(bx, 0.16, bz);
        scene.add(bush);
        bushZones.push({ x: bx, z: bz, r: 2.25 });
      }

      // Lush walk-through hiding bushes nestled in the narrow side-yard alley between adjacent houses!
      if (idx < opts.houseXs.length - 1) {
        const midX = (hx + opts.houseXs[idx + 1]) / 2;
        const alleyZ = opts.houseZ + dir * 2.2;
        const alleyBush = buildLushBushCluster({ seed: s + 71, width: 3.2, depth: 3.6, height: 1.65 });
        alleyBush.position.set(midX, 0.16, alleyZ);
        scene.add(alleyBush);
        bushZones.push({ x: midX, z: alleyZ, r: 2.4 });
        coverSpots.push({ x: midX, z: alleyZ, gangBias: opts.gang, role: 'cut' });
      }

      // Tall lush overhanging Atlanta oak tree in alternating yards
      if (idx % 2 === 0) {
        const tx = hx + (idx % 4 === 0 ? -5.1 : 5.1);
        const tz = opts.fenceZ - dir * 2.6;
        const tree = buildUrbanTree(s + 31, textures.barkTex, textures.barkNormal);
        tree.position.set(tx, 0.16, tz);
        const sc = 1.02 + (idx % 3) * 0.12;
        tree.scale.set(sc, sc, sc);
        scene.add(tree);
      }
    });
  };

  // South Residential Trenches Avenue (Z = +62) — South side houses (facing North toward Z = +62)
  addResidentialRowBlock({
    houseXs: [30, 44, 58],
    houseZ: 84,
    fenceZ: 70.6,
    faceSouth: false,
    gang: 'westend',
    seedBase: 101,
  });
  addResidentialRowBlock({
    houseXs: [86, 100, 114, 128],
    houseZ: 84,
    fenceZ: 70.6,
    faceSouth: false,
    gang: 'westend',
    seedBase: 207,
  });
  addResidentialRowBlock({
    houseXs: [-30, -44, -58],
    houseZ: 84,
    fenceZ: 70.6,
    faceSouth: false,
    gang: 'eastside',
    seedBase: 311,
  });
  addResidentialRowBlock({
    houseXs: [-86, -100, -114, -128],
    houseZ: 84,
    fenceZ: 70.6,
    faceSouth: false,
    gang: 'eastside',
    seedBase: 419,
  });

  // North Residential Trenches Avenue (Z = -62) — North side houses (facing South toward Z = -62)
  addResidentialRowBlock({
    houseXs: [30, 44, 58],
    houseZ: -84,
    fenceZ: -70.6,
    faceSouth: true,
    gang: 'westend',
    seedBase: 523,
  });
  addResidentialRowBlock({
    houseXs: [86, 100, 114, 128],
    houseZ: -84,
    fenceZ: -70.6,
    faceSouth: true,
    gang: 'westend',
    seedBase: 631,
  });
  addResidentialRowBlock({
    houseXs: [-30, -44, -58],
    houseZ: -84,
    fenceZ: -70.6,
    faceSouth: true,
    gang: 'eastside',
    seedBase: 743,
  });
  addResidentialRowBlock({
    houseXs: [-86, -100, -114, -128],
    houseZ: -84,
    fenceZ: -70.6,
    faceSouth: true,
    gang: 'eastside',
    seedBase: 857,
  });

  // Front-yard vaultable wrought-iron fences + dense bushes along the OPPOSITE sides of Z = +62 & Z = -62
  // so both sides of the residential trenches corridor feel rich, leafy, and dive-vaultable!
  for (const [fx, fz, flen] of [
    [38, 55.6, 26], [108, 55.6, 46], [-38, 55.6, 26], [-108, 55.6, 46],
    [38, -55.6, 26], [108, -55.6, 46], [-38, -55.6, 26], [-108, -55.6, 46],
  ] as [number, number, number][]) {
    const fRun = buildWroughtIronFenceRun({ length: flen, height: 1.22, withGateGap: true });
    fRun.position.set(fx, 0.16, fz);
    scene.add(fRun);
    const halfSeg = (flen - 2.3) / 2;
    registerBox(fRun, fx - (1.15 + halfSeg / 2), 0.77, fz, halfSeg, 1.22, 0.24, false, undefined, true);
    registerBox(fRun, fx + (1.15 + halfSeg / 2), 0.77, fz, halfSeg, 1.22, 0.24, false, undefined, true);

    const bDir = fz > 0 ? -1 : 1;
    for (let bx = fx - flen * 0.36; bx <= fx + flen * 0.36; bx += 7.5) {
      if (Math.abs(bx - fx) < 2.2) continue;
      const bz = fz + bDir * 1.45;
      const b = buildLushBushCluster({ seed: Math.abs(Math.round(bx * 7 + fz * 11)), width: 3.6, depth: 2.0, height: 1.42 });
      b.position.set(bx, 0.16, bz);
      scene.add(b);
      bushZones.push({ x: bx, z: bz, r: 2.15 });
    }
  }

  // =========================================================================
  // B. EXPANDED BIG-CITY DISTRICTS SURROUNDING THE MAIN BLOCKS
  // =========================================================================

  // --- NORTH CITY: EDGEWOOD MIDTOWN PLAZA (Z = -126..-164) ---
  addBuilding({
    x: -24, z: -134, w: 18, h: 8.5, d: 16, facade: 'brick', gang: 'edgewood',
    signTex: textures.signEastBodega, signFace: 'south',
  });
  addBuilding({ x: -50, z: -152, w: 22, h: 18, d: 18, facade: 'concrete', gang: 'edgewood', shutterFace: 'south' });
  addBuilding({ x: 26, z: -134, w: 20, h: 16, d: 16, facade: 'concrete', gang: 'edgewood' });
  addBuilding({ x: 52, z: -161.5, w: 20, h: 21, d: 15, facade: 'brick', gang: 'edgewood' });
  addBuilding({ x: -96, z: -136, w: 22, h: 15, d: 18, facade: 'brick', gang: 'edgewood', detailed: false });
  addBuilding({ x: -122, z: -156, w: 20, h: 13, d: 16, facade: 'concrete', detailed: false });
  addBuilding({ x: 96, z: -136, w: 22, h: 17, d: 18, facade: 'stucco', gang: 'edgewood', detailed: false });
  addBuilding({ x: 122, z: -156, w: 20, h: 14, d: 16, facade: 'concrete', detailed: false });

  // --- SOUTH CITY: OLD NAT'L STRIP & MECHANICSVILLE WAREHOUSES (Z = +126..+164) ---
  addBuilding({
    x: 24, z: 134, w: 18, h: 8.2, d: 16, facade: 'concrete', gang: 'oldnatl',
    signTex: textures.signWestLiquor, signFace: 'north',
  });
  addBuilding({ x: -26, z: 136, w: 20, h: 11, d: 16, facade: 'brick', gang: 'oldnatl', shutterFace: 'north' });
  addBuilding({ x: -50, z: 161.5, w: 24, h: 12, d: 14, facade: 'concrete', gang: 'oldnatl', detailed: false });
  addBuilding({ x: 52, z: 154, w: 22, h: 14, d: 16, facade: 'brick', gang: 'oldnatl', detailed: false });
  addBuilding({ x: -98, z: 138, w: 26, h: 10, d: 18, facade: 'concrete', gang: 'oldnatl', detailed: false });
  addBuilding({ x: -124, z: 158, w: 20, h: 9, d: 14, facade: 'brick', detailed: false });
  addBuilding({ x: 98, z: 138, w: 26, h: 11, d: 18, facade: 'stucco', gang: 'oldnatl', detailed: false });
  addBuilding({ x: 124, z: 158, w: 20, h: 10, d: 14, facade: 'concrete', detailed: false });

  // --- FAR WEST KIRKWOOD & FAR EAST WEST LAKE RESIDENTIAL PORCH HOUSES (Image 4!) ---
  const porchHouseSpecs: {
    x: number;
    z: number;
    rotY: number;
    tint: number;
    gang: GangId;
  }[] = [
    // Far West Kirkwood Porch Houses facing East toward Moreland Ave
    { x: -169, z: -26, rotY: Math.PI / 2, tint: 0xd8d0c4, gang: 'eastside' },
    { x: -169, z: 26, rotY: Math.PI / 2, tint: 0xc2ccd4, gang: 'eastside' },
    { x: -175, z: -84, rotY: Math.PI / 2, tint: 0xd9cbb8, gang: 'eastside' },
    // Far East West Lake Porch Houses facing West toward Hollowell Pkwy (across from Saints Purple Hummer!)
    { x: 169, z: -26, rotY: -Math.PI / 2, tint: 0xdcd4c6, gang: 'westend' },
    { x: 169, z: 26, rotY: -Math.PI / 2, tint: 0xc6cfd6, gang: 'westend' },
    { x: 175, z: 84, rotY: -Math.PI / 2, tint: 0xd4c8bc, gang: 'westend' },
  ];

  for (const ph of porchHouseSpecs) {
    const built = buildPorchHouse({
      x: ph.x,
      z: ph.z,
      rotY: ph.rotY,
      sidingTex: textures.woodSiding,
      sidingNormal: textures.woodSidingNormal,
      sidingTint: ph.tint,
    });
    const rotated = Math.abs(Math.sin(ph.rotY)) > 0.7;
    built.group.userData.needsFoundationSkirt = true;
    built.group.userData.foundationFootprint = {
      x: ph.x,
      z: ph.z,
      w: rotated ? built.d : built.w,
      d: rotated ? built.w : built.d,
    };
    scene.add(built.group);
    registerBox(
      built.group,
      ph.x,
      built.h / 2,
      ph.z,
      rotated ? built.d : built.w,
      built.h,
      rotated ? built.w : built.d,
      true,
      ph.gang
    );
  }

  // Remaining Far West & Far East background apartments
  addBuilding({ x: -198, z: -44, w: 18, h: 11, d: 18, facade: 'concrete', detailed: false });
  addBuilding({ x: -198, z: 44, w: 18, h: 13, d: 18, facade: 'brick', detailed: false });
  addBuilding({ x: -178, z: 84, w: 24, h: 10, d: 16, facade: 'brick', detailed: false });
  addBuilding({ x: -180, z: -144, w: 26, h: 16, d: 22, facade: 'concrete', detailed: false });
  addBuilding({ x: -180, z: 144, w: 26, h: 12, d: 22, facade: 'brick', detailed: false });

  addBuilding({ x: 198, z: -44, w: 18, h: 13, d: 18, facade: 'concrete', detailed: false });
  addBuilding({ x: 198, z: 44, w: 18, h: 12, d: 18, facade: 'stucco', detailed: false });
  addBuilding({ x: 178, z: -84, w: 24, h: 11, d: 16, facade: 'concrete', detailed: false });
  addBuilding({ x: 180, z: -144, w: 26, h: 18, d: 22, facade: 'concrete', detailed: false });
  addBuilding({ x: 180, z: 144, w: 26, h: 13, d: 22, facade: 'stucco', detailed: false });

  // =========================================================================
  // C. AAA GROVE STREET GANG TURFS & WALKABLE TRAP HOUSE [MLO] INTERIORS
  //    Heavily modeled after Reference Images 3, 4, 5 & 6!
  // =========================================================================
  const hideouts: HideoutLocation[] = [];
  const hideoutStores: StoreLocation[] = [];
  const hoodDogs: { rig: HoodDogRig; phase: number; baseHeadY: number }[] = [];

  // Shared AAA interior & bungalow architectural materials (heavily weathered & lived-in!)
  const interiorWoodFloorMat = new THREE.MeshStandardMaterial({
    map: textures.weatheredWoodPlanks,
    normalMap: textures.weatheredWoodPlanksNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.weatheredWoodPlanksRoughness,
    roughness: 0.86,
    metalness: 0.06,
    envMapIntensity: 0.45,
  });
  const vintageWallpaperMat = new THREE.MeshStandardMaterial({
    map: textures.vintageWallpaper,
    normalMap: textures.vintageWallpaperNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.28,
  });
  const interiorCeilingMat = new THREE.MeshStandardMaterial({
    map: textures.dirtyCeilingTex,
    normalMap: textures.dirtyCeilingNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.2,
  });
  const darkDirtyCeilingMat = new THREE.MeshStandardMaterial({
    color: 0x6f6e6b,
    map: textures.dirtyCeilingTex,
    normalMap: textures.dirtyCeilingNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.95,
    metalness: 0.04,
    envMapIntensity: 0.2,
  });
  const dirtyPlasterMat = new THREE.MeshStandardMaterial({
    map: textures.dirtyPlasterWall,
    normalMap: textures.dirtyPlasterNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.28,
  });
  const grimyIndustrialMat = new THREE.MeshStandardMaterial({
    map: textures.grimyIndustrialWall,
    normalMap: textures.grimyIndustrialNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.88,
    metalness: 0.14,
    envMapIntensity: 0.35,
  });
  const grimyConcreteFloorMat = new THREE.MeshStandardMaterial({
    map: textures.grimyConcreteFloor,
    normalMap: textures.grimyConcreteFloorNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.86,
    metalness: 0.06,
    envMapIntensity: 0.38,
  });
  const stainedTileFloorMat = new THREE.MeshStandardMaterial({
    map: textures.stainedTileFloor,
    normalMap: textures.stainedTileFloorNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.72,
    metalness: 0.05,
    envMapIntensity: 0.42,
  });
  const dirtyBrickExtMat = new THREE.MeshStandardMaterial({
    map: textures.dirtyBrickExterior,
    normalMap: textures.dirtyBrickExteriorNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.dirtyBrickExteriorRoughness,
    roughness: 0.94,
    metalness: 0.02,
  });
  const dirtyRugMat = new THREE.MeshStandardMaterial({
    map: textures.dirtyRugTex,
    roughness: 0.96,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const wallDamageDecalMat = new THREE.MeshStandardMaterial({
    map: textures.wallDamageDecalTex,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const floorGrimeDecalMat = new THREE.MeshStandardMaterial({
    map: textures.floorGrimeDecalTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.55,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const skullShutterMat = new THREE.MeshStandardMaterial({
    map: textures.shutterGraffiti,
    normalMap: textures.shutterNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.68,
    metalness: 0.36,
  });
  const whiteWoodTrimMat = new THREE.MeshStandardMaterial({
    color: 0xdedbd2,
    roughness: 0.76,
    metalness: 0.04,
  });
  const wroughtIronBarMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.52,
    metalness: 0.72,
  });
  const mahoganyDoorMat = new THREE.MeshStandardMaterial({
    color: 0x2b1d15,
    map: textures.woodGrain,
    roughness: 0.66,
    metalness: 0.06,
  });
  const lightWoodTableMat = new THREE.MeshStandardMaterial({
    color: 0xc2a178,
    map: textures.woodGrain,
    roughness: 0.68,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x2e2119,
    roughness: 0.7,
    metalness: 0.06,
  });
  const sageCabinetMat = new THREE.MeshStandardMaterial({
    color: 0xb7bba8,
    roughness: 0.72,
    metalness: 0.05,
  });
  const stoveEnamelMat = new THREE.MeshStandardMaterial({
    color: 0xe6e3da,
    roughness: 0.36,
    metalness: 0.14,
  });
  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xb8c0c8,
    roughness: 0.32,
    metalness: 0.84,
  });
  const kitchenTowelMat = new THREE.MeshStandardMaterial({
    color: 0x2d5a3b,
    roughness: 0.92,
    metalness: 0.02,
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0xc4b9a3,
    roughness: 0.94,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  const ammoCrateMat = new THREE.MeshStandardMaterial({
    map: textures.ammoCrateTex,
    roughness: 0.68,
    metalness: 0.34,
  });
  const ammoCrateLidMat = new THREE.MeshStandardMaterial({
    color: 0x3b4330,
    roughness: 0.72,
    metalness: 0.32,
  });
  const pizzaBoxMat = new THREE.MeshStandardMaterial({
    map: textures.pizzaBoxTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: 0xc9b89c,
    roughness: 0.92,
  });
  const trashBagMat = new THREE.MeshPhysicalMaterial({
    color: 0x15171b,
    roughness: 0.36,
    metalness: 0.08,
    clearcoat: 0.34,
    clearcoatRoughness: 0.32,
  });
  const cinderBlockMat = new THREE.MeshStandardMaterial({
    map: textures.cinderBlockWall,
    normalMap: textures.cinderBlockNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.93,
    metalness: 0.02,
  });
  const graffitiGarageMat = new THREE.MeshStandardMaterial({
    map: textures.graffitiGarageDoor,
    roughness: 0.68,
    metalness: 0.32,
  });
  const shingleRoofMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.92,
    metalness: 0.04,
  });
  registerSnowSurface(shingleRoofMat, 0.86);
  registerSnowSurface(cinderBlockMat, 0.38);

  const steelSafeMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f38,
    metalness: 0.76,
    roughness: 0.38,
  });
  const cashGreenMat = new THREE.MeshStandardMaterial({ color: 0x2d7a47, roughness: 0.72 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9e5334, roughness: 0.86 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x3a5f32, roughness: 0.84 });
  const bulbGlassMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3 });
  const hoopOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xd9480f,
    roughness: 0.45,
    metalness: 0.45,
  });

  // Shared procedural textures for reference-grade armory wood planks, grey slatwall & black diamond wire-mesh cages
  const makeWireMeshTex = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.94)';
    ctx.lineWidth = 4;
    const step = 32;
    for (let i = -128; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 128, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const makePinePlankTex = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c8a378';
    ctx.fillRect(0, 0, 256, 256);
    const plankCount = 8;
    const ph = 256 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const y = i * ph;
      const shade = ((i * 37) % 19) - 9;
      ctx.fillStyle = `rgb(${202 + shade}, ${164 + shade}, ${120 + shade})`;
      ctx.fillRect(0, y + 1, 256, ph - 2);
      // Horizontal wood grain streaks
      ctx.strokeStyle = 'rgba(118, 82, 46, 0.22)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 5; g++) {
        const gy = y + 4 + g * ((ph - 8) / 4);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(80, gy + ((i + g) % 3) - 1, 175, gy - ((i + g) % 2), 256, gy);
        ctx.stroke();
      }
      // Subtle knot
      const kx = ((i * 73 + 42) % 210) + 22;
      ctx.fillStyle = 'rgba(92, 60, 32, 0.36)';
      ctx.beginPath();
      ctx.ellipse(kx, y + ph * 0.52, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Plank seam
      ctx.fillStyle = 'rgba(72, 48, 26, 0.55)';
      ctx.fillRect(0, y, 256, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const makeSlatwallTex = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#5e656f';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 22) {
      ctx.fillStyle = '#707782';
      ctx.fillRect(0, y, 256, 15);
      ctx.fillStyle = '#252930';
      ctx.fillRect(0, y + 15, 256, 5);
      ctx.fillStyle = '#8b939f';
      ctx.fillRect(0, y + 20, 256, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const wireMeshCageMat = new THREE.MeshStandardMaterial({
    map: makeWireMeshTex(),
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    color: 0x1a1e24,
    roughness: 0.52,
    metalness: 0.65,
  });
  const pinePlankWallMat = new THREE.MeshStandardMaterial({
    map: makePinePlankTex(),
    roughness: 0.78,
    metalness: 0.03,
  });
  const slatwallMat = new THREE.MeshStandardMaterial({
    map: makeSlatwallTex(),
    roughness: 0.62,
    metalness: 0.28,
  });
  const terracottaRoofMat = new THREE.MeshStandardMaterial({
    color: 0x9b4d34,
    roughness: 0.84,
    metalness: 0.04,
  });
  const corrugatedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b424d,
    roughness: 0.56,
    metalness: 0.62,
    normalMap: textures.metalNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const acousticFoamMat = new THREE.MeshStandardMaterial({
    color: 0x1d2028,
    roughness: 0.96,
    metalness: 0.02,
  });
  const gymRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e22,
    roughness: 0.92,
    metalness: 0.04,
  });
  const feltGreenMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.9,
    metalness: 0.02,
  });
  const shopArmoryFloorMat = new THREE.MeshStandardMaterial({
    color: 0x5c6066,
    map: textures.asphalt,
    roughness: 0.84,
    metalness: 0.06,
  });
  const shopGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad8f5,
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.34,
    clearcoat: 0.65,
  });
  registerSnowSurface(terracottaRoofMat, 0.78);
  registerSnowSurface(corrugatedSteelMat, 0.76);

  // Reusable Black Steel Wire-Mesh Security Storage Cage (inspired by reference image armory!)
  const buildWireSecurityCage = (
    parent: THREE.Object3D,
    cx: number,
    cy: number,
    cz: number,
    cw: number,
    ch: number,
    cd: number,
    openFace: 'front' | 'left' | 'right' = 'front'
  ) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const frameMat = wroughtIronBarMat;
    const postR = 0.045;
    // 4 corner posts + top/bottom perimeter rails
    for (const sx of [-cw / 2, cw / 2]) {
      for (const sz of [-cd / 2, cd / 2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(postR * 2, ch, postR * 2), frameMat);
        post.position.set(sx, ch / 2, sz);
        post.castShadow = true;
        cg.add(post);
      }
    }
    for (const ry of [0.05, ch * 0.5, ch - 0.05]) {
      for (const sz of [-cd / 2, cd / 2]) {
        const railX = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.06, 0.06), frameMat);
        railX.position.set(0, ry, sz);
        cg.add(railX);
      }
      for (const sx of [-cw / 2, cw / 2]) {
        const railZ = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, cd), frameMat);
        railZ.position.set(sx, ry, 0);
        cg.add(railZ);
      }
    }
    // Diamond wire mesh panels on closed sides
    const addMeshPanel = (px: number, py: number, pz: number, pw: number, ph: number, rotY: number) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), wireMeshCageMat);
      panel.position.set(px, py, pz);
      panel.rotation.y = rotY;
      cg.add(panel);
    };
    addMeshPanel(0, ch / 2, -cd / 2, cw, ch, 0);
    if (openFace !== 'front') {
      addMeshPanel(0, ch / 2, cd / 2, cw, ch, 0);
    } else {
      // Half-ajar hinged wire gate on front face
      addMeshPanel(-cw * 0.25, ch / 2, cd / 2, cw * 0.5, ch, 0);
      const ajarGate = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.46, ch - 0.1), wireMeshCageMat);
      ajarGate.position.set(cw * 0.36, ch / 2, cd / 2 + 0.34);
      ajarGate.rotation.y = -0.95;
      cg.add(ajarGate);
    }
    if (openFace !== 'left') addMeshPanel(-cw / 2, ch / 2, 0, cd, ch, Math.PI / 2);
    if (openFace !== 'right') addMeshPanel(cw / 2, ch / 2, 0, cd, ch, Math.PI / 2);

    // Internal steel storage rack + blue & black tactical gear cases inside cage (reference image detail!)
    const blueCaseMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.15 });
    const darkCaseMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.65, metalness: 0.28 });
    for (let s = 0; s < 3; s++) {
      const sy = 0.42 + s * 0.66;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.24, 0.05, cd - 0.36), frameMat);
      shelf.position.set(0, sy, -0.06);
      cg.add(shelf);
      const box1 = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.55, cw * 0.28), 0.32, Math.min(0.42, cd * 0.42)),
        s === 1 ? blueCaseMat : darkCaseMat
      );
      box1.position.set(-cw * 0.22, sy + 0.19, -0.06);
      const box2 = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.58, cw * 0.3), 0.28, Math.min(0.42, cd * 0.42)),
        s === 0 ? ammoCrateLidMat : darkCaseMat
      );
      box2.position.set(cw * 0.2, sy + 0.17, -0.06);
      cg.add(box1, box2);
    }
    parent.add(cg);
    return cg;
  };

  // Authentic weathered exterior tints matching past reference turfs (Image 4 Grove St. blue-grey stucco + gritty projects brick!)
  const bungalowTintByGang: Record<GangId, number> = {
    eastside: 0xd0b8b0, // Soot-stained Eastside projects red brick
    westend: 0x9eb2ba,  // Weathered Grove Street blue-grey bungalow stucco (Image 4!)
    edgewood: 0x9aa2a8, // Raw grimy industrial warehouse concrete
    oldnatl: 0xa49e93,  // Damp weathered Southside cinder-block bunker
  };

  const addGangHideout = (opts: {
    id: string;
    gang: GangId;
    name: string;
    subtitle: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    doorFace: 'east' | 'west' | 'south' | 'north';
    facade: 'brick' | 'stucco' | 'concrete';
    signTex: THREE.Texture;
    muralTex: THREE.Texture;
  }) => {
    const gangCfg = GANGS[opts.gang];
    activeBuildBaseY = getCityElevation(opts.x, opts.z);
    const h = opts.h;
    const t = 0.44; // Solid structural exterior wall thickness
    const pt = 0.24; // Real interior partition wall thickness
    const frontDoorW = opts.gang === 'edgewood' ? 3.8 : opts.gang === 'westend' ? 3.5 : 3.2;
    const frontDoorH = opts.gang === 'edgewood' ? 3.35 : 3.05;
    const rearDoorW = 2.8;
    const rearDoorH = 2.95;
    const intDoorW = 2.4;
    const intDoorH = 2.88;

    const doorsOnX = opts.doorFace === 'east' || opts.doorFace === 'west';
    // Unified compound local axes: +Z = front porch entrance, -Z = rear alley exit, -X = left wing, +X = right wing
    const spanX = doorsOnX ? opts.d : opts.w;
    const spanZ = doorsOnX ? opts.w : opts.d;
    const halfX = spanX / 2;
    const halfZ = spanZ / 2;
    const innerHalfX = halfX - t;
    const innerHalfZ = halfZ - t;

    const frontRotY =
      opts.doorFace === 'east'
        ? Math.PI / 2
        : opts.doorFace === 'west'
        ? -Math.PI / 2
        : opts.doorFace === 'south'
        ? 0
        : Math.PI;
    const cosR = Math.round(Math.cos(frontRotY));
    const sinR = Math.round(Math.sin(frontRotY));
    const toWorldXZ = (lx: number, lz: number) => ({
      x: opts.x + lx * cosR + lz * sinR,
      z: opts.z - lx * sinR + lz * cosR,
    });

    const compoundGroup = new THREE.Group();
    compoundGroup.position.set(opts.x, activeBuildBaseY, opts.z);
    compoundGroup.rotation.y = frontRotY;
    compoundGroup.userData.terrainConformed = true;
    scene.add(compoundGroup);

    // Exact-footprint recessed stone foundation base sitting strictly beneath the floor slab (zero Z-fighting!)
    const hBasePlinth = new THREE.Mesh(new THREE.BoxGeometry(spanX - 0.14, 1.35, spanZ - 0.14), plinthMat);
    hBasePlinth.position.set(0, -0.68, 0);
    hBasePlinth.receiveShadow = true;
    compoundGroup.add(hBasePlinth);

    // Helper: register a world-space hangout seat (couch, barstool, studio chair, vocal booth, porch bench, cot)
    // Computes exact facing yaw & collision-safe stand-up coordinates regardless of compound doorFace orientation.
    let seatCounter = 0;
    const addHangoutSeat = (
      lx: number,
      lz: number,
      seatY: number,
      lookLx: number,
      lookLz: number,
      kind: HangoutSeatKind,
      preferredHabit: ChillHabit,
      standDist = 0.92
    ) => {
      const sw = toWorldXZ(lx, lz);
      const lw = toWorldXZ(lookLx, lookLz);
      const dx = lw.x - sw.x;
      const dz = lw.z - sw.z;
      const dLen = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(-dx, -dz);
      const standX = kind === 'studio_booth' ? sw.x : sw.x + (dx / dLen) * standDist;
      const standZ = kind === 'studio_booth' ? sw.z : sw.z + (dz / dLen) * standDist;
      // Interior hideout rooms sit on roomGroup at y = +0.245 above compoundGroup.position.y (activeBuildBaseY);
      // exterior porch benches sit directly on compoundGroup at y = 0.
      const compoundBaseY = activeBuildBaseY ?? getCityElevation(sw.x, sw.z);
      const baseY = kind === 'porch_bench' ? compoundBaseY : compoundBaseY + 0.245;
      hangoutSeats.push({
        id: `${opts.id}_seat_${seatCounter++}`,
        gang: opts.gang,
        x: sw.x,
        z: sw.z,
        baseY,
        seatY,
        yaw,
        standX,
        standZ,
        kind,
        preferredHabit,
      });
    };

    // Helper: build authentic double-stacked styrofoam lean cup, purple pint bottle, rolling tray & blunt ashtray on tables
    const addLeanTableSet = (
      parent: THREE.Group,
      tx: number,
      ty: number,
      tz: number,
      yaw = 0
    ) => {
      const setGrp = new THREE.Group();
      setGrp.position.set(tx, ty, tz);
      setGrp.rotation.y = yaw;

      // Double-stacked white styrofoam lean cups (2 cups + purple lean + white straw)
      const makeDoubleCup = (cx: number, cz: number, tilt = 0) => {
        const cGrp = new THREE.Group();
        cGrp.position.set(cx, 0, cz);
        cGrp.rotation.y = tilt;
        const outerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.105, 10), styroMat);
        outerCup.position.y = 0.052;
        const innerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.035, 0.105, 10), styroMat);
        innerCup.position.y = 0.072;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.005, 6, 12), styroMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.124;
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.008, 10), leanMat);
        liquid.position.y = 0.114;
        const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.095, 6), plateMat);
        straw.position.set(0.012, 0.145, 0);
        straw.rotation.z = -0.22;
        cGrp.add(outerCup, innerCup, rim, liquid, straw);
        return cGrp;
      };

      setGrp.add(makeDoubleCup(-0.18, 0.12, 0.2), makeDoubleCup(0.24, -0.08, -0.4));

      // Purple syrup pint bottle with white cap & label
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.17, 10), leanMat);
      bottle.position.set(-0.04, 0.085, -0.14);
      const bLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.0405, 0.0405, 0.085, 10), plateMat);
      bLabel.position.set(-0.04, 0.085, -0.14);
      const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.04, 8), leanMat);
      bNeck.position.set(-0.04, 0.185, -0.14);
      const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 8), plateMat);
      bCap.position.set(-0.04, 0.212, -0.14);
      setGrp.add(bottle, bLabel, bNeck, bCap);

      // Blunt ashtray with resting rolled wood & glowing ember tip
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.028, 12), ashTrayMat);
      tray.position.set(0.08, 0.014, 0.14);
      const bluntMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.92, metalness: 0.02 });
      const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
      const blunt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.006, 0.09, 6), bluntMat);
      blunt.rotation.z = Math.PI / 2 - 0.14;
      blunt.rotation.y = 0.55;
      blunt.position.set(0.09, 0.034, 0.14);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 6, 5), emberMat);
      ember.position.set(0.052, 0.029, 0.165);
      setGrp.add(tray, blunt, ember);

      // Metal rolling tray beside ashtray
      const rollTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.012, 0.17),
        new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.45, metalness: 0.55 })
      );
      rollTray.position.set(-0.24, 0.006, -0.1);
      rollTray.rotation.y = 0.35;
      setGrp.add(rollTray);

      parent.add(setGrp);
    };

    // Helper: add an exterior wood-slat porch bench with a registered hangout seat on the block!
    const addPorchBench = (bx: number, bz: number, lookX: number, lookZ: number, habit: ChillHabit) => {
      const benchGrp = new THREE.Group();
      benchGrp.position.set(bx, 0, bz);
      const bYaw = Math.atan2(lookX - bx, lookZ - bz);
      benchGrp.rotation.y = bYaw;
      const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 0.48), darkWoodMat);
      seatPlank.position.set(0, 0.46, 0);
      const backPlank = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 0.06), darkWoodMat);
      backPlank.position.set(0, 0.74, -0.22);
      backPlank.rotation.x = -0.14;
      for (const lx of [-0.68, 0.68]) {
        const legF = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.07), wroughtIronBarMat);
        legF.position.set(lx, 0.23, 0.17);
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.86, 0.07), wroughtIronBarMat);
        legB.position.set(lx, 0.43, -0.2);
        benchGrp.add(legF, legB);
      }
      compoundGroup.add(benchGrp);
      addHangoutSeat(bx, bz, 0.49, lookX, lookZ, 'porch_bench', habit, 0.86);
    };

    const exteriorMat =
      opts.gang === 'eastside'
        ? dirtyBrickExtMat
        : opts.gang === 'edgewood'
        ? grimyIndustrialMat
        : opts.gang === 'oldnatl'
        ? cinderBlockMat
        : new THREE.MeshStandardMaterial({
            color: bungalowTintByGang[opts.gang],
            map: textures.bungalowStucco,
            normalMap: textures.bungalowStuccoNormal,
            normalScale: new THREE.Vector2(0.85, 0.85),
            roughness: 0.9,
            metalness: 0.02,
          });

    const interiorWallMat =
      opts.gang === 'edgewood'
        ? grimyIndustrialMat
        : opts.gang === 'oldnatl'
        ? cinderBlockMat
        : opts.gang === 'westend'
        ? dirtyPlasterMat
        : vintageWallpaperMat;

    const gangFabricMat = new THREE.MeshStandardMaterial({
      color: gangCfg.primaryColor,
      roughness: 0.88,
      metalness: 0.02,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
    });
    const gangAccentGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(gangCfg.accentHex) });
    const bedroomMattressMat = new THREE.MeshStandardMaterial({
      color: 0xc2baa9,
      roughness: 0.94,
      metalness: 0.01,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
    });
    const tvScreenMat = new THREE.MeshStandardMaterial({
      color: 0x16202e,
      emissive: new THREE.Color(gangCfg.primaryColor),
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.15,
    });
    const fridgeMat = new THREE.MeshStandardMaterial({
      color: 0xb2b8be,
      roughness: 0.44,
      metalness: 0.58,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
    });
    const kitchenTileMat = stainedTileFloorMat;
    const muralMat = new THREE.MeshStandardMaterial({
      map: opts.muralTex,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const dirtyTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc9c3b6,
      roughness: 0.84,
      metalness: 0.03,
    });
    const sodaRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.6 });
    const sodaBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, metalness: 0.58 });
    const styroMat = new THREE.MeshStandardMaterial({ color: 0xded9cc, roughness: 0.9 });
    const leanMat = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.22, metalness: 0.05 });
    const brickPackMat = new THREE.MeshStandardMaterial({ color: 0xd6d1c4, roughness: 0.84 });
    const foilBagMat = new THREE.MeshStandardMaterial({ color: 0x8e939a, roughness: 0.42, metalness: 0.48 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xd9d6cd, roughness: 0.38 });
    const ashTrayMat = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.72 });
    const smokeWispMat = new THREE.MeshBasicMaterial({
      map: textures.smokePuff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const galvBinMat = new THREE.MeshStandardMaterial({
      color: 0x737980,
      roughness: 0.56,
      metalness: 0.65,
      normalMap: textures.metalNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
    });

    // Unified local structural box helper: builds in compoundGroup AND registers exact rotated world AABB collider
    const addLocalBox = (
      lx: number,
      ly: number,
      lz: number,
      lw: number,
      lh: number,
      ld: number,
      mat: THREE.Material,
      withCollider = true,
      visible = true
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, ld), mat);
      m.position.set(lx, ly, lz);
      m.visible = visible;
      if (visible) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
      compoundGroup.add(m);
      if (withCollider) {
        const wPos = toWorldXZ(lx, lz);
        const wBoxW = Math.abs(sinR) === 1 ? ld : lw;
        const wBoxD = Math.abs(sinR) === 1 ? lw : ld;
        registerBox(m, wPos.x, ly, wPos.z, wBoxW, lh, wBoxD, false);
      } else if (visible) {
        raycastMeshes.push(m);
      }
      return m;
    };

    const addBarredWindowLocal = (
      lx: number,
      ly: number,
      lz: number,
      winW: number,
      winH: number,
      alongX: boolean,
      interiorSign: number,
      withCurtains = false
    ) => {
      const wg = new THREE.Group();
      wg.position.set(lx, ly, lz);
      if (!alongX) wg.rotation.y = Math.PI / 2;

      const trimM = opts.gang === 'edgewood' || opts.gang === 'oldnatl' ? wroughtIronBarMat : whiteWoodTrimMat;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.24, 0.1, t + 0.18), trimM);
      sill.position.y = -winH / 2 - 0.04;
      const headTrim = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.24, 0.12, t + 0.14), trimM);
      headTrim.position.y = winH / 2 + 0.05;
      for (const sx of [-winW / 2 - 0.05, winW / 2 + 0.05]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, winH + 0.14, t + 0.12), trimM);
        jamb.position.x = sx;
        wg.add(jamb);
      }
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.05, 0.06), trimM);
      wg.add(sill, headTrim, midRail);

      const barCount = Math.max(4, Math.round(winW * 3));
      for (let i = 0; i < barCount; i++) {
        const bx = -winW / 2 + ((i + 0.5) / barCount) * winW;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winH, 6), wroughtIronBarMat);
        bar.position.set(bx, 0, 0);
        wg.add(bar);
      }
      for (const ry of [-winH * 0.36, 0, winH * 0.36]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.026, 0.026), wroughtIronBarMat);
        hBar.position.set(0, ry, 0);
        wg.add(hBar);
      }

      if (withCurtains) {
        const cZ = (alongX ? interiorSign : -interiorSign) * (t * 0.58);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, winW + 0.45, 6), darkWoodMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, winH / 2 + 0.12, cZ);
        wg.add(rod);
        for (const sx of [-1, 1]) {
          const drape = new THREE.Mesh(new THREE.BoxGeometry(0.34, winH + 0.24, 0.06), curtainMat);
          drape.position.set(sx * (winW / 2 - 0.1), 0, cZ);
          drape.rotation.z = sx * 0.06;
          wg.add(drape);
        }
      }
      compoundGroup.add(wg);
    };

    const buildExteriorSideWall = (fixedX: number, interiorSign: number) => {
      const winW = 2.3;
      const winBot = 1.3;
      const winTop = Math.min(3.0, h - 1.15);
      const winH = winTop - winBot;
      const wcOff = Math.min(halfZ * 0.48, halfZ - 3.2);
      const winCenters = [-wcOff, wcOff];

      addLocalBox(fixedX, winBot / 2, 0, t, winBot, spanZ, exteriorMat, true);
      addLocalBox(fixedX, winTop + (h - winTop) / 2, 0, t, h - winTop, spanZ, exteriorMat, true);

      const piers: [number, number][] = [
        [-halfZ, winCenters[0] - winW / 2],
        [winCenters[0] + winW / 2, winCenters[1] - winW / 2],
        [winCenters[1] + winW / 2, halfZ],
      ];
      for (const [p0, p1] of piers) {
        addLocalBox(fixedX, winBot + winH / 2, (p0 + p1) / 2, t, winH, p1 - p0, exteriorMat, true);
      }
      for (const wc of winCenters) {
        addBarredWindowLocal(fixedX, winBot + winH / 2, wc, winW, winH, false, interiorSign, false);
      }

      const inX = fixedX + interiorSign * (t / 2 + 0.028);
      const addPaperZ = (cz: number, cy: number, pw: number, ph: number) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), interiorWallMat);
        p.position.set(inX, cy, cz);
        p.rotation.y = interiorSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        p.receiveShadow = true;
        compoundGroup.add(p);
      };
      addPaperZ(0, winBot / 2, spanZ - t * 2, winBot);
      addPaperZ(0, winTop + (h - winTop) / 2, spanZ - t * 2, h - winTop);
      for (const [p0, p1] of piers) {
        const c0 = Math.max(p0, -halfZ + t);
        const c1 = Math.min(p1, halfZ - t);
        if (c1 > c0 + 0.05) addPaperZ((c0 + c1) / 2, winBot + winH / 2, c1 - c0, winH);
      }

      const skirtMat = opts.gang === 'oldnatl' ? trimConcreteMat : brickUmberMat;
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, spanZ + 0.08), skirtMat);
      skirt.position.set(fixedX - interiorSign * (t / 2 + 0.035), 0.39, 0);
      compoundGroup.add(skirt);
    };

    const buildExteriorDoorWall = (
      fixedZ: number,
      interiorSign: number,
      doorW: number,
      doorH: number,
      curtainsOnRight: boolean
    ) => {
      const winW = Math.min(2.1, (halfX - doorW / 2) * 0.42);
      const winBot = 1.3;
      const winTop = Math.min(2.95, h - 1.1);
      const winH = winTop - winBot;
      const wingMidDist = doorW / 2 + (halfX - doorW / 2) * 0.5;
      const winCenters = [-wingMidDist, wingMidDist];

      addLocalBox(0, doorH + (h - doorH) / 2, fixedZ, doorW, h - doorH, t, exteriorMat, true);

      const wings = [
        { x0: -halfX, x1: -doorW / 2, wc: winCenters[0], curtains: false },
        { x0: doorW / 2, x1: halfX, wc: winCenters[1], curtains: curtainsOnRight },
      ];
      const inZ = fixedZ + interiorSign * (t / 2 + 0.028);
      const extZ = fixedZ - interiorSign * (t / 2 + 0.035);
      const addPaperX = (cx: number, cy: number, pw: number, ph: number) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), interiorWallMat);
        p.position.set(cx, cy, inZ);
        if (interiorSign < 0) p.rotation.y = Math.PI;
        p.receiveShadow = true;
        compoundGroup.add(p);
      };

      for (const wing of wings) {
        const wLen = wing.x1 - wing.x0;
        const wMid = (wing.x0 + wing.x1) / 2;
        addLocalBox(wMid, winBot / 2, fixedZ, wLen, winBot, t, exteriorMat, true);
        addLocalBox(wMid, winTop + (h - winTop) / 2, fixedZ, wLen, h - winTop, t, exteriorMat, true);
        const pL0 = wing.x0;
        const pL1 = wing.wc - winW / 2;
        const pR0 = wing.wc + winW / 2;
        const pR1 = wing.x1;
        addLocalBox((pL0 + pL1) / 2, winBot + winH / 2, fixedZ, pL1 - pL0, winH, t, exteriorMat, true);
        addLocalBox((pR0 + pR1) / 2, winBot + winH / 2, fixedZ, pR1 - pR0, winH, t, exteriorMat, true);
        addBarredWindowLocal(wing.wc, winBot + winH / 2, fixedZ, winW, winH, true, interiorSign, wing.curtains);

        const ix0 = Math.max(wing.x0, -halfX + t);
        const ix1 = Math.min(wing.x1, halfX - t);
        addPaperX((ix0 + ix1) / 2, winBot / 2, ix1 - ix0, winBot);
        addPaperX((ix0 + ix1) / 2, winTop + (h - winTop) / 2, ix1 - ix0, h - winTop);
        const ipL0 = Math.max(pL0, -halfX + t);
        if (pL1 > ipL0 + 0.05) addPaperX((ipL0 + pL1) / 2, winBot + winH / 2, pL1 - ipL0, winH);
        const ipR1 = Math.min(pR1, halfX - t);
        if (ipR1 > pR0 + 0.05) addPaperX((pR0 + ipR1) / 2, winBot + winH / 2, ipR1 - pR0, winH);

        const bSkirt = new THREE.Mesh(new THREE.BoxGeometry(wLen, 0.78, 0.08), brickUmberMat);
        bSkirt.position.set(wMid, 0.39, extZ);
        compoundGroup.add(bSkirt);
      }

      addPaperX(0, doorH + (h - doorH) / 2, doorW, h - doorH);
      const frameM = opts.gang === 'edgewood' || opts.gang === 'oldnatl' ? wroughtIronBarMat : whiteWoodTrimMat;
      const j1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, doorH + 0.06, t + 0.12), frameM);
      j1.position.set(-doorW / 2, doorH / 2, fixedZ);
      const j2 = j1.clone();
      j2.position.x = doorW / 2;
      const header = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.36, 0.18, t + 0.14), frameM);
      header.position.set(0, doorH + 0.06, fixedZ);
      const thresh = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.036, 0.54), darkWoodMat);
      thresh.position.set(0, 0.26, fixedZ);
      compoundGroup.add(j1, j2, header, thresh);
    };

    const buildInteriorPartition = (
      alongX: boolean,
      fixedCoord: number,
      startCoord: number,
      endCoord: number,
      doorCenters: number[],
      doorW: number,
      doorH: number,
      swingSign = 1,
      partMat: THREE.Material = interiorWallMat
    ) => {
      const sortedDoors = [...doorCenters].sort((a, b) => a - b);
      const segments: [number, number][] = [];
      let cursor = startCoord;
      for (const dc of sortedDoors) {
        const d0 = dc - doorW / 2;
        const d1 = dc + doorW / 2;
        if (d0 > cursor + 0.05) segments.push([cursor, d0]);
        cursor = d1;
      }
      if (endCoord > cursor + 0.05) segments.push([cursor, endCoord]);

      for (const [s0, s1] of segments) {
        const len = s1 - s0;
        const mid = (s0 + s1) / 2;
        if (alongX) {
          addLocalBox(mid, h / 2, fixedCoord, len, h, pt, partMat, true);
        } else {
          addLocalBox(fixedCoord, h / 2, mid, pt, h, len, partMat, true);
        }
      }

      for (const dc of sortedDoors) {
        const lintelH = h - doorH;
        const trimM = opts.gang === 'edgewood' || opts.gang === 'oldnatl' ? wroughtIronBarMat : whiteWoodTrimMat;
        if (alongX) {
          addLocalBox(dc, doorH + lintelH / 2, fixedCoord, doorW, lintelH, pt, partMat, true);
          const j1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH + 0.04, pt + 0.08), trimM);
          j1.position.set(dc - doorW / 2, doorH / 2, fixedCoord);
          const j2 = j1.clone();
          j2.position.x = dc + doorW / 2;
          const hdr = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, 0.14, pt + 0.09), trimM);
          hdr.position.set(dc, doorH + 0.05, fixedCoord);
          compoundGroup.add(j1, j2, hdr);
        } else {
          addLocalBox(fixedCoord, doorH + lintelH / 2, dc, pt, lintelH, doorW, partMat, true);
          const j1 = new THREE.Mesh(new THREE.BoxGeometry(pt + 0.08, doorH + 0.04, 0.14), trimM);
          j1.position.set(fixedCoord, doorH / 2, dc - doorW / 2);
          const j2 = j1.clone();
          j2.position.z = dc + doorW / 2;
          const hdr = new THREE.Mesh(new THREE.BoxGeometry(pt + 0.09, 0.14, doorW + 0.28), trimM);
          hdr.position.set(fixedCoord, doorH + 0.05, dc);
          const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.32, 0.96), mahoganyDoorMat);
          openDoor.position.set(fixedCoord + swingSign * 0.52, 1.36, dc + doorW / 2 - 0.12);
          openDoor.rotation.y = swingSign > 0 ? -1.42 : 1.42;
          compoundGroup.add(j1, j2, hdr, openDoor);
        }
      }
    };

    // 1. Floor Slab (Heavily weathered, scuffed & dirty floor finish per turf — zero flat solid colors!)
    const floorMat =
      opts.gang === 'edgewood'
        ? grimyConcreteFloorMat
        : opts.gang === 'oldnatl'
        ? grimyConcreteFloorMat
        : opts.gang === 'westend'
        ? stainedTileFloorMat
        : interiorWoodFloorMat;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(spanX - 0.1, 0.22, spanZ - 0.1), floorMat);
    floor.position.set(0, 0.13, 0);
    floor.receiveShadow = true;
    compoundGroup.add(floor);
    raycastMeshes.push(floor);

    // 2. Water-Damaged Smoky Ceiling + DISTINCT ARCHITECTURAL ROOF & EXTERIOR SILHOUETTE PER GANG!
    addLocalBox(0, h + 0.16, 0, spanX + 0.2, 0.32, spanZ + 0.2, shingleRoofMat, true);
    const ceilingPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(spanX - t * 2, spanZ - t * 2),
      opts.gang === 'edgewood' || opts.gang === 'oldnatl' ? darkDirtyCeilingMat : interiorCeilingMat
    );
    ceilingPanel.rotation.x = Math.PI / 2;
    ceilingPanel.position.set(0, h - 0.02, 0);
    compoundGroup.add(ceilingPanel);

    if (opts.gang === 'eastside') {
      // 4TH STREET PIRUS HQ: Flat Brick Projects Parapet Crown + Rooftop Slatted Wooden Water Tower!
      const parapetSpecs: [number, number, number, number, number, number][] = [
        [0, halfZ + 0.08, spanX + 0.4, 0.38, spanX + 0.52, 0.50],
        [0, -halfZ - 0.08, spanX + 0.4, 0.38, spanX + 0.52, 0.50],
        [-halfX - 0.08, 0, 0.38, spanZ - 0.22, 0.50, spanZ - 0.34],
        [halfX + 0.08, 0, 0.38, spanZ - 0.22, 0.50, spanZ - 0.34],
      ];
      for (const [px, pz, pw, pd, cw, cd] of parapetSpecs) {
        const para = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.95, pd), exteriorMat);
        para.position.set(px, h + 0.65, pz);
        para.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.14, cd), trimConcreteMat);
        cap.position.set(px, h + 1.195, pz);
        compoundGroup.add(para, cap);
      }
      const wtGroup = new THREE.Group();
      wtGroup.position.set(-spanX * 0.24, h + 0.32, -spanZ * 0.2);
      for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), wroughtIronBarMat);
        leg.position.set(lx, 0.95, lz);
        wtGroup.add(leg);
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.48, 2.2, 14), darkWoodMat);
      barrel.position.y = 2.9;
      barrel.castShadow = true;
      const coneTop = new THREE.Mesh(new THREE.ConeGeometry(1.62, 0.95, 14), corrugatedSteelMat);
      coneTop.position.y = 4.45;
      wtGroup.add(barrel, coneTop);
      compoundGroup.add(wtGroup);
    } else if (opts.gang === 'westend') {
      // GRAPE STREET CRIPS HQ: Weathered Grove St. Bungalow / Hipped Roof + Scuffed Fascia!
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(spanX + 1.35, 0.24, spanZ + 1.35), dirtyTrimMat);
      fascia.position.set(0, h + 0.14, 0);
      compoundGroup.add(fascia);
      const maxSpan = Math.max(spanX, spanZ);
      const roofPitch = new THREE.Mesh(new THREE.ConeGeometry(maxSpan * 0.72, 3.15, 4), shingleRoofMat);
      roofPitch.rotation.y = Math.PI / 4;
      roofPitch.scale.set(spanX / maxSpan, 1, spanZ / maxSpan);
      roofPitch.position.set(0, h + 1.82, 0);
      roofPitch.castShadow = true;
      compoundGroup.add(roofPitch);
      const neonBand = new THREE.Mesh(new THREE.BoxGeometry(spanX + 0.55, 0.08, 0.1), gangAccentGlowMat);
      neonBand.position.set(0, h + 0.02, halfZ + 0.28);
      compoundGroup.add(neonBand);
    } else if (opts.gang === 'edgewood') {
      // ATL SLIME LOFT HQ: Curved Barrel-Vault Corrugated Metal Warehouse Roof + Skylights + I-Beams!
      const vaultGeo = new THREE.CylinderGeometry(
        spanX * 0.52,
        spanX * 0.52,
        spanZ + 0.4,
        18,
        1,
        false,
        0,
        Math.PI
      );
      vaultGeo.rotateZ(Math.PI / 2);
      vaultGeo.rotateY(Math.PI / 2);
      const vaultMesh = new THREE.Mesh(vaultGeo, corrugatedSteelMat);
      vaultMesh.scale.set(1, 0.28, 1);
      vaultMesh.position.set(0, h + 0.28, 0);
      vaultMesh.castShadow = true;
      compoundGroup.add(vaultMesh);
      const skyMat = new THREE.MeshBasicMaterial({ color: 0xbef264 });
      for (const sz of [-5.2, 5.2]) {
        const sky = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.10, 2.2), skyMat);
        sky.position.set(0, h - 0.11, sz);
        compoundGroup.add(sky);
      }
      for (const tz of [-7.5, -2.5, 2.5, 7.5]) {
        const truss = new THREE.Mesh(new THREE.BoxGeometry(spanX - 0.9, 0.28, 0.24), wroughtIronBarMat);
        truss.position.set(0, h - 0.22, tz);
        compoundGroup.add(truss);
      }
      const slimeStrip = new THREE.Mesh(new THREE.BoxGeometry(spanX + 0.4, 0.1, 0.12), gangAccentGlowMat);
      slimeStrip.position.set(0, h + 0.12, halfZ + 0.22);
      compoundGroup.add(slimeStrip);
    } else {
      // HOOVER 30s TRAP HQ: Sloped Mono-Pitch Corrugated Bunker Roof + Angled Concrete Buttress Fins!
      const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(spanX + 1.0, 0.28, spanZ + 1.0), corrugatedSteelMat);
      shedRoof.position.set(0, h + 0.95, 0);
      shedRoof.rotation.x = 0.085;
      shedRoof.castShadow = true;
      compoundGroup.add(shedRoof);
      for (const side of [-1, 1]) {
        for (const bz of [-6.5, 0, 6.5]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.62, h - 0.2, 0.44), cinderBlockMat);
          fin.position.set(side * (halfX + 0.24), (h - 0.2) / 2, bz);
          fin.castShadow = true;
          compoundGroup.add(fin);
        }
      }
      const hooverStrip = new THREE.Mesh(new THREE.BoxGeometry(spanX + 0.3, 0.1, 0.12), gangAccentGlowMat);
      hooverStrip.position.set(0, h - 0.08, halfZ + 0.24);
      compoundGroup.add(hooverStrip);
    }

    // 3. Build 4 Exterior Perimeter Walls
    buildExteriorSideWall(-halfX + t / 2, 1);
    buildExteriorSideWall(halfX - t / 2, -1);
    buildExteriorDoorWall(halfZ - t / 2, -1, frontDoorW, frontDoorH, false);
    buildExteriorDoorWall(-halfZ + t / 2, 1, rearDoorW, rearDoorH, true);

    // Exterior Graffiti Roll-Up Metal Shutter & Gang Mural Tagging (Images 4 & alley `7fdc71c7`!)
    const shutterMatUse =
      opts.gang === 'eastside' || opts.gang === 'oldnatl' ? skullShutterMat : graffitiGarageMat;
    const extShutter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 3.6), shutterMatUse);
    extShutter.position.set(-halfX - 0.05, 1.48, 0);
    extShutter.castShadow = true;
    const shutterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.92, 3.82), wroughtIronBarMat);
    shutterFrame.position.set(-halfX - 0.02, 1.54, 0);
    // Artifact Detail (image_8583684e.png): Driveway Garage-Mounted Basketball Hoop above roll-up shutter!
    const garageHoop = buildGarageBasketballHoop();
    garageHoop.position.set(-halfX - 0.08, 3.45, 0);
    garageHoop.rotation.y = -Math.PI / 2;
    compoundGroup.add(shutterFrame, extShutter, garageHoop);

    // Exterior weathered gang mural & wall grime decals on opposite side wall
    const extMural = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.95), muralMat);
    extMural.rotation.y = Math.PI / 2;
    extMural.position.set(halfX + 0.04, 1.95, 0);
    compoundGroup.add(extMural);

    // Helper: Tied Glossy Black Garbage Bag + Crushed Soda Cans Cluster (Images 3, 4, 5!)
    const addTrashBagCluster = (
      parent: THREE.Object3D,
      bx: number,
      by: number,
      bz: number,
      count = 2,
      withMetalCan = false
    ) => {
      for (let i = 0; i < count; i++) {
        const bg = new THREE.Group();
        const ox = i * 0.42 - (count - 1) * 0.2;
        const oz = (i % 2) * 0.22;
        bg.position.set(bx + ox, by, bz + oz);
        const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (i % 2) * 0.06, 1), trashBagMat);
        body.scale.set(1.05, 0.85, 0.96);
        body.position.y = 0.22;
        body.castShadow = true;
        const knot = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 6), trashBagMat);
        knot.position.set(0.02, 0.48, 0);
        knot.rotation.z = 0.22 - i * 0.3;
        bg.add(body, knot);
        parent.add(bg);
      }
      if (withMetalCan) {
        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.78, 12), galvBinMat);
        bin.position.set(bx + 0.72, by + 0.39, bz - 0.08);
        bin.castShadow = true;
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.25, 0.16, 12), trashBagMat);
        liner.position.set(bx + 0.72, by + 0.74, bz - 0.08);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.28, 0.07, 12), galvBinMat);
        lid.position.set(bx + 0.74, by + 0.82, bz - 0.06);
        lid.rotation.z = 0.14;
        parent.add(bin, liner, lid);
      }
      // Crushed red & blue soda cans + crumpled takeout wrapper scattered nearby
      for (let c = 0; c < 3; c++) {
        const can = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.11, 8),
          c % 2 === 0 ? sodaRedMat : sodaBlueMat
        );
        can.position.set(bx - 0.32 + c * 0.36, by + 0.038, bz + 0.38 + (c % 2) * 0.16);
        can.rotation.set(Math.PI / 2, 0, 0.4 + c * 1.1);
        parent.add(can);
      }
    };

    // 4. DISTINCT FRONT PORCH / ENTRANCE & DIRTY YARD CLUTTER (Image 4 & alley `7fdc71c7`!)
    const porchGroup = new THREE.Group();
    porchGroup.position.set(0, 0, halfZ);
    compoundGroup.add(porchGroup);

    const porchW = opts.gang === 'westend' ? 8.2 : opts.gang === 'edgewood' ? 7.2 : 6.0;
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(porchW, 0.18, 2.35), grimyConcreteFloorMat);
    porchDeck.position.set(0, 0.12, 1.18);
    porchDeck.receiveShadow = true;
    const porchRoofMat =
      opts.gang === 'westend' ? shingleRoofMat : opts.gang === 'eastside' ? shingleRoofMat : corrugatedSteelMat;
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.4, 0.18, 2.65), porchRoofMat);
    porchRoof.position.set(0, frontDoorH + 0.42, 1.28);
    porchRoof.rotation.x = 0.13;
    porchRoof.castShadow = true;
    porchGroup.add(porchDeck, porchRoof);

    const colGeo =
      opts.gang === 'westend'
        ? new THREE.CylinderGeometry(0.15, 0.17, frontDoorH + 0.2, 12)
        : new THREE.BoxGeometry(0.16, frontDoorH + 0.2, 0.16);
    const colMat = opts.gang === 'westend' ? dirtyTrimMat : wroughtIronBarMat;
    for (const px of [-porchW * 0.44, porchW * 0.44]) {
      const post = new THREE.Mesh(colGeo, colMat);
      post.position.set(px, (frontDoorH + 0.2) / 2 + 0.14, 2.2);
      post.castShadow = true;
      porchGroup.add(post);
      if (opts.gang === 'westend') {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), trimConcreteMat);
        plinth.position.set(px, 0.26, 2.2);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.44), dirtyTrimMat);
        cap.position.set(px, frontDoorH + 0.26, 2.2);
        porchGroup.add(plinth, cap);
      }
    }

    // Lived-in Curbside Garbage Bags, Galvanized Trash Can & Weathered Milk Crates outside EVERY turf (Image 4!)
    addTrashBagCluster(porchGroup, porchW * 0.56 + 0.4, 0.04, 1.35, 2, true);
    addTrashBagCluster(porchGroup, -porchW * 0.56 - 0.5, 0.04, 1.05, 1, false);
    // Scattered porch dirt stain & upturned crate
    const porchGrime = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), floorGrimeDecalMat);
    porchGrime.rotation.x = -Math.PI / 2;
    porchGrime.position.set(-0.3, 0.228, 1.15);
    const milkCrate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.4), sodaBlueMat);
    milkCrate.position.set(-porchW * 0.34, 0.38, 1.45);
    milkCrate.rotation.y = 0.32;
    porchGroup.add(porchGrime, milkCrate);

    // Extra iconic exterior signature prop per gang
    if (opts.gang === 'eastside' || opts.gang === 'oldnatl') {
      // Glowing rusted steel burn-barrel beside porch (Image `7fdc71c7`!)
      const drumX = -porchW * 0.68;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.31, 0.9, 12), wroughtIronBarMat);
      drum.position.set(drumX, 0.45, 1.65);
      drum.castShadow = true;
      const embers = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.36, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      embers.position.set(drumX, 0.98, 1.65);
      const ashSpot = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), floorGrimeDecalMat);
      ashSpot.rotation.x = -Math.PI / 2;
      ashSpot.position.set(drumX, 0.188, 1.65);
      porchGroup.add(drum, embers, ashSpot);
    }
    if (opts.gang === 'westend') {
      // Twin terracotta planters with overgrown shrubs flanking Grove St. bungalow veranda (Image 4!)
      for (const sx of [-1, 1]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.46, 10), terracottaMat);
        pot.position.set(sx * (porchW * 0.32), 0.42, 1.6);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), plantLeafMat);
        bush.position.set(sx * (porchW * 0.32), 0.86, 1.6);
        porchGroup.add(pot, bush);
      }
    } else if (opts.gang === 'oldnatl') {
      for (const sx of [-2.2, 2.2]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), wroughtIronBarMat);
        lamp.position.set(sx, frontDoorH + 0.55, 0.24);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.04), gangAccentGlowMat);
        glow.position.set(sx, frontDoorH + 0.55, 0.37);
        porchGroup.add(lamp, glow);
      }
    }

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(spanX * 0.45, 5.4), 1.0, 0.16),
      new THREE.MeshStandardMaterial({ map: opts.signTex, roughness: 0.58 })
    );
    signBoard.position.set(0, frontDoorH + 0.96, 0.2);
    const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bulbGlassMat);
    porchBulb.position.set(0, frontDoorH + 0.24, 1.12);
    porchGroup.add(signBoard, porchBulb);

    // Rear concrete escape step + rear alley trash bag + guard dog
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.1), grimyConcreteFloorMat);
    rearStep.position.set(0, 0.11, -halfZ - 0.55);
    compoundGroup.add(rearStep);
    addTrashBagCluster(compoundGroup, 2.35, 0.04, -halfZ - 0.65, 2, false);

    const dogSeed = Math.abs(Math.round(opts.x * 3 + opts.z));
    const dogRig = buildHoodDog(dogSeed, textures.contactShadow);
    const dogPos = toWorldXZ(porchW * 0.48 + 0.5, halfZ + 1.95);
    dogRig.group.position.set(dogPos.x, 0.16, dogPos.z);
    dogRig.group.rotation.y = frontRotY - 0.35;
    scene.add(dogRig.group);
    hoodDogs.push({ rig: dogRig, phase: dogSeed * 0.7, baseHeadY: dogRig.head.rotation.y });

    // Curbside mailbox w/ red flag + twin wheeled trash bins outside hideout driveway + matte Crowned Skull alley shutter mural
    const curbSet = buildCurbsideMailboxAndBins();
    const curbPos = toWorldXZ(-porchW * 0.54 - 1.25, halfZ + 2.35);
    curbSet.position.set(curbPos.x, 0.14, curbPos.z);
    curbSet.rotation.y = frontRotY;
    scene.add(curbSet);

    const alleyShutter = buildAlleyShutterMural(textures.crownedSkullShutterTex);
    alleyShutter.position.set(halfX + 0.04, 0.2, -1.6);
    alleyShutter.rotation.y = Math.PI / 2;
    compoundGroup.add(alleyShutter);

    // 5. INTERIOR LIGHTING (Warm gritty trap-house bulbs + gang mood fill)
    const lightTint =
      opts.gang === 'westend'
        ? 0xeee0ff
        : opts.gang === 'edgewood'
        ? 0xe4f5be
        : opts.gang === 'oldnatl'
        ? 0xffe4c4
        : 0xffd296;
    const frontLight = new THREE.PointLight(lightTint, 1.9, 20, 1.6);
    frontLight.position.set(0, h - 0.65, halfZ * 0.42);
    const rearLight = new THREE.PointLight(0xffcf92, 1.85, 20, 1.6);
    rearLight.position.set(0, h - 0.65, -halfZ * 0.42);
    compoundGroup.add(frontLight, rearLight);

    const roomGroup = new THREE.Group();
    roomGroup.position.set(0, 0.245, 0);
    compoundGroup.add(roomGroup);

    // --- REUSABLE LIVED-IN / DIRTY TRAP HOUSE DETAIL HELPERS (Images 3, 5, 6!) ---
    const addBareCeilingBulb = (bx: number, bz: number) => {
      const dropH = Math.min(0.42, Math.max(0.24, h - 3.6));
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, dropH, 6), wroughtIronBarMat);
      cord.position.set(bx, h - 0.22 - dropH / 2, bz);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.09, 8), wroughtIronBarMat);
      sock.position.set(bx, h - 0.22 - dropH - 0.03, bz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), bulbGlassMat);
      bulb.position.set(bx, h - 0.22 - dropH - 0.11, bz);
      roomGroup.add(cord, sock, bulb);
    };

    const addWallDamagePatch = (lx: number, ly: number, lz: number, pw: number, ph: number, rotY: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), wallDamageDecalMat);
      m.position.set(lx, ly, lz);
      m.rotation.y = rotY;
      roomGroup.add(m);
    };

    const addFloorGrimePatch = (lx: number, lz: number, pw: number, pd: number, rotY = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), floorGrimeDecalMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rotY;
      m.position.set(lx, 0.018, lz);
      roomGroup.add(m);
    };

    // Image 3 Hallway Clutter: battered crooked rug, scattered loose wood planks, bare ceiling bulbs, leaning frame & trash bag!
    const addHallwayDebris = (cx: number, zFront: number, zBack: number) => {
      const zMid = (zFront + zBack) / 2;
      for (const bz of [zFront - 1.6, zMid, zBack + 1.6]) {
        addBareCeilingBulb(cx, bz);
      }
      // Crooked torn dusty area rug / runner on floor (Image 3!)
      const tornRug = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.014, 2.35), dirtyRugMat);
      tornRug.position.set(cx + 0.08, 0.01, zFront - 2.4);
      tornRug.rotation.y = 0.24;
      const tornRug2 = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.014, 1.9), dirtyRugMat);
      tornRug2.position.set(cx - 0.12, 0.01, zBack + 2.8);
      tornRug2.rotation.y = -0.18;
      roomGroup.add(tornRug, tornRug2);

      // Loose fallen wooden floorboards / trim planks scattered across the hallway (exact Image 3 detail!)
      const plankSpecs: [number, number, number, number][] = [
        [cx - 0.25, zFront - 1.9, 1.55, 0.62],
        [cx + 0.22, zMid + 0.6, 1.25, -0.35],
        [cx - 0.1, zBack + 3.4, 1.15, 0.85],
      ];
      for (const [px, pz, plen, prot] of plankSpecs) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(plen, 0.022, 0.13), lightWoodTableMat);
        plank.position.set(px, 0.024, pz);
        plank.rotation.y = prot;
        roomGroup.add(plank);
      }

      // Leaning framed picture resting on the floor against far end of hall (Image 3!)
      const picFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.04), darkWoodMat);
      picFrame.position.set(cx + 1.08, 0.38, zBack + 0.45);
      picFrame.rotation.set(-0.18, -0.35, 0);
      const picArt = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.64), muralMat);
      picArt.position.set(0, 0, 0.024);
      picFrame.add(picArt);
      roomGroup.add(picFrame);

      addFloorGrimePatch(cx - 0.15, zFront - 1.2, 2.2, 2.4, 0.3);
      addFloorGrimePatch(cx + 0.1, zBack + 2.2, 2.0, 2.2, -0.5);
    };

    // Image 5 Dirty Trap Kitchen Clutter: dishes in sink, microwave + plant, toaster, green oven towel, hanging utensils, leaning rifle & trash bin!
    const addDirtyKitchenClutter = (wallX: number, zCenter: number, sideSign: number) => {
      const counterX = wallX + sideSign * 0.55;
      // Dark dirty recessed sink + crooked pile of unwashed white plates + faucet
      const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.84), wroughtIronBarMat);
      sinkBasin.position.set(counterX, 0.89, zCenter - 0.72);
      const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6), stainlessMat);
      faucet.position.set(counterX - sideSign * 0.22, 1.03, zCenter - 0.72);
      for (let p = 0; p < 4; p++) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 12), plateMat);
        plate.position.set(counterX + (p % 2) * 0.08 - 0.04, 0.96 + p * 0.025, zCenter - 0.88 + p * 0.12);
        plate.rotation.z = sideSign * (0.45 + p * 0.12);
        roomGroup.add(plate);
      }
      // Countertop Microwave + small potted plant on top + Chrome Toaster (Image 5!)
      const micro = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.62), wroughtIronBarMat);
      micro.position.set(counterX - sideSign * 0.05, 1.05, zCenter + 0.25);
      const microGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.4), tvScreenMat);
      microGlass.position.set(counterX + sideSign * 0.19, 1.05, zCenter + 0.19);
      const plantPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.15, 8), terracottaMat);
      plantPot.position.set(counterX - sideSign * 0.05, 1.3, zCenter + 0.25);
      const plantTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), plantLeafMat);
      plantTop.position.set(counterX - sideSign * 0.05, 1.44, zCenter + 0.25);
      const toaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), stainlessMat);
      toaster.position.set(counterX - sideSign * 0.08, 0.98, zCenter + 0.92);
      // Green kitchen dish towel draped over oven handle + skillet on stove burner (Image 5!)
      const towel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.24), kitchenTowelMat);
      towel.position.set(counterX + sideSign * 0.46, 0.64, zCenter + 2.25);
      const skillet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.06, 12), wroughtIronBarMat);
      skillet.position.set(counterX, 0.94, zCenter + 2.15);
      // Artifact Detail (image_315b7d26.png): Frosted matte glass cooking beaker resting on front stove burner
      const beakerMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.78,
        metalness: 0.0,
        transparent: true,
        opacity: 0.48,
        envMapIntensity: 0.03,
      });
      const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.17, 12), beakerMat);
      beaker.position.set(counterX + sideSign * 0.14, 1.0, zCenter + 2.48);
      roomGroup.add(beaker);
      // Wall-mounted metal utensil rack
      const rackBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.72), stainlessMat);
      rackBar.position.set(wallX + sideSign * 0.06, 1.65, zCenter + 1.05);
      for (let u = 0; u < 4; u++) {
        const ut = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.06), stainlessMat);
        ut.position.set(wallX + sideSign * 0.07, 1.48, zCenter + 0.78 + u * 0.18);
        roomGroup.add(ut);
      }
      // Overflowing kitchen trash bin with black liner & crumpled red soda can on floor (Image 5!)
      const kBin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.46), galvBinMat);
      kBin.position.set(counterX, 0.31, zCenter + 3.05);
      const kLiner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.5), trashBagMat);
      kLiner.position.set(counterX, 0.6, zCenter + 3.05);
      const strayCan = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.11, 8), sodaRedMat);
      strayCan.position.set(counterX + sideSign * 0.46, 0.04, zCenter + 3.12);
      strayCan.rotation.set(Math.PI / 2, 0, 0.7);
      // Leaning tactical rifle propped against the kitchen counter (exact Image 5 detail!)
      const leanGun = buildWeaponModel(
        'arp',
        textures.woodGrain,
        opts.gang,
        textures.metalNormal,
        textures.glowHalo,
        textures.metalRoughness
      );
      leanGun.group.position.set(counterX + sideSign * 0.52, 0.48, zCenter + 2.66);
      leanGun.group.rotation.set(0.25, sideSign > 0 ? Math.PI / 2 : -Math.PI / 2, 1.38);
      leanGun.group.scale.setScalar(1.05);

      roomGroup.add(
        sinkBasin,
        faucet,
        micro,
        microGlass,
        plantPot,
        plantTop,
        toaster,
        towel,
        skillet,
        rackBar,
        kBin,
        kLiner,
        strayCan,
        leanGun.group
      );
      // Torn damp plaster stain directly behind kitchen sink (Image 5!)
      addWallDamagePatch(wallX + sideSign * 0.03, 1.68, zCenter - 0.55, 1.35, 1.65, sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
      addFloorGrimePatch(counterX + sideSign * 0.72, zCenter + 1.1, 2.2, 3.2, 0.15);
    };

    // Image 6 Stash Table Clutter: Checkered PIZZA OVEN FRESH box, NATO ammo crates, bricks, purple lean double-cup, ashtray w/ smoke & bills!
    const buildArmoryStashCluster = (tx: number, tz: number, rackWallX: number, rackSideSign: number) => {
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.09, 1.25), lightWoodTableMat);
      tableTop.position.set(tx, 0.82, tz);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      roomGroup.add(tableTop);
      for (const [lx, lz] of [[-1.35, -0.5], [1.35, -0.5], [-1.35, 0.5], [1.35, 0.5]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.09), darkWoodMat);
        leg.position.set(tx + lx, 0.4, tz + lz);
        roomGroup.add(leg);
      }
      // Twin Olive-Drab NATO 7.62mm Ammo Crates (Image 6!)
      const crateMats = [ammoCrateLidMat, ammoCrateLidMat, ammoCrateLidMat, ammoCrateLidMat, ammoCrateMat, ammoCrateMat];
      const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.3, 0.34), crateMats);
      crate1.position.set(tx - 0.96, 1.01, tz - 0.14);
      crate1.rotation.y = 0.18;
      const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.32), crateMats);
      crate2.position.set(tx - 0.88, 1.0, tz + 0.22);
      crate2.rotation.y = -0.1;

      // Iconic Red/White Checkered "PIZZA OVEN FRESH" Box with propped-ajar lid & 3D slices inside
      const pizzaMats = [cardboardMat, cardboardMat, pizzaBoxMat, cardboardMat, cardboardMat, cardboardMat];
      const pizzaBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.52), cardboardMat);
      pizzaBase.position.set(tx + 0.22, 0.89, tz - 0.18);
      const pizzaLid = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.022, 0.53), pizzaMats);
      pizzaLid.position.set(tx + 0.22, 0.96, tz - 0.23);
      pizzaLid.rotation.set(-0.22, 0.12, 0);
      const pizzaCheeseMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.02 });
      const pizzaPie = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.016, 10, 1, false, 0, Math.PI * 1.45), pizzaCheeseMat);
      pizzaPie.position.set(tx + 0.22, 0.922, tz - 0.18);
      roomGroup.add(pizzaPie);

      // Wrapped bricks & foil zip-baggies
      const brick1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.18), brickPackMat);
      brick1.position.set(tx - 0.32, 0.92, tz - 0.22);
      brick1.rotation.y = 0.25;
      const brick2 = brick1.clone();
      brick2.position.set(tx - 0.24, 1.02, tz - 0.18);
      brick2.rotation.y = -0.18;
      const baggie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.18), foilBagMat);
      baggie.position.set(tx - 0.48, 0.88, tz + 0.06);
      baggie.rotation.y = 0.42;

      // Styrofoam Double-Cup with Purple Lean + Syrup Bottle + Crumpled Gang Bandana
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.16, 10), styroMat);
      cup.position.set(tx + 0.14, 0.94, tz + 0.32);
      const leanFill = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.015, 10), leanMat);
      leanFill.position.set(tx + 0.14, 1.005, tz + 0.32);
      const syrupBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.18, 10), plateMat);
      syrupBottle.position.set(tx - 0.12, 0.95, tz + 0.34);
      const syrupLbl = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.07, 10), sodaRedMat);
      syrupLbl.position.set(tx - 0.12, 0.94, tz + 0.34);
      const bandanaCloth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.26), gangFabricMat);
      bandanaCloth.position.set(tx + 0.72, 0.89, tz - 0.24);
      bandanaCloth.rotation.y = 0.35;

      // Overflowing Ashtray with 3D Cigarette Butts + Blue Lighter + Wispy Smoke Puff
      const ashTray = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.088, 0.038, 12), ashTrayMat);
      ashTray.position.set(tx + 0.44, 0.885, tz + 0.3);
      const buttPaperMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.01 });
      const buttFilterMat = new THREE.MeshStandardMaterial({ color: 0xc27b38, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.01 });
      for (let bi = 0; bi < 4; bi++) {
        const ang = bi * 1.45 + 0.3;
        const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.048, 6), bi % 2 === 0 ? buttPaperMat : buttFilterMat);
        butt.position.set(tx + 0.44 + Math.cos(ang) * 0.042, 0.908, tz + 0.3 + Math.sin(ang) * 0.042);
        butt.rotation.set(Math.PI / 2 - 0.22, ang, 0.2);
        roomGroup.add(butt);
      }
      const lighter = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.016, 0.075), sodaBlueMat);
      lighter.position.set(tx + 0.29, 0.875, tz + 0.36);
      lighter.rotation.y = 0.4;
      const smoke1 = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), smokeWispMat);
      smoke1.position.set(tx + 0.45, 1.18, tz + 0.3);
      const smoke2 = smoke1.clone();
      smoke2.rotation.y = Math.PI / 2;

      // Cash Stacks
      const cashStack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.14), cashGreenMat);
      cashStack.position.set(tx + 1.04, 0.9, tz + 0.12);
      cashStack.rotation.y = 0.32;
      const cashStack2 = cashStack.clone();
      cashStack2.position.set(tx + 1.0, 0.98, tz + 0.09);

      roomGroup.add(
        crate1,
        crate2,
        pizzaBase,
        pizzaLid,
        brick1,
        brick2,
        baggie,
        cup,
        leanFill,
        syrupBottle,
        syrupLbl,
        bandanaCloth,
        ashTray,
        lighter,
        smoke1,
        smoke2,
        cashStack,
        cashStack2
      );
      // Hard Glock Pistol Case + 2 Clear ETS Mags w/ Brass Rounds on Stash Table
      const glockCaseSet = buildGlockCaseAndClearMags(GANGS[opts.gang].primaryColor);
      glockCaseSet.position.set(tx + 0.78, 0.87, tz + 0.24);
      glockCaseSet.rotation.y = -0.35;
      roomGroup.add(glockCaseSet);

      // Oak-Framed Procedural Atlanta Zone 6 Tactical Turf Warboard w/ 3D Push-Pins
      const warboard = buildTacticalWarboard(textures.tacticalWarboardTex, 1.85, 1.38);
      warboard.position.set(rackWallX + rackSideSign * 0.1, 2.05, tz - 1.95);
      warboard.rotation.y = rackSideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      roomGroup.add(warboard);

      addLocalBox(tx, 0.5, tz, 3.05, 0.96, 1.3, lightWoodTableMat, true, false);
      addFloorGrimePatch(tx, tz + 0.9, 2.8, 1.9, 0.2);

      // Slatwall Weapon Display Rack with 4 3D guns
      const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 3.4), slatwallMat);
      rackBoard.position.set(rackWallX, 2.05, tz + 0.5);
      const rackTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 3.44), gangFabricMat);
      rackTrim.position.set(rackWallX, 2.98, tz + 0.5);
      roomGroup.add(rackBoard, rackTrim);

      const rackGuns: WeaponId[] = ['glock_switch', 'arp', 'draco', 'shotgun'];
      rackGuns.forEach((wid, idx) => {
        const wRig = buildWeaponModel(
          wid,
          textures.woodGrain,
          opts.gang,
          textures.metalNormal,
          textures.glowHalo,
          textures.metalRoughness
        );
        wRig.group.position.set(rackWallX + rackSideSign * 0.18, 1.4 + idx * 0.42, tz + 0.5);
        wRig.group.rotation.y = rackSideSign > 0 ? 0 : Math.PI;
        wRig.group.scale.setScalar(1.3);
        roomGroup.add(wRig.group);
      });

      // Heavy Steel Floor Safe beside stash table
      const safeX = tx + (tx > 0 ? 2.15 : -2.15);
      if (Math.abs(safeX) < innerHalfX - 0.7) {
        const safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.42, 1.12), steelSafeMat);
        safeBox.position.set(safeX, 0.71, tz);
        safeBox.castShadow = true;
        const safeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12), stainlessMat);
        safeDial.rotation.x = Math.PI / 2;
        safeDial.position.set(safeX, 0.86, tz + 0.58);
        roomGroup.add(safeBox, safeDial);
        addLocalBox(safeX, 0.75, tz, 1.24, 1.45, 1.18, steelSafeMat, true, false);
      }
    };

    // =========================================================================
    // 6. COMPLETELY UNIQUE MULTI-ROOM LAYOUT & GRITTY LIVED-IN INTERIORS PER GANG!!
    // =========================================================================
    let stashTriggerLocal = { x: 4.5, z: -innerHalfZ + 3.2 };
    let coverCoords: [number, number][] = [[0, 0]];

    if (opts.gang === 'eastside') {
      // -----------------------------------------------------------------------
      // 4TH STREET PIRUS HQ (17m x 19m): FORTIFIED BRICK TRAP HOUSE + PEELING WALLPAPER HALL + DIRTY KITCHEN
      // -----------------------------------------------------------------------
      buildInteriorPartition(false, -1.85, -innerHalfZ, innerHalfZ, [-4.5, 4.4], intDoorW, intDoorH, -1);
      buildInteriorPartition(false, 1.85, -innerHalfZ, innerHalfZ, [-4.5, 4.4], intDoorW, intDoorH, 1);
      buildInteriorPartition(true, 0.0, -innerHalfX, -1.97, [-4.9], 2.1, intDoorH, 1);
      buildInteriorPartition(true, 0.0, 1.97, innerHalfX, [4.9], 2.1, intDoorH, 1);

      // Hallway: Bare hanging bulbs, torn crooked rug, loose boards, leaning BMX, trash bag & 3D exposed torn wall studs
      addHallwayDebris(0, innerHalfZ - 0.8, -innerHalfZ + 0.8);
      addTrashBagCluster(roomGroup, 1.28, 0, innerHalfZ - 1.15, 1, false);
      addWallDamagePatch(-1.7, 1.75, 1.2, 2.2, 2.3, Math.PI / 2);
      addWallDamagePatch(1.7, 1.65, -1.5, 1.8, 2.0, -Math.PI / 2);
      const piruWallStuds = buildExposedWallStudFrame();
      piruWallStuds.position.set(-1.74, 1.48, -0.5);
      piruWallStuds.rotation.y = Math.PI / 2;
      roomGroup.add(piruWallStuds);
      const bmx = buildBmxBike(0x9e1b1b);
      bmx.position.set(-1.25, 0, 1.0);
      bmx.rotation.set(0, 0.16, -0.14);
      roomGroup.add(bmx);

      // Front-Left: Piru Trap Lounge & Dice Den (Worn L-sofa, cluttered coffee table, TV, Mural & floor grime)
      const lxC = -(1.97 + innerHalfX) / 2;
      addBareCeilingBulb(lxC, 4.4);
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.44, 3.6), darkWoodMat);
      sofaBase.position.set(-innerHalfX + 0.65, 0.22, 4.4);
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.66, 3.6), gangFabricMat);
      sofaBack.position.set(-innerHalfX + 0.24, 0.68, 4.4);
      const sofaCush = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 3.4), gangFabricMat);
      sofaCush.position.set(-innerHalfX + 0.72, 0.52, 4.4);
      const coffeeTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.9), lightWoodTableMat);
      coffeeTop.position.set(lxC, 0.48, 4.4);
      // Coffee table clutter: open checkered pizza box, lean cup, soda cans & bills
      const lPizza = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.05, 0.46),
        [cardboardMat, cardboardMat, pizzaBoxMat, cardboardMat, cardboardMat, cardboardMat]
      );
      lPizza.position.set(lxC - 0.12, 0.545, 4.05);
      lPizza.rotation.y = 0.35;
      const lCup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.15, 8), styroMat);
      lCup.position.set(lxC + 0.24, 0.595, 4.65);
      const lRug = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.014, 3.2), dirtyRugMat);
      lRug.position.set(lxC + 0.1, 0.01, 4.4);
      const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 1.95), wroughtIronBarMat);
      tvFrame.position.set(-2.04, 1.6, 2.2);
      const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.02, 1.82), tvScreenMat);
      tvScreen.position.set(-2.05, 1.6, 2.2);
      const loungeMural = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.55), muralMat);
      loungeMural.rotation.y = -Math.PI / 2;
      loungeMural.position.set(-2.02, 2.1, 6.8);
      roomGroup.add(sofaBase, sofaBack, sofaCush, coffeeTop, lPizza, lCup, lRug, tvFrame, tvScreen, loungeMural);
      addLeanTableSet(roomGroup, lxC + 0.08, 0.52, 4.72, 0.25);
      addTrashBagCluster(roomGroup, -innerHalfX + 0.6, 0, 7.2, 1, false);
      addLocalBox(-innerHalfX + 0.65, 0.5, 4.4, 1.1, 1.0, 3.6, darkWoodMat, true, false);
      addLocalBox(lxC, 0.32, 4.4, 1.1, 0.55, 1.9, lightWoodTableMat, true, false);
      // Register Piru lounge couch hangout seats & front porch bench
      addHangoutSeat(-innerHalfX + 0.84, 3.55, 0.56, lxC, 3.55, 'couch', 'both', 0.92);
      addHangoutSeat(-innerHalfX + 0.84, 5.2, 0.56, lxC, 5.2, 'couch', 'smoke', 0.92);
      addPorchBench(-3.2, halfZ + 1.05, -3.2, halfZ + 4.5, 'both');

      // Front-Right: Gritty Image 5 Trap Kitchen & Dining
      const rxC = (1.97 + innerHalfX) / 2;
      addBareCeilingBulb(rxC, 4.2);
      const kPad = new THREE.Mesh(new THREE.BoxGeometry(innerHalfX - 2.3, 0.028, innerHalfZ - 0.5), kitchenTileMat);
      kPad.position.set(rxC, 0.016, innerHalfZ / 2);
      const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.05, 0.9), fridgeMat);
      fridge.position.set(innerHalfX - 0.55, 1.03, 1.3);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 3.1), sageCabinetMat);
      cab.position.set(innerHalfX - 0.55, 0.44, 3.5);
      const stove = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.9, 0.96), stoveEnamelMat);
      stove.position.set(innerHalfX - 0.55, 0.45, 5.75);
      const dinTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.15), lightWoodTableMat);
      dinTop.position.set(rxC - 0.45, 0.82, 6.6);
      const dinAsh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.035, 10), ashTrayMat);
      dinAsh.position.set(rxC - 0.2, 0.88, 6.55);
      const dinCup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.15, 8), styroMat);
      dinCup.position.set(rxC - 0.72, 0.935, 6.72);
      roomGroup.add(kPad, fridge, cab, stove, dinTop, dinAsh, dinCup);
      addDirtyKitchenClutter(innerHalfX, 3.5, -1);
      addLocalBox(innerHalfX - 0.55, 0.7, 3.8, 0.98, 1.4, 6.2, sageCabinetMat, true, false);
      addLocalBox(rxC - 0.45, 0.48, 6.6, 1.8, 0.9, 1.2, lightWoodTableMat, true, false);

      // Rear-Left: Piru Bunk & Sneaker Stash Room (unmade bed, stacked shoeboxes, torn wall, floor grime)
      addBareCeilingBulb(lxC, -4.5);
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.34, 1.95), darkWoodMat);
      bedFrame.position.set(-innerHalfX + 1.35, 0.17, -innerHalfZ + 1.5);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 1.84), bedroomMattressMat);
      mattress.position.set(-innerHalfX + 1.35, 0.48, -innerHalfZ + 1.5);
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.31, 1.88), gangFabricMat);
      blanket.position.set(-innerHalfX + 1.65, 0.49, -innerHalfZ + 1.5);
      blanket.rotation.y = 0.14;
      const dresser = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.0, 2.0), darkWoodMat);
      dresser.position.set(-innerHalfX + 0.5, 0.5, -2.6);
      // Stacked sneaker boxes & crumpled clothes beside dresser
      for (let sb = 0; sb < 3; sb++) {
        const sbox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.24), sb === 1 ? sodaRedMat : cardboardMat);
        sbox.position.set(-innerHalfX + 0.55, 1.08 + sb * 0.165, -2.1);
        sbox.rotation.y = sb * 0.22 - 0.15;
        roomGroup.add(sbox);
      }
      roomGroup.add(bedFrame, mattress, blanket, dresser);
      addWallDamagePatch(-innerHalfX + 0.04, 1.8, -5.0, 1.7, 1.9, Math.PI / 2);
      addFloorGrimePatch(lxC, -4.4, 2.2, 2.2, 0.4);
      addLocalBox(-innerHalfX + 1.35, 0.45, -innerHalfZ + 1.5, 2.35, 0.9, 2.0, darkWoodMat, true, false);

      // Rear-Right: Fortified Red-Brick Armory Vault
      addBareCeilingBulb(rxC, -4.5);
      const stashX = rxC;
      const stashZ = -innerHalfZ + 1.35;
      buildArmoryStashCluster(stashX, stashZ, 2.04, 1);
      const pineBack = new THREE.Mesh(new THREE.PlaneGeometry(innerHalfX - 2.1, h - 0.4), pinePlankWallMat);
      pineBack.position.set(rxC, h / 2 - 0.1, -innerHalfZ + 0.05);
      roomGroup.add(pineBack);
      addTrashBagCluster(roomGroup, innerHalfX - 0.72, 0, -1.25, 1, false);

      stashTriggerLocal = { x: stashX, z: stashZ + 1.95 };
      coverCoords = [[0, 0], [lxC, 2.5], [rxC, 3.0], [rxC, -4.5]];
    } else if (opts.gang === 'westend') {
      // -----------------------------------------------------------------------
      // GRAPE STREET CRIPS HQ (19m x 25m): WEATHERED GROVE ST. VILLA + VIP BAR + STUDIO + POOL PARLOR!
      // -----------------------------------------------------------------------
      buildInteriorPartition(false, -2.5, -innerHalfZ, 3.8, [-8.2, -0.4], intDoorW, intDoorH, -1, vintageWallpaperMat);
      buildInteriorPartition(true, 3.8, -innerHalfX, -2.62, [], 2.0, intDoorH, 1, vintageWallpaperMat);
      buildInteriorPartition(true, -4.6, -innerHalfX, -2.62, [-5.8], 2.1, intDoorH, 1, vintageWallpaperMat);
      buildInteriorPartition(false, 2.5, -innerHalfZ, -2.2, [-7.4], intDoorW, intDoorH, 1, vintageWallpaperMat);
      buildInteriorPartition(true, -2.2, 2.62, innerHalfX, [5.8], 2.2, intDoorH, 1, vintageWallpaperMat);

      // Rear hallway vintage wood plank patch + Image 3 hallway debris + torn plaster walls
      const rearWoodFloor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.028, innerHalfZ + 2.4), interiorWoodFloorMat);
      rearWoodFloor.position.set(0, 0.016, (-innerHalfZ + 2.4) / 2);
      roomGroup.add(rearWoodFloor);
      addHallwayDebris(0, 2.8, -innerHalfZ + 1.0);
      addWallDamagePatch(-2.34, 1.85, 1.6, 1.9, 2.1, Math.PI / 2);
      addWallDamagePatch(innerHalfX - 0.04, 1.8, 9.2, 2.0, 2.1, -Math.PI / 2);
      addFloorGrimePatch(0, 8.6, 3.2, 2.6, 0.25);

      // Open Great Room Front-Left: Purple-Lit VIP Wet Bar with messy bottles, Solo cups & spills!
      const barX = -5.6;
      const barZ = 8.4;
      addBareCeilingBulb(barX, barZ - 2.2);
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.06, 0.88), darkWoodMat);
      barBase.position.set(barX, 0.53, barZ);
      const barTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.65, 0.09, 1.08),
        new THREE.MeshStandardMaterial({ color: 0x1b1a24, roughness: 0.34, metalness: 0.16 })
      );
      barTop.position.set(barX, 1.1, barZ);
      const barLed = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.06, 0.06), gangAccentGlowMat);
      barLed.position.set(barX, 0.14, barZ - 0.46);
      roomGroup.add(barBase, barTop, barLed);
      // Messy liquor bottles, lean styro cups & spilled sticky puddle on floor
      for (let bi = 0; bi < 5; bi++) {
        const btl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.046, 0.24, 8),
          bi % 2 === 0 ? leanMat : sodaRedMat
        );
        btl.position.set(barX - 1.6 + bi * 0.72, 1.26, barZ + (bi % 2) * 0.18 - 0.08);
        roomGroup.add(btl);
      }
      addFloorGrimePatch(barX + 0.3, barZ - 1.5, 3.6, 1.8, -0.15);
      addTrashBagCluster(roomGroup, -innerHalfX + 0.65, 0, barZ + 1.85, 2, false);
      addLocalBox(barX, 0.56, barZ, 4.5, 1.14, 0.98, darkWoodMat, true, false);
      for (let si = 0; si < 4; si++) {
        const sx = barX - 1.5 + si * 1.0;
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.24, 0.72, 10), stainlessMat);
        ped.position.set(sx, 0.36, barZ - 0.95);
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.11, 12), gangFabricMat);
        seat.position.set(sx, 0.76, barZ - 0.95);
        roomGroup.add(ped, seat);
      }
      addLeanTableSet(roomGroup, barX + 0.6, 1.145, barZ - 0.12, 0.18);
      // Register VIP Wet Bar stool hangout seats + Grape St. porch chill bench
      addHangoutSeat(barX - 1.5, barZ - 0.98, 0.74, barX - 1.5, barZ + 1.2, 'barstool', 'lean', 0.88);
      addHangoutSeat(barX + 0.5, barZ - 0.98, 0.74, barX + 0.5, barZ + 1.2, 'barstool', 'both', 0.88);
      addPorchBench(3.8, halfZ + 1.05, 3.8, halfZ + 4.5, 'smoke');

      // Open Great Room Front-Right: Full-Size Billiards / Pool Table + Scattered Balls, Cue Stick & Rug!
      const poolX = 5.4;
      const poolZ = 5.2;
      const poolRug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.014, 5.4), dirtyRugMat);
      poolRug.position.set(poolX, 0.01, poolZ);
      const poolBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 3.8), darkWoodMat);
      poolBody.position.set(poolX, 0.44, poolZ);
      const poolFelt = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.06, 3.48), feltGreenMat);
      poolFelt.position.set(poolX, 0.85, poolZ);
      const poolLamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 2.2), gangFabricMat);
      poolLamp.position.set(poolX, 2.9, poolZ);
      const cueStick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 1.55, 6), lightWoodTableMat);
      cueStick.rotation.set(Math.PI / 2, 0, 0.52);
      cueStick.position.set(poolX - 0.35, 0.9, poolZ + 0.75);
      for (const [bx, bz, bMat] of [
        [0.12, -0.45, plateMat],
        [-0.22, -0.78, sodaRedMat],
        [0.28, -0.82, sodaBlueMat],
        [0.02, -0.95, wroughtIronBarMat],
      ] as [number, number, THREE.Material][]) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bMat);
        ball.position.set(poolX + bx, 0.92, poolZ + bz);
        roomGroup.add(ball);
      }
      const poolMural = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), muralMat);
      poolMural.rotation.y = -Math.PI / 2;
      poolMural.position.set(innerHalfX - 0.06, 2.35, 5.2);
      roomGroup.add(poolRug, poolBody, poolFelt, poolLamp, cueStick, poolMural);
      addLocalBox(poolX, 0.48, poolZ, 2.15, 0.9, 3.85, darkWoodMat, true, false);

      // SIGNATURE ROOM (Mid-Left): GRAPE STREET PRO ATLANTA RECORDING STUDIO & ENCLOSED GLASS VOCAL BOOTH!
      const stuX = -(2.62 + innerHalfX) / 2;
      addBareCeilingBulb(stuX + 0.6, -0.8);

      // Shared procedural studio materials (matte charcoal acoustic foam, purple velvet, brushed console metal, gold/platinum plaques)
      const stuDarkWoodMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.78, metalness: 0.04 });
      const stuChassisMat = new THREE.MeshStandardMaterial({ color: 0x191a20, roughness: 0.62, metalness: 0.32 });
      const stuVelvetMat = new THREE.MeshStandardMaterial({
        color: 0x4c1d95,
        roughness: 0.9,
        metalness: 0.02,
        normalMap: textures.fabricNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
      });
      const stuCarpetMat = new THREE.MeshStandardMaterial({
        color: 0x221b2c,
        roughness: 0.96,
        metalness: 0.01,
        normalMap: textures.fabricNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const stuGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.34, metalness: 0.72 });
      const stuPlatinumMat = new THREE.MeshStandardMaterial({ color: 0xd4d8df, roughness: 0.28, metalness: 0.78 });
      const stuWooferMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.68, metalness: 0.08 });
      const stuRecGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
      const stuPurpleLedMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
      const stuGreenLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const stuCyanLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // Procedural DAW multitrack waveform screen canvas texture (reused across dual studio monitors + laptop)
      const dawCanvas = document.createElement('canvas');
      dawCanvas.width = 256;
      dawCanvas.height = 128;
      const dCtx = dawCanvas.getContext('2d');
      if (dCtx) {
        dCtx.fillStyle = '#0d1018';
        dCtx.fillRect(0, 0, 256, 128);
        dCtx.fillStyle = '#1b1f2e';
        dCtx.fillRect(0, 0, 256, 16);
        dCtx.fillStyle = '#60a5fa';
        dCtx.font = 'bold 10px monospace';
        dCtx.fillText('WESTSIDE 4PF STU  142 BPM  REC ●', 8, 12);
        const trackColors = ['#3b82f6', '#22c55e', '#38bdf8', '#facc15', '#ef4444'];
        for (let tIdx = 0; tIdx < 5; tIdx++) {
          const ty = 22 + tIdx * 20;
          dCtx.fillStyle = '#151926';
          dCtx.fillRect(4, ty, 248, 16);
          dCtx.fillStyle = trackColors[tIdx];
          for (let wx = 12; wx < 244; wx += 4) {
            const amp = 2 + Math.abs(Math.sin(wx * 0.17 + tIdx * 1.9) * Math.cos(wx * 0.05 + tIdx)) * 6;
            dCtx.fillRect(wx, ty + 8 - amp, 2, amp * 2);
          }
        }
        // Red playhead vertical bar
        dCtx.fillStyle = '#ef4444';
        dCtx.fillRect(142, 16, 2, 110);
      }
      const dawTex = new THREE.CanvasTexture(dawCanvas);
      dawTex.colorSpace = THREE.SRGBColorSpace;
      const dawScreenMat = new THREE.MeshBasicMaterial({ map: dawTex });

      // Procedural glowing "ON AIR / REC" booth light sign
      const onAirCanvas = document.createElement('canvas');
      onAirCanvas.width = 256;
      onAirCanvas.height = 64;
      const oaCtx = onAirCanvas.getContext('2d');
      if (oaCtx) {
        oaCtx.fillStyle = '#24070a';
        oaCtx.fillRect(0, 0, 256, 64);
        oaCtx.strokeStyle = '#ff2a3c';
        oaCtx.lineWidth = 4;
        oaCtx.strokeRect(4, 4, 248, 56);
        oaCtx.fillStyle = '#ff384b';
        oaCtx.font = 'bold 34px sans-serif';
        oaCtx.textAlign = 'center';
        oaCtx.textBaseline = 'middle';
        oaCtx.fillText('● ON AIR', 128, 34);
      }
      const onAirTex = new THREE.CanvasTexture(onAirCanvas);
      onAirTex.colorSpace = THREE.SRGBColorSpace;
      const onAirMat = new THREE.MeshBasicMaterial({ map: onAirTex });

      // Studio plush floor carpet + purple ambient LED ceiling cove strips + overhead track lighting bar
      const stuCarpet = new THREE.Mesh(new THREE.BoxGeometry(6.05, 0.018, 7.9), stuCarpetMat);
      stuCarpet.position.set(stuX, 0.01, -0.4);
      roomGroup.add(stuCarpet);

      const stuLedLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 7.8), stuPurpleLedMat);
      stuLedLeft.position.set(-innerHalfX + 0.07, h - 0.36, -0.4);
      const stuLedFront = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.05, 0.05), stuPurpleLedMat);
      stuLedFront.position.set(stuX, h - 0.36, 3.66);
      const trackRail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.08), wroughtIronBarMat);
      trackRail.position.set(stuX + 0.4, h - 0.18, 1.45);
      roomGroup.add(stuLedLeft, stuLedFront, trackRail);

      // Acoustic wedge foam wall panels & purple fabric acoustic bass traps along left and front walls
      for (let ai = 0; ai < 6; ai++) {
        const zPanel = -3.85 + ai * 1.28;
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 1.65, 1.02),
          ai % 2 === 0 ? acousticFoamMat : stuVelvetMat
        );
        panel.position.set(-innerHalfX + 0.08, 2.05, zPanel);
        roomGroup.add(panel);
        // Sculpted horizontal acoustic ribs on each panel
        for (let r = 0; r < 4; r++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.94), acousticFoamMat);
          rib.position.set(-innerHalfX + 0.14, 1.48 + r * 0.38, zPanel);
          roomGroup.add(rib);
        }
      }
      // Corner acoustic bass traps
      for (const [btx, btz] of [
        [-innerHalfX + 0.24, 3.52],
        [-innerHalfX + 0.24, -4.34],
        [-2.82, 3.52],
      ]) {
        const trap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.9, 6), acousticFoamMat);
        trap.position.set(btx, 1.45, btz);
        roomGroup.add(trap);
      }

      // Framed Gold & Platinum Record Plaques mounted on the studio right & front walls!
      const addRecordPlaque = (px: number, py: number, pz: number, rotY: number, isPlatinum: boolean) => {
        const pGrp = new THREE.Group();
        pGrp.position.set(px, py, pz);
        pGrp.rotation.y = rotY;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.045), stuChassisMat);
        const backing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.7, 0.05), stuVelvetMat);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.015, 18),
          isPlatinum ? stuPlatinumMat : stuGoldMat
        );
        disc.rotation.x = Math.PI / 2;
        disc.position.set(0, 0.09, 0.028);
        const label = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 12), gangFabricMat);
        label.rotation.x = Math.PI / 2;
        label.position.set(0, 0.09, 0.03);
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.11, 0.012),
          isPlatinum ? stuPlatinumMat : stuGoldMat
        );
        plate.position.set(0, -0.21, 0.028);
        pGrp.add(frame, backing, disc, label, plate);
        roomGroup.add(pGrp);
      };
      addRecordPlaque(-2.68, 2.15, 2.55, -Math.PI / 2, true);
      addRecordPlaque(-2.68, 2.15, 1.68, -Math.PI / 2, false);
      addRecordPlaque(-2.68, 2.15, -2.25, -Math.PI / 2, true);
      addRecordPlaque(-2.68, 2.15, -3.15, -Math.PI / 2, false);

      // 1) ENCLOSED GLASS VOCAL BOOTH (Front-Left corner: x = -8.98..-5.75, z = +1.05..+3.68)
      const boothRightX = -5.75;
      const boothFrontZ = 1.05;
      const boothCenterX = (-innerHalfX + boothRightX) / 2; // ~-7.40
      const boothCenterZ = (boothFrontZ + 3.68) / 2; // ~2.36

      // Booth raised acoustic platform floor + interior dark carpet
      const boothFloor = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.07, 2.62), stuDarkWoodMat);
      boothFloor.position.set(boothCenterX, 0.035, boothCenterZ);
      const boothPad = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.026, 2.42), stuCarpetMat);
      boothPad.position.set(boothCenterX, 0.085, boothCenterZ);
      roomGroup.add(boothFloor, boothPad);

      // Booth Right Wall (faces mixing console at x = boothRightX): low knee wall + framed glass observation window + header!
      const boothKneeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 2.66), stuDarkWoodMat);
      boothKneeR.position.set(boothRightX, 0.49, boothCenterZ);
      const boothHeadR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 2.66), stuDarkWoodMat);
      boothHeadR.position.set(boothRightX, 2.84, boothCenterZ);
      const boothGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.52, 2.38), shopGlassMat);
      boothGlassR.position.set(boothRightX, 1.74, boothCenterZ);
      const boothPostR1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.16), stuDarkWoodMat);
      boothPostR1.position.set(boothRightX, 1.6, boothFrontZ);
      const boothPostR2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.16), stuDarkWoodMat);
      boothPostR2.position.set(boothRightX, 1.6, 3.62);
      // Glowing "ON AIR" sign mounted above the vocal booth window facing the control room!
      const onAirBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.78), stuChassisMat);
      onAirBox.position.set(boothRightX + 0.11, 2.86, boothCenterZ);
      const onAirFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), onAirMat);
      onAirFace.rotation.y = Math.PI / 2;
      onAirFace.position.set(boothRightX + 0.175, 2.86, boothCenterZ);
      roomGroup.add(boothKneeR, boothHeadR, boothGlassR, boothPostR1, boothPostR2, onAirBox, onAirFace);
      addLocalBox(boothRightX, 1.5, boothCenterZ, 0.22, 3.0, 2.66, stuDarkWoodMat, true, false);

      // Booth Front Wall (z = boothFrontZ) with walk-in booth doorway on left (x = -8.65..-7.35) + observation glass on right!
      const boothKneeF = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.98, 0.16), stuDarkWoodMat);
      boothKneeF.position.set(-6.54, 0.49, boothFrontZ);
      const boothHeadF = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.72, 0.16), stuDarkWoodMat);
      boothHeadF.position.set(boothCenterX, 2.84, boothFrontZ);
      const boothGlassF = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.52, 0.06), shopGlassMat);
      boothGlassF.position.set(-6.54, 1.74, boothFrontZ);
      const boothDoorPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.52, 0.18), stuDarkWoodMat);
      boothDoorPost.position.set(-7.35, 1.26, boothFrontZ);
      // Booth acoustic ceiling soffit with warm downlight glow inside
      const boothCeiling = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.14, 2.66), acousticFoamMat);
      boothCeiling.position.set(boothCenterX, 3.18, boothCenterZ);
      const boothRecLight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 10), stuPurpleLedMat);
      boothRecLight.position.set(boothCenterX, 3.1, boothCenterZ);
      roomGroup.add(boothKneeF, boothHeadF, boothGlassF, boothDoorPost, boothCeiling, boothRecLight);
      addLocalBox(-6.54, 1.5, boothFrontZ, 1.66, 3.0, 0.22, stuDarkWoodMat, true, false);

      // Studio Condenser Mic Boom Stand + Shock Mount + Gold Capsule + Pop Filter + Hanging Headphones + Lyric Stand!
      const micX = boothCenterX + 0.32;
      const micZ = boothCenterZ + 0.02;
      const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.045, 14), wroughtIronBarMat);
      micBase.position.set(micX, 0.1, micZ);
      const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.38, 8), stainlessMat);
      micPole.position.set(micX, 0.79, micZ);
      const boomArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6), stainlessMat);
      boomArm.rotation.z = Math.PI / 2 - 0.35;
      boomArm.position.set(micX - 0.18, 1.52, micZ);
      const shockMount = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 6, 14), stuChassisMat);
      shockMount.rotation.x = Math.PI / 2;
      shockMount.position.set(micX - 0.38, 1.56, micZ);
      const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.14, 10), stuChassisMat);
      micBody.position.set(micX - 0.38, 1.56, micZ);
      const micCapsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.045, 6, 10), stuGoldMat);
      micCapsule.position.set(micX - 0.38, 1.64, micZ);
      const popRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 6, 16), stuChassisMat);
      popRing.rotation.y = Math.PI / 2;
      popRing.position.set(micX - 0.5, 1.62, micZ);
      const popMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.008, 14), acousticFoamMat);
      popMesh.rotation.z = Math.PI / 2;
      popMesh.position.set(micX - 0.5, 1.62, micZ);
      // Lyric music stand beside mic with notebook page
      const lyricPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.05, 6), wroughtIronBarMat);
      lyricPole.position.set(micX - 0.22, 0.6, micZ + 0.55);
      const lyricTray = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.025), stuChassisMat);
      lyricTray.position.set(micX - 0.22, 1.15, micZ + 0.55);
      lyricTray.rotation.set(-0.5, -0.45, 0);
      const lyricPage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.012), plateMat);
      lyricPage.position.set(micX - 0.23, 1.16, micZ + 0.53);
      lyricPage.rotation.set(-0.5, -0.45, 0);
      roomGroup.add(
        micBase,
        micPole,
        boomArm,
        shockMount,
        micBody,
        micCapsule,
        popRing,
        popMesh,
        lyricPole,
        lyricTray,
        lyricPage
      );

      // Register Vocal Booth Rapper Spot! (stands facing +X toward the condenser mic & console window)
      addHangoutSeat(micX - 0.96, micZ, 0.08, micX, micZ, 'studio_booth', 'mic', 0.0);

      // 2) PRO 24-CHANNEL MIXING CONSOLE, DUAL DAW SCREENS, MIDI KEYBOARD, STUDIO MONITORS & PRODUCER CHAIR
      // Positioned right outside the booth glass at x = -4.62, z = 2.36 facing -X into the vocal booth!
      const conX = -4.62;
      const conZ = 2.36;
      const consoleGrp = new THREE.Group();
      consoleGrp.position.set(conX, 0, conZ);
      consoleGrp.rotation.y = Math.PI / 2; // local -Z points toward -X (vocal booth window!)

      // Sleek wood & black studio desk with angled legs + monitor bridge riser
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 1.05), stuDarkWoodMat);
      deskTop.position.set(0, 0.78, 0);
      const deskRiser = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 0.36), stuChassisMat);
      deskRiser.position.set(0, 0.9, -0.32);
      for (const lx of [-1.05, 1.05]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.92), stuChassisMat);
        leg.position.set(lx, 0.38, 0);
        consoleGrp.add(leg);
      }
      // Angled 24-channel mixing console chassis with wooden side cheeks, fader banks & LED level meters
      const boardBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.56), stuChassisMat);
      boardBody.position.set(0, 0.87, 0.08);
      boardBody.rotation.x = 0.18;
      for (const cx of [-0.71, 0.71]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.6), stuDarkWoodMat);
        cheek.position.set(cx, 0.87, 0.08);
        cheek.rotation.x = 0.18;
        consoleGrp.add(cheek);
      }
      // Tactile fader rails + glowing VU meter strips across the console
      for (let fi = 0; fi < 10; fi++) {
        const fx = -0.54 + fi * 0.12;
        const faderSlot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.22), wroughtIronBarMat);
        faderSlot.position.set(fx, 0.935, 0.14);
        faderSlot.rotation.x = 0.18;
        const faderCap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.032), plateMat);
        faderCap.position.set(fx, 0.946, 0.08 + ((fi * 37) % 10) * 0.014);
        faderCap.rotation.x = 0.18;
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.012, 0.06),
          fi % 3 === 0 ? stuPurpleLedMat : fi % 3 === 1 ? stuGreenLedMat : stuCyanLedMat
        );
        led.position.set(fx, 0.962, -0.05);
        led.rotation.x = 0.18;
        consoleGrp.add(faderSlot, faderCap, led);
      }
      // 49-key MIDI Controller Keyboard on left side of desk
      const midiBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.24), stuChassisMat);
      midiBody.position.set(-0.78, 0.84, 0.34);
      midiBody.rotation.y = 0.22;
      const midiKeys = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.018, 0.12), plateMat);
      midiKeys.position.set(-0.78, 0.87, 0.39);
      midiKeys.rotation.y = 0.22;
      // Dual Widescreen Studio DAW Monitors on riser
      for (const mx of [-0.42, 0.42]) {
        const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), stuChassisMat);
        monStand.position.set(mx, 1.08, -0.34);
        const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.045), stuChassisMat);
        monFrame.position.set(mx, 1.28, -0.34);
        monFrame.rotation.y = mx < 0 ? 0.12 : -0.12;
        const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.39), dawScreenMat);
        monScreen.position.set(mx + (mx < 0 ? 0.004 : -0.004), 1.28, -0.314);
        monScreen.rotation.y = mx < 0 ? 0.12 : -0.12;
        consoleGrp.add(monStand, monFrame, monScreen);
      }
      // Dual Near-Field Studio Monitor Speakers (yellow Kevlar woofers + dome tweeters!) + Floor Subwoofer
      for (const sx of [-1.04, 1.04]) {
        const spkBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.3), stuChassisMat);
        spkBox.position.set(sx, 1.19, -0.3);
        spkBox.rotation.y = sx < 0 ? 0.22 : -0.22;
        const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.025, 16), stuWooferMat);
        woofer.rotation.x = Math.PI / 2;
        woofer.position.set(0, -0.06, 0.145);
        const tweeter = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), stuChassisMat);
        tweeter.position.set(0, 0.11, 0.145);
        const pwrDot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.01), stuRecGlowMat);
        pwrDot.position.set(0, -0.175, 0.152);
        spkBox.add(woofer, tweeter, pwrDot);
        consoleGrp.add(spkBox);
      }
      const subBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.48), stuChassisMat);
      subBox.position.set(-0.72, 0.23, -0.18);
      // Studio double-cup lean sitting right on the mixing desk!
      const deskCupOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.11, 10), styroMat);
      deskCupOuter.position.set(0.88, 0.875, 0.22);
      const deskCupInner = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.035, 0.11, 10), styroMat);
      deskCupInner.position.set(0.88, 0.895, 0.22);
      const deskCupLean = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.008, 10), leanMat);
      deskCupLean.position.set(0.88, 0.946, 0.22);
      consoleGrp.add(deskTop, deskRiser, boardBody, midiBody, midiKeys, subBox, deskCupOuter, deskCupInner, deskCupLean);
      roomGroup.add(consoleGrp);
      addLocalBox(conX, 0.56, conZ, 1.12, 1.12, 2.4, stuDarkWoodMat, true, false);

      // Producer Swivel Office Chair right behind the console (registered as studio_chair seat!)
      const pChairX = -3.58;
      const pChairZ = 2.36;
      const pChairGrp = new THREE.Group();
      pChairGrp.position.set(pChairX, 0, pChairZ);
      const pStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8), stainlessMat);
      pStem.position.y = 0.24;
      const pStar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 5), stuChassisMat);
      pStar.position.y = 0.05;
      const pSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.54), stuChassisMat);
      pSeat.position.y = 0.49;
      const pBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 0.52), stuVelvetMat);
      pBack.position.set(0.24, 0.84, 0);
      pBack.rotation.z = -0.1;
      pChairGrp.add(pStem, pStar, pSeat, pBack);
      roomGroup.add(pChairGrp);
      addHangoutSeat(pChairX - 0.04, pChairZ, 0.54, conX, conZ, 'studio_chair', 'both', 0.85);

      // 3) PLUSH GRAPE ST. STUDIO LOUNGE COUCH & LEAN COFFEE TABLE (Mid/Rear-Left: x = -8.92..-7.82, z = -3.35..-0.15)
      const scX = -innerHalfX + 0.68;
      const scZ = -1.75;
      const scBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 3.25), stuDarkWoodMat);
      scBase.position.set(scX, 0.18, scZ);
      const scBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 3.25), stuVelvetMat);
      scBack.position.set(-innerHalfX + 0.25, 0.66, scZ);
      const scCush = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 3.05), stuVelvetMat);
      scCush.position.set(scX + 0.07, 0.47, scZ);
      for (const armZ of [-1.54, 1.54]) {
        const scArm = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.54, 0.22), stuVelvetMat);
        scArm.position.set(scX + 0.02, 0.42, scZ + armZ);
        roomGroup.add(scArm);
      }
      // Studio Coffee Table loaded with double cups, purple lean bottle, rolling tray, ashtray & pizza box!
      const sTblX = scX + 1.52;
      const sTblZ = scZ;
      const sTblTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 1.72), stuDarkWoodMat);
      sTblTop.position.set(sTblX, 0.46, sTblZ);
      for (const [lx, lz] of [[-0.36, -0.72], [0.36, -0.72], [-0.36, 0.72], [0.36, 0.72]]) {
        const sLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), wroughtIronBarMat);
        sLeg.position.set(sTblX + lx, 0.22, sTblZ + lz);
        roomGroup.add(sLeg);
      }
      const sPizza = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.05, 0.44),
        [cardboardMat, cardboardMat, pizzaBoxMat, cardboardMat, cardboardMat, cardboardMat]
      );
      sPizza.position.set(sTblX + 0.05, 0.52, sTblZ - 0.48);
      sPizza.rotation.y = 0.28;
      roomGroup.add(scBase, scBack, scCush, sTblTop, sPizza);
      addLeanTableSet(roomGroup, sTblX - 0.02, 0.495, sTblZ + 0.24, -0.3);
      addLocalBox(scX, 0.46, scZ, 1.12, 0.92, 3.28, stuDarkWoodMat, true, false);
      addLocalBox(sTblX, 0.28, sTblZ, 0.96, 0.52, 1.76, stuDarkWoodMat, true, false);

      // Register 2 plush Studio Lounge Couch seats (homies chilling, smoking blunts & sipping lean in the studio!)
      addHangoutSeat(scX + 0.16, scZ - 0.68, 0.54, sTblX, scZ - 0.68, 'couch', 'both', 0.9);
      addHangoutSeat(scX + 0.16, scZ + 0.68, 0.54, sTblX, scZ + 0.68, 'couch', 'lean', 0.9);

      // Rear-Left: Grape St. Master Suite (unmade mattress, dirty rug, torn plaster patch)
      addBareCeilingBulb(stuX, -7.8);
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 2.2), darkWoodMat);
      bedFrame.position.set(-innerHalfX + 1.5, 0.18, -innerHalfZ + 2.1);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.28, 2.08), bedroomMattressMat);
      mattress.position.set(-innerHalfX + 1.5, 0.49, -innerHalfZ + 2.1);
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.31, 2.12), gangFabricMat);
      blanket.position.set(-innerHalfX + 1.85, 0.5, -innerHalfZ + 2.1);
      blanket.rotation.y = -0.12;
      roomGroup.add(bedFrame, mattress, blanket);
      addWallDamagePatch(-innerHalfX + 0.04, 1.85, -7.2, 1.8, 2.0, Math.PI / 2);
      addLocalBox(-innerHalfX + 1.5, 0.45, -innerHalfZ + 2.1, 2.6, 0.9, 2.25, darkWoodMat, true, false);

      // Rear-Right: Counting Room & Armory Vault (Image 6 clutter + stacks of cash + pizza box!)
      const rxC = (2.62 + innerHalfX) / 2;
      addBareCeilingBulb(rxC, -6.5);
      const stashZ = -innerHalfZ + 1.55;
      buildArmoryStashCluster(rxC, stashZ, 2.68, 1);
      const countTbl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 1.0), darkWoodMat);
      countTbl.position.set(rxC, 0.39, -5.0);
      for (let ci = 0; ci < 5; ci++) {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.16), cashGreenMat);
        stack.position.set(rxC - 0.72 + ci * 0.36, 0.84, -5.0 + (ci % 2) * 0.14);
        stack.rotation.y = ci * 0.2;
        roomGroup.add(stack);
      }
      roomGroup.add(countTbl);
      addTrashBagCluster(roomGroup, innerHalfX - 0.75, 0, -3.2, 1, false);
      addLocalBox(rxC, 0.45, -5.0, 2.15, 0.88, 1.05, darkWoodMat, true, false);

      stashTriggerLocal = { x: rxC, z: stashZ + 2.1 };
      coverCoords = [[0, 3.0], [0, -2.5], [5.4, 1.2], [rxC, -7.2]];
    } else if (opts.gang === 'edgewood') {
      // -----------------------------------------------------------------------
      // ATL SLIME LOFT HQ (24m x 23m, h=5.7m): GRIMY INDUSTRIAL GARAGE LOFT + OIL SPILLS + CATWALK + CAGE!
      // -----------------------------------------------------------------------
      buildInteriorPartition(false, 2.4, -innerHalfZ, -0.5, [-6.0], 2.8, 3.1, 1);
      buildInteriorPartition(true, -0.5, 2.52, innerHalfX, [6.8], 2.8, 3.1, 1);

      // Bare industrial hanging bulbs across warehouse bay
      for (const [bx, bz] of [[-6.4, 3.2], [0, 5.0], [6.5, 4.5], [-4.5, -5.5], [6.5, -6.5]]) {
        addBareCeilingBulb(bx, bz);
      }

      // SIGNATURE FEATURE 1 (Left-Front Bay): OIL-STAINED CUSTOM TUNER GARAGE BAY + 2-POST LIFT + CHARGER!
      const bayX = -6.4;
      const bayZ = 3.2;
      const bayPad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.02, 10.6), grimyConcreteFloorMat);
      bayPad.position.set(bayX, 0.01, bayZ);
      roomGroup.add(bayPad);
      // Heavy motor-oil spill puddles & oil drip pan directly beneath the Charger!
      addFloorGrimePatch(bayX, bayZ + 0.6, 3.8, 5.2, 0.12);
      addFloorGrimePatch(bayX + 2.4, bayZ - 3.6, 2.8, 2.6, -0.4);
      const dripPan = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 1.15), wroughtIronBarMat);
      dripPan.position.set(bayX + 1.45, 0.05, bayZ + 1.2);
      roomGroup.add(dripPan);

      const liftMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.56, metalness: 0.48 });
      for (const lx of [-2.25, 2.25]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.85, 0.38), liftMat);
        col.position.set(bayX + lx, 1.92, bayZ);
        col.castShadow = true;
        roomGroup.add(col);
        addLocalBox(bayX + lx, 1.92, bayZ, 0.42, 3.85, 0.44, liftMat, true, false);
      }
      const liftBar = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.24, 0.28), liftMat);
      liftBar.position.set(bayX, 3.85, bayZ);
      roomGroup.add(liftBar);

      const projectCar = buildVehicleModel(0x4d9e19, 'charger', textures.contactShadow, textures.glowHalo, textures.tireNormal, {
        underglowColor: 0x84cc16,
      });
      projectCar.position.set(bayX, 0.04, bayZ);
      projectCar.rotation.y = Math.PI;
      roomGroup.add(projectCar);
      addLocalBox(bayX, 0.85, bayZ, 2.35, 1.5, 4.9, liftMat, true, false);

      // Mechanics Rolling Tool Chest, Stacked Slick Tires, Oil Jugs & Trash Bags along West Wall
      const toolChest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 2.1), liftMat);
      toolChest.position.set(-innerHalfX + 0.52, 0.62, 6.4);
      roomGroup.add(toolChest);
      for (let ti = 0; ti < 4; ti++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 8, 16), gymRubberMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(-innerHalfX + 0.65, 0.16 + ti * 0.28, -2.4);
        roomGroup.add(tire);
      }
      // Spare exhaust pipe, red oil jugs & messy garage trash cluster
      const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 8), stainlessMat);
      exhaustPipe.rotation.set(Math.PI / 2, 0, 0.35);
      exhaustPipe.position.set(-innerHalfX + 1.55, 0.06, -3.2);
      roomGroup.add(exhaustPipe);
      addTrashBagCluster(roomGroup, -innerHalfX + 0.85, 0, 8.8, 2, true);
      addWallDamagePatch(-innerHalfX + 0.04, 2.1, 1.8, 2.3, 2.4, Math.PI / 2);

      // SIGNATURE FEATURE 2 (Upper Rear Wall at y=3.45m): ELEVATED STEEL MEZZANINE CATWALK + STASH CRATES!
      const catwalk = new THREE.Mesh(new THREE.BoxGeometry(spanX - 1.4, 0.18, 2.2), corrugatedSteelMat);
      catwalk.position.set(0, 3.45, -innerHalfZ + 1.2);
      catwalk.castShadow = true;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(spanX - 1.4, 0.06, 0.06), wroughtIronBarMat);
      railTop.position.set(0, 4.48, -innerHalfZ + 2.26);
      const railMid = railTop.clone();
      railMid.position.y = 4.0;
      roomGroup.add(catwalk, railTop, railMid);
      for (let rx = -innerHalfX + 1.2; rx <= innerHalfX - 1.2; rx += 2.2) {
        const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), wroughtIronBarMat);
        rPost.position.set(rx, 3.98, -innerHalfZ + 2.26);
        roomGroup.add(rPost);
      }
      // Stacked NATO crates & cardboard boxes up on the catwalk
      for (let ci = 0; ci < 3; ci++) {
        const upCrate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.55), ci % 2 === 0 ? ammoCrateMat : cardboardMat);
        upCrate.position.set(-6.5 + ci * 1.4, 3.76, -innerHalfZ + 1.1);
        upCrate.rotation.y = ci * 0.25;
        roomGroup.add(upCrate);
      }
      for (const lx of [-2.4, -1.8]) {
        const lRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.55, 6), wroughtIronBarMat);
        lRail.position.set(lx, 1.78, -innerHalfZ + 2.3);
        roomGroup.add(lRail);
      }
      for (let ry = 0.4; ry <= 3.3; ry += 0.36) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 6), wroughtIronBarMat);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(-2.1, ry, -innerHalfZ + 2.3);
        roomGroup.add(rung);
      }

      // Right-Front Bay: Gritty Slime Crew Lounge + Cluttered Stainless Stash Prep Bench
      const rxC = (2.52 + innerHalfX) / 2;
      const loungeRug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.014, 4.8), dirtyRugMat);
      loungeRug.position.set(innerHalfX - 2.3, 0.01, 5.2);
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.44, 4.2), darkWoodMat);
      sofaBase.position.set(innerHalfX - 0.7, 0.22, 5.2);
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 4.2), gangFabricMat);
      sofaBack.position.set(innerHalfX - 0.26, 0.68, 5.2);
      const sofaCush = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 3.95), gangFabricMat);
      sofaCush.position.set(innerHalfX - 0.78, 0.52, 5.2);
      const prepBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.88, 1.05), stainlessMat);
      prepBench.position.set(rxC - 0.6, 0.44, 1.8);
      // Clutter on stainless prep bench: wrapped bricks, foil baggies, lean cup, pizza box!
      const pPizza = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.055, 0.5),
        [cardboardMat, cardboardMat, pizzaBoxMat, cardboardMat, cardboardMat, cardboardMat]
      );
      pPizza.position.set(rxC - 1.25, 0.91, 1.8);
      pPizza.rotation.y = 0.2;
      const pBrick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), brickPackMat);
      pBrick.position.set(rxC - 0.1, 0.94, 1.75);
      const pCup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.15, 8), styroMat);
      pCup.position.set(rxC - 0.55, 0.955, 1.98);
      const slimeMural = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), muralMat);
      slimeMural.rotation.y = -Math.PI / 2;
      slimeMural.position.set(innerHalfX - 0.06, 2.55, 5.2);
      roomGroup.add(loungeRug, sofaBase, sofaBack, sofaCush, prepBench, pPizza, pBrick, pCup, slimeMural);
      // Slime Lounge low coffee table with double cups, purple syrup & blunt ashtray
      const slimeTbl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.44, 1.75), darkWoodMat);
      slimeTbl.position.set(innerHalfX - 2.45, 0.22, 5.2);
      roomGroup.add(slimeTbl);
      addLeanTableSet(roomGroup, innerHalfX - 2.45, 0.445, 5.2, 0.4);
      addTrashBagCluster(roomGroup, innerHalfX - 0.9, 0, 8.2, 2, false);
      addFloorGrimePatch(rxC - 0.4, 3.6, 2.8, 2.6, 0.35);
      addLocalBox(innerHalfX - 0.7, 0.5, 5.2, 1.15, 1.0, 4.2, darkWoodMat, true, false);
      addLocalBox(innerHalfX - 2.45, 0.26, 5.2, 0.98, 0.5, 1.78, darkWoodMat, true, false);
      addLocalBox(rxC - 0.6, 0.46, 1.8, 2.65, 0.9, 1.1, stainlessMat, true, false);
      // Register ATL Slime lounge sofa seats & front porch bench
      addHangoutSeat(innerHalfX - 0.9, 4.2, 0.56, innerHalfX - 2.6, 4.2, 'couch', 'both', 0.94);
      addHangoutSeat(innerHalfX - 0.9, 6.1, 0.56, innerHalfX - 2.6, 6.1, 'couch', 'smoke', 0.94);
      addPorchBench(4.1, halfZ + 1.05, 4.1, halfZ + 4.5, 'lean');

      // SIGNATURE FEATURE 3 (Rear-Right Armory Vault): PINE-PLANK SLATWALL + BLACK WIRE-MESH SECURITY CAGE!
      const pineWall = new THREE.Mesh(new THREE.PlaneGeometry(innerHalfX - 2.6, 3.4), pinePlankWallMat);
      pineWall.position.set(rxC, 1.7, -innerHalfZ + 0.06);
      roomGroup.add(pineWall);
      const stashZ = -innerHalfZ + 1.55;
      buildArmoryStashCluster(rxC - 0.8, stashZ, 2.62, 1);
      buildWireSecurityCage(roomGroup, innerHalfX - 1.45, 0, -4.6, 2.2, 2.75, 2.6, 'left');
      addLocalBox(innerHalfX - 1.45, 1.38, -4.6, 2.2, 2.75, 2.6, wroughtIronBarMat, true, false);

      stashTriggerLocal = { x: rxC - 0.8, z: stashZ + 2.15 };
      coverCoords = [[0, 2.0], [0, -5.0], [rxC, 4.2], [rxC - 0.8, -6.2]];
    } else {
      // -----------------------------------------------------------------------
      // HOOVER 30s TRAP HQ (22m x 20m): DAMP CINDER-BLOCK BUNKER + GRITTY BOXING GYM + DIRTY KITCHEN + CAGE!
      // -----------------------------------------------------------------------
      buildInteriorPartition(false, -2.2, -innerHalfZ, innerHalfZ, [-4.8, 4.8], intDoorW, intDoorH, -1);
      buildInteriorPartition(false, 2.2, -innerHalfZ, innerHalfZ, [-4.8, 4.8], intDoorW, intDoorH, 1);
      buildInteriorPartition(true, 0.0, -innerHalfX, -2.32, [-6.0], 2.2, intDoorH, 1);
      buildInteriorPartition(true, 0.0, 2.32, innerHalfX, [6.0], 2.2, intDoorH, 1);

      const lxC = -(2.32 + innerHalfX) / 2;
      const rxC = (2.32 + innerHalfX) / 2;

      // Center Corridor: Image 3 bare bulbs, torn dusty runner, loose boards, wall grime & trash bags
      addHallwayDebris(0, innerHalfZ - 0.9, -innerHalfZ + 0.9);
      addTrashBagCluster(roomGroup, -1.45, 0, innerHalfZ - 1.3, 1, false);
      addWallDamagePatch(-2.05, 1.8, -1.4, 2.0, 2.1, Math.PI / 2);
      addWallDamagePatch(2.05, 1.75, 1.8, 1.8, 1.9, -Math.PI / 2);

      // SIGNATURE FEATURE (Front-Left Room): HOOVER 30s GRITTY STREET WEIGHT ROOM & BOXING GYM!
      addBareCeilingBulb(lxC, 4.8);
      const gymMat = new THREE.Mesh(new THREE.BoxGeometry(innerHalfX - 2.5, 0.025, innerHalfZ - 0.5), gymRubberMat);
      gymMat.position.set(lxC, 0.012, innerHalfZ / 2);
      roomGroup.add(gymMat);
      addFloorGrimePatch(lxC, 3.8, 3.2, 3.0, 0.2);

      const bpX = lxC - 0.6;
      const bpZ = 5.4;
      const benchPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.12, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.68 })
      );
      benchPad.position.set(bpX, 0.48, bpZ);
      const benchBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 1.3), wroughtIronBarMat);
      benchBase.position.set(bpX, 0.22, bpZ);
      for (const sx of [-0.55, 0.55]) {
        const rackPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 0.08), wroughtIronBarMat);
        rackPost.position.set(bpX + sx, 0.64, bpZ - 0.52);
        roomGroup.add(rackPost);
      }
      const barbell = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.25, 10), stainlessMat);
      barbell.rotation.z = Math.PI / 2;
      barbell.position.set(bpX, 1.18, bpZ - 0.52);
      for (const px of [-0.95, -0.84, 0.84, 0.95]) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 14), wroughtIronBarMat);
        plate.rotation.z = Math.PI / 2;
        plate.position.set(bpX + px, 1.18, bpZ - 0.52);
        roomGroup.add(plate);
      }
      // Extra loose weight plates on floor, sweat towel & plastic water jug!
      for (let fp = 0; fp < 2; fp++) {
        const floorPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.04, 12), wroughtIronBarMat);
        floorPlate.position.set(bpX + 1.35 + fp * 0.14, 0.045 + fp * 0.042, bpZ + 0.55);
        roomGroup.add(floorPlate);
      }
      const gymTowel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.44), plateMat);
      gymTowel.position.set(bpX, 0.555, bpZ + 0.42);
      gymTowel.rotation.y = 0.3;
      const waterJug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10), sodaBlueMat);
      waterJug.position.set(bpX - 1.15, 0.16, bpZ + 0.85);
      roomGroup.add(benchPad, benchBase, barbell, gymTowel, waterJug);
      addLocalBox(bpX, 0.62, bpZ, 2.2, 1.24, 1.65, wroughtIronBarMat, true, false);

      const bagX = -3.8;
      const bagZ = 2.4;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h - 2.35, 6), stainlessMat);
      chain.position.set(bagX, h - (h - 2.35) / 2, bagZ);
      const heavyBag = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.24, 0.95, 8, 12),
        new THREE.MeshStandardMaterial({ color: 0x8a2f10, roughness: 0.6, metalness: 0.06 })
      );
      heavyBag.position.set(bagX, 1.55, bagZ);
      heavyBag.castShadow = true;
      roomGroup.add(chain, heavyBag);
      // Exposed timber studs & wall toggle switch in Hoover bunker hallway
      const hooverWallStuds = buildExposedWallStudFrame();
      hooverWallStuds.position.set(-2.08, 1.48, 2.2);
      hooverWallStuds.rotation.y = Math.PI / 2;
      roomGroup.add(hooverWallStuds);

      const dbRack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.82, 2.6), wroughtIronBarMat);
      dbRack.position.set(-innerHalfX + 0.45, 0.41, 4.8);
      const gymMirror = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.85, 3.6),
        new THREE.MeshStandardMaterial({ color: 0x8a929e, metalness: 0.16, roughness: 0.72, envMapIntensity: 0.04 })
      );
      gymMirror.position.set(-innerHalfX + 0.06, 1.92, 4.8);
      roomGroup.add(dbRack, gymMirror);

      // Front-Right: Dirty Bunker Kitchen (Image 5 clutter!) & Strategy Dice Table (checkered pizza box & ashtray!)
      addBareCeilingBulb(rxC, 4.6);
      const kPad = new THREE.Mesh(new THREE.BoxGeometry(innerHalfX - 2.6, 0.028, innerHalfZ - 0.5), kitchenTileMat);
      kPad.position.set(rxC, 0.016, innerHalfZ / 2);
      const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.05, 0.9), fridgeMat);
      fridge.position.set(innerHalfX - 0.55, 1.03, 1.4);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 3.2), sageCabinetMat);
      cab.position.set(innerHalfX - 0.55, 0.44, 3.7);
      const stove = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.9, 0.96), stoveEnamelMat);
      stove.position.set(innerHalfX - 0.55, 0.45, 5.95);
      const stratTbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.35), lightWoodTableMat);
      stratTbl.position.set(rxC - 0.5, 0.82, 5.4);
      const sPizza = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.055, 0.5),
        [cardboardMat, cardboardMat, pizzaBoxMat, cardboardMat, cardboardMat, cardboardMat]
      );
      sPizza.position.set(rxC - 0.8, 0.89, 5.3);
      sPizza.rotation.y = -0.25;
      const sAsh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.035, 10), ashTrayMat);
      sAsh.position.set(rxC - 0.1, 0.88, 5.58);
      const bMural = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), muralMat);
      bMural.rotation.y = Math.PI / 2;
      bMural.position.set(2.38, 2.2, 2.4);
      roomGroup.add(kPad, fridge, cab, stove, stratTbl, sPizza, sAsh, bMural);
      addLeanTableSet(roomGroup, rxC - 0.28, 0.865, 5.38, -0.35);
      addDirtyKitchenClutter(innerHalfX, 3.7, -1);
      addLocalBox(innerHalfX - 0.55, 0.7, 3.7, 0.98, 1.4, 5.8, sageCabinetMat, true, false);
      addLocalBox(rxC - 0.5, 0.45, 5.4, 2.25, 0.88, 1.4, lightWoodTableMat, true, false);

      // Lived-in Hoover 30s Bunker Lounge Couch (against Front-Right interior wall facing strategy table!)
      const hCouchX = 2.96;
      const hCouchZ = 5.4;
      const hBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.4, 2.95), darkWoodMat);
      hBase.position.set(hCouchX, 0.2, hCouchZ);
      const hBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 2.95), gangFabricMat);
      hBack.position.set(2.58, 0.64, hCouchZ);
      const hCush = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.2, 2.75), gangFabricMat);
      hCush.position.set(hCouchX + 0.06, 0.48, hCouchZ);
      roomGroup.add(hBase, hBack, hCush);
      addLocalBox(hCouchX, 0.44, hCouchZ, 1.02, 0.88, 3.0, darkWoodMat, true, false);
      addHangoutSeat(hCouchX + 0.14, hCouchZ - 0.65, 0.54, rxC - 0.5, hCouchZ - 0.65, 'couch', 'both', 0.9);
      addHangoutSeat(hCouchX + 0.14, hCouchZ + 0.65, 0.54, rxC - 0.5, hCouchZ + 0.65, 'couch', 'smoke', 0.9);
      addPorchBench(-3.6, halfZ + 1.05, -3.6, halfZ + 4.5, 'both');

      // Rear-Left: Crew Barracks & Steel Gear Lockers (unmade cots, duffel bags, trash & floor grime)
      addBareCeilingBulb(lxC, -5.0);
      for (const bz of [-3.2, -7.2]) {
        const cot = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 1.15), wroughtIronBarMat);
        cot.position.set(-innerHalfX + 1.3, 0.17, bz);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 1.06), gangFabricMat);
        pad.position.set(-innerHalfX + 1.3, 0.44, bz);
        pad.rotation.y = 0.08;
        const duffel = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 8), trashBagMat);
        duffel.rotation.z = Math.PI / 2;
        duffel.position.set(-innerHalfX + 2.85, 0.18, bz + 0.25);
        roomGroup.add(cot, pad, duffel);
        addLocalBox(-innerHalfX + 1.3, 0.35, bz, 2.2, 0.7, 1.2, wroughtIronBarMat, true, false);
      }
      addHangoutSeat(-innerHalfX + 1.6, -3.2, 0.52, -innerHalfX + 4.2, -3.2, 'cot', 'lean', 0.95);
      for (let li = 0; li < 4; li++) {
        const locker = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.05, 0.62), steelSafeMat);
        locker.position.set(-3.2 - li * 0.62, 1.03, -innerHalfZ + 0.45);
        roomGroup.add(locker);
      }
      addTrashBagCluster(roomGroup, -3.1, 0, -1.2, 1, false);
      addFloorGrimePatch(lxC, -5.2, 2.6, 2.4, -0.3);

      // Rear-Right: Reinforced Concrete Vault + Wire-Mesh Security Cage + Armory Stash!
      addBareCeilingBulb(rxC, -5.2);
      const stashZ = -innerHalfZ + 1.45;
      buildArmoryStashCluster(rxC - 0.3, stashZ, 2.38, 1);
      buildWireSecurityCage(roomGroup, innerHalfX - 1.35, 0, -4.4, 2.1, 2.65, 2.5, 'left');
      addLocalBox(innerHalfX - 1.35, 1.34, -4.4, 2.1, 2.65, 2.5, wroughtIronBarMat, true, false);

      stashTriggerLocal = { x: rxC - 0.3, z: stashZ + 2.05 };
      coverCoords = [[0, 0], [lxC, 2.0], [rxC, 3.0], [rxC, -5.0]];
    }

    // Register [E] Hideout Stash Shop Trigger cleanly right in front of the Stash Table!
    const stashTriggerWorld = toWorldXZ(stashTriggerLocal.x, stashTriggerLocal.z);
    hideoutStores.push({
      id: `${opts.id}_stash`,
      name: `${opts.name} Stash`,
      subtitle: opts.subtitle,
      shopType: 'hideout_stash',
      x: stashTriggerWorld.x,
      z: stashTriggerWorld.z,
      gang: opts.gang,
      isHideout: true,
    });

    minimapBuildings.push({ x: opts.x, z: opts.z, w: opts.w, d: opts.d, gang: opts.gang });
    hideouts.push({
      id: opts.id,
      gang: opts.gang,
      name: opts.name,
      x: opts.x,
      z: opts.z,
      w: opts.w,
      d: opts.d,
    });
    for (const [cx, cz] of coverCoords) {
      const cWorld = toWorldXZ(cx, cz);
      coverSpots.push({ x: cWorld.x, z: cWorld.z, gangBias: opts.gang, role: 'block' });
    }
    activeBuildBaseY = null;
  };

  // Build all 4 Distinct Gang Hideout Compounds (Unique sizes, silhouettes, layouts & signature rooms — zero overlaps!)
  addGangHideout({
    id: 'hideout_eastside',
    gang: 'eastside',
    name: 'Zone 6 4L HQ',
    subtitle: 'Bouldercrest Brick Projects Crib · 25% Crew Discount',
    x: -95.5,
    z: -44.2,
    w: 19,
    d: 17,
    h: 4.35,
    doorFace: 'east',
    facade: 'brick',
    signTex: textures.signHideoutEast,
    muralTex: textures.muralEast,
  });

  addGangHideout({
    id: 'hideout_westend',
    gang: 'westend',
    name: 'Westside 4PF Studio Crib',
    subtitle: 'Bankhead Recording Villa · 25% Crew Discount',
    x: 94.5,
    z: 44.2,
    w: 25,
    d: 19,
    h: 4.95,
    doorFace: 'west',
    facade: 'stucco',
    signTex: textures.signHideoutWest,
    muralTex: textures.muralWest,
  });

  addGangHideout({
    id: 'hideout_edgewood',
    gang: 'edgewood',
    name: 'YSL Slime Loft HQ',
    subtitle: 'Zone 3 High-Bay Warehouse · 25% Crew Discount',
    x: 50.5,
    z: -136,
    w: 24,
    d: 23,
    h: 5.7,
    doorFace: 'south',
    facade: 'concrete',
    signTex: textures.signHideoutEdgewood,
    muralTex: textures.muralEdgewood,
  });

  addGangHideout({
    id: 'hideout_oldnatl',
    gang: 'oldnatl',
    name: 'Southside 85s Bunker HQ',
    subtitle: 'Old Nat’l Concrete Bunker & Gym · 25% Crew Discount',
    x: -50.5,
    z: 136,
    w: 22,
    d: 20,
    h: 4.65,
    doorFace: 'north',
    facade: 'concrete',
    signTex: textures.signHideoutOldNatl,
    muralTex: textures.muralOldNatl,
  });

  // =========================================================================
  // WALK-IN FURNISHED COMMERCIAL SHOP INTERIORS (5 UNIQUE ENTERABLE BUILDINGS!)
  // =========================================================================
  const walkableShopStores: StoreLocation[] = [];

  const makeShopSignTex = (
    title: string,
    sub: string,
    accentHex: string,
    bgHex = '#0d1017'
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = accentHex;
      ctx.fillRect(6, 6, 500, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 256, 58);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(sub, 256, 98);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const makeCheckerFloorTex = (c1: string, c2: string): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      const sq = 32;
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
          ctx.fillRect(x * sq, y * sq, sq, sq);
        }
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 256; i += sq) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 3.5);
    return t;
  };

  const shopBodegaFloorMat = new THREE.MeshStandardMaterial({
    map: makeCheckerFloorTex('#cfc8bc', '#b6afa3'),
    roughness: 0.78,
    metalness: 0.04,
  });
  const shopWingsFloorMat = new THREE.MeshStandardMaterial({
    map: makeCheckerFloorTex('#dcd8d0', '#23262e'),
    roughness: 0.68,
    metalness: 0.06,
  });
  const shopLiquorFloorMat = new THREE.MeshStandardMaterial({
    map: makeCheckerFloorTex('#282530', '#1d1b24'),
    roughness: 0.64,
    metalness: 0.1,
  });
  const shopClinicFloorMat = new THREE.MeshStandardMaterial({
    map: makeCheckerFloorTex('#dce6e4', '#cbd8d6'),
    roughness: 0.56,
    metalness: 0.05,
  });

  const shopCoolerGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    emissive: 0x67e8f9,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const shopWarmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });
  const shopPurpleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf3e8ff,
    emissive: 0xa855f7,
    emissiveIntensity: 0.52,
    roughness: 0.28,
  });
  const shopClinicCrossMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.68,
    roughness: 0.3,
  });
  const shopAcrylicMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.28,
    roughness: 0.12,
    metalness: 0.05,
  });

  const makeStripedAwningTex = (accentHex: string): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const stripes = 8;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? accentHex : '#f1ece2';
      ctx.fillRect(i * sw, 0, sw, 128);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 108, 256, 20);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const makeHvacGrilleTex = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#aeb6bf';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#646d78';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#252a32';
    for (let y = 12; y < 52; y += 7) {
      ctx.fillRect(14, y, 228, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const hvacGrilleMat = new THREE.MeshStandardMaterial({
    map: makeHvacGrilleTex(),
    roughness: 0.42,
    metalness: 0.65,
  });

  const addWalkableShop = (opts: {
    id: string;
    name: string;
    subtitle: string;
    signTitle: string;
    signSub: string;
    shopType: Exclude<ShopType, 'hideout_stash'>;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    doorFace: 'east' | 'west' | 'north' | 'south';
    facade: 'brick' | 'concrete' | 'stucco';
    gang?: GangId;
  }) => {
    const accentHex = SHOP_TYPE_META[opts.shopType].accentHex;
    activeBuildBaseY = getCityElevation(opts.x, opts.z);
    const accentColor = parseInt(accentHex.replace('#', ''), 16);
    const t = 0.44;
    const doorW = 3.2;
    const doorH = 3.0;
    const ceilingY = 4.35;
    const darkMetalMat = wroughtIronBarMat;
    const wallMat =
      opts.facade === 'brick'
        ? brickWallMat
        : opts.facade === 'stucco'
        ? stuccoWallMat
        : neutralWallMat;

    const floorMat =
      opts.shopType === 'wings'
        ? shopWingsFloorMat
        : opts.shopType === 'liquor'
        ? shopLiquorFloorMat
        : opts.shopType === 'armory'
        ? shopArmoryFloorMat
        : opts.shopType === 'clinic'
        ? shopClinicFloorMat
        : shopBodegaFloorMat;

    const innerWallColor =
      opts.shopType === 'clinic'
        ? 0xdce6e4
        : opts.shopType === 'liquor'
        ? 0x231d2c
        : opts.shopType === 'wings'
        ? 0xd9cbb8
        : 0xcfc9be;
    // Zone 6 Armory uses warm knotty-pine horizontal wood-plank interior walls matching the reference image!
    const innerWallMat =
      opts.shopType === 'armory'
        ? pinePlankWallMat
        : new THREE.MeshStandardMaterial({
            color: innerWallColor,
            roughness: 0.88,
            metalness: 0.02,
          });

    const frontOnX = opts.doorFace === 'east' || opts.doorFace === 'west';
    const spanX = frontOnX ? opts.d : opts.w;
    const spanZ = frontOnX ? opts.w : opts.d;
    const rotY =
      opts.doorFace === 'south'
        ? 0
        : opts.doorFace === 'north'
        ? Math.PI
        : opts.doorFace === 'east'
        ? Math.PI / 2
        : -Math.PI / 2;

    const shopGroup = new THREE.Group();
    shopGroup.position.set(opts.x, activeBuildBaseY, opts.z);
    shopGroup.rotation.y = rotY;
    shopGroup.userData.terrainConformed = true;
    scene.add(shopGroup);

    // Exact-footprint recessed stone foundation base sitting strictly beneath shop floor slab
    const shopPlinth = new THREE.Mesh(new THREE.BoxGeometry(spanX - 0.14, 1.35, spanZ - 0.14), plinthMat);
    shopPlinth.position.set(0, -0.68, 0);
    shopPlinth.receiveShadow = true;
    shopGroup.add(shopPlinth);

    const addLocalCollider = (
      lx: number,
      ly: number,
      lz: number,
      lw: number,
      lh: number,
      ld: number,
      mesh: THREE.Object3D
    ) => {
      const cos = Math.round(Math.cos(rotY));
      const sin = Math.round(Math.sin(rotY));
      const wx = opts.x + lx * cos + lz * sin;
      const wz = opts.z - lx * sin + lz * cos;
      const ww = Math.abs(cos) > 0.5 ? lw : ld;
      const wd = Math.abs(cos) > 0.5 ? ld : lw;
      registerBox(mesh, wx, ly, wz, ww, lh, wd, false, opts.gang);
    };

    const addWall = (
      lx: number,
      ly: number,
      lz: number,
      lw: number,
      lh: number,
      ld: number,
      mat: THREE.Material,
      solid = true
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, ld), mat);
      mesh.position.set(lx, ly, lz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      shopGroup.add(mesh);
      if (solid) addLocalCollider(lx, ly, lz, lw, lh, ld, mesh);
      return mesh;
    };

    // 1. Floor slab, finished ceiling & SCULPTED NON-BOXY ARCHITECTURAL ROOF & CORNICE!
    const floor = new THREE.Mesh(new THREE.BoxGeometry(spanX - 0.1, 0.22, spanZ - 0.1), floorMat);
    floor.position.set(0, 0.13, 0);
    floor.receiveShadow = true;
    shopGroup.add(floor);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(spanX + 0.18, opts.h - ceilingY, spanZ + 0.18),
      wallMat
    );
    roof.position.set(0, ceilingY + (opts.h - ceilingY) / 2, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    shopGroup.add(roof);

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(spanX - 0.8, spanZ - 0.8),
      new THREE.MeshStandardMaterial({ color: opts.shopType === 'armory' ? 0xd2c4ad : 0xd8dce0, roughness: 0.9 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ceilingY - 0.02, 0);
    shopGroup.add(ceiling);

    // Sculpted stepped stone cornice molding + Art Deco arched front parapet crown!
    const lowerCornice = new THREE.Mesh(
      new THREE.BoxGeometry(spanX + 0.62, 0.22, spanZ + 0.62),
      trimConcreteMat
    );
    lowerCornice.position.set(0, opts.h - 0.26, 0);
    const upperCornice = new THREE.Mesh(
      new THREE.BoxGeometry(spanX + 0.86, 0.24, spanZ + 0.86),
      trimConcreteMat
    );
    upperCornice.position.set(0, opts.h + 0.12, 0);
    // Stepped center parapet pediment + semi-circular architectural crest medallion!
    const crestW = Math.min(spanX * 0.56, 7.2);
    const frontCrest = new THREE.Mesh(new THREE.BoxGeometry(crestW, 0.82, 0.52), wallMat);
    frontCrest.position.set(0, opts.h + 0.52, spanZ / 2 - 0.12);
    const crestCap = new THREE.Mesh(new THREE.BoxGeometry(crestW + 0.34, 0.16, 0.66), trimConcreteMat);
    crestCap.position.set(0, opts.h + 0.98, spanZ / 2 - 0.12);
    const archCrest = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.54, 16, 1, false, 0, Math.PI),
      trimConcreteMat
    );
    archCrest.rotation.x = Math.PI / 2;
    archCrest.rotation.z = Math.PI / 2;
    archCrest.scale.set(0.65, 1, 1.35);
    archCrest.position.set(0, opts.h + 0.96, spanZ / 2 - 0.12);
    shopGroup.add(lowerCornice, upperCornice, frontCrest, crestCap, archCrest);

    // Sculpted Fluted Corner Columns with Stone Plinths & Capitals (eliminates sharp boxy corners!)
    const colRadius = 0.26;
    for (const cx of [-spanX / 2 + 0.04, spanX / 2 - 0.04]) {
      for (const cz of [-spanZ / 2 + 0.04, spanZ / 2 - 0.04]) {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(colRadius, colRadius * 1.06, opts.h - 0.3, 12),
          trimConcreteMat
        );
        shaft.position.set(cx, (opts.h - 0.3) / 2 + 0.15, cz);
        shaft.castShadow = true;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.72), trimConcreteMat);
        plinth.position.set(cx, 0.275, cz);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.72), trimConcreteMat);
        cap.position.set(cx, opts.h - 0.22, cz);
        shopGroup.add(shaft, plinth, cap);
      }
    }

    // Rooftop Architectural Silhouette (HVAC condenser unit + cylindrical exhaust stack + domed skylight)
    const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.92, 1.45), metalUnitMat);
    hvacUnit.position.set(-spanX * 0.22, opts.h + 0.62, -spanZ * 0.18);
    hvacUnit.castShadow = true;
    const hvacFan = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), darkMetalMat);
    hvacFan.position.set(-spanX * 0.22, opts.h + 1.12, -spanZ * 0.18);
    const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.25, 10), stainlessMat);
    exhaustStack.position.set(spanX * 0.24, opts.h + 0.78, -spanZ * 0.2);
    const exhaustCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 10), stainlessMat);
    exhaustCap.position.set(spanX * 0.24, opts.h + 1.48, -spanZ * 0.2);
    shopGroup.add(hvacUnit, hvacFan, exhaustStack, exhaustCap);

    // 2. Back wall (-Z) & Side walls (-X, +X) with interior finish cladding
    addWall(0, ceilingY / 2, -spanZ / 2 + t / 2, spanX, ceilingY, t, wallMat, true);
    addWall(-spanX / 2 + t / 2, ceilingY / 2, 0, t, ceilingY, spanZ - t * 2, wallMat, true);
    addWall(spanX / 2 - t / 2, ceilingY / 2, 0, t, ceilingY, spanZ - t * 2, wallMat, true);

    // Decorative side wall stone belt-course molding breaking up flat brick/stucco planes
    for (const sx of [-spanX / 2 - 0.04, spanX / 2 + 0.04]) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, spanZ + 0.12), trimConcreteMat);
      belt.position.set(sx, 3.65, 0);
      shopGroup.add(belt);
    }

    const backInner = new THREE.Mesh(new THREE.PlaneGeometry(spanX - t * 2, ceilingY), innerWallMat);
    backInner.position.set(0, ceilingY / 2, -spanZ / 2 + t + 0.02);
    const leftInner = new THREE.Mesh(new THREE.PlaneGeometry(spanZ - t * 2, ceilingY), innerWallMat);
    leftInner.rotation.y = Math.PI / 2;
    leftInner.position.set(-spanX / 2 + t + 0.02, ceilingY / 2, 0);
    const rightInner = new THREE.Mesh(new THREE.PlaneGeometry(spanZ - t * 2, ceilingY), innerWallMat);
    rightInner.rotation.y = -Math.PI / 2;
    rightInner.position.set(spanX / 2 - t - 0.02, ceilingY / 2, 0);
    shopGroup.add(backInner, leftInner, rightInner);

    // 3. Front storefront wall (+Z) with WIDE OPEN 3.2m walk-in doorway + mullioned display windows!
    const sideSegW = (spanX - doorW) / 2;
    if (sideSegW > 0.3) {
      for (const side of [-1, 1]) {
        const segX = side * (doorW / 2 + sideSegW / 2);
        addWall(segX, 0.52, spanZ / 2 - t / 2, sideSegW, 1.04, t, wallMat, true);
        const upperGlassWall = addWall(segX, 2.7, spanZ / 2 - t / 2, sideSegW, 3.3, t, wallMat, true);
        upperGlassWall.visible = false;
        const glassPane = new THREE.Mesh(new THREE.BoxGeometry(sideSegW - 0.36, 2.1, 0.06), shopGlassMat);
        glassPane.position.set(segX, 2.08, spanZ / 2 - t / 2);
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(sideSegW, 1.22, t), wallMat);
        topBeam.position.set(segX, 3.74, spanZ / 2 - t / 2);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(sideSegW + 0.08, 0.14, t + 0.18), trimConcreteMat);
        sill.position.set(segX, 1.04, spanZ / 2 - t / 2 + 0.04);
        // Horizontal transom mullion + center vertical muntin inside display window
        const transom = new THREE.Mesh(new THREE.BoxGeometry(sideSegW - 0.3, 0.06, 0.12), darkMetalMat);
        transom.position.set(segX, 2.68, spanZ / 2 - t / 2 + 0.02);
        const muntin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.08, 0.12), darkMetalMat);
        muntin.position.set(segX, 2.08, spanZ / 2 - t / 2 + 0.02);
        shopGroup.add(glassPane, topBeam, sill, transom, muntin);
      }
    }
    const doorHeader = new THREE.Mesh(
      new THREE.BoxGeometry(doorW + 0.1, ceilingY - doorH, t),
      wallMat
    );
    doorHeader.position.set(0, doorH + (ceilingY - doorH) / 2, spanZ / 2 - t / 2);
    shopGroup.add(doorHeader);

    // Sculpted Storefront Entryway Pilasters + CURVED QUARTER-CYLINDER STRIPED FABRIC AWNING + TIE-RODS!
    for (const dx of [-doorW / 2, doorW / 2]) {
      const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, doorH, 10), darkMetalMat);
      jamb.position.set(dx, doorH / 2, spanZ / 2 - t / 2 + 0.12);
      shopGroup.add(jamb);
    }
    const doorLint = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.24, 0.16, t + 0.14), darkMetalMat);
    doorLint.position.set(0, doorH, spanZ / 2 - t / 2);
    shopGroup.add(doorLint);

    const awningW = spanX - 0.9;
    const awningR = 1.25;
    const awningMat = new THREE.MeshStandardMaterial({
      map: makeStripedAwningTex(accentHex),
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const curvedCanopyGeo = new THREE.CylinderGeometry(
      awningR,
      awningR,
      awningW,
      14,
      1,
      true,
      0,
      Math.PI * 0.52
    );
    curvedCanopyGeo.rotateZ(Math.PI / 2);
    const curvedCanopy = new THREE.Mesh(curvedCanopyGeo, awningMat);
    curvedCanopy.position.set(0, 3.05, spanZ / 2 + 0.02);
    curvedCanopy.castShadow = true;
    // Awning side end-caps + scalloped bottom valance bar + 3 angled wrought-iron support tie-rods!
    const valance = new THREE.Mesh(new THREE.BoxGeometry(awningW, 0.24, 0.05), awningMat);
    valance.position.set(0, 2.94, spanZ / 2 + awningR + 0.02);
    shopGroup.add(curvedCanopy, valance);
    for (const rx of [-awningW * 0.42, 0, awningW * 0.42]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 6), darkMetalMat);
      rod.position.set(rx, 3.72, spanZ / 2 + 0.62);
      rod.rotation.x = 0.78;
      shopGroup.add(rod);
    }

    // Illuminated Storefront Fascia Sign framed in dark beveled steel trim
    const signTex = makeShopSignTex(opts.signTitle, opts.signSub, accentHex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.42,
      roughness: 0.4,
    });
    signMat.userData.emissiveScale = 0.75;
    emissiveMaterials.push(signMat);
    const signW = Math.min(spanX - 1.4, 8.8);
    const signFrame = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.24, 1.66, 0.26), darkMetalMat);
    signFrame.position.set(0, 5.02, spanZ / 2 + 0.14);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(signW, 1.44, 0.1), signMat);
    signBoard.position.set(0, 5.02, spanZ / 2 + 0.25);
    shopGroup.add(signFrame, signBoard);

    // 4. Interior Ceiling Lighting
    const lightTint =
      opts.shopType === 'clinic'
        ? 0xdcfce7
        : opts.shopType === 'liquor'
        ? 0xe9d5ff
        : opts.shopType === 'armory'
        ? 0xfff3de
        : 0xfff0d4;
    const panelMat = new THREE.MeshBasicMaterial({ color: lightTint });
    for (const lx of [-spanX * 0.24, spanX * 0.24]) {
      const fix = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), panelMat);
      fix.position.set(lx, ceilingY - 0.08, -0.4);
      shopGroup.add(fix);
    }
    const shopPtLight = new THREE.PointLight(lightTint, 1.9, 16, 1.8);
    shopPtLight.position.set(0, ceilingY - 0.4, -0.4);
    shopGroup.add(shopPtLight);

    // 5. SCULPTED BESPOKE FURNISHED INTERIOR PER SHOP TYPE!
    const counterZ = -spanZ / 2 + 2.5;
    const counterMat =
      opts.shopType === 'clinic'
        ? new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
        : opts.shopType === 'armory'
        ? new THREE.MeshStandardMaterial({ color: 0x2c3038, metalness: 0.62, roughness: 0.44 })
        : new THREE.MeshStandardMaterial({ color: 0x4b3424, roughness: 0.66 });

    // Rounded Bullnose Service Counter (cylindrical end-caps eliminate sharp boxy slab!)
    const counterW = Math.min(spanX * 0.52, 5.8);
    addWall(0, 0.55, counterZ, counterW, 1.1, 0.92, counterMat, true);
    const topDarkMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.38 });
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(counterW, 0.07, 1.06), topDarkMat);
    counterTop.position.set(0, 1.12, counterZ);
    shopGroup.add(counterTop);
    for (const side of [-1, 1]) {
      const endCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.1, 14), counterMat);
      endCyl.position.set(side * (counterW / 2), 0.55, counterZ);
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.07, 14), topDarkMat);
      endCap.position.set(side * (counterW / 2), 1.12, counterZ);
      shopGroup.add(endCyl, endCap);
    }
    // Illuminated LED accent kickstrip along front bottom of counter
    const kickLed = new THREE.Mesh(
      new THREE.BoxGeometry(counterW - 0.2, 0.06, 0.04),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    kickLed.position.set(0, 0.14, counterZ + 0.47);
    const reg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.38), darkMetalMat);
    reg.position.set(-counterW * 0.25, 1.32, counterZ);
    const regScreen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.04), shopCoolerGlowMat);
    regScreen.position.set(-counterW * 0.25, 1.46, counterZ + 0.14);
    shopGroup.add(kickLed, reg, regScreen);

    if (opts.shopType === 'bodega') {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(counterW - 0.2, 1.1, 0.04), shopAcrylicMat);
      guard.position.set(0, 1.68, counterZ + 0.42);
      shopGroup.add(guard);

      // Rounded-end-cap snack & grocery aisles
      const snackColors = [0xef4444, 0xf59e0b, 0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316];
      for (const ax of [-3.4, 3.4]) {
        addWall(ax, 0.85, 1.1, 1.02, 1.7, 4.8, darkMetalMat, true);
        for (const ez of [-1.3, 3.5]) {
          const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 1.7, 12), darkMetalMat);
          endCap.position.set(ax, 0.85, ez);
          shopGroup.add(endCap);
        }
        for (let row = 0; row < 3; row++) {
          for (let slot = 0; slot < 5; slot++) {
            const prod = new THREE.Mesh(
              new THREE.BoxGeometry(0.4, 0.28, 0.58),
              new THREE.MeshStandardMaterial({
                color: snackColors[(row * 5 + slot) % snackColors.length],
                roughness: 0.72,
              })
            );
            prod.position.set(ax + (ax < 0 ? 0.46 : -0.46), 0.55 + row * 0.46, -0.8 + slot * 0.92);
            shopGroup.add(prod);
          }
        }
      }
      for (let cIdx = 0; cIdx < 3; cIdx++) {
        const cz = -2.4 + cIdx * 2.3;
        const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.35, 1.95), darkMetalMat);
        cooler.position.set(-spanX / 2 + 0.88, 1.25, cz);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.95), shopCoolerGlowMat);
        glow.rotation.y = Math.PI / 2;
        glow.position.set(-spanX / 2 + 1.28, 1.32, cz);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), stainlessMat);
        handle.position.set(-spanX / 2 + 1.34, 1.32, cz + 0.58);
        shopGroup.add(cooler, glow, handle);
      }
    } else if (opts.shopType === 'wings') {
      const menuBoard = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 0.14), shopWarmGlowMat);
      menuBoard.position.set(0, 2.75, -spanZ / 2 + 0.62);
      shopGroup.add(menuBoard);

      // Left Dining Section: Chrome-Pedestal Diner Tables + Rounded Padded Red Vinyl Booths (fit inside spanX/spanZ)
      const boothMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.66 });
      const tableMat = new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.54 });
      const boothX = -spanX / 2 + 1.65;
      for (const bz of [-0.7, 2.3]) {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.32, 0.76, 12), stainlessMat);
        ped.position.set(boothX, 0.38, bz);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 18), tableMat);
        top.scale.set(1.18, 1, 0.68);
        top.position.set(boothX, 0.8, bz);
        shopGroup.add(ped, top);
        addLocalCollider(boothX, 0.45, bz, 1.75, 0.88, 1.05, top);
        for (const s of [-0.85, 0.85]) {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.52, 0.5), boothMat);
          bench.position.set(boothX, 0.36, bz + s);
          const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.7, 10), boothMat);
          bolster.rotation.z = Math.PI / 2;
          bolster.position.set(boothX, 0.86, bz + s * 1.16);
          shopGroup.add(bench, bolster);
        }
      }

      // Right Cutz Barbershop Section: Mounted along right wall with hydraulic swivel chairs & rounded mirrors
      const chairLeather = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.58 });
      const mirrorGlass = new THREE.MeshStandardMaterial({ color: 0x9fb0c4, metalness: 0.25, roughness: 0.42 });
      const barberWallX = spanX / 2 - 0.54;
      for (const bz of [-0.7, 2.2]) {
        const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 20), mirrorGlass);
        mirror.rotation.z = Math.PI / 2;
        mirror.scale.set(1.18, 1, 1);
        mirror.position.set(barberWallX, 2.05, bz);
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 1.65), counterMat);
        shelf.position.set(barberWallX - 0.24, 1.05, bz);
        const chairX = barberWallX - 1.55;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.14, 14), stainlessMat);
        base.position.set(chairX, 0.28, bz);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 10), stainlessMat);
        ped.position.set(chairX, 0.58, bz);
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.16, 14), chairLeather);
        seat.position.set(chairX, 0.86, bz);
        const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.4, 6, 10), chairLeather);
        back.scale.set(0.45, 1, 1.2);
        back.position.set(chairX - 0.34, 1.32, bz);
        shopGroup.add(mirror, shelf, base, ped, seat, back);
      }
      const bPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 1.45, 14),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x3b82f6, emissiveIntensity: 0.22, roughness: 0.52 })
      );
      bPole.position.set(doorW / 2 + 0.65, 2.15, spanZ / 2 + 0.24);
      const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), stainlessMat);
      bCap.position.set(doorW / 2 + 0.65, 2.9, spanZ / 2 + 0.24);
      shopGroup.add(bPole, bCap);
    } else if (opts.shopType === 'liquor') {
      // Backlit Top-Shelf Spirits Wall + Cylindrical Oak Whiskey Barrels!
      const bottleColors = [0xd97706, 0x16a34a, 0x9333ea, 0x38bdf8, 0xb91c1c, 0xfacc15];
      for (let shelfY = 0; shelfY < 3; shelfY++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 0.46), counterMat);
        shelf.position.set(0, 1.25 + shelfY * 0.62, -spanZ / 2 + 0.76);
        shopGroup.add(shelf);
        for (let b = 0; b < 11; b++) {
          const btl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.072, 0.34, 8),
            new THREE.MeshStandardMaterial({
              color: bottleColors[(shelfY * 11 + b) % bottleColors.length],
              roughness: 0.2,
              metalness: 0.12,
            })
          );
          btl.position.set(-3.1 + b * 0.62, 1.46 + shelfY * 0.62, -spanZ / 2 + 0.76);
          shopGroup.add(btl);
        }
      }
      for (const bz of [-0.5, 2.8]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.05, 14), darkWoodMat);
        barrel.position.set(-4.6, 0.64, bz);
        barrel.castShadow = true;
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.02, 6, 16), darkMetalMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(-4.6, 0.88, bz);
        shopGroup.add(barrel, hoop);
      }
      for (let c = 0; c < 3; c++) {
        const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.35, 1.95), darkMetalMat);
        cooler.position.set(spanX / 2 - 0.88, 1.25, -2.2 + c * 2.3);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), shopPurpleGlowMat);
        glow.rotation.y = -Math.PI / 2;
        glow.position.set(spanX / 2 - 1.28, 1.32, -2.2 + c * 2.3);
        shopGroup.add(cooler, glow);
      }
    } else if (opts.shopType === 'armory') {
      // REFERENCE-IMAGE-INSPIRED ZONE 6 STREET ARMORY:
      // Warm Pine Wood-Plank Walls + Grey Horizontal Slatwall Gun Display + Overhead Silver HVAC Vent Grille + Black Diamond Wire-Mesh Security Storage Cage!
      const slatPanel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.25, 0.12), slatwallMat);
      slatPanel.position.set(-0.6, 2.18, -spanZ / 2 + 0.56);
      const slatTrim = new THREE.Mesh(new THREE.BoxGeometry(7.28, 0.08, 0.16), darkMetalMat);
      slatTrim.position.set(-0.6, 3.32, -spanZ / 2 + 0.58);
      // Iconic Rectangular Silver Louvered Wall HVAC Vent right above Slatwall (matches reference image!)
      const hvacVent = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 0.1), hvacGrilleMat);
      hvacVent.position.set(-1.4, 3.88, -spanZ / 2 + 0.52);
      shopGroup.add(slatPanel, slatTrim, hvacVent);

      const displayWeapons: { id: WeaponId; faction: GangId; rx: number; ry: number }[] = [
        { id: 'draco', faction: 'eastside', rx: -2.8, ry: 2.74 },
        { id: 'arp', faction: 'edgewood', rx: -0.6, ry: 2.74 },
        { id: 'draco', faction: 'westend', rx: 1.6, ry: 2.74 },
        { id: 'shotgun', faction: 'oldnatl', rx: -2.2, ry: 1.92 },
        { id: 'glock_switch', faction: 'westend', rx: 0.4, ry: 1.92 },
        { id: 'arp', faction: 'eastside', rx: 2.2, ry: 1.92 },
      ];
      for (const dw of displayWeapons) {
        const wRig = buildWeaponModel(
          dw.id,
          textures.woodGrain,
          dw.faction,
          textures.metalNormal,
          textures.glowHalo,
          textures.metalRoughness
        );
        wRig.group.position.set(dw.rx, dw.ry, -spanZ / 2 + 0.78);
        wRig.group.rotation.y = Math.PI / 2;
        wRig.group.scale.setScalar(1.38);
        shopGroup.add(wRig.group);
      }

      // Black Diamond Wire-Mesh Steel Security Cage on right wall (matches reference image background!)
      buildWireSecurityCage(shopGroup, spanX / 2 - 1.55, 0.22, -0.4, 2.15, 2.85, 3.8, 'left');
      addLocalCollider(spanX / 2 - 1.55, 1.6, -0.4, 2.15, 2.85, 3.8, slatPanel);

      // Stacked Olive NATO Military Ammo Crates + Ballistic Plate Stand on left wall
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x3f4d36, roughness: 0.84 });
      for (let i = 0; i < 3; i++) {
        const cz = -1.6 + i * 1.85;
        addWall(-spanX / 2 + 1.25, 0.52, cz, 1.15, 0.82, 1.45, crateMat, true);
        if (i !== 1) {
          const topCrate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.64, 1.2), crateMat);
          topCrate.position.set(-spanX / 2 + 1.25, 1.25, cz);
          topCrate.rotation.y = 0.14;
          shopGroup.add(topCrate);
        }
      }
      // Underground Armory: 3D Glock Case + Clear ETS Mags + Procedural Zone 6 Tactical Warboard
      const armoryCase = buildGlockCaseAndClearMags(0x2563eb);
      armoryCase.position.set(-spanX / 2 + 1.22, 0.94, 0.25);
      armoryCase.rotation.y = 0.42;
      const armoryWarboard = buildTacticalWarboard(textures.tacticalWarboardTex, 1.9, 1.38);
      armoryWarboard.position.set(-spanX / 2 + 0.16, 2.38, 0.55);
      armoryWarboard.rotation.y = Math.PI / 2;
      shopGroup.add(armoryCase, armoryWarboard);
    } else if (opts.shopType === 'clinic') {
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.22, 0.12), shopClinicCrossMat);
      crossV.position.set(0, 2.55, -spanZ / 2 + 0.6);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.36, 0.12), shopClinicCrossMat);
      crossH.position.set(0, 2.55, -spanZ / 2 + 0.6);
      shopGroup.add(crossV, crossH);

      const medMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
      addWall(-spanX / 2 + 0.95, 1.15, 0.4, 0.78, 2.1, 4.8, medMat, true);
      const rxColors = [0x10b981, 0x38bdf8, 0xf43f5e, 0xf59e0b, 0xffffff];
      for (let r = 0; r < 3; r++) {
        for (let b = 0; b < 7; b++) {
          const rx = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.055, 0.19, 8),
            new THREE.MeshStandardMaterial({ color: rxColors[(r * 7 + b) % rxColors.length], roughness: 0.35 })
          );
          rx.position.set(-spanX / 2 + 1.38, 0.85 + r * 0.52, -1.5 + b * 0.56);
          shopGroup.add(rx);
        }
      }

      // Rounded Clinical Exam Bed + Articulated Overhead Exam Lamp + IV Stand
      const bedMattressMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.68 });
      const bedPed = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.72, 14), medMat);
      bedPed.position.set(spanX / 2 - 1.45, 0.44, 0.8);
      const mattress = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.26, 6, 12), bedMattressMat);
      mattress.rotation.x = Math.PI / 2;
      mattress.scale.set(1.15, 1, 0.32);
      mattress.position.set(spanX / 2 - 1.45, 0.92, 0.8);
      const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.58, 6, 8), medMat);
      pillow.rotation.z = Math.PI / 2;
      pillow.position.set(spanX / 2 - 1.45, 1.06, -0.05);
      const ivPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8), stainlessMat);
      ivPole.position.set(spanX / 2 - 2.35, 1.12, -0.15);
      const ivBag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.08), shopCoolerGlowMat);
      ivBag.position.set(spanX / 2 - 2.25, 1.98, -0.15);
      shopGroup.add(bedPed, mattress, pillow, ivPole, ivBag);
      addLocalCollider(spanX / 2 - 1.45, 0.5, 0.8, 1.35, 0.9, 2.45, mattress);
    }

    // Compute world coordinates of interior counter pickup ring (1.6m in front of the checkout counter!)
    const ringLocalZ = counterZ + 1.55;
    const cos = Math.round(Math.cos(rotY));
    const sin = Math.round(Math.sin(rotY));
    const ringWorldX = opts.x + ringLocalZ * sin;
    const ringWorldZ = opts.z + ringLocalZ * cos;

    walkableShopStores.push({
      id: opts.id,
      name: opts.name,
      subtitle: opts.subtitle,
      shopType: opts.shopType,
      x: ringWorldX,
      z: ringWorldZ,
      gang: opts.gang,
      isHideout: false,
    });

    minimapBuildings.push({ x: opts.x, z: opts.z, w: opts.w, d: opts.d, gang: opts.gang });
    activeBuildBaseY = null;
  };

  // Build all 5 Enterable Walkable Commercial Shops across Downtown & Neighborhoods!
  addWalkableShop({
    id: 'eastside_mart',
    name: 'Eastside Mart',
    subtitle: 'Walk-In 24H Corner Bodega',
    signTitle: 'EASTSIDE MART',
    signSub: '24H BODEGA · SNACKS · ENERGY · AMMO',
    shopType: 'bodega',
    x: -26,
    z: -24,
    w: 16,
    d: 16,
    h: 7.5,
    doorFace: 'east',
    facade: 'brick',
    gang: 'eastside',
  });

  addWalkableShop({
    id: 'atl_wings',
    name: 'ATL Wings & Cutz',
    subtitle: 'Walk-In Kitchen & Barbershop',
    signTitle: 'ATL WINGS & CUTZ',
    signSub: 'LEMON PEPPER WINGS · FRESH FADES',
    shopType: 'wings',
    x: -17.5,
    z: -80,
    w: 11,
    d: 14,
    h: 6.6,
    doorFace: 'east',
    facade: 'concrete',
  });

  addWalkableShop({
    id: 'bankhead_liquor',
    name: 'Bankhead 24H Liquor',
    subtitle: 'Walk-In Spirits, Smoke & Lookouts',
    signTitle: 'BANKHEAD 24H LIQUOR',
    signSub: 'TOP-SHELF FLASKS · CIGARS · COLD DRINKS',
    shopType: 'liquor',
    x: 26,
    z: 24,
    w: 16,
    d: 16,
    h: 6.4,
    doorFace: 'west',
    facade: 'stucco',
    gang: 'westend',
  });

  addWalkableShop({
    id: 'zone6_armory',
    name: 'Zone 6 Street Armory',
    subtitle: 'Walk-In Gun Plug, Mods & Heavy Armor',
    signTitle: 'ZONE 6 ARMORY',
    signSub: 'DRUM MAGS · HOLLOW POINTS · CERAMIC PLATES',
    shopType: 'armory',
    x: -17.5,
    z: 80,
    w: 11,
    d: 14,
    h: 6.2,
    doorFace: 'east',
    facade: 'concrete',
  });

  addWalkableShop({
    id: 'peachtree_clinic',
    name: 'Peachtree Street Clinic',
    subtitle: 'Walk-In Street Meds, IV Drips & Adrenaline',
    signTitle: 'PEACHTREE CLINIC',
    signSub: 'TRAUMA KITS · IV DRIPS · ADRENALINE',
    shopType: 'clinic',
    x: 17.5,
    z: 80,
    w: 11,
    d: 14,
    h: 6.2,
    doorFace: 'west',
    facade: 'stucco',
  });

  // Finalize all batched 3D architectural building InstancedMeshes (~14 draw calls for 1,500+ 3D details!)
  const commitInstancedBatch = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    castShadow = false,
    receiveShadow = true
  ) => {
    if (matrices.length === 0) {
      geo.dispose();
      return;
    }
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      inst.setMatrixAt(i, matrices[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    inst.computeBoundingSphere();
    inst.userData.terrainConformed = true;
    scene.add(inst);
  };

  commitInstancedBatch(new THREE.BoxGeometry(1.58, 2.04, 0.1), winFrameMat, winFrameMatrices, false, true);
  commitInstancedBatch(new THREE.BoxGeometry(1.44, 0.08, 0.08), winFrameMat, winMullionHMatrices, false, false);
  commitInstancedBatch(new THREE.BoxGeometry(0.07, 1.9, 0.07), winFrameMat, winMullionVMatrices, false, false);
  commitInstancedBatch(new THREE.BoxGeometry(1.78, 0.15, 0.28), winSillMat, winSillMatrices, true, true);
  commitInstancedBatch(new THREE.BoxGeometry(1.74, 0.2, 0.24), winSillMat, winLintelMatrices, true, true);
  commitInstancedBatch(new THREE.BoxGeometry(1.38, 1.84, 0.04), winGlassDarkMat, winGlassDarkMatrices, false, false);
  commitInstancedBatch(new THREE.BoxGeometry(1.38, 1.84, 0.04), winGlassWarmMat, winGlassWarmMatrices, false, false);
  commitInstancedBatch(new THREE.BoxGeometry(1.38, 1.84, 0.04), winGlassCoolMat, winGlassCoolMatrices, false, false);
  commitInstancedBatch(new THREE.BoxGeometry(0.68, 0.44, 0.52), winAcMat, winAcMatrices, true, true);
  commitInstancedBatch(new THREE.BoxGeometry(1.66, 0.12, 0.72), winAwningMat, winAwningMatrices, true, true);
  commitInstancedBatch(new THREE.BoxGeometry(0.24, 0.42, 0.36), trimConcreteMat, corbelMatrices, false, true);
  commitInstancedBatch(new THREE.BoxGeometry(0.68, 3.65, 0.26), storePierMat, storePierMatrices, true, true);
  commitInstancedBatch(new THREE.BoxGeometry(2.45, 2.65, 0.1), storeGlassMat, storeGlassMatrices, false, false);
  commitInstancedBatch(new THREE.CylinderGeometry(0.065, 0.065, 1.0, 6), downspoutMat, downspoutMatrices, false, true);

  // --- 3. CONCRETE PRIVACY WALLS & WOODEN PLANK FENCE CUTS ---
  const alleyWallMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.sidewalkRoughness,
    color: 0x86817a,
    roughness: 0.92,
  });
  const woodFenceMat = new THREE.MeshStandardMaterial({
    map: textures.woodFence,
    normalMap: textures.woodFenceNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.94,
  });

  const addCutWall = (x: number, z: number, w: number, d: number, isWood = false) => {
    const h = isWood ? 2.35 : 2.65;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      isWood ? woodFenceMat : alleyWallMat
    );
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    registerBox(mesh, x, h / 2, z, w, h, d, false);
  };

  addCutWall(-63.2, -34, 0.5, 14, true);
  addCutWall(-63.2, 36, 0.5, 14, true);
  addCutWall(63.2, -36, 0.5, 14, true);
  addCutWall(63.2, 34, 0.5, 14, true);
  addCutWall(-26, -99, 14, 0.6, false);
  addCutWall(26, -99, 14, 0.6, false);
  addCutWall(-28, 99, 14, 0.6, false);
  addCutWall(28, 99, 14, 0.6, false);
  // Outer neighborhood backyard fences (strictly inside rear alleys — zero bus-stop or road overlap!)
  addCutWall(-162, -48, 0.6, 14, true);
  addCutWall(162, 48, 0.6, 14, true);
  addCutWall(-42, -138, 12, 0.6, false);
  addCutWall(42, 138, 12, 0.6, false);

  // --- 4. PARKED URBAN VEHICLES, SAINTS ROW 2 CUSTOM UNDERGLOW GANG SUVs & APD CRUISERS ---
  const vehicleSpecs: {
    x: number;
    y?: number;
    z: number;
    rotY: number;
    color: number;
    style: 'charger' | 'suv' | 'apd_cruiser';
    gangBias?: GangId;
    goldTrim?: boolean;
    underglowColor?: number;
  }[] = [
    // Bouldercrest / Brotherhood 4L (Crimson Red + Gold Trim + Red Underglow) — parked cleanly on traffic-free curbs!
    { x: -88, z: -6.0, rotY: Math.PI / 2, color: 0x7f1218, style: 'charger', gangBias: 'eastside', goldTrim: true, underglowColor: 0xef4444 },
    { x: -56, z: -6.0, rotY: Math.PI / 2, color: 0x5c181d, style: 'suv', gangBias: 'eastside', goldTrim: true, underglowColor: 0xdc2626 },
    { x: -24, z: -6.0, rotY: Math.PI / 2, color: 0x1e2026, style: 'charger', gangBias: 'eastside' },
    { x: -46, z: -58.6, rotY: -Math.PI / 2, color: 0x363940, style: 'charger', gangBias: 'eastside' },
    { x: -96, z: -58.6, rotY: -Math.PI / 2, color: 0x6b1016, style: 'suv', gangBias: 'eastside', goldTrim: true, underglowColor: 0xef4444 },
    { x: -68.8, z: -26, rotY: 0, color: 0x3b3d42, style: 'charger', gangBias: 'eastside' },
    { x: -68.8, z: 26, rotY: 0, color: 0x6b1016, style: 'suv', gangBias: 'eastside', goldTrim: true, underglowColor: 0xef4444 },
    { x: -46, z: 58.6, rotY: Math.PI / 2, color: 0x4c1d21, style: 'charger', gangBias: 'eastside' },
    { x: -92, z: 65.2, rotY: -Math.PI / 2, color: 0x7f1218, style: 'suv', gangBias: 'eastside', underglowColor: 0xef4444 },

    // Central Peachtree Avenue West Curb (Southbound) & North Peachtree APD Cruisers — 100% clear of Northbound lane & intersections!
    { x: -7.8, z: -44, rotY: Math.PI, color: 0x2c3038, style: 'charger' },
    { x: -7.8, z: -14.5, rotY: Math.PI, color: 0x20232a, style: 'suv' },
    { x: -7.8, z: 14.5, rotY: Math.PI, color: 0x52565e, style: 'charger' },
    { x: -7.8, z: 44, rotY: Math.PI, color: 0x45484f, style: 'suv' },
    { x: -7.8, z: 88, rotY: Math.PI, color: 0x111622, style: 'apd_cruiser' },
    { x: 7.8, z: -134, rotY: 0, color: 0x111622, style: 'apd_cruiser' },

    // Bankhead & West End / Westside 4PF (Royal Blue + Blue Underglow) — traffic-free curbs!
    { x: 88, z: -6.0, rotY: Math.PI / 2, color: 0x1e3a8a, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
    { x: 56, z: -6.0, rotY: Math.PI / 2, color: 0x1d4ed8, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x2563eb },
    { x: 24, z: -6.0, rotY: Math.PI / 2, color: 0x1e40af, style: 'charger', gangBias: 'westend', underglowColor: 0x3b82f6 },
    { x: 75.2, z: 26, rotY: 0, color: 0x1e40af, style: 'charger', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
    { x: 68.8, z: 42, rotY: Math.PI, color: 0x1e3a8a, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
    { x: 92, z: 65.2, rotY: -Math.PI / 2, color: 0x1e3a8a, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
    { x: 46, z: -58.6, rotY: -Math.PI / 2, color: 0x1e40af, style: 'charger', gangBias: 'westend', underglowColor: 0x3b82f6 },

    // North Edgewood / YSL Slime & South Old Nat'l / Southside 85s (Outer North/South Avenue curbs beyond the loop)
    { x: -7.8, z: -134, rotY: Math.PI, color: 0x14532d, style: 'charger', gangBias: 'edgewood', goldTrim: true, underglowColor: 0x22c55e },
    { x: -75.2, z: -134, rotY: Math.PI, color: 0x166534, style: 'suv', gangBias: 'edgewood', underglowColor: 0x22c55e },
    { x: 75.2, z: -134, rotY: 0, color: 0x115e32, style: 'suv', gangBias: 'edgewood', goldTrim: true, underglowColor: 0x22c55e },
    { x: 7.8, z: 134, rotY: 0, color: 0x854d0e, style: 'charger', gangBias: 'oldnatl', goldTrim: true, underglowColor: 0xfacc15 },
    { x: -7.8, z: 134, rotY: Math.PI, color: 0x713f12, style: 'suv', gangBias: 'oldnatl', goldTrim: true, underglowColor: 0xfacc15 },
    { x: 75.2, z: 134, rotY: 0, color: 0x854d0e, style: 'suv', gangBias: 'oldnatl', goldTrim: true, underglowColor: 0xeab308 },
    { x: -75.2, z: 134, rotY: Math.PI, color: 0x1f2228, style: 'charger', gangBias: 'oldnatl', goldTrim: true, underglowColor: 0xfacc15 },

    // Far West Kirkwood & Far East West Lake Curb Parking along MLK / Hollowell outer extensions
    { x: -166, z: -5.8, rotY: Math.PI / 2, color: 0x6b1016, style: 'suv', gangBias: 'eastside', goldTrim: true, underglowColor: 0xef4444 },
    { x: -166, z: 5.8, rotY: -Math.PI / 2, color: 0x4c1d21, style: 'charger', gangBias: 'eastside' },
    { x: 166, z: -5.8, rotY: Math.PI / 2, color: 0x1e3a8a, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
    { x: 166, z: 5.8, rotY: -Math.PI / 2, color: 0x1e3a8a, style: 'suv', gangBias: 'westend', goldTrim: true, underglowColor: 0x3b82f6 },
  ];

  for (const v of vehicleSpecs) {
    const car = buildVehicleModel(
      v.color,
      v.style,
      textures.contactShadow,
      textures.glowHalo,
      textures.tireNormal,
      v.goldTrim || v.underglowColor
        ? { goldTrim: v.goldTrim, underglowColor: v.underglowColor }
        : undefined
    );
    const carY = v.y ?? 0.022;
    car.position.set(v.x, carY, v.z);
    car.rotation.y = v.rotY;
    scene.add(car);

    const cos = Math.abs(Math.cos(v.rotY));
    const sin = Math.abs(Math.sin(v.rotY));
    const baseW = v.style === 'suv' ? 2.2 : 2.05;
    const baseL = v.style === 'suv' ? 4.95 : 4.8;
    const w = baseW * cos + baseL * sin;
    const d = baseL * cos + baseW * sin;
    const h = v.style === 'suv' ? 1.85 : 1.5;

    registerBox(car, v.x, carY + h / 2, v.z, w, h, d, false);
    coverSpots.push({ x: v.x - 2.4, z: v.z, gangBias: v.gangBias, role: Math.abs(v.x) < 16 ? 'avenue' : 'block' });
    coverSpots.push({ x: v.x + 2.4, z: v.z, gangBias: v.gangBias, role: Math.abs(v.x) < 16 ? 'avenue' : 'block' });
  }

  // --- 5. STREET COVER: CONCRETE BARRIERS & BACK-ALLEY DUMPSTERS ---
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x8a8d92, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.3 });
  const hazardStripeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72, metalness: 0.05 });
  const dumpsterMat = new THREE.MeshStandardMaterial({ color: 0x203b2c, roughness: 0.78, metalness: 0.25, envMapIntensity: 0.45 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.88 });

  // Placed cleanly along alley mouths & construction shoulders (never blocking crosswalk ramps or mailboxes!)
  const barrierCoords: [number, number, number, number][] = [
    [-40, -12.4, 0, 0.16], [40, 12.4, 0, 0.16],
    [-62.5, -20, Math.PI / 2, 0.16], [62.5, 20, Math.PI / 2, 0.16],
    [-14.5, -101, 0, 0.16], [14.5, 101, 0, 0.16],
    [-136, -18, Math.PI / 2, 0.16], [136, 18, Math.PI / 2, 0.16],
  ];

  for (const [bx, bz, rotY, by] of barrierCoords) {
    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.78), barrierMat);
    base.position.y = 0.525;
    base.castShadow = true;
    base.receiveShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.18, 0.8), hazardStripeMat);
    stripe.position.y = 0.86;
    g.add(base, stripe);
    scene.add(g);

    const isRotated = Math.abs(Math.sin(rotY)) > 0.7;
    registerBox(g, bx, by + 0.525, bz, isRotated ? 0.9 : 3.4, 1.05, isRotated ? 3.4 : 0.9);
    coverSpots.push({ x: bx - 1.6, z: bz, role: 'avenue' });
    coverSpots.push({ x: bx + 1.6, z: bz, role: 'avenue' });
  }

  const dumpsterCoords: [number, number, number][] = [
    [-38, -22, Math.PI / 2], [-38, -28.5, 0],
    [-106, -24, 0], [-106, 24, 0],
    [38, 22, Math.PI / 2], [38, 36, 0],
    [106, 24, 0], [106, -24, 0],
    [-13.5, -92, 0], [13.5, -92, 0],
    [-23.8, 91.5, Math.PI / 2],
    [-38, -142, 0], [37.2, -151.5, 0],
    [-36.8, 151.5, 0], [38, 144, 0],
    [-184, -12, Math.PI / 2], [184, 12, Math.PI / 2],
  ];

  for (const [dx, dz, rotY] of dumpsterCoords) {
    const g = new THREE.Group();
    g.position.set(dx, 0.16, dz);
    g.rotation.y = rotY;
    const bin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 1.55), dumpsterMat);
    bin.position.y = 0.725;
    bin.castShadow = true;
    bin.receiveShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 1.65), lidMat);
    lid.position.y = 1.48;
    lid.rotation.x = 0.08;
    g.add(bin, lid);
    scene.add(g);

    const isRot = Math.abs(Math.sin(rotY)) > 0.7;
    registerBox(g, dx, 0.16 + 0.75, dz, isRot ? 1.6 : 2.65, 1.5, isRot ? 2.65 : 1.6);
    coverSpots.push({ x: dx, z: dz + 1.8, role: 'cut' });
  }

  // --- 6. STREETLIGHTS, TRAFFIC SIGNALS, HYDRANTS & OVERHEAD UTILITY LINES ---
  // Strictly on sidewalk curbs — zero poles in roadways or clipping the MARTA Skybridge / Archway!
  const lightPositions: [number, number, number][] = [
    [-11.2, -135, 1], [-11.2, -52, 1], [-11.2, -26, 1], [-11.2, 31, 1], [-11.2, 52, 1], [-11.2, 135, 1],
    [11.2, -135, -1], [11.2, -52, -1], [11.2, -26, -1], [11.2, 31, -1], [11.2, 52, -1], [11.2, 135, -1],
    [-46, -10.6, 0], [-82, 10.6, 0], [-126, -10.6, 0], [-174, 10.6, 0],
    [46, 10.6, 0], [82, -10.6, 0], [126, 10.6, 0], [174, -10.6, 0],
    [-48, -120.5, 0], [48, -120.5, 0], [-48, 120.5, 0], [48, 120.5, 0],
  ];
  for (const [lx, lz, dir] of lightPositions) {
    const sl = buildStreetlight(lx, lz, dir, textures.glowHalo);
    const halo = sl.getObjectByName('streetLightHalo');
    if (halo && halo instanceof THREE.Sprite) {
      streetLightHalos.push(halo);
    }
    const cone = sl.getObjectByName('streetLightCone');
    if (cone && cone instanceof THREE.Mesh) {
      streetLightCones.push(cone);
    }
    scene.add(sl);
  }

  // 4-Way Traffic Signals at Peachtree Crossroad + Edgewood & Old Nat'l intersections
  scene.add(buildTrafficSignal(-11.4, -10.6, 0, true, textures.glowHalo));
  scene.add(buildTrafficSignal(11.4, 10.6, Math.PI, true, textures.glowHalo));
  scene.add(buildTrafficSignal(-11.4, 10.6, Math.PI / 2, false, textures.glowHalo));
  scene.add(buildTrafficSignal(11.4, -10.6, -Math.PI / 2, false, textures.glowHalo));
  scene.add(buildTrafficSignal(-11.4, -120.5, 0, false, textures.glowHalo));
  scene.add(buildTrafficSignal(11.4, -103.5, Math.PI, false, textures.glowHalo));
  scene.add(buildTrafficSignal(-11.4, 103.5, 0, true, textures.glowHalo));
  scene.add(buildTrafficSignal(11.4, 120.5, Math.PI, true, textures.glowHalo));

  // Green Atlanta Municipal Street Sign Posts at key intersections
  scene.add(buildStreetSignPost(-13.2, -11.5, textures.streetSignPeachtree, textures.streetSignBouldercrest));
  scene.add(buildStreetSignPost(13.2, 11.5, textures.streetSignPeachtree, textures.streetSignBankhead));
  scene.add(buildStreetSignPost(-13.2, -122.5, textures.streetSignPeachtree, textures.streetSignEdgewood));
  scene.add(buildStreetSignPost(13.2, 122.5, textures.streetSignPeachtree, textures.streetSignOldNatl));

  // MARTA-style Glass & Steel Bus Stop Shelters with Backlit Ads along main boulevards
  const busStopSpecs: [number, number, number][] = [
    [-13.5, -36, Math.PI / 2],
    [13.5, 36, -Math.PI / 2],
    [-36, -122.5, 0],
    [36, 122.5, Math.PI],
  ];
  for (const [bx, bz, rot] of busStopSpecs) {
    const bs = buildBusStop(bx, bz, rot, textures.busStopAd);
    scene.add(bs);
    const isRot = Math.abs(Math.sin(rot)) > 0.7;
    registerBox(bs, bx, 1.25, bz, isRot ? 1.85 : 4.2, 2.5, isRot ? 4.2 : 1.85, false);
  }

  // Curbside Steel Trash Bins & Fire Hydrants (strictly on sidewalks, clear of roads, doorways & pedestals!)
  const trashCoords: [number, number][] = [
    [-12.2, -20.8], [12.2, 20.5], [-12.2, 16.2], [12.2, -16.2],
    [-11.6, -73.5], [11.6, -73.5], [-20, -122.5], [20, 122.5],
  ];
  for (const [tx, tz] of trashCoords) {
    scene.add(buildTrashCan(tx, tz));
  }

  const hydrantSpots: [number, number][] = [
    [-11.5, -15.5], [11.5, 18], [-62, -9.6], [62, 9.6],
    [-11.5, -124], [11.5, 124], [-136, -9.6], [136, 9.6],
  ];
  for (const [hx, hz] of hydrantSpots) {
    scene.add(buildFireHydrant(hx, hz));
  }

  // USPS Corner Mailboxes cleanly positioned on sidewalks along main intersections
  const mailboxSpecs: [number, number, number][] = [
    [-13.8, -14.2, Math.PI / 2],
    [13.8, 14.2, -Math.PI / 2],
    [-13.8, -123.5, Math.PI / 2],
    [13.8, 123.5, -Math.PI / 2],
    [-62.5, -10.8, 0],
    [62.5, 10.8, Math.PI],
  ];
  for (const [mx, mz, mrot] of mailboxSpecs) {
    scene.add(buildMailbox(mx, mz, mrot));
  }

  // InstancedMesh Steel Safety Bollards along Peachtree curbs (never blocking shop doors, roads, or crosswalks!)
  const bollardCoords: [number, number][] = [
    [-11.0, -12.5], [-11.0, -14.5], [-11.0, -22.0], [-11.0, -26.0],
    [-11.0, 12.5], [-11.0, 14.8], [-11.0, 20.5], [-11.0, 28.5],
    [11.0, -12.5], [11.0, -14.5], [11.0, -22.0], [11.0, -26.0],
    [11.0, 12.5], [11.0, 14.8], [11.0, 20.5], [11.0, 28.5],
    [-11.0, -76.5], [-11.0, -83.5], [11.0, -76.5], [11.0, -83.5],
    [-22.5, -121.8], [-25.5, -121.8],
    [22.5, 121.8], [25.5, 121.8], [-11.0, -101.5], [11.0, 101.5],
  ];
  const bollardPostGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.92, 10);
  const bollardPostMat = new THREE.MeshStandardMaterial({
    color: 0x262a32,
    metalness: 0.65,
    roughness: 0.42,
  });
  const bollardBandGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10);
  const bollardBandMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0x926804,
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.2,
  });
  const bollardInst = new THREE.InstancedMesh(bollardPostGeo, bollardPostMat, bollardCoords.length);
  const bollardBandInst = new THREE.InstancedMesh(bollardBandGeo, bollardBandMat, bollardCoords.length);
  bollardInst.castShadow = true;
  bollardInst.receiveShadow = true;
  const _bollardDummy = new THREE.Object3D();
  bollardCoords.forEach(([bx, bz], i) => {
    _bollardDummy.position.set(bx, 0.62, bz);
    _bollardDummy.updateMatrix();
    bollardInst.setMatrixAt(i, _bollardDummy.matrix);
    _bollardDummy.position.set(bx, 0.92, bz);
    _bollardDummy.updateMatrix();
    bollardBandInst.setMatrixAt(i, _bollardDummy.matrix);
  });
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardBandInst.instanceMatrix.needsUpdate = true;
  scene.add(bollardInst, bollardBandInst);

  // Back-alley lived-in clutter tucked beside dumpsters & cut corners (sitting flush on concrete alleys, never grass!)
  const alleyClutterSpecs: [number, number, number][] = [
    [-39.8, -22.5, 0.4], [-39.6, -28.8, 1.2], [-107.6, -24.5, 0.7],
    [39.8, 22.5, 2.2], [39.6, 36.5, 0.3], [107.6, 24.5, 1.8],
    [-15.2, -92.2, 0.9], [15.2, -92.2, 2.6],
    [-39.8, -142.2, 0.5], [-38.4, 151.8, 1.4],
  ];
  for (const [cx, cz, crot] of alleyClutterSpecs) {
    const cl = buildAlleyClutter(cx, cz, crot, textures.woodFence);
    cl.position.y = 0.16;
    scene.add(cl);
  }

  // Cast-iron Atlanta Manhole Covers scattered realistically along avenues & boulevards
  const manholeGeo = new THREE.PlaneGeometry(1.15, 1.15);
  const manholeMat = new THREE.MeshStandardMaterial({
    map: textures.manholeTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.68,
    metalness: 0.45,
    envMapIntensity: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const manholeCoords: [number, number][] = [
    [-3.2, -45], [3.4, -18], [-3.6, 22], [3.2, 54], [-3.4, -98], [3.6, 94],
    [-42, -2.8], [46, 2.8], [-94, 2.6], [96, -2.6], [-48, -110], [48, 110],
  ];
  for (const [mx, mz] of manholeCoords) {
    const mh = new THREE.Mesh(manholeGeo, manholeMat);
    mh.rotation.x = -Math.PI / 2;
    mh.position.set(mx, 0.036, mz);
    scene.add(mh);
  }

  // Wooden Georgia Utility Poles + Multi-Wire Sagging Overhead Power Lines cleanly on sidewalk curbs!
  const wireMat = new THREE.LineBasicMaterial({ color: 0x111419, transparent: true, opacity: 0.78 });
  const poleRows: { pts: [number, number][]; axis: 'ew' | 'ns' }[] = [
    // Cross Ave poles cleanly on sidewalks (z = +-10.6, clear of Z=0 road edges +-8)
    { pts: [[-196, -10.6], [-160, -10.6], [-120, -10.6], [-88, -10.6], [-56, -10.6], [-24, -10.6]], axis: 'ew' },
    { pts: [[24, 10.6], [56, 10.6], [88, 10.6], [120, 10.6], [160, 10.6], [196, 10.6]], axis: 'ew' },
    // South Residential Trenches Avenue (Z = +62, road edges 56.2..67.8) — poles cleanly on sidewalks!
    { pts: [[-136, 69.1], [-108, 69.1], [-80, 69.1], [-52, 69.1], [-24, 69.1], [24, 69.1], [52, 69.1], [80, 69.1], [108, 69.1], [136, 69.1]], axis: 'ew' },
    { pts: [[-136, 54.6], [-108, 54.6], [-80, 54.6], [-52, 54.6], [-24, 54.6], [24, 54.6], [52, 54.6], [80, 54.6], [108, 54.6], [136, 54.6]], axis: 'ew' },
    // North Residential Trenches Avenue (Z = -62, road edges -67.8..-56.2) — poles cleanly on sidewalks!
    { pts: [[-136, -69.1], [-108, -69.1], [-80, -69.1], [-52, -69.1], [-24, -69.1], [24, -69.1], [52, -69.1], [80, -69.1], [108, -69.1], [136, -69.1]], axis: 'ew' },
    { pts: [[-136, -54.6], [-108, -54.6], [-80, -54.6], [-52, -54.6], [-24, -54.6], [24, -54.6], [52, -54.6], [80, -54.6], [108, -54.6], [136, -54.6]], axis: 'ew' },
  ];
  for (const row of poleRows) {
    row.pts.forEach(([px, pz], idx) => {
      scene.add(
        buildUtilityPole(
          px,
          pz,
          idx % 3 === 1,
          textures.barkTex,
          row.axis === 'ew' ? Math.PI / 2 : 0
        )
      );
      if (idx > 0) {
        const [prevX, prevZ] = row.pts[idx - 1];
        // Skip stringing wires straight over wide Peachtree intersection gap > 38m
        if (Math.hypot(px - prevX, pz - prevZ) > 38) return;
        // 3 sagging overhead power cables on upper & lower cross-arms
        for (const [wireY, latOff, sagAmt] of [
          [9.98, -1.12, 0.78],
          [9.98, 1.12, 0.78],
          [8.98, 0.0, 0.96],
        ] as [number, number, number][]) {
          const pts: THREE.Vector3[] = [];
          for (let s = 0; s <= 8; s++) {
            const t = s / 8;
            const sag = Math.sin(t * Math.PI) * sagAmt;
            pts.push(
              new THREE.Vector3(
                THREE.MathUtils.lerp(prevX, px, t),
                wireY - sag,
                THREE.MathUtils.lerp(prevZ + latOff, pz + latOff, t)
              )
            );
          }
          scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
        }
      }
    });
  }

  // --- 6B. BLAZING ALLEY FIRE BURN BARRELS (strictly on sidewalks/alleys, clear of porches & mailboxes!) ---
  const burnBarrelSpecs: [number, number, boolean][] = [
    // Right outside each gang hideout & gritty Skull-and-Crown graffiti alleys
    [78.8, 35.8, true],     // Outside Grape St. Crips HQ yard corner
    [54.5, 14.5, true],     // Bankhead graffiti shutter alley
    [-78.8, -35.8, true],   // Outside 4th St. Piru HQ yard corner
    [-54.5, -14.5, true],   // Bouldercrest graffiti shutter alley
    [60.5, -121.0, true],   // Outside ATL Slime Loft HQ corner
    [-60.5, 121.0, true],   // Outside Hoover 30s HQ corner
    // Secondary atmospheric alley cuts (sprite glow + embers, zero extra lights for 60fps!)
    [-91.5, -16.5, false],
    [91.5, 16.5, false],
    [-38.5, 34.5, false],
    [38.5, -34.5, false],
    [-12.5, 68.8, false],
    [12.5, -68.8, false],
  ];
  for (const [bx, bz, withLight] of burnBarrelSpecs) {
    const bb = buildBurnBarrel(bx, bz, textures.flameTex, textures.glowHalo, withLight);
    scene.add(bb.group);
    burnBarrelFlames.push(...bb.flames);
    if (bb.light) burnBarrelLights.push(bb.light);
    registerBox(bb.group, bx, 0.5, bz, 0.85, 1.0, 0.85, false);
  }

  // --- 6C. ELEVATED STEEL MARTA EL-TRAIN VIADUCT LOOP & 4 METRO STATIONS ---
  // Spans level at elTrackY = 11.4m high above Peachtree Ridge & dips dramatically over Southside Creek Valley!
  const elTrackY = 11.4;
  const elX = 72;
  const elZ = 112;
  const girderMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    metalness: 0.72,
    roughness: 0.48,
  });
  const pierConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x6b7078,
    roughness: 0.9,
    metalness: 0.08,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2ad,
    metalness: 0.88,
    roughness: 0.3,
  });
  const stationGreenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x0f5132,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.35,
  });
  const stationGlowMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  // Horizontal elevated viaduct spans: North (Z=-112), South (Z=+112), West (X=-72), East (X=+72)
  const addViaductSpan = (cx: number, cz: number, lenX: number, lenZ: number) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.55, lenZ), pierConcreteMat);
    deck.position.set(cx, elTrackY, cz);
    deck.castShadow = true;
    deck.receiveShadow = true;
    deck.userData.terrainConformed = true;
    scene.add(deck);

    const isHoriz = lenX > lenZ;
    // Steel side I-beam girders & safety railings
    for (const off of [-1.85, 1.85]) {
      const girder = new THREE.Mesh(
        new THREE.BoxGeometry(isHoriz ? lenX : 0.36, 0.95, isHoriz ? 0.36 : lenZ),
        girderMat
      );
      girder.position.set(cx + (isHoriz ? 0 : off), elTrackY + 0.18, cz + (isHoriz ? off : 0));
      girder.userData.terrainConformed = true;
      scene.add(girder);
    }
    // Twin steel running rails on top of viaduct
    for (const roff of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(isHoriz ? lenX : 0.12, 0.14, isHoriz ? 0.12 : lenZ),
        railSteelMat
      );
      rail.position.set(cx + (isHoriz ? 0 : roff), elTrackY + 0.34, cz + (isHoriz ? roff : 0));
      rail.userData.terrainConformed = true;
      scene.add(rail);
    }
  };

  addViaductSpan(0, -elZ, elX * 2 + 4.4, 4.1);
  addViaductSpan(0, elZ, elX * 2 + 4.4, 4.1);
  addViaductSpan(-elX, 0, 4.1, elZ * 2 - 4.1);
  addViaductSpan(elX, 0, 4.1, elZ * 2 - 4.1);

  // Elevated Rail Straddle Portal Bents: piers reach cleanly down into exact hill/valley terrain elevation!
  const addStraddleBent = (cx: number, cz: number, spanAlongX: boolean, halfSpan: number) => {
    const beamY = elTrackY - 0.55;
    for (const s of [-1, 1]) {
      const px = cx + (spanAlongX ? s * halfSpan : 0);
      const pz = cz + (spanAlongX ? 0 : s * halfSpan);
      const footY = getCityElevation(px, pz) - 0.85;
      const colH = Math.max(2.5, beamY - footY);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, colH, 0.95), pierConcreteMat);
      col.position.set(px, footY + colH / 2, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      col.userData.terrainConformed = true;
      scene.add(col);
      registerBox(col, px, 2.5, pz, 1.05, 5.0, 1.05, false);
    }
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(spanAlongX ? halfSpan * 2 + 1.4 : 1.15, 0.72, spanAlongX ? 1.15 : halfSpan * 2 + 1.4),
      girderMat
    );
    crossBeam.position.set(cx, beamY, cz);
    crossBeam.castShadow = true;
    crossBeam.userData.terrainConformed = true;
    scene.add(crossBeam);
  };

  // West & East Rail (x = +-72, road width 11m -> sidewalks at +-72 +- 6.3m)
  for (const sx of [-elX, elX]) {
    for (const bz of [-92, -34, 34, 92]) {
      addStraddleBent(sx, bz, true, 6.3);
    }
  }
  // North & South Rail (z = +-112, road width 14m -> sidewalks at +-112 +- 7.8m)
  for (const sz of [-elZ, elZ]) {
    for (const bx of [-44, 44]) {
      addStraddleBent(bx, sz, false, 7.8);
    }
  }
  // 4 Corner Transfer Portal Piers grounded cleanly to local hill elevations
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ox = sx * (elX + 6.4);
      const oz = sz * (elZ + 7.8);
      const footY = getCityElevation(ox, oz) - 0.85;
      const colH = Math.max(2.5, elTrackY - 0.55 - footY);
      const cornerCol = new THREE.Mesh(new THREE.BoxGeometry(1.15, colH, 1.15), pierConcreteMat);
      cornerCol.position.set(ox, footY + colH / 2, oz);
      cornerCol.castShadow = true;
      cornerCol.userData.terrainConformed = true;
      scene.add(cornerCol);
      registerBox(cornerCol, ox, 2.5, oz, 1.25, 5.0, 1.25, false);
      const diagBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 11.2), girderMat);
      diagBeam.position.set(sx * (elX + 3.1), elTrackY - 0.55, sz * (elZ + 3.8));
      diagBeam.rotation.y = Math.atan2(sx * 6.4, sz * 7.8);
      diagBeam.userData.terrainConformed = true;
      scene.add(diagBeam);
    }
  }

  // 4 Green Elevated Train Stations
  const trainStations: TrainStationLocation[] = [
    { id: 'st_bouldercrest', name: 'Bouldercrest MARTA Station', x: -72, z: 0 },
    { id: 'st_bankhead', name: 'Bankhead MARTA Station', x: 72, z: 0 },
    { id: 'st_edgewood', name: 'Edgewood MARTA Station', x: 0, z: -112 },
    { id: 'st_oldnatl', name: 'College Park MARTA Station', x: 0, z: 112 },
  ];
  for (const st of trainStations) {
    const isNS = Math.abs(st.x) > 10;
    const stGroup = new THREE.Group();
    stGroup.position.set(st.x, 0, st.z);
    if (isNS) stGroup.rotation.y = Math.PI / 2;
    stGroup.userData.terrainConformed = true;

    for (const sideZ of [-3.6, 3.6]) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(14, 0.45, 2.6), pierConcreteMat);
      plat.position.set(0, elTrackY + 0.15, sideZ);
      stGroup.add(plat);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.25, 9.6), stationGreenMat);
    canopy.position.set(0, elTrackY + 4.15, 0);
    canopy.castShadow = true;
    stGroup.add(canopy);
    for (const [cx, cz] of [[-6.2, -4.4], [6.2, -4.4], [-6.2, 4.4], [6.2, 4.4]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), girderMat);
      post.position.set(cx, elTrackY + 2.2, cz);
      stGroup.add(post);
    }
    const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.18, 9.75), stationGlowMat);
    beaconBar.position.set(0, elTrackY + 3.92, 0);
    stGroup.add(beaconBar);

    scene.add(stGroup);
  }

  // Animated 3-Car Articulated El-Train gliding continuously around the elevated city loop!
  const elTrainGroup = buildElevatedTrainCar();
  elTrainGroup.position.set(elX, elTrackY + 0.35, 0);
  elTrainGroup.userData.terrainConformed = true;
  scene.add(elTrainGroup);

  const elTrainWaypoints: { x: number; z: number }[] = [
    { x: elX, z: -elZ },
    { x: elX, z: elZ },
    { x: -elX, z: elZ },
    { x: -elX, z: -elZ },
  ];

  // --- 6D. STILWATER NON-BLOCKY BOULEVARD MEDIANS, IRON STREET GRATES & CHINATOWN ARCHED-WALL GARDEN ---
  // 1. Rounded-End Raised Grass Boulevard Medians along Peachtree & Cross Ave (eliminates flat asphalt ribbons!)
  const medianSpecs: [number, number, number, number, number][] = [
    // Cross Ave (East-West along Z = 0)
    [36, 0, 26, 2.35, 0],
    [-36, 0, 26, 2.35, 0],
    [110, 0, 24, 2.2, 0],
    [-110, 0, 24, 2.2, 0],
    // Peachtree Ave (North-South along X = 0)
    [0, -40, 26, 2.55, Math.PI / 2],
    [0, 40, 26, 2.55, Math.PI / 2],
    [0, -142, 22, 2.35, Math.PI / 2],
    [0, 142, 22, 2.35, Math.PI / 2],
  ];
  for (const [mx, mz, mLen, mWid, mRot] of medianSpecs) {
    const med = buildCurvedGrassMedian({
      length: mLen,
      width: mWid,
      curbMat: curbStoneMat,
      grassMat,
    });
    med.position.set(mx, 0, mz);
    med.rotation.y = mRot;
    scene.add(med);
  }

  // 2. Embedded Cast-Iron Subway/Storm Street Grates flush along sunlit avenue lanes
  const streetGrateGeo = new THREE.PlaneGeometry(1.95, 3.85);
  const streetGrateMat = new THREE.MeshStandardMaterial({
    map: textures.streetGrate,
    roughness: 0.56,
    metalness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const grateCoords: [number, number, number][] = [
    [24.5, 4.6, Math.PI / 2], [29.2, 4.6, Math.PI / 2],
    [43.5, 4.6, Math.PI / 2], [48.2, 4.6, Math.PI / 2],
    [-25.5, -4.6, Math.PI / 2], [-30.2, -4.6, Math.PI / 2],
    [-4.8, -28, 0], [-4.8, -32.6, 0],
    [4.8, 28, 0], [4.8, 32.6, 0],
    [26, -108.5, Math.PI / 2], [-26, 108.5, Math.PI / 2],
  ];
  for (const [gx, gz, grot] of grateCoords) {
    const gr = new THREE.Mesh(streetGrateGeo, streetGrateMat);
    gr.rotation.x = -Math.PI / 2;
    gr.rotation.z = grot;
    gr.position.set(gx, 0.042, gz);
    gr.receiveShadow = true;
    scene.add(gr);
  }

  // 3. Signature Stilwater Arched-Brick & Stone Pillar Courtyard Walls (matching reference image!)
  const archedBrickWallMat = new THREE.MeshStandardMaterial({
    map: textures.brickEast,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: 0xc8a496,
    roughness: 0.9,
    metalness: 0.04,
  });

  // Main NE Chinatown Garden Frontage Wall along Cross Ave (4 arched/flat stone-pillared bays!)
  const gardenFrontWall = buildArchedBrickWallRun({
    bays: 4,
    bayWidth: 5.4,
    brickMat: archedBrickWallMat,
    stoneMat: stoneMasonryMat,
    bronzeMat: bronzePlaqueMat,
  });
  gardenFrontWall.position.set(30.2, 0.16, -11.4);
  scene.add(gardenFrontWall);
  registerBox(gardenFrontWall, 30.2, 1.45, -11.4, 22.6, 2.9, 1.15, false);

  // SW Basketball Court Arched Brick Wall facing Cross Ave (leaves wide open approaches on both sides)
  const courtFrontWall = buildArchedBrickWallRun({
    bays: 3,
    bayWidth: 5.6,
    brickMat: archedBrickWallMat,
    stoneMat: stoneMasonryMat,
    bronzeMat: bronzePlaqueMat,
  });
  courtFrontWall.position.set(-34, 0.16, 11.4);
  scene.add(courtFrontWall);
  registerBox(courtFrontWall, -34, 1.45, 11.4, 17.8, 2.9, 1.15, false);

  // Peachtree Blvd North-West & South-East Arched Courtyard Walls (rotated along Peachtree!)
  const peachWallNW = buildArchedBrickWallRun({
    bays: 3,
    bayWidth: 5.4,
    brickMat: archedBrickWallMat,
    stoneMat: stoneMasonryMat,
    bronzeMat: bronzePlaqueMat,
  });
  peachWallNW.position.set(-13.8, 0.16, -48);
  peachWallNW.rotation.y = Math.PI / 2;
  scene.add(peachWallNW);
  registerBox(peachWallNW, -13.8, 1.45, -48, 1.15, 2.9, 17.2, false);

  const peachWallSE = buildArchedBrickWallRun({
    bays: 3,
    bayWidth: 5.4,
    brickMat: archedBrickWallMat,
    stoneMat: stoneMasonryMat,
    bronzeMat: bronzePlaqueMat,
  });
  peachWallSE.position.set(13.8, 0.16, 48);
  peachWallSE.rotation.y = Math.PI / 2;
  scene.add(peachWallSE);
  registerBox(peachWallSE, 13.8, 1.45, 48, 1.15, 2.9, 17.2, false);

  // 4. Ornate Stilwater Chinatown Upturned-Eave Timber Archway Gates (walkable underneath!)
  const chinatownGardenGate = buildChinatownGate({
    span: 6.4,
    stoneMat: stoneMasonryMat,
    glowHaloTex: textures.glowHalo,
  });
  chinatownGardenGate.position.set(50.5, 0.16, -12.2);
  scene.add(chinatownGardenGate);
  // Colliders only on the twin gate columns so players walk smoothly under the archway
  registerBox(chinatownGardenGate, 50.5 - 3.2, 2.6, -12.2, 1.0, 5.2, 1.0, false);
  registerBox(chinatownGardenGate, 50.5 + 3.2, 2.6, -12.2, 1.0, 5.2, 1.0, false);

  // Grand North & South Boulevard Timber Archway Gates spanning Peachtree cleanly from sidewalk to sidewalk!
  for (const gz of [-96, 96]) {
    const grandGate = buildChinatownGate({
      span: 21.6,
      stoneMat: stoneMasonryMat,
      glowHaloTex: textures.glowHalo,
    });
    grandGate.position.set(0, 0.16, gz);
    scene.add(grandGate);
    registerBox(grandGate, -10.8, 2.75, gz, 1.05, 5.2, 1.05, false);
    registerBox(grandGate, 10.8, 2.75, gz, 1.05, 5.2, 1.05, false);
  }

  // 5. NE Chinatown Sunken Garden Lawn, Reflective Stone Pond, Curved Wooden Footbridge & Pagoda Gazebo!
  const gardenLawn = buildCurvedGrassMedian({
    length: 34,
    width: 17.5,
    curbMat: curbStoneMat,
    grassMat,
  });
  gardenLawn.position.set(42, 0.04, -24.5);
  scene.add(gardenLawn);

  // Matte Stone-Rimmed Garden Pond (calm dark slate water, zero plastic glare)
  const pondWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x243a3c,
    roughness: 0.52,
    metalness: 0.06,
    clearcoat: 0,
    envMapIntensity: 0.14,
  });
  const pondRim = buildCurvedGrassMedian({
    length: 13.5,
    width: 7.4,
    curbMat: stoneMasonryMat,
    grassMat: pondWaterMat,
  });
  pondRim.position.set(50.5, 0.16, -23.5);
  scene.add(pondRim);

  // Curved Arched Wooden Footbridge spanning the pond right behind the Chinatown Gate!
  const footbridge = buildArchedFootbridge({
    length: 10.6,
    width: 2.75,
    archHeight: 1.18,
    woodTex: textures.woodFence,
    stoneMat: stoneMasonryMat,
  });
  footbridge.position.set(50.5, 0.22, -23.5);
  footbridge.rotation.y = -0.32;
  scene.add(footbridge);

  // Traditional Curved-Eave Pagoda Gazebo in the back-west corner of the garden
  const pagoda = buildPagodaGazebo(stoneMasonryMat);
  pagoda.position.set(30.5, 0.22, -29.8);
  scene.add(pagoda);
  registerBox(pagoda, 30.5, 1.8, -29.8, 5.8, 3.6, 5.8, false);

  // Sun-baked rounded pocket-park turf islands placed strictly inside open sidewalk lots (zero road overlaps!)
  const pocketLawns: [number, number, number, number, number][] = [
    [-34, -36.8, 14, 7.0, 0],
    [-56, -130, 12, 7.5, 0],
    [56, 130, 12, 7.5, 0],
  ];
  for (const [lx, lz, lw, ld, lrot] of pocketLawns) {
    const lawn = buildCurvedGrassMedian({
      length: lw,
      width: ld,
      curbMat: curbStoneMat,
      grassMat,
    });
    lawn.position.set(lx, 0.04, lz);
    lawn.rotation.y = lrot;
    scene.add(lawn);
  }

  // --- 6E. ICONIC ATLANTA LANDMARKS: 24/7 GAS STATION, BANKHEAD LOUNGE, I-20 GANTRIES, BILLBOARDS & WET PUDDLES ---

  // 1. 24/7 Zone 6 Gas Station & Illuminated Canopy Forecourt (Open Eastside Corner Lot at x:-121, z:-19)
  {
    const gx = -121;
    const gz = -19;
    const canopyW = 14.5;
    const canopyD = 9.4;
    const canopyY = 4.65;

    const forecourtPad = new THREE.Mesh(
      new THREE.BoxGeometry(16.5, 0.18, 11.4),
      new THREE.MeshStandardMaterial({
        map: textures.sidewalk,
        normalMap: textures.sidewalkNormal,
        color: 0x9ca3af,
        roughness: 0.82,
      })
    );
    forecourtPad.position.set(gx, 0.12, gz);
    forecourtPad.receiveShadow = true;
    scene.add(forecourtPad);

    const canopyFasciaMat = new THREE.MeshStandardMaterial({
      map: textures.gasStationCanopy,
      emissive: 0xffffff,
      emissiveMap: textures.gasStationCanopy,
      emissiveIntensity: 0.42,
      roughness: 0.42,
      metalness: 0.15,
    });
    canopyFasciaMat.userData.emissiveScale = 0.65;
    const canopySoffitMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xcbe7f8,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });
    canopySoffitMat.userData.emissiveScale = 0.65;
    emissiveMaterials.push(canopyFasciaMat, canopySoffitMat);

    const canopyDeck = new THREE.Mesh(
      new THREE.BoxGeometry(canopyW, 0.95, canopyD),
      [
        canopyFasciaMat,
        canopyFasciaMat,
        roofMat,
        canopySoffitMat,
        canopyFasciaMat,
        canopyFasciaMat,
      ]
    );
    canopyDeck.position.set(gx, canopyY, gz);
    canopyDeck.castShadow = true;
    canopyDeck.receiveShadow = true;
    scene.add(canopyDeck);
    registerBox(canopyDeck, gx, canopyY, gz, canopyW, 0.95, canopyD, true, 'eastside');

    // Steel Canopy Support Columns + Twin Fuel Pump Islands + Safety Bollards
    const colMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.45 });
    const pumpBodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.3, roughness: 0.4 });
    const pumpScreenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    pumpScreenMat.userData.emissiveScale = 0.7;
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.15 });
    emissiveMaterials.push(pumpScreenMat);

    for (const offX of [-3.8, 3.8]) {
      const island = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 6.2), trimConcreteMat);
      island.position.set(gx + offX, 0.28, gz);
      island.receiveShadow = true;
      scene.add(island);

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.52, canopyY - 0.5, 0.52), colMat);
      pillar.position.set(gx + offX, (canopyY - 0.5) / 2 + 0.16, gz);
      pillar.castShadow = true;
      scene.add(pillar);
      registerBox(pillar, gx + offX, 2.2, gz, 0.65, 4.2, 0.65, false);

      // Twin Fuel Dispensers per island (excellent waist/chest urban shootout cover!)
      for (const offZ of [-1.85, 1.85]) {
        const pump = new THREE.Group();
        pump.position.set(gx + offX, 0.4, gz + offZ);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.72, 0.62), pumpBodyMat);
        body.position.y = 0.86;
        body.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.68), colMat);
        cap.position.y = 1.78;
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.66), pumpScreenMat);
        screen.position.y = 1.18;
        pump.add(body, cap, screen);
        scene.add(pump);
        registerBox(pump, gx + offX, 1.25, gz + offZ, 1.0, 1.9, 0.72, false);
        coverSpots.push({ x: gx + offX, z: gz + offZ, gangBias: 'eastside', role: 'block' });
      }

      // Yellow safety bollards protecting island ends
      for (const bz of [-3.0, 3.0]) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.05, 8), bollardMat);
        bollard.position.set(gx + offX, 0.72, gz + bz);
        bollard.castShadow = true;
        scene.add(bollard);
      }

      // Subtle overhead canopy glow halo visible at dusk & midnight
      const cHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.glowHalo,
          color: 0xd8eefc,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      cHalo.position.set(gx + offX, canopyY - 0.65, gz);
      cHalo.scale.set(3.4, 3.4, 1);
      cHalo.raycast = () => {};
      scene.add(cHalo);
      streetLightHalos.push(cHalo);
    }

    // Street-side Tall Illuminated Fuel Price Pylon Sign
    const pylonPole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 6.4, 0.36), poleMat);
    pylonPole.position.set(gx + 7.6, 3.3, gz + 5.2);
    const pylonBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.45), canopyFasciaMat);
    pylonBox.position.set(gx + 7.6, 5.8, gz + 5.2);
    scene.add(pylonPole, pylonBox);
    registerBox(pylonPole, gx + 7.6, 3.2, gz + 5.2, 0.6, 6.4, 0.6, false);

    // Peachtree 24/7 Express Car Wash Drive-Through Bay on dedicated NE Peachtree commercial lot (x:+17.5, z:-82)
    // Opposite ATL Wings & Cutz (-17.5, -80) — zero obstruction of Peachtree Ave or Armory/Clinic doors!
    const cwX = 17.5;
    const cwZ = -82;
    const cwPad = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.18, 15.2),
      new THREE.MeshStandardMaterial({
        map: textures.sidewalk,
        normalMap: textures.sidewalkNormal,
        color: 0x8f96a2,
        roughness: 0.86,
      })
    );
    cwPad.position.set(cwX, 0.14, cwZ);
    cwPad.receiveShadow = true;
    scene.add(cwPad);

    const cwDeck = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.85, 13.6),
      [
        canopyFasciaMat,
        canopyFasciaMat,
        roofMat,
        canopySoffitMat,
        canopyFasciaMat,
        canopyFasciaMat,
      ]
    );
    cwDeck.position.set(cwX, 4.95, cwZ);
    cwDeck.castShadow = true;
    scene.add(cwDeck);
    registerBox(cwDeck, cwX, 4.95, cwZ, 9.6, 0.85, 13.6, true);
    for (const [ox, oz] of [[-4.1, -5.6], [4.1, -5.6], [-4.1, 5.6], [4.1, 5.6]]) {
      const cwCol = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.7, 0.48), colMat);
      cwCol.position.set(cwX + ox, 2.35 + 0.16, cwZ + oz);
      cwCol.castShadow = true;
      scene.add(cwCol);
      registerBox(cwCol, cwX + ox, 2.5, cwZ + oz, 0.58, 4.7, 0.58, false);
    }
  }

  // 2. Bankhead Street Lounge & Festoon-Lit Pergola Plaza (Open Westend Corner Lot at x:121, z:19)
  {
    const px = 121;
    const pz = 19;
    const timberMat = new THREE.MeshStandardMaterial({
      map: textures.woodFence,
      normalMap: textures.woodFenceNormal,
      color: 0x5c3d28,
      roughness: 0.82,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xffb347,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    bulbMat.userData.emissiveScale = 0.8;
    emissiveMaterials.push(bulbMat);

    // Raised stone patio deck
    const patio = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 8.8), stoneMasonryMat);
    patio.position.set(px, 0.14, pz);
    patio.receiveShadow = true;
    scene.add(patio);

    // 4 Corner Timber Pergola Posts + Overhead Slatted Beam Canopy
    for (const [ox, oz] of [[-5.2, -3.5], [5.2, -3.5], [-5.2, 3.5], [5.2, 3.5]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.5, 0.32), timberMat);
      post.position.set(px + ox, 1.95, pz + oz);
      post.castShadow = true;
      scene.add(post);
      registerBox(post, px + ox, 1.95, pz + oz, 0.42, 3.5, 0.42, false);
    }
    for (const oz of [-3.5, 3.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.26, 0.24), timberMat);
      beam.position.set(px, 3.65, pz + oz);
      beam.castShadow = true;
      scene.add(beam);
    }
    for (let sx = -4.6; sx <= 4.6; sx += 1.15) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 7.6), timberMat);
      slat.position.set(px + sx, 3.82, pz);
      slat.castShadow = true;
      scene.add(slat);
    }
    // Glowing warm festoon cafe bulbs hanging under the pergola
    for (let bx = -4.0; bx <= 4.0; bx += 2.0) {
      for (const bz of [-1.8, 1.8]) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bulbMat);
        bulb.position.set(px + bx, 3.45, pz + bz);
        scene.add(bulb);
      }
    }
    // Twin Picnic Tables for street hangout vibes & tactical crouch cover
    for (const tx of [px - 2.6, px + 2.6]) {
      const tbl = new THREE.Group();
      tbl.position.set(tx, 0.25, pz);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.05), timberMat);
      top.position.y = 0.78;
      top.castShadow = true;
      const benchL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.34), timberMat);
      benchL.position.set(0, 0.44, -0.78);
      const benchR = benchL.clone();
      benchR.position.z = 0.78;
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 1.65), poleMat);
      leg1.position.set(-0.75, 0.39, 0);
      const leg2 = leg1.clone();
      leg2.position.x = 0.75;
      tbl.add(top, benchL, benchR, leg1, leg2);
      scene.add(tbl);
      registerBox(tbl, tx, 0.65, pz, 2.3, 0.9, 1.8, false, undefined, true);
    }
    coverSpots.push({ x: px, z: pz, gangBias: 'westend', role: 'block' });
  }

  // 3. Interstate-20 / Peachtree Overhead Steel-Truss Highway Gantries (High 6.9m clearance!)
  const gantrySteelMat = new THREE.MeshStandardMaterial({
    color: 0x7b8591,
    metalness: 0.45,
    roughness: 0.52,
    envMapIntensity: 0.65,
  });
  const gantrySignMat = new THREE.MeshStandardMaterial({
    map: textures.highwayGantrySign,
    emissive: 0xffffff,
    emissiveMap: textures.highwayGantrySign,
    emissiveIntensity: 0.38,
    roughness: 0.44,
    metalness: 0.1,
  });
  gantrySignMat.userData.emissiveScale = 0.62;
  emissiveMaterials.push(gantrySignMat);

  for (const gz of [-56, 54]) {
    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0, gz);
    // Side vertical truss towers positioned cleanly on Peachtree sidewalks (x = +-10.8)
    for (const sx of [-10.8, 10.8]) {
      const colA = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.2, 8), gantrySteelMat);
      colA.position.set(sx, 4.1, -0.45);
      colA.castShadow = true;
      const colB = colA.clone();
      colB.position.z = 0.45;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.5), trimConcreteMat);
      base.position.set(sx, 0.4, 0);
      gGroup.add(colA, colB, base);
      registerBox(base, sx, 4.1, gz, 0.9, 8.2, 1.5, false);
    }
    // Upper & lower horizontal bridge chords spanning the 4-lane avenue
    const chordTop = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.22, 0.9), gantrySteelMat);
    chordTop.position.set(0, 8.05, 0);
    const chordBot = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.22, 0.9), gantrySteelMat);
    chordBot.position.set(0, 6.85, 0);
    gGroup.add(chordTop, chordBot);
    for (let tx = -9.5; tx <= 9.5; tx += 1.9) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), gantrySteelMat);
      brace.position.set(tx, 7.45, 0);
      brace.rotation.z = tx % 2 === 0 ? 0.55 : -0.55;
      gGroup.add(brace);
    }
    // Dual-sided illuminated I-20 Peachtree highway sign board
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.55, 0.26), gantrySignMat);
    signBoard.position.set(0, 7.45, 0);
    signBoard.castShadow = true;
    gGroup.add(signBoard);
    scene.add(gGroup);
  }

  // 4. Illuminated Rooftop Steel-Truss Atlanta Billboards (perched atop iconic corner roofs!)
  const bbZone6Mat = new THREE.MeshStandardMaterial({
    map: textures.billboardZone6,
    emissive: 0xffffff,
    emissiveMap: textures.billboardZone6,
    emissiveIntensity: 0.45,
    roughness: 0.42,
  });
  bbZone6Mat.userData.emissiveScale = 0.65;
  const bbMusicMat = new THREE.MeshStandardMaterial({
    map: textures.billboardMusic,
    emissive: 0xffffff,
    emissiveMap: textures.billboardMusic,
    emissiveIntensity: 0.45,
    roughness: 0.42,
  });
  bbMusicMat.userData.emissiveScale = 0.65;
  emissiveMaterials.push(bbZone6Mat, bbMusicMat);

  const rooftopBillboards: { x: number; y: number; z: number; rotY: number; mat: THREE.Material }[] = [
    { x: -26, y: 7.7, z: -24, rotY: Math.PI / 4, mat: bbZone6Mat },
    { x: -17.5, y: 6.8, z: -80, rotY: Math.PI / 2, mat: bbMusicMat },
    { x: 26, y: 7.7, z: 24, rotY: -Math.PI * 0.75, mat: bbMusicMat },
    { x: 24, y: 8.4, z: 134, rotY: Math.PI, mat: bbZone6Mat },
  ];
  for (const bb of rooftopBillboards) {
    const bg = new THREE.Group();
    bg.position.set(bb.x, bb.y, bb.z);
    bg.rotation.y = bb.rotY;
    // Steel support struts + catwalk ledge
    for (const lx of [-4.2, 0, 4.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), gantrySteelMat);
      leg.position.set(lx, 1.6, 0);
      bg.add(leg);
    }
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 1.2), gantrySteelMat);
    catwalk.position.set(0, 2.2, 0.65);
    bg.add(catwalk);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.5, 0.35), poleMat);
    frame.position.set(0, 4.5, 0);
    frame.castShadow = true;
    const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.05), bb.mat);
    faceFront.position.set(0, 4.5, 0.2);
    const faceBack = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.05), bb.mat);
    faceBack.position.set(0, 4.5, -0.2);
    faceBack.rotation.y = Math.PI;
    bg.add(frame, faceFront, faceBack);
    scene.add(bg);
  }

  // 6. Iconic Peachtree "WELCOME TO ZONE 6 · ATLANTA" Illuminated Steel Street Archway (z = -18)
  {
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, -18);
    const archDarkSteel = new THREE.MeshStandardMaterial({
      color: 0x1e242e,
      metalness: 0.18,
      roughness: 0.84,
      envMapIntensity: 0.04,
    });
    const archGoldTrim = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.38,
    });
    archGoldTrim.userData.emissiveScale = 0.72;
    const archMarqueeMat = new THREE.MeshStandardMaterial({
      map: textures.archSignZone6,
      emissive: 0xffffff,
      emissiveMap: textures.archSignZone6,
      emissiveIntensity: 0.58,
      roughness: 0.38,
      metalness: 0.12,
    });
    archMarqueeMat.userData.emissiveScale = 0.72;
    emissiveMaterials.push(archGoldTrim, archMarqueeMat);

    // Side stone pedestals & steel lattice support towers cleanly on sidewalks (x = +-10.9)
    for (const sx of [-10.9, 10.9]) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.4, 1.55), stoneMasonryMat);
      ped.position.set(sx, 0.7, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 7.6, 0.82), archDarkSteel);
      col.position.set(sx, 5.1, 0);
      col.castShadow = true;
      const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.2, 0.9), archGoldTrim);
      accentStrip.position.set(sx + (sx > 0 ? -0.32 : 0.32), 5.1, 0);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), archGoldTrim);
      finial.position.set(sx, 9.25, 0);
      archGroup.add(ped, col, accentStrip, finial);
      registerBox(ped, sx, 4.4, -18, 1.6, 8.8, 1.6, false);
    }

    // Overhead steel bridge truss & arched Art Deco cresting (6.9m clear road height!)
    const lowerSpan = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.38, 1.05), archDarkSteel);
    lowerSpan.position.set(0, 7.05, 0);
    lowerSpan.castShadow = true;
    const upperSpan = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.36, 1.05), archDarkSteel);
    upperSpan.position.set(0, 9.45, 0);
    const goldRailBot = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.12, 1.12), archGoldTrim);
    goldRailBot.position.set(0, 6.84, 0);
    const goldRailTop = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.12, 1.12), archGoldTrim);
    goldRailTop.position.set(0, 9.66, 0);
    const marqueeBox = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.35, 0.56), archDarkSteel);
    marqueeBox.position.set(0, 8.25, 0);
    marqueeBox.castShadow = true;
    const faceS = new THREE.Mesh(new THREE.PlaneGeometry(15.1, 2.18), archMarqueeMat);
    faceS.position.set(0, 8.25, 0.31);
    const faceN = new THREE.Mesh(new THREE.PlaneGeometry(15.1, 2.18), archMarqueeMat);
    faceN.position.set(0, 8.25, -0.31);
    faceN.rotation.y = Math.PI;
    archGroup.add(lowerSpan, upperSpan, goldRailBot, goldRailTop, marqueeBox, faceS, faceN);

    // Decorative diagonal truss struts flanking the marquee
    for (const side of [-1, 1]) {
      for (const ox of [8.5, 9.6]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.16), archDarkSteel);
        strut.position.set(side * ox, 8.25, 0);
        strut.rotation.z = side * 0.25;
        archGroup.add(strut);
      }
    }
    scene.add(archGroup);
  }

  // 7. Glazed MARTA Peachtree Pedestrian Skybridge spanning across the main avenue (z = +24, 6.9m clear height)
  {
    const sbGroup = new THREE.Group();
    sbGroup.position.set(0, 0, 24);
    const sbSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.22,
      roughness: 0.82,
      envMapIntensity: 0.05,
    });
    const sbGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e3a5f,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      roughness: 0.74,
      metalness: 0.06,
      clearcoat: 0,
      transparent: true,
      opacity: 0.64,
      envMapIntensity: 0.06,
    });
    sbGlassMat.userData.emissiveScale = 0.45;
    const sbGlowStripMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    sbGlowStripMat.userData.emissiveScale = 0.85;
    emissiveMaterials.push(sbGlassMat, sbGlowStripMat);

    // Side sidewalk concrete/glass elevator towers (cleanly at x = +-11.6)
    for (const sx of [-11.6, 11.6]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 10.6, 3.8), stoneMasonryMat);
      tower.position.set(sx, 5.3, 0);
      tower.castShadow = true;
      tower.receiveShadow = true;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.68, 7.2, 2.2), sbGlassMat);
      winBand.position.set(sx, 5.4, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.45, 4.1), sbSteelMat);
      cap.position.set(sx, 10.8, 0);
      sbGroup.add(tower, winBand, cap);
      registerBox(tower, sx, 5.3, 24, 2.7, 10.6, 3.9, false);
    }

    // Elevated enclosed glass skyway tube (floor at y = 7.0, roof at y = 10.1)
    const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.55, 3.6), sbSteelMat);
    floorDeck.position.set(0, 7.1, 0);
    floorDeck.castShadow = true;
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.42, 3.8), sbSteelMat);
    roofDeck.position.set(0, 10.2, 0);
    roofDeck.castShadow = true;
    const interiorGlow = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.22, 1.8), sbGlowStripMat);
    interiorGlow.position.set(0, 9.88, 0);
    sbGroup.add(floorDeck, roofDeck, interiorGlow);

    for (const fz of [-1.72, 1.72]) {
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(20.8, 2.55, 0.14), sbGlassMat);
      glassWall.position.set(0, 8.65, fz);
      sbGroup.add(glassWall);
      for (let mx = -9.6; mx <= 9.6; mx += 3.2) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.24), sbSteelMat);
        mullion.position.set(mx, 8.65, fz);
        sbGroup.add(mullion);
      }
    }
    scene.add(sbGroup);
  }

  // 8. Bouldercrest Reflection Fountain Pocket Park (Open SW Corner Lot at x:-121, z:+19)
  {
    const fx = -121;
    const fz = 19;
    const plazaDeck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 11.2), stoneMasonryMat);
    plazaDeck.position.set(fx, 0.14, fz);
    plazaDeck.receiveShadow = true;
    scene.add(plazaDeck);

    const fountain = buildPlazaFountain(stoneMasonryMat);
    fountain.position.set(fx, 0.24, fz);
    scene.add(fountain);
    registerBox(fountain, fx, 1.2, fz, 7.6, 2.2, 7.6, false);
    coverSpots.push({ x: fx - 4.8, z: fz, gangBias: 'eastside', role: 'block' });
    coverSpots.push({ x: fx + 4.8, z: fz, gangBias: 'eastside', role: 'block' });

    // 4 Flanking stone planter benches + glowing garden bollards
    const benchLanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    });
    benchLanternMat.userData.emissiveScale = 0.78;
    emissiveMaterials.push(benchLanternMat);
    for (const [bx, bz, rot] of [
      [fx - 5.8, fz - 3.6, 0],
      [fx + 5.8, fz - 3.6, 0],
      [fx - 5.8, fz + 3.6, 0],
      [fx + 5.8, fz + 3.6, 0],
    ]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.62, 0.9), trimConcreteMat);
      bench.position.set(bx, 0.54, bz);
      bench.rotation.y = rot;
      bench.castShadow = true;
      bench.receiveShadow = true;
      scene.add(bench);
      registerBox(bench, bx, 0.54, bz, 2.4, 0.65, 0.95, false, undefined, true);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.05, 8), ironMat);
      post.position.set(bx + (bx < fx ? -1.4 : 1.4), 0.72, bz);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), benchLanternMat);
      lamp.position.set(bx + (bx < fx ? -1.4 : 1.4), 1.25, bz);
      scene.add(post, lamp);
    }
  }

  // 9. Bankhead Street-Art Mural Plaza & Zone 6 Wings Food Truck Court (Open NE Corner Lot at x:+121, z:-19)
  {
    const mx = 121;
    const mz = -19;
    const courtPad = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.2, 11.4), stoneMasonryMat);
    courtPad.position.set(mx, 0.14, mz);
    courtPad.receiveShadow = true;
    scene.add(courtPad);

    // Hero Freestanding Brick Mural Wall showcasing "ATLANTA · ZONE 6 TRENCHES" aerosol artwork
    const heroMuralMat = new THREE.MeshStandardMaterial({
      map: textures.muralAtlHero,
      emissive: 0xffffff,
      emissiveMap: textures.muralAtlHero,
      emissiveIntensity: 0.2,
      roughness: 0.78,
    });
    heroMuralMat.userData.emissiveScale = 0.45;
    emissiveMaterials.push(heroMuralMat);
    const muralWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.2, 0.72), brickWallMat);
    muralWall.position.set(mx, 2.8, mz - 4.4);
    muralWall.castShadow = true;
    muralWall.receiveShadow = true;
    const muralFace = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 4.55), heroMuralMat);
    muralFace.position.set(mx, 2.85, mz - 4.0);
    const muralCap = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.26, 0.96), trimConcreteMat);
    muralCap.position.set(mx, 5.5, mz - 4.4);
    scene.add(muralWall, muralFace, muralCap);
    registerBox(muralWall, mx, 2.8, mz - 4.4, 11.6, 5.4, 0.9, false);

    // Colorful Zone 6 Street Food / Wings Truck parked on the lot!
    const truck = new THREE.Group();
    truck.position.set(mx - 2.4, 0.24, mz + 0.8);
    truck.rotation.y = 0.18;
    const truckBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xea580c,
      roughness: 0.88,
      metalness: 0.04,
      clearcoat: 0,
      specularIntensity: 0.10,
      envMapIntensity: 0.03,
    });
    truckBodyMat.userData.preserveCarPaint = true;
    const truckCab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.55, 5.8), truckBodyMat);
    truckCab.position.y = 1.65;
    truckCab.castShadow = true;
    const truckStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.46, 5.84),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.92 })
    );
    truckStripe.position.y = 1.25;
    const truckAwning = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.12, 3.2),
      new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.82 })
    );
    truckAwning.position.set(1.65, 2.45, -0.2);
    truckAwning.rotation.z = -0.34;
    const truckWindow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.92, 2.6),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xffc864,
        emissiveIntensity: 0.55,
      })
    );
    truckWindow.position.set(1.18, 1.75, -0.2);
    (truckWindow.material as THREE.MeshStandardMaterial).userData.emissiveScale = 0.72;
    emissiveMaterials.push(truckWindow.material as THREE.MeshStandardMaterial);
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.88 });
    for (const [wx, wz] of [[-1.12, -1.85], [1.12, -1.85], [-1.12, 1.85], [1.12, 1.85]]) {
      const wh = new THREE.Mesh(wheelGeo, wheelMat);
      wh.position.set(wx, 0.42, wz);
      truck.add(wh);
    }
    truck.add(truckCab, truckStripe, truckAwning, truckWindow);
    scene.add(truck);
    registerBox(truck, mx - 2.4, 1.6, mz + 0.8, 2.8, 3.0, 6.0, false);
    coverSpots.push({ x: mx + 2.4, z: mz + 0.8, gangBias: 'westend', role: 'block' });
  }

  // 10. Subtle Realistic Street Puddles (muted damp asphalt in dry weather; soft reflections during Rain)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2432,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0,
    specularIntensity: 0.12,
    envMapIntensity: 0.08,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const puddleCoords: [number, number, number, number, number][] = [
    [-4.6, -29, 2.4, 1.3, 0.3], [5.2, -38, 2.8, 1.6, -0.2], [-5.4, 24, 2.6, 1.4, 0.5],
    [4.4, 38, 2.5, 1.4, -0.4], [3.6, 78, 2.4, 1.3, -0.3],
    [-26, -3.5, 2.8, 1.4, 0.1], [32, 4.2, 2.9, 1.5, -0.15], [-64, 3.6, 2.5, 1.3, 0.25],
    [66, -3.8, 2.6, 1.4, -0.2], [-96, -4.1, 3.0, 1.6, 0.08], [98, 3.9, 2.7, 1.4, -0.1],
    [-46, -62, 2.5, 1.3, 0.2], [48, 62, 2.6, 1.4, -0.25], [-92, 62, 2.5, 1.3, 0.18],
    [90, -62, 2.6, 1.4, -0.12], [-18, -112, 2.8, 1.5, 0.05], [22, 112, 2.7, 1.4, -0.08],
    [-72, -34, 2.3, 1.2, 0.4], [72, 34, 2.5, 1.3, -0.35], [-148, -14, 2.6, 1.4, 0.1],
    [148, 16, 2.7, 1.4, -0.12],
  ];
  for (const [px, pz, rx, rz, rot] of puddleCoords) {
    const p = buildTerrainConformedPlane(rx * 2, rz * 2, px, pz, 0.048, puddleMat, rot, 2.2);
    scene.add(p);
  }

  // --- 7. CITY PERIMETER, ORGANIC STILWATER SHADE TREES & STEPPED SKYLINE ---
  const fenceMat = new THREE.MeshStandardMaterial({
    map: textures.chainLink,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.7,
  });
  const fenceSegs: [number, number, number, number][] = [
    [0, -238, 588, 0],
    [0, 238, 588, 0],
    [-292, 0, 476, Math.PI / 2],
    [292, 0, 476, Math.PI / 2],
  ];
  for (const [fx, fz, len, rot] of fenceSegs) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 3.2), fenceMat);
    f.position.set(fx, 1.6, fz);
    f.rotation.y = rot;
    scene.add(f);
  }

  // Grass-bed garden/park trees (no sidewalk iron grates!) vs concrete sidewalk street trees (with iron tree grates!)
  const parkTreeCoords: [number, number][] = [
    [28.5, -16.2], [38.5, -16.8], [41.5, -29.2], [58.5, -17.5], [59.5, -28.5],
    [-34, -36.8],
  ];
  const treeCoords: [number, number][] = [
    // Chinatown perimeter sidewalk trees
    [21.5, -15.5], [24.5, -34.5],
    // Core avenue & block shade trees (strictly clear of hideouts, court fences, roads, and utility poles!)
    [-20, 14], [-50, 14], [-18, -46], [18, 46],
    [-108, -11.5], [-108, 11.5], [108, -11.5], [108, 11.5],
    [-62, -100], [62, -100], [-62, 100], [62, 100],
    [-81.5, -53.8], [81.5, 53.8], [-84, 52], [84, -52],
    [-132, -52], [-132, 52], [132, -52], [132, 52],
    [-28, -166], [28, -166], [-92, -166], [92, -166],
    [-28, 166], [28, 166], [-92, 166], [92, 166],
    [-206, -96], [-206, -18], [-206, 96],
    [206, -96], [206, 18], [206, 96],
  ];
  parkTreeCoords.forEach(([tx, tz], idx) => {
    const tree = buildUrbanTree(idx + 50, textures.barkTex, textures.barkNormal);
    tree.position.set(tx, 0.16, tz);
    const s = 0.9 + (idx % 3) * 0.1;
    tree.scale.set(s, s, s);
    scene.add(tree);
  });
  treeCoords.forEach(([tx, tz], idx) => {
    const tree = buildUrbanTree(idx + 5, textures.barkTex, textures.barkNormal);
    tree.position.set(tx, 0.16, tz);
    const s = 0.88 + (idx % 4) * 0.11;
    tree.scale.set(s, s, s);
    scene.add(tree);
    scene.add(buildTreeGrate(tx, tz));
  });

  // Towering Stepped Downtown Stilwater/Atlanta Skyline (non-blocky multi-tier silhouettes, zero landmark overlap!)
  const skylineMat = new THREE.MeshStandardMaterial({
    map: textures.skylineTowerColor,
    emissive: 0xffffff,
    emissiveMap: textures.skylineTowerEmissive,
    emissiveIntensity: 0.35,
    color: 0x9b8e8c,
    roughness: 0.82,
    metalness: 0.12,
    envMapIntensity: 0.38,
  });
  skylineMat.userData.emissiveScale = 0.7;
  const glassTowerMat = new THREE.MeshStandardMaterial({
    map: textures.skylineTowerColor,
    emissive: 0xffffff,
    emissiveMap: textures.skylineTowerEmissive,
    emissiveIntensity: 0.38,
    color: 0x8590a6,
    roughness: 0.42,
    metalness: 0.35,
    envMapIntensity: 0.62,
  });
  glassTowerMat.userData.emissiveScale = 0.72;
  emissiveMaterials.push(skylineMat, glassTowerMat);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

  // Custom landmark crown coordinates (skip generic crown/antenna on these so nothing pokes through!)
  const landmarkCrownKeys = new Set(['16,-348', '82,-336', '-112,-334', '146,-324']);

  const towerSpec: [number, number, number, number, number, boolean][] = [
    // North Midtown / Downtown Skyline Wall pushed cleanly outside Grant Park (Z <= -310)
    [-265, -312, 34, 72, 30, false],
    [-195, -324, 30, 96, 30, true],
    [-112, -334, 32, 128, 30, true],
    [16, -348, 36, 178, 34, true],
    [82, -336, 32, 134, 30, true],
    [146, -324, 34, 102, 30, false],
    [232, -312, 32, 74, 30, true],
    // West Skyline Towers pushed cleanly outside Kirkwood Cul-de-Sac (X <= -350)
    [-352, -165, 34, 58, 34, false],
    [-358, -72, 32, 68, 38, true],
    [-358, 28, 34, 54, 40, false],
    [-350, 132, 34, 62, 36, true],
    // East Skyline Towers pushed cleanly outside Bankhead Strip Plaza (X >= 350)
    [352, -165, 34, 64, 34, true],
    [358, -68, 32, 78, 38, false],
    [358, 34, 34, 60, 40, true],
    [350, 132, 34, 56, 36, false],
    // South Horizon Towers pushed cleanly outside Mechanicsville Auto Yard (Z >= 315)
    [-188, 315, 36, 54, 32, false],
    [-96, 325, 38, 66, 32, true],
    [0, 332, 42, 78, 34, true],
    [98, 325, 38, 62, 32, false],
    [192, 315, 36, 52, 32, true],
  ];

  for (const [sx, sz, sw, sh, sd, isGlass] of towerSpec) {
    const tMat = isGlass ? glassTowerMat : skylineMat;
    const hasCustomCrown = landmarkCrownKeys.has(`${sx},${sz}`);
    // Stepped 3-tier skyscraper massing (podium -> shaft -> setback crown)
    const lowerH = sh * 0.68;
    const upperH = sh * 0.32;
    const bLow = new THREE.Mesh(new THREE.BoxGeometry(sw, lowerH, sd), tMat);
    bLow.position.set(sx, lowerH / 2, sz);
    const bUp = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.72, upperH, sd * 0.72), tMat);
    bUp.position.set(sx, lowerH + upperH / 2, sz);
    scene.add(bLow, bUp);

    if (!hasCustomCrown) {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.44, 6, sd * 0.44), trimConcreteMat);
      crown.position.set(sx, sh + 3, sz);
      scene.add(crown);
      if (sh >= 100) {
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 16, 6), ironMat);
        antenna.position.set(sx, sh + 13, sz);
        const bcn = new THREE.Mesh(new THREE.SphereGeometry(1.45, 6, 6), beaconMat.clone());
        bcn.position.set(sx, sh + 21.5, sz);
        bcn.userData.phase = sx * 0.05 + sz * 0.03;
        scene.add(antenna, bcn);
        skylineBeacons.push(bcn);
      }
    }
  }

  // Iconic Downtown Atlanta Landmarks on the North Horizon:
  // 1. Bank of America Plaza (Illuminated Golden Open-Lattice Pyramid Crown + Tall Spire at x:16, z:-348)
  const boaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xffb84d,
    emissiveIntensity: 0.48,
    metalness: 0.55,
    roughness: 0.36,
    envMapIntensity: 0.65,
  });
  boaGoldMat.userData.emissiveScale = 0.75;
  emissiveMaterials.push(boaGoldMat);
  const boaCrown = new THREE.Mesh(new THREE.ConeGeometry(11.5, 28, 4), boaGoldMat);
  boaCrown.position.set(16, 192, -348);
  boaCrown.rotation.y = Math.PI / 4;
  const boaSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.85, 26, 6), boaGoldMat);
  boaSpire.position.set(16, 217, -348);
  const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.75, 8, 8), beaconMat.clone());
  spireBeacon.position.set(16, 231, -348);
  spireBeacon.userData.phase = 0.2;
  scene.add(boaCrown, boaSpire, spireBeacon);
  skylineBeacons.push(spireBeacon);

  // 2. Westin Peachtree Plaza (Iconic Cylindrical Glass Skyscraper + Illuminated Sky-Lounge Ring at x:-46, z:-341)
  const westinMat = new THREE.MeshStandardMaterial({
    map: textures.skylineTowerColor,
    emissive: 0xbae6fd,
    emissiveMap: textures.skylineTowerEmissive,
    emissiveIntensity: 0.38,
    color: 0x64748b,
    roughness: 0.32,
    metalness: 0.48,
    envMapIntensity: 0.65,
  });
  westinMat.userData.emissiveScale = 0.7;
  emissiveMaterials.push(westinMat);
  const westinCyl = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 17.4, 162, 22), westinMat);
  westinCyl.position.set(-46, 81, -341);
  const westinRing = new THREE.Mesh(new THREE.TorusGeometry(16.6, 1.35, 8, 24), boaGoldMat);
  westinRing.rotation.x = Math.PI / 2;
  westinRing.position.set(-46, 158, -341);
  const westinAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.65, 22, 6), ironMat);
  westinAnt.position.set(-46, 173, -341);
  const westinBcn = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), beaconMat.clone());
  westinBcn.position.set(-46, 185, -341);
  westinBcn.userData.phase = 1.9;
  scene.add(westinCyl, westinRing, westinAnt, westinBcn);
  skylineBeacons.push(westinBcn);

  // 3. One Atlantic Center (Iconic Stepped Gothic Copper-Gold Pyramid Crown at x:82, z:-336)
  const oacPyramid = new THREE.Mesh(new THREE.ConeGeometry(12.2, 26, 4), boaGoldMat);
  oacPyramid.position.set(82, 151, -336);
  oacPyramid.rotation.y = Math.PI / 4;
  scene.add(oacPyramid);

  // 4. 191 Peachtree Tower (Twin Illuminated Crown Lanterns at x:-112, z:-334)
  const crownLanternMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.58,
    roughness: 0.32,
    metalness: 0.35,
  });
  crownLanternMat.userData.emissiveScale = 0.7;
  emissiveMaterials.push(crownLanternMat);
  for (const lx of [-118.5, -105.5]) {
    const twinCrown = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 18, 6), crownLanternMat);
    twinCrown.position.set(lx, 141, -334);
    scene.add(twinCrown);
  }

  // 5. Truist Plaza (Stepped Illuminated Neo-Classical Crown at x:146, z:-324)
  const truistLantern = new THREE.Mesh(new THREE.BoxGeometry(14, 15, 14), boaGoldMat);
  truistLantern.position.set(146, 114, -324);
  scene.add(truistLantern);

  // 6. Rotating Illuminated SkyView Atlanta Ferris Wheel on the North Horizon (x:-16, z:-296)
  const skyView = buildSkyViewFerrisWheel();
  skyView.group.position.set(-16, 0, -296);
  skyView.group.rotation.y = 0.22;
  scene.add(skyView.group);

  // Distant Hazy Blue-Steel Suspension Bridge spanning cleanly behind the Downtown Skyline (zero tower clipping!)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(18, 0, -408);
  const bridgeSteelMat = new THREE.MeshStandardMaterial({
    color: 0x5f7489,
    roughness: 0.88,
    metalness: 0.16,
    envMapIntensity: 0.04,
  });
  // Long bridge road deck + truss girder
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(240, 2.4, 7.5), bridgeSteelMat);
  bridgeDeck.position.set(0, 24, 0);
  bridgeGroup.add(bridgeDeck);
  // Twin 68m portal suspension towers with cross-bracing
  for (const tx of [-62, 62]) {
    for (const tz of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.6, 68, 2.6), bridgeSteelMat);
      col.position.set(tx, 34, tz);
      bridgeGroup.add(col);
    }
    for (const ty of [34, 52, 65]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 10.2), bridgeSteelMat);
      cross.position.set(tx, ty, 0);
      bridgeGroup.add(cross);
    }
  }
  // Sweeping parabolic main suspension cables + vertical suspender cables
  for (const cz of [-4.0, 4.0]) {
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-120, 26, cz),
      new THREE.Vector3(-62, 67, cz),
      new THREE.Vector3(0, 32, cz),
      new THREE.Vector3(62, 67, cz),
      new THREE.Vector3(120, 26, cz),
    ]);
    const mainCable = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 36, 0.42, 6, false), bridgeSteelMat);
    bridgeGroup.add(mainCable);
    for (let sx = -105; sx <= 105; sx += 14) {
      const tNorm = (sx + 120) / 240;
      const pt = mainCurve.getPoint(tNorm);
      const len = Math.max(2, pt.y - 24.5);
      const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, len, 4), bridgeSteelMat);
      susp.position.set(sx, 24.5 + len * 0.5, cz);
      bridgeGroup.add(susp);
    }
  }
  scene.add(bridgeGroup);

  // --- 8. SPREAD-OUT WAYPOINTS, BLOCK HANGOUTS, SPAWNS & 5 CORNER STORES ---
  const cutWaypoints: { x: number; z: number }[] = [
    { x: -38, z: -24 },
    { x: -72, z: -62 },
    { x: 0, z: -96 },
    { x: 72, z: -62 },
    { x: 38, z: 24 },
    { x: 72, z: 62 },
    { x: 0, z: 80 },
    { x: -72, z: 62 },
    { x: -106, z: -12 },
    { x: 106, z: 12 },
    { x: -148, z: -62 },
    { x: -148, z: 62 },
    { x: 148, z: -62 },
    { x: 148, z: 62 },
    { x: -72, z: -112 },
    { x: 72, z: -112 },
    { x: -72, z: 112 },
    { x: 72, z: 112 },
  ];

  // Spread-out sidewalk & plaza spots for neutral Atlanta locals/civilians
  const civilianWaypoints: { x: number; z: number }[] = [
    { x: -14, z: -22 }, { x: 14, z: 22 }, { x: -14, z: 26 }, { x: 14, z: -26 },
    { x: -56, z: -12 }, { x: 56, z: 12 }, { x: -110, z: -10 }, { x: 110, z: 10 },
    { x: 0, z: -64 }, { x: 0, z: 64 }, { x: -24, z: -118 }, { x: 24, z: 118 },
    { x: -72, z: -116 }, { x: 72, z: -116 }, { x: -72, z: 116 }, { x: 72, z: 116 },
    { x: -152, z: -30 }, { x: -152, z: 30 }, { x: 152, z: -30 }, { x: 152, z: 30 },
    { x: -178, z: -10 }, { x: 178, z: 10 }, { x: -34, z: 20 }, { x: 46, z: -13.5 },
  ];

  // Block hangout spots per neighborhood set (including multi-room interiors & front stoops of each Gang HQ!)
  const blockHangouts: Record<GangId, { x: number; z: number }[]> = {
    eastside: [
      { x: -95.5, z: -44.2 }, // Inside 4th St. Piru HQ Spine Hallway
      { x: -91.5, z: -40.2 }, // Inside 4th St. Piru HQ Crew Lounge
      { x: -80.5, z: -44.2 }, // Outside 4th St. Piru HQ Stoop
      { x: -34, z: 22 },      // Eastside Basketball Court
      { x: -19, z: -22 },     // Outside Eastside Mart
      { x: -82, z: 24 },      // Bouldercrest Projects S
      { x: -148, z: -24 },    // Moreland Ave / Kirkwood Corner
    ],
    westend: [
      { x: 94.5, z: 44.2 },   // Inside Grape St. Crips Villa VIP Lounge
      { x: 90.5, z: 40.5 },   // Inside Grape St. Crips Villa Bar/Pool Hall
      { x: 80.5, z: 44.2 },   // Outside Grape St. Crips Villa Stoop
      { x: 46, z: -13.5 },    // Chinatown Gate Plaza Hangout
      { x: 19, z: 22 },       // Outside Bankhead 24H Liquor
      { x: 82, z: -24 },      // Bankhead Courtyard N
      { x: 148, z: 24 },      // Hollowell Pkwy Corner
    ],
    edgewood: [
      { x: 50.5, z: -136 },   // Inside ATL Slime Warehouse Loft Central Bay
      { x: 47.0, z: -133.5 }, // Inside ATL Slime Loft Prep Lounge
      { x: 50.5, z: -120 },   // Outside ATL Slime Loft Stoop
      { x: -22, z: -120 },    // Edgewood Market Stoop
      { x: -68, z: -136 },    // NW Edgewood Block
      { x: 0, z: -106 },      // North Peachtree Blvd
    ],
    oldnatl: [
      { x: -50.5, z: 136 },   // Inside Hoover 30s Bunker Central Corridor
      { x: -46.5, z: 133.5 }, // Inside Hoover 30s Bunker Boxing Gym Floor
      { x: -50.5, z: 120 },   // Outside Hoover 30s Bunker Stoop
      { x: 22, z: 120 },      // Old Nat'l Quick Stop
      { x: 68, z: 136 },      // South Warehouse Lot
      { x: 0, z: 106 },       // South Peachtree Strip
    ],
  };

  // Player spawns right on their Atlanta Residential Trenches street corridor (siding houses, iron fences, bushes & power poles!)
  const spawns: Record<GangId, { x: number; z: number }[]> = {
    eastside: [
      { x: -50, z: -62 }, { x: -96, z: -62 }, { x: -80.5, z: -44.2 },
      { x: -84, z: -2 }, { x: -142, z: -18 },
    ],
    westend: [
      { x: 50, z: 62 }, { x: 96, z: 62 }, { x: 80.5, z: 44.2 },
      { x: 84, z: 2 }, { x: 142, z: 18 },
    ],
    edgewood: [
      { x: 46, z: -62 }, { x: 50, z: -120 }, { x: -16, z: -116 },
      { x: 16, z: -116 }, { x: -68, z: -122 },
    ],
    oldnatl: [
      { x: -46, z: 62 }, { x: -50, z: 120 }, { x: 16, z: 116 },
      { x: -16, z: 116 }, { x: 68, z: 122 },
    ],
  };

  // 5 Walk-In Specialized Commercial Shops + 2 Neighborhood Corner Bodegas + 4 Walk-In Gang Hideout Stashes!
  const stores: StoreLocation[] = [
    ...walkableShopStores,
    {
      id: 'edgewood_market',
      name: 'Edgewood Corner Market',
      subtitle: 'Midtown North Corner Bodega',
      shopType: 'bodega',
      x: -24,
      z: -124.2,
      gang: 'edgewood',
    },
    {
      id: 'oldnatl_stop',
      name: 'Old Nat’l Quick Stop',
      subtitle: 'Southside Corner Bodega',
      shopType: 'bodega',
      x: 24,
      z: 124.2,
      gang: 'oldnatl',
    },
    ...hideoutStores,
  ];

  // Crisp glowing doorway / interior counter rings colored by Shop Type or Gang Hideout!
  const storeRingGeo = new THREE.RingGeometry(1.05, 1.38, 28);
  const walkableInteriorStoreIds = new Set(walkableShopStores.map((s) => s.id));

  // --- 8B. 1.6x EXPANDED OUTER DISTRICTS & CITY-WIDE ARCHITECTURAL / STREET DETAIL PASS ---
  buildExpandedOuterDistrictsAndDetails({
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
    wetSurfaceMaterials,
    registerSnowSurface,
    walkableInteriorStoreIds,
    buildUrbanTree,
    sidewalkMat,
    curbStoneMat,
    grassMat,
    intersectionAsphaltMat,
    stripeMat,
    fenceMat,
    ironMat,
  });

  for (const st of stores) {
    const hexStr =
      st.isHideout && st.gang
        ? GANGS[st.gang].accentHex
        : SHOP_TYPE_META[st.shopType].accentHex;
    const ringMat = new THREE.MeshBasicMaterial({
      color: parseInt(hexStr.replace('#', ''), 16),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const ring = new THREE.Mesh(storeRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    const isInsideBuilding = Boolean(st.isHideout || walkableInteriorStoreIds.has(st.id));
    ring.position.set(st.x, isInsideBuilding ? 0.25 : 0.185, st.z);
    scene.add(ring);
  }

  // --- 9. SAINTS ROW 2 CAPTURABLE TERRITORY DISTRICTS (8 NEIGHBORHOODS ACROSS THE FULL CITY) ---
  const territories: TerritoryZone[] = [
    {
      id: 'bouldercrest',
      name: 'Bouldercrest Strip',
      subtitle: 'Zone 6 4L Core Strip & Projects',
      minX: -144,
      maxX: -22,
      minZ: -104,
      maxZ: 104,
      owner: 'eastside',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 50,
    },
    {
      id: 'kirkwood',
      name: 'Kirkwood Porch Row',
      subtitle: 'Zone 6 4L Eastside Residential Blocks',
      minX: -216,
      maxX: -144,
      minZ: -176,
      maxZ: 176,
      owner: 'eastside',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 40,
    },
    {
      id: 'bankhead',
      name: 'Bankhead & West End',
      subtitle: 'Westside 4PF Main Strip & Studio Crib',
      minX: 22,
      maxX: 144,
      minZ: -104,
      maxZ: 104,
      owner: 'westend',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 50,
    },
    {
      id: 'westlake',
      name: 'West Lake & Hollowell',
      subtitle: 'Westside 4PF Porch Houses & Hollowell Pkwy',
      minX: 144,
      maxX: 216,
      minZ: -176,
      maxZ: 176,
      owner: 'westend',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 40,
    },
    {
      id: 'edgewood',
      name: 'Edgewood & Zone 3',
      subtitle: 'YSL Slime North Plaza & Lofts',
      minX: -144,
      maxX: 144,
      minZ: -176,
      maxZ: -104,
      owner: 'edgewood',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 55,
    },
    {
      id: 'oldnatl',
      name: 'Old Nat’l Strip',
      subtitle: 'Southside 85s Corridor & Warehouses',
      minX: -144,
      maxX: 144,
      minZ: 104,
      maxZ: 176,
      owner: 'oldnatl',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 55,
    },
    {
      id: 'peachtree',
      name: 'Peachtree Downtown',
      subtitle: 'Contested Neutral Heart of the City',
      minX: -22,
      maxX: 22,
      minZ: -104,
      maxZ: 20,
      owner: 'neutral',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 75,
    },
    {
      id: 'rail_yard',
      name: 'South Rail Corridor',
      subtitle: 'Neutral Car Wash & Transit Strip',
      minX: -22,
      maxX: 22,
      minZ: 20,
      maxZ: 104,
      owner: 'neutral',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 65,
    },
    // --- 4 NEW 1.6x OUTER EXPANSION CAPTURABLE DISTRICTS (12 TOTAL) ---
    {
      id: 'kirkwood_culdesac',
      name: 'Kirkwood Cul-de-Sac',
      subtitle: 'Trap Houses, Backyard Garages & Oak Circle',
      minX: -290,
      maxX: -216,
      minZ: -182,
      maxZ: 182,
      owner: 'eastside',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 45,
    },
    {
      id: 'bankhead_plaza',
      name: 'Bankhead Strip & Wash',
      subtitle: 'ATL Fuel, Zone 6 Suds Car Wash & Pawn Plaza',
      minX: 216,
      maxX: 290,
      minZ: -182,
      maxZ: 182,
      owner: 'westend',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 55,
    },
    {
      id: 'grant_skate_park',
      name: 'Grant Park & Skate Plaza',
      subtitle: 'Concrete Skatepark, Food Trucks & Twin Courts',
      minX: -216,
      maxX: 216,
      minZ: -236,
      maxZ: -182,
      owner: 'edgewood',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 60,
    },
    {
      id: 'mechanicsville_yard',
      name: 'Mechanicsville Auto Yard',
      subtitle: 'Open Garage Bays, Container Alleys & Cut-Throughs',
      minX: -216,
      maxX: 216,
      minZ: 182,
      maxZ: 236,
      owner: 'oldnatl',
      captureProgress: 0,
      capturingGang: null,
      contested: false,
      incomePerTick: 55,
    },
  ];

  // Register snow accumulation materials (lawns, roofs, sidewalks, dusted roads, curbs & tree/bush foliage)
  registerSnowSurface(roofMat, 0.84);
  registerSnowSurface(grassMat, 0.88);
  registerSnowSurface(curbStoneMat, 0.52);
  registerSnowSurface(playGroundMat, 0.72);
  registerSnowSurface(sidewalkMat, 0.58);
  for (const w of wetSurfaceMaterials) {
    // Roads get realistic lighter tire-tracked snow dusting (0.28)
    registerSnowSurface(w.mat, 0.28);
  }
  const foliageMats = getSharedFoliageMaterials();
  for (let i = 0; i < foliageMats.length; i++) {
    registerSnowSurface(foliageMats[i], 0.56 + (i % 2) * 0.1);
  }

  // --- 10. BREAK THE GRID: PEACHTREE TRAFFIC CIRCLE, CURVED BELTLINE TRAILS & HILLSIDE OUTCROPS ---
  buildPeachtreeRoundabout(
    scene,
    textures,
    curbStoneMat,
    grassMat,
    stoneMasonryMat,
    intersectionAsphaltMat,
    stripeMat,
    colliders,
    raycastMeshes
  );
  buildAtlantaBeltLineAndOrganicParks(
    scene,
    textures,
    curbStoneMat,
    grassMat,
    stoneMasonryMat,
    colliders
  );

  // --- 10B. DEMO CITY INSPIRED SWEEPING ELEVATED HIGHWAY, INTERSTATE GANTRIES & MODERN LIT SKYLINE ---
  const demoCityHighway = buildDemoCityHighwayAndSkyline(scene, textures);
  for (const em of demoCityHighway.emissiveMaterials) {
    emissiveMaterials.push(em);
  }

  // --- 10C. URBAN PROPS PACK EXTERIOR STREET FURNITURE (Strictly matte PBR, 0-overlap clearance checked) ---
  buildUrbanPropsPack(scene, textures, colliders, emissiveMaterials);

  // Localized organic wet-road puddles along Peachtree Ave & Traffic Circle approaches
  // (catches subtle warm streetlamp & neon sky reflections in dusk/midnight/rain while dry asphalt & cars stay strictly matte!)
  const demoPuddleSpots: [number, number, number, number][] = [
    [6.2, -24, 5.4, 3.2],
    [-6.5, -42, 4.8, 3.0],
    [6.4, 28, 5.2, 3.1],
    [-6.2, 46, 4.6, 2.8],
    [13.5, 5.2, 4.4, 2.9],
    [-13.5, -5.2, 4.4, 2.9],
    [28, 4.8, 5.0, 2.7],
    [-32, -4.8, 5.2, 2.9],
    [6.0, -88, 5.4, 3.0],
    [-6.0, 88, 5.0, 2.9],
  ];
  for (const [px, pz, pw, pd] of demoPuddleSpots) {
    const pMesh = buildTerrainConformedPlane(pw, pd, px, pz, 0.048, puddleMat, (px + pz) * 0.07, 2.2);
    scene.add(pMesh);
  }

  // --- 11. AUTOMATIC TERRAIN-CONFORMING SWEEP FOR ALL REMAINING HOUSES, HIDEOUTS, SHOPS & STREET PROPS ---
  const skipConform = new Set<THREE.Object3D>([
    elTrainGroup,
    demoCityHighway.root,
    demoCityHighway.trafficGroup,
  ]);
  conformRemainingWorldToTerrain(scene, sceneStartChildCount, skipConform, plinthMat);

  // Keep hangoutSeat.seatY strictly LOCAL above seat.baseY (never add getCityElevation twice!).
  // Sync animated burn barrel flame baseY to exact local hill elevation.
  const flameWorldPos = new THREE.Vector3();
  for (const sp of burnBarrelFlames) {
    sp.updateMatrixWorld(true);
    sp.getWorldPosition(flameWorldPos);
    if (typeof sp.userData.baseY === 'number' && sp.parent === scene) {
      sp.userData.baseY += getCityElevation(flameWorldPos.x, flameWorldPos.z);
    }
  }

  return {
    colliders,
    raycastMeshes,
    minimapBuildings,
    coverSpots,
    bushZones,
    cutWaypoints,
    civilianWaypoints,
    blockHangouts,
    hangoutSeats,
    spawns,
    stores,
    hideouts,
    trainStations,
    territories,
    emissiveMaterials,
    streetLightHalos,
    streetLightCones,
    wetSurfaceMaterials,
    snowSurfaceMaterials,
    puddleMat,
    burnBarrelFlames,
    burnBarrelLights,
    elTrainGroup,
    elTrainWaypoints,
    skylineBeacons,
    ferrisWheelGroup: skyView.group,
    ferrisWheelRotor: skyView.wheel,
    hoodDogs,
    demoCityHighway,
    worldBounds: { minX: -290, maxX: 290, minZ: -236, maxZ: 236 },
  };
}
