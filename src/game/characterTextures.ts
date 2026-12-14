import * as THREE from 'three';

/**
 * Cached AAA 1024x1024 procedural character textures:
 * - High-definition anatomical face skin maps (vascular cheek/nose blush, orbital AO,
 *   multi-stroke feathered eyebrows, eyelids + lash lines + caruncles, vertical lip creases,
 *   barbershop temple skin-fade, hair-stroke facial hair & dermal street ink)
 * - Photorealistic radial-fiber human eye iris textures (limbal ring + fibrous stroma + pupil)
 * - Black-and-grey realism arm/neck tattoo sleeves
 * - 1024x1024 heavyweight streetwear fabrics (rhinestone-studded hoodie, distressed whiskered denim,
 *   graphic cotton tee, chenille varsity bomber, ribbed tank, quilted leather & striped piqué polo)
 */

const _faceCache = new Map<string, THREE.CanvasTexture>();
const _irisCache = new Map<number, THREE.CanvasTexture>();
const _tattooCache = new Map<string, THREE.CanvasTexture>();
const _garmentCache = new Map<string, THREE.CanvasTexture>();

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function rgbCss(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a >= 1 ? `rgb(${cr},${cg},${cb})` : `rgba(${cr},${cg},${cb},${a})`;
}

/** Deterministic PRNG so cached textures never jitter across reloads */
function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/**
 * Generates a photorealistic 256x256 human eye iris CanvasTexture with dark limbal ring,
 * 72 radial iris stroma fibers, warm collarette ring, and deep black pupil.
 */
export function getEyeIrisTexture(irisHex: number): THREE.CanvasTexture {
  const existing = _irisCache.get(irisHex);
  if (existing) return existing;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const [ir, ig, ib] = hexToRgb(irisHex);
  const rand = seededRand(irisHex ^ 0x91e7);

  // Dark outer limbal ring base
  ctx.fillStyle = rgbCss(ir * 0.3, ig * 0.28, ib * 0.26);
  ctx.fillRect(0, 0, size, size);

  // Radial iris body gradient
  const baseGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.48);
  baseGrad.addColorStop(0.0, rgbCss(ir * 1.65 + 30, ig * 1.45 + 18, ib * 1.15, 1));
  baseGrad.addColorStop(0.42, rgbCss(ir * 1.25 + 12, ig * 1.15 + 8, ib * 1.05, 1));
  baseGrad.addColorStop(0.8, rgbCss(ir * 0.72, ig * 0.68, ib * 0.64, 1));
  baseGrad.addColorStop(1.0, rgbCss(ir * 0.24, ig * 0.22, ib * 0.2, 1));
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // 72 radial fibrous iris stroma strands
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2 + (rand() - 0.5) * 0.04;
    const bright = rand() > 0.45;
    ctx.strokeStyle = bright
      ? rgbCss(ir * 1.9 + 45, ig * 1.65 + 28, ib * 1.25 + 12, 0.34 + rand() * 0.26)
      : rgbCss(ir * 0.32, ig * 0.28, ib * 0.24, 0.42);
    ctx.lineWidth = 1.4 + rand() * 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.lineTo(cx + Math.cos(a) * (102 + rand() * 16), cy + Math.sin(a) * (102 + rand() * 16));
    ctx.stroke();
  }

  // Deep velvety black pupil
  const pupilGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 46);
  pupilGrad.addColorStop(0.0, '#040406');
  pupilGrad.addColorStop(0.84, '#07070a');
  pupilGrad.addColorStop(1.0, 'rgba(6,6,10,0)');
  ctx.fillStyle = pupilGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _irisCache.set(irisHex, tex);
  return tex;
}

/**
 * Generates a 1024x1024 photorealistic anatomical face albedo CanvasTexture mapped to
 * CHAR_GEOS.headMale / headFemale where u = 0.50 is exact front centerline (-Z)
 * and v = 0..1 runs from chin to crown.
 */
export function getCharacterFaceTexture(opts: {
  skinHex: number;
  hairHex: number;
  isFemale: boolean;
  facialHair: 'none' | 'stubble' | 'goatee' | 'beard';
  faceTattoos?: 'none' | 'script_cheek' | 'brow_cross' | 'atl_ink';
}): THREE.CanvasTexture {
  const tat = opts.faceTattoos ?? 'none';
  const key = `${opts.skinHex}_${opts.hairHex}_${opts.isFemale ? 'f' : 'm'}_${opts.facialHair}_${tat}`;
  const existing = _faceCache.get(key);
  if (existing) return existing;

  const size = 1024;
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2); // Render at crisp 2x retina precision in normalized 512x512 UV space!
  const rand = seededRand(opts.skinHex ^ opts.hairHex ^ (opts.isFemale ? 77 : 31));

  const [sr, sg, sb] = hexToRgb(opts.skinHex);
  const [hr, hg, hb] = hexToRgb(opts.hairHex);
  const cx = w * 0.5;

  // 1. Base warm skin tone with realistic tri-zone facial color temperature (forehead golden, mid-face rosy, jaw cooler)
  ctx.fillStyle = rgbCss(sr, sg, sb);
  ctx.fillRect(0, 0, w, h);

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, rgbCss(sr * 0.85, sg * 0.82, sb * 0.8, 0.45));
  vGrad.addColorStop(0.28, rgbCss(sr * 1.09, sg * 1.03, sb * 0.94, 0.3));
  vGrad.addColorStop(0.55, rgbCss(sr * 1.07, sg * 0.96, sb * 0.92, 0.2));
  vGrad.addColorStop(0.78, rgbCss(sr * 0.93, sg * 0.9, sb * 0.89, 0.25));
  vGrad.addColorStop(1.0, rgbCss(sr * 0.62, sg * 0.56, sb * 0.54, 0.62));
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient occlusion under jaw & around sides of head
  for (const dir of [-1, 1]) {
    const sideAo = ctx.createLinearGradient(cx + dir * 75, 0, cx + dir * 210, 0);
    sideAo.addColorStop(0, 'rgba(0,0,0,0)');
    sideAo.addColorStop(1, rgbCss(sr * 0.55, sg * 0.48, sb * 0.45, 0.34));
    ctx.fillStyle = sideAo;
    ctx.fillRect(dir < 0 ? 0 : cx + 75, 160, 185, 340);
  }

  // Crisp barbershop tapered scalp & temple skin-fade
  const scalpGrad = ctx.createLinearGradient(0, 0, 0, 174);
  scalpGrad.addColorStop(0.0, rgbCss(hr, hg, hb, 0.94));
  scalpGrad.addColorStop(0.64, rgbCss(hr, hg, hb, 0.72));
  scalpGrad.addColorStop(0.84, rgbCss(hr, hg, hb, 0.22));
  scalpGrad.addColorStop(1.0, rgbCss(hr, hg, hb, 0));
  ctx.fillStyle = scalpGrad;
  ctx.fillRect(0, 0, w, 174);

  // Clean forehead hairline edge-up lineup
  ctx.fillStyle = rgbCss(sr * 1.04, sg * 0.99, sb * 0.94, 0.96);
  ctx.beginPath();
  ctx.roundRect(cx - 56, 134, 112, 54, 15);
  ctx.fill();

  // Stippled temple skin-fade micro-hairs for authentic ATL taper
  if (!opts.isFemale) {
    for (let i = 0; i < 650; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const fx = cx + side * (56 + rand() * 34);
      const fy = 148 + rand() * 72;
      const fadeAlpha = Math.max(0, 1 - (fy - 148) / 72) * 0.36;
      ctx.fillStyle = rgbCss(hr, hg, hb, fadeAlpha);
      ctx.fillRect(fx, fy, 1.1, 1.6);
    }
  }

  // 2. High-frequency organic dermal pore, micro-freckle & melanin mottling (kills flat CGI look!)
  for (let i = 0; i < 11000; i++) {
    const px = rand() * w;
    const py = 126 + rand() * (h - 134);
    const bright = rand() > 0.52;
    ctx.fillStyle = bright
      ? rgbCss(sr + 16, sg + 12, sb + 9, 0.068)
      : rgbCss(sr - 22, sg - 19, sb - 16, 0.082);
    const sz = rand() > 0.75 ? 1.8 : 1.0;
    ctx.fillRect(px, py, sz, sz);
  }

  // 3. Subsurface cheek/zygomatic warmth, buccal contour shadow & subtle nasolabial folds
  for (const dir of [-1, 1]) {
    // Rosy vascular cheek flush
    const cheekGrad = ctx.createRadialGradient(cx + dir * 48, 286, 4, cx + dir * 48, 286, 46);
    cheekGrad.addColorStop(0, rgbCss(sr + 30, sg - 5, sb - 10, opts.isFemale ? 0.32 : 0.18));
    cheekGrad.addColorStop(1, rgbCss(sr, sg, sb, 0));
    ctx.fillStyle = cheekGrad;
    ctx.beginPath();
    ctx.arc(cx + dir * 48, 286, 46, 0, Math.PI * 2);
    ctx.fill();

    // High zygomatic cheekbone specular lift
    const boneGrad = ctx.createRadialGradient(cx + dir * 56, 264, 2, cx + dir * 56, 264, 28);
    boneGrad.addColorStop(0, rgbCss(sr + 32, sg + 25, sb + 19, 0.2));
    boneGrad.addColorStop(1, rgbCss(sr, sg, sb, 0));
    ctx.fillStyle = boneGrad;
    ctx.beginPath();
    ctx.arc(cx + dir * 56, 264, 28, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted buccal hollow shadow beneath cheekbone for sharp model bone structure
    const buccalShadow = ctx.createRadialGradient(cx + dir * 54, 318, 3, cx + dir * 54, 318, 28);
    buccalShadow.addColorStop(0, rgbCss(sr * 0.68, sg * 0.6, sb * 0.56, 0.22));
    buccalShadow.addColorStop(1, rgbCss(sr, sg, sb, 0));
    ctx.fillStyle = buccalShadow;
    ctx.beginPath();
    ctx.arc(cx + dir * 54, 318, 28, 0, Math.PI * 2);
    ctx.fill();

    // Natural nasolabial crease shadow
    ctx.strokeStyle = rgbCss(sr * 0.62, sg * 0.54, sb * 0.5, 0.26);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + dir * 16, 288);
    ctx.quadraticCurveTo(cx + dir * 30, 310, cx + dir * 26, 336);
    ctx.stroke();
  }

  // 4. Orbital eye-socket AO, detailed upper/lower eyelids, pink tear caruncle, multi-stroke lashes & hair-by-hair brows
  const eyeY = 244;
  const eyeOffX = 26.0;
  for (const dir of [-1, 1]) {
    const ex = cx + dir * eyeOffX;

    // Deep orbital cavity AO + subtle tear-trough shading
    const ao = ctx.createRadialGradient(ex, eyeY + 2, 3, ex, eyeY + 2, 26);
    ao.addColorStop(0, rgbCss(sr * 0.42, sg * 0.34, sb * 0.33, 0.65));
    ao.addColorStop(0.58, rgbCss(sr * 0.68, sg * 0.59, sb * 0.56, 0.3));
    ao.addColorStop(1, rgbCss(sr, sg, sb, 0));
    ctx.fillStyle = ao;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 2, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle lid fold highlight below brow bone
    const browBoneLift = ctx.createRadialGradient(ex + dir * 4, eyeY - 12, 1, ex + dir * 4, eyeY - 12, 14);
    browBoneLift.addColorStop(0, rgbCss(sr + 24, sg + 20, sb + 16, 0.18));
    browBoneLift.addColorStop(1, rgbCss(sr, sg, sb, 0));
    ctx.fillStyle = browBoneLift;
    ctx.beginPath();
    ctx.arc(ex + dir * 4, eyeY - 12, 14, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid crease fold line
    ctx.strokeStyle = rgbCss(sr * 0.38, sg * 0.29, sb * 0.26, 0.66);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ex - 15 * dir, eyeY - 2.5);
    ctx.quadraticCurveTo(ex, eyeY - 12.5, ex + 16 * dir, eyeY - 3.5);
    ctx.stroke();

    // Delicate pink medial tear duct (caruncle)
    ctx.fillStyle = rgbCss(sr * 0.9 + 38, sg * 0.52 + 12, sb * 0.54 + 14, 0.65);
    ctx.beginPath();
    ctx.arc(ex - 13.5 * dir, eyeY + 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Rich dark upper lash line + individual fine outer lashes
    ctx.strokeStyle = opts.isFemale ? 'rgba(10, 8, 8, 0.96)' : 'rgba(18, 13, 11, 0.8)';
    ctx.lineWidth = opts.isFemale ? 4.2 : 2.6;
    ctx.beginPath();
    ctx.moveTo(ex - 14 * dir, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY - 8.5, ex + 16.5 * dir, eyeY - 0.8);
    ctx.stroke();

    // Fine individual eyelash ticks along outer upper lid
    ctx.lineWidth = opts.isFemale ? 1.1 : 0.75;
    for (let li = 0; li < 9; li++) {
      const lt = 0.2 + (li / 8) * 0.78;
      const lx = ex + (-14 + lt * 30.5) * dir;
      const ly = eyeY - Math.sin(lt * Math.PI) * 6.5;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + dir * (opts.isFemale ? 3.2 : 1.6), ly - (opts.isFemale ? 3.8 : 2.0));
      ctx.stroke();
    }

    // Soft lower lash rim + waterline
    ctx.strokeStyle = rgbCss(sr * 0.52, sg * 0.42, sb * 0.4, 0.45);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 12 * dir, eyeY + 3);
    ctx.quadraticCurveTo(ex, eyeY + 8, ex + 14 * dir, eyeY + 2);
    ctx.stroke();

    // Hyper-detailed feathered eyebrows (soft base tint + 36 individual directional brow hairs)
    ctx.strokeStyle = rgbCss(hr * 0.82, hg * 0.78, hb * 0.76, 0.44);
    ctx.lineWidth = opts.isFemale ? 3.4 : 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 15 * dir, eyeY - 18.5);
    ctx.quadraticCurveTo(
      ex + 3 * dir,
      eyeY - (opts.isFemale ? 27.5 : 23.5),
      ex + 18.5 * dir,
      eyeY - 16.5
    );
    ctx.stroke();

    ctx.lineWidth = 1.05;
    for (let b = 0; b < 36; b++) {
      const t = b / 35;
      const bx0 = ex - 15 * dir + t * 33.5 * dir;
      const arch = Math.sin(t * Math.PI) * (opts.isFemale ? 8.8 : 6.2);
      const by0 = eyeY - 17.5 - arch + (rand() - 0.5) * 2.2;
      const tiltX = dir * (1.2 + t * 3.8);
      const tiltY = -(opts.isFemale ? 2.4 : 3.6) * (1.1 - t * 0.45);
      ctx.strokeStyle = rgbCss(hr * 0.65, hg * 0.62, hb * 0.6, 0.72 + rand() * 0.24);
      ctx.beginPath();
      ctx.moveTo(bx0, by0 + 2.2);
      ctx.lineTo(bx0 + tiltX, by0 + tiltY);
      ctx.stroke();
    }
  }

  // 5. Sculpted nose bridge specular highlight, warm tip blush, side shadows & recessed nostrils
  const noseHighlight = ctx.createLinearGradient(cx, 224, cx, 290);
  noseHighlight.addColorStop(0, rgbCss(sr + 22, sg + 18, sb + 14, 0.14));
  noseHighlight.addColorStop(0.72, rgbCss(sr + 36, sg + 28, sb + 20, 0.28));
  noseHighlight.addColorStop(1, rgbCss(sr + 18, sg + 12, sb + 8, 0.12));
  ctx.fillStyle = noseHighlight;
  ctx.beginPath();
  ctx.roundRect(cx - 4.8, 224, 9.6, 65, 5);
  ctx.fill();

  // Warm rosy tip glow
  const tipWarm = ctx.createRadialGradient(cx, 281, 1, cx, 281, 13);
  tipWarm.addColorStop(0, rgbCss(sr + 28, sg + 6, sb + 2, 0.18));
  tipWarm.addColorStop(1, rgbCss(sr, sg, sb, 0));
  ctx.fillStyle = tipWarm;
  ctx.beginPath();
  ctx.arc(cx, 281, 13, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1]) {
    const wallGrad = ctx.createLinearGradient(cx + dir * 4, 0, cx + dir * 14, 0);
    wallGrad.addColorStop(0, rgbCss(sr * 0.62, sg * 0.54, sb * 0.5, 0.26));
    wallGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(dir < 0 ? cx - 14 : cx + 4, 230, 10, 56);

    // Deep recessed nostrils + alar crease shadow
    ctx.fillStyle = rgbCss(sr * 0.28, sg * 0.2, sb * 0.17, 0.84);
    ctx.beginPath();
    ctx.ellipse(cx + dir * 8.2, 291.5, 5.0, 2.8, dir * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Under-nose septum shadow + philtrum dimple
  const noseUnder = ctx.createRadialGradient(cx, 295, 2, cx, 295, 16);
  noseUnder.addColorStop(0, rgbCss(sr * 0.52, sg * 0.44, sb * 0.41, 0.34));
  noseUnder.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = noseUnder;
  ctx.beginPath();
  ctx.ellipse(cx, 295, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgbCss(sr * 0.72, sg * 0.64, sb * 0.61, 0.28);
  ctx.fillRect(cx - 3.2, 296, 6.4, 25);

  // 6. Photoreal sculpted lips with Cupid's bow, micro vertical lip creases & moist lower-lip catchlight
  const lipY = 332;
  const lipR = opts.isFemale ? sr * 0.88 + 38 : sr * 0.72 + 16;
  const lipG = opts.isFemale ? sg * 0.46 + 8 : sg * 0.52;
  const lipB = opts.isFemale ? sb * 0.52 + 12 : sb * 0.5;

  // Upper lip (slightly shaded downward plane)
  ctx.fillStyle = rgbCss(lipR * 0.85, lipG * 0.82, lipB * 0.82, 0.92);
  ctx.beginPath();
  ctx.moveTo(cx - 22, lipY);
  ctx.quadraticCurveTo(cx - 8, lipY - 10.5, cx, lipY - 5.2);
  ctx.quadraticCurveTo(cx + 8, lipY - 10.5, cx + 22, lipY);
  ctx.closePath();
  ctx.fill();

  // Lower lip (fuller, warmer upward plane)
  ctx.fillStyle = rgbCss(lipR * 1.08, lipG * 1.04, lipB * 1.02, 0.92);
  ctx.beginPath();
  ctx.moveTo(cx - 20.5, lipY);
  ctx.quadraticCurveTo(cx, lipY + 13.8, cx + 20.5, lipY);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical anatomical lip texture lines
  ctx.strokeStyle = rgbCss(lipR * 0.58, lipG * 0.52, lipB * 0.5, 0.24);
  ctx.lineWidth = 0.8;
  for (let lx = -16; lx <= 16; lx += 3.2) {
    ctx.beginPath();
    ctx.moveTo(cx + lx, lipY + 0.8);
    ctx.lineTo(cx + lx * 0.9, lipY + 9.2 - Math.abs(lx) * 0.32);
    ctx.stroke();
  }

  // Moist lower-lip catchlight + Cupid's bow edge highlight
  ctx.fillStyle = rgbCss(lipR + 46, lipG + 34, lipB + 32, opts.isFemale ? 0.36 : 0.24);
  ctx.beginPath();
  ctx.ellipse(cx, lipY + 5.6, 9.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth parting shadow & subtle mentolabial chin crease below lower lip
  ctx.strokeStyle = rgbCss(sr * 0.24, sg * 0.16, sb * 0.14, 0.84);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 21.5, lipY);
  ctx.quadraticCurveTo(cx, lipY + 2.2, cx + 21.5, lipY);
  ctx.stroke();

  const chinFold = ctx.createRadialGradient(cx, lipY + 18, 2, cx, lipY + 18, 17);
  chinFold.addColorStop(0, rgbCss(sr * 0.56, sg * 0.48, sb * 0.46, 0.36));
  chinFold.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chinFold;
  ctx.beginPath();
  ctx.ellipse(cx, lipY + 18, 17, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 7. Authentic Aged Blue-Black Dermal Street Face Tattoos
  if (tat !== 'none') {
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 28, 36, 0.58)';
    ctx.fillStyle = 'rgba(18, 28, 36, 0.5)';
    if (tat === 'script_cheek' || tat === 'atl_ink') {
      ctx.save();
      ctx.translate(cx - 28, eyeY - 37);
      ctx.rotate(-0.14);
      ctx.font = 'italic bold 14px Georgia, serif';
      ctx.fillText(tat === 'atl_ink' ? 'ZONE 6' : 'LOVE', -22, 0);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-22, 3);
      ctx.quadraticCurveTo(0, 5.5, 22, 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx - 32, eyeY + 34);
      ctx.rotate(-0.08);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.lineWidth = 1.4;
      ctx.strokeText(tat === 'atl_ink' ? 'A6' : 'NC', -11, 5);
      ctx.restore();
    }
    if (tat === 'brow_cross' || tat === 'atl_ink') {
      const tx = cx + 44;
      const ty = eyeY + 12;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 7);
      ctx.lineTo(tx, ty + 8);
      ctx.moveTo(tx - 5, ty - 2);
      ctx.lineTo(tx + 5, ty - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 8. Photoreal Directional Hair-Stroke Facial Hair (zero flat solid ovals!)
  if (!opts.isFemale && opts.facialHair !== 'none') {
    if (opts.facialHair === 'goatee' || opts.facialHair === 'beard') {
      // Soft under-shadow under mustache & chin
      ctx.fillStyle = rgbCss(hr, hg, hb, 0.24);
      ctx.beginPath();
      ctx.moveTo(cx - 24, lipY - 2);
      ctx.quadraticCurveTo(cx, lipY - 15, cx + 24, lipY - 2);
      ctx.quadraticCurveTo(cx, lipY - 8, cx - 24, lipY - 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, lipY + 26, 21, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hundreds of crisp individual directional mustache & goatee hairs
      ctx.lineWidth = 0.95;
      for (let i = 0; i < 340; i++) {
        const t = (rand() - 0.5) * 2; // -1..1
        const mx = cx + t * 24;
        const my = lipY - 10 + Math.abs(t) * 6 + (rand() - 0.5) * 4;
        ctx.strokeStyle = rgbCss(hr * 0.85, hg * 0.82, hb * 0.8, 0.55 + rand() * 0.32);
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + t * 2.2, my + 3.2);
        ctx.stroke();
      }
      for (let i = 0; i < 520; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = Math.sqrt(rand());
        const gx = cx + Math.cos(ang) * 21 * rad;
        const gy = lipY + 26 + Math.sin(ang) * 15 * rad;
        ctx.strokeStyle = rgbCss(hr * 0.85, hg * 0.82, hb * 0.8, (1 - rad * 0.45) * 0.72);
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rand() - 0.5) * 1.4, gy + 3.0);
        ctx.stroke();
      }
    }
    if (opts.facialHair === 'beard' || opts.facialHair === 'stubble') {
      const hairs = opts.facialHair === 'beard' ? 3200 : 1400;
      ctx.lineWidth = opts.facialHair === 'beard' ? 1.15 : 0.85;
      for (let i = 0; i < hairs; i++) {
        const ang = (rand() - 0.5) * 2.15;
        const fx = cx + ang * 68;
        const fy = 312 + rand() * 90;
        if (Math.abs(fx - cx) < 23 && fy > 319 && fy < 346) continue;
        ctx.strokeStyle = rgbCss(hr, hg, hb, opts.facialHair === 'beard' ? 0.54 : 0.28);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + ang * 0.7, fy + (opts.facialHair === 'beard' ? 3.2 : 1.6));
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _faceCache.set(key, tex);
  return tex;
}

/**
 * Generates high-resolution 512x512 black-and-grey realism forearm/neck tattoo sleeve texture.
 */
export function getTattooSkinTexture(skinHex: number): THREE.CanvasTexture {
  const key = `tat_${skinHex}`;
  const existing = _tattooCache.get(key);
  if (existing) return existing;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(skinHex ^ 0x51a3);
  const [sr, sg, sb] = hexToRgb(skinHex);

  ctx.fillStyle = rgbCss(sr, sg, sb);
  ctx.fillRect(0, 0, size, size);

  // Micro skin pores
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle =
      rand() > 0.5
        ? rgbCss(sr + 12, sg + 9, sb + 7, 0.08)
        : rgbCss(sr - 14, sg - 12, sb - 10, 0.09);
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  // Soft black-and-grey realism cloud shading + filigree roses & Gothic scroll bands
  ctx.save();
  for (let k = 0; k < 4; k++) {
    const bx = 64 + k * 128;
    const shade = ctx.createRadialGradient(bx, 256, 12, bx, 256, 86);
    shade.addColorStop(0, 'rgba(18, 25, 32, 0.42)');
    shade.addColorStop(0.65, 'rgba(20, 28, 36, 0.16)');
    shade.addColorStop(1, 'rgba(20, 28, 36, 0)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(bx, 256, 86, 0, Math.PI * 2);
    ctx.fill();

    // Filigree scrollwork
    ctx.strokeStyle = 'rgba(16, 24, 30, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(bx - 46, 180);
    ctx.bezierCurveTo(bx - 22, 118, bx + 36, 128, bx + 42, 212);
    ctx.bezierCurveTo(bx + 48, 300, bx - 40, 294, bx - 34, 366);
    ctx.stroke();

    // Layered rose/diamond motif
    ctx.fillStyle = 'rgba(18, 26, 32, 0.46)';
    ctx.beginPath();
    ctx.moveTo(bx, 206);
    ctx.lineTo(bx + 24, 254);
    ctx.lineTo(bx, 302);
    ctx.lineTo(bx - 24, 254);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(14, 20, 26, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Crisp ornamental wrist & upper-arm band lines
  ctx.strokeStyle = 'rgba(16, 24, 30, 0.58)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.lineTo(size, 140);
  ctx.moveTo(0, 374);
  ctx.lineTo(size, 374);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _tattooCache.set(key, tex);
  return tex;
}

export type GarmentTextureKind =
  | 'ribbed_tank'
  | 'denim_stitched'
  | 'leather_seamed'
  | 'polo_striped'
  | 'studded_hoodie'
  | 'graphic_tee'
  | 'varsity_jacket';

/**
 * Generates crisp 1024x1024 AAA streetwear garment textures with realistic fabric weave,
 * ambient-occlusion fold shading, double-needle coverstitching, rhinestones & distressed denim whiskering.
 */
export function getGarmentDetailTexture(
  kind: GarmentTextureKind,
  primaryHex: number,
  accentHex = 0xffffff,
  chestLabel = 'ATL'
): THREE.CanvasTexture {
  const key = `${kind}_${primaryHex}_${accentHex}_${chestLabel}`;
  const existing = _garmentCache.get(key);
  if (existing) return existing;

  const fullSize = 1024;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = fullSize;
  c.height = fullSize;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2); // Crisp 2x retina rendering in 512x512 layout coordinates!
  const rand = seededRand(primaryHex ^ accentHex ^ kind.length * 911);
  const [pr, pg, pb] = hexToRgb(primaryHex);
  const [ar, ag, ab] = hexToRgb(accentHex);

  ctx.fillStyle = rgbCss(pr, pg, pb);
  ctx.fillRect(0, 0, size, size);

  if (kind === 'studded_hoodie') {
    // Heavyweight jet-black brushed cotton fleece with micro-rhinestone stud grid & gothic chest script
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(rand() * size, rand() * size, 2.2, 1.4);
    }
    // Soft ambient occlusion fold shading under chest & kangaroo pocket
    const chestAo = ctx.createLinearGradient(0, 215, 0, 320);
    chestAo.addColorStop(0, 'rgba(0,0,0,0)');
    chestAo.addColorStop(0.5, 'rgba(0,0,0,0.22)');
    chestAo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = chestAo;
    ctx.fillRect(0, 215, size, 105);

    // Diagonal diamond-grid micro-rhinestone / metallic silver stud pattern
    for (let y = 8; y < size - 44; y += 14) {
      const xOff = (Math.floor(y / 14) % 2) * 7;
      for (let x = xOff; x < size; x += 14) {
        const spark = 0.36 + rand() * 0.48;
        ctx.fillStyle = `rgba(226, 232, 240, ${spark.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + 1, y + 1, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Distressed vintage cream/silver Gothic chest crest (u=0.50 -> x=256)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillStyle = 'rgba(235, 230, 220, 0.9)';
    ctx.fillText(chestLabel, size * 0.5, 186);
    ctx.fillStyle = rgbCss(ar, ag, ab, 0.82);
    ctx.fillRect(size * 0.5 - 56, 216, 112, 4.5);
    ctx.restore();

    // Double-needle stitched kangaroo pocket outline & heavy 2x2 ribbed waist hem
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 - 66, 330);
    ctx.lineTo(size * 0.5 + 66, 330);
    ctx.lineTo(size * 0.5 + 88, 434);
    ctx.lineTo(size * 0.5 - 88, 434);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(x, size - 44, 2, 44);
    }
  } else if (kind === 'graphic_tee') {
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,28,24,0.05)';
      ctx.fillRect(rand() * size, rand() * size, 2.2, 2.2);
    }
    // Vertical gravity drape fold shadows
    for (const fx of [136, 206, 308, 376]) {
      const fg = ctx.createLinearGradient(fx - 20, 0, fx + 20, 0);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(0.5, 'rgba(32,30,36,0.13)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 20, 210, 40, 300);
    }
    // Bold athletic varsity graphic print
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 72px Impact, Arial Black, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(16, 18, 24, 0.9)';
    ctx.strokeText(chestLabel, size * 0.5, 198);
    ctx.fillStyle = rgbCss(ar, ag, ab, 0.95);
    ctx.fillText(chestLabel, size * 0.5, 198);
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillStyle = 'rgba(30, 32, 38, 0.86)';
    ctx.fillText('ZONE 6 · ATLANTA', size * 0.5, 250);
    ctx.restore();

    // Double-needle coverstitch bottom hem
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.setLineDash([5, 3]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, size - 22);
    ctx.lineTo(size, size - 22);
    ctx.moveTo(0, size - 16);
    ctx.lineTo(size, size - 16);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'varsity_jacket') {
    for (let i = 0; i < 5500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.085)';
      ctx.fillRect(rand() * size, rand() * size, 2.2, 1.5);
    }
    ctx.fillStyle = 'rgba(10, 12, 16, 0.6)';
    ctx.fillRect(size * 0.5 - 12, 48, 24, size - 88);
    for (let sy = 94; sy < size - 64; sy += 56) {
      ctx.fillStyle = '#dce2ea';
      ctx.beginPath();
      ctx.arc(size * 0.5, sy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 44px Impact, sans-serif';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeText(chestLabel.slice(0, 2), size * 0.5 + 58, 178);
    ctx.fillStyle = rgbCss(ar, ag, ab, 0.96);
    ctx.fillText(chestLabel.slice(0, 2), size * 0.5 + 58, 178);
    ctx.restore();

    ctx.fillStyle = '#101218';
    ctx.fillRect(0, size - 48, size, 48);
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(0, size - 34, size, 7);
    ctx.fillStyle = rgbCss(ar, ag, ab, 0.96);
    ctx.fillRect(0, size - 20, size, 8);
  } else if (kind === 'ribbed_tank') {
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
      ctx.fillRect(x, 0, 2.4, size);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(x + 2.4, 0, 1.8, size);
    }
    const waistShadow = ctx.createLinearGradient(0, size * 0.65, 0, size);
    waistShadow.addColorStop(0, 'rgba(0,0,0,0)');
    waistShadow.addColorStop(1, 'rgba(18, 20, 26, 0.26)');
    ctx.fillStyle = waistShadow;
    ctx.fillRect(0, size * 0.65, size, size * 0.35);
  } else if (kind === 'denim_stitched') {
    // Rich diagonal denim twill weave + thigh whiskering + copper topstitching + distressed knee fade
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
    ctx.lineWidth = 1.0;
    for (let i = -size; i < size * 2; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
    // Authentic thigh fade & knee wash highlights
    const fadeG = ctx.createRadialGradient(size * 0.5, size * 0.48, 20, size * 0.5, size * 0.48, 175);
    fadeG.addColorStop(0, 'rgba(230, 240, 250, 0.2)');
    fadeG.addColorStop(1, 'rgba(230, 240, 250, 0)');
    ctx.fillStyle = fadeG;
    ctx.fillRect(0, 0, size, size);

    // Subtle horizontal honeycombs & stacked denim crease shadows
    for (let y = 64; y < size - 36; y += 52) {
      ctx.strokeStyle = 'rgba(14, 20, 30, 0.16)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.quadraticCurveTo(size * 0.5, y + 11, size - 36, y - 5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 238, 248, 0.08)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(42, y - 3);
      ctx.quadraticCurveTo(size * 0.5, y + 8, size - 42, y - 8);
      ctx.stroke();
    }

    // Crisp copper-ochre double-needle outseam/inseam topstitching
    ctx.strokeStyle = 'rgba(218, 170, 90, 0.78)';
    ctx.setLineDash([6, 3.5]);
    ctx.lineWidth = 2.0;
    for (const sx of [32, 38, 136, 376, 474, 480]) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, size);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 112);
    ctx.lineTo(size, 112);
    ctx.moveTo(0, 484);
    ctx.lineTo(size, 484);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'leather_seamed') {
    for (let i = 0; i < 4800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(rand() * size, rand() * size, 2.4, 1.6);
    }
    ctx.strokeStyle = 'rgba(58, 62, 76, 0.6)';
    ctx.lineWidth = 2.6;
    for (const sx of [40, 164, 256, 348, 472]) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, size);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 136, 154, 0.28)';
    ctx.setLineDash([5, 3.5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 488);
    ctx.lineTo(size, 488);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'polo_striped') {
    for (let y = 0; y < size; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, size, 2.5);
    }
    ctx.fillStyle = rgbCss(ar, ag, ab);
    ctx.fillRect(0, 168, size, 52);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 156, size, 12);
    ctx.fillRect(0, 220, size, 8);
    ctx.fillStyle = rgbCss(ar, ag, ab);
    ctx.fillRect(0, 484, size, 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _garmentCache.set(key, tex);
  return tex;
}
