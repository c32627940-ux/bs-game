import * as THREE from 'three';

/**
 * Shared, module-cached AAA anatomical 3D character geometries built via high-resolution
 * mathematical vertex sculpting & beveled extrusions so every player, gang crew member,
 * civilian, and APD officer has lifelike craniofacial bone structure, draped heavyweight
 * streetwear, anatomical musculature, multi-panel sneakers, and contoured headgear
 * with zero per-NPC allocation overhead.
 *
 * Coordinate convention (matches engine.ts rig animations):
 *   -Z = Front (face, chest, knees, toes)
 *   +Z = Back  (spine, glutes, calves, heels)
 *   ±X = Right (+X) / Left (-X)
 */

function gauss(d: number, sigma: number): number {
  const k = d / sigma;
  return Math.exp(-0.5 * k * k);
}

/**
 * High-definition vertex-sculpted anatomical human head mesh (44x32) with phiStart = PI/2 so:
 *   - UV seam sits cleanly at the back of the head (+Z) under hair
 *   - u = 0.50 is exact front face centerline (-Z)
 *   - v = 0..1 runs linearly from chin bottom to crown top
 * Features sculpted brow ridge, deep almond orbital sockets, eyelid hood, zygomatic arches,
 * buccal hollows, full 3D nose with flared alar wings, Cupid's bow lips, mentolabial fold,
 * and chiseled mandibular jawline.
 */
function createSculptedHeadGeo(isFemale: boolean): THREE.BufferGeometry {
  const r = isFemale ? 0.136 : 0.146;
  const geo = new THREE.SphereGeometry(r, 44, 32, Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / r;
    const ny = y / r;
    const nz = z / r;
    const absNx = Math.abs(nx);

    // 1. Cranial vault oval proportions (refined parietal width, fuller occipital curve)
    x *= isFemale ? 0.81 : 0.845;
    y *= isFemale ? 1.11 : 1.14;
    z *= nz > 0 ? 1.055 : 0.965;

    // Subtle parietal bossing at upper back-sides of skull
    const parietal = gauss(absNx - 0.68, 0.22) * gauss(ny - 0.42, 0.25) * Math.max(0, nz + 0.2);
    x += Math.sign(nx) * parietal * 0.0055;

    // 2. Sculpted lower face: sharp mandible taper, gonial jaw angle & defined chin
    if (ny < -0.02) {
      const jawT = Math.min(1, (-ny - 0.02) / 0.98);
      // Males get a distinct sculpted gonial jaw corner; females a refined V-taper jawline
      const gonialCorner = gauss(ny + 0.48, 0.14) * gauss(absNx - 0.64, 0.22) * (isFemale ? 0.022 : 0.078);
      const sideTaper = (isFemale ? 1.0 - jawT * 0.38 : 1.0 - jawT * 0.27) + gonialCorner;
      x *= sideTaper;

      // Tuck occipital base cleanly into upper nape
      if (nz > 0.12) {
        z *= 1.0 - jawT * 0.45;
      }

      // Sculpted forward chin prominence + mentolabial chin cleft below lower lip
      if (nz < -0.18) {
        const chinPeak = gauss(nx, 0.25) * gauss(ny + 0.78, 0.19);
        const chinSulcus = gauss(nx, 0.22) * gauss(ny + 0.61, 0.065);
        z -= chinPeak * (isFemale ? 0.018 : 0.026) - chinSulcus * 0.007;
        y -= chinPeak * 0.0085;
      }
    }

    // 3. High-definition front facial bone & soft-tissue topography (front hemisphere nz < 0)
    if (nz < 0) {
      const frontMask = Math.min(1, -nz * 1.48);

      // Subtle temporal hollows above outer brow/cheekbone
      const temple = gauss(absNx - 0.7, 0.16) * gauss(ny - 0.24, 0.2);
      x -= Math.sign(nx) * temple * 0.011 * frontMask;

      // Frontal bossing (subtle forehead plane)
      const forehead = gauss(nx, 0.46) * gauss(ny - 0.52, 0.22);
      z -= forehead * 0.005 * frontMask;

      // Sculpted supraorbital brow ridge + subtle glabella crease between brows
      const browArch = gauss(ny - (0.265 - absNx * 0.04), 0.095) * gauss(absNx - 0.28, 0.26);
      const glabella = gauss(nx, 0.11) * gauss(ny - 0.22, 0.075);
      z -= (browArch * (isFemale ? 0.009 : 0.0165) - glabella * 0.004) * frontMask;

      // Deep almond orbital eye sockets + subtle upper eyelid fold & lower tear-trough rim
      const eyeL = gauss(nx + 0.305, 0.14) * gauss(ny - 0.075, 0.105);
      const eyeR = gauss(nx - 0.305, 0.14) * gauss(ny - 0.075, 0.105);
      const eyeSocket = eyeL + eyeR;
      const upperLidHood =
        (gauss(nx + 0.305, 0.125) + gauss(nx - 0.305, 0.125)) * gauss(ny - 0.145, 0.042);
      const lowerLidRim =
        (gauss(nx + 0.305, 0.12) + gauss(nx - 0.305, 0.12)) * gauss(ny + 0.015, 0.038);
      z += (eyeSocket * 0.0185 - upperLidHood * 0.0065 - lowerLidRim * 0.004) * frontMask;

      // Defined zygomatic cheekbones + sleek buccal hollow underneath for chiseled model look
      const cheek = gauss(absNx - 0.5, 0.18) * gauss(ny + 0.09, 0.15);
      const buccal = gauss(absNx - 0.44, 0.16) * gauss(ny + 0.34, 0.14);
      z -= (cheek * (isFemale ? 0.0145 : 0.0135) - buccal * (isFemale ? 0.005 : 0.008)) * frontMask;
      x += Math.sign(nx) * (cheek * 0.01 - buccal * 0.007) * frontMask;

      // Full 3D sculpted nose: nasion indent, dorsal bridge, supratip, projecting lobule, alar nostril wings & base
      const nasionDip = gauss(nx, 0.12) * gauss(ny - 0.14, 0.065);
      const bridgeMask =
        ny < 0.18 && ny > -0.22
          ? Math.pow(Math.sin(((0.18 - ny) / 0.4) * Math.PI * 0.86), 0.9)
          : 0;
      const noseBridge = gauss(nx, 0.092) * bridgeMask;
      const noseTip = gauss(nx, 0.105) * gauss(ny + 0.155, 0.088);
      const nostrilWing = gauss(absNx - 0.132, 0.065) * gauss(ny + 0.19, 0.062);
      const nostrilRecess = gauss(absNx - 0.082, 0.042) * gauss(ny + 0.235, 0.034);
      z -=
        (noseBridge * 0.02 +
          noseTip * 0.0285 +
          nostrilWing * 0.0125 -
          nasionDip * 0.0055 -
          nostrilRecess * 0.0075) *
        frontMask;
      // Subtle downward slope under nose tip
      y += noseTip * 0.003 * frontMask;

      // Philtrum hollow + sculpted Cupid's bow upper lip + full lower lip + mouth corner dimples
      const philtrum = gauss(nx, 0.055) * gauss(ny + 0.31, 0.075);
      const mouthMound = gauss(nx, 0.3) * gauss(ny + 0.445, 0.16);
      const cupidsDip = gauss(nx, 0.048) * gauss(ny + 0.388, 0.028);
      const upperLip = gauss(nx, 0.205) * gauss(ny + 0.405, 0.042);
      const lipPart = gauss(nx, 0.215) * gauss(ny + 0.452, 0.02);
      const lowerLip = gauss(nx, 0.178) * gauss(ny + 0.502, 0.046);
      const mouthCorner = gauss(absNx - 0.23, 0.045) * gauss(ny + 0.452, 0.042);
      z -=
        (mouthMound * 0.011 +
          upperLip * (isFemale ? 0.012 : 0.0105) -
          cupidsDip * 0.003 +
          lowerLip * (isFemale ? 0.0125 : 0.011) -
          lipPart * 0.0085 -
          philtrum * 0.0045 -
          mouthCorner * 0.0045) *
        frontMask;
    }

    pos.setXYZ(i, x, y + r * 1.06, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpted anatomical human neck (24x14) with visible sternocleidomastoid (SCM)
 * V-tendons sweeping down to the suprasternal notch, subtle larynx contour, and trapezius flare.
 */
function createSculptedNeckGeo(): THREE.BufferGeometry {
  const segR = 24;
  const segH = 14;
  const height = 0.15;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = clavicle/base, 1 = under-jaw join
    const y = t * height;
    const baseRx = THREE.MathUtils.lerp(0.098, 0.068, Math.pow(t, 0.58)) + (t > 0.78 ? (t - 0.78) * 0.02 : 0);
    const baseRz = THREE.MathUtils.lerp(0.092, 0.068, Math.pow(t, 0.58));

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // -1 = front (-Z), +1 = back (+Z)
      const front = Math.max(0, -cosT);
      const back = Math.max(0, cosT);
      const absSin = Math.abs(sinT);

      // Bilateral SCM muscle cords angling from behind ears (t=1, absSin~0.65) to sternum (t=0, absSin~0.18)
      const scmTargetSin = THREE.MathUtils.lerp(0.18, 0.66, t);
      const scmRidge = front * gauss(absSin - scmTargetSin, 0.16) * Math.sin(t * Math.PI) * 0.0075;
      // Suprasternal notch hollow at throat base
      const throatNotch = front * gauss(sinT, 0.18) * gauss(t - 0.14, 0.16) * 0.009;
      // Subtle Adam's apple / larynx prominence
      const larynx = front * gauss(sinT, 0.14) * gauss(t - 0.56, 0.14) * 0.0045;
      // Trapezius slope flaring into shoulders at lower-back sides
      const trapFlare = (1 - t) * (1 - t) * (0.018 * absSin + 0.012 * back);

      const x = sinT * (baseRx + trapFlare + scmRidge * 0.45);
      const z = cosT * (baseRz + trapFlare * 0.5) - (scmRidge + larynx - throatNotch);
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-definition vertex-sculpted anatomical human torso (40x30) with sculpted clavicles,
 * broad acromion shoulder shelf (no floating capsule bridge!), pectorals/bust, serratus ribs,
 * abs, trapezius sweep, shoulder blades, lumbar curve, and dorsal spinal furrow.
 * Runs from y = 0.0 (waist/pelvis join) to y = 0.60 (neck base).
 */
function createSculptedTorsoGeo(isFemale: boolean, muscular = false): THREE.BufferGeometry {
  const segR = 40;
  const segH = 30;
  const height = 0.6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = t * height;

    let rx: number;
    let rz: number;
    if (isFemale) {
      rx =
        0.194 -
        0.046 * gauss(t - 0.32, 0.18) +
        0.056 * gauss(t - 0.78, 0.19) -
        (t > 0.87 ? Math.pow((t - 0.87) / 0.13, 1.35) * 0.16 : 0);
      rz =
        0.125 -
        0.019 * gauss(t - 0.32, 0.2) +
        0.025 * gauss(t - 0.66, 0.18) -
        (t > 0.87 ? Math.pow((t - 0.87) / 0.13, 1.3) * 0.068 : 0);
    } else {
      const mBoost = muscular ? 1.09 : 1.0;
      rx =
        (0.204 +
          0.104 * gauss(t - 0.8, 0.22) -
          0.016 * gauss(t - 0.24, 0.18) -
          (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.4) * 0.215 : 0)) *
        mBoost;
      rz =
        (0.138 +
          0.036 * gauss(t - 0.71, 0.23) -
          0.01 * gauss(t - 0.22, 0.18) -
          (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.35) * 0.078 : 0)) *
        mBoost;
    }

    const spineZShift = -0.013 * Math.sin(t * Math.PI * 1.45);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      let x = sinT * rx;
      let z = cosT * rz + spineZShift;

      const front = Math.max(0, -cosT);
      const back = Math.max(0, cosT);
      const absSin = Math.abs(sinT);

      if (front > 0) {
        // Sculpted clavicle ridges sweeping laterally below neck base
        const clavicle = gauss(t - 0.875, 0.036) * gauss(absSin - 0.36, 0.24) * 0.0085;
        if (isFemale) {
          const bust = gauss(absSin - 0.42, 0.25) * gauss(t - 0.65, 0.125);
          const cleavage = gauss(sinT, 0.14) * gauss(t - 0.66, 0.12);
          const ribTaper = gauss(t - 0.44, 0.12) * front;
          const navel = gauss(sinT, 0.08) * gauss(t - 0.19, 0.055);
          z -= (bust * 0.048 - cleavage * 0.018 - ribTaper * 0.007 + clavicle - navel * 0.007) * front;
        } else {
          const pecScale = muscular ? 0.04 : 0.025;
          const pec = gauss(absSin - 0.46, 0.27) * gauss(t - 0.725, 0.115);
          const pecUnderCut = gauss(absSin - 0.45, 0.25) * gauss(t - 0.59, 0.048) * (muscular ? 0.011 : 0.0055);
          const sternum = gauss(sinT, 0.13) * gauss(t - 0.72, 0.12);
          const abs =
            gauss(absSin - 0.21, 0.16) *
            (gauss(t - 0.46, 0.075) + gauss(t - 0.31, 0.075) + gauss(t - 0.17, 0.075)) *
            (muscular ? 0.0165 : 0.0075);
          const lineaAlba = gauss(sinT, 0.08) * gauss(t - 0.34, 0.18) * (muscular ? 0.007 : 0.003);
          const oblique = gauss(absSin - 0.72, 0.16) * gauss(t - 0.24, 0.16) * (muscular ? 0.009 : 0.004);
          z -= (pec * pecScale - pecUnderCut - sternum * 0.013 + abs - lineaAlba + clavicle + oblique) * front;
        }
      }

      if (back > 0) {
        const spineGroove = gauss(sinT, 0.12) * Math.sin(Math.min(1, t * 1.08) * Math.PI);
        const erector = gauss(absSin - 0.24, 0.15) * gauss(t - 0.34, 0.24);
        const scapula = gauss(absSin - 0.48, 0.25) * gauss(t - 0.74, 0.15);
        const traps = gauss(absSin - 0.32, 0.24) * gauss(t - 0.9, 0.1);
        z += (scapula * 0.024 + traps * 0.016 + erector * 0.01 - spineGroove * 0.017) * back;
      }

      // Broad latissimus V-taper + deltoid-shoulder transition
      const latFlare = gauss(absSin - 0.9, 0.18) * gauss(t - 0.68, 0.19);
      x += Math.sign(sinT) * latFlare * (isFemale ? 0.008 : muscular ? 0.022 : 0.015);

      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Heavyweight draped streetwear Pullover Hoodie Torso (40x30):
 * Sculpted dropped-shoulder drape, organic chest/waist fleece folds, ribbed elastic waistband hem,
 * and an integrated 3D contoured kangaroo front pocket (eliminates raw BoxGeometry kangaroo pocket!).
 */
function createSculptedHoodieTorsoGeo(): THREE.BufferGeometry {
  const segR = 40;
  const segH = 30;
  const yMin = -0.055;
  const yMax = 0.605;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = bottom ribbed hem, 1 = collar base
    const y = THREE.MathUtils.lerp(yMin, yMax, t);

    // Ribbed elastic waistband tucks in slightly at bottom (t < 0.13), then fleece blouses out above it!
    const hemTuck = t < 0.13 ? -0.016 * Math.cos((t / 0.13) * Math.PI * 0.5) : 0;
    const blouse = gauss(t - 0.21, 0.11) * 0.019;
    const rx =
      0.228 +
      0.088 * gauss(t - 0.79, 0.22) +
      blouse +
      hemTuck -
      (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.35) * 0.195 : 0);
    const rz =
      0.156 +
      0.032 * gauss(t - 0.7, 0.24) +
      blouse * 0.85 +
      hemTuck * 0.8 -
      (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.3) * 0.072 : 0);

    const spineZShift = -0.011 * Math.sin(t * Math.PI * 1.4);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const absSin = Math.abs(sinT);

      // Natural heavyweight fleece drape ripples (stronger around waist & ribs)
      const drape =
        (1 - t * 0.55) *
        (Math.sin(theta * 5 + t * 5.2) * 0.0055 + Math.cos(theta * 9 - t * 3.8) * 0.003);

      // Integrated sculpted kangaroo front pocket pouch (y in ~0.04..0.24, front center)
      const pocketH = gauss(t - 0.28, 0.115);
      const pocketW = absSin < 0.54 ? Math.cos((absSin / 0.54) * Math.PI * 0.5) : 0;
      const pocketBulge = front > 0.55 ? pocketH * Math.pow(pocketW, 0.65) * 0.022 : 0;
      // Subtle bevel ridge at pocket opening edges
      const pocketSeam =
        front > 0.55 ? gauss(absSin - 0.48, 0.05) * gauss(t - 0.27, 0.1) * 0.0045 : 0;

      // Subtle pec fullness under hoodie fabric
      const chestFull = front * gauss(absSin - 0.44, 0.28) * gauss(t - 0.71, 0.13) * 0.015;
      // Subtle ribbed hem horizontal ridge at t ~ 0.13
      const hemSeam = gauss(t - 0.13, 0.018) * 0.004;

      const x = sinT * (rx + drape + hemSeam);
      const z = cosT * (rz + drape + hemSeam) + spineZShift - pocketBulge - chestFull + pocketSeam;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Heavyweight Oversized ATL Graphic Street Tee Torso (40x30):
 * Relaxed boxy drape extending smoothly past hip waist with organic gravity hem ripples.
 */
function createSculptedStreetTeeGeo(): THREE.BufferGeometry {
  const segR = 40;
  const segH = 26;
  const yMin = -0.075;
  const yMax = 0.6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = THREE.MathUtils.lerp(yMin, yMax, t);
    const flare = (1 - t) * (1 - t) * 0.022;
    const rx =
      0.224 +
      0.082 * gauss(t - 0.8, 0.22) +
      flare -
      (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.35) * 0.195 : 0);
    const rz =
      0.15 +
      0.03 * gauss(t - 0.72, 0.24) +
      flare * 0.8 -
      (t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.3) * 0.072 : 0);
    const spineZShift = -0.01 * Math.sin(t * Math.PI * 1.4);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const absSin = Math.abs(sinT);

      const hemFold =
        Math.pow(1 - t, 1.2) *
        (Math.sin(theta * 6.0) * 0.0085 + Math.cos(theta * 11.0 + t * 3.0) * 0.004);
      const pec = front * gauss(absSin - 0.45, 0.28) * gauss(t - 0.72, 0.12) * 0.015;

      positions.push(sinT * (rx + hemFold), y, cosT * (rz + hemFold) + spineZShift - pec);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured open-front tailored coat, denim work jacket, or open button-up shirt shell!
 */
function createDrapedOpenCoatGeo(opts: {
  yBottom: number;
  yTop: number;
  clearance: number;
  flareBottom: number;
  frontGapRad: number;
  foldAmp: number;
}): THREE.BufferGeometry {
  const segR = 32;
  const segH = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const startTheta = Math.PI + opts.frontGapRad;
  const arcLen = Math.PI * 2 - opts.frontGapRad * 2;

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = THREE.MathUtils.lerp(opts.yBottom, opts.yTop, t);
    const torsoT = THREE.MathUtils.clamp(y / 0.6, 0, 1);

    const belowWaist = Math.max(0, -y) / Math.max(0.01, Math.abs(opts.yBottom));
    const rx =
      0.212 +
      0.092 * gauss(torsoT - 0.78, 0.23) -
      0.012 * gauss(torsoT - 0.26, 0.2) -
      (torsoT > 0.87 ? Math.pow((torsoT - 0.87) / 0.13, 1.35) * 0.175 : 0) +
      opts.clearance +
      belowWaist * opts.flareBottom;
    const rz =
      0.144 +
      0.034 * gauss(torsoT - 0.7, 0.24) -
      (torsoT > 0.87 ? Math.pow((torsoT - 0.87) / 0.13, 1.3) * 0.068 : 0) +
      opts.clearance +
      belowWaist * (opts.flareBottom * 0.82);

    const spineZShift = -0.012 * Math.sin(torsoT * Math.PI * 1.45);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = startTheta + u * arcLen;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const drape =
        (1 - t * 0.72) *
        opts.foldAmp *
        (Math.sin(u * Math.PI * 6.0) * 0.65 + Math.cos(u * Math.PI * 10.0 + t * 2.5) * 0.35);

      const edgeProx = Math.max(0, 1 - Math.min(u, 1 - u) * 7);
      const lapelFlare = edgeProx * Math.max(0, t - 0.52) * 0.025;

      const x = sinT * (rx + drape + lapelFlare);
      const z = cosT * (rz + drape) + spineZShift - lapelFlare * 0.62;

      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured Cropped Zip Leather Vest conforming directly to the sculpted female torso!
 */
function createCroppedFemaleVestGeo(): THREE.BufferGeometry {
  const segR = 32;
  const segH = 16;
  const yBottom = 0.255;
  const yTop = 0.525;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = THREE.MathUtils.lerp(yBottom, yTop, t);
    const torsoT = y / 0.6;
    const rx =
      0.194 -
      0.046 * gauss(torsoT - 0.32, 0.18) +
      0.056 * gauss(torsoT - 0.78, 0.19) +
      0.011;
    const rz =
      0.125 -
      0.019 * gauss(torsoT - 0.32, 0.2) +
      0.025 * gauss(torsoT - 0.66, 0.18) +
      0.011;
    const spineZShift = -0.013 * Math.sin(torsoT * Math.PI * 1.45);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const absSin = Math.abs(sinT);

      let yMod = y;
      if (t > 0.7 && front > 0.35) {
        const vDip = gauss(sinT, 0.26) * ((t - 0.7) / 0.3) * 0.084 * front;
        yMod -= vDip;
      }

      const x = sinT * rx;
      let z = cosT * rz + spineZShift;
      if (front > 0) {
        const bust = gauss(absSin - 0.42, 0.25) * gauss(torsoT - 0.65, 0.125);
        const cleavage = gauss(sinT, 0.14) * gauss(torsoT - 0.66, 0.12);
        z -= (bust * 0.05 - cleavage * 0.016) * front;
      }

      positions.push(x, yMod, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured APD Ballistic SAPI Plate Carrier Vest with beveled chest/back armor plates & cummerbund ribs.
 */
function createTacticalVestGeo(): THREE.BufferGeometry {
  const segR = 28;
  const segH = 16;
  const yBottom = 0.075;
  const yTop = 0.525;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = THREE.MathUtils.lerp(yBottom, yTop, t);
    const torsoT = y / 0.6;
    const rx = 0.228 + 0.064 * gauss(torsoT - 0.76, 0.25);
    const rz = 0.168 + 0.026 * gauss(torsoT - 0.68, 0.24);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Tapered SAPI armor plate silhouette (angled upper shooter's cut)
      const plateHalfW = t > 0.68 ? 0.62 - (t - 0.68) * 0.7 : 0.68;
      const inPlate = Math.abs(sinT) < plateHalfW && Math.abs(cosT) > 0.55;
      const molleRib = inPlate ? Math.sin(t * Math.PI * 10) * 0.0028 : 0;
      const plateBulge = (inPlate ? 0.022 : 0) * Math.sin(t * Math.PI) + molleRib;
      positions.push(sinT * rx, y, cosT * (rz + plateBulge));
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted anatomical pelvis with rounded iliac hips, gluteal contour, and denim pocket/fly relief.
 */
function createSculptedPelvisGeo(isFemale: boolean): THREE.BufferGeometry {
  const segR = 28;
  const segH = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH;
    const y = THREE.MathUtils.lerp(-0.1, 0.11, t);
    const hipCurve = Math.sin(t * Math.PI * 0.85 + 0.15);
    const rx = (isFemale ? 0.218 : 0.224) * (0.86 + 0.16 * hipCurve);
    const rz = (isFemale ? 0.146 : 0.15) * (0.82 + 0.2 * hipCurve);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const back = Math.max(0, cosT);
      const front = Math.max(0, -cosT);
      const glute =
        back *
        gauss(Math.abs(sinT) - 0.44, 0.29) *
        gauss(t - 0.38, 0.25) *
        (isFemale ? 0.04 : 0.025);
      const cleft = back * gauss(sinT, 0.11) * gauss(t - 0.36, 0.26) * 0.014;
      const flySeam = front * gauss(sinT, 0.09) * gauss(t - 0.45, 0.3) * 0.0045;
      positions.push(sinT * rx, y, cosT * rz + glute - cleft - flySeam);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-resolution sculpted anatomical thigh (24x18) with quadriceps sweep, hamstring curve,
 * and realistic diagonal denim creases on baggy streetwear pants.
 */
function createSculptedThighGeo(baggy: boolean, isFemale: boolean): THREE.BufferGeometry {
  const segR = 24;
  const segH = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = knee (-0.435), 1 = hip (+0.015)
    const y = THREE.MathUtils.lerp(-0.438, 0.015, t);
    const baseR = baggy
      ? THREE.MathUtils.lerp(0.106, 0.134, Math.pow(t, 0.7))
      : THREE.MathUtils.lerp(isFemale ? 0.072 : 0.084, isFemale ? 0.114 : 0.124, Math.pow(t, 0.65));

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const back = Math.max(0, cosT);

      const quad = front * gauss(t - 0.56, 0.27) * (baggy ? 0.01 : 0.019);
      const ham = back * gauss(t - 0.66, 0.24) * (baggy ? 0.008 : 0.014);
      const patella = front * gauss(t - 0.05, 0.09) * (baggy ? 0.007 : 0.008);
      const clothFold = baggy
        ? (Math.sin(t * Math.PI * 4.5 + theta * 2.0) * 0.0075 +
            Math.cos(t * Math.PI * 7.0 - theta * 3.0) * 0.0035) *
          (1 - t * 0.45)
        : 0;

      const x = sinT * (baseR * 0.96 + clothFold);
      const z = cosT * (baseR * 1.04 + clothFold) - quad - patella + ham;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-resolution sculpted anatomical shin (24x18):
 * Fitted builds show real double-head gastrocnemius calf & Achilles taper;
 * Baggy ATL streetwear denim features 4-tier accordion stacked fabric folds right above the sneakers!
 */
function createSculptedShinGeo(baggy: boolean, isFemale: boolean): THREE.BufferGeometry {
  const segR = 24;
  const segH = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = ankle (-0.365), 1 = knee (0.01)
    const y = THREE.MathUtils.lerp(-0.365, 0.01, t);
    const baseR = baggy
      ? THREE.MathUtils.lerp(0.095, 0.106, t)
      : THREE.MathUtils.lerp(isFemale ? 0.05 : 0.059, isFemale ? 0.076 : 0.087, t);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const back = Math.max(0, cosT);

      const calf = back * gauss(t - 0.67, 0.21) * (baggy ? 0.011 : isFemale ? 0.019 : 0.026);
      const shinBone = front * gauss(sinT, 0.25) * gauss(t - 0.5, 0.3) * (baggy ? 0.002 : 0.006);
      // 4-tier stacked streetwear denim accordion folds bunching authentically over the shoe tongue!
      const stackFold = baggy
        ? (gauss(t - 0.08, 0.055) * 0.016 +
            gauss(t - 0.19, 0.055) * 0.013 +
            gauss(t - 0.31, 0.06) * 0.009 +
            gauss(t - 0.44, 0.065) * 0.006) *
          (0.85 + 0.32 * Math.cos(theta * 3 + t * 8))
        : 0;

      const x = sinT * (baseR * 0.94 + stackFold);
      const z = cosT * (baseR * 1.02 + stackFold) + calf - shinBone;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-resolution sculpted anatomical upper arm (22x16):
 * Bare muscular mode sculpts 3-head deltoid cap, biceps peak, lateral brachialis groove & triceps horseshoe;
 * Sleeved mode adds natural shoulder drape & elbow-crease gathering.
 */
function createSculptedUpperArmGeo(sleeved: boolean): THREE.BufferGeometry {
  const segR = 22;
  const segH = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = elbow (-0.265), 1 = shoulder (+0.02)
    const y = THREE.MathUtils.lerp(-0.265, 0.02, t);
    const baseR = sleeved
      ? THREE.MathUtils.lerp(0.074, 0.095, t)
      : THREE.MathUtils.lerp(0.059, 0.086, t);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const front = Math.max(0, -cosT);
      const back = Math.max(0, cosT);

      const deltoid = gauss(t - 0.87, 0.16) * (sleeved ? 0.01 : 0.019);
      const bicep = front * gauss(t - 0.44, 0.22) * (sleeved ? 0.006 : 0.019);
      const tricep = back * gauss(t - 0.56, 0.21) * (sleeved ? 0.006 : 0.016);
      const brachialisGroove = !sleeved ? gauss(Math.abs(sinT) - 0.92, 0.18) * gauss(t - 0.48, 0.2) * 0.0055 : 0;
      const wrinkle = sleeved
        ? (Math.sin(t * Math.PI * 5.0 + theta * 2.0) * 0.0045 +
            Math.cos(t * Math.PI * 8.0) * 0.002) *
          (1 - t * 0.65)
        : 0;

      const x = sinT * (baseR + deltoid + wrinkle - brachialisGroove);
      const z = cosT * (baseR + deltoid * 0.72 + wrinkle) - bicep + tricep;
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-resolution sculpted anatomical forearm (22x16) with brachioradialis taper & stacked sleeve cuff folds.
 */
function createSculptedForearmGeo(sleeved: boolean): THREE.BufferGeometry {
  const segR = 22;
  const segH = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = wrist (-0.238), 1 = elbow (+0.008)
    const y = THREE.MathUtils.lerp(-0.238, 0.008, t);
    const baseR = sleeved
      ? THREE.MathUtils.lerp(0.056, 0.074, Math.pow(t, 0.65))
      : THREE.MathUtils.lerp(0.04, 0.07, Math.pow(t, 0.52));

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const flexor = gauss(t - 0.72, 0.2) * (sleeved ? 0.005 : 0.0125);
      const sleeveStack = sleeved
        ? gauss(t - 0.16, 0.11) * (0.008 + 0.003 * Math.cos(theta * 3))
        : 0;
      const wristFlat = (1 - t) * 0.16;

      const x = sinT * (baseR * (1 - wristFlat) + flexor + sleeveStack);
      const z = cosT * (baseR * (1 + wristFlat * 0.52) + flexor * 0.85 + sleeveStack);
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * True sculpted 3D Shoe Upper (AF1 / Jordan / Timberland silhouette) with contoured toe box,
 * sloped lace vamp, raised padded tongue, and curved Achilles ankle notch.
 */
function createSculptedShoeUpperGeo(isBoot: boolean): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const topY = isBoot ? 0.156 : 0.104;
  s.moveTo(-0.084, 0.0);
  s.lineTo(0.188, 0.0);
  s.quadraticCurveTo(0.212, 0.016, 0.196, 0.048); // crisp AF1 toe-box wall
  s.quadraticCurveTo(0.145, 0.068, 0.086, 0.082); // sculpted vamp slope
  s.quadraticCurveTo(0.056, topY * 0.96, 0.035, topY * 1.05); // raised padded tongue tip
  s.quadraticCurveTo(0.008, topY * 0.86, -0.02, topY * (isBoot ? 0.96 : 0.78)); // ankle collar scoop
  s.lineTo(-0.054, topY * (isBoot ? 0.98 : 0.88)); // Achilles heel tab crest
  s.quadraticCurveTo(-0.09, topY * 0.56, -0.092, 0.036); // rounded heel counter
  s.quadraticCurveTo(-0.09, 0.008, -0.084, 0.0);
  s.closePath();

  const halfW = isBoot ? 0.052 : 0.048;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: halfW * 2,
    bevelEnabled: true,
    bevelThickness: 0.023,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -halfW);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedShoeSoleGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.058, -0.09);
  s.quadraticCurveTo(-0.075, 0.02, -0.07, 0.148);
  s.quadraticCurveTo(-0.064, 0.218, 0.0, 0.222);
  s.quadraticCurveTo(0.064, 0.218, 0.07, 0.148);
  s.quadraticCurveTo(0.075, 0.02, 0.058, -0.09);
  s.quadraticCurveTo(0.044, -0.108, 0.0, -0.108);
  s.quadraticCurveTo(-0.044, -0.108, -0.058, -0.09);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured sneaker toe-box mudguard & quarter panel swoosh accent for multi-material 2-tone kicks!
 */
function createShoeSideWingGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.068, 0.055);
  s.quadraticCurveTo(-0.01, 0.024, 0.078, 0.048);
  s.quadraticCurveTo(0.015, 0.006, -0.068, 0.034);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.126,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.063);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved Snapback Cap Brim (ExtrudeGeometry crescent with authentic visor arch).
 */
function createCurvedCapBrimGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.148, -Math.PI * 0.42, Math.PI * 0.42, false);
  s.quadraticCurveTo(0.242, 0.098, 0.266, 0.0);
  s.quadraticCurveTo(0.242, -0.098, 0.148 * Math.cos(-Math.PI * 0.42), 0.148 * Math.sin(-Math.PI * 0.42));
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setY(i, y - x * x * 1.48);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpted pleated cloth headwrap / bandana (replaces smooth cylinder + torus!).
 * Organic multi-pleat cloth folds wrapping snugly around forehead, temples & occiput.
 */
function createBandanaWrapGeo(): THREE.BufferGeometry {
  const segR = 32;
  const segH = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = bottom brow rim, 1 = top crown rim
    const baseY = THREE.MathUtils.lerp(0.204, 0.288, t);
    const bulge = Math.sin(t * Math.PI) * 0.009;
    // 3 realistic cloth gather pleats running around the wrap
    const pleat = Math.sin(t * Math.PI * 6.0) * 0.0042;

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // -1 = forehead (-Z), +1 = back knot (+Z)
      const tiltY = cosT * -0.022; // tilts slightly down toward nape knot at back
      const organicWave = Math.sin(theta * 3 + t * 4) * 0.0028;

      const rx = 0.131 + bulge + pleat + organicWave;
      const rz = 0.146 + bulge + pleat + organicWave;
      positions.push(sinT * rx, baseY + tiltY, cosT * rz + 0.005);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Draped resting pullover hood folded naturally behind nape & upper shoulder blades (hood-DOWN!).
 */
function createHoodDownCollarGeo(): THREE.BufferGeometry {
  const segR = 24;
  const segH = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const t = iy / segH; // 0 = lower hanging back pocket, 1 = neck collar rim
    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = -Math.PI * 0.72 + u * Math.PI * 1.44; // sweeps around back (+Z) from left collar to right collar
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // +1 = center back (+Z)
      const backWeight = Math.max(0, cosT);

      const y = THREE.MathUtils.lerp(0.41 + (1 - backWeight) * 0.14, 0.61, t);
      const depth = THREE.MathUtils.lerp(0.115 + backWeight * 0.12, 0.125, t);
      const width = THREE.MathUtils.lerp(0.178, 0.135, t);
      const fold = Math.sin(t * Math.PI * 3.0 + theta * 2.0) * 0.008 * Math.sin(t * Math.PI);

      positions.push(sinT * (width + fold), y, cosT * (depth + fold) + 0.028);
      uvs.push(u, t);
    }
  }

  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * (segR + 1) + ix;
      const b = a + 1;
      const c = a + (segR + 1);
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Anatomically draped Cuban Link Chain TubeGeometry conforming naturally around the neck
 * and resting flush across the upper chest / collarbones (replaces floating flat torus rings!).
 */
function createDrapedChainGeo(dropDepth: number, tubeRadius: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const count = 24;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2; // 0 = front center (-Z), PI = back nape (+Z)
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const frontFactor = Math.max(0, cosA);
    const x = sinA * (0.112 + frontFactor * 0.016);
    const y = 0.585 - Math.pow(frontFactor, 1.35) * dropDepth;
    const z = -cosA * (0.11 + frontFactor * 0.056) + 0.008;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 40, tubeRadius, 8, true);
}

/**
 * Sculpted curved Cartier / designer rimless sunglass lens (beveled, zero raw box!).
 */
function createDesignerLensGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.032, 0.014);
  s.lineTo(0.028, 0.016);
  s.quadraticCurveTo(0.036, 0.014, 0.035, 0.0);
  s.quadraticCurveTo(0.032, -0.016, 0.006, -0.017);
  s.quadraticCurveTo(-0.024, -0.017, -0.034, -0.005);
  s.quadraticCurveTo(-0.037, 0.008, -0.032, 0.014);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.002);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Textured ribbed hair loc/twist geometry (organic coiled grooves instead of smooth capsule pills!).
 */
function createTwistedLocGeo(len: number, radius: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = (t - 0.5) * len;
    const endRound = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - t) * 5) * Math.PI * 0.5);
    const coilBump = 1.0 + Math.sin(t * Math.PI * 8.0) * 0.16;
    pts.push(new THREE.Vector2(Math.max(0.001, radius * endRound * coilBump), y));
  }
  return new THREE.LatheGeometry(pts, 8);
}

/**
 * High-cut tactical FAST ballistic helmet shell for APD SWAT officers (sculpted ear-cut + flared brow).
 */
function createFastHelmetGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.168, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    x *= 0.93;
    y *= 1.04;
    z *= 1.08;
    // High-cut ear arch cutout on sides & subtle flared ballistic brim at lower edge
    const sideMask = Math.max(0, Math.abs(x) / 0.155 - 0.55);
    if (y < 0.025) {
      y += sideMask * 0.048;
      // Subtle outward helmet lip flare at front/back
      const rim = Math.max(0, (0.025 - y) / 0.06);
      z *= 1 + rim * 0.065;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpted draped tactical pullover hood (hood pulled UP over skull).
 */
function createDrapedHoodUpGeo(): THREE.BufferGeometry {
  const segA = 32;
  const segU = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const archScale = Math.sqrt(Math.max(0, 1 - u * u));
    const midFullness = Math.sin(u * Math.PI);

    for (let ia = 0; ia <= segA; ia++) {
      const t = ia / segA;
      const alpha = (t - 0.5) * Math.PI * 1.52;
      const sinA = Math.sin(alpha);
      const cosA = Math.cos(alpha);
      const absA = Math.abs(alpha);

      const fold =
        midFullness *
        (Math.sin(u * Math.PI * 3.4 + absA * 2.8) * 0.01 +
          Math.cos(absA * 4.5 - u * 4.0) * 0.0055);
      const hemRoll = Math.exp(-u * u * 55) * 0.011;

      const rxBase = 0.168 + 0.038 * midFullness + (cosA < 0 ? -cosA * 0.034 : 0);
      const x = sinA * (rxBase * archScale + (1 - u) * (fold + hemRoll));

      const topY = 0.352 + 0.024 * midFullness - u * 0.042;
      const botY = -0.024 - u * 0.038;
      const yNorm = (cosA + 0.72) / 1.72;
      let y = THREE.MathUtils.lerp(botY, topY, THREE.MathUtils.clamp(yNorm, 0, 1));
      y += gauss(alpha, 0.42) * midFullness * 0.018 + fold * 0.55;

      const zFront = -0.194 * Math.max(0, cosA) - 0.12 * (1 - Math.max(0, cosA)) - hemRoll * 0.8;
      const zBack = 0.216 - (1 - Math.max(0, cosA)) * 0.055 + gauss(alpha, 0.55) * 0.026;
      const zCurve = Math.sin(u * Math.PI * 0.5);
      const z = THREE.MathUtils.lerp(zFront, zBack, zCurve) + fold * 0.7;

      positions.push(x, y, z);
      uvs.push(t, u);
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = iu * (segA + 1) + ia;
      const b = a + 1;
      const c = a + (segA + 1);
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// EXPORTED CACHED SINGLETON GEOMETRIES (Computed once at startup -> 60 FPS!)
// ============================================================================
export const CHAR_GEOS = {
  headMale: createSculptedHeadGeo(false),
  headFemale: createSculptedHeadGeo(true),
  torsoMale: createSculptedTorsoGeo(false, false),
  torsoMaleMuscular: createSculptedTorsoGeo(false, true),
  torsoFemale: createSculptedTorsoGeo(true, false),
  torsoHoodie: createSculptedHoodieTorsoGeo(),
  torsoStreetTee: createSculptedStreetTeeGeo(),
  pelvisMale: createSculptedPelvisGeo(false),
  pelvisFemale: createSculptedPelvisGeo(true),
  neck: createSculptedNeckGeo(),

  // Contoured draped garment shells (replacing all boxy jackets/shirts/vests/hoodies!)
  overcoatBoss: createDrapedOpenCoatGeo({
    yBottom: -0.25,
    yTop: 0.56,
    clearance: 0.024,
    flareBottom: 0.055,
    frontGapRad: 0.44,
    foldAmp: 0.011,
  }),
  openShirtGat: createDrapedOpenCoatGeo({
    yBottom: -0.04,
    yTop: 0.56,
    clearance: 0.018,
    flareBottom: 0.018,
    frontGapRad: 0.48,
    foldAmp: 0.008,
  }),
  workJacketPierce: createDrapedOpenCoatGeo({
    yBottom: -0.06,
    yTop: 0.56,
    clearance: 0.025,
    flareBottom: 0.026,
    frontGapRad: 0.42,
    foldAmp: 0.01,
  }),
  croppedVestFemale: createCroppedFemaleVestGeo(),
  tacticalVestApd: createTacticalVestGeo(),
  hoodUpCowl: createDrapedHoodUpGeo(),
  hoodDownCollar: createHoodDownCollarGeo(),

  // Sculpted anatomical limbs (fitted + stacked baggy streetwear denim, bare muscular + sleeved arms)
  thighFittedMale: createSculptedThighGeo(false, false),
  thighFittedFemale: createSculptedThighGeo(false, true),
  thighBaggy: createSculptedThighGeo(true, false),
  shinFittedMale: createSculptedShinGeo(false, false),
  shinFittedFemale: createSculptedShinGeo(false, true),
  shinBaggy: createSculptedShinGeo(true, false),

  upperArmBare: createSculptedUpperArmGeo(false),
  upperArmSleeved: createSculptedUpperArmGeo(true),
  forearmBare: createSculptedForearmGeo(false),
  forearmSleeved: createSculptedForearmGeo(true),

  // Curved anatomical footwear, side swoosh wing, headgear, hair & draped Cuban chains
  shoeSneakerUpper: createSculptedShoeUpperGeo(false),
  shoeBootUpper: createSculptedShoeUpperGeo(true),
  shoeSole: createSculptedShoeSoleGeo(),
  shoeSideWing: createShoeSideWingGeo(),
  capBrim: createCurvedCapBrimGeo(),
  bandanaWrap: createBandanaWrapGeo(),
  chainShort: createDrapedChainGeo(0.145, 0.0115),
  chainLong: createDrapedChainGeo(0.215, 0.0095),
  designerLens: createDesignerLensGeo(),
  twistedLocShort: createTwistedLocGeo(0.072, 0.0155),
  fastHelmet: createFastHelmetGeo(),
};
