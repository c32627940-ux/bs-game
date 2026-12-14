import * as THREE from 'three';

/**
 * High-detail procedural vehicle geometry library for Zone 6: ATL Trenches.
 * All geometries are generated once and cached in module singletons for 60 FPS
 * performance with zero per-frame allocations.
 *
 * Vehicle local coordinate system:
 *   -Z = forward (front nose)
 *   +Z = backward (rear tail)
 *   +Y = up (0 = road surface)
 *   +X = right side
 */

export interface WheelGeoSet {
  tire: THREE.BufferGeometry;
  rimLip: THREE.BufferGeometry;
  rimBarrel: THREE.BufferGeometry;
  spokes: THREE.BufferGeometry;
  hub: THREE.BufferGeometry;
  rotor: THREE.BufferGeometry;
  caliper: THREE.BufferGeometry;
  fenderFlare: THREE.BufferGeometry;
}

/**
 * Helper: takes a 2D side-profile Shape where shape X = vehicle Z (-L/2 front .. +L/2 rear)
 * and shape Y = vehicle Y (height from road), extrudes it symmetrically along vehicle X,
 * and applies subtle 3D automotive planform curvature (nose taper, tail taper, tumblehome).
 */
function extrudeSideProfile(
  shape: THREE.Shape,
  fullWidth: number,
  bevelSize: number,
  bevelThickness: number,
  opts?: {
    noseZ?: number;
    tailZ?: number;
    noseTaper?: number;
    tailTaper?: number;
    topTumblehome?: number;
    tumbleStartY?: number;
    tumbleRangeY?: number;
    hoodCrownY?: number;
  }
): THREE.BufferGeometry {
  const depth = Math.max(0.06, fullWidth - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 2,
    bevelSize,
    bevelThickness,
    curveSegments: 14,
  });

  // Center extrusion along local Z, then rotate so shape X -> +Z, shape Y -> +Y, extrusion -> X
  geo.translate(0, 0, -depth * 0.5);
  geo.rotateY(-Math.PI / 2);

  if (opts) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const noseZ = opts.noseZ ?? -2.4;
    const tailZ = opts.tailZ ?? 2.4;
    const noseTaper = opts.noseTaper ?? 0.08;
    const tailTaper = opts.tailTaper ?? 0.06;
    const topTumble = opts.topTumblehome ?? 0.05;
    const tumbleStartY = opts.tumbleStartY ?? 0.55;
    const tumbleRangeY = opts.tumbleRangeY ?? 0.55;
    const hoodCrown = opts.hoodCrownY ?? 0.025;
    const halfW = fullWidth * 0.5;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const z = pos.getZ(i);

      let widthScale = 1.0;

      // Subtle aerodynamic planform taper at the front nose
      if (z < noseZ + 0.72) {
        const t = THREE.MathUtils.clamp((noseZ + 0.72 - z) / 0.72, 0, 1);
        widthScale -= noseTaper * t * t;
      }
      // Subtle taper at rear quarter/bumper
      if (z > tailZ - 0.65) {
        const t = THREE.MathUtils.clamp((z - (tailZ - 0.65)) / 0.65, 0, 1);
        widthScale -= tailTaper * t * t;
      }
      // Automotive tumblehome: upper beltline slopes gently inward
      if (y > tumbleStartY) {
        const ty = THREE.MathUtils.clamp((y - tumbleStartY) / tumbleRangeY, 0, 1);
        widthScale -= topTumble * ty * ty;
      }

      x *= widthScale;

      // Gentle lateral crown across the hood/trunk/roof center so flat tops catch highlights
      if (hoodCrown > 0 && y > tumbleStartY + tumbleRangeY * 0.45) {
        const xn = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.2, halfW), 0, 1);
        y += hoodCrown * (1 - xn * xn);
      }

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return geo;
}

/**
 * Helper: appends a smooth semicircular wheel-arch cutout along the bottom edge of a side-profile shape
 * moving from front (-Z) toward rear (+Z).
 */
function addWheelArchToShape(
  shape: THREE.Shape,
  axleZ: number,
  archRadius: number,
  archCenterY: number,
  bottomY: number
): void {
  const dy = Math.max(0, bottomY - archCenterY);
  const halfSpan = Math.sqrt(Math.max(0.01, archRadius * archRadius - dy * dy));
  const startAngle = Math.PI - Math.asin(THREE.MathUtils.clamp(dy / archRadius, -0.95, 0.95));
  const endAngle = Math.asin(THREE.MathUtils.clamp(dy / archRadius, -0.95, 0.95));
  shape.lineTo(axleZ - halfSpan, bottomY);
  shape.absarc(axleZ, archCenterY, archRadius, startAngle, endAngle, true);
}

/**
 * Muscle Sedan / APD Cruiser sculpted side-profile body shell (length ~4.88, width ~2.04)
 */
function buildChargerBodyGeo(): THREE.BufferGeometry {
  const L = 4.88;
  const halfL = L * 0.5;
  const frontAxle = -L * 0.31;
  const rearAxle = L * 0.31;
  const archR = 0.435;
  const bottomY = 0.25;

  const s = new THREE.Shape();
  // Start at front chin splitter
  s.moveTo(-halfL + 0.04, bottomY + 0.04);
  addWheelArchToShape(s, frontAxle, archR, 0.37, bottomY);
  // Rocker sill between axles
  addWheelArchToShape(s, rearAxle, archR, 0.37, bottomY);
  // Swept rear diffuser underside
  s.lineTo(halfL - 0.16, bottomY + 0.02);
  s.quadraticCurveTo(halfL + 0.02, bottomY + 0.06, halfL + 0.02, 0.48);
  // Rear fascia & subtle ducktail kick
  s.lineTo(halfL, 0.86);
  s.quadraticCurveTo(halfL - 0.04, 0.96, halfL - 0.18, 0.97);
  // Rear decklid / trunk
  s.lineTo(1.36, 0.98);
  // Muscular coke-bottle hip crease & beltline
  s.quadraticCurveTo(0.88, 0.95, 0.45, 0.935);
  s.lineTo(-0.84, 0.925);
  // Swept sculpted hood sloping forward toward aggressive nose
  s.quadraticCurveTo(-1.55, 0.915, -halfL + 0.24, 0.84);
  s.quadraticCurveTo(-halfL - 0.02, 0.78, -halfL - 0.02, 0.62);
  // Aggressive forward-leaning grille nose
  s.lineTo(-halfL + 0.01, 0.36);
  s.quadraticCurveTo(-halfL + 0.01, bottomY + 0.04, -halfL + 0.04, bottomY + 0.04);

  return extrudeSideProfile(s, 2.02, 0.065, 0.075, {
    noseZ: -halfL,
    tailZ: halfL,
    noseTaper: 0.1,
    tailTaper: 0.075,
    topTumblehome: 0.065,
    tumbleStartY: 0.56,
    tumbleRangeY: 0.44,
    hoodCrownY: 0.032,
  });
}

/**
 * Luxury / Tactical SUV sculpted lower body shell (length ~5.05, width ~2.20)
 */
function buildSuvBodyGeo(): THREE.BufferGeometry {
  const L = 5.05;
  const halfL = L * 0.5;
  const frontAxle = -L * 0.31;
  const rearAxle = L * 0.31;
  const archR = 0.5;
  const bottomY = 0.32;

  const s = new THREE.Shape();
  s.moveTo(-halfL + 0.05, bottomY + 0.05);
  addWheelArchToShape(s, frontAxle, archR, 0.43, bottomY);
  addWheelArchToShape(s, rearAxle, archR, 0.43, bottomY);
  s.lineTo(halfL - 0.14, bottomY + 0.04);
  s.quadraticCurveTo(halfL + 0.02, bottomY + 0.08, halfL + 0.02, 0.56);
  // Tall SUV rear tailgate fascia
  s.lineTo(halfL, 1.13);
  s.quadraticCurveTo(halfL - 0.04, 1.18, halfL - 0.14, 1.18);
  // Crisp horizontal SUV beltline
  s.lineTo(-0.98, 1.16);
  // Raised muscular SUV hood
  s.quadraticCurveTo(-1.72, 1.16, -halfL + 0.22, 1.11);
  s.quadraticCurveTo(-halfL - 0.01, 1.05, -halfL - 0.02, 0.86);
  s.lineTo(-halfL, 0.44);
  s.quadraticCurveTo(-halfL, bottomY + 0.05, -halfL + 0.05, bottomY + 0.05);

  return extrudeSideProfile(s, 2.18, 0.07, 0.08, {
    noseZ: -halfL,
    tailZ: halfL,
    noseTaper: 0.075,
    tailTaper: 0.055,
    topTumblehome: 0.05,
    tumbleStartY: 0.72,
    tumbleRangeY: 0.48,
    hoodCrownY: 0.028,
  });
}

/**
 * Crew-Cab Pickup Truck front + cab lower chassis (front bumper to behind cab)
 */
function buildPickupCabChassisGeo(): THREE.BufferGeometry {
  const L = 5.65;
  const halfL = L * 0.5;
  const frontAxle = -L * 0.31;
  const cabBackZ = -halfL + 3.56;
  const archR = 0.54;
  const bottomY = 0.38;

  const s = new THREE.Shape();
  s.moveTo(-halfL + 0.06, bottomY + 0.06);
  addWheelArchToShape(s, frontAxle, archR, 0.47, bottomY);
  s.lineTo(cabBackZ, bottomY);
  s.lineTo(cabBackZ, 1.23);
  s.lineTo(-1.12, 1.23);
  // Bold American truck hood
  s.quadraticCurveTo(-1.95, 1.23, -halfL + 0.24, 1.19);
  s.quadraticCurveTo(-halfL - 0.01, 1.13, -halfL - 0.02, 0.92);
  s.lineTo(-halfL, 0.52);
  s.quadraticCurveTo(-halfL, bottomY + 0.06, -halfL + 0.06, bottomY + 0.06);

  return extrudeSideProfile(s, 2.24, 0.065, 0.075, {
    noseZ: -halfL,
    tailZ: cabBackZ + 1.5, // keep cab rear flush without tapering
    noseTaper: 0.065,
    tailTaper: 0,
    topTumblehome: 0.04,
    tumbleStartY: 0.82,
    tumbleRangeY: 0.45,
    hoodCrownY: 0.03,
  });
}

/**
 * Pickup Truck sculpted side bed wall with integrated rear wheel arch cutout
 */
function buildPickupBedWallGeo(): THREE.BufferGeometry {
  const L = 5.65;
  const halfL = L * 0.5;
  const rearAxle = L * 0.31;
  const bedFrontZ = halfL - 2.08;
  const archR = 0.54;
  const bottomY = 0.39;

  const s = new THREE.Shape();
  s.moveTo(bedFrontZ, bottomY);
  addWheelArchToShape(s, rearAxle, archR, 0.47, bottomY);
  s.lineTo(halfL - 0.06, bottomY + 0.04);
  s.lineTo(halfL, bottomY + 0.14);
  s.lineTo(halfL, 1.22);
  s.lineTo(bedFrontZ, 1.22);
  s.lineTo(bedFrontZ, bottomY);

  return extrudeSideProfile(s, 0.2, 0.025, 0.025);
}

/**
 * Commercial Box Truck aerodynamic cab-over lower body
 */
function buildBoxTruckCabGeo(): THREE.BufferGeometry {
  const L = 6.5;
  const halfL = L * 0.5;
  const frontAxle = -L * 0.34;
  const cabBackZ = -halfL + 2.06;
  const archR = 0.55;
  const bottomY = 0.4;

  const s = new THREE.Shape();
  s.moveTo(-halfL + 0.08, bottomY + 0.05);
  addWheelArchToShape(s, frontAxle, archR, 0.48, bottomY);
  s.lineTo(cabBackZ, bottomY);
  s.lineTo(cabBackZ, 1.3);
  s.lineTo(-halfL + 0.28, 1.3);
  // Sloped cab-over commercial nose
  s.quadraticCurveTo(-halfL - 0.02, 1.22, -halfL - 0.02, 0.92);
  s.lineTo(-halfL + 0.02, 0.52);
  s.quadraticCurveTo(-halfL + 0.03, bottomY + 0.05, -halfL + 0.08, bottomY + 0.05);

  return extrudeSideProfile(s, 2.26, 0.06, 0.07, {
    noseZ: -halfL,
    tailZ: cabBackZ + 2,
    noseTaper: 0.055,
    tailTaper: 0,
    topTumblehome: 0.035,
    tumbleStartY: 0.85,
    tumbleRangeY: 0.48,
    hoodCrownY: 0.015,
  });
}

/**
 * Box Truck aerodynamic cab-top wind deflector fairing (bridges cab roof to tall cargo box)
 */
function buildBoxTruckFairingGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.75, 0);
  s.lineTo(0.42, 0);
  s.lineTo(0.42, 0.96);
  s.quadraticCurveTo(-0.18, 0.86, -0.75, 0.06);
  s.closePath();

  return extrudeSideProfile(s, 2.1, 0.05, 0.06, {
    noseZ: -0.75,
    tailZ: 0.42,
    noseTaper: 0.14,
    tailTaper: 0,
    topTumblehome: 0.1,
    tumbleStartY: 0.1,
    tumbleRangeY: 0.9,
    hoodCrownY: 0.04,
  });
}

/**
 * Beveled, gently domed vehicle roof cap
 */
function buildRoofCapGeo(width: number, length: number, thickness: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hl = length * 0.5;
  s.moveTo(-hl, 0);
  s.lineTo(hl, 0);
  s.quadraticCurveTo(hl - 0.06, thickness, hl - 0.22, thickness);
  s.quadraticCurveTo(0, thickness + 0.032, -hl + 0.24, thickness);
  s.quadraticCurveTo(-hl + 0.06, thickness, -hl, 0);

  return extrudeSideProfile(s, width, 0.03, 0.04, {
    noseZ: -hl,
    tailZ: hl,
    noseTaper: 0.04,
    tailTaper: 0.04,
    topTumblehome: 0.06,
    tumbleStartY: 0,
    tumbleRangeY: thickness + 0.04,
    hoodCrownY: 0.025,
  });
}

/**
 * Sculpted contoured bumper with rounded wrap-around corners and lower splitter edge
 */
function buildContouredBumperGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  const r = Math.min(0.18, depth * 0.85);
  s.moveTo(-hw + r, -depth * 0.5);
  s.lineTo(hw - r, -depth * 0.5);
  s.quadraticCurveTo(hw, -depth * 0.5, hw, depth * 0.5);
  s.lineTo(hw - r * 0.7, depth * 0.5);
  s.lineTo(hw - r, -depth * 0.12);
  s.lineTo(-hw + r, -depth * 0.12);
  s.lineTo(-hw + r * 0.7, depth * 0.5);
  s.lineTo(-hw, depth * 0.5);
  s.quadraticCurveTo(-hw, -depth * 0.5, -hw + r, -depth * 0.5);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.026,
    bevelThickness: 0.026,
    curveSegments: 10,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, height * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Muscle-car power bulge hood scoop with recessed intake mouth
 */
function buildHoodScoopGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.46, 0);
  s.lineTo(0.44, 0);
  s.quadraticCurveTo(0.15, 0.095, -0.36, 0.105);
  s.lineTo(-0.46, 0.03);
  s.closePath();

  return extrudeSideProfile(s, 0.72, 0.024, 0.035, {
    noseZ: -0.46,
    tailZ: 0.44,
    noseTaper: 0.12,
    tailTaper: 0.22,
    topTumblehome: 0.16,
    tumbleStartY: 0,
    tumbleRangeY: 0.11,
    hoodCrownY: 0.015,
  });
}

/**
 * Sculpted airfoil rear performance spoiler wing
 */
function buildSpoilerWingGeo(width: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Airfoil cross-section in Z-Y
  s.moveTo(-0.15, 0.015);
  s.quadraticCurveTo(-0.02, 0.055, 0.15, 0.07);
  s.lineTo(0.14, 0.028);
  s.quadraticCurveTo(0.0, 0.012, -0.15, 0.0);
  s.closePath();

  return extrudeSideProfile(s, width, 0.015, 0.025, {
    noseZ: -0.15,
    tailZ: 0.15,
    noseTaper: 0.04,
    tailTaper: 0.02,
    topTumblehome: 0,
    hoodCrownY: 0.012,
  });
}

/**
 * Sculpted aerodynamic side-view mirror housing
 */
function buildSideMirrorGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.045);
  s.quadraticCurveTo(0.17, -0.05, 0.185, 0.0);
  s.quadraticCurveTo(0.17, 0.055, 0.02, 0.05);
  s.quadraticCurveTo(-0.02, 0.045, 0, -0.045);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.018,
    bevelThickness: 0.02,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.04);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted contoured bucket seat back with side bolsters
 */
function buildBucketSeatBackGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.22, -0.04);
  s.lineTo(-0.24, 0.04);
  s.quadraticCurveTo(-0.19, 0.09, -0.14, 0.05);
  s.lineTo(0.14, 0.05);
  s.quadraticCurveTo(0.19, 0.09, 0.24, 0.04);
  s.lineTo(0.22, -0.04);
  s.quadraticCurveTo(0, -0.07, -0.22, -0.04);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.44,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.022,
    bevelThickness: 0.025,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.22, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek aerodynamic LED police lightbar pod
 */
function buildLightbarPodGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.11, 0);
  s.lineTo(0.11, 0);
  s.quadraticCurveTo(0.12, 0.065, 0.07, 0.085);
  s.lineTo(-0.07, 0.085);
  s.quadraticCurveTo(-0.12, 0.065, -0.11, 0);

  return extrudeSideProfile(s, 0.56, 0.018, 0.025);
}

/**
 * High-detail contoured radial wheel, deep-dish concave alloy barrel, 5 split Y-spokes,
 * lug-nut center hub, ventilated brake rotor, and Brembo caliper!
 */
function buildWheelGeoSet(wheelR: number, tireW: number): WheelGeoSet {
  const halfW = tireW * 0.5;
  const rimR = wheelR * 0.65;

  // 1. Contoured Radial Tire via LatheGeometry (axis Y -> rotated to X!)
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.96, -halfW * 0.86),
    new THREE.Vector2(rimR + (wheelR - rimR) * 0.35, -halfW * 0.99),
    new THREE.Vector2(wheelR * 0.94, -halfW * 0.95),
    new THREE.Vector2(wheelR * 0.995, -halfW * 0.78),
    new THREE.Vector2(wheelR, -halfW * 0.42),
    new THREE.Vector2(wheelR * 1.003, 0),
    new THREE.Vector2(wheelR, halfW * 0.42),
    new THREE.Vector2(wheelR * 0.995, halfW * 0.78),
    new THREE.Vector2(wheelR * 0.94, halfW * 0.95),
    new THREE.Vector2(rimR + (wheelR - rimR) * 0.35, halfW * 0.99),
    new THREE.Vector2(rimR * 0.96, halfW * 0.86),
  ];
  const tire = new THREE.LatheGeometry(tirePts, 28);
  tire.rotateZ(Math.PI / 2);
  tire.computeVertexNormals();

  // 2. Stepped polished alloy outer lip ring
  const lipPts: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.92, -halfW * 0.92),
    new THREE.Vector2(rimR * 1.02, -halfW * 0.92),
    new THREE.Vector2(rimR * 1.02, -halfW * 0.72),
    new THREE.Vector2(rimR * 0.94, -halfW * 0.64),
    new THREE.Vector2(rimR * 0.94, halfW * 0.64),
    new THREE.Vector2(rimR * 1.02, halfW * 0.72),
    new THREE.Vector2(rimR * 1.02, halfW * 0.92),
    new THREE.Vector2(rimR * 0.92, halfW * 0.92),
  ];
  const rimLip = new THREE.LatheGeometry(lipPts, 24);
  rimLip.rotateZ(Math.PI / 2);
  rimLip.computeVertexNormals();

  // 3. Recessed inner wheel barrel (dark inner drum behind spokes)
  const rimBarrel = new THREE.CylinderGeometry(rimR * 0.93, rimR * 0.93, tireW * 0.68, 22);
  rimBarrel.rotateZ(Math.PI / 2);

  // 4. Sculpted 5 Split Y-Spokes (10-spoke motorsport star pattern extruded cleanly!)
  const starShape = new THREE.Shape();
  const innerHubR = rimR * 0.34;
  const outerSpokeR = rimR * 0.96;
  const numArms = 5;

  // Build one unified multi-spoke polygon by creating a circular ring with 5 large + 5 small cutouts
  starShape.absarc(0, 0, outerSpokeR, 0, Math.PI * 2, false);
  for (let i = 0; i < numArms; i++) {
    const a0 = (i / numArms) * Math.PI * 2;
    const nextA = ((i + 1) / numArms) * Math.PI * 2;

    // Wide window between Y-spokes
    const wHole = new THREE.Path();
    const wa1 = a0 + 0.24;
    const wa2 = nextA - 0.24;
    wHole.moveTo(Math.cos(wa1) * (innerHubR + 0.012), Math.sin(wa1) * (innerHubR + 0.012));
    wHole.lineTo(Math.cos(wa1 + 0.06) * (outerSpokeR - 0.025), Math.sin(wa1 + 0.06) * (outerSpokeR - 0.025));
    wHole.absarc(0, 0, outerSpokeR - 0.025, wa1 + 0.06, wa2 - 0.06, false);
    wHole.lineTo(Math.cos(wa2) * (innerHubR + 0.012), Math.sin(wa2) * (innerHubR + 0.012));
    wHole.absarc(0, 0, innerHubR + 0.012, wa2, wa1, true);
    starShape.holes.push(wHole);

    // Narrow Y-split pocket inside each spoke pair
    const yHole = new THREE.Path();
    const mid = a0;
    const ya1 = mid - 0.13;
    const ya2 = mid + 0.13;
    yHole.moveTo(Math.cos(mid) * (innerHubR + 0.048), Math.sin(mid) * (innerHubR + 0.048));
    yHole.lineTo(Math.cos(ya1) * (outerSpokeR - 0.028), Math.sin(ya1) * (outerSpokeR - 0.028));
    yHole.absarc(0, 0, outerSpokeR - 0.028, ya1, ya2, false);
    yHole.closePath();
    starShape.holes.push(yHole);
  }

  const spokes = new THREE.ExtrudeGeometry(starShape, {
    depth: tireW * 0.72,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.012,
    curveSegments: 16,
  });
  spokes.translate(0, 0, -tireW * 0.36);
  spokes.rotateY(Math.PI / 2);
  // Concave dish: gently pull inner hub vertices inward along |X|
  {
    const pos = spokes.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(y, z);
      const dish = THREE.MathUtils.clamp(1 - r / outerSpokeR, 0, 1);
      pos.setX(i, x * (1 - dish * 0.18));
    }
    pos.needsUpdate = true;
    spokes.computeVertexNormals();
  }

  // 5. Center cap hub
  const hubPts: THREE.Vector2[] = [
    new THREE.Vector2(0, -halfW * 0.86),
    new THREE.Vector2(rimR * 0.24, -halfW * 0.86),
    new THREE.Vector2(rimR * 0.28, -halfW * 0.72),
    new THREE.Vector2(rimR * 0.28, halfW * 0.72),
    new THREE.Vector2(rimR * 0.24, halfW * 0.86),
    new THREE.Vector2(0, halfW * 0.86),
  ];
  const hub = new THREE.LatheGeometry(hubPts, 16);
  hub.rotateZ(Math.PI / 2);

  // 6. Ventilated brake rotor disc
  const rotor = new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, tireW * 0.56, 20);
  rotor.rotateZ(Math.PI / 2);

  // 7. Curved Brembo-style multi-piston brake caliper
  const calShape = new THREE.Shape();
  const crInner = rimR * 0.52;
  const crOuter = rimR * 0.86;
  calShape.absarc(0, 0, crOuter, -0.45, 0.55, false);
  calShape.absarc(0, 0, crInner, 0.55, -0.45, true);
  calShape.closePath();
  const caliper = new THREE.ExtrudeGeometry(calShape, {
    depth: tireW * 0.74,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.01,
    bevelThickness: 0.012,
    curveSegments: 10,
  });
  caliper.translate(0, 0, -tireW * 0.37);
  caliper.rotateY(Math.PI / 2);

  // 8. Flared wheel-arch overfender eyebrow
  const fenderFlare = new THREE.TorusGeometry(wheelR + 0.068, 0.048, 8, 18, Math.PI * 1.06);
  fenderFlare.rotateZ(-0.03 * Math.PI);
  fenderFlare.rotateY(Math.PI / 2);

  return { tire, rimLip, rimBarrel, spokes, hub, rotor, caliper, fenderFlare };
}

class VehicleGeometryCache {
  readonly chargerBody = buildChargerBodyGeo();
  readonly suvBody = buildSuvBodyGeo();
  readonly pickupCabChassis = buildPickupCabChassisGeo();
  readonly pickupBedWall = buildPickupBedWallGeo();
  readonly boxTruckCab = buildBoxTruckCabGeo();
  readonly boxTruckFairing = buildBoxTruckFairingGeo();

  readonly chargerRoof = buildRoofCapGeo(1.78, 1.74, 0.075);
  readonly suvRoof = buildRoofCapGeo(1.94, 2.78, 0.08);
  readonly pickupRoof = buildRoofCapGeo(1.98, 1.66, 0.08);
  readonly boxTruckRoof = buildRoofCapGeo(2.0, 1.58, 0.08);

  readonly chargerBumper = buildContouredBumperGeo(2.06, 0.24, 0.24);
  readonly suvBumper = buildContouredBumperGeo(2.22, 0.26, 0.24);
  readonly pickupBumper = buildContouredBumperGeo(2.3, 0.28, 0.26);
  readonly boxTruckBumper = buildContouredBumperGeo(2.3, 0.28, 0.24);

  readonly hoodScoop = buildHoodScoopGeo();
  readonly chargerSpoiler = buildSpoilerWingGeo(1.92);
  readonly suvRearSpoiler = buildSpoilerWingGeo(1.88);
  readonly sideMirror = buildSideMirrorGeo();
  readonly bucketSeatBack = buildBucketSeatBackGeo();
  readonly lightbarPod = buildLightbarPodGeo();

  private wheelCache = new Map<string, WheelGeoSet>();

  getWheelSet(wheelR: number, tireW: number): WheelGeoSet {
    const key = `${wheelR.toFixed(3)}_${tireW.toFixed(3)}`;
    let set = this.wheelCache.get(key);
    if (!set) {
      set = buildWheelGeoSet(wheelR, tireW);
      this.wheelCache.set(key, set);
    }
    return set;
  }
}

let cachedVehicleGeos: VehicleGeometryCache | null = null;

export function getVehicleGeos(): VehicleGeometryCache {
  if (!cachedVehicleGeos) {
    cachedVehicleGeos = new VehicleGeometryCache();
  }
  return cachedVehicleGeos;
}
