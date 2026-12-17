import * as THREE from 'three';
import { getCityElevation } from './terrain3d';
import { ProceduralTextureSet } from './textures';
import { WorldBoxCollider } from './mapBuilder';

/**
 * Builds a horizontal PlaneGeometry subdivided cleanly and conformed vertex-by-vertex
 * onto getCityElevation(worldX, worldZ) + yOffset so roads, intersections, crosswalks,
 * and plazas hug Atlanta's rolling Piedmont hills with zero clipping or Z-fighting.
 */
export function buildTerrainConformedPlane(
  width: number,
  depth: number,
  cx: number,
  cz: number,
  yOffset: number,
  mat: THREE.Material,
  rotY = 0,
  stepMeters = 4.5
): THREE.Mesh {
  const segX = Math.max(2, Math.min(48, Math.ceil(width / stepMeters)));
  const segZ = Math.max(2, Math.min(48, Math.ceil(depth / stepMeters)));
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = cx + lx * cosR + lz * sinR;
    const wz = cz - lx * sinR + lz * cosR;
    pos.setXYZ(i, wx, getCityElevation(wx, wz) + yOffset, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.terrainConformed = true;
  return mesh;
}

/**
 * Builds a raised sidewalk island subdivided across its footprint and draped over
 * getCityElevation(x, z), with deep concrete curb skirts dropping 0.55m into the slope
 * so zero sidewalk edges ever float on hillsides.
 */
export function buildTerrainConformedSidewalk(
  sx: number,
  sz: number,
  sw: number,
  sd: number,
  mat: THREE.Material
): THREE.Mesh {
  const segX = Math.max(2, Math.min(28, Math.ceil(sw / 3.5)));
  const segZ = Math.max(2, Math.min(28, Math.ceil(sd / 3.5)));
  const geo = new THREE.BoxGeometry(sw, 0.72, sd, segX, 1, segZ);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);
    const wx = sx + lx;
    const wz = sz + lz;
    const gh = getCityElevation(wx, wz);
    // Top face sits 0.16m above asphalt curb; bottom skirt extends 0.56m below ground
    const wy = ly > 0 ? gh + 0.16 : gh - 0.56;
    pos.setXYZ(i, wx, wy, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.terrainConformed = true;
  return mesh;
}

/**
 * Builds a curved, terrain-conformed ribbon mesh along a CatmullRomCurve3 spline
 * (used for winding Atlanta BeltLine concrete/brick greenway trails & curved aprons).
 */
function buildCurvedRibbon(
  points: [number, number][],
  halfWidth: number,
  yOffset: number,
  samples: number,
  uvTileLen: number,
  mat: THREE.Material
): THREE.Mesh {
  const vecs = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.5);
  const sampled = curve.getPoints(samples);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accumLen = 0;
  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    if (i > 0) {
      accumLen += Math.hypot(p.x - prev.x, p.z - prev.z);
    }

    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;

    // Perpendicular right vector in XZ
    const rx = -tz;
    const rz = tx;

    const lx = p.x - rx * halfWidth;
    const lz = p.z - rz * halfWidth;
    const rpx = p.x + rx * halfWidth;
    const rpz = p.z + rz * halfWidth;

    positions.push(lx, getCityElevation(lx, lz) + yOffset, lz);
    positions.push(rpx, getCityElevation(rpx, rpz) + yOffset, rpz);

    const vCoord = accumLen / uvTileLen;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < sampled.length - 1) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.terrainConformed = true;
  return mesh;
}

/**
 * Replaces the sterile flat square center intersection at (0, 0) with the iconic
 * curved Peachtree Traffic Circle Roundabout: matte circular asphalt apron, curved
 * dashed lane ring, raised stone-curbed central green island, Atlanta limestone civic
 * obelisk, Piedmont trees, and curved granite seating blocks.
 */
export function buildPeachtreeRoundabout(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  curbStoneMat: THREE.MeshStandardMaterial,
  grassMat: THREE.MeshStandardMaterial,
  stoneMasonryMat: THREE.MeshStandardMaterial,
  asphaltMat: THREE.MeshStandardMaterial,
  stripeMat: THREE.MeshStandardMaterial,
  colliders: WorldBoxCollider[],
  raycastMeshes: THREE.Object3D[]
): void {
  const group = new THREE.Group();
  group.name = 'PeachtreeTrafficCircle';
  group.userData.terrainConformed = true;

  const baseY = getCityElevation(0, 0);

  // 1. Curved annular matte asphalt traffic-circle apron (clamped cleanly inside corner curbs!)
  const ringGeo = new THREE.RingGeometry(5.6, 12.2, 44, 4);
  ringGeo.rotateX(-Math.PI / 2);
  const rPos = ringGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const z = rPos.getZ(i);
    rPos.setY(i, getCityElevation(x, z) + 0.044);
  }
  rPos.needsUpdate = true;
  ringGeo.computeVertexNormals();
  const apronMat = asphaltMat.clone();
  apronMat.polygonOffset = true;
  apronMat.polygonOffsetFactor = -2;
  apronMat.polygonOffsetUnits = -2;
  const apron = new THREE.Mesh(ringGeo, apronMat);
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Curved dashed roundabout lane markers (16 arcs circling the plaza)
  const dashGeo = new THREE.PlaneGeometry(0.24, 1.85);
  const dashMat = stripeMat.clone();
  dashMat.polygonOffset = true;
  dashMat.polygonOffsetFactor = -4;
  dashMat.polygonOffsetUnits = -4;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = 9.4;
    const dx = Math.cos(a) * rad;
    const dz = Math.sin(a) * rad;
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.rotation.z = -a;
    dash.position.set(dx, getCityElevation(dx, dz) + 0.062, dz);
    group.add(dash);
  }

  // 3. Raised curved circular stone-curbed monument island (radius 5.5m)
  const islandCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(5.55, 5.75, 0.56, 36),
    curbStoneMat
  );
  islandCurb.position.set(0, baseY + 0.16, 0);
  islandCurb.castShadow = true;
  islandCurb.receiveShadow = true;
  group.add(islandCurb);

  // Sculpted domed matte turf mound atop the circular island
  const moundGeo = new THREE.SphereGeometry(5.2, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
  moundGeo.scale(1, 0.24, 1);
  const mound = new THREE.Mesh(moundGeo, grassMat);
  mound.position.set(0, baseY + 0.34, 0);
  mound.receiveShadow = true;
  group.add(mound);

  // 4. Composite Atlanta Peachtree Plaza Stone Civic Obelisk & Bronze-Patina Finial
  const plinthA = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.72, 8), stoneMasonryMat);
  plinthA.position.set(0, baseY + 1.05, 0);
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;
  group.add(plinthA);

  const plinthB = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.45, 0.65, 8), curbStoneMat);
  plinthB.position.set(0, baseY + 1.65, 0);
  plinthB.castShadow = true;
  group.add(plinthB);

  const shaftMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMasonry,
    color: 0xbcb5aa,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.06,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.78, 4.4, 8), shaftMat);
  shaft.position.set(0, baseY + 4.1, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const capMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d44, // Weathered matte verdigris bronze
    roughness: 0.72,
    metalness: 0.32,
    envMapIntensity: 0.08,
  });
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.95, 8), capMat);
  cap.position.set(0, baseY + 6.75, 0);
  cap.castShadow = true;
  group.add(cap);

  // 5. Ring of matte stone perimeter bollards & ornamental shrubs on the traffic circle
  const bollardMat = new THREE.MeshStandardMaterial({
    color: 0x4b5058,
    roughness: 0.88,
    metalness: 0.06,
    envMapIntensity: 0.05,
  });
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x365031,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.04,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4f3b2c,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.04,
  });
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.78, 8);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.12;
    const bx = Math.cos(a) * 5.25;
    const bz = Math.sin(a) * 5.25;
    const bol = new THREE.Mesh(bollardGeo, bollardMat);
    bol.position.set(bx, baseY + 0.78, bz);
    bol.castShadow = true;
    group.add(bol);
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tx = Math.cos(a) * 3.2;
    const tz = Math.sin(a) * 3.2;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 2.2, 7), trunkMat);
    trunk.position.set(tx, baseY + 1.85, tz);
    trunk.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), shrubMat);
    canopy.scale.set(1.15, 0.82, 1.15);
    canopy.position.set(tx, baseY + 3.1, tz);
    canopy.castShadow = true;
    group.add(trunk, canopy);
  }

  scene.add(group);

  // Compact octagonal collision core for central monument island (traffic drives cleanly around radius > 6m!)
  const islandRadius = 4.65;
  colliders.push({
    minX: -islandRadius,
    maxX: islandRadius,
    minY: baseY - 1.5,
    maxY: baseY + 4.8,
    minZ: -islandRadius,
    maxZ: islandRadius,
    vaultable: false,
  });
  raycastMeshes.push(plinthA, shaft);
}

/**
 * Breaks the 90° urban grid throughout Zone 6 Atlanta by weaving in:
 * 1. Winding curved Atlanta BeltLine concrete & brick-edged multi-use greenway trails
 * 2. Rounded quarter-circle intersection curb aprons & angled corner pocket plazas
 * 3. Sculpted hillside grass berms, curved stone retaining walls & Georgia red-clay / granite rock outcrops
 * 4. Elevated scenic hillside overlook decks along Peachtree Ridge & West End Knoll
 */
export function buildAtlantaBeltLineAndOrganicParks(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  curbStoneMat: THREE.MeshStandardMaterial,
  grassMat: THREE.MeshStandardMaterial,
  stoneMasonryMat: THREE.MeshStandardMaterial,
  colliders: WorldBoxCollider[]
): void {
  const group = new THREE.Group();
  group.name = 'OrganicBeltLineAndHills';
  group.userData.terrainConformed = true;

  // Strictly matte materials for curved BeltLine trails, brick edging, granite rocks & red clay banks
  const trailTex = textures.sidewalk.clone();
  trailTex.needsUpdate = true;
  trailTex.wrapS = THREE.RepeatWrapping;
  trailTex.wrapT = THREE.RepeatWrapping;
  trailTex.repeat.set(1, 1);

  const beltLineMat = new THREE.MeshStandardMaterial({
    map: trailTex,
    color: 0xc2b7a6, // Warm weathered Georgia concrete trail
    roughness: 0.94,
    metalness: 0.01,
    envMapIntensity: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const brickEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x7e4d3a, // Matte Georgia terracotta brick path border
    roughness: 0.95,
    metalness: 0.01,
    envMapIntensity: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x6f7378,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.05,
  });

  const redClayMat = new THREE.MeshStandardMaterial({
    color: 0x804b33,
    roughness: 0.97,
    metalness: 0.0,
    envMapIntensity: 0.03,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x5c4330,
    roughness: 0.93,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x2f353d,
    roughness: 0.84,
    metalness: 0.28,
    envMapIntensity: 0.06,
  });

  // 1. Winding Atlanta BeltLine Multi-Use Trails (verified zero-overlap against every building, house & road!)
  const trailPaths: [number, number][][] = [
    // North Peachtree Ridge Scenic Greenway (curves gracefully along open north ridge parkland Z = -172..-175)
    [
      [-154, -173],
      [-104, -172],
      [-48, -175],
      [14, -173],
      [76, -173],
      [142, -174],
    ],
    // Southside Creekside Greenway (curves organically along open south creek parkland Z = +170..+174)
    [
      [-154, 171],
      [-92, 173],
      [-28, 170],
      [34, 173],
      [98, 170],
      [152, 172],
    ],
    // West-to-East Piedmont Park Connector (curves through verified open west & east grass lawns along Z = +-18)
    [
      [-208, -18],
      [-182, -16],
      [-166, -24],
      [-164, 24],
      [-184, 18],
      [-208, 16],
    ],
    [
      [208, -18],
      [182, -16],
      [166, -24],
      [164, 24],
      [184, 18],
      [208, 16],
    ],
  ];

  for (const path of trailPaths) {
    // Slightly wider brick border underneath + warm concrete BeltLine ribbon cleanly above sidewalks (0.16)
    const border = buildCurvedRibbon(path, 2.25, 0.19, 56, 3.2, brickEdgeMat);
    const ribbon = buildCurvedRibbon(path, 1.75, 0.215, 56, 4.0, beltLineMat);
    group.add(border, ribbon);
  }

  // 3. Sculpted Hillside Grass Berms, Curved Stone Retaining Walls & Piedmont Granite / Red-Clay Outcrops
  //    (placed strictly on open parkland, verges, hillside shoulders & creek banks — zero road/building overlap!)
  const hillockSpecs: { x: number; z: number; rx: number; ry: number; rz: number; rot: number; hasRocks?: boolean; hasWall?: boolean }[] = [
    // Peachtree Ridge North Overlook Berms (verified clear of every building, house & road!)
    { x: -102, z: -168, rx: 9.5, ry: 2.2, rz: 5.5, rot: 0.25, hasRocks: true, hasWall: true },
    { x: 102, z: -168, rx: 9.5, ry: 2.1, rz: 5.5, rot: -0.25, hasRocks: true, hasWall: true },
    { x: -28, z: -168, rx: 10.0, ry: 2.3, rz: 5.5, rot: 0.18, hasRocks: true },
    { x: 26, z: -168, rx: 10.0, ry: 2.2, rz: 5.5, rot: -0.18, hasRocks: true },
    // West End / Kirkwood Open Hillside Knolls (strictly between roads X=-148 and west buildings X=-198)
    { x: -172, z: -20, rx: 9.5, ry: 2.4, rz: 7.5, rot: 0.25, hasRocks: true, hasWall: true },
    { x: -172, z: 20, rx: 9.5, ry: 2.2, rz: 7.5, rot: -0.32, hasRocks: true, hasWall: true },
    { x: -206, z: -92, rx: 9.0, ry: 2.3, rz: 7.0, rot: 0.42, hasRocks: true },
    { x: -206, z: 96, rx: 9.0, ry: 2.2, rz: 7.0, rot: -0.38, hasRocks: true },
    // Eastside / Bankhead Open Bluff Terraces (strictly between roads X=+148 and east buildings X=+198)
    { x: 172, z: -20, rx: 9.5, ry: 2.5, rz: 7.5, rot: -0.31, hasRocks: true, hasWall: true },
    { x: 172, z: 20, rx: 9.5, ry: 2.3, rz: 7.5, rot: 0.36, hasRocks: true, hasWall: true },
    { x: 206, z: -96, rx: 9.0, ry: 2.4, rz: 7.0, rot: -0.44, hasRocks: true },
    { x: 206, z: 92, rx: 9.0, ry: 2.2, rz: 7.0, rot: 0.4, hasRocks: true },
    // Southside Creek Valley Embankment Berms (verified clear of every building, house & road!)
    { x: -96, z: 168, rx: 9.5, ry: 1.9, rz: 5.5, rot: 0.22, hasRocks: true },
    { x: 96, z: 168, rx: 9.5, ry: 2.0, rz: 5.5, rot: -0.22, hasRocks: true, hasWall: true },
    { x: -26, z: 168, rx: 9.5, ry: 1.8, rz: 5.5, rot: 0.15, hasRocks: true },
    { x: 26, z: 168, rx: 9.5, ry: 1.9, rz: 5.5, rot: -0.15, hasRocks: true },
  ];

  const bermGeo = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const boulderGeo = new THREE.DodecahedronGeometry(1, 1);

  for (let i = 0; i < hillockSpecs.length; i++) {
    const h = hillockSpecs[i];
    const gh = getCityElevation(h.x, h.z);

    // Sculpted domed hillside turf mound
    const berm = new THREE.Mesh(bermGeo, i % 3 === 0 ? redClayMat : grassMat);
    berm.scale.set(h.rx, h.ry, h.rz);
    berm.rotation.y = h.rot;
    berm.position.set(h.x, gh - 0.35, h.z);
    berm.receiveShadow = true;
    berm.castShadow = false;
    group.add(berm);

    // Secondary overlapping grass shoulder so mounds look natural & asymmetric (never circular pimples)
    const shoulder = new THREE.Mesh(bermGeo, grassMat);
    const ox = Math.cos(h.rot) * h.rx * 0.48;
    const oz = Math.sin(h.rot) * h.rx * 0.48;
    shoulder.scale.set(h.rx * 0.68, h.ry * 0.72, h.rz * 0.75);
    shoulder.rotation.y = h.rot + 0.55;
    shoulder.position.set(h.x + ox, getCityElevation(h.x + ox, h.z + oz) - 0.35, h.z + oz);
    shoulder.receiveShadow = true;
    group.add(shoulder);

    // Curved segmented granite retaining wall curving along the lower edge of terraced berms
    if (h.hasWall) {
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const ang = h.rot + (s - (segs - 1) / 2) * 0.34;
        const wx = h.x + Math.cos(ang) * (h.rx * 0.76);
        const wz = h.z + Math.sin(ang) * (h.rz * 0.76);
        const wgh = getCityElevation(wx, wz);
        const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 3.2), stoneMasonryMat);
        wallSeg.position.set(wx, wgh + 0.42, wz);
        wallSeg.rotation.y = -ang;
        wallSeg.castShadow = true;
        wallSeg.receiveShadow = true;
        group.add(wallSeg);
      }
    }

    // Faceted Piedmont granite rock outcrop cluster peeking through the slope
    if (h.hasRocks) {
      for (let r = 0; r < 3; r++) {
        const ra = h.rot + r * 2.1 + i * 0.7;
        const dist = 0.38 + (r % 2) * 0.28;
        const rxp = h.x + Math.cos(ra) * h.rx * dist;
        const rzp = h.z + Math.sin(ra) * h.rz * dist;
        const rgh = getCityElevation(rxp, rzp);
        const rock = new THREE.Mesh(boulderGeo, graniteMat);
        const sc = 0.75 + ((i * 7 + r * 13) % 10) * 0.11;
        rock.scale.set(sc * 1.35, sc * 0.72, sc * 1.05);
        rock.rotation.set(r * 0.4, ra, i * 0.25);
        rock.position.set(rxp, rgh + sc * 0.28, rzp);
        rock.castShadow = true;
        rock.receiveShadow = true;
        group.add(rock);
      }
    }
  }

  // 4. Scenic Angled Hillside Timber-and-Steel Overlook Terraces (verified clear of all buildings & roads!)
  const overlooks: { x: number; z: number; rotY: number }[] = [
    { x: -166, z: -86, rotY: 0.65 },
    { x: 166, z: 86, rotY: -2.45 },
    { x: -166, z: 50, rotY: 2.25 },
    { x: 166, z: -50, rotY: -0.85 },
  ];

  for (const ov of overlooks) {
    const gh = getCityElevation(ov.x, ov.z);
    const deckGroup = new THREE.Group();
    deckGroup.position.set(ov.x, gh, ov.z);
    deckGroup.rotation.y = ov.rotY;

    // Angled cantilevered timber deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 4.6), timberMat);
    deck.position.y = 1.35;
    deck.castShadow = true;
    deck.receiveShadow = true;
    deckGroup.add(deck);

    // 4 concrete/steel support pilings reaching deep into the hillside
    for (const [px, pz] of [[-3.4, -1.8], [3.4, -1.8], [-3.4, 1.8], [3.4, 1.8]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), railMat);
      post.position.set(px, 0.1, pz);
      post.castShadow = true;
      deckGroup.add(post);
    }

    // Perimeter safety railing
    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.08, 0.08), railMat);
    frontRail.position.set(0, 2.35, 2.2);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.06, 0.06), railMat);
    midRail.position.set(0, 1.9, 2.2);
    deckGroup.add(frontRail, midRail);

    for (let sx = -3.8; sx <= 3.85; sx += 1.9) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), railMat);
      stanchion.position.set(sx, 1.88, 2.2);
      deckGroup.add(stanchion);
    }

    // Sloped access ramp connecting the hillside to the overlook deck
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 5.2), timberMat);
    ramp.position.set(0, 0.62, -4.6);
    ramp.rotation.x = -0.26;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    deckGroup.add(ramp);

    group.add(deckGroup);

    colliders.push({
      minX: ov.x - 4.0,
      maxX: ov.x + 4.0,
      minY: gh - 1.5,
      maxY: gh + 1.2,
      minZ: ov.z - 2.4,
      maxZ: ov.z + 2.4,
      vaultable: true,
    });
  }

  scene.add(group);
}

/**
 * Final automatic terrain-conforming sweep for every static structure & street prop
 * added inside buildAtlantaMap that wasn't already built with vertex-level elevation:
 * - Shifts every building, porch house, hideout, walk-in shop, streetlight, hydrant,
 *   tree, bench, burn barrel, dog, and doorway ring onto getCityElevation(cx, cz)
 * - Automatically extrudes a weathered matte concrete/stone foundation retaining skirt
 *   underneath any building or house sitting on a slope so ZERO corners ever float!
 */
export function conformRemainingWorldToTerrain(
  scene: THREE.Scene,
  startChildIndex: number,
  skipObjects: Set<THREE.Object3D>,
  foundationMat: THREE.Material
): void {
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();
  const children = scene.children.slice(startChildIndex);
  const skirtsToAdd: THREE.Mesh[] = [];

  for (let i = 0; i < children.length; i++) {
    const obj = children[i];
    if (skipObjects.has(obj) || obj.userData.terrainConformed) continue;

    // Skip invisible collider proxies (already positioned at hill elevation inside registerBox)
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial && !obj.material.visible) {
      continue;
    }

    obj.updateMatrixWorld(true);
    tmpBox.setFromObject(obj);
    if (tmpBox.isEmpty()) continue;

    tmpBox.getSize(tmpSize);
    tmpBox.getCenter(tmpCenter);

    // Skip giant sky/background planes (radius > 260m)
    if (tmpSize.x > 260 || tmpSize.z > 260) continue;

    const cx = tmpCenter.x;
    const cz = tmpCenter.z;
    const baseY = getCityElevation(cx, cz);
    obj.position.y += baseY;
    obj.userData.terrainConformed = true;

    // Only add hillside foundation retaining plinths for explicitly tagged solid residential houses
    // using their exact house footprint (never trees, fences, or walk-in hideouts/shops!)
    if (obj.userData.needsFoundationSkirt === true) {
      const fp = obj.userData.foundationFootprint as { x: number; z: number; w: number; d: number } | undefined;
      const fx = fp ? fp.x : cx;
      const fz = fp ? fp.z : cz;
      const fw = fp ? fp.w : Math.min(tmpSize.x, 14);
      const fd = fp ? fp.d : Math.min(tmpSize.z, 14);
      const h00 = getCityElevation(fx - fw / 2, fz - fd / 2);
      const h10 = getCityElevation(fx + fw / 2, fz - fd / 2);
      const h01 = getCityElevation(fx - fw / 2, fz + fd / 2);
      const h11 = getCityElevation(fx + fw / 2, fz + fd / 2);
      const minCornerY = Math.min(h00, h10, h01, h11);

      if (baseY - minCornerY > 0.14) {
        const skirtH = baseY - minCornerY + 1.25;
        const skirt = new THREE.Mesh(
          new THREE.BoxGeometry(fw - 0.08, skirtH, fd - 0.08),
          foundationMat
        );
        // Top sits cleanly below house floor (baseY - 0.04) so it never Z-fights walls, porches, or sidewalks!
        skirt.position.set(fx, baseY - skirtH / 2 - 0.04, fz);
        skirt.receiveShadow = true;
        skirt.castShadow = true;
        skirt.userData.terrainConformed = true;
        skirtsToAdd.push(skirt);
      }
    }
  }

  for (const sk of skirtsToAdd) {
    scene.add(sk);
  }
}
