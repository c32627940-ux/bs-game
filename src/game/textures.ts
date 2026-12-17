import * as THREE from 'three';
import { GangId, GANGS } from './types';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  avenueRoad: THREE.CanvasTexture;
  residentialRoad: THREE.CanvasTexture;
  residentialRoadRoughness: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  sidewalkNormal: THREE.CanvasTexture;
  sidewalkRoughness: THREE.CanvasTexture;
  brickEast: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  brickRoughness: THREE.CanvasTexture;
  brickEmissive: THREE.CanvasTexture;
  stuccoWest: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  stuccoNormal: THREE.CanvasTexture;
  stuccoRoughness: THREE.CanvasTexture;
  stuccoEmissive: THREE.CanvasTexture;
  neutralConcrete: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  concreteEmissive: THREE.CanvasTexture;
  skylineTowerColor: THREE.CanvasTexture;
  skylineTowerEmissive: THREE.CanvasTexture;
  woodFence: THREE.CanvasTexture;
  woodFenceBump: THREE.CanvasTexture;
  woodFenceNormal: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  interiorFloor: THREE.CanvasTexture;
  interiorFloorNormal: THREE.CanvasTexture;
  courtSurface: THREE.CanvasTexture;
  chainLink: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
  metalBrushBump: THREE.CanvasTexture;
  metalNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  tireNormal: THREE.CanvasTexture;
  barkTex: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  glowHalo: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  snowflake: THREE.CanvasTexture;
  bloodSplatter: THREE.CanvasTexture;
  bloodMist: THREE.CanvasTexture;
  manholeTex: THREE.CanvasTexture;
  busStopAd: THREE.CanvasTexture;
  streetSignPeachtree: THREE.CanvasTexture;
  streetSignBouldercrest: THREE.CanvasTexture;
  streetSignBankhead: THREE.CanvasTexture;
  streetSignEdgewood: THREE.CanvasTexture;
  streetSignOldNatl: THREE.CanvasTexture;
  signEastBodega: THREE.CanvasTexture;
  signCenterWings: THREE.CanvasTexture;
  signWestLiquor: THREE.CanvasTexture;
  signHideoutEast: THREE.CanvasTexture;
  signHideoutWest: THREE.CanvasTexture;
  signHideoutEdgewood: THREE.CanvasTexture;
  signHideoutOldNatl: THREE.CanvasTexture;
  muralEast: THREE.CanvasTexture;
  muralWest: THREE.CanvasTexture;
  muralEdgewood: THREE.CanvasTexture;
  muralOldNatl: THREE.CanvasTexture;
  shutterGraffiti: THREE.CanvasTexture;
  shutterNormal: THREE.CanvasTexture;
  woodSiding: THREE.CanvasTexture;
  woodSidingNormal: THREE.CanvasTexture;
  flameTex: THREE.CanvasTexture;
  streetGrate: THREE.CanvasTexture;
  grassTurf: THREE.CanvasTexture;
  grassNormal: THREE.CanvasTexture;
  stoneMasonry: THREE.CanvasTexture;
  stoneMasonryNormal: THREE.CanvasTexture;
  neonRoofBlue: THREE.CanvasTexture;
  neonRoofOrange: THREE.CanvasTexture;
  neonRoofPurple: THREE.CanvasTexture;
  bladeHotel: THREE.CanvasTexture;
  bladePawn: THREE.CanvasTexture;
  bladeLounge: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  skyDusk: THREE.CanvasTexture;
  skyMidnight: THREE.CanvasTexture;
  skyOvercast: THREE.CanvasTexture;
  dripCapTex: THREE.CanvasTexture;
  backpackTex: THREE.CanvasTexture;
  backpackTextures: Record<GangId, THREE.CanvasTexture>;
  billboardZone6: THREE.CanvasTexture;
  billboardMusic: THREE.CanvasTexture;
  gasStationCanopy: THREE.CanvasTexture;
  highwayGantrySign: THREE.CanvasTexture;
  courtMuralBanner: THREE.CanvasTexture;
  archSignZone6: THREE.CanvasTexture;
  muralAtlHero: THREE.CanvasTexture;
  roadArrowTex: THREE.CanvasTexture;
  vintageWallpaper: THREE.CanvasTexture;
  vintageWallpaperNormal: THREE.CanvasTexture;
  weatheredWoodPlanks: THREE.CanvasTexture;
  weatheredWoodPlanksNormal: THREE.CanvasTexture;
  weatheredWoodPlanksRoughness: THREE.CanvasTexture;
  bungalowStucco: THREE.CanvasTexture;
  bungalowStuccoNormal: THREE.CanvasTexture;
  cinderBlockWall: THREE.CanvasTexture;
  cinderBlockNormal: THREE.CanvasTexture;
  dirtyPlasterWall: THREE.CanvasTexture;
  dirtyPlasterNormal: THREE.CanvasTexture;
  grimyIndustrialWall: THREE.CanvasTexture;
  grimyIndustrialNormal: THREE.CanvasTexture;
  grimyConcreteFloor: THREE.CanvasTexture;
  grimyConcreteFloorNormal: THREE.CanvasTexture;
  stainedTileFloor: THREE.CanvasTexture;
  stainedTileFloorNormal: THREE.CanvasTexture;
  dirtyCeilingTex: THREE.CanvasTexture;
  dirtyCeilingNormal: THREE.CanvasTexture;
  dirtyBrickExterior: THREE.CanvasTexture;
  dirtyBrickExteriorNormal: THREE.CanvasTexture;
  dirtyBrickExteriorRoughness: THREE.CanvasTexture;
  dirtyRugTex: THREE.CanvasTexture;
  wallDamageDecalTex: THREE.CanvasTexture;
  floorGrimeDecalTex: THREE.CanvasTexture;
  graffitiGarageDoor: THREE.CanvasTexture;
  ammoCrateTex: THREE.CanvasTexture;
  pizzaBoxTex: THREE.CanvasTexture;
  tacticalWarboardTex: THREE.CanvasTexture;
  crownedSkullShutterTex: THREE.CanvasTexture;
  disposeAll: () => void;
}

/**
 * Converts a grayscale heightfield canvas into a true RGB tangent-space Normal Map
 * using a 3x3 Sobel gradient filter (seamlessly wrapping on edges for tiling textures).
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;

      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return out;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeAsphaltSet(withYellowDoubleLine: boolean): {
  color: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  // Sun-bleached weathered Stilwater dusty gray asphalt (exact tonal match to reference street)
  ctx.fillStyle = '#4e4f54';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, size, size);

  // Broad sun-faded dusty patches & warm concrete grit variation
  for (let i = 0; i < 42; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 55 + Math.random() * 155;
    const v = 64 + Math.floor(Math.random() * 34);
    const g = ctx.createRadialGradient(px, py, 8, px, py, rad);
    g.addColorStop(0, `rgba(${v + 4},${v + 2},${v},0.28)`);
    g.addColorStop(1, `rgba(${v + 4},${v + 2},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rectangular dark fresh-asphalt road repair patches (iconic weathered city street detail)
  for (let i = 0; i < 7; i++) {
    const pw = 68 + Math.random() * 140;
    const ph = 44 + Math.random() * 110;
    const px = Math.random() * (size - pw);
    const py = Math.random() * (size - ph);
    ctx.fillStyle = `rgba(34, 35, 39, ${0.42 + Math.random() * 0.24})`;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(18, 19, 22, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pw, ph);
    bctx.strokeStyle = '#242424';
    bctx.lineWidth = 5;
    bctx.strokeRect(px, py, pw, ph);
    rctx.fillStyle = 'rgba(196, 196, 196, 0.42)';
    rctx.fillRect(px, py, pw, ph);
  }

  // Dense mineral aggregate stone speckle (sunlit quartz flecks + dark gravel)
  for (let i = 0; i < 65000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const sz = Math.random() > 0.72 ? 3 : 2;
    const v = 54 + Math.floor(Math.random() * 58);
    ctx.fillStyle = `rgb(${v + 2},${v + 1},${v})`;
    ctx.fillRect(x, y, sz, sz);

    const bv = 86 + Math.floor(Math.random() * 98);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, sz, sz);
  }

  // Subtle matte-to-satin road wear variation (realistic dry asphalt without wet mirror patches)
  for (let i = 0; i < 14; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 75 + Math.random() * 155;
    const g = rctx.createRadialGradient(px, py, 14, px, py, rad);
    g.addColorStop(0, 'rgba(182, 182, 182, 0.45)');
    g.addColorStop(0.55, 'rgba(202, 202, 202, 0.3)');
    g.addColorStop(1, 'rgba(225, 225, 225, 0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, rad, 0, Math.PI * 2);
    rctx.fill();

    const dg = ctx.createRadialGradient(px, py, 12, px, py, rad);
    dg.addColorStop(0, 'rgba(28, 28, 32, 0.22)');
    dg.addColorStop(0.7, 'rgba(34, 34, 38, 0.08)');
    dg.addColorStop(1, 'rgba(34, 34, 38, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Worn tire wheel tracks along lanes
  ctx.fillStyle = 'rgba(30, 31, 35, 0.2)';
  ctx.fillRect(156, 0, 152, size);
  ctx.fillRect(716, 0, 152, size);
  rctx.fillStyle = 'rgba(198, 198, 198, 0.24)';
  rctx.fillRect(156, 0, 152, size);
  rctx.fillRect(716, 0, 152, size);

  // Tar-sealed jagged asphalt cracks (recessed in normal map)
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    bctx.beginPath();
    rctx.beginPath();
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    rctx.moveTo(cx, cy);
    for (let s = 0; s < 8; s++) {
      cx += (Math.random() - 0.5) * 95;
      cy += (Math.random() - 0.5) * 95;
      ctx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
      rctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = 'rgba(22, 22, 25, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    bctx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
    bctx.lineWidth = 5;
    bctx.stroke();

    rctx.strokeStyle = 'rgba(168, 168, 168, 0.55)';
    rctx.lineWidth = 5;
    rctx.stroke();
  }

  if (withYellowDoubleLine) {
    // Crisp weathered double yellow thermoplastic centerlines (exact street detail from reference!)
    ctx.fillStyle = '#dcb032';
    ctx.fillRect(490, 0, 13, size);
    ctx.fillRect(521, 0, 13, size);

    bctx.fillStyle = '#a4a4a4';
    bctx.fillRect(490, 0, 13, size);
    bctx.fillRect(521, 0, 13, size);

    // Subtle tire scuffing over paint
    ctx.fillStyle = 'rgba(68, 68, 72, 0.28)';
    for (let i = 0; i < 360; i++) {
      ctx.fillRect(488 + Math.random() * 48, Math.random() * size, 5, 6);
    }

    // Crisp sun-worn white dashed lane dividers + gutter curb edge tint
    ctx.fillStyle = 'rgba(234, 232, 228, 0.85)';
    for (let y = 28; y < size; y += 192) {
      ctx.fillRect(250, y, 13, 102);
      ctx.fillRect(760, y, 13, 102);
    }
    // Dusty sunlit sidewalk gutter edges
    const gutL = ctx.createLinearGradient(0, 0, 74, 0);
    gutL.addColorStop(0, 'rgba(136, 130, 122, 0.36)');
    gutL.addColorStop(1, 'rgba(136, 130, 122, 0)');
    ctx.fillStyle = gutL;
    ctx.fillRect(0, 0, 74, size);
    const gutR = ctx.createLinearGradient(size, 0, size - 74, 0);
    gutR.addColorStop(0, 'rgba(136, 130, 122, 0.36)');
    gutR.addColorStop(1, 'rgba(136, 130, 122, 0)');
    ctx.fillStyle = gutR;
    ctx.fillRect(size - 74, 0, 74, size);
  }

  const normal = heightToNormalCanvas(b, 2.2);
  return { color: c, bump: b, normal, roughness: r };
}

/**
 * Authentic Atlanta residential 2-lane street asphalt: cool sun-glinted gray-slate aggregate,
 * crisp white dashed centerline & white curb edge lines, plus glossy sun-reflective sheen
 * running down the center of the road matching the Atlanta Trenches gameplay footage.
 */
function makeResidentialRoadSet(): {
  color: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  // Cool medium-slate gray asphalt base
  ctx.fillStyle = '#5a6069';
  ctx.fillRect(0, 0, size, size);
  // Matte dry residential asphalt with subtle worn-lane texture (no glossy wet-floor stripe!)
  const rGrad = rctx.createLinearGradient(0, 0, size, 0);
  rGrad.addColorStop(0, '#e8e8e8');
  rGrad.addColorStop(0.16, '#dadada');
  rGrad.addColorStop(0.36, '#cfcfcf');
  rGrad.addColorStop(0.5, '#c8c8c8');
  rGrad.addColorStop(0.64, '#cfcfcf');
  rGrad.addColorStop(0.84, '#dadada');
  rGrad.addColorStop(1, '#e8e8e8');
  rctx.fillStyle = rGrad;
  rctx.fillRect(0, 0, size, size);

  // Subtle tonal asphalt variation patches
  for (let i = 0; i < 36; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 60 + Math.random() * 140;
    const v = 78 + Math.floor(Math.random() * 28);
    const g = ctx.createRadialGradient(px, py, 8, px, py, rad);
    g.addColorStop(0, `rgba(${v},${v + 4},${v + 10},0.26)`);
    g.addColorStop(1, `rgba(${v},${v + 4},${v + 10},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine crisp aggregate grain
  for (let i = 0; i < 42000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 68 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear texture variation (kept matte so dry asphalt never looks glassy)
  for (let i = 0; i < 16; i++) {
    const px = 140 + Math.random() * (size - 280);
    const py = Math.random() * size;
    const rad = 55 + Math.random() * 120;
    const rg = rctx.createRadialGradient(px, py, 10, px, py, rad);
    rg.addColorStop(0, 'rgba(182, 182, 182, 0.42)');
    rg.addColorStop(1, 'rgba(218, 218, 218, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Subtle asphalt seam cracks
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (Math.random() - 0.5) * 85;
      cy += (Math.random() - 0.5) * 85;
      ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = 'rgba(28, 31, 36, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Crisp white solid edge lines near both curbs + white dashed center lane stripes (exact video street look!)
  ctx.fillStyle = 'rgba(236, 240, 244, 0.88)';
  ctx.fillRect(54, 0, 14, size);
  ctx.fillRect(size - 68, 0, 14, size);

  for (let y = 36; y < size; y += 224) {
    ctx.fillRect(504, y, 16, 118);
  }

  // Slight realistic tire scuffing over white markings
  ctx.fillStyle = 'rgba(84, 90, 98, 0.25)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(496 + Math.random() * 32, Math.random() * size, 5, 6);
  }

  // Sunlit concrete gutter dusting at curb borders
  const gutL = ctx.createLinearGradient(0, 0, 52, 0);
  gutL.addColorStop(0, 'rgba(155, 160, 166, 0.42)');
  gutL.addColorStop(1, 'rgba(155, 160, 166, 0)');
  ctx.fillStyle = gutL;
  ctx.fillRect(0, 0, 52, size);
  const gutR = ctx.createLinearGradient(size, 0, size - 52, 0);
  gutR.addColorStop(0, 'rgba(155, 160, 166, 0.42)');
  gutR.addColorStop(1, 'rgba(155, 160, 166, 0)');
  ctx.fillStyle = gutR;
  ctx.fillRect(size - 52, 0, 52, size);

  return { color: c, roughness: r };
}

/**
 * White streetwear fitted cap with crisp black paint-splatter / drip graphics (matches reference player cap).
 */
function makeDripCapCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, size, size);

  // Subtle cotton twill fabric weave
  ctx.fillStyle = 'rgba(180, 188, 198, 0.22)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }

  // Deterministic bold black paint-drip / graffiti splatter across crown
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = '#111318';
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 5 + rand() * 14;
    const ry = 4 + rand() * 11;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    // Vertical paint drip streaks
    if (i % 3 === 0) {
      ctx.fillRect(x - 2, y, 4, 14 + rand() * 24);
    }
  }
  // Fine ink droplets
  for (let i = 0; i < 70; i++) {
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1.4 + rand() * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/**
 * Clean matte tactical back vest / pack graphic customized per gang (zero stray color circles, bold gang emblem).
 */
function makeBackpackCanvas(gang: GangId): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const cfg = GANGS[gang];
  const centerLabel: Record<GangId, string> = {
    westend: '4PF',
    eastside: 'ZONE 6',
    edgewood: 'YSL',
    oldnatl: '85S',
  };
  const patchLabel: Record<GangId, string> = {
    westend: 'WESTSIDE 4PF',
    eastside: 'ZONE 6 4L',
    edgewood: 'YSL SLIME',
    oldnatl: 'SOUTHSIDE 85S',
  };

  // Matte charcoal-black tactical canvas base with subtle ballistic weave
  ctx.fillStyle = '#15171d';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Subtle stitched outer border & gang-colored trim bars (no red/blue circles)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  ctx.fillStyle = cfg.primaryHex;
  ctx.fillRect(24, 58, size - 48, 7);
  ctx.fillRect(24, 158, size - 48, 5);

  // Bold white-outlined gang tag across center (replaces "1300")
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mainText = centerLabel[gang];
  ctx.font = mainText.length >= 6 ? '900 56px Oswald, Impact, sans-serif' : '900 66px Oswald, Impact, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#08090d';
  ctx.strokeText(mainText, 128, 114);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(mainText, 128, 114);

  // Clean lower pocket zipper line & gang Velcro patch
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26, 182);
  ctx.lineTo(230, 182);
  ctx.stroke();

  ctx.fillStyle = '#0c0e13';
  ctx.fillRect(46, 196, 164, 30);
  ctx.strokeStyle = cfg.accentHex;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(46, 196, 164, 30);
  ctx.fillStyle = cfg.accentHex;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(patchLabel[gang], 128, 212);
  ctx.restore();

  return c;
}

function makeSidewalkSet(): {
  color: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#979189';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#8e8e8e';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, size, size);

  // Sun-warmed dusty sandstone-concrete broom-finish speckle
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 126 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgb(${v + 7},${v + 3},${v - 4})`;
    ctx.fillRect(x, y, 2, 2);

    const bv = 108 + Math.floor(Math.random() * 54);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Weathered stains, oil spots & damp patches
  for (let i = 0; i < 20; i++) {
    const sx = Math.random() * size;
    const sy = Math.random() * size;
    const sr = 12 + Math.random() * 34;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    g.addColorStop(0, 'rgba(34, 33, 31, 0.3)');
    g.addColorStop(1, 'rgba(34, 33, 31, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    if (i % 3 === 0) {
      const rg = rctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
      rg.addColorStop(0, 'rgba(192, 192, 192, 0.45)');
      rg.addColorStop(1, 'rgba(226, 226, 226, 0)');
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.arc(sx, sy, sr, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  // Hairline concrete cracks
  ctx.strokeStyle = 'rgba(28, 30, 34, 0.5)';
  bctx.strokeStyle = '#252525';
  ctx.lineWidth = 1.5;
  bctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      ctx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    ctx.stroke();
    bctx.stroke();
  }

  // Deep concrete expansion joints (beveled in normal map)
  ctx.strokeStyle = 'rgba(30, 32, 36, 0.72)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#141414';
  bctx.lineWidth = 5;
  for (let x = 0; x <= size; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x, size);
    bctx.stroke();
  }
  for (let y = 0; y <= size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(size, y);
    bctx.stroke();
  }

  const normal = heightToNormalCanvas(b, 2.5);
  return { color: c, bump: b, normal, roughness: r };
}

function makeApartmentFacadeSet(
  style: 'brick_red' | 'stucco_blue' | 'concrete_neutral'
): {
  color: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  const e = document.createElement('canvas');
  e.width = size;
  e.height = size;
  const ectx = e.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#dedede'; // matte masonry wall
  rctx.fillRect(0, 0, size, size);

  if (style === 'brick_red') {
    // Sun-washed Stilwater terracotta / dusty-rose architectural brick with warm sandy mortar
    ctx.fillStyle = '#9d8f82';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#282828';
    bctx.fillRect(0, 0, size, size);

    const bh = 22;
    const bw = 52;
    const brickPalette = ['#9c6555', '#8a5547', '#ab7260', '#925d4e', '#7c4c40', '#b37a67', '#8f5e50'];
    for (let row = 0; row < size / bh + 1; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < size / bw + 1; col++) {
        const bx = col * bw + offset + 3;
        const by = row * bh + 3;
        ctx.fillStyle = brickPalette[Math.floor(Math.random() * brickPalette.length)];
        ctx.fillRect(bx, by, bw - 5, bh - 5);

        ctx.fillStyle = 'rgba(255, 232, 210, 0.1)';
        ctx.fillRect(bx, by, bw - 5, 3);
        ctx.fillStyle = 'rgba(28, 16, 12, 0.16)';
        ctx.fillRect(bx, by + bh - 8, bw - 5, 3);

        const bv = 165 + Math.floor(Math.random() * 58);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(bx, by, bw - 5, bh - 5);

        const rv = 195 + Math.floor(Math.random() * 45);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(bx, by, bw - 5, bh - 5);
      }
    }
    // Warm limestone stringcourse bands between floors
    for (let y = 0; y < size; y += 256) {
      ctx.fillStyle = '#b4a89a';
      ctx.fillRect(0, y, size, 16);
      ctx.fillStyle = '#7c7166';
      ctx.fillRect(0, y + 16, size, 5);
      bctx.fillStyle = '#e8e8e8';
      bctx.fillRect(0, y, size, 18);
    }
  } else if (style === 'stucco_blue') {
    // Weathered Stilwater warm sandstone / ochre-limestone mid-rise facade
    ctx.fillStyle = '#9e9283';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 30000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 132 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${v + 12},${v + 4},${v - 9})`;
      ctx.fillRect(x, y, 4, 4);
      const bv = 96 + Math.floor(Math.random() * 78);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 3, 3);
    }

    // Horizontal precast stone stringcourses & vertical ashlar joints
    for (let y = 0; y < size; y += 256) {
      ctx.fillStyle = '#7e7366';
      ctx.fillRect(0, y, size, 22);
      ctx.fillStyle = '#c2b7a8';
      ctx.fillRect(0, y, size, 6);
      bctx.fillStyle = '#e0e0e0';
      bctx.fillRect(0, y, size, 20);
    }
    ctx.strokeStyle = 'rgba(64, 56, 48, 0.35)';
    ctx.lineWidth = 3;
    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 4;
    for (let x = 256; x < size; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.lineTo(x, size);
      bctx.stroke();
    }
  } else {
    // Warm sunlit urban buff concrete & travertine blockwork
    ctx.fillStyle = '#90887e';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#868686';
    bctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 24000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 122 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`;
      ctx.fillRect(x, y, 4, 4);
      const bv = 102 + Math.floor(Math.random() * 64);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 3, 3);
    }
    ctx.strokeStyle = 'rgba(54, 48, 44, 0.34)';
    ctx.lineWidth = 3;
    bctx.strokeStyle = '#363636';
    bctx.lineWidth = 4;
    for (let y = 0; y < size; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.stroke();
    }
  }

  // Pure tileable architectural masonry courses, subtle efflorescence & rain-streak weathering
  // (All windows are now true 3D recessed instanced geometry rather than flat painted squares!)
  for (let band = 0; band < 4; band++) {
    const by = band * 256;
    if (style === 'brick_red') {
      // Subtle recessed soldier-course decorative masonry band
      ctx.fillStyle = 'rgba(42, 24, 18, 0.16)';
      ctx.fillRect(0, by, size, 12);
      bctx.fillStyle = '#525252';
      bctx.fillRect(0, by + 10, size, 3);
    } else if (style === 'stucco_blue') {
      // Ashlar reveal groove
      ctx.fillStyle = 'rgba(60, 50, 40, 0.16)';
      ctx.fillRect(0, by, size, 5);
      bctx.fillStyle = '#484848';
      bctx.fillRect(0, by, size, 5);
    } else {
      // Precast architectural concrete reveal + form tie holes
      ctx.fillStyle = 'rgba(38, 34, 30, 0.18)';
      ctx.fillRect(0, by, size, 6);
      bctx.fillStyle = '#424242';
      bctx.fillRect(0, by, size, 6);
      for (let tx = 64; tx < size; tx += 128) {
        ctx.fillStyle = 'rgba(32, 30, 28, 0.28)';
        ctx.beginPath();
        ctx.arc(tx, by + 48, 4.5, 0, Math.PI * 2);
        ctx.fill();
        bctx.fillStyle = '#252525';
        bctx.beginPath();
        bctx.arc(tx, by + 48, 5, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  // Organic rain-wash vertical streaks & mineral patina (subtle, keeps tiling seamless)
  for (let i = 0; i < 42; i++) {
    const sx = Math.random() * size;
    const sw = 10 + Math.random() * 28;
    const sh = 140 + Math.random() * 340;
    const sy = Math.random() * (size - sh);
    const dark = Math.random() > 0.35;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, dark ? 'rgba(20, 16, 14, 0.12)' : 'rgba(235, 224, 210, 0.08)');
    grad.addColorStop(0.5, dark ? 'rgba(20, 16, 14, 0.06)' : 'rgba(235, 224, 210, 0.04)');
    grad.addColorStop(1, 'rgba(20, 16, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, sw, sh);
  }

  // Subtle roughness micro-variation patches (damp/dry masonry)
  for (let i = 0; i < 65; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pr = 22 + Math.random() * 58;
    const tone = 192 + Math.floor(Math.random() * 52);
    rctx.fillStyle = `rgba(${tone},${tone},${tone},0.22)`;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const normal = heightToNormalCanvas(b, 3.0);
  return { color: c, bump: b, normal, roughness: r, emissive: e };
}

function makeSkylineTowerSet(): { color: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const e = document.createElement('canvas');
  e.width = size;
  e.height = size;
  const ectx = e.getContext('2d')!;

  ctx.fillStyle = '#1a2230';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 28;
  const cw = size / cols;
  const ch = size / rows;

  for (let row = 0; row < rows; row++) {
    const isMech = row === 7 || row === 18;
    const floorBandLit = Math.random() > 0.35;
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 3;
      const wy = row * ch + 3;
      const ww = cw - 6;
      const wh = ch - 6;

      ctx.fillStyle = '#253042';
      ctx.fillRect(wx, wy, ww, wh);

      if (!isMech) {
        const roll = Math.random();
        const thresh = floorBandLit ? 0.5 : 0.78;
        if (roll > thresh) {
          const warm = Math.random() > 0.35;
          ctx.fillStyle = warm ? '#ffd89a' : '#a8d1f5';
          ctx.fillRect(wx, wy, ww, wh);
          ectx.fillStyle = warm ? '#ffca75' : '#80bbf2';
          ectx.fillRect(wx, wy, ww, wh);
        }
      }
    }
  }
  return { color: c, emissive: e };
}

function makeFabricPbrSet(): {
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, 0, size, size);

  // Fine diagonal twill / fleece weave
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const diag = ((x + y) / 4) % 2 === 0;
      const v = diag ? 148 + Math.floor(Math.random() * 26) : 98 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 3, 3);
      const rv = diag ? 225 : 190;
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, 3, 3);
    }
  }

  // Natural garment fold creases (soft height ridges + darker creases)
  for (let i = 0; i < 12; i++) {
    const sy = Math.random() * size;
    const ctrlY = sy + (Math.random() - 0.5) * 60;
    const endY = sy + (Math.random() - 0.5) * 30;
    ctx.strokeStyle = 'rgba(35, 35, 35, 0.28)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.quadraticCurveTo(size * 0.5, ctrlY, size, endY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(210, 210, 210, 0.2)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, sy - 5);
    ctx.quadraticCurveTo(size * 0.5, ctrlY - 5, size, endY - 5);
    ctx.stroke();
  }

  // Double-needle garment seam stitching lines
  ctx.strokeStyle = 'rgba(30, 30, 30, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  for (const sx of [128, 384]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + 6, 0);
    ctx.lineTo(sx + 6, size);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const normal = heightToNormalCanvas(c, 2.2);
  return { bump: c, normal, roughness: r };
}

function makeMetalPbrSet(): {
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);

  // Horizontal brushed/parkerized steel machining grain (matte-satin, never mirror chrome)
  for (let y = 0; y < size; y++) {
    const base = 114 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${base},${base},${base})`;
    ctx.fillRect(0, y, size, 1);

    const rBase = 176 + Math.floor(Math.random() * 44);
    rctx.fillStyle = `rgb(${rBase},${rBase},${rBase})`;
    rctx.fillRect(0, y, size, 1);
  }

  // Subtle tactical micro-scratches & weathered handling patina
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 90 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    ctx.fillRect(x, y, 8 + Math.random() * 24, 1);
  }
  for (let i = 0; i < 16; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 22 + Math.random() * 48;
    const g = rctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, 'rgba(218, 218, 218, 0.35)');
    g.addColorStop(1, 'rgba(186, 186, 186, 0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  const normal = heightToNormalCanvas(c, 1.5);
  return { bump: c, normal, roughness: r };
}

function makeSkinNormalCanvas(): HTMLCanvasElement {
  const size = 256;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const ctx = h.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle organic micro-pores so character skin catches rim & key light realistically
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 114 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return heightToNormalCanvas(h, 0.85);
}

function makeTireNormalCanvas(): HTMLCanvasElement {
  const size = 256;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const ctx = h.getContext('2d')!;
  ctx.fillStyle = '#a0a0a0';
  ctx.fillRect(0, 0, size, size);

  // Deep circumferential grooves + chevron tread blocks
  ctx.fillStyle = '#202020';
  for (const gx of [52, 112, 144, 204]) {
    ctx.fillRect(gx, 0, 10, size);
  }
  ctx.strokeStyle = '#242424';
  ctx.lineWidth = 7;
  for (let y = -32; y < size + 32; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 18);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return heightToNormalCanvas(h, 3.0);
}

function makeBarkSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#3b2d22';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 24 + Math.random() * 62;
    const w = 2 + Math.random() * 6;
    const v = 30 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v + 18}, ${v + 8}, ${v})`;
    ctx.fillRect(x, y, w, len);

    const hv = 65 + Math.floor(Math.random() * 140);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, w, len);
  }
  return { color: c, normal: heightToNormalCanvas(h, 2.8) };
}

function makeGlowHaloCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 52);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.24, 'rgba(255, 244, 224, 0.72)');
  g.addColorStop(0.56, 'rgba(255, 210, 150, 0.22)');
  g.addColorStop(0.88, 'rgba(255, 190, 120, 0.03)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function makeSmokePuffCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 52);
  g.addColorStop(0, 'rgba(218, 222, 230, 0.72)');
  g.addColorStop(0.52, 'rgba(170, 176, 186, 0.34)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function makeSnowflakeCanvas(): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const cx = 32;
  const cy = 32;
  // Soft feathered snow crystal core
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 27);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.35, 'rgba(242, 248, 255, 0.82)');
  g.addColorStop(0.72, 'rgba(220, 236, 255, 0.30)');
  g.addColorStop(1, 'rgba(220, 236, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 27, 0, Math.PI * 2);
  ctx.fill();
  // Subtle 6-point crystalline star arms
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -18);
    ctx.moveTo(0, -10);
    ctx.lineTo(-4.5, -14);
    ctx.moveTo(0, -10);
    ctx.lineTo(4.5, -14);
    ctx.stroke();
  }
  ctx.restore();
  return c;
}

function makeBloodSplatterCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Soft irregular organic core pool (stays well inside 128x128 so edges are alpha=0)
  const core = ctx.createRadialGradient(64, 64, 5, 64, 64, 42);
  core.addColorStop(0, 'rgba(72, 4, 7, 0.96)');
  core.addColorStop(0.55, 'rgba(116, 7, 11, 0.88)');
  core.addColorStop(0.84, 'rgba(138, 10, 14, 0.42)');
  core.addColorStop(1, 'rgba(138, 10, 14, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.fill();

  // Organic off-center lobes so the puddle looks liquid, never a rigid circle
  const lobes: [number, number, number, number][] = [
    [52, 55, 22, 0.92],
    [77, 58, 20, 0.9],
    [60, 78, 19, 0.88],
    [74, 74, 17, 0.86],
    [48, 70, 15, 0.82],
    [66, 46, 16, 0.84],
  ];
  for (const [lx, ly, lr, alpha] of lobes) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
    g.addColorStop(0, `rgba(88, 5, 8, ${alpha})`);
    g.addColorStop(0.7, `rgba(124, 9, 13, ${alpha * 0.72})`);
    g.addColorStop(1, 'rgba(124, 9, 13, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered outer blood droplets around the pool
  const droplets: [number, number, number][] = [
    [25, 42, 4.2],
    [34, 29, 3.0],
    [96, 36, 4.5],
    [104, 62, 3.4],
    [94, 92, 4.8],
    [42, 100, 3.8],
    [24, 78, 3.1],
    [66, 105, 2.9],
    [84, 24, 2.7],
    [30, 62, 2.6],
    [100, 77, 2.5],
    [52, 24, 2.4],
  ];
  for (const [dx, dy, dr] of droplets) {
    const dg = ctx.createRadialGradient(dx, dy, 0.5, dx, dy, dr + 1.5);
    dg.addColorStop(0, 'rgba(128, 8, 12, 0.9)');
    dg.addColorStop(0.7, 'rgba(142, 10, 14, 0.65)');
    dg.addColorStop(1, 'rgba(142, 10, 14, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(dx, dy, dr + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

function makeBloodMistCanvas(): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0, 'rgba(165, 12, 18, 0.82)');
  g.addColorStop(0.45, 'rgba(128, 8, 12, 0.44)');
  g.addColorStop(1, 'rgba(128, 8, 12, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function makeManholeCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#2b2e33';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#474c54';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#181a1e';
  ctx.lineWidth = 2;
  for (let rad = 18; rad <= 44; rad += 12) {
    ctx.beginPath();
    ctx.arc(64, 64, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(ang) * 14, 64 + Math.sin(ang) * 14);
    ctx.lineTo(64 + Math.cos(ang) * 50, 64 + Math.sin(ang) * 50);
    ctx.stroke();
  }
  return c;
}

function makeStreetSignCanvas(label: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d5c38';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 34);
  return c;
}

function makeBusStopAdCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#10182b');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 16, 256, 10);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 26, 256, 8);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px Oswald, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATL TRANSIT', 128, 96);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('ZONE 6 EXPRESS', 128, 134);

  ctx.strokeStyle = 'rgba(248,250,252,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 164, 208, 132);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('PEACHTREE CORRIDOR', 128, 206);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('BOULDERCREST · BANKHEAD', 128, 238);
  ctx.fillText('EDGEWOOD · OLD NAT’L', 128, 264);

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('24/7 NIGHT ROUTE', 128, 344);
  return c;
}

function makeWoodFenceSet(): {
  color: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#2d2219';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#1c1c1c';
  bctx.fillRect(0, 0, size, size);

  const plankW = 32;
  for (let x = 0; x < size; x += plankW) {
    const shade = 66 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade + 12}, ${shade - 4}, ${shade - 20})`;
    ctx.fillRect(x + 1, 0, plankW - 2, size);

    const bv = 152 + Math.floor(Math.random() * 44);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x + 1, 0, plankW - 2, size);

    for (let g = 0; g < 18; g++) {
      const gx = x + 2 + Math.random() * (plankW - 4);
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(35,24,16,0.3)' : 'rgba(145,120,95,0.14)';
      ctx.fillRect(gx, 0, 1.5, size);
    }
  }

  ctx.fillStyle = 'rgba(40, 30, 22, 0.45)';
  ctx.fillRect(0, 42, size, 14);
  ctx.fillRect(0, 196, size, 14);

  return { color: c, bump: b, normal: heightToNormalCanvas(b, 2.5) };
}

function makeWoodGrainCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6c381c';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 2) {
    const wave = Math.sin(y * 0.14) * 14;
    const tone = Math.floor(85 + Math.sin(y * 0.25) * 26 + Math.random() * 14);
    ctx.strokeStyle = `rgb(${tone + 26}, ${Math.floor(tone * 0.54)}, ${Math.floor(tone * 0.24)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + wave * 0.4, 170, y - wave * 0.4, 256, y);
    ctx.stroke();
  }
  return c;
}

function makeSkyCanvas(mode: 'dusk' | 'midnight' | 'overcast'): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === 'dusk') {
    // Signature Saints Row 2 Stilwater Hazy Late-Afternoon Sky:
    // Pale cool lavender-periwinkle zenith softening into dusty rose-peach horizon haze!
    grad.addColorStop(0, '#8596d4');
    grad.addColorStop(0.24, '#9faad9');
    grad.addColorStop(0.48, '#bdbdd9');
    grad.addColorStop(0.68, '#d7cad0');
    grad.addColorStop(0.82, '#e6d6cf');
    grad.addColorStop(0.92, '#ecdcd3');
    grad.addColorStop(1, '#cfc0be');
  } else if (mode === 'midnight') {
    grad.addColorStop(0, '#02050c');
    grad.addColorStop(0.42, '#070f22');
    grad.addColorStop(0.72, '#12203b');
    grad.addColorStop(0.84, '#1f2b42');
    grad.addColorStop(0.92, '#292735');
    grad.addColorStop(1, '#090d16');
  } else {
    // Balanced Atlanta Hazy Daylight Sky (comfortable natural brightness, no blinding white glare)
    grad.addColorStop(0, '#6a89aa');
    grad.addColorStop(0.26, '#8ba6c0');
    grad.addColorStop(0.52, '#b0c3d4');
    grad.addColorStop(0.76, '#cad6e0');
    grad.addColorStop(0.9, '#d8e1e8');
    grad.addColorStop(1, '#c6d1db');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (mode === 'dusk') {
    // Soft hazy golden-peach afternoon sun bloom on western horizon
    const sunG = ctx.createRadialGradient(w * 0.24, h * 0.62, 12, w * 0.24, h * 0.62, 260);
    sunG.addColorStop(0, 'rgba(255, 248, 232, 0.92)');
    sunG.addColorStop(0.22, 'rgba(255, 224, 186, 0.45)');
    sunG.addColorStop(0.58, 'rgba(232, 198, 188, 0.18)');
    sunG.addColorStop(1, 'rgba(220, 190, 195, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, w, h);
  } else if (mode === 'midnight') {
    for (let i = 0; i < 420; i++) {
      const sx = Math.random() * w;
      const sy = Math.random() * (h * 0.58);
      const alpha = 0.22 + Math.random() * 0.78;
      const sz = Math.random() > 0.88 ? 2.2 : 1.3;
      ctx.fillStyle = `rgba(224, 236, 255, ${alpha})`;
      ctx.fillRect(sx, sy, sz, sz);
    }
    const moonG = ctx.createRadialGradient(w * 0.72, h * 0.28, 6, w * 0.72, h * 0.28, 95);
    moonG.addColorStop(0, 'rgba(232, 242, 255, 0.95)');
    moonG.addColorStop(0.16, 'rgba(170, 205, 255, 0.32)');
    moonG.addColorStop(1, 'rgba(100, 145, 215, 0)');
    ctx.fillStyle = moonG;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Softened Georgia midday sun diffused through cloud haze (never overexposed)
    const daySun = ctx.createRadialGradient(w * 0.28, h * 0.44, 10, w * 0.28, h * 0.44, 185);
    daySun.addColorStop(0, 'rgba(255, 250, 240, 0.52)');
    daySun.addColorStop(0.32, 'rgba(238, 244, 250, 0.24)');
    daySun.addColorStop(0.68, 'rgba(214, 226, 238, 0.08)');
    daySun.addColorStop(1, 'rgba(204, 218, 232, 0)');
    ctx.fillStyle = daySun;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle high atmospheric haze clouds
  const cloudCount = mode === 'midnight' ? 18 : mode === 'overcast' ? 32 : 26;
  for (let i = 0; i < cloudCount; i++) {
    const cx = Math.random() * w;
    const cy = h * (0.2 + Math.random() * 0.44);
    const rx = 75 + Math.random() * 195;
    const ry = 12 + Math.random() * 28;
    const g = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    if (mode === 'dusk') {
      g.addColorStop(0, 'rgba(242, 238, 248, 0.26)');
      g.addColorStop(0.65, 'rgba(235, 222, 224, 0.16)');
      g.addColorStop(1, 'rgba(246, 226, 214, 0.2)');
    } else if (mode === 'midnight') {
      g.addColorStop(0, 'rgba(8, 14, 28, 0.38)');
      g.addColorStop(1, 'rgba(34, 48, 76, 0.22)');
    } else {
      g.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
      g.addColorStop(1, 'rgba(226, 235, 244, 0.12)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

function makeCourtCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Outer asphalt perimeter
  ctx.fillStyle = '#2d353e';
  ctx.fillRect(0, 0, 1024, 1024);

  // Crimson painted sideline apron
  ctx.fillStyle = '#8b2429';
  ctx.fillRect(46, 46, 932, 932);

  // Inner slate-teal streetball playing floor
  ctx.fillStyle = '#2f4554';
  ctx.fillRect(88, 88, 848, 848);

  // Asphalt aggregate & subtle weathered court grain
  for (let i = 0; i < 11000; i++) {
    const v = 36 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgba(${v},${v + 6},${v + 12},0.22)`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }

  // Subtle hair-line asphalt cracks for lived-in urban realism
  ctx.strokeStyle = 'rgba(18, 22, 28, 0.42)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    let cx = 120 + k * 145;
    let cy = 140 + (k % 3) * 260;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += 24 + Math.random() * 28;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Painted keys (both ends)
  ctx.fillStyle = '#a32a2e';
  ctx.fillRect(388, 88, 248, 232);
  ctx.fillRect(388, 704, 248, 232);

  // Center circle medallion
  ctx.fillStyle = '#9b2428';
  ctx.beginPath();
  ctx.arc(512, 512, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b222a';
  ctx.beginPath();
  ctx.arc(512, 512, 86, 0, Math.PI * 2);
  ctx.fill();

  // Crisp court lines
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 9;
  ctx.strokeRect(88, 88, 848, 848);
  ctx.beginPath();
  ctx.moveTo(88, 512);
  ctx.lineTo(936, 512);
  ctx.stroke();

  // Center circle rings
  ctx.beginPath();
  ctx.arc(512, 512, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(512, 512, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Key boxes & free-throw arcs
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 8;
  ctx.strokeRect(388, 88, 248, 232);
  ctx.strokeRect(388, 704, 248, 232);
  ctx.beginPath();
  ctx.arc(512, 320, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 704, 88, 0, Math.PI * 2);
  ctx.stroke();

  // 3-Point Arcs
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(512, 148, 286, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 876, 286, 1.14 * Math.PI, 1.86 * Math.PI);
  ctx.stroke();

  // Bold Center "ZONE 6" Streetball Logo
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px Oswald, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZONE 6', 512, 496);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 26px Oswald, Impact, sans-serif';
  ctx.fillText('ATLANTA', 512, 540);

  return c;
}

function makeBillboardCanvas(variant: 'zone6' | 'music'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  if (variant === 'zone6') {
    const grad = ctx.createLinearGradient(0, 0, 1024, 384);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e1024');
    grad.addColorStop(1, '#3b0d14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    // Subtle skyline silhouette across lower third
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const bars = [48, 92, 64, 134, 82, 178, 112, 146, 88, 120, 74, 108, 62, 95, 58];
    bars.forEach((h, i) => {
      ctx.fillRect(i * 70, 384 - h, 58, h);
    });

    // Gold framing border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 356);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 34px Oswald, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WELCOME TO EAST ATLANTA', 512, 82);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 116px Impact, Oswald, sans-serif';
    ctx.fillText('ZONE 6 · ATL', 512, 206);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 32px Oswald, sans-serif';
    ctx.fillText('BOULDERCREST  ·  BANKHEAD  ·  EDGEWOOD  ·  OLD NAT’L', 512, 298);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 1024, 384);
    grad.addColorStop(0, '#120826');
    grad.addColorStop(0.5, '#2b0d4c');
    grad.addColorStop(1, '#0d1b38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    // Glowing equalizer bars
    for (let i = 0; i < 32; i++) {
      const h = 40 + ((i * 37) % 130);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.35)' : 'rgba(56, 189, 248, 0.32)';
      ctx.fillRect(36 + i * 30, 360 - h, 18, h);
    }

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 356);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px Oswald, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('24/7 MIXTAPE STUDIO · PEACHTREE AVE', 512, 82);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 104px Impact, Oswald, sans-serif';
    ctx.fillText('PEACHTREE SOUND LAB', 512, 204);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 34px Oswald, sans-serif';
    ctx.fillText('808 SESSIONS  ·  BOOK STUDIO TIME  ·  ATLANTA GA', 512, 298);
  }
  return c;
}

function makeGasCanopyCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 168, 1024, 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px Impact, Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZONE 6  24/7  FUEL & MART', 512, 92);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('REG $3.19   ·   PREM $3.79   ·   DIESEL $3.49   ·   OPEN ALL NIGHT', 512, 146);
  return c;
}

function makeHighwayGantryCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Classic Interstate FHWA green reflective sign
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 1000, 232);

  // Interstate 20 Shield badge on left
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(42, 46, 134, 152);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(42, 46, 134, 42);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 46, 134, 152);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INTERSTATE', 109, 74);
  ctx.font = '900 74px Impact, sans-serif';
  ctx.fillText('20', 109, 154);

  // Main destinations
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 62px Oswald, Impact, sans-serif';
  ctx.fillText('PEACHTREE ST  /  MORELAND AVE', 210, 104);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 42px Oswald, sans-serif';
  ctx.fillText('EXIT 60A  ·  DOWNTOWN ATLANTA  ·  ZONE 6', 210, 174);

  // Downward lane arrows
  ctx.fillStyle = '#ffffff';
  for (const ax of [340, 680]) {
    ctx.beginPath();
    ctx.moveTo(ax - 18, 200);
    ctx.lineTo(ax + 18, 200);
    ctx.lineTo(ax, 226);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

function makeCourtBannerCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Impact, Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOULDERCREST COURTS', 256, 50);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 24px Oswald, sans-serif';
  ctx.fillText('EASTSIDE STREETBALL · RUN IT UP', 256, 94);
  return c;
}

function makeSignCanvas(
  title: string,
  subtitle: string,
  bg: string,
  accent: string,
  textColor = '#ffffff'
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 46px Oswald, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 50);

  ctx.fillStyle = accent;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtitle, 256, 94);
  return c;
}

function makeInteriorFloorSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#2c221b';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, size, size);

  const plankH = 32;
  for (let row = 0; row < size / plankH; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 64;
    for (let x = -64; x < size; x += 128) {
      const shade = 52 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade + 6}, ${shade - 8})`;
      ctx.fillRect(x + offset + 1, y + 1, 126, plankH - 2);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
      ctx.fillRect(x + offset, y, 128, 2);
      ctx.fillRect(x + offset, y, 2, plankH);

      const hv = 148 + Math.floor(Math.random() * 24);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x + offset + 2, y + 2, 124, plankH - 4);
    }
  }
  return { color: c, normal: heightToNormalCanvas(h, 2.0) };
}

function makeMuralCanvas(gang: 'eastside' | 'westend' | 'edgewood' | 'oldnatl'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const styles = {
    eastside: { bg: '#2c1b1a', primary: '#dc2626', bright: '#f87171', label: 'ZONE 6 4L', sub: 'BOULDERCREST EASTSIDE' },
    westend: { bg: '#0f1b33', primary: '#2563eb', bright: '#60a5fa', label: 'WESTSIDE 4PF', sub: 'BANKHEAD & HOLLOWELL' },
    edgewood: { bg: '#13261a', primary: '#16a34a', bright: '#4ade80', label: 'YSL SLIME', sub: 'ZONE 3 · EDGEWOOD HQ' },
    oldnatl: { bg: '#241e0b', primary: '#eab308', bright: '#fde047', label: 'SOUTHSIDE 85S', sub: 'OLD NATL · COLLEGE PARK' },
  }[gang];

  ctx.fillStyle = styles.bg;
  ctx.fillRect(0, 0, 512, 256);

  // Gritty concrete wall splatter & distressed spray backing
  for (let i = 0; i < 650; i++) {
    const shade = 18 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 4 + Math.random() * 14, 3 + Math.random() * 8);
  }

  // Spray-painted crown icon above street tag (inspired by Image 1!)
  ctx.strokeStyle = styles.bright;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(212, 56);
  ctx.lineTo(202, 22);
  ctx.lineTo(234, 40);
  ctx.lineTo(256, 16);
  ctx.lineTo(278, 40);
  ctx.lineTo(310, 22);
  ctx.lineTo(300, 56);
  ctx.closePath();
  ctx.stroke();

  ctx.save();
  ctx.translate(256, 128);
  ctx.rotate(-0.04);
  ctx.font = '900 58px Oswald, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#09090c';
  ctx.strokeText(styles.label, 0, 0);
  ctx.fillStyle = styles.primary;
  ctx.fillText(styles.label, 0, 0);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = styles.bright;
  ctx.strokeText(styles.label, -2, -2);
  ctx.restore();

  // Spray-paint drips
  ctx.fillStyle = styles.primary;
  for (let d = 0; d < 12; d++) {
    const dx = 72 + d * 34 + (Math.random() - 0.5) * 12;
    ctx.fillRect(dx, 152, 3, 14 + Math.random() * 28);
  }

  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(styles.sub, 256, 214);
  return c;
}

/**
 * Corrugated rusted steel roll-up garage shutter with Skull & Crown street graffiti (Image 1).
 */
function makeShutterGraffitiSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#241d1a';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#505050';
  hctx.fillRect(0, 0, size, size);

  // Horizontal corrugated roll-up steel slats with rust & grease streaks
  for (let y = 0; y < size; y += 24) {
    const slatGrad = ctx.createLinearGradient(0, y, 0, y + 24);
    slatGrad.addColorStop(0, '#171311');
    slatGrad.addColorStop(0.28, '#382d27');
    slatGrad.addColorStop(0.75, '#2b221e');
    slatGrad.addColorStop(1, '#120f0d');
    ctx.fillStyle = slatGrad;
    ctx.fillRect(0, y, size, 24);

    const hGrad = hctx.createLinearGradient(0, y, 0, y + 24);
    hGrad.addColorStop(0, '#181818');
    hGrad.addColorStop(0.45, '#e8e8e8');
    hGrad.addColorStop(1, '#181818');
    hctx.fillStyle = hGrad;
    hctx.fillRect(0, y, size, 24);
  }

  // Rust patina & weathering blotches
  for (let i = 0; i < 60; i++) {
    const rx = Math.random() * size;
    const ry = Math.random() * size;
    const rad = 18 + Math.random() * 54;
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    g.addColorStop(0, 'rgba(110, 56, 26, 0.34)');
    g.addColorStop(1, 'rgba(110, 56, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic spray-painted Skull & 3-Point Crown stencil on the steel shutter (Image 1!)
  ctx.save();
  ctx.translate(256, 268);
  ctx.globalAlpha = 0.84;
  // Crown
  ctx.strokeStyle = '#c9b498';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-78, -94);
  ctx.lineTo(-98, -162);
  ctx.lineTo(-42, -124);
  ctx.lineTo(0, -184);
  ctx.lineTo(42, -124);
  ctx.lineTo(98, -162);
  ctx.lineTo(78, -94);
  ctx.closePath();
  ctx.stroke();

  // Skull cranium + jaw
  ctx.fillStyle = '#c6b39b';
  ctx.beginPath();
  ctx.ellipse(0, -18, 92, 82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-52, 42, 104, 52);

  // Dark eye sockets, nasal cavity & grimacing teeth
  ctx.fillStyle = '#1b1411';
  ctx.beginPath();
  ctx.ellipse(-36, -12, 24, 22, -0.18, 0, Math.PI * 2);
  ctx.ellipse(36, -12, 24, 22, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(-14, 38);
  ctx.lineTo(14, 38);
  ctx.closePath();
  ctx.fill();
  for (let tx = -42; tx <= 42; tx += 17) {
    ctx.fillRect(tx - 3, 56, 6, 36);
  }
  ctx.fillRect(-54, 72, 108, 6);
  ctx.restore();

  // Re-overlay subtle horizontal slat shadow bands so spray paint wraps physically into corrugations
  ctx.fillStyle = 'rgba(10, 8, 7, 0.42)';
  for (let y = 0; y < size; y += 24) {
    ctx.fillRect(0, y, size, 4);
  }

  return { color: c, normal: heightToNormalCanvas(h, 3.2) };
}

/**
 * Residential painted clapboard wood siding for Stilwater / Bankhead porch houses (Image 4).
 */
function makeWoodSidingSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#8b8378';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);

  const plankH = 28;
  for (let y = 0; y < size; y += plankH) {
    const shade = 122 + Math.floor(Math.random() * 20);
    const g = ctx.createLinearGradient(0, y, 0, y + plankH);
    g.addColorStop(0, `rgb(${shade + 12}, ${shade + 8}, ${shade})`);
    g.addColorStop(0.84, `rgb(${shade - 6}, ${shade - 9}, ${shade - 14})`);
    g.addColorStop(1, '#322f2b');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, size, plankH);

    const hg = hctx.createLinearGradient(0, y, 0, y + plankH);
    hg.addColorStop(0, '#444444');
    hg.addColorStop(0.85, '#e0e0e0');
    hg.addColorStop(1, '#141414');
    hctx.fillStyle = hg;
    hctx.fillRect(0, y, size, plankH);
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.4) };
}

function makeFlameCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(64, 82, 5, 64, 68, 44);
  g.addColorStop(0, 'rgba(255, 252, 220, 1)');
  g.addColorStop(0.28, 'rgba(255, 194, 64, 0.92)');
  g.addColorStop(0.62, 'rgba(240, 88, 16, 0.54)');
  g.addColorStop(0.92, 'rgba(180, 28, 4, 0.08)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 18);
  ctx.quadraticCurveTo(98, 58, 88, 100);
  ctx.quadraticCurveTo(64, 114, 40, 100);
  ctx.quadraticCurveTo(30, 58, 64, 18);
  ctx.fill();
  return c;
}

function makeChainLinkCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(180, 190, 200, 0.78)';
  ctx.lineWidth = 2.5;
  for (let i = -128; i < 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  return c;
}

function makeContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

/**
 * Weathered recessed cast-iron subway/storm ventilation street grate (foreground street detail).
 */
function makeStreetGrateCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Heavy dark iron frame
  ctx.fillStyle = '#2c2e32';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#5c5f66';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Dark recessed vent cavity behind bars
  ctx.fillStyle = '#0e1013';
  ctx.fillRect(18, 18, w - 36, h - 36);

  // Cross support rails
  ctx.fillStyle = '#3d4047';
  for (const ry of [128, 256, 384]) {
    ctx.fillRect(16, ry - 6, w - 32, 12);
  }
  // Vertical iron ventilation slats with worn sunlit top highlights
  for (let x = 24; x < w - 24; x += 14) {
    ctx.fillStyle = '#474b52';
    ctx.fillRect(x, 18, 6, h - 36);
    ctx.fillStyle = '#686c73';
    ctx.fillRect(x, 18, 2, h - 36);
  }
  // Subtle roadside grime & rust patina
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = `rgba(92, 68, 48, ${0.08 + Math.random() * 0.16})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 12, 3 + Math.random() * 8);
  }
  return c;
}

/**
 * Sun-baked urban olive-sage park & median grass turf with realistic soil flecks and normal map.
 */
function makeGrassTurfSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#6e7448';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#7c7c7c';
  hctx.fillRect(0, 0, size, size);

  // Broad dry-sun vs lush-shade patches
  for (let i = 0; i < 32; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 36 + Math.random() * 96;
    const dry = i % 3 === 0;
    const g = ctx.createRadialGradient(px, py, 6, px, py, rad);
    g.addColorStop(0, dry ? 'rgba(132, 122, 74, 0.34)' : 'rgba(72, 92, 52, 0.32)');
    g.addColorStop(1, 'rgba(90, 96, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blades & dry thatch speckle
  for (let i = 0; i < 28000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const tone = Math.random();
    if (tone > 0.78) {
      ctx.fillStyle = 'rgb(142, 138, 86)';
    } else if (tone > 0.35) {
      ctx.fillStyle = 'rgb(104, 114, 68)';
    } else {
      ctx.fillStyle = 'rgb(74, 86, 48)';
    }
    ctx.fillRect(x, y, 2, 4);
    const hv = 85 + Math.floor(Math.random() * 110);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 4);
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.2) };
}

/**
 * Ashlar carved sandstone/limestone masonry blocks for arched courtyard walls, pillars & capstones.
 */
function makeStoneMasonrySet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#70685f';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#282828';
  hctx.fillRect(0, 0, size, size);

  const bh = 64;
  const bw = 128;
  const stones = ['#9e958a', '#91887d', '#a99f93', '#887f75', '#a19688'];
  for (let row = 0; row < size / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col <= size / bw; col++) {
      const x = col * bw + off + 3;
      const y = row * bh + 3;
      ctx.fillStyle = stones[(row * 3 + col + 7) % stones.length];
      ctx.fillRect(x, y, bw - 6, bh - 6);
      ctx.fillStyle = 'rgba(255, 248, 236, 0.12)';
      ctx.fillRect(x, y, bw - 6, 4);
      ctx.fillStyle = 'rgba(28, 24, 20, 0.18)';
      ctx.fillRect(x, y + bh - 10, bw - 6, 4);
      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(x + 2, y + 2, bw - 10, bh - 10);
    }
  }
  for (let i = 0; i < 12000; i++) {
    const v = 120 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 8},0.22)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  return { color: c, normal: heightToNormalCanvas(h, 2.6) };
}

/**
 * Glowing Rooftop Neon Skyline Sign texture (transparent background so it sits on open steel roof trusses!).
 */
function makeRooftopNeonCanvas(
  text: string,
  subtext: string,
  coreColor: string,
  glowColor: string
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 192);

  // Subtle dark lattice backing rails
  ctx.strokeStyle = 'rgba(28, 30, 36, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 22, 476, 148);

  // Outer glowing neon tube border
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 28, 464, 136);
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 28, 464, 136);

  // Main neon lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 62px Oswald, Impact, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = glowColor;
  ctx.strokeText(text, 256, 86);
  ctx.fillStyle = coreColor;
  ctx.fillText(text, 256, 86);

  // Secondary neon subtitle bar
  ctx.font = 'bold 26px sans-serif';
  ctx.shadowBlur = 14;
  ctx.fillStyle = glowColor;
  ctx.fillText(subtext, 256, 138);
  ctx.fillStyle = coreColor;
  ctx.fillText(subtext, 256, 138);
  ctx.restore();

  return c;
}

function makeVerticalBladeSignCanvas(
  letters: string,
  footer: string,
  bgColor: string,
  borderColor: string,
  textColor: string
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle weathered metal vertical sheen
  const sheen = ctx.createLinearGradient(0, 0, c.width, 0);
  sheen.addColorStop(0, 'rgba(0,0,0,0.3)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, c.width, c.height);

  // Neon double border frame + marquee corner bulbs
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

  for (let by = 24; by <= c.height - 24; by += 36) {
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(15, by, 3.2, 0, Math.PI * 2);
    ctx.arc(c.width - 15, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stacked vertical lettering
  const chars = letters.split('');
  const stepY = (c.height - 130) / Math.max(1, chars.length);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 56px "Arial Black", Impact, sans-serif';
  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 14;
  chars.forEach((ch, idx) => {
    const cy = 62 + idx * stepY + stepY * 0.42;
    ctx.fillStyle = borderColor;
    ctx.fillText(ch, c.width / 2, cy);
    ctx.fillStyle = textColor;
    ctx.fillText(ch, c.width / 2, cy);
  });
  ctx.restore();

  // Footer badge
  ctx.fillStyle = borderColor;
  ctx.fillRect(24, c.height - 62, c.width - 48, 30);
  ctx.fillStyle = '#0e0c10';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(footer, c.width / 2, c.height - 47);

  return c;
}

function makeAwningStripeCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const stripes = 8;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d9cfc2' : '#7b2a25';
    ctx.fillRect(i * sw, 0, sw, c.height);
  }
  // Subtle woven canvas fabric grain & lower sun-fade
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 1);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, c.height);
  shade.addColorStop(0, 'rgba(0,0,0,0.18)');
  shade.addColorStop(0.75, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, c.width, c.height);

  return c;
}

function makeZone6ArchSignCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Rich midnight navy-black steel marquee background with subtle brushed sheen
  const bg = ctx.createLinearGradient(0, 0, 0, c.height);
  bg.addColorStop(0, '#0a0f1d');
  bg.addColorStop(0.5, '#121a2f');
  bg.addColorStop(1, '#080c17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle golden Atlanta skyline silhouette along bottom third
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  const towers = [
    [60, 72], [110, 96], [160, 124], [215, 86], [760, 92], [815, 130], [875, 102], [930, 74],
  ];
  for (const [tx, th] of towers) {
    ctx.fillRect(tx, c.height - th, 44, th);
  }

  // Double luminous gold-and-amber Art Deco marquee frame + corner rivets
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, c.width - 52, c.height - 52);

  // Stylized glowing Georgia Peach emblems on left & right flanks
  for (const px of [98, c.width - 98]) {
    ctx.save();
    ctx.translate(px, c.height / 2);
    const pg = ctx.createRadialGradient(-6, -8, 4, 0, 0, 38);
    pg.addColorStop(0, '#fde68a');
    pg.addColorStop(0.5, '#fb923c');
    pg.addColorStop(1, '#dc2626');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 6, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(14, -26, 16, 7, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp illuminated marquee typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 28px "Arial Black", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('PEACHTREE CORRIDOR · ATLANTA, GA', c.width / 2, 66);

  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Arial Black", Impact, sans-serif';
  ctx.fillText('WELCOME TO ZONE 6', c.width / 2, 148);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('EASTSIDE · BANKHEAD · EDGEWOOD · OLD NAT\'L', c.width / 2, 208);
  ctx.restore();

  return c;
}

function makeAtlHeroMuralCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Vibrant sunset-to-midnight urban aerosol backdrop
  const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, '#1e1b4b');
  bg.addColorStop(0.42, '#7c2d12');
  bg.addColorStop(0.75, '#b45309');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Diagonal street-art color slashes
  const slashes: [string, number, number][] = [
    ['rgba(244, 63, 94, 0.35)', -80, 140],
    ['rgba(56, 189, 248, 0.28)', 260, 190],
    ['rgba(250, 204, 21, 0.30)', 640, 150],
  ];
  for (const [col, sx, sw] of slashes) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + sw, 0);
    ctx.lineTo(sx + sw - 180, c.height);
    ctx.lineTo(sx - 180, c.height);
    ctx.closePath();
    ctx.fill();
  }

  // Bold Downtown Atlanta skyline silhouette rising from bottom
  ctx.fillStyle = '#090d16';
  const bldgs: [number, number, number][] = [
    [20, 70, 170], [100, 82, 230], [190, 96, 310], [295, 76, 260], [385, 110, 370],
    [510, 88, 330], [610, 94, 285], [715, 80, 250], [810, 95, 295], [915, 86, 210],
  ];
  for (const [bx, bw, bh] of bldgs) {
    ctx.fillRect(bx, c.height - bh, bw, bh);
    // Warm lit window dots
    ctx.fillStyle = 'rgba(253, 224, 71, 0.65)';
    for (let wy = c.height - bh + 22; wy < c.height - 26; wy += 24) {
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
        if ((wx * 7 + wy * 13) % 5 !== 0) {
          ctx.fillRect(wx, wy, 8, 10);
        }
      }
    }
    ctx.fillStyle = '#090d16';
  }
  // Bank of America spire silhouette
  ctx.beginPath();
  ctx.moveTo(410, c.height - 370);
  ctx.lineTo(440, c.height - 448);
  ctx.lineTo(470, c.height - 370);
  ctx.closePath();
  ctx.fill();

  // Giant bold graffiti lettering "ATLANTA" + "ZONE 6" with hard black drop shadow & spray drips
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 168px "Arial Black", Impact, sans-serif';
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#09090b';
  ctx.strokeText('ATLANTA', c.width / 2, 200);
  const txtGrad = ctx.createLinearGradient(0, 110, 0, 290);
  txtGrad.addColorStop(0, '#fef08a');
  txtGrad.addColorStop(0.5, '#fb923c');
  txtGrad.addColorStop(1, '#ef4444');
  ctx.fillStyle = txtGrad;
  ctx.fillText('ATLANTA', c.width / 2, 200);

  ctx.font = '900 76px "Arial Black", Impact, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeText('ZONE 6 TRENCHES', c.width / 2, 344);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('ZONE 6 TRENCHES', c.width / 2, 344);
  ctx.restore();

  // Subtle brick mortar grain overlay so mural feels painted onto real wall
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < c.height; y += 16) {
    ctx.fillRect(0, y, c.width, 1);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 3, 3);
  }

  return c;
}

function makeRoadArrowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Crisp weathered thermoplastic white straight-lane arrow
  ctx.fillStyle = 'rgba(228, 232, 238, 0.86)';
  ctx.beginPath();
  ctx.moveTo(128, 36);
  ctx.lineTo(212, 168);
  ctx.lineTo(156, 168);
  ctx.lineTo(156, 468);
  ctx.lineTo(100, 468);
  ctx.lineTo(100, 168);
  ctx.lineTo(44, 168);
  ctx.closePath();
  ctx.fill();

  // Tire-track wear scuffs across paint
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.22})`;
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 4 + Math.random() * 14, 2 + Math.random() * 4);
  }
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

/**
 * Images 3, 5, 6: Retro peeling olive/beige concentric-circle & diamond vintage trap house wallpaper
 * with subtle seam lines, damp water-grime mottling, and torn plaster revealing dark lath/studs.
 */
function makeVintageWallpaperSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;
  hctx.fillStyle = '#929292';
  hctx.fillRect(0, 0, 512, 512);

  // Aged olive-beige nicotine-stained paper base (exact Image 3 & 5 tone!)
  ctx.fillStyle = '#8b846f';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical paper-strip seam shading & curling edges
  for (let x = 0; x < 512; x += 128) {
    const g = ctx.createLinearGradient(x, 0, x + 128, 0);
    g.addColorStop(0, 'rgba(32, 27, 18, 0.24)');
    g.addColorStop(0.05, 'rgba(255, 250, 234, 0.07)');
    g.addColorStop(0.95, 'rgba(255, 250, 234, 0.02)');
    g.addColorStop(1, 'rgba(24, 20, 14, 0.26)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 128, 512);
    hctx.fillStyle = '#505050';
    hctx.fillRect(x, 0, 2, 512);
  }

  // Iconic 1970s concentric ovals/circles + concave diamond star motif (Images 3, 5, 6!)
  const cellW = 128;
  const cellH = 128;
  for (let row = -1; row <= 4; row++) {
    for (let col = -1; col <= 4; col++) {
      const cx = col * cellW + cellW * 0.5;
      const cy = row * cellH + cellH * 0.5;

      const rings: [number, string, number][] = [
        [52, '#6d6754', 5.5],
        [40, '#a29b85', 4],
        [29, '#645e4c', 5.5],
        [17, '#9c957e', 4],
        [8, '#5f5948', 4],
      ];
      for (const [r, colStr, lw] of rings) {
        ctx.strokeStyle = colStr;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 0.9, r * 1.0, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const dx = col * cellW;
      const dy = row * cellH;
      ctx.fillStyle = '#a09982';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 22);
      ctx.quadraticCurveTo(dx + 6, dy - 6, dx + 20, dy);
      ctx.quadraticCurveTo(dx + 6, dy + 6, dx, dy + 22);
      ctx.quadraticCurveTo(dx - 6, dy + 6, dx - 20, dy);
      ctx.quadraticCurveTo(dx - 6, dy - 6, dx, dy - 22);
      ctx.fill();
      ctx.strokeStyle = '#605a49';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#6c6654';
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Heavy nicotine smoke darkening near ceiling & greasy baseboard water stains
  const topGrime = ctx.createLinearGradient(0, 0, 0, 128);
  topGrime.addColorStop(0, 'rgba(28, 22, 14, 0.58)');
  topGrime.addColorStop(0.5, 'rgba(38, 30, 19, 0.24)');
  topGrime.addColorStop(1, 'rgba(38, 32, 22, 0)');
  ctx.fillStyle = topGrime;
  ctx.fillRect(0, 0, 512, 128);

  const botGrime = ctx.createLinearGradient(0, 380, 0, 512);
  botGrime.addColorStop(0, 'rgba(26, 20, 13, 0)');
  botGrime.addColorStop(0.55, 'rgba(28, 22, 14, 0.28)');
  botGrime.addColorStop(1, 'rgba(22, 17, 11, 0.64)');
  ctx.fillStyle = botGrime;
  ctx.fillRect(0, 380, 512, 132);

  let seed = 419;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Water-leak vertical brown streaks running down from the ceiling
  for (let i = 0; i < 18; i++) {
    const sx = rnd() * 512;
    const sw = 6 + rnd() * 18;
    const sh = 90 + rnd() * 240;
    const g = ctx.createLinearGradient(sx, 0, sx, sh);
    g.addColorStop(0, 'rgba(46, 33, 18, 0.34)');
    g.addColorStop(0.6, 'rgba(56, 40, 22, 0.16)');
    g.addColorStop(1, 'rgba(56, 40, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, sh);
  }

  // Dirty mold & hand-grease blotches
  for (let i = 0; i < 58; i++) {
    const bx = rnd() * 512;
    const by = rnd() * 512;
    const br = 16 + rnd() * 48;
    const rg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    rg.addColorStop(0, `rgba(40, 32, 20, ${0.14 + rnd() * 0.2})`);
    rg.addColorStop(1, 'rgba(40, 32, 20, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  }

  // Secondary pale damp-plaster peel patch (like behind the kitchen sink in Image 5!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(64, 168);
  ctx.lineTo(118, 198);
  ctx.lineTo(126, 294);
  ctx.lineTo(94, 344);
  ctx.lineTo(52, 278);
  ctx.closePath();
  ctx.fillStyle = '#9e957f';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#68604d';
  ctx.stroke();
  ctx.restore();

  // Large jagged torn/peeling wall cavity revealing moldy dark wood framing & lath (Image 3!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(308, 114);
  ctx.lineTo(396, 138);
  ctx.lineTo(426, 224);
  ctx.lineTo(404, 354);
  ctx.lineTo(334, 386);
  ctx.lineTo(286, 302);
  ctx.lineTo(298, 182);
  ctx.closePath();
  // Curled torn paper backing lip (raised in height map!)
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#bfb7a2';
  ctx.stroke();
  hctx.save();
  hctx.beginPath();
  hctx.moveTo(308, 114);
  hctx.lineTo(396, 138);
  hctx.lineTo(426, 224);
  hctx.lineTo(404, 354);
  hctx.lineTo(334, 386);
  hctx.lineTo(286, 302);
  hctx.lineTo(298, 182);
  hctx.closePath();
  hctx.lineWidth = 10;
  hctx.strokeStyle = '#e8e8e8';
  hctx.stroke();
  hctx.fillStyle = '#262626';
  hctx.fill();
  hctx.restore();

  ctx.clip();
  ctx.fillStyle = '#332b20';
  ctx.fillRect(275, 105, 165, 290);
  // Rotten damp plaster & black mold spots inside cavity
  for (let ly = 120; ly < 390; ly += 16) {
    ctx.fillStyle = ly % 32 === 0 ? '#4b4132' : '#262018';
    ctx.fillRect(275, ly, 165, 12);
  }
  for (let m = 0; m < 16; m++) {
    const mx = 285 + rnd() * 135;
    const my = 120 + rnd() * 250;
    const mr = 10 + rnd() * 24;
    const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
    mg.addColorStop(0, 'rgba(18, 14, 10, 0.72)');
    mg.addColorStop(1, 'rgba(18, 14, 10, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  }
  // Exposed weathered vertical timber wall stud + horizontal nogging
  ctx.fillStyle = '#5a4a36';
  ctx.fillRect(348, 105, 24, 290);
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(372, 105, 10, 290);
  ctx.fillStyle = '#4e3f2d';
  ctx.fillRect(275, 224, 165, 16);
  ctx.restore();

  return { color: c, normal: heightToNormalCanvas(h, 2.6) };
}

/**
 * Images 3, 5, 6: Dark distressed rustic hardwood floor planks + Sobel normal & roughness maps.
 */
function makeWeatheredWoodPlanksSet(): {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, 512, 512);

  const r = document.createElement('canvas');
  r.width = 512;
  r.height = 512;
  const rctx = r.getContext('2d')!;
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 512, 512);

  let seed = 883;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const plankCount = 8;
  const plankW = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = i * plankW;
    const baseR = 54 + Math.floor(rnd() * 24);
    const baseG = 39 + Math.floor(rnd() * 18);
    const baseB = 28 + Math.floor(rnd() * 14);
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(px, 0, plankW, 512);

    const hv = 124 + Math.floor((rnd() - 0.5) * 32);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(px, 0, plankW, 512);

    const rv = 178 + Math.floor(rnd() * 44);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(px, 0, plankW, 512);

    // Deep dark wood grain streaks, splinters & pale scuffed varnish flakes
    for (let g = 0; g < 44; g++) {
      const gx = px + 3 + rnd() * (plankW - 6);
      const dark = rnd() > 0.38;
      ctx.strokeStyle = dark
        ? `rgba(18, 11, 7, ${0.18 + rnd() * 0.26})`
        : `rgba(136, 108, 82, ${0.12 + rnd() * 0.16})`;
      ctx.lineWidth = 1 + rnd() * 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + (rnd() - 0.5) * 6, 170, gx + (rnd() - 0.5) * 6, 340, gx, 512);
      ctx.stroke();

      hctx.strokeStyle = dark ? 'rgba(72,72,72,0.3)' : 'rgba(180,180,180,0.24)';
      hctx.lineWidth = 1.4;
      hctx.beginPath();
      hctx.moveTo(gx, 0);
      hctx.lineTo(gx, 512);
      hctx.stroke();
    }

    // Horizontal butt-joint seams & dual rusty nail heads
    const jointY = Math.floor(rnd() * 380) + 64;
    ctx.fillStyle = '#140e09';
    ctx.fillRect(px, jointY, plankW, 3.5);
    hctx.fillStyle = '#181818';
    hctx.fillRect(px, jointY, plankW, 4);
    for (const nx of [px + 12, px + plankW - 12]) {
      ctx.fillStyle = '#16110e';
      ctx.beginPath();
      ctx.arc(nx, jointY - 8, 2.4, 0, Math.PI * 2);
      ctx.arc(nx, jointY + 11, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark plank groove bevel between boards
    ctx.fillStyle = '#120c08';
    ctx.fillRect(px, 0, 3.5, 512);
    hctx.fillStyle = '#121212';
    hctx.fillRect(px, 0, 4, 512);
  }

  // Dusty boot-traffic scuff marks & faded paint/ash smears
  for (let s = 0; s < 38; s++) {
    const sx = rnd() * 512;
    const sy = rnd() * 512;
    const sr = 18 + rnd() * 52;
    const dusty = rnd() > 0.45;
    const gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    gr.addColorStop(
      0,
      dusty ? `rgba(148, 134, 118, ${0.09 + rnd() * 0.14})` : `rgba(18, 13, 9, ${0.18 + rnd() * 0.22})`
    );
    gr.addColorStop(1, 'rgba(120, 108, 96, 0)');
    ctx.fillStyle = gr;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    if (!dusty) {
      // Subtle matte dry wear variation (no glossy wet blotches)
      const rg = rctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
      rg.addColorStop(0, 'rgba(228, 228, 228, 0.42)');
      rg.addColorStop(1, 'rgba(242, 242, 242, 0)');
      rctx.fillStyle = rg;
      rctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.7), roughness: r };
}

/**
 * Image 4: Weathered Grove Street bungalow exterior stucco with plaster grit, exposed brick chips, cracks & rain streaks.
 */
function makeBungalowStuccoSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#cfccc4';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#848484';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 617;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Heavy plaster trowel mottling & damp mildew discoloration
  for (let i = 0; i < 88; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const r = 24 + rnd() * 72;
    const dark = rnd() > 0.42;
    const gr = ctx.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, dark ? 'rgba(68, 65, 56, 0.22)' : 'rgba(248, 245, 236, 0.14)');
    gr.addColorStop(1, 'rgba(128, 128, 128, 0)');
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Coarse stucco sand aggregate grit
  for (let i = 0; i < 7200; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const v = rnd() > 0.5 ? 255 : 42;
    ctx.fillStyle = `rgba(${v},${v},${v},0.085)`;
    ctx.fillRect(x, y, 2, 2);
    const hv = v === 255 ? 174 : 88;
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Exposed cracked stucco patch revealing raw clay masonry underneath
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(116, 368);
  ctx.lineTo(188, 356);
  ctx.lineTo(208, 408);
  ctx.lineTo(176, 444);
  ctx.lineTo(104, 430);
  ctx.closePath();
  ctx.fillStyle = '#7e5645';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#625e56';
  ctx.stroke();
  ctx.clip();
  for (let by = 354; by < 448; by += 18) {
    ctx.fillStyle = '#a3998b';
    ctx.fillRect(100, by, 120, 3);
    for (let bx = 100 + ((by / 18) % 2) * 18; bx < 220; bx += 36) {
      ctx.fillRect(bx, by, 3, 18);
    }
  }
  ctx.restore();

  // Heavy rainwater eave grime streaks from top edge & mud splash along bottom foundation
  for (let i = 0; i < 34; i++) {
    const sx = rnd() * 512;
    const len = 75 + rnd() * 195;
    const g = ctx.createLinearGradient(sx, 0, sx, len);
    g.addColorStop(0, 'rgba(40, 38, 32, 0.38)');
    g.addColorStop(1, 'rgba(40, 38, 32, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, 5 + rnd() * 14, len);
  }
  const mudSplash = ctx.createLinearGradient(0, 410, 0, 512);
  mudSplash.addColorStop(0, 'rgba(54, 46, 36, 0)');
  mudSplash.addColorStop(1, 'rgba(46, 38, 28, 0.56)');
  ctx.fillStyle = mudSplash;
  ctx.fillRect(0, 410, 512, 102);

  // Settlement cracks
  ctx.strokeStyle = 'rgba(46, 43, 38, 0.5)';
  hctx.strokeStyle = '#262626';
  ctx.lineWidth = 1.6;
  hctx.lineWidth = 2.4;
  for (let cr = 0; cr < 7; cr++) {
    let cx = rnd() * 480 + 16;
    let cy = rnd() * 380 + 40;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let step = 0; step < 7; step++) {
      cx += (rnd() - 0.5) * 28;
      cy += 10 + rnd() * 18;
      ctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    ctx.stroke();
    hctx.stroke();
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.1) };
}

/**
 * Image 4: Weathered concrete CMU cinder-block perimeter & Hoover bunker wall + Sobel normal map.
 */
function makeCinderBlockWallSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7b7d79';
  ctx.fillRect(0, 0, 512, 512);

  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;
  hctx.fillStyle = '#242424';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 311;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + off;
      const by = r * bh;
      const shade = 112 + Math.floor((rnd() - 0.5) * 30);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade - 3})`;
      ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      // Top highlight & bottom shadow bevel on each block
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(bx + 3, by + 3, bw - 6, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(bx + 3, by + bh - 7, bw - 6, 4);

      const hv = 165 + Math.floor((rnd() - 0.5) * 34);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(bx + 3.5, by + 3.5, bw - 7, bh - 7);

      ctx.strokeStyle = '#4a4d49';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
    }
  }

  // Porous concrete pitting & chipped edges
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const dark = rnd() > 0.45;
    ctx.fillStyle = dark ? 'rgba(28,30,28,0.18)' : 'rgba(220,222,216,0.12)';
    ctx.fillRect(x, y, 2, 2);
    hctx.fillStyle = dark ? 'rgba(70,70,70,0.3)' : 'rgba(200,200,200,0.2)';
    hctx.fillRect(x, y, 2, 2);
  }

  // Vertical damp efflorescence & rust streaks from upper seams
  for (let i = 0; i < 22; i++) {
    const sx = rnd() * 512;
    const sy = rnd() * 140;
    const sh = 90 + rnd() * 240;
    const isRust = i % 3 === 0;
    const g = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    g.addColorStop(0, isRust ? 'rgba(116, 66, 34, 0.28)' : 'rgba(34, 36, 32, 0.34)');
    g.addColorStop(1, 'rgba(34, 36, 32, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, 6 + rnd() * 16, sh);
  }

  // Mossy damp grime along bottom edge & smoke grime along top edge
  const botMoss = ctx.createLinearGradient(0, 392, 0, 512);
  botMoss.addColorStop(0, 'rgba(48, 54, 34, 0)');
  botMoss.addColorStop(1, 'rgba(38, 44, 26, 0.64)');
  ctx.fillStyle = botMoss;
  ctx.fillRect(0, 392, 512, 120);

  const topSoot = ctx.createLinearGradient(0, 0, 0, 88);
  topSoot.addColorStop(0, 'rgba(24, 24, 22, 0.44)');
  topSoot.addColorStop(1, 'rgba(24, 24, 22, 0)');
  ctx.fillStyle = topSoot;
  ctx.fillRect(0, 0, 512, 88);

  return { color: c, normal: heightToNormalCanvas(h, 2.8) };
}

/**
 * Dirty lived-in peeling Mediterranean plaster interior wall (Grape St. Crips Villa).
 */
function makeDirtyPlasterWallSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#b9b09f';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 733;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Mottled nicotine-stained & damp plaster clouds
  for (let i = 0; i < 85; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 22 + rnd() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rnd() > 0.35 ? 'rgba(66, 56, 42, 0.18)' : 'rgba(235, 228, 212, 0.12)');
    g.addColorStop(1, 'rgba(120, 110, 96, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Painted wainscoting chair-rail line + heavily scuffed lower plaster
  ctx.fillStyle = '#8e8474';
  ctx.fillRect(0, 340, 512, 172);
  ctx.fillStyle = '#6f6659';
  ctx.fillRect(0, 336, 512, 8);
  hctx.fillStyle = '#c4c4c4';
  hctx.fillRect(0, 336, 512, 8);

  // Peeling paint patches exposing raw grey plaster beneath
  for (let p = 0; p < 5; p++) {
    const px = 40 + rnd() * 410;
    const py = 70 + rnd() * 320;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 34 + rnd() * 30, py + 8);
    ctx.lineTo(px + 42 + rnd() * 24, py + 44 + rnd() * 30);
    ctx.lineTo(px + 12, py + 58 + rnd() * 22);
    ctx.lineTo(px - 18, py + 28);
    ctx.closePath();
    ctx.fillStyle = '#756e64';
    ctx.fill();
    ctx.strokeStyle = '#d3cbb9';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    hctx.fillStyle = '#4c4c4c';
    hctx.fillRect(px - 10, py + 6, 46, 44);
  }

  // Water leak streaks & baseboard dirt
  const topDark = ctx.createLinearGradient(0, 0, 0, 110);
  topDark.addColorStop(0, 'rgba(34, 28, 20, 0.45)');
  topDark.addColorStop(1, 'rgba(34, 28, 20, 0)');
  ctx.fillStyle = topDark;
  ctx.fillRect(0, 0, 512, 110);

  const botDark = ctx.createLinearGradient(0, 415, 0, 512);
  botDark.addColorStop(0, 'rgba(26, 22, 16, 0)');
  botDark.addColorStop(1, 'rgba(26, 22, 16, 0.58)');
  ctx.fillStyle = botDark;
  ctx.fillRect(0, 415, 512, 97);

  // Scuff lines & plaster cracks
  ctx.strokeStyle = 'rgba(42, 36, 28, 0.45)';
  hctx.strokeStyle = '#2e2e2e';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    let cx = rnd() * 512;
    let cy = rnd() * 440;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rnd() - 0.5) * 32;
      cy += 8 + rnd() * 20;
      ctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    ctx.stroke();
    hctx.stroke();
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.1) };
}

/**
 * Grimy industrial warehouse wall: oil-stained raw poured concrete upper + rusted steel wainscot dado (ATL Slime Loft).
 */
function makeGrimyIndustrialWallSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#474c52';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 907;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Concrete formwork panel seams & tie-rod holes
  ctx.strokeStyle = 'rgba(20, 22, 26, 0.55)';
  hctx.strokeStyle = '#262626';
  ctx.lineWidth = 3;
  hctx.lineWidth = 4;
  for (const y of [128, 256, 352]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(512, y);
    hctx.stroke();
  }
  for (const x of [170, 342]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 352);
    ctx.stroke();
  }

  // Lower rusted corrugated metal wainscot & peeling yellow/black hazard stripe
  ctx.fillStyle = '#2d3238';
  ctx.fillRect(0, 356, 512, 156);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 356, 8, 156);
    hctx.fillStyle = x % 32 === 0 ? '#a8a8a8' : '#585858';
    hctx.fillRect(x, 356, 8, 156);
  }
  // Scuffed faded hazard stripe at waist height
  ctx.fillStyle = '#8c7426';
  ctx.fillRect(0, 344, 512, 14);
  ctx.fillStyle = '#1b1d20';
  for (let sx = -16; sx < 528; sx += 28) {
    ctx.beginPath();
    ctx.moveTo(sx, 344);
    ctx.lineTo(sx + 14, 344);
    ctx.lineTo(sx + 4, 358);
    ctx.lineTo(sx - 10, 358);
    ctx.closePath();
    ctx.fill();
  }

  // Heavy rust patches, oil splatters & concrete grime
  for (let i = 0; i < 64; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 16 + rnd() * 48;
    const rust = y > 320 || rnd() > 0.7;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rust ? 'rgba(98, 52, 24, 0.34)' : 'rgba(18, 20, 22, 0.32)');
    g.addColorStop(1, 'rgba(24, 24, 24, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Vertical water & grease runoff streaks
  for (let i = 0; i < 28; i++) {
    const sx = rnd() * 512;
    const sh = 110 + rnd() * 260;
    const g = ctx.createLinearGradient(sx, 0, sx, sh);
    g.addColorStop(0, 'rgba(18, 20, 22, 0.42)');
    g.addColorStop(1, 'rgba(18, 20, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, 5 + rnd() * 14, sh);
  }

  // Subtle gritty speckle
  for (let i = 0; i < 5500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.4) };
}

/**
 * Oil-stained, tire-scuffed, cracked garage & concrete bunker floor + Sobel normal map.
 */
function makeGrimyConcreteFloorSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#4e5052';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#848484';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 521;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Expansion joint grid
  ctx.strokeStyle = 'rgba(18, 20, 22, 0.65)';
  hctx.strokeStyle = '#1d1d1d';
  ctx.lineWidth = 3;
  hctx.lineWidth = 5;
  for (const pos of [0, 256]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
    hctx.beginPath();
    hctx.moveTo(pos, 0);
    hctx.lineTo(pos, 512);
    hctx.moveTo(0, pos);
    hctx.lineTo(512, pos);
    hctx.stroke();
  }

  // Dark motor-oil spills, dirt pools & dusty chalk patches
  for (let i = 0; i < 42; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 18 + rnd() * 64;
    const isOil = i % 3 === 0;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      isOil ? 'rgba(14, 14, 16, 0.56)' : rnd() > 0.5 ? 'rgba(126, 120, 108, 0.18)' : 'rgba(34, 32, 28, 0.3)'
    );
    g.addColorStop(1, 'rgba(34, 34, 34, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Concrete aggregate grit
  for (let i = 0; i < 8500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const dark = rnd() > 0.45;
    ctx.fillStyle = dark ? 'rgba(22,22,24,0.16)' : 'rgba(195,192,186,0.1)';
    ctx.fillRect(x, y, 2, 2);
    hctx.fillStyle = dark ? 'rgba(78,78,78,0.28)' : 'rgba(176,176,176,0.22)';
    hctx.fillRect(x, y, 2, 2);
  }

  // Jagged floor cracks
  ctx.strokeStyle = 'rgba(16, 17, 19, 0.72)';
  hctx.strokeStyle = '#181818';
  ctx.lineWidth = 2;
  hctx.lineWidth = 3;
  for (let cr = 0; cr < 9; cr++) {
    let cx = rnd() * 512;
    let cy = rnd() * 512;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rnd() - 0.5) * 65;
      cy += (rnd() - 0.5) * 65;
      ctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    ctx.stroke();
    hctx.stroke();
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.5) };
}

/**
 * Grimy cracked vintage terrazzo / linoleum tile floor (Grape St. Crips Villa & trap kitchens).
 */
function makeStainedTileFloorSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;
  hctx.fillStyle = '#222222';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 641;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const grid = 4;
  const tile = 512 / grid;
  ctx.fillStyle = '#38342e';
  ctx.fillRect(0, 0, 512, 512);
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const tx = gx * tile;
      const ty = gy * tile;
      const alt = (gx + gy) % 2 === 0;
      const base = alt ? 168 : 148;
      const v = base + Math.floor((rnd() - 0.5) * 18);
      ctx.fillStyle = `rgb(${v + 4},${v - 1},${v - 11})`;
      ctx.fillRect(tx + 3, ty + 3, tile - 6, tile - 6);
      hctx.fillStyle = '#b4b4b4';
      hctx.fillRect(tx + 3, ty + 3, tile - 6, tile - 6);

      // Chipped/missing corner tile on a few tiles
      if ((gx === 1 && gy === 2) || (gx === 3 && gy === 0)) {
        ctx.fillStyle = '#5c554c';
        ctx.beginPath();
        ctx.moveTo(tx + 3, ty + 3);
        ctx.lineTo(tx + 44, ty + 3);
        ctx.lineTo(tx + 3, ty + 38);
        ctx.closePath();
        ctx.fill();
        hctx.fillStyle = '#3c3c3c';
        hctx.fillRect(tx + 3, ty + 3, 30, 28);
      }
    }
  }

  // Dirty grime trails, scuff marks & dark spilled beverage/lean rings
  for (let i = 0; i < 36; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 16 + rnd() * 56;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(42, 35, 26, ${0.18 + rnd() * 0.24})`);
    g.addColorStop(1, 'rgba(42, 35, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(30,26,22,0.12)' : 'rgba(245,240,228,0.1)';
    ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
  }

  // Diagonal hairline cracks across worn tiles
  ctx.strokeStyle = 'rgba(36, 30, 24, 0.58)';
  hctx.strokeStyle = '#262626';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    let cx = rnd() * 512;
    let cy = rnd() * 512;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rnd() - 0.5) * 48;
      cy += (rnd() - 0.5) * 48;
      ctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    ctx.stroke();
    hctx.stroke();
  }

  return { color: c, normal: heightToNormalCanvas(h, 2.2) };
}

/**
 * Image 3: Smoky water-damaged plaster ceiling with brown leak rings, mold patches & cracks.
 */
function makeDirtyCeilingSet(): { color: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = 512;
  h.height = 512;
  const hctx = h.getContext('2d')!;

  ctx.fillStyle = '#4c4944';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 512, 512);

  let seed = 227;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Mottled smoky plaster & dark soot shadows
  for (let i = 0; i < 68; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const rad = 28 + rnd() * 88;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rnd() > 0.45 ? 'rgba(22, 20, 18, 0.3)' : 'rgba(108, 102, 92, 0.16)');
    g.addColorStop(1, 'rgba(60, 56, 50, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Brown roof-leak water rings
  for (let w = 0; w < 6; w++) {
    const wx = 70 + rnd() * 370;
    const wy = 70 + rnd() * 370;
    const wr = 32 + rnd() * 58;
    const wg = ctx.createRadialGradient(wx, wy, wr * 0.45, wx, wy, wr);
    wg.addColorStop(0, 'rgba(68, 52, 34, 0.16)');
    wg.addColorStop(0.75, 'rgba(54, 38, 22, 0.44)');
    wg.addColorStop(1, 'rgba(54, 38, 22, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Popcorn plaster grit & cracks
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const v = rnd() > 0.5 ? 200 : 30;
    ctx.fillStyle = `rgba(${v},${v},${v},0.06)`;
    ctx.fillRect(x, y, 2, 2);
    hctx.fillStyle = v === 200 ? '#a8a8a8' : '#585858';
    hctx.fillRect(x, y, 2, 2);
  }

  return { color: c, normal: heightToNormalCanvas(h, 1.7) };
}

/**
 * Gritty soot-stained Eastside projects brick exterior (inspired by alley Image `7fdc71c7` & Saints Row brick).
 */
function makeDirtyBrickExteriorSet(): {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const h = document.createElement('canvas');
  h.width = size;
  h.height = size;
  const hctx = h.getContext('2d')!;
  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#5f564d';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, size, size);

  let seed = 1091;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const bh = 20;
  const bw = 48;
  const palette = ['#7b4338', '#68362d', '#8a4e40', '#5b3028', '#733f34', '#4e2923', '#824b3e'];
  for (let row = 0; row < size / bh + 1; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < size / bw + 1; col++) {
      const bx = col * bw + off + 2.5;
      const by = row * bh + 2.5;
      ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
      ctx.fillRect(bx, by, bw - 4.5, bh - 4.5);
      // Crumbling chipped highlight/shadow edge
      ctx.fillStyle = 'rgba(255,230,210,0.08)';
      ctx.fillRect(bx, by, bw - 4.5, 2.5);
      ctx.fillStyle = 'rgba(18,10,8,0.28)';
      ctx.fillRect(bx, by + bh - 7, bw - 4.5, 2.5);

      const hv = 160 + Math.floor(rnd() * 62);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(bx, by, bw - 4.5, bh - 4.5);
    }
  }

  // Heavy soot darkening, damp alley streaks & greenish moss along base
  for (let i = 0; i < 38; i++) {
    const sx = rnd() * size;
    const sw = 10 + rnd() * 26;
    const sh = 90 + rnd() * 260;
    const g = ctx.createLinearGradient(sx, 0, sx, sh);
    g.addColorStop(0, 'rgba(18, 14, 12, 0.45)');
    g.addColorStop(1, 'rgba(18, 14, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, sh);
  }
  const baseGrime = ctx.createLinearGradient(0, 390, 0, size);
  baseGrime.addColorStop(0, 'rgba(26, 30, 18, 0)');
  baseGrime.addColorStop(1, 'rgba(24, 28, 16, 0.65)');
  ctx.fillStyle = baseGrime;
  ctx.fillRect(0, 390, size, 122);

  for (let i = 0; i < 24; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rad = 20 + rnd() * 52;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(18, 15, 13, 0.36)');
    g.addColorStop(1, 'rgba(18, 15, 13, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  return { color: c, normal: heightToNormalCanvas(h, 3.0), roughness: r };
}

/**
 * Image 3: Battered, dusty, stained vintage hallway runner / torn rug.
 */
function makeDirtyRugCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3a2d28';
  ctx.fillRect(0, 0, 256, 512);

  // Faded geometric rug border
  ctx.strokeStyle = '#6d5748';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 20, 220, 472);
  ctx.strokeStyle = '#8b6f56';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 34, 192, 444);

  // Worn pale bleached patches & dark dirt blotches (like Image 3 floor mat!)
  let seed = 313;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 44; i++) {
    const x = rnd() * 256;
    const y = rnd() * 512;
    const rad = 12 + rnd() * 38;
    const pale = rnd() > 0.55;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, pale ? 'rgba(176, 162, 140, 0.42)' : 'rgba(16, 13, 11, 0.52)');
    g.addColorStop(1, 'rgba(50, 42, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return c;
}

/**
 * Image 3 & 5: Transparent alpha decal of huge jagged torn drywall/wallpaper exposing dark moldy wooden studs!
 */
function makeWallDamageDecalCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Soft outer damp water stain halo around the torn hole
  const halo = ctx.createRadialGradient(256, 256, 80, 256, 256, 240);
  halo.addColorStop(0, 'rgba(54, 44, 28, 0.65)');
  halo.addColorStop(0.65, 'rgba(62, 50, 32, 0.28)');
  halo.addColorStop(1, 'rgba(62, 50, 32, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 512, 512);

  // Jagged torn hole shape
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(118, 62);
  ctx.lineTo(298, 44);
  ctx.lineTo(418, 134);
  ctx.lineTo(446, 294);
  ctx.lineTo(362, 442);
  ctx.lineTo(186, 466);
  ctx.lineTo(74, 344);
  ctx.lineTo(66, 178);
  ctx.closePath();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#b9b09a';
  ctx.stroke();
  ctx.clip();

  // Dark interior wall cavity
  ctx.fillStyle = '#2d261d';
  ctx.fillRect(40, 30, 440, 460);

  // Horizontal rotting wooden lath boards
  for (let y = 40; y < 480; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? '#443a2b' : '#231d16';
    ctx.fillRect(40, y, 440, 16);
  }
  // Exposed timber framing studs (vertical + diagonal brace, matching left wall of Image 3!)
  ctx.fillStyle = '#534532';
  ctx.fillRect(166, 30, 32, 460);
  ctx.fillRect(326, 30, 32, 460);
  ctx.fillRect(40, 232, 440, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(198, 30, 12, 460);
  ctx.fillRect(358, 30, 12, 460);

  // Dark mold & damp blotches across cavity
  let seed = 777;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 38; i++) {
    const mx = 70 + rnd() * 360;
    const my = 50 + rnd() * 400;
    const mr = 14 + rnd() * 38;
    const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
    mg.addColorStop(0, 'rgba(14, 11, 8, 0.78)');
    mg.addColorStop(1, 'rgba(14, 11, 8, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  }
  ctx.restore();
  return c;
}

/**
 * Transparent alpha floor dirt/oil/mud/spilled-drink puddle decal for organic grime placement.
 */
function makeFloorGrimeDecalCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  let seed = 991;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 14; i++) {
    const x = 68 + rnd() * 120;
    const y = 68 + rnd() * 120;
    const rad = 24 + rnd() * 54;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, 'rgba(18, 16, 13, 0.56)');
    g.addColorStop(0.55, 'rgba(30, 25, 19, 0.28)');
    g.addColorStop(1, 'rgba(30, 25, 19, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/**
 * Image 4: Corrugated metal roll-up garage door tagged with colorful wildstyle street graffiti.
 */
function makeGraffitiGarageDoorCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Weathered painted aluminum door base
  ctx.fillStyle = '#9ea4a8';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal corrugated steel slats
  for (let y = 0; y < 512; y += 16) {
    const g = ctx.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, 'rgba(255,255,255,0.18)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(0.85, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, 16);
  }

  // Wildstyle street graffiti throw-up (bold red/orange/yellow/cyan bubble letters + black outline + drips)
  ctx.save();
  ctx.translate(256, 275);
  ctx.rotate(-0.07);
  ctx.font = '900 132px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Drop shadow
  ctx.fillStyle = 'rgba(14, 16, 20, 0.85)';
  ctx.fillText('ZONE6', 10, 12);

  // Vibrant sunset fire fill gradient
  const grad = ctx.createLinearGradient(0, -70, 0, 70);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(0.45, '#f97316');
  grad.addColorStop(1, '#dc2626');
  ctx.fillStyle = grad;
  ctx.fillText('ZONE6', 0, 0);

  // Thick black outline + crisp white highlight sheen
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#111317';
  ctx.strokeText('ZONE6', 0, 0);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#f8fafc';
  ctx.strokeText('ZONE6', -4, -4);
  ctx.restore();

  // Secondary blue/cyan spray tags & drips
  ctx.save();
  ctx.font = 'italic 900 56px Impact, sans-serif';
  ctx.fillStyle = '#0ea5e9';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.strokeText('ATL', 98, 125);
  ctx.fillText('ATL', 98, 125);
  ctx.fillStyle = '#a855f7';
  ctx.strokeText('4L', 388, 412);
  ctx.fillText('4L', 388, 412);
  ctx.restore();

  // Paint drips & rust grime along bottom edge
  const rust = ctx.createLinearGradient(0, 435, 0, 512);
  rust.addColorStop(0, 'rgba(72, 46, 28, 0)');
  rust.addColorStop(1, 'rgba(64, 42, 26, 0.56)');
  ctx.fillStyle = rust;
  ctx.fillRect(0, 435, 512, 77);

  // Re-overlay subtle horizontal slat crease shadows so graffiti follows metal corrugation!
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y + 13, 512, 3);
  }

  return c;
}

/**
 * Image 6: Olive-drab steel NATO 7.62mm military ammo crate with worn yellow stencil typography.
 */
function makeAmmoCrateCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Matte olive drab painted steel
  ctx.fillStyle = '#3f4733';
  ctx.fillRect(0, 0, 512, 256);

  // Stamped horizontal stiffening ribs & lid seam
  ctx.fillStyle = '#2d3324';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = '#525c42';
  ctx.fillRect(0, 36, 512, 5);
  ctx.strokeStyle = '#262b1f';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 48, 492, 196);

  // Worn yellow military stencil text matching Image 6!
  ctx.fillStyle = '#d4b44a';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('200 CARTRIDGES', 36, 108);
  ctx.font = 'bold 38px "Courier New", monospace';
  ctx.fillText('7.62 MM  NATO', 36, 158);
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText('LINKED M80  ·  LOT LC-84', 36, 204);

  // Edge scratches & worn metallic chips
  let seed = 91;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(28,32,22,0.34)' : 'rgba(155,162,140,0.18)';
    ctx.fillRect(rnd() * 512, rnd() * 256, 2 + rnd() * 9, 1 + rnd() * 3);
  }

  return c;
}

/**
 * Image 6: Classic red-and-white checkered "PIZZA OVEN FRESH" cardboard box lid.
 */
function makePizzaBoxCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Warm off-white corrugated box base
  ctx.fillStyle = '#eee8dc';
  ctx.fillRect(0, 0, 512, 512);

  // Red-and-white checkered border band around perimeter (Image 6!)
  const sq = 32;
  for (let gx = 0; gx < 16; gx++) {
    for (let gy = 0; gy < 16; gy++) {
      if (gx === 0 || gx === 15 || gy === 0 || gy === 15) {
        if ((gx + gy) % 2 === 0) {
          ctx.fillStyle = '#c82822';
          ctx.fillRect(gx * sq, gy * sq, sq, sq);
        }
      }
    }
  }

  // Inner red emblem frame
  ctx.strokeStyle = '#c82822';
  ctx.lineWidth = 8;
  ctx.strokeRect(52, 52, 408, 408);

  // Bold classic pizzeria typography
  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText('PIZZA', 256, 152);

  ctx.fillStyle = '#1f6f3b';
  ctx.font = 'bold 34px "Arial Black", sans-serif';
  ctx.fillText('OVEN FRESH · HOT & READY', 256, 204);

  // Stylized pepperoni pizza circle graphic
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(256, 326, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 326, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  const peps: [number, number][] = [
    [-28, -24],
    [26, -26],
    [0, 2],
    [-34, 22],
    [32, 24],
    [2, -42],
    [-4, 42],
  ];
  for (const [px, py] of peps) {
    ctx.beginPath();
    ctx.arc(256 + px, 326 + py, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Slice lines
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  for (let a = 0; a < 4; a++) {
    const ang = (a * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(256 - Math.cos(ang) * 84, 326 - Math.sin(ang) * 84);
    ctx.lineTo(256 + Math.cos(ang) * 84, 326 + Math.sin(ang) * 84);
    ctx.stroke();
  }

  // Subtle authentic grease spot smudge
  const grease = ctx.createRadialGradient(340, 385, 6, 340, 385, 68);
  grease.addColorStop(0, 'rgba(130, 102, 54, 0.22)');
  grease.addColorStop(1, 'rgba(130, 102, 54, 0)');
  ctx.fillStyle = grease;
  ctx.fillRect(260, 310, 160, 150);

  return c;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const baseAsphalt = makeAsphaltSet(false);
  const aveAsphalt = makeAsphaltSet(true);
  const resRoadSet = makeResidentialRoadSet();
  const swSet = makeSidewalkSet();
  const brickSet = makeApartmentFacadeSet('brick_red');
  const stuccoSet = makeApartmentFacadeSet('stucco_blue');
  const neutralSet = makeApartmentFacadeSet('concrete_neutral');
  const fenceSet = makeWoodFenceSet();
  const fabricSet = makeFabricPbrSet();
  const metalSet = makeMetalPbrSet();
  const barkSet = makeBarkSet();
  const floorSet = makeInteriorFloorSet();

  const asphalt = finalizeTexture(baseAsphalt.color, maxAnisotropy, 12, 12, true);
  const asphaltBump = finalizeTexture(baseAsphalt.bump, maxAnisotropy, 12, 12, false);
  const asphaltNormal = finalizeTexture(baseAsphalt.normal, maxAnisotropy, 12, 12, false);
  const asphaltRoughness = finalizeTexture(baseAsphalt.roughness, maxAnisotropy, 12, 12, false);
  const avenueRoad = finalizeTexture(aveAsphalt.color, maxAnisotropy, 1, 14, true);
  const residentialRoad = finalizeTexture(resRoadSet.color, maxAnisotropy, 1, 18, true);
  const residentialRoadRoughness = finalizeTexture(resRoadSet.roughness, maxAnisotropy, 1, 18, false);

  const sidewalk = finalizeTexture(swSet.color, maxAnisotropy, 8, 8, true);
  const sidewalkBump = finalizeTexture(swSet.bump, maxAnisotropy, 8, 8, false);
  const sidewalkNormal = finalizeTexture(swSet.normal, maxAnisotropy, 8, 8, false);
  const sidewalkRoughness = finalizeTexture(swSet.roughness, maxAnisotropy, 8, 8, false);

  const brickEast = finalizeTexture(brickSet.color, maxAnisotropy, 3, 3, true);
  const brickBump = finalizeTexture(brickSet.bump, maxAnisotropy, 3, 3, false);
  const brickNormal = finalizeTexture(brickSet.normal, maxAnisotropy, 3, 3, false);
  const brickRoughness = finalizeTexture(brickSet.roughness, maxAnisotropy, 3, 3, false);
  const brickEmissive = finalizeTexture(brickSet.emissive, maxAnisotropy, 3, 3, true);

  const stuccoWest = finalizeTexture(stuccoSet.color, maxAnisotropy, 3, 3, true);
  const stuccoBump = finalizeTexture(stuccoSet.bump, maxAnisotropy, 3, 3, false);
  const stuccoNormal = finalizeTexture(stuccoSet.normal, maxAnisotropy, 3, 3, false);
  const stuccoRoughness = finalizeTexture(stuccoSet.roughness, maxAnisotropy, 3, 3, false);
  const stuccoEmissive = finalizeTexture(stuccoSet.emissive, maxAnisotropy, 3, 3, true);

  const neutralConcrete = finalizeTexture(neutralSet.color, maxAnisotropy, 3, 3, true);
  const concreteNormal = finalizeTexture(neutralSet.normal, maxAnisotropy, 3, 3, false);
  const concreteEmissive = finalizeTexture(neutralSet.emissive, maxAnisotropy, 3, 3, true);

  const skylineSet = makeSkylineTowerSet();
  const skylineTowerColor = finalizeTexture(skylineSet.color, maxAnisotropy, 1, 2, true);
  const skylineTowerEmissive = finalizeTexture(skylineSet.emissive, maxAnisotropy, 1, 2, true);

  const woodFence = finalizeTexture(fenceSet.color, maxAnisotropy, 4, 1, true);
  const woodFenceBump = finalizeTexture(fenceSet.bump, maxAnisotropy, 4, 1, false);
  const woodFenceNormal = finalizeTexture(fenceSet.normal, maxAnisotropy, 4, 1, false);
  const woodGrain = finalizeTexture(makeWoodGrainCanvas(), maxAnisotropy, 1, 1, true);

  const interiorFloor = finalizeTexture(floorSet.color, maxAnisotropy, 4, 4, true);
  const interiorFloorNormal = finalizeTexture(floorSet.normal, maxAnisotropy, 4, 4, false);

  const courtSurface = finalizeTexture(makeCourtCanvas(), maxAnisotropy, 1, 1, true);

  const chainLink = new THREE.CanvasTexture(makeChainLinkCanvas());
  chainLink.colorSpace = THREE.SRGBColorSpace;
  chainLink.wrapS = THREE.RepeatWrapping;
  chainLink.wrapT = THREE.RepeatWrapping;
  chainLink.repeat.set(8, 2);
  chainLink.anisotropy = maxAnisotropy;

  const contactShadow = new THREE.CanvasTexture(makeContactShadowCanvas());
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;
  contactShadow.generateMipmaps = false;
  contactShadow.minFilter = THREE.LinearFilter;
  contactShadow.magFilter = THREE.LinearFilter;

  const fabricBump = finalizeTexture(fabricSet.bump, maxAnisotropy, 3, 3, false);
  const fabricNormal = finalizeTexture(fabricSet.normal, maxAnisotropy, 3, 3, false);
  const fabricRoughness = finalizeTexture(fabricSet.roughness, maxAnisotropy, 3, 3, false);

  const metalBrushBump = finalizeTexture(metalSet.bump, maxAnisotropy, 2, 2, false);
  const metalNormal = finalizeTexture(metalSet.normal, maxAnisotropy, 2, 2, false);
  const metalRoughness = finalizeTexture(metalSet.roughness, maxAnisotropy, 2, 2, false);

  const skinNormal = finalizeTexture(makeSkinNormalCanvas(), maxAnisotropy, 4, 4, false);
  const tireNormal = finalizeTexture(makeTireNormalCanvas(), maxAnisotropy, 3, 6, false);

  const barkTex = finalizeTexture(barkSet.color, maxAnisotropy, 2, 4, true);
  const barkNormal = finalizeTexture(barkSet.normal, maxAnisotropy, 2, 4, false);

  const glowHalo = new THREE.CanvasTexture(makeGlowHaloCanvas());
  glowHalo.colorSpace = THREE.SRGBColorSpace;
  glowHalo.wrapS = THREE.ClampToEdgeWrapping;
  glowHalo.wrapT = THREE.ClampToEdgeWrapping;
  glowHalo.generateMipmaps = false;
  glowHalo.minFilter = THREE.LinearFilter;
  glowHalo.magFilter = THREE.LinearFilter;

  const smokePuff = new THREE.CanvasTexture(makeSmokePuffCanvas());
  smokePuff.colorSpace = THREE.SRGBColorSpace;
  smokePuff.wrapS = THREE.ClampToEdgeWrapping;
  smokePuff.wrapT = THREE.ClampToEdgeWrapping;
  smokePuff.generateMipmaps = false;
  smokePuff.minFilter = THREE.LinearFilter;
  smokePuff.magFilter = THREE.LinearFilter;

  const snowflake = new THREE.CanvasTexture(makeSnowflakeCanvas());
  snowflake.colorSpace = THREE.SRGBColorSpace;
  snowflake.wrapS = THREE.ClampToEdgeWrapping;
  snowflake.wrapT = THREE.ClampToEdgeWrapping;
  snowflake.generateMipmaps = false;
  snowflake.minFilter = THREE.LinearFilter;
  snowflake.magFilter = THREE.LinearFilter;

  const bloodSplatter = new THREE.CanvasTexture(makeBloodSplatterCanvas());
  bloodSplatter.colorSpace = THREE.SRGBColorSpace;
  bloodSplatter.wrapS = THREE.ClampToEdgeWrapping;
  bloodSplatter.wrapT = THREE.ClampToEdgeWrapping;
  bloodSplatter.generateMipmaps = false;
  bloodSplatter.minFilter = THREE.LinearFilter;
  bloodSplatter.magFilter = THREE.LinearFilter;

  const bloodMist = new THREE.CanvasTexture(makeBloodMistCanvas());
  bloodMist.colorSpace = THREE.SRGBColorSpace;
  bloodMist.wrapS = THREE.ClampToEdgeWrapping;
  bloodMist.wrapT = THREE.ClampToEdgeWrapping;
  bloodMist.generateMipmaps = false;
  bloodMist.minFilter = THREE.LinearFilter;
  bloodMist.magFilter = THREE.LinearFilter;

  const manholeTex = new THREE.CanvasTexture(makeManholeCanvas());
  manholeTex.colorSpace = THREE.SRGBColorSpace;
  manholeTex.anisotropy = maxAnisotropy;

  const busStopAd = finalizeTexture(makeBusStopAdCanvas(), maxAnisotropy, 1, 1, true);

  const streetSignPeachtree = finalizeTexture(makeStreetSignCanvas('PEACHTREE ST'), maxAnisotropy, 1, 1, true);
  const streetSignBouldercrest = finalizeTexture(makeStreetSignCanvas('BOULDERCREST RD'), maxAnisotropy, 1, 1, true);
  const streetSignBankhead = finalizeTexture(makeStreetSignCanvas('HOLLOWELL PKWY'), maxAnisotropy, 1, 1, true);
  const streetSignEdgewood = finalizeTexture(makeStreetSignCanvas('EDGEWOOD AVE'), maxAnisotropy, 1, 1, true);
  const streetSignOldNatl = finalizeTexture(makeStreetSignCanvas('OLD NATL HWY'), maxAnisotropy, 1, 1, true);

  const signEastBodega = finalizeTexture(
    makeSignCanvas('BOULDERCREST MART', 'COLD DRINKS · DELI · ZONE 6', '#1e0c0c', '#dc2626'),
    maxAnisotropy
  );
  const signCenterWings = finalizeTexture(
    makeSignCanvas('ATL WINGS & CUTZ', 'LEMON PEPPER · BARBERSHOP · OPEN LATE', '#1a1712', '#f59e0b'),
    maxAnisotropy
  );
  const signWestLiquor = finalizeTexture(
    makeSignCanvas('BANKHEAD 24H MART', 'GAS · LIQUOR · WESTSIDE 4PF', '#0d172e', '#3b82f6'),
    maxAnisotropy
  );
  const signHideoutEast = finalizeTexture(
    makeSignCanvas('ZONE 6 4L HQ', 'BOULDERCREST · MEMBERS ONLY', '#240909', '#ef4444'),
    maxAnisotropy
  );
  const signHideoutWest = finalizeTexture(
    makeSignCanvas('WESTSIDE 4PF HQ', 'BANKHEAD · STUDIO CRIB', '#0c1733', '#60a5fa'),
    maxAnisotropy
  );
  const signHideoutEdgewood = finalizeTexture(
    makeSignCanvas('YSL SLIME LOFT HQ', 'ZONE 3 · EDGEWOOD GREEN', '#072416', '#22c55e'),
    maxAnisotropy
  );
  const signHideoutOldNatl = finalizeTexture(
    makeSignCanvas('SOUTHSIDE 85S HQ', 'OLD NATL HWY · BUNKER', '#241e09', '#eab308'),
    maxAnisotropy
  );
  const muralEast = finalizeTexture(makeMuralCanvas('eastside'), maxAnisotropy);
  const muralWest = finalizeTexture(makeMuralCanvas('westend'), maxAnisotropy);
  const muralEdgewood = finalizeTexture(makeMuralCanvas('edgewood'), maxAnisotropy);
  const muralOldNatl = finalizeTexture(makeMuralCanvas('oldnatl'), maxAnisotropy);

  const shutterSet = makeShutterGraffitiSet();
  const shutterGraffiti = finalizeTexture(shutterSet.color, maxAnisotropy, 1, 1, true);
  const shutterNormal = finalizeTexture(shutterSet.normal, maxAnisotropy, 1, 1, false);

  const sidingSet = makeWoodSidingSet();
  const woodSiding = finalizeTexture(sidingSet.color, maxAnisotropy, 2, 2, true);
  const woodSidingNormal = finalizeTexture(sidingSet.normal, maxAnisotropy, 2, 2, false);

  const flameTex = new THREE.CanvasTexture(makeFlameCanvas());
  flameTex.colorSpace = THREE.SRGBColorSpace;
  flameTex.wrapS = THREE.ClampToEdgeWrapping;
  flameTex.wrapT = THREE.ClampToEdgeWrapping;
  flameTex.generateMipmaps = false;
  flameTex.minFilter = THREE.LinearFilter;
  flameTex.magFilter = THREE.LinearFilter;

  const streetGrate = finalizeTexture(makeStreetGrateCanvas(), maxAnisotropy, 1, 1, true);
  const grassSet = makeGrassTurfSet();
  const grassTurf = finalizeTexture(grassSet.color, maxAnisotropy, 4, 4, true);
  const grassNormal = finalizeTexture(grassSet.normal, maxAnisotropy, 4, 4, false);
  const stoneSet = makeStoneMasonrySet();
  const stoneMasonry = finalizeTexture(stoneSet.color, maxAnisotropy, 2, 2, true);
  const stoneMasonryNormal = finalizeTexture(stoneSet.normal, maxAnisotropy, 2, 2, false);

  const neonRoofBlue = finalizeTexture(
    makeRooftopNeonCanvas('PEACHTREE', 'PLAZA · HOTEL', '#e0faff', '#22d3ee'),
    maxAnisotropy,
    1,
    1,
    true
  );
  const neonRoofOrange = finalizeTexture(
    makeRooftopNeonCanvas('SOUTHSIDE 85S', 'OLD NATL · LOUNGE', '#fef9c3', '#eab308'),
    maxAnisotropy,
    1,
    1,
    true
  );
  const neonRoofPurple = finalizeTexture(
    makeRooftopNeonCanvas('BANKHEAD 4PF', 'WESTSIDE · CLUB', '#dbeafe', '#3b82f6'),
    maxAnisotropy,
    1,
    1,
    true
  );

  const bladeHotel = finalizeTexture(
    makeVerticalBladeSignCanvas('HOTEL', 'PEACHTREE', '#1a121b', '#f59e0b', '#fff5d6'),
    maxAnisotropy,
    1,
    1,
    true
  );
  const bladePawn = finalizeTexture(
    makeVerticalBladeSignCanvas('PAWN', 'CASH · GOLD', '#111a26', '#38bdf8', '#e0f7ff'),
    maxAnisotropy,
    1,
    1,
    true
  );
  const bladeLounge = finalizeTexture(
    makeVerticalBladeSignCanvas('LOUNGE', '24H BAR', '#200f28', '#c084fc', '#f7e8ff'),
    maxAnisotropy,
    1,
    1,
    true
  );
  const awningStripe = finalizeTexture(makeAwningStripeCanvas(), maxAnisotropy, 2, 1, true);

  const skyDusk = finalizeTexture(makeSkyCanvas('dusk'), maxAnisotropy, 1, 1, true);
  const skyMidnight = finalizeTexture(makeSkyCanvas('midnight'), maxAnisotropy, 1, 1, true);
  const skyOvercast = finalizeTexture(makeSkyCanvas('overcast'), maxAnisotropy, 1, 1, true);
  const dripCapTex = finalizeTexture(makeDripCapCanvas(), maxAnisotropy, 1, 1, true);
  const backpackTextures: Record<GangId, THREE.CanvasTexture> = {
    westend: finalizeTexture(makeBackpackCanvas('westend'), maxAnisotropy, 1, 1, true),
    eastside: finalizeTexture(makeBackpackCanvas('eastside'), maxAnisotropy, 1, 1, true),
    edgewood: finalizeTexture(makeBackpackCanvas('edgewood'), maxAnisotropy, 1, 1, true),
    oldnatl: finalizeTexture(makeBackpackCanvas('oldnatl'), maxAnisotropy, 1, 1, true),
  };
  const backpackTex = backpackTextures.westend;

  const all = [
    asphalt,
    asphaltBump,
    asphaltNormal,
    asphaltRoughness,
    avenueRoad,
    residentialRoad,
    residentialRoadRoughness,
    sidewalk,
    sidewalkBump,
    sidewalkNormal,
    sidewalkRoughness,
    brickEast,
    brickBump,
    brickNormal,
    brickRoughness,
    brickEmissive,
    stuccoWest,
    stuccoBump,
    stuccoNormal,
    stuccoRoughness,
    stuccoEmissive,
    neutralConcrete,
    concreteNormal,
    concreteEmissive,
    skylineTowerColor,
    skylineTowerEmissive,
    woodFence,
    woodFenceBump,
    woodFenceNormal,
    woodGrain,
    interiorFloor,
    interiorFloorNormal,
    courtSurface,
    chainLink,
    contactShadow,
    fabricBump,
    fabricNormal,
    fabricRoughness,
    metalBrushBump,
    metalNormal,
    metalRoughness,
    skinNormal,
    tireNormal,
    barkTex,
    barkNormal,
    glowHalo,
    smokePuff,
    snowflake,
    bloodSplatter,
    bloodMist,
    manholeTex,
    busStopAd,
    streetSignPeachtree,
    streetSignBouldercrest,
    streetSignBankhead,
    streetSignEdgewood,
    streetSignOldNatl,
    signEastBodega,
    signCenterWings,
    signWestLiquor,
    signHideoutEast,
    signHideoutWest,
    signHideoutEdgewood,
    signHideoutOldNatl,
    muralEast,
    muralWest,
    muralEdgewood,
    muralOldNatl,
    shutterGraffiti,
    shutterNormal,
    woodSiding,
    woodSidingNormal,
    flameTex,
    streetGrate,
    grassTurf,
    grassNormal,
    stoneMasonry,
    stoneMasonryNormal,
    neonRoofBlue,
    neonRoofOrange,
    neonRoofPurple,
    bladeHotel,
    bladePawn,
    bladeLounge,
    awningStripe,
    skyDusk,
    skyMidnight,
    skyOvercast,
    dripCapTex,
    backpackTextures.westend,
    backpackTextures.eastside,
    backpackTextures.edgewood,
    backpackTextures.oldnatl,
  ];

  const billboardZone6 = finalizeTexture(makeBillboardCanvas('zone6'), maxAnisotropy, 1, 1, true);
  const billboardMusic = finalizeTexture(makeBillboardCanvas('music'), maxAnisotropy, 1, 1, true);
  const gasStationCanopy = finalizeTexture(makeGasCanopyCanvas(), maxAnisotropy, 1, 1, true);
  const highwayGantrySign = finalizeTexture(makeHighwayGantryCanvas(), maxAnisotropy, 1, 1, true);
  const courtMuralBanner = finalizeTexture(makeCourtBannerCanvas(), maxAnisotropy, 1, 1, true);
  const archSignZone6 = finalizeTexture(makeZone6ArchSignCanvas(), maxAnisotropy, 1, 1, true);
  const muralAtlHero = finalizeTexture(makeAtlHeroMuralCanvas(), maxAnisotropy, 1, 1, true);
  const roadArrowTex = finalizeTexture(makeRoadArrowCanvas(), maxAnisotropy, 1, 1, true);

  // AAA Reference Turf & Walkable Trap House Interior Textures (Images 3, 4, 5, 6 + gritty alley/projects)
  const vintageWallSet = makeVintageWallpaperSet();
  const vintageWallpaper = finalizeTexture(vintageWallSet.color, maxAnisotropy, 3, 1, true);
  const vintageWallpaperNormal = finalizeTexture(vintageWallSet.normal, maxAnisotropy, 3, 1, false);
  const woodPlanksSet = makeWeatheredWoodPlanksSet();
  const weatheredWoodPlanks = finalizeTexture(woodPlanksSet.color, maxAnisotropy, 4, 4, true);
  const weatheredWoodPlanksNormal = finalizeTexture(woodPlanksSet.normal, maxAnisotropy, 4, 4, false);
  const weatheredWoodPlanksRoughness = finalizeTexture(woodPlanksSet.roughness, maxAnisotropy, 4, 4, false);
  const bungalowStuccoSet = makeBungalowStuccoSet();
  const bungalowStucco = finalizeTexture(bungalowStuccoSet.color, maxAnisotropy, 2, 1, true);
  const bungalowStuccoNormal = finalizeTexture(bungalowStuccoSet.normal, maxAnisotropy, 2, 1, false);
  const cinderBlockSet = makeCinderBlockWallSet();
  const cinderBlockWall = finalizeTexture(cinderBlockSet.color, maxAnisotropy, 2, 1, true);
  const cinderBlockNormal = finalizeTexture(cinderBlockSet.normal, maxAnisotropy, 2, 1, false);
  const dirtyPlasterSet = makeDirtyPlasterWallSet();
  const dirtyPlasterWall = finalizeTexture(dirtyPlasterSet.color, maxAnisotropy, 3, 1, true);
  const dirtyPlasterNormal = finalizeTexture(dirtyPlasterSet.normal, maxAnisotropy, 3, 1, false);
  const grimyIndSet = makeGrimyIndustrialWallSet();
  const grimyIndustrialWall = finalizeTexture(grimyIndSet.color, maxAnisotropy, 3, 1, true);
  const grimyIndustrialNormal = finalizeTexture(grimyIndSet.normal, maxAnisotropy, 3, 1, false);
  const grimyFloorSet = makeGrimyConcreteFloorSet();
  const grimyConcreteFloor = finalizeTexture(grimyFloorSet.color, maxAnisotropy, 4, 4, true);
  const grimyConcreteFloorNormal = finalizeTexture(grimyFloorSet.normal, maxAnisotropy, 4, 4, false);
  const stainedTileSet = makeStainedTileFloorSet();
  const stainedTileFloor = finalizeTexture(stainedTileSet.color, maxAnisotropy, 5, 5, true);
  const stainedTileFloorNormal = finalizeTexture(stainedTileSet.normal, maxAnisotropy, 5, 5, false);
  const dirtyCeilSet = makeDirtyCeilingSet();
  const dirtyCeilingTex = finalizeTexture(dirtyCeilSet.color, maxAnisotropy, 3, 3, true);
  const dirtyCeilingNormal = finalizeTexture(dirtyCeilSet.normal, maxAnisotropy, 3, 3, false);
  const dirtyBrickSet = makeDirtyBrickExteriorSet();
  const dirtyBrickExterior = finalizeTexture(dirtyBrickSet.color, maxAnisotropy, 3, 2, true);
  const dirtyBrickExteriorNormal = finalizeTexture(dirtyBrickSet.normal, maxAnisotropy, 3, 2, false);
  const dirtyBrickExteriorRoughness = finalizeTexture(dirtyBrickSet.roughness, maxAnisotropy, 3, 2, false);
  const dirtyRugTex = finalizeTexture(makeDirtyRugCanvas(), maxAnisotropy, 1, 1, true);
  const wallDamageDecalTex = new THREE.CanvasTexture(makeWallDamageDecalCanvas());
  wallDamageDecalTex.colorSpace = THREE.SRGBColorSpace;
  wallDamageDecalTex.anisotropy = maxAnisotropy;
  const floorGrimeDecalTex = new THREE.CanvasTexture(makeFloorGrimeDecalCanvas());
  floorGrimeDecalTex.colorSpace = THREE.SRGBColorSpace;
  floorGrimeDecalTex.anisotropy = maxAnisotropy;
  const graffitiGarageDoor = finalizeTexture(makeGraffitiGarageDoorCanvas(), maxAnisotropy, 1, 1, true);
  const ammoCrateTex = finalizeTexture(makeAmmoCrateCanvas(), maxAnisotropy, 1, 1, true);
  const pizzaBoxTex = finalizeTexture(makePizzaBoxCanvas(), maxAnisotropy, 1, 1, true);

  // Procedural Atlanta Zone 6 Tactical Turf Warboard (inspired by Saints Row 2 turf map layout — 100% custom Atlanta map!)
  const makeTacticalWarboardCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const g = c.getContext('2d')!;
    // Dark weathered tactical blueprint paper over cork backing
    g.fillStyle = '#151a22';
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = 'rgba(148,163,184,0.12)';
    g.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 384);
      g.stroke();
    }
    for (let y = 0; y <= 384; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    // 4 Gang District Territory Contours (Zone 6 Red, 4PF Royal Blue, YSL Green, Southside Gold)
    const zones: { x: number; y: number; w: number; h: number; fill: string; stroke: string; name: string }[] = [
      { x: 34, y: 122, w: 145, h: 136, fill: 'rgba(220,38,38,0.22)', stroke: '#ef4444', name: 'ZONE 6 4L' },
      { x: 332, y: 122, w: 145, h: 136, fill: 'rgba(37,99,235,0.24)', stroke: '#3b82f6', name: 'WESTSIDE 4PF' },
      { x: 184, y: 26, w: 144, h: 98, fill: 'rgba(22,163,74,0.22)', stroke: '#22c55e', name: 'YSL SLIME' },
      { x: 184, y: 262, w: 144, h: 98, fill: 'rgba(234,179,8,0.24)', stroke: '#eab308', name: 'SOUTHSIDE 85S' },
    ];
    for (const z of zones) {
      g.fillStyle = z.fill;
      g.fillRect(z.x, z.y, z.w, z.h);
      g.strokeStyle = z.stroke;
      g.lineWidth = 2.4;
      g.strokeRect(z.x, z.y, z.w, z.h);
    }
    // Major Atlanta Road Grid (Peachtree N-S, Bankhead/Bouldercrest E-W, Side Corridors)
    g.strokeStyle = '#334155';
    g.lineWidth = 10;
    for (const rx of [96, 176, 256, 336, 416]) {
      g.beginPath();
      g.moveTo(rx, 16);
      g.lineTo(rx, 368);
      g.stroke();
    }
    for (const rz of [96, 192, 288]) {
      g.beginPath();
      g.moveTo(20, rz);
      g.lineTo(492, rz);
      g.stroke();
    }
    // Centerline markings
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 1.2;
    g.setLineDash([8, 6]);
    g.beginPath();
    g.moveTo(256, 18);
    g.lineTo(256, 366);
    g.moveTo(22, 192);
    g.lineTo(490, 192);
    g.stroke();
    g.setLineDash([]);
    // Red recon yarn lines connecting hideouts to Peachtree Crossroad
    const pins: { x: number; y: number; color: string }[] = [
      { x: 96, y: 170, color: '#ef4444' },
      { x: 416, y: 170, color: '#3b82f6' },
      { x: 256, y: 72, color: '#22c55e' },
      { x: 256, y: 312, color: '#eab308' },
      { x: 256, y: 192, color: '#f8fafc' },
    ];
    g.strokeStyle = 'rgba(239,68,68,0.75)';
    g.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(pins[i].x, pins[i].y);
      g.lineTo(pins[4].x, pins[4].y);
      g.stroke();
    }
    // District labels & Enterable / Train Station legend
    g.font = 'bold 13px monospace';
    g.fillStyle = '#e2e8f0';
    g.fillText('ATLANTA ZONE 6 · TURF RECON', 18, 22);
    g.font = 'bold 11px monospace';
    for (const z of zones) {
      g.fillStyle = '#f8fafc';
      g.fillText(z.name, z.x + 8, z.y + 18);
    }
    // Legend bottom-left
    const legendItems: [string, string][] = [
      ['#e879f9', 'HIDEOUT HQ'],
      ['#facc15', 'ARMORY / SHOP'],
      ['#22c55e', 'MARTA RAIL'],
    ];
    legendItems.forEach(([col, txt], idx) => {
      const ly = 326 + idx * 17;
      g.fillStyle = col;
      g.beginPath();
      g.arc(28, ly - 4, 4.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#cbd5e1';
      g.font = 'bold 10px monospace';
      g.fillText(txt, 38, ly);
    });
    for (const p of pins) {
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, 6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#090b10';
      g.lineWidth = 1.5;
      g.stroke();
    }
    return c;
  };

  // Procedural Dark Corrugated Alley Shutter w/ Crowned Skull & "STREET GANG" Graffiti (inspired by image_7fdc71c7.png)
  const makeCrownedSkullShutterCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d')!;
    // Rusted dark corrugated steel slats
    g.fillStyle = '#1b1817';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 20) {
      g.fillStyle = '#25211f';
      g.fillRect(0, y, 512, 11);
      g.fillStyle = '#100e0d';
      g.fillRect(0, y + 11, 512, 4);
      g.fillStyle = 'rgba(120,62,28,0.16)';
      g.fillRect((y * 19) % 340, y + 2, 140, 8);
    }
    // Hand-sprayed chalk-bone Crown above Skull
    g.save();
    g.strokeStyle = 'rgba(226,214,192,0.78)';
    g.lineWidth = 7;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(184, 152);
    g.lineTo(170, 96);
    g.lineTo(220, 128);
    g.lineTo(256, 78);
    g.lineTo(292, 128);
    g.lineTo(342, 96);
    g.lineTo(328, 152);
    g.closePath();
    g.stroke();
    // Stylized Spray-Painted Skull Cranium
    g.fillStyle = 'rgba(214,202,180,0.68)';
    g.beginPath();
    g.ellipse(256, 232, 74, 68, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(212, 276, 88, 44);
    // Dark hollowed eye sockets + nasal cavity + teeth slots
    g.fillStyle = '#141110';
    g.beginPath();
    g.ellipse(228, 236, 20, 17, -0.15, 0, Math.PI * 2);
    g.ellipse(284, 236, 20, 17, 0.15, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(256, 250);
    g.lineTo(244, 274);
    g.lineTo(268, 274);
    g.closePath();
    g.fill();
    for (let tx = 222; tx <= 290; tx += 17) {
      g.fillRect(tx, 294, 5, 26);
    }
    // Stenciled "ZONE 6 · STREET" spray tag below skull
    g.fillStyle = 'rgba(232,186,98,0.62)';
    g.font = 'bold 42px Impact, sans-serif';
    g.textAlign = 'center';
    g.fillText('STREET GANG', 256, 392);
    g.fillStyle = 'rgba(214,202,180,0.45)';
    g.font = 'bold 26px Impact, sans-serif';
    g.fillText('ZONE 6 · ATL', 256, 434);
    // Grime & spray paint drips
    for (let d = 0; d < 28; d++) {
      g.fillStyle = 'rgba(15,12,10,0.34)';
      g.fillRect((d * 47) % 490, (d * 61) % 440, 14 + (d % 5) * 9, 44);
    }
    g.restore();
    return c;
  };

  const tacticalWarboardTex = finalizeTexture(makeTacticalWarboardCanvas(), maxAnisotropy, 1, 1, true);
  const crownedSkullShutterTex = finalizeTexture(makeCrownedSkullShutterCanvas(), maxAnisotropy, 1, 1, true);

  all.push(
    billboardZone6,
    billboardMusic,
    gasStationCanopy,
    highwayGantrySign,
    courtMuralBanner,
    archSignZone6,
    muralAtlHero,
    roadArrowTex,
    vintageWallpaper,
    vintageWallpaperNormal,
    weatheredWoodPlanks,
    weatheredWoodPlanksNormal,
    weatheredWoodPlanksRoughness,
    bungalowStucco,
    bungalowStuccoNormal,
    cinderBlockWall,
    cinderBlockNormal,
    dirtyPlasterWall,
    dirtyPlasterNormal,
    grimyIndustrialWall,
    grimyIndustrialNormal,
    grimyConcreteFloor,
    grimyConcreteFloorNormal,
    stainedTileFloor,
    stainedTileFloorNormal,
    dirtyCeilingTex,
    dirtyCeilingNormal,
    dirtyBrickExterior,
    dirtyBrickExteriorNormal,
    dirtyBrickExteriorRoughness,
    dirtyRugTex,
    wallDamageDecalTex,
    floorGrimeDecalTex,
    graffitiGarageDoor,
    ammoCrateTex,
    pizzaBoxTex,
    tacticalWarboardTex,
    crownedSkullShutterTex
  );

  return {
    asphalt,
    asphaltBump,
    asphaltNormal,
    asphaltRoughness,
    avenueRoad,
    residentialRoad,
    residentialRoadRoughness,
    sidewalk,
    sidewalkBump,
    sidewalkNormal,
    sidewalkRoughness,
    brickEast,
    brickBump,
    brickNormal,
    brickRoughness,
    brickEmissive,
    stuccoWest,
    stuccoBump,
    stuccoNormal,
    stuccoRoughness,
    stuccoEmissive,
    neutralConcrete,
    concreteNormal,
    concreteEmissive,
    skylineTowerColor,
    skylineTowerEmissive,
    woodFence,
    woodFenceBump,
    woodFenceNormal,
    woodGrain,
    interiorFloor,
    interiorFloorNormal,
    courtSurface,
    chainLink,
    contactShadow,
    fabricBump,
    fabricNormal,
    fabricRoughness,
    metalBrushBump,
    metalNormal,
    metalRoughness,
    skinNormal,
    tireNormal,
    barkTex,
    barkNormal,
    glowHalo,
    smokePuff,
    snowflake,
    bloodSplatter,
    bloodMist,
    manholeTex,
    busStopAd,
    streetSignPeachtree,
    streetSignBouldercrest,
    streetSignBankhead,
    streetSignEdgewood,
    streetSignOldNatl,
    signEastBodega,
    signCenterWings,
    signWestLiquor,
    signHideoutEast,
    signHideoutWest,
    signHideoutEdgewood,
    signHideoutOldNatl,
    muralEast,
    muralWest,
    muralEdgewood,
    muralOldNatl,
    shutterGraffiti,
    shutterNormal,
    woodSiding,
    woodSidingNormal,
    flameTex,
    streetGrate,
    grassTurf,
    grassNormal,
    stoneMasonry,
    stoneMasonryNormal,
    neonRoofBlue,
    neonRoofOrange,
    neonRoofPurple,
    bladeHotel,
    bladePawn,
    bladeLounge,
    awningStripe,
    skyDusk,
    skyMidnight,
    skyOvercast,
    dripCapTex,
    backpackTex,
    backpackTextures,
    billboardZone6,
    billboardMusic,
    gasStationCanopy,
    highwayGantrySign,
    courtMuralBanner,
    archSignZone6,
    muralAtlHero,
    roadArrowTex,
    vintageWallpaper,
    vintageWallpaperNormal,
    weatheredWoodPlanks,
    weatheredWoodPlanksNormal,
    weatheredWoodPlanksRoughness,
    bungalowStucco,
    bungalowStuccoNormal,
    cinderBlockWall,
    cinderBlockNormal,
    dirtyPlasterWall,
    dirtyPlasterNormal,
    grimyIndustrialWall,
    grimyIndustrialNormal,
    grimyConcreteFloor,
    grimyConcreteFloorNormal,
    stainedTileFloor,
    stainedTileFloorNormal,
    dirtyCeilingTex,
    dirtyCeilingNormal,
    dirtyBrickExterior,
    dirtyBrickExteriorNormal,
    dirtyBrickExteriorRoughness,
    dirtyRugTex,
    wallDamageDecalTex,
    floorGrimeDecalTex,
    graffitiGarageDoor,
    ammoCrateTex,
    pizzaBoxTex,
    tacticalWarboardTex,
    crownedSkullShutterTex,
    disposeAll: () => all.forEach((t) => t.dispose()),
  };
}
