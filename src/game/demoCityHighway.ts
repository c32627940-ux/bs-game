import * as THREE from 'three';
import { getCityElevation } from './terrain3d';
import { ProceduralTextureSet } from './textures';
import { TimeOfDay } from './types';

export interface HighwayTrafficCar {
  curveIdx: number;
  u: number;
  speed: number;
  laneOffset: number;
  direction: 1 | -1;
  group: THREE.Group;
  headMat: THREE.MeshBasicMaterial;
  tailMat: THREE.MeshBasicMaterial;
}

export interface DemoCityHighwayBundle {
  root: THREE.Group;
  trafficGroup: THREE.Group;
  curves: THREE.CatmullRomCurve3[];
  cars: HighwayTrafficCar[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  lampHalos: THREE.Sprite[];
  lampCones: THREE.Mesh[];
  update: (dt: number, tod: TimeOfDay, inPrison: boolean) => void;
}

function createInterstateSignTexture(
  routeCode: string,
  title: string,
  subtitle: string,
  exitBadge: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Authentic US Interstate DOT forest green with crisp white border
  ctx.fillStyle = '#0c5c36';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#edf7f2';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 176);

  // Subtle horizontal metallic seam line
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(12, 96, 488, 2);

  // Interstate shield badge on left
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.roundRect(24, 34, 88, 92, 14);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(24, 34, 88, 24);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(25, 35, 86, 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INTERSTATE', 68, 51);
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(routeCode, 68, 100);

  // Exit tag top-right
  ctx.fillStyle = '#14532d';
  ctx.fillRect(366, 16, 128, 34);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(366, 16, 128, 34);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(exitBadge, 430, 39);

  // Main highway destination text
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(title, 128, 86);

  ctx.fillStyle = '#dcfce7';
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.fillText(subtitle, 128, 124);

  // Downward lane arrows along bottom
  ctx.fillStyle = '#ffffff';
  for (const ax of [175, 295, 415]) {
    ctx.fillRect(ax - 5, 140, 10, 18);
    ctx.beginPath();
    ctx.moveTo(ax - 15, 156);
    ctx.lineTo(ax + 15, 156);
    ctx.lineTo(ax, 174);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createTowerWindowFacadeTexture(
  seed: number,
  warmAccent: string,
  coolAccent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte architectural charcoal/slate facade base (zero glossy chrome!)
  ctx.fillStyle = '#151922';
  ctx.fillRect(0, 0, 256, 512);

  // Vertical concrete spandrel ribs
  ctx.fillStyle = '#202633';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }
  // Floor slabs
  for (let y = 0; y < 512; y += 24) {
    ctx.fillStyle = '#242b38';
    ctx.fillRect(0, y, 256, 5);
  }

  // Crisp glowing apartment & office window grid (Demo City mobile-friendly night/dusk signature!)
  const cols = 8;
  const rows = 21;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = Math.sin((r * 37.1 + c * 19.7 + seed * 113.3) * 1.13) * 43758.5453;
      const rnd = h - Math.floor(h);
      const wx = c * 32 + 6;
      const wy = r * 24 + 7;
      if (rnd > 0.62) {
        ctx.fillStyle = rnd > 0.84 ? coolAccent : warmAccent;
        ctx.fillRect(wx, wy, 20, 13);
        // Subtle curtain / interior horizontal divider for realistic architectural depth
        ctx.fillStyle = 'rgba(12,16,24,0.28)';
        ctx.fillRect(wx, wy + 7, 20, 2);
      } else if (rnd > 0.44) {
        ctx.fillStyle = '#263244';
        ctx.fillRect(wx, wy, 20, 13);
      } else {
        ctx.fillStyle = '#0d111a';
        ctx.fillRect(wx, wy, 20, 13);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createRooftopSignTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = fg;
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 51);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a smooth swept extruded road ribbon + twin concrete jersey barriers + center median
 * along a 3D CatmullRomCurve3 elevated highway path. Zero blocky grid corners!
 */
function buildSweptHighwayDeck(
  curve: THREE.CatmullRomCurve3,
  samples: number,
  halfWidth: number,
  deckThickness: number
): {
  deckGeo: THREE.BufferGeometry;
  barrierGeo: THREE.BufferGeometry;
  stripeGeo: THREE.BufferGeometry;
} {
  const pts = curve.getSpacedPoints(samples);

  // 1. Road Deck (top surface + underside + two vertical fascia sides)
  const dPos: number[] = [];
  const dUv: number[] = [];
  const dIdx: number[] = [];

  // 2. Outer Left/Right + Center Median Jersey Barriers (3 continuous extruded concrete rails)
  const bPos: number[] = [];
  const bUv: number[] = [];
  const bIdx: number[] = [];

  // 3. Dashed lane stripes & solid yellow inner shoulders
  const sPos: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];

  const pushBarrierQuad = (
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    r0: THREE.Vector3,
    r1: THREE.Vector3,
    offset: number,
    halfThick: number,
    height: number
  ) => {
    const base = bPos.length / 3;
    const o0L = offset - halfThick;
    const o0R = offset + halfThick;

    const a0x = p0.x + r0.x * o0L, a0y = p0.y, a0z = p0.z + r0.z * o0L;
    const a1x = p0.x + r0.x * o0R, a1y = p0.y, a1z = p0.z + r0.z * o0R;
    const a2x = a1x, a2y = p0.y + height, a2z = a1z;
    const a3x = a0x, a3y = p0.y + height, a3z = a0z;

    const b0x = p1.x + r1.x * o0L, b0y = p1.y, b0z = p1.z + r1.z * o0L;
    const b1x = p1.x + r1.x * o0R, b1y = p1.y, b1z = p1.z + r1.z * o0R;
    const b2x = b1x, b2y = p1.y + height, b2z = b1z;
    const b3x = b0x, b3y = p1.y + height, b3z = b0z;

    bPos.push(
      a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z, a3x, a3y, a3z,
      b0x, b0y, b0z, b1x, b1y, b1z, b2x, b2y, b2z, b3x, b3y, b3z
    );
    bUv.push(0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0);
    // Top face
    bIdx.push(base + 3, base + 7, base + 6, base + 3, base + 6, base + 2);
    // Left face
    bIdx.push(base + 0, base + 4, base + 7, base + 0, base + 7, base + 3);
    // Right face
    bIdx.push(base + 1, base + 2, base + 6, base + 1, base + 6, base + 5);
  };

  const rights: THREE.Vector3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    rights.push(new THREE.Vector3(-tz / tl, 0, tx / tl));
  }

  let accumDist = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const r = rights[i];
    if (i > 0) accumDist += p.distanceTo(pts[i - 1]);

    const lx = p.x - r.x * halfWidth;
    const lz = p.z - r.z * halfWidth;
    const rx = p.x + r.x * halfWidth;
    const rz = p.z + r.z * halfWidth;

    const vCoord = accumDist / 12;
    // 4 vertices per cross-section: 0=topLeft, 1=topRight, 2=botRight, 3=botLeft
    dPos.push(
      lx, p.y, lz,
      rx, p.y, rz,
      rx, p.y - deckThickness, rz,
      lx, p.y - deckThickness, lz
    );
    dUv.push(0, vCoord, 2, vCoord, 2, vCoord, 0, vCoord);

    if (i < pts.length - 1) {
      const b = i * 4;
      const n = (i + 1) * 4;
      // Top asphalt roadway
      dIdx.push(b + 0, n + 0, b + 1, b + 1, n + 0, n + 1);
      // Underside concrete soffit
      dIdx.push(b + 3, b + 2, n + 2, b + 3, n + 2, n + 3);
      // Left concrete girder edge
      dIdx.push(b + 3, n + 3, n + 0, b + 3, n + 0, b + 0);
      // Right concrete girder edge
      dIdx.push(b + 1, n + 1, n + 2, b + 1, n + 2, b + 2);

      // Left outer jersey wall, center median wall, right outer jersey wall
      pushBarrierQuad(p, pts[i + 1], r, rights[i + 1], -halfWidth + 0.32, 0.28, 1.05);
      pushBarrierQuad(p, pts[i + 1], r, rights[i + 1], 0, 0.26, 0.92);
      pushBarrierQuad(p, pts[i + 1], r, rights[i + 1], halfWidth - 0.32, 0.28, 1.05);

      // Dashed white lane dividers in both carriageways (every alternate segment)
      if (i % 2 === 0) {
        const p1 = pts[i + 1];
        const r1 = rights[i + 1];
        for (const laneMid of [-halfWidth * 0.5, halfWidth * 0.5]) {
          const sb = sPos.length / 3;
          const sw = 0.14;
          sPos.push(
            p.x + r.x * (laneMid - sw), p.y + 0.04, p.z + r.z * (laneMid - sw),
            p.x + r.x * (laneMid + sw), p.y + 0.04, p.z + r.z * (laneMid + sw),
            p1.x + r1.x * (laneMid + sw), p1.y + 0.04, p1.z + r1.z * (laneMid + sw),
            p1.x + r1.x * (laneMid - sw), p1.y + 0.04, p1.z + r1.z * (laneMid - sw)
          );
          sUv.push(0, 0, 1, 0, 1, 1, 0, 1);
          sIdx.push(sb, sb + 3, sb + 1, sb + 1, sb + 3, sb + 2);
        }
      }
    }
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
  deckGeo.setIndex(dIdx);
  deckGeo.computeVertexNormals();

  const barrierGeo = new THREE.BufferGeometry();
  barrierGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  barrierGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
  barrierGeo.setIndex(bIdx);
  barrierGeo.computeVertexNormals();

  const stripeGeo = new THREE.BufferGeometry();
  stripeGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  stripeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  stripeGeo.setIndex(sIdx);
  stripeGeo.computeVertexNormals();

  return { deckGeo, barrierGeo, stripeGeo };
}

/**
 * Demo City (Versatile Studio) inspired sweeping long elevated highway corridor +
 * overhead illuminated interstate gantries + instanced double-arm highway light standards +
 * streaming highway traffic with headlights/taillights + modern lit skyline towers.
 *
 * Strictly mobile-friendly (instanced poles, swept low-poly viaducts, batched towers)
 * and strictly matte PBR (zero glossy/shiny plastic on asphalt, barriers, cars, or towers).
 */
export function buildDemoCityHighwayAndSkyline(
  scene: THREE.Scene,
  textures: ProceduralTextureSet
): DemoCityHighwayBundle {
  const root = new THREE.Group();
  root.name = 'DemoCityElevatedHighway';
  root.userData.terrainConformed = true;

  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'DemoCityHighwayTraffic';
  trafficGroup.userData.terrainConformed = true;

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const lampHalos: THREE.Sprite[] = [];
  const lampCones: THREE.Mesh[] = [];

  // Strictly matte PBR architectural & highway materials
  const highwayAsphaltTex = textures.asphalt.clone();
  highwayAsphaltTex.needsUpdate = true;
  highwayAsphaltTex.wrapS = THREE.RepeatWrapping;
  highwayAsphaltTex.wrapT = THREE.RepeatWrapping;
  highwayAsphaltTex.repeat.set(1, 1);

  const deckMat = new THREE.MeshStandardMaterial({
    map: highwayAsphaltTex,
    color: 0x262930,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.03,
  });

  const concreteBarrierMat = new THREE.MeshStandardMaterial({
    color: 0x767b82,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });

  const pierMat = new THREE.MeshStandardMaterial({
    color: 0x5c626a,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });

  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xd8dce2,
  });

  const gantrySteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.84,
    metalness: 0.24,
    envMapIntensity: 0.05,
  });

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffb347,
    emissiveIntensity: 1.4,
    roughness: 0.4,
    metalness: 0.0,
  });
  lampBulbMat.userData.emissiveScale = 1.65;
  emissiveMaterials.push(lampBulbMat);

  // Two sweeping long elevated expressway arcs inspired by Versatile Studio's Demo City long highway
  // Positioned cleanly outside all expanded 1.6x Zone 6 outer districts (|X| >= 306, |Z| >= 254) for zero clipping!
  const mainExpresswayCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-362, 16.0, 260),
      new THREE.Vector3(-175, 16.8, 258),
      new THREE.Vector3(12, 17.4, 256),
      new THREE.Vector3(195, 18.2, 254),
      new THREE.Vector3(296, 18.8, 206),
      new THREE.Vector3(312, 19.2, 24),
      new THREE.Vector3(308, 19.6, -166),
      new THREE.Vector3(220, 20.0, -254),
      new THREE.Vector3(14, 20.4, -260),
      new THREE.Vector3(-195, 19.6, -256),
      new THREE.Vector3(-362, 18.2, -244),
    ],
    false,
    'catmullrom',
    0.5
  );

  // Arc 2: Dramatic Western Overpass Approach Highway sweeping cleanly west of Kirkwood Cul-de-Sac!
  const westConnectorCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-312, 17.0, -254),
      new THREE.Vector3(-310, 17.8, -108),
      new THREE.Vector3(-310, 17.6, 34),
      new THREE.Vector3(-312, 16.8, 174),
      new THREE.Vector3(-298, 16.4, 256),
    ],
    false,
    'catmullrom',
    0.5
  );

  const curves = [mainExpresswayCurve, westConnectorCurve];
  const halfWidth = 8.4;

  // Build swept decks, jersey barriers, dashed lane stripes & grounded highway piers
  const poleMatrices: THREE.Matrix4[] = [];
  const armMatrices: THREE.Matrix4[] = [];
  const bulbMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const coneGeo = new THREE.ConeGeometry(4.6, 10.5, 10, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffc670,
    transparent: true,
    opacity: 0.032,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  curves.forEach((curve, cIdx) => {
    const samples = cIdx === 0 ? 112 : 44;
    const { deckGeo, barrierGeo, stripeGeo } = buildSweptHighwayDeck(curve, samples, halfWidth, 1.35);

    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.receiveShadow = true;
    deckMesh.castShadow = false;
    root.add(deckMesh);

    const barrierMesh = new THREE.Mesh(barrierGeo, concreteBarrierMat);
    barrierMesh.receiveShadow = true;
    barrierMesh.castShadow = false;
    root.add(barrierMesh);

    const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    root.add(stripeMesh);

    // Sculpted double-T highway piers grounded deep into hillside terrain every ~44m
    const pierCount = cIdx === 0 ? 22 : 8;
    for (let i = 1; i < pierCount; i++) {
      const u = i / pierCount;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u).normalize();
      const yaw = Math.atan2(t.x, t.z);
      const groundH = getCityElevation(
        THREE.MathUtils.clamp(p.x, -214, 214),
        THREE.MathUtils.clamp(p.z, -174, 174)
      ) - 4.5;
      const colH = Math.max(6, p.y - 1.3 - groundH);

      const pierGroup = new THREE.Group();
      pierGroup.position.set(p.x, 0, p.z);
      pierGroup.rotation.y = yaw;

      // Twin tapered columns + heavy hammerhead concrete cap beam
      for (const sx of [-4.2, 4.2]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.45, colH, 1.8), pierMat);
        col.position.set(sx, groundH + colH / 2, 0);
        pierGroup.add(col);
      }
      const capBeam = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 1.9, 1.35, 2.2), pierMat);
      capBeam.position.set(0, p.y - 1.85, 0);
      pierGroup.add(capBeam);
      root.add(pierGroup);
    }

    // Instanced double-arm sleek highway light standards perched on central median every ~34m
    const lampCount = cIdx === 0 ? 30 : 10;
    for (let i = 1; i < lampCount; i++) {
      const u = i / lampCount;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3(-t.z, 0, t.x).normalize();
      const yaw = Math.atan2(t.x, t.z);

      // Vertical mast
      dummy.position.set(p.x, p.y + 4.4, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleMatrices.push(dummy.matrix.clone());

      // Twin horizontal luminaire arms spanning left & right carriageways
      dummy.position.set(p.x, p.y + 8.35, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      armMatrices.push(dummy.matrix.clone());

      // Glowing sodium-LED lamps on both sides
      for (const side of [-2.4, 2.4]) {
        const lx = p.x + right.x * side;
        const ly = p.y + 8.18;
        const lz = p.z + right.z * side;
        dummy.position.set(lx, ly, lz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bulbMatrices.push(dummy.matrix.clone());
      }

      // Soft warm highway light halo + atmospheric light cone (every 2nd pole for crisp mobile-friendly perf!)
      if (i % 2 === 0) {
        const haloMat = new THREE.SpriteMaterial({
          map: textures.glowHalo,
          color: 0xffc066,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(p.x, p.y + 8.2, p.z);
        halo.scale.set(8.2, 8.2, 1);
        root.add(halo);
        lampHalos.push(halo);

        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(p.x, p.y + 3.1, p.z);
        root.add(cone);
        lampCones.push(cone);
      }
    }
  });

  // Assemble the 3 instanced highway lamp meshes (just 3 draw calls total for 40+ highway poles!)
  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.17, 8.2, 6),
    gantrySteelMat,
    poleMatrices.length
  );
  const armInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(5.2, 0.14, 0.14),
    gantrySteelMat,
    armMatrices.length
  );
  const bulbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.75, 0.14, 0.36),
    lampBulbMat,
    bulbMatrices.length
  );
  poleMatrices.forEach((m, i) => poleInst.setMatrixAt(i, m));
  armMatrices.forEach((m, i) => armInst.setMatrixAt(i, m));
  bulbMatrices.forEach((m, i) => bulbInst.setMatrixAt(i, m));
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  root.add(poleInst, armInst, bulbInst);

  // Overhead Interstate Steel Truss Gantries with crisp glowing green highway exit signs!
  const gantrySpecs: { u: number; route: string; title: string; sub: string; exit: string }[] = [
    { u: 0.18, route: '20', title: 'ZONE 6 · EAST ATL', sub: 'PEACHTREE · MORELAND', exit: 'EXIT 59A' },
    { u: 0.45, route: '75', title: 'DOWNTOWN CONNECTOR', sub: 'MIDTOWN · BANKHEAD', exit: 'EXIT 248B' },
    { u: 0.72, route: '85', title: 'PEACHTREE ST · NORTH', sub: 'SKYVIEW · BELTLINE', exit: 'EXIT 56B' },
    { u: 0.88, route: '20', title: 'WEST END · BLVD', sub: 'NEXT RIGHT · 1/2 MI', exit: 'EXIT 55' },
  ];

  for (const gs of gantrySpecs) {
    const p = mainExpresswayCurve.getPointAt(gs.u);
    const t = mainExpresswayCurve.getTangentAt(gs.u).normalize();
    const yaw = Math.atan2(t.x, t.z);

    const gGroup = new THREE.Group();
    gGroup.position.set(p.x, p.y, p.z);
    gGroup.rotation.y = yaw;

    // Twin side steel trusses & top span girder
    for (const sx of [-halfWidth - 0.55, halfWidth + 0.55]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.2, 0.55), gantrySteelMat);
      tower.position.set(sx, 4.1, 0);
      gGroup.add(tower);
    }
    const topSpan = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 2 + 1.8, 0.72, 0.62), gantrySteelMat);
    topSpan.position.set(0, 7.6, 0);
    gGroup.add(topSpan);

    // Double-sided backlit interstate green sign board
    const signTex = createInterstateSignTexture(gs.route, gs.title, gs.sub, gs.exit);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new THREE.Color(0xcfffe4),
      emissiveIntensity: 0.65,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.04,
    });
    signMat.userData.emissiveScale = 0.85;
    emissiveMaterials.push(signMat);

    const signBox = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.3, 0.24), [
      gantrySteelMat,
      gantrySteelMat,
      gantrySteelMat,
      gantrySteelMat,
      signMat,
      signMat,
    ]);
    signBox.position.set(0, 6.75, 0);
    gGroup.add(signBox);
    root.add(gGroup);
  }

  // Modern Demo City Silhouetted Lit Skyline Towers framing the outer highway vista!
  const towerSpecs: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    seed: number;
    accentColor: number;
    signText?: string;
    signBg?: string;
    signFg?: string;
  }[] = [
    // Northern Midtown & Highway Vista Towers (cleanly north of the Z=-260 elevated expressway)
    { x: -162, z: -306, w: 28, d: 26, h: 86, seed: 1, accentColor: 0x38bdf8, signText: 'PEACHTREE PLAZA', signBg: '#0c192c', signFg: '#7dd3fc' },
    { x: -74, z: -312, w: 32, d: 28, h: 106, seed: 2, accentColor: 0xf59e0b, signText: 'ATLANTA METRO', signBg: '#1f160c', signFg: '#fcd34d' },
    { x: 82, z: -310, w: 30, d: 26, h: 96, seed: 3, accentColor: 0xf43f5e, signText: 'ZONE 6 TOWER', signBg: '#220b14', signFg: '#fda4af' },
    { x: 174, z: -302, w: 26, d: 24, h: 80, seed: 4, accentColor: 0x22d3ee },
    // Eastern Highway Skyline Cluster (cleanly east of the X=+312 elevated expressway)
    { x: 348, z: -164, w: 26, d: 26, h: 74, seed: 5, accentColor: 0xf59e0b },
    { x: 352, z: -60, w: 30, d: 28, h: 88, seed: 6, accentColor: 0x38bdf8, signText: 'EASTSIDE EXCHANGE', signBg: '#0a1c28', signFg: '#38bdf8' },
    { x: 350, z: 48, w: 28, d: 26, h: 80, seed: 7, accentColor: 0xa855f7 },
    { x: 344, z: 154, w: 26, d: 24, h: 68, seed: 8, accentColor: 0x22c55e },
    // Western Highway Silhouette Towers (cleanly west of the X=-312 elevated expressway)
    { x: -348, z: -124, w: 26, d: 26, h: 70, seed: 9, accentColor: 0x38bdf8 },
    { x: -352, z: 6, w: 30, d: 26, h: 82, seed: 10, accentColor: 0xf97316, signText: 'WEST END COMMONS', signBg: '#231308', signFg: '#fdba74' },
    { x: -346, z: 128, w: 26, d: 24, h: 64, seed: 11, accentColor: 0xeab308 },
    // Southern Distant Urban Horizon Towers (cleanly south of the Z=+260 I-20 highway)
    { x: -112, z: 302, w: 28, d: 24, h: 66, seed: 12, accentColor: 0x38bdf8 },
    { x: 24, z: 308, w: 32, d: 26, h: 78, seed: 13, accentColor: 0xf59e0b, signText: 'SOUTHVIEW CENTER', signBg: '#1c1917', signFg: '#fde047' },
    { x: 148, z: 300, w: 26, d: 24, h: 62, seed: 14, accentColor: 0xec4899 },
  ];

  const roofCapMat = new THREE.MeshStandardMaterial({
    color: 0x1b202a,
    roughness: 0.94,
    metalness: 0.04,
    envMapIntensity: 0.03,
  });

  for (const ts of towerSpecs) {
    const facadeTex = createTowerWindowFacadeTexture(
      ts.seed,
      ts.seed % 2 === 0 ? '#ffd28a' : '#ffbe6b',
      ts.seed % 3 === 0 ? '#93c5fd' : '#e0f2fe'
    );
    facadeTex.repeat.set(Math.max(1, Math.round(ts.w / 14)), Math.max(2, Math.round(ts.h / 24)));

    const towerMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      emissiveMap: facadeTex,
      emissive: new THREE.Color(0xfff0d6),
      emissiveIntensity: 0.72,
      roughness: 0.9,
      metalness: 0.04,
      envMapIntensity: 0.04,
    });
    towerMat.userData.emissiveScale = 0.92;
    emissiveMaterials.push(towerMat);

    const baseY = -6;
    const tGroup = new THREE.Group();
    tGroup.position.set(ts.x, baseY, ts.z);

    // Main matte concrete-and-lit-window tower shaft
    const body = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h, ts.d), [
      towerMat,
      towerMat,
      roofCapMat,
      roofCapMat,
      towerMat,
      towerMat,
    ]);
    body.position.y = ts.h / 2;
    tGroup.add(body);

    // Modern stepped upper crown setback (breaks boxy skyscraper silhouette!)
    const crownH = ts.h * 0.16;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(ts.w * 0.68, crownH, ts.d * 0.68),
      [towerMat, towerMat, roofCapMat, roofCapMat, towerMat, towerMat]
    );
    crown.position.y = ts.h + crownH / 2;
    tGroup.add(crown);

    // Crisp architectural crown light accent band (signature Demo City night-city detail!)
    const trimMat = new THREE.MeshStandardMaterial({
      color: ts.accentColor,
      emissive: ts.accentColor,
      emissiveIntensity: 1.35,
      roughness: 0.45,
      metalness: 0.0,
    });
    trimMat.userData.emissiveScale = 1.5;
    emissiveMaterials.push(trimMat);

    const trimBand = new THREE.Mesh(
      new THREE.BoxGeometry(ts.w + 0.35, 0.55, ts.d + 0.35),
      trimMat
    );
    trimBand.position.y = ts.h - 1.2;
    tGroup.add(trimBand);

    // Subtle rooftop HVAC penthouse + spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 9.5, 6), gantrySteelMat);
    spire.position.y = ts.h + crownH + 4.75;
    tGroup.add(spire);

    // Optional glowing commercial rooftop billboard sign facing inward toward Zone 6!
    if (ts.signText && ts.signBg && ts.signFg) {
      const sTex = createRooftopSignTexture(ts.signText, ts.signBg, ts.signFg);
      const sMat = new THREE.MeshStandardMaterial({
        map: sTex,
        emissiveMap: sTex,
        emissive: new THREE.Color(ts.signFg),
        emissiveIntensity: 0.85,
        roughness: 0.72,
        metalness: 0.04,
      });
      sMat.userData.emissiveScale = 1.15;
      emissiveMaterials.push(sMat);

      const signMesh = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.88, 3.8, 0.4), [
        roofCapMat,
        roofCapMat,
        roofCapMat,
        roofCapMat,
        sMat,
        sMat,
      ]);
      signMesh.position.y = ts.h + 2.6;
      signMesh.lookAt(0, baseY + ts.h + 2.6, 0);
      tGroup.add(signMesh);
    }

    root.add(tGroup);
  }

  // Live Streaming Highway Traffic (18 sleek matte expressway sedans & SUVs with glowing headlights/taillights!)
  const cars: HighwayTrafficCar[] = [];
  const carPalette = [0x1f242d, 0x334155, 0x7f1d1d, 0x1e3a5f, 0x4b5563, 0xb45309, 0x0f172a, 0x9ca3af];
  const bodyGeo = new THREE.BoxGeometry(1.92, 0.82, 4.45);
  const cabinGeo = new THREE.BoxGeometry(1.68, 0.64, 2.25);
  const lightBarGeo = new THREE.BoxGeometry(1.52, 0.22, 0.14);
  const beamConeGeo = new THREE.PlaneGeometry(3.4, 9.5);
  beamConeGeo.rotateX(-Math.PI / 2);

  const cabinDarkMat = new THREE.MeshStandardMaterial({
    color: 0x141820,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.04,
  });

  const buildHighwayCar = (
    curveIdx: number,
    u: number,
    direction: 1 | -1,
    laneSlot: number,
    colorHex: number,
    speed: number
  ) => {
    const g = new THREE.Group();

    const paintMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.03,
    });
    paintMat.userData.preserveCarPaint = true;

    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.position.y = 0.56;
    const cabin = new THREE.Mesh(cabinGeo, cabinDarkMat);
    cabin.position.set(0, 1.18, -0.15);

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7dd });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2238 });

    const headMesh = new THREE.Mesh(lightBarGeo, headMat);
    headMesh.position.set(0, 0.58, 2.24);
    const tailMesh = new THREE.Mesh(lightBarGeo, tailMat);
    tailMesh.position.set(0, 0.62, -2.24);

    // Subtle ground headlight wash pool gliding ahead of the car on the highway asphalt
    const headWashMat = new THREE.MeshBasicMaterial({
      map: textures.glowHalo,
      color: 0xfff0c2,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const headWash = new THREE.Mesh(beamConeGeo, headWashMat);
    headWash.position.set(0, 0.08, 6.2);
    headWash.name = 'HeadlightWash';

    const tailWashMat = new THREE.MeshBasicMaterial({
      map: textures.glowHalo,
      color: 0xff1e38,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tailWash = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.2), tailWashMat);
    tailWash.rotation.x = -Math.PI / 2;
    tailWash.position.set(0, 0.08, -4.4);
    tailWash.name = 'TaillightWash';

    g.add(body, cabin, headMesh, tailMesh, headWash, tailWash);
    trafficGroup.add(g);

    // Inner & outer lanes on each side of the median barrier
    const laneOffset = direction === 1 ? (laneSlot === 0 ? 2.4 : 5.4) : (laneSlot === 0 ? -2.4 : -5.4);
    cars.push({
      curveIdx,
      u,
      speed,
      laneOffset,
      direction,
      group: g,
      headMat,
      tailMat,
    });
  };

  for (let i = 0; i < 14; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    buildHighwayCar(
      0,
      (i / 14 + 0.03) % 1,
      dir,
      i % 3 === 0 ? 1 : 0,
      carPalette[i % carPalette.length],
      22 + (i % 4) * 2.6
    );
  }
  for (let i = 0; i < 4; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    buildHighwayCar(
      1,
      (i / 4 + 0.1) % 1,
      dir,
      0,
      carPalette[(i + 3) % carPalette.length],
      20 + (i % 3) * 2.4
    );
  }

  scene.add(root);
  scene.add(trafficGroup);

  const curveLengths = curves.map((c) => c.getLength());
  const tmpPt = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  const update = (dt: number, tod: TimeOfDay, inPrison: boolean): void => {
    root.visible = !inPrison;
    trafficGroup.visible = !inPrison;
    if (inPrison) return;

    const showBeams = tod === 'midnight' || tod === 'dusk';
    const haloOp = tod === 'midnight' ? 0.44 : tod === 'dusk' ? 0.26 : 0.0;
    const coneOp = tod === 'midnight' ? 0.034 : tod === 'dusk' ? 0.018 : 0.0;

    for (let i = 0; i < lampHalos.length; i++) {
      lampHalos[i].visible = showBeams;
      if (showBeams) (lampHalos[i].material as THREE.SpriteMaterial).opacity = haloOp;
    }
    coneMat.opacity = coneOp;
    for (let i = 0; i < lampCones.length; i++) {
      lampCones[i].visible = showBeams;
    }

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const len = curveLengths[car.curveIdx];
      car.u += (car.direction * car.speed * dt) / len;
      if (car.u > 1) car.u -= 1;
      if (car.u < 0) car.u += 1;

      const curve = curves[car.curveIdx];
      curve.getPointAt(car.u, tmpPt);
      curve.getTangentAt(car.u, tmpTan).normalize();

      const rx = -tmpTan.z;
      const rz = tmpTan.x;
      car.group.position.set(
        tmpPt.x + rx * car.laneOffset,
        tmpPt.y + 0.02,
        tmpPt.z + rz * car.laneOffset
      );

      const dirX = tmpTan.x * car.direction;
      const dirZ = tmpTan.z * car.direction;
      car.group.rotation.y = Math.atan2(dirX, dirZ);

      // Show crisp light wash pools on the dark asphalt at dusk & midnight
      const headWash = car.group.children[4];
      const tailWash = car.group.children[5];
      if (headWash) headWash.visible = showBeams;
      if (tailWash) tailWash.visible = showBeams;
    }
  };

  return {
    root,
    trafficGroup,
    curves,
    cars,
    emissiveMaterials,
    lampHalos,
    lampCones,
    update,
  };
}
