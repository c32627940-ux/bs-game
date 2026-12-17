import * as THREE from 'three';

/**
 * Cached procedural weapon & anatomical hand geometry library.
 * Replaces raw boxy primitives with chamfered/beveled machined steel profiles,
 * curved magazines, sculpted ergonomic grips/handguards/stocks, arched optic
 * hoods, and anatomically contoured palms, phalanges, and fingernails.
 */

function createBeveledBox(
  w: number,
  h: number,
  d: number,
  bevel = 0.003,
  cornerRadius = 0.003
): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.001, w - b * 2);
  const ih = Math.max(0.001, h - b * 2);
  const id = Math.max(0.001, d - b * 2);
  const r = Math.min(cornerRadius, iw * 0.45, ih * 0.45);

  const hw = iw * 0.5;
  const hh = ih * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -id * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Extrudes a 2D side-profile shape defined in (z, y) coordinates along the X axis
 * so that x2d maps to +Z (rear) / -Z (muzzle), y2d maps to +Y (up), and thickness
 * is symmetric on X in [-width/2, +width/2].
 */
function createSideExtrude(
  shape: THREE.Shape,
  width: number,
  bevel = 0.0025,
  bevelSegments = 2
): THREE.BufferGeometry {
  const b = Math.min(bevel, width * 0.28);
  const depth = Math.max(0.0015, width - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Chamfered Glock bullnose slide cross-section (flat lower sides, 45° beveled
 * top shoulders, rounded crown) extruded cleanly along Z.
 */
function createGlockSlideGeo(w = 0.032, h = 0.033, d = 0.228): THREE.BufferGeometry {
  const b = 0.0022;
  const hw = (w - b * 2) * 0.5;
  const hh = (h - b * 2) * 0.5;
  const ch = hw * 0.26;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh - ch);
  s.lineTo(hw - ch, hh);
  s.lineTo(-hw + ch, hh);
  s.lineTo(-hw, hh - ch);
  s.closePath();

  const depth = d - b * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Compact, realistic CNC rear auto-sear switch housing (replaces Glock rear slide cover plate).
 * Chamfered upper corners + subtle stepped base legs matching real switch proportions.
 */
function createGlockSwitchBlockGeo(w = 0.0225, h = 0.0235, d = 0.0125): THREE.BufferGeometry {
  const b = 0.0012;
  const hw = (w - b * 2) * 0.5;
  const hh = (h - b * 2) * 0.5;
  const ch = hw * 0.42;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh - ch);
  s.lineTo(hw - ch, hh);
  s.lineTo(-hw + ch, hh);
  s.lineTo(-hw, hh - ch);
  s.closePath();

  const depth = d - b * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured Glock 19 Gen 3/4 polymer lower frame with crisp squared-off trigger guard,
 * slight front hook, high-cut beavertail tang, and sleek under-barrel accessory rail dustcover.
 */
function createGlockFrameGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // z runs from -0.17 (muzzle dust cover) to +0.064 (beavertail tang)
  s.moveTo(-0.168, 0.029);
  s.lineTo(0.052, 0.029);
  // Crisp Gen 3/4 beavertail curve into backstrap tang
  s.quadraticCurveTo(0.068, 0.028, 0.064, 0.017);
  s.quadraticCurveTo(0.048, 0.011, 0.041, -0.002);
  // Rear tang transition into grip top
  s.lineTo(-0.013, -0.002);
  // Trigger guard undercut into flat squared-off Glock trigger guard bow
  s.quadraticCurveTo(-0.017, -0.012, -0.02, -0.028);
  s.lineTo(-0.084, -0.028);
  // Slight forward finger-rest hook on front of Glock trigger guard
  s.quadraticCurveTo(-0.09, -0.027, -0.089, -0.014);
  s.quadraticCurveTo(-0.088, -0.002, -0.094, 0.002);
  // Sleek slim dustcover rail shelf forward to muzzle
  s.lineTo(-0.164, 0.002);
  s.quadraticCurveTo(-0.17, 0.005, -0.168, 0.029);

  // Clean rectangular-rounded Glock trigger guard window cutout
  const hole = new THREE.Path();
  hole.moveTo(-0.022, 0.006);
  hole.lineTo(-0.08, 0.006);
  hole.quadraticCurveTo(-0.082, -0.018, -0.077, -0.021);
  hole.lineTo(-0.025, -0.021);
  hole.quadraticCurveTo(-0.02, -0.014, -0.022, 0.006);
  s.holes.push(hole);

  return createSideExtrude(s, 0.0295, 0.0022, 2);
}

/**
 * Vertex-sculpted ergonomic pistol grip with anatomical oval section,
 * contoured palm swell, distinct Gen 3/4 front finger grooves (-Z), and subtle heel flare.
 */
function createErgonomicGripGeo(
  w: number,
  h: number,
  d: number,
  fingerGrooves = true
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, h, 18, 16, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const t = THREE.MathUtils.clamp((uy + h * 0.5) / h, 0, 1); // 0 = bottom heel, 1 = top tang

    // Super-ellipse cross section (sleek rectangular-rounded Glock polymer grip)
    const ang = Math.atan2(uz, ux);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const p = 3.1;
    const superDenom = Math.max(1e-6, Math.pow(Math.abs(ca), p) + Math.pow(Math.abs(sa), p));
    const superScale = 1 / Math.pow(superDenom, 1 / p);
    const r = Math.hypot(ux, uz);

    // Subtle palm swell + crisp Glock grip taper
    const swellX = 1 + Math.sin(t * Math.PI) * 0.08 + (1 - t) * 0.04;
    const swellZ = 1 + Math.sin(t * Math.PI) * 0.07 - t * 0.04;

    let nx = ux * superScale * (w * 0.5) * swellX;
    let nz = uz * superScale * (d * 0.5) * swellZ;

    // Characteristic Glock hump at lower-mid backstrap (+Z)
    if (uz > 0.15 && r > 0.5) {
      nz += Math.sin(Math.pow(Math.max(0, 1 - t), 0.85) * Math.PI) * d * 0.095;
    }
    // Distinct Gen 3/4 front strap finger grooves (3 sculpted ridges on -Z)
    if (fingerGrooves && uz < -0.25 && r > 0.5 && t > 0.1 && t < 0.86) {
      const grooveWave = Math.sin(((t - 0.1) / 0.76) * Math.PI * 5.2) * 0.0029;
      nz += grooveWave;
    }

    pos.setXYZ(i, nx, uy, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Wide, flat stretched #64 tan rubber band contoured as a rounded super-ellipse loop
 * fitted tightly to the upgraded Glock 19 ergonomic grip cross-section (in XZ plane around Y axis).
 */
function createGlockRubberBandGeo(): THREE.BufferGeometry {
  const segs = 28;
  const p = 3.0;
  const sampleSuper = (rx: number, rz: number, a: number): [number, number] => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const s = 1 / Math.pow(Math.pow(Math.abs(ca), p) + Math.pow(Math.abs(sa), p), 1 / p);
    return [ca * s * rx, sa * s * rz];
  };

  const outer = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const [x, y] = sampleSuper(0.0196, 0.0322, a);
    if (i === 0) outer.moveTo(x, y);
    else outer.lineTo(x, y);
  }
  outer.closePath();

  const inner = new THREE.Path();
  for (let i = segs; i >= 0; i--) {
    const a = (i / segs) * Math.PI * 2;
    const [x, y] = sampleSuper(0.0152, 0.0268, a);
    if (i === segs) inner.moveTo(x, y);
    else inner.lineTo(x, y);
  }
  inner.closePath();
  outer.holes.push(inner);

  const bandHeight = 0.0046;
  const bevel = 0.001;
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: bandHeight,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -bandHeight * 0.5);
  // Map 2D (x, y) into horizontal (x, z) plane around the grip's vertical Y axis
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved 30-round 7.62x39 AK banana magazine as ONE continuous beveled arc
 * instead of stacked overlapping boxes.
 */
function createAkBananaMagGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Top feed lips sit near (z = -0.148, y = -0.006), curving forward & down to (-0.295, -0.305)
  s.moveTo(-0.184, -0.002);
  s.lineTo(-0.118, -0.006);
  // Inner (rear) banana curve
  s.bezierCurveTo(-0.126, -0.105, -0.165, -0.205, -0.236, -0.292);
  // Angled steel floorplate bottom
  s.lineTo(-0.298, -0.258);
  // Outer (front) banana curve
  s.bezierCurveTo(-0.232, -0.18, -0.194, -0.092, -0.184, -0.002);

  return createSideExtrude(s, 0.034, 0.0032, 2);
}

/**
 * Parametric spine for the curved 30-round 5.56x45mm translucent Lancer L5AWM magazine.
 * t = 0 at top steel feed lips inside magwell, t = 1 at bottom floorplate.
 * Shared by the outer translucent shell, all 30 double-stack rounds, anti-tilt follower,
 * and expanding internal zigzag spring so everything tracks the curve with zero clipping.
 */
export function sampleArMagCurve(t: number): { y: number; z: number; pitch: number } {
  const ct = Math.max(0, Math.min(1, t));
  const y = -0.008 - ct * 0.22;
  const z = -0.124 - Math.pow(ct, 1.85) * 0.044;
  // Derivative along curve for exact cartridge nose-up pitch
  const dy = -0.22;
  const dz = -1.85 * 0.044 * Math.pow(Math.max(0.0005, ct), 0.85);
  const pitch = Math.atan2(-dz, -dy);
  return { y, z, pitch };
}

/**
 * Gently curved 30-round 5.56 translucent Lancer L5AWM magazine body sampled from sampleArMagCurve.
 */
function createArPmagGeo(): THREE.BufferGeometry {
  const halfDepth = 0.033; // 66mm front-to-back outer profile (cleanly encloses 52mm 5.56x45mm rounds)
  const steps = 12;
  const frontPts: [number, number][] = [];
  const rearPts: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const { y, z, pitch } = sampleArMagCurve(t);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    // Front (-Z) and rear (+Z) edges perpendicular to spine curve
    frontPts.push([z - halfDepth * cosP, y + halfDepth * sinP]);
    rearPts.push([z + halfDepth * cosP, y - halfDepth * sinP]);
  }

  const s = new THREE.Shape();
  s.moveTo(frontPts[0][0], frontPts[0][1]);
  for (let i = 0; i <= steps; i++) {
    s.lineTo(rearPts[i][0], rearPts[i][1]);
  }
  for (let i = steps; i >= 0; i--) {
    s.lineTo(frontPts[i][0], frontPts[i][1]);
  }
  s.closePath();

  return createSideExtrude(s, 0.031, 0.0024, 2);
}

/**
 * Authentic 5.56x45mm NATO bottleneck brass cartridge casing (LatheGeometry).
 * Centered neatly for the 30rd magazine cavity: rear rim at z = +0.025, neck mouth at z = -0.013.
 */
function create556CasingGeo(): THREE.BufferGeometry {
  // Lathe revolves around +Y; rotateX(-PI/2) maps +Y -> -Z (muzzle forward)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0004, -0.025), // primer pocket base
    new THREE.Vector2(0.0044, -0.025), // extractor rim rear
    new THREE.Vector2(0.0044, -0.0232), // extractor rim front
    new THREE.Vector2(0.0036, -0.0226), // extractor groove
    new THREE.Vector2(0.0044, -0.0212), // casing web
    new THREE.Vector2(0.0043, -0.0025), // gentle tapered brass body
    new THREE.Vector2(0.0041, 0.005), // shoulder start
    new THREE.Vector2(0.0029, 0.0092), // authentic 23-deg 5.56 bottleneck shoulder
    new THREE.Vector2(0.00285, 0.0138), // crimped brass neck mouth
    new THREE.Vector2(0.0023, 0.0138),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Authentic 5.56mm FMJ spitzer copper projectile protruding cleanly from the brass neck.
 * Runs from z = -0.0132 to sharp ogive tip at z = -0.0265.
 */
function create556BulletGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.00265, 0.0132), // seated in neck
    new THREE.Vector2(0.00265, 0.0168), // bearing surface
    new THREE.Vector2(0.00225, 0.0205), // ogive curve
    new THREE.Vector2(0.00145, 0.0238),
    new THREE.Vector2(0.0005, 0.0262),
    new THREE.Vector2(0.00015, 0.0268), // sharp spitzer tip
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured anti-tilt 5.56 magazine follower with authentic stepped double-stack top shelf.
 */
function createArMagFollowerGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Cross section in (x, y) extruded along Z (length = 0.052)
  const hw = 0.0102;
  const hh = 0.0075;
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh * 0.35);
  s.lineTo(0.001, hh * 0.35);
  s.lineTo(0.001, hh); // raised left anti-tilt cartridge step
  s.lineTo(-hw, hh);
  s.closePath();

  const depth = 0.052;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted Russian birch AK lower handguard with rounded belly, classic ergonomic
 * side palm swells, and tapered front nose.
 */
function createAkHandguardGeo(): THREE.BufferGeometry {
  const len = 0.22;
  const geo = new THREE.CylinderGeometry(1, 1, len, 18, 12, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i); // along length -> will rotateX(PI/2) so +uy -> +Z (rear), -uy -> -Z (front)
    const uz = pos.getZ(i); // will become -Y after rotateX(PI/2)
    const t = (uy + len * 0.5) / len; // 0 = front muzzle end, 1 = rear receiver end

    // Ergonomic U-section with fuller rounded bottom and subtle palm swell at center
    const palmSwell = Math.sin(t * Math.PI) * 0.0065;
    const taper = 0.86 + t * 0.16;
    const wx = (0.028 * taper + palmSwell);
    const hy = 0.027 * (0.9 + t * 0.12);

    // Flatten top edge slightly where gas tube sits
    let ny = uz * hy;
    if (uz < -0.25) {
      ny *= 0.72;
    }

    pos.setXYZ(i, ux * wx, uy, ny);
  }
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Angled 45-degree stamped AK gas block profile.
 */
function createAkGasBlockGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.024, -0.026);
  s.lineTo(0.024, -0.026);
  s.lineTo(0.024, 0.032);
  s.lineTo(0.002, 0.034);
  s.lineTo(-0.024, 0.006);
  s.closePath();
  return createSideExtrude(s, 0.032, 0.0025, 2);
}

/**
 * Sculpted billet AR-15 upper receiver (chamfered octagonal crown instead of boxy brick).
 */
function createArUpperGeo(): THREE.BufferGeometry {
  const w = 0.052;
  const h = 0.052;
  const d = 0.275;
  const b = 0.0028;
  const hw = (w - b * 2) * 0.5;
  const hh = (h - b * 2) * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh * 0.3);
  s.lineTo(hw * 0.62, hh);
  s.lineTo(-hw * 0.62, hh);
  s.lineTo(-hw, hh * 0.3);
  s.closePath();

  const depth = d - b * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Forged billet AR-15 lower receiver side profile with rear buffer tower,
 * trigger guard recess, and angled flared magwell housing matching reference photo.
 */
function createArLowerGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Top deck meets upper receiver along y = 0.040 from z = -0.168 (front pivot) to z = +0.088 (buffer tower)
  s.moveTo(-0.168, 0.038);
  s.lineTo(0.062, 0.038);
  // Rear buffer receiver extension tower
  s.lineTo(0.068, 0.072);
  s.lineTo(0.088, 0.072);
  s.lineTo(0.088, 0.022);
  // Tang sweep down to pistol grip mounting shelf
  s.quadraticCurveTo(0.072, 0.004, 0.046, -0.006);
  s.lineTo(-0.006, -0.006);
  // Rear of trigger housing dipping into magwell rear wall
  s.lineTo(-0.076, -0.006);
  s.lineTo(-0.084, -0.022);
  // Angled flared magwell bottom lip
  s.lineTo(-0.164, -0.018);
  // Angled front magwell strap rising smoothly to front pivot lug
  s.lineTo(-0.172, 0.024);
  s.quadraticCurveTo(-0.173, 0.036, -0.168, 0.038);
  return createSideExtrude(s, 0.047, 0.0032, 2);
}

/**
 * Precision octagonal free-float M-LOK handguard with flat top rail deck and chamfered facets.
 */
function createArHandguardGeo(): THREE.BufferGeometry {
  const w = 0.056;
  const h = 0.062;
  const d = 0.335;
  const b = 0.0024;
  const hw = (w - b * 2) * 0.5;
  const hh = (h - b * 2) * 0.5;
  const c = 0.011;
  const s = new THREE.Shape();
  s.moveTo(-hw + c, -hh);
  s.lineTo(hw - c, -hh);
  s.lineTo(hw, -hh + c);
  s.lineTo(hw, hh - c);
  s.lineTo(hw - c * 1.15, hh);
  s.lineTo(-hw + c * 1.15, hh);
  s.lineTo(-hw, hh - c);
  s.lineTo(-hw, -hh + c);
  s.closePath();

  const depth = d - b * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Turned bare cylindrical AR pistol buffer tube with end-plate collar and rounded rubber endcap.
 */
function createArBufferTubeGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.0215, 0.0),
    new THREE.Vector2(0.0215, 0.014),
    new THREE.Vector2(0.0202, 0.016),
    new THREE.Vector2(0.0202, 0.246),
    new THREE.Vector2(0.0212, 0.252),
    new THREE.Vector2(0.0212, 0.264),
    new THREE.Vector2(0.0185, 0.271),
    new THREE.Vector2(0.001, 0.273),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Turned A2 birdcage 5.56 flash hider with crush washer, wrench flats collar & tapered muzzle crown.
 */
function createArFlashHiderGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0115, -0.032), // crush washer rear
    new THREE.Vector2(0.0142, -0.030),
    new THREE.Vector2(0.0142, -0.025),
    new THREE.Vector2(0.0156, -0.022), // wrench flat shoulder
    new THREE.Vector2(0.0156, -0.011),
    new THREE.Vector2(0.0146, -0.008), // cage neck
    new THREE.Vector2(0.0155, -0.005), // slotted flash cage body
    new THREE.Vector2(0.0155, 0.024),
    new THREE.Vector2(0.0138, 0.029), // chamfered muzzle crown
    new THREE.Vector2(0.009, 0.029),
    new THREE.Vector2(0.0086, 0.022),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Swept ergonomic Magpul AFG2 angled foregrip side profile.
 */
function createAngledForegripGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.056, 0.016);
  s.lineTo(0.054, 0.016);
  s.lineTo(0.044, -0.004);
  s.quadraticCurveTo(0.0, -0.012, -0.036, -0.026);
  // Hand-stop lip at front
  s.quadraticCurveTo(-0.052, -0.032, -0.058, -0.018);
  s.lineTo(-0.056, 0.016);
  return createSideExtrude(s, 0.03, 0.003, 2);
}

/**
 * Contoured SBA3 tactical pistol brace side profile with curved lower strut.
 */
function createSba3BraceGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.064, 0.028);
  s.lineTo(0.052, 0.03);
  s.quadraticCurveTo(0.06, 0.026, 0.058, -0.052);
  s.quadraticCurveTo(0.054, -0.062, 0.036, -0.06);
  s.lineTo(-0.024, -0.044);
  s.quadraticCurveTo(-0.058, -0.022, -0.064, 0.028);
  return createSideExtrude(s, 0.042, 0.004, 2);
}

/**
 * Rounded-arch open reflex / holographic optic hood (RMR or EOTech EXPS3)
 * with clean beveled outer arch and punched sight window.
 */
function createOpticHoodGeo(
  outerW: number,
  outerH: number,
  depth: number,
  wall: number
): THREE.BufferGeometry {
  const b = Math.min(0.0018, wall * 0.32);
  const hw = outerW * 0.5 - b;
  const hh = outerH * 0.5 - b;
  const r = Math.min(hw * 0.38, hh * 0.42);

  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.closePath();

  const iw = Math.max(0.004, hw - wall);
  const ih = Math.max(0.004, hh - wall);
  const ir = Math.min(iw * 0.35, ih * 0.35);
  const hole = new THREE.Path();
  hole.moveTo(-iw, -hh + wall * 0.55);
  hole.lineTo(iw, -hh + wall * 0.55);
  hole.lineTo(iw, ih - ir);
  hole.quadraticCurveTo(iw, ih, iw - ir, ih);
  hole.lineTo(-iw + ir, ih);
  hole.quadraticCurveTo(-iw, ih, -iw, ih - ir);
  hole.closePath();
  s.holes.push(hole);

  const id = Math.max(0.004, depth - b * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -id * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rounded-crown Mossberg 500 receiver (arched top tang blending smoothly into barrel).
 */
function createShotgunReceiverGeo(): THREE.BufferGeometry {
  const w = 0.052;
  const h = 0.076;
  const d = 0.285;
  const b = 0.003;
  const hw = (w - b * 2) * 0.5;
  const hh = (h - b * 2) * 0.5;

  const s = new THREE.Shape();
  s.moveTo(-hw + 0.004, -hh);
  s.lineTo(hw - 0.004, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + 0.005);
  s.lineTo(hw, hh * 0.35);
  s.quadraticCurveTo(hw, hh, 0, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh * 0.35);
  s.lineTo(-hw, -hh + 0.005);
  s.quadraticCurveTo(-hw, -hh, -hw + 0.004, -hh);

  const depth = d - b * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured Mossberg 500 tactical buttstock with sloped comb, wrist neck,
 * ergonomic sling slot cutout, and curved shoulder profile.
 */
function createShotgunStockGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Connects to receiver rear at (z = +0.095, y = 0.015), extends to butt at (z = +0.375)
  s.moveTo(0.088, 0.056);
  // Sloped top comb
  s.quadraticCurveTo(0.16, 0.048, 0.365, 0.028);
  // Gently concave shoulder butt
  s.quadraticCurveTo(0.354, -0.025, 0.368, -0.082);
  // Toe sweep back toward pistol grip wrist
  s.quadraticCurveTo(0.245, -0.042, 0.148, -0.016);
  s.lineTo(0.088, -0.005);
  s.closePath();

  // Tactical lightweight cutout in stock body
  const hole = new THREE.Path();
  hole.moveTo(0.22, 0.012);
  hole.lineTo(0.328, 0.006);
  hole.lineTo(0.328, -0.042);
  hole.lineTo(0.22, -0.018);
  hole.closePath();
  s.holes.push(hole);

  return createSideExtrude(s, 0.04, 0.005, 3);
}

/**
 * Deeply ribbed cylindrical Mossberg 500 pump forend (LatheGeometry with 7 rounded finger ribs).
 */
function createShotgunPumpGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const halfLen = 0.112;
  const steps = 42;
  pts.push(new THREE.Vector2(0.015, -halfLen));
  pts.push(new THREE.Vector2(0.0285, -halfLen + 0.008)); // front hand-stop lip
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = -halfLen + 0.014 + t * (halfLen * 2 - 0.028);
    // 7 smooth rounded traction ribs + gentle middle swell
    const swell = Math.sin(t * Math.PI) * 0.0022;
    const rib = Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), 0.7) * 0.0032;
    pts.push(new THREE.Vector2(0.0245 + swell + rib, z));
  }
  pts.push(new THREE.Vector2(0.0285, halfLen - 0.008)); // rear lip
  pts.push(new THREE.Vector2(0.015, halfLen));

  const geo = new THREE.LatheGeometry(pts, 18);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved machined trigger blade.
 */
function createCurvedTriggerGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.002, 0.014);
  s.lineTo(0.004, 0.014);
  s.quadraticCurveTo(0.001, 0.0, 0.008, -0.012);
  s.lineTo(0.003, -0.014);
  s.quadraticCurveTo(-0.004, 0.0, -0.002, 0.014);
  return createSideExtrude(s, 0.006, 0.001, 1);
}

// ============================================================================
// ANATOMICAL SCULPTED HAND & FOREARM GEOMETRIES (FPS & TPS)
// ============================================================================

/**
 * Anatomically sculpted FPS human palm (`side = 1` for right hand, `-1` for left hand).
 * Local space:
 *   +Z = wrist heel, -Z = knuckle ridge (toward fingers)
 *   +Y = back of hand (dorsal) / radial thumb edge depending on hand roll
 *   Inner grip face faces -X*side (right hand wraps left-ward around grip; left wraps right-ward).
 *   Features flat metacarpal dorsum, sculpted knuckle ridge, fleshy thenar thumb pad,
 *   hypothenar heel pad, and smooth wrist taper.
 */
function createSculptedPalmGeo(side: 1 | -1, segments = 16): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segments, Math.max(10, Math.round(segments * 0.75)));
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    // Base proportions: palm thickness along X (~0.030m), vertical height along Y (~0.072m),
    // wrist-to-knuckle length along Z (~0.088m) — hand oriented like gripping a vertical handle!
    // Outer back of hand faces +X*side; inner cupped palm faces -X*side; thumb edge is +Y; pinky edge is -Y.
    let x = ux * 0.0175;
    let y = uy * 0.041;
    let z = uz * 0.045;

    // Taper smoothly toward the wrist (+Z) and broaden across the metacarpal knuckles (-Z)
    const zNorm = (uz + 1) * 0.5; // 0 = knuckles (-Z), 1 = wrist (+Z)
    const widthProfile = 1.06 - zNorm * 0.24;
    y *= widthProfile;

    // Subtle arched knuckle line (index/middle slightly further forward than pinky)
    if (uz < 0) {
      const knuckleArc = Math.exp(-Math.pow((uy - 0.25) / 0.65, 2)) * 0.007;
      z -= knuckleArc * (-uz);
      // 4 subtle metacarpal knuckle bumps along back of hand
      if (ux * side > 0.1) {
        const kWave = Math.pow(Math.max(0, Math.cos((uy * 3.8 + 0.2) * Math.PI)), 2);
        x += side * kWave * 0.0022 * Math.max(0, -uz);
      }
    }

    // Cupped concave inner palm (-X*side) so it wraps organically around grips & handguards
    if (ux * side < 0) {
      const cup = Math.exp(-(uy * uy * 1.4 + uz * uz * 1.2)) * 0.0045;
      x += side * cup;
    }

    // Fleshy thenar eminence (thumb muscle pad on inner-top palm: +Y, +Z, inner -X*side)
    const thenar =
      Math.exp(-(Math.pow((uy - 0.52) / 0.45, 2) + Math.pow((uz - 0.18) / 0.52, 2)));
    if (ux * side < 0.2) {
      x -= side * thenar * 0.0085;
      y += thenar * 0.004;
    }

    // Hypothenar heel pad (pinky side heel: -Y, +Z)
    const hypo =
      Math.exp(-(Math.pow((uy + 0.62) / 0.42, 2) + Math.pow((uz - 0.32) / 0.48, 2)));
    if (ux * side < 0.2) {
      x -= side * hypo * 0.0048;
    }

    // Slight dorsal tendon plane flattening on back of hand (+X*side)
    if (ux * side > 0.45) {
      x *= 0.9;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered anatomical finger phalanx segment along -Z (pivot at base joint z = 0, tip at z = -len).
 * Includes subtle organic knuckle swelling at joints and realistic oval cross section.
 */
function createPhalanxGeo(
  rBase: number,
  rTip: number,
  len: number,
  isDistalTip = false
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  pts.push(new THREE.Vector2(0.0005, 0));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const baseR = THREE.MathUtils.lerp(rBase, rTip, t);
    // Subtle joint flare near base and organic pad bulge on distal fingertip
    const jointFlare = Math.exp(-Math.pow((t - 0.12) / 0.16, 2)) * rBase * 0.1;
    const tipRound = isDistalTip && t > 0.72 ? Math.cos(((t - 0.72) / 0.28) * (Math.PI * 0.48)) : 1;
    const padSwell = isDistalTip ? Math.sin(t * Math.PI) * rTip * 0.1 : 0;
    pts.push(new THREE.Vector2(Math.max(0.0008, (baseR + jointFlare + padSwell) * tipRound), t * len));
  }
  pts.push(new THREE.Vector2(0.0005, len));

  const geo = new THREE.LatheGeometry(pts, 10);
  // Orient along -Z from z=0 to z=-len, slightly wider across knuckle than thick
  geo.rotateX(-Math.PI / 2);
  geo.scale(0.92, 1.05, 1.0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Anatomically tapered FPS forearm sleeve (LatheGeometry with oval cross-section & cuff fold)
 * extending from z = 0 (cuff opening) back to z = +len (elbow/shoulder).
 */
function createFpsForearmGeo(len = 0.39): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = wrist cuff, 1 = upper forearm
    // Slight jacket cuff fold at t=0.05, muscular brachioradialis fullness at t=0.68
    const baseR = THREE.MathUtils.lerp(0.042, 0.062, Math.pow(t, 0.82));
    const cuffRim = Math.exp(-Math.pow((t - 0.03) / 0.035, 2)) * 0.0038;
    const crease = Math.sin(t * Math.PI * 5) * 0.0014 * (1 - t * 0.4);
    pts.push(new THREE.Vector2(baseR + cuffRim + crease, t * len));
  }
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.rotateX(Math.PI / 2);
  // Subtle oval forearm cross section
  geo.scale(1.06, 0.92, 1.0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Anatomically oval wrist transition (wider horizontally than vertically, with subtle ulna bump).
 */
function createFpsWristGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.028, 0),
    new THREE.Vector2(0.0305, 0.022),
    new THREE.Vector2(0.0335, 0.058),
    new THREE.Vector2(0.036, 0.072),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.rotateX(Math.PI / 2);
  geo.scale(0.84, 1.12, 1.0);
  geo.computeVertexNormals();
  return geo;
}

export const WEAPON_GEOS = {
  // Shared beveled utility primitives
  beveledBox: createBeveledBox,

  // Glock 19 Gen 3/4 sculpted parts (realistic slim proportions + compact rear switch)
  glockFrame: createGlockFrameGeo(),
  glockSlide: createGlockSlideGeo(0.032, 0.033, 0.228),
  glockGrip: createErgonomicGripGeo(0.0295, 0.122, 0.052, true),
  glockRubberBand: createGlockRubberBandGeo(),
  glockMagwell: createBeveledBox(0.0345, 0.011, 0.057, 0.0024, 0.003),
  glockExtMag: createBeveledBox(0.0235, 0.192, 0.0355, 0.0024, 0.0035),
  glockMagBase: createBeveledBox(0.0305, 0.019, 0.044, 0.0028, 0.004),
  glockLightBody: createBeveledBox(0.026, 0.02, 0.054, 0.0035, 0.004),
  glockSwitchBlock: createGlockSwitchBlockGeo(0.0225, 0.0235, 0.0125),
  rmrHood: createOpticHoodGeo(0.033, 0.032, 0.026, 0.0042),
  rmrBase: createBeveledBox(0.032, 0.007, 0.048, 0.0018, 0.003),

  // Micro Draco 7.62 sculpted parts
  akReceiver: createBeveledBox(0.05, 0.078, 0.335, 0.004, 0.005),
  akRearTrunnion: createBeveledBox(0.048, 0.074, 0.02, 0.0035, 0.004),
  akHandguard: createAkHandguardGeo(),
  akRetainer: createBeveledBox(0.06, 0.074, 0.02, 0.0035, 0.005),
  akGasBlock: createAkGasBlockGeo(),
  akRearSightBase: createBeveledBox(0.032, 0.02, 0.052, 0.0028, 0.003),
  akGrip: createErgonomicGripGeo(0.034, 0.126, 0.052, true),
  akBananaMag: createAkBananaMagGeo(),
  akBoltCarrier: createBeveledBox(0.012, 0.02, 0.104, 0.0022, 0.003),

  // AR-P 5.56 Tactical sculpted parts
  arUpper: createArUpperGeo(),
  arLower: createArLowerGeo(),
  arMagwell: createBeveledBox(0.055, 0.036, 0.088, 0.004, 0.005),
  arHandguard: createArHandguardGeo(),
  arBufferTube: createArBufferTubeGeo(),
  arFlashHider: createArFlashHiderGeo(),
  arBrace: createSba3BraceGeo(),
  arAfg: createAngledForegripGeo(),
  arPeq: createBeveledBox(0.032, 0.026, 0.088, 0.004, 0.005),
  arPmag: createArPmagGeo(),
  ar556Casing: create556CasingGeo(),
  ar556Bullet: create556BulletGeo(),
  arMagFollower: createArMagFollowerGeo(),
  arGrip: createErgonomicGripGeo(0.035, 0.124, 0.049, true),
  eotechBase: createBeveledBox(0.042, 0.015, 0.092, 0.003, 0.004),
  eotechBattery: createBeveledBox(0.034, 0.019, 0.042, 0.0035, 0.005),
  eotechHood: createOpticHoodGeo(0.048, 0.046, 0.06, 0.0055),

  // Mossberg 500 Pump Shotgun sculpted parts
  sgReceiver: createShotgunReceiverGeo(),
  sgStock: createShotgunStockGeo(),
  sgGrip: createErgonomicGripGeo(0.035, 0.116, 0.049, true),
  sgPump: createShotgunPumpGeo(),
  sgClamp: createBeveledBox(0.036, 0.066, 0.024, 0.004, 0.006),
  sgSaddle: createBeveledBox(0.01, 0.044, 0.202, 0.002, 0.003),
  sgFrontRamp: createBeveledBox(0.013, 0.017, 0.036, 0.0025, 0.003),

  // Shared firearm hardware
  curvedTrigger: createCurvedTriggerGeo(),
  triggerGuardBow: createBeveledBox(0.016, 0.006, 0.066, 0.0018, 0.002),

  // Sculpted Anatomical FPS Hand & Arm Parts
  fpsForearm: createFpsForearmGeo(0.4),
  fpsWrist: createFpsWristGeo(),
  fpsPalmRight: createSculptedPalmGeo(1, 18),
  fpsPalmLeft: createSculptedPalmGeo(-1, 18),
  // Individual phalanx segments for realistic 3-joint articulated fingers
  fingerProxIndex: createPhalanxGeo(0.0094, 0.0082, 0.036, false),
  fingerMidIndex: createPhalanxGeo(0.0082, 0.0072, 0.024, false),
  fingerDistIndex: createPhalanxGeo(0.0072, 0.0058, 0.021, true),
  fingerProxMid: createPhalanxGeo(0.0098, 0.0085, 0.04, false),
  fingerMidMid: createPhalanxGeo(0.0085, 0.0074, 0.026, false),
  fingerDistMid: createPhalanxGeo(0.0074, 0.006, 0.022, true),
  fingerProxPinky: createPhalanxGeo(0.0082, 0.0072, 0.03, false),
  fingerMidPinky: createPhalanxGeo(0.0072, 0.0062, 0.02, false),
  fingerDistPinky: createPhalanxGeo(0.0062, 0.005, 0.018, true),
  thumbProx: createPhalanxGeo(0.012, 0.0102, 0.036, false),
  thumbDist: createPhalanxGeo(0.0102, 0.0082, 0.03, true),
  fingernail: createBeveledBox(0.0022, 0.0085, 0.011, 0.0005, 0.002),

  // Optimized sculpted palms for Third-Person characters
  tpsPalmRight: createSculptedPalmGeo(1, 10),
  tpsPalmLeft: createSculptedPalmGeo(-1, 10),
};
