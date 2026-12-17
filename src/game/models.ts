import * as THREE from 'three';
import { FactionId, GANGS, GangId, HandSignPose, VehicleStyle, WeaponId } from './types';
import { CHAR_GEOS } from './characterGeometry';
import { WEAPON_GEOS, sampleArMagCurve } from './weaponGeometry';
import { getVehicleGeos } from './vehicleGeometry';
import {
  getCharacterFaceTexture,
  getEyeIrisTexture,
  getGarmentDetailTexture,
  getTattooSkinTexture,
} from './characterTextures';

export type WeaponGripStyle = 'pistol_support' | 'ak_forend' | 'ar_cclamp' | 'pump_forend';
export type FpsGripOrEmotePose = WeaponGripStyle | 'holstered' | 'taunt' | HandSignPose;

export interface TpsArmPose {
  rightArmX: number;
  leftArmX: number;
  leftArmZ: number;
  rightElbowX: number;
  leftElbowX: number;
}

export interface WeaponRig {
  group: THREE.Group;
  muzzle: THREE.Object3D;
  muzzleFlash: THREE.Group;
  slideOrBolt?: THREE.Object3D;
  slideRestZ: number;
  chargingHandle?: THREE.Object3D;
  chargingHandleRestZ?: number;
  magGroup?: THREE.Group;
  setMagAmmo?: (inMag: number, maxMag: number, feedPulse?: number) => void;
  setFireSelector?: (binaryMode: boolean) => void;
  sightY: number;
  adsZ: number;
  leftHandOffset: THREE.Vector3;
  leftHandTracksSlide?: boolean;
  laserBeam?: THREE.Mesh;
  /** Per-weapon first-person hip framing */
  fpsHipPos: THREE.Vector3;
  fpsHipRot: THREE.Euler;
  /** Per-weapon right shooting hand placement & angle (in weapon local space) */
  rightHandPos: THREE.Vector3;
  rightHandRot: THREE.Euler;
  /** Per-weapon left support hand placement & angle (in weapon local space) */
  leftHandPos: THREE.Vector3;
  leftHandRot: THREE.Euler;
  gripStyle: WeaponGripStyle;
  /** Per-weapon third-person palm alignment offset & upper-body stance */
  tpsMountOffset: THREE.Vector3;
  tpsArmPose: TpsArmPose;
}

export interface FpsArmsRig {
  group: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  cashProp: THREE.Group;
  leftRestPos: THREE.Vector3;
  leftRestRot: THREE.Euler;
  rightRestPos: THREE.Vector3;
  rightRestRot: THREE.Euler;
  applyGripPose: (style: FpsGripOrEmotePose) => void;
  setTriggerPull: (amount: number) => void;
}

export type HitZone = 'head' | 'torso' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoPivot: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHand?: THREE.Group;
  rightHand?: THREE.Group;
  cashProp?: THREE.Group;
  bluntProp?: THREE.Group;
  bluntTip?: THREE.Object3D;
  bluntEmberMat?: THREE.MeshStandardMaterial;
  leanCupProp?: THREE.Group;
  phoneProp?: THREE.Group;
  applyHandPose?: (pose: HandSignPose) => void;
  weaponMount: THREE.Group;
  weaponRig: WeaponRig;
  headHitbox: THREE.Mesh;
  bodyHitbox: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  contactShadow: THREE.Mesh;
  addWound: (worldPoint: THREE.Vector3, isHeadshot: boolean) => HitZone;
  clearWounds: () => void;
}

export interface CharacterPbrMaps {
  fabricNormal?: THREE.Texture;
  fabricRoughness?: THREE.Texture;
  metalNormal?: THREE.Texture;
  metalRoughness?: THREE.Texture;
  skinNormal?: THREE.Texture;
  dripCapTex?: THREE.Texture;
  backpackTex?: THREE.Texture;
  isPlayer?: boolean;
}

const SKIN_TONES = [0x8d5524, 0x6f3f1d, 0xd8a882, 0xb8865c, 0xc9966b, 0x7a4822];

interface WeaponMaterialPalette {
  gunMetal: THREE.MeshPhysicalMaterial;
  bluedSteel: THREE.MeshPhysicalMaterial;
  darkPolymer: THREE.MeshStandardMaterial;
  chromeSteel: THREE.MeshPhysicalMaterial;
  goldTin: THREE.MeshPhysicalMaterial;
  brassMat: THREE.MeshPhysicalMaterial;
  copperMat: THREE.MeshPhysicalMaterial;
  rubberBandMat: THREE.MeshStandardMaterial;
  clearMagMat: THREE.MeshPhysicalMaterial;
  gangCerakote: THREE.MeshPhysicalMaterial;
  gangAnodized: THREE.MeshPhysicalMaterial;
  gangPolymer: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshPhysicalMaterial;
  darkWalnutMat: THREE.MeshPhysicalMaterial;
  bandanaMat: THREE.MeshStandardMaterial;
  opticGlassMat: THREE.MeshPhysicalMaterial;
  tritiumGreen: THREE.MeshBasicMaterial;
  whiteSightMat: THREE.MeshBasicMaterial;
  reticleMat: THREE.MeshBasicMaterial;
  tacLensMat: THREE.MeshBasicMaterial;
  laserMat: THREE.MeshBasicMaterial;
  flashMatCore: THREE.MeshBasicMaterial;
  flashMatOuter: THREE.MeshBasicMaterial;
}

const _paisleyTexCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates an authentic woven-cotton paisley gang bandana/flag CanvasTexture
 * colored per gang (Zone 6 Red, 4PF Royal Blue, YSL Slime Green, Southside Gold, APD Navy).
 */
function getPaisleyBandanaTexture(faction?: FactionId): THREE.CanvasTexture {
  const key = faction ?? 'default';
  const cached = _paisleyTexCache.get(key);
  if (cached) return cached;

  const palette: Record<string, { base: string; deep: string; light: string }> = {
    eastside: { base: '#c4242f', deep: '#7f121a', light: '#f4727b' }, // Zone 6 4L — Crimson Red
    westend:  { base: '#2563eb', deep: '#1e3a8a', light: '#93c5fd' }, // Westside 4PF — Royal Blue
    edgewood: { base: '#15803d', deep: '#0a4a22', light: '#4ade80' }, // YSL Slime — Slime Green
    oldnatl:  { base: '#ca8a04', deep: '#713f12', light: '#fde047' }, // Southside 85s — Black & Gold
    apd:      { base: '#0f172a', deep: '#090d16', light: '#38bdf8' }, // APD Dark Navy
    default:  { base: '#b91c1c', deep: '#6b1010', light: '#f87171' },
  };
  const colors = palette[key] ?? palette.default;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich cotton cloth base + subtle diagonal fabric weave
    ctx.fillStyle = colors.base;
    ctx.fillRect(0, 0, size, size);

    // Subtle cloth fold shading bands (matching tight bandana folds around Draco wood)
    const foldGrad = ctx.createLinearGradient(0, 0, size, 0);
    foldGrad.addColorStop(0.0, 'rgba(0,0,0,0.28)');
    foldGrad.addColorStop(0.18, 'rgba(255,255,255,0.08)');
    foldGrad.addColorStop(0.45, 'rgba(0,0,0,0.16)');
    foldGrad.addColorStop(0.68, 'rgba(255,255,255,0.1)');
    foldGrad.addColorStop(1.0, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, 0, size, size);

    // Cotton cross-hatch micro-weave
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Classic bandana double-border filigree strips (visible across the wrapped ribbon)
    for (const bandY of [28, 128, 224]) {
      ctx.fillStyle = colors.deep;
      ctx.fillRect(0, bandY - 12, size, 24);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, bandY - 10);
      ctx.lineTo(size, bandY - 10);
      ctx.moveTo(0, bandY + 10);
      ctx.lineTo(size, bandY + 10);
      ctx.stroke();

      // Repeating white diamond & dot chain inside bandana border
      for (let x = 8; x < size; x += 16) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(x, bandY - 6);
        ctx.lineTo(x + 5, bandY);
        ctx.lineTo(x, bandY + 6);
        ctx.lineTo(x - 5, bandY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(x, bandY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Authentic curved Paisley Teardrops with dark ink outline + white scrollwork
    const drawPaisley = (cx: number, cy: number, scale: number, rot: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.scale(scale, scale);

      // Outer dark-ink outline
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.bezierCurveTo(18, -16, 20, 12, 0, 22);
      ctx.bezierCurveTo(-18, 14, -15, -10, -2, -18);
      ctx.bezierCurveTo(-8, -22, -4, -28, 4, -27);
      ctx.closePath();
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#f8fafc';
      ctx.stroke();

      // Inner gang-accent & white teardrop filigree
      ctx.beginPath();
      ctx.arc(0, 4, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = colors.light;
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 4, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();

      // Scalloped white dots curving around the paisley rim
      ctx.fillStyle = '#f8fafc';
      for (let a = -1.2; a <= 4.1; a += 0.65) {
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, 3 + Math.sin(a) * 14, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const motifs: [number, number, number, number][] = [
      [34, 78, 0.92, 0.4],
      [96, 76, 0.85, -0.55],
      [160, 79, 0.94, 0.35],
      [222, 76, 0.86, -0.45],
      [42, 176, 0.9, -0.4],
      [108, 178, 0.94, 0.45],
      [174, 174, 0.86, -0.5],
      [234, 178, 0.9, 0.38],
    ];
    for (const [mx, my, ms, mr] of motifs) {
      drawPaisley(mx, my, ms, mr);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.15);
  tex.anisotropy = 4;
  _paisleyTexCache.set(key, tex);
  return tex;
}

const _weaponPaletteCache = new Map<string, WeaponMaterialPalette>();
const _sharedFlashCoreGeo = (() => {
  const g = new THREE.OctahedronGeometry(0.072, 0);
  g.scale(0.85, 0.85, 2.2);
  return g;
})();
const _sharedFlashOuterGeo = new THREE.OctahedronGeometry(0.105, 0);
const _sharedMagSpringWireGeo = new THREE.CylinderGeometry(0.001, 0.001, 1, 6);
const _sharedArFollowerMat = new THREE.MeshStandardMaterial({
  color: 0xd95f2b,
  metalness: 0.05,
  roughness: 0.62,
  envMapIntensity: 0.55,
});
// Zero-allocation scratch objects for live 30-round magazine instance updates
const _magDummy = new THREE.Object3D();
const _magPosA = new THREE.Vector3();
const _magPosB = new THREE.Vector3();
const _magMid = new THREE.Vector3();
const _magDir = new THREE.Vector3();
const _magUp = new THREE.Vector3(0, 1, 0);
const _magQuat = new THREE.Quaternion();

function getWeaponPalette(
  faction?: FactionId,
  woodGrainTex?: THREE.Texture,
  metalNormalTex?: THREE.Texture,
  metalRoughnessTex?: THREE.Texture
): WeaponMaterialPalette {
  const key = `${faction ?? 'default'}_${woodGrainTex ? 'w' : '0'}_${metalNormalTex ? 'n' : '0'}`;
  const cached = _weaponPaletteCache.get(key);
  if (cached) return cached;

  const gangCfg =
    faction && faction !== 'apd' && faction !== 'civilian' ? GANGS[faction] : null;
  const isApdGun = faction === 'apd';
  // Image 1 inspired anodized CNC accent (cobalt/electric blue default/WestEnd, crimson Eastside, emerald Edgewood, burnt orange OldNatl)
  const gangBrightColor =
    faction === 'westend'
      ? 0x2563eb
      : faction === 'eastside'
      ? 0xdc2626
      : faction === 'edgewood'
      ? 0x10b981
      : faction === 'oldnatl'
      ? 0xea580c
      : isApdGun
      ? 0x38bdf8
      : 0x2563eb;
  const gangSubtleDark = gangCfg ? 0x1a1d23 : isApdGun ? 0x18202c : 0x1a1d23;

  const palette: WeaponMaterialPalette = {
    // Forged matte anodized aluminum / parkerized receiver steel
    gunMetal: new THREE.MeshPhysicalMaterial({
      color: 0x23272f,
      metalness: 0.62,
      roughness: 0.58,
      roughnessMap: metalRoughnessTex || null,
      anisotropy: 0.28,
      clearcoat: 0,
      clearcoatRoughness: 0.5,
      normalMap: metalNormalTex || null,
      normalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 0.44,
    }),
    // Deep matte black parkerized / Melonite nitride slide & barrel steel
    bluedSteel: new THREE.MeshPhysicalMaterial({
      color: 0x171a20,
      metalness: 0.6,
      roughness: 0.54,
      roughnessMap: metalRoughnessTex || null,
      anisotropy: 0.32,
      clearcoat: 0,
      clearcoatRoughness: 0.48,
      normalMap: metalNormalTex || null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      envMapIntensity: 0.46,
    }),
    // Stippled matte tactical polymer frame & grip (Glock Gen 5 / Magpul polymer)
    darkPolymer: new THREE.MeshStandardMaterial({
      color: 0x16181c,
      metalness: 0.04,
      roughness: 0.9,
      normalMap: metalNormalTex || null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      envMapIntensity: 0.22,
    }),
    // Brushed stainless steel for AR BCG, chamber block, slide wear & pins
    chromeSteel: new THREE.MeshPhysicalMaterial({
      color: 0xbcc4ce,
      metalness: 0.78,
      roughness: 0.38,
      anisotropy: 0.42,
      clearcoat: 0.1,
      envMapIntensity: 0.62,
    }),
    goldTin: new THREE.MeshPhysicalMaterial({
      color: 0xd9ad3c,
      metalness: 0.82,
      roughness: 0.36,
      anisotropy: 0.38,
      clearcoat: 0.12,
      envMapIntensity: 0.68,
    }),
    brassMat: new THREE.MeshPhysicalMaterial({
      color: 0xd4a442,
      metalness: 0.78,
      roughness: 0.42,
      clearcoat: 0.06,
      envMapIntensity: 0.56,
    }),
    copperMat: new THREE.MeshPhysicalMaterial({
      color: 0xc27038,
      metalness: 0.76,
      roughness: 0.44,
      envMapIntensity: 0.52,
    }),
    // Warm tan stretched #64 rubber bands wrapped around Glock 19 grip
    rubberBandMat: new THREE.MeshStandardMaterial({
      color: 0xd1ad72,
      metalness: 0.0,
      roughness: 0.92,
      envMapIntensity: 0.18,
    }),
    // Translucent smoky Lancer/ETS polymer magazine revealing brass cartridges inside
    clearMagMat: new THREE.MeshPhysicalMaterial({
      color: 0xbcc6d1,
      metalness: 0.02,
      roughness: 0.32,
      transparent: true,
      opacity: 0.26,
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      depthWrite: false,
      envMapIntensity: 0.48,
    }),
    // Authentic dark matte forged receiver finish
    gangCerakote: new THREE.MeshPhysicalMaterial({
      color: gangSubtleDark,
      metalness: 0.56,
      roughness: 0.6,
      roughnessMap: metalRoughnessTex || null,
      anisotropy: 0.25,
      clearcoat: 0,
      clearcoatRoughness: 0.5,
      normalMap: metalNormalTex || null,
      normalScale: new THREE.Vector2(0.3, 0.3),
      envMapIntensity: 0.42,
    }),
    // Crisp satin CNC anodized aluminum accents (Glock switch backplate, stick mag basepad, AR controls)
    gangAnodized: new THREE.MeshPhysicalMaterial({
      color: gangBrightColor,
      metalness: 0.68,
      roughness: 0.44,
      anisotropy: 0.35,
      clearcoat: 0.12,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.55,
    }),
    gangPolymer: new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      metalness: 0.04,
      roughness: 0.88,
      normalMap: metalNormalTex || null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      envMapIntensity: 0.22,
    }),
    woodMat: new THREE.MeshPhysicalMaterial({
      color: woodGrainTex ? 0xd8b490 : 0x6b3a1d,
      map: woodGrainTex || null,
      metalness: 0.02,
      roughness: 0.74,
      clearcoat: 0.06,
      clearcoatRoughness: 0.54,
      envMapIntensity: 0.26,
    }),
    // Deep matte-oiled Romanian walnut wood for Micro Draco forend
    darkWalnutMat: new THREE.MeshPhysicalMaterial({
      color: woodGrainTex ? 0x8a5836 : 0x4c2712,
      map: woodGrainTex || null,
      metalness: 0.01,
      roughness: 0.78,
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
      envMapIntensity: 0.24,
    }),
    // Matte woven cotton paisley gang bandana flag wrapped around Micro Draco handguard
    bandanaMat: new THREE.MeshPhysicalMaterial({
      map: getPaisleyBandanaTexture(faction),
      roughness: 0.94,
      metalness: 0.0,
      sheen: 0.22,
      sheenRoughness: 0.88,
      envMapIntensity: 0.18,
    }),
    opticGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      metalness: 0.06,
      roughness: 0.14,
      transparent: true,
      opacity: 0.24,
      clearcoat: 0.35,
      iridescence: 0.35,
      iridescenceIOR: 1.38,
      envMapIntensity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    tritiumGreen: new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
    whiteSightMat: new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }),
    reticleMat: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    tacLensMat: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
    laserMat: new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    flashMatCore: new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    flashMatOuter: new THREE.MeshBasicMaterial({
      color: 0xffa630,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  };

  _weaponPaletteCache.set(key, palette);
  return palette;
}

/**
 * Builds a sleek, chamfered multi-part 3D firearm model with cached beveled/contoured
 * real-steel silhouettes (zero boxy blocks), anisotropic PBR steel & gang cerakote finishes,
 * precision iron/reflex/holographic optics aligned to exact sightY, reciprocating bolts/pumps,
 * and per-weapon FPS & TPS hand placement transforms.
 */
export function buildWeaponModel(
  weaponId: WeaponId,
  woodGrainTex?: THREE.Texture,
  faction?: FactionId,
  metalNormalTex?: THREE.Texture,
  glowHaloTex?: THREE.Texture,
  metalRoughnessTex?: THREE.Texture,
  isFirstPerson = false,
  hasSwitch = false,
  hasExtMag = false
): WeaponRig {
  const group = new THREE.Group();
  const m = getWeaponPalette(faction, woodGrainTex, metalNormalTex, metalRoughnessTex);

  let muzzleZ = -0.35;
  let muzzleY = 0.05;
  let sightY = 0.095;
  let adsZ = -0.32;
  let slideOrBolt: THREE.Object3D | undefined;
  let slideRestZ = 0;
  let chargingHandle: THREE.Object3D | undefined;
  let chargingHandleRestZ: number | undefined;
  let magGroup: THREE.Group | undefined;
  let setMagAmmo: ((inMag: number, maxMag: number, feedPulse?: number) => void) | undefined;
  let setFireSelector: ((binaryMode: boolean) => void) | undefined;
  const leftHandOffset = new THREE.Vector3(0, 0, 0);
  let leftHandTracksSlide = false;
  let laserBeam: THREE.Mesh | undefined;

  let fpsHipPos = new THREE.Vector3(0.21, -0.20, -0.43);
  let fpsHipRot = new THREE.Euler(0.01, 0.035, -0.02);
  let rightHandPos = new THREE.Vector3(0, -0.048, 0.02);
  let rightHandRot = new THREE.Euler(0.22, -0.14, -0.06);
  let leftHandPos = new THREE.Vector3(-0.01, 0.0, -0.34);
  let leftHandRot = new THREE.Euler(0.05, 0.35, 1.0);
  let gripStyle: WeaponGripStyle = 'pistol_support';
  let tpsMountOffset = new THREE.Vector3(0, 0.056, -0.02);
  let tpsArmPose: TpsArmPose = {
    rightArmX: Math.PI * 0.43,
    leftArmX: Math.PI * 0.39,
    leftArmZ: -0.28,
    rightElbowX: 0.2,
    leftElbowX: 0.42,
  };

  if (weaponId === 'glock_switch') {
    // Authentic Glock 19 Gen 3/4 Matte Black Pistol:
    // Sleek dark-nitride flat-top slide w/ crisp rear serrations, Gen 3/4 finger-grooved polymer frame,
    // stippled side grip panels wrapped in tan #64 rubber bands, realistic compact rear auto-sear switch
    // (when Switch mod is bought), and flush 17rd stock mag OR 33rd extended stick mag (when Ext Mags bought)!
    const frame = new THREE.Mesh(WEAPON_GEOS.glockFrame, m.darkPolymer);
    const trigger = new THREE.Mesh(WEAPON_GEOS.curvedTrigger, m.darkPolymer);
    trigger.position.set(0, -0.009, -0.048);
    const triggerSafety = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0022, 0.011, 0.0045, 0.0005), m.gunMetal);
    triggerSafety.position.set(0, -0.009, -0.051);
    const slideStop = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0038, 0.006, 0.024, 0.001), m.gunMetal);
    slideStop.position.set(-0.016, 0.025, -0.016);
    const takedownTab = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0315, 0.0055, 0.007, 0.001), m.bluedSteel);
    takedownTab.position.set(0, 0.019, -0.072);
    const magRelease = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0046, 0.0105, 0.0115, 0.0012), m.darkPolymer);
    magRelease.position.set(-0.016, -0.011, -0.007);
    // Crisp Gen 3/4 Picatinny under-barrel accessory rail cross-slot & side rail groove
    const railSlot = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.026, 0.0038, 0.011, 0.0008), m.bluedSteel);
    railSlot.position.set(0, 0.0015, -0.136);
    for (const sx of [-0.0148, 0.0148]) {
      const railGroove = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0022, 0.0035, 0.068, 0.0005), m.bluedSteel);
      railGroove.position.set(sx, 0.011, -0.128);
      group.add(railGroove);
    }
    // Matte dark-steel frame cross-pins (locking block + trigger housing pins)
    for (const [py, pz] of [[0.017, -0.036], [0.009, -0.016], [0.015, 0.026]] as [number, number][]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.0305, 8), m.gunMetal);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(0, py, pz);
      group.add(pin);
    }
    group.add(frame, trigger, triggerSafety, slideStop, takedownTab, magRelease, railSlot);

    // Matte Dark Nitride Barrel + Subtle Crown + Recoil Spring Guide Rod + Deep Dark Rifled Bore
    const innerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0096, 0.0096, 0.184, 16), m.bluedSteel);
    innerBarrel.rotation.x = Math.PI / 2;
    innerBarrel.position.set(0, 0.049, -0.091);
    const barrelCrown = new THREE.Mesh(new THREE.TorusGeometry(0.0078, 0.0018, 8, 16), m.gunMetal);
    barrelCrown.position.set(0, 0.049, -0.183);
    const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.028, 12), m.gunMetal);
    guideRod.rotation.x = Math.PI / 2;
    guideRod.position.set(0, 0.032, -0.163);
    const boreHole = new THREE.Mesh(new THREE.CircleGeometry(0.0066, 12), m.darkPolymer);
    boreHole.rotation.y = Math.PI;
    boreHole.position.set(0, 0.049, -0.184);
    group.add(innerBarrel, barrelCrown, guideRod, boreHole);

    // Reciprocating Sleek Matte-Black Gen 3/4 Slide + Compact Realistic Rear Auto-Sear Switch!
    const slideGroup = new THREE.Group();
    slideGroup.position.set(0, 0.049, -0.058);
    slideRestZ = -0.058;

    const slideMain = new THREE.Mesh(WEAPON_GEOS.glockSlide, m.bluedSteel);
    // Clean recessed dark-steel chamber hood + right-side ejection port & loaded-chamber extractor
    const portCavity = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.005, 0.0155, 0.047, 0.0008), m.darkPolymer);
    portCavity.position.set(0.0132, 0.0055, -0.014);
    const port = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0102, 0.0142, 0.042, 0.0012), m.gunMetal);
    port.position.set(0.0118, 0.0055, -0.014);
    const extractor = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0036, 0.0062, 0.027, 0.0008), m.chromeSteel);
    extractor.position.set(0.0158, 0.004, 0.022);
    const lciBar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0018, 0.0026, 0.008, 0.0004), m.gunMetal);
    lciBar.position.set(0.0165, 0.0042, 0.009);
    slideGroup.add(slideMain, portCavity, port, extractor, lciBar);

    // Crisp Classic Glock Gen 3/4 Rear Vertical Slide Serrations (7 clean grooves on both sides)
    for (let s = 0; s < 7; s++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0235, 0.0032), m.darkPolymer);
      rib.position.set(-0.0159, -0.0005, 0.047 + s * 0.0076);
      const ribR = rib.clone();
      ribR.position.x = 0.0159;
      slideGroup.add(rib, ribR);
    }

    // Crisp Combat Iron Sights (dovetail Trijicon-style U-notch rear sight + crisp front post!)
    const frontSight = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0042, 0.0095, 0.0095, 0.0008), m.bluedSteel);
    frontSight.position.set(0, 0.0195, -0.104);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0017, 6, 6), m.whiteSightMat);
    frontDot.position.set(0, 0.0222, -0.099);
    slideGroup.add(frontSight, frontDot);

    const rearBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.022, 0.004, 0.011, 0.0008), m.bluedSteel);
    rearBase.position.set(0, 0.0172, 0.095);
    slideGroup.add(rearBase);
    for (const sx of [-0.0076, 0.0076]) {
      const rearPost = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0056, 0.0092, 0.0105, 0.0009), m.bluedSteel);
      rearPost.position.set(sx, 0.0212, 0.095);
      const rearDot = new THREE.Mesh(new THREE.SphereGeometry(0.0015, 6, 6), m.whiteSightMat);
      rearDot.position.set(sx, 0.023, 0.1004);
      slideGroup.add(rearPost, rearDot);
    }

    // Stock flat matte slide cover plate when unmodded
    const stockBackplate = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.023, 0.0235, 0.004, 0.0008),
      m.darkPolymer
    );
    stockBackplate.position.set(0, -0.0005, 0.1135);
    stockBackplate.visible = !hasSwitch;
    slideGroup.add(stockBackplate);

    // Compact Realistic Rear Auto-Sear Switch (replaces backplate cleanly; realistic 12mm depth,
    // chamfered upper corners, recessed faceplate & compact stainless cross-bolt selector button!)
    const switchGroup = new THREE.Group();
    const switchBlock = new THREE.Mesh(WEAPON_GEOS.glockSwitchBlock, m.bluedSteel);
    switchBlock.position.set(0, -0.0008, 0.1185);
    const switchFaceInset = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.0165, 0.016, 0.0022, 0.0005),
      m.gangAnodized
    );
    switchFaceInset.position.set(0, -0.0004, 0.1246);
    const switchNotch = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.0075, 0.0052, 0.0045, 0.0005),
      m.darkPolymer
    );
    switchNotch.position.set(0, -0.0102, 0.1232);
    // Compact machined stainless cross-bolt selector pin + right-side push button cap
    const selectorPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0285, 10), m.chromeSteel);
    selectorPin.rotation.z = Math.PI / 2;
    selectorPin.position.set(0.0016, 0.0002, 0.1195);
    const selectorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.0028, 10), m.chromeSteel);
    selectorCap.rotation.z = Math.PI / 2;
    selectorCap.position.set(0.0155, 0.0002, 0.1195);
    switchGroup.add(switchBlock, switchFaceInset, switchNotch, selectorPin, selectorCap);
    switchGroup.visible = hasSwitch;
    slideGroup.add(switchGroup);

    group.add(slideGroup);
    slideOrBolt = slideGroup;

    // Unified rearward-raked Glock 19 grip & magazine axis (~18 deg Glock grip angle)
    const gripAxisGroup = new THREE.Group();
    gripAxisGroup.position.set(0, -0.001, 0.014);
    gripAxisGroup.rotation.x = -0.31;

    // Sculpted Gen 3/4 matte polymer grip with finger grooves + side stipple texture grip panels + subtle heel bevel
    const grip = new THREE.Mesh(WEAPON_GEOS.glockGrip, m.darkPolymer);
    grip.position.set(0, -0.059, 0);
    const magwellRim = new THREE.Mesh(WEAPON_GEOS.glockMagwell, m.darkPolymer);
    magwellRim.position.set(0, -0.116, 0.0015);
    gripAxisGroup.add(grip, magwellRim);

    // Molded Gen 3/4 recessed stippled grip panels on left & right sides (visible above/between rubber bands!)
    for (const sx of [-0.0144, 0.0144]) {
      const stipplePanel = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.0026, 0.082, 0.036, 0.0008),
        m.gunMetal
      );
      stipplePanel.position.set(sx, -0.062, 0.002);
      gripAxisGroup.add(stipplePanel);
    }

    // Keep 9 tight overlapping flat tan #64 rubber bands criss-crossed snugly around the pistol grip!
    const bandSpecs: { y: number; rx: number; rz: number; s: number }[] = [
      { y: -0.035, rx: 0.08, rz: -0.07, s: 0.97 },
      { y: -0.043, rx: -0.06, rz: 0.09, s: 1.0 },
      { y: -0.051, rx: 0.11, rz: 0.04, s: 1.02 },
      { y: -0.059, rx: -0.09, rz: -0.08, s: 1.03 },
      { y: -0.067, rx: 0.07, rz: 0.1, s: 1.03 },
      { y: -0.075, rx: -0.11, rz: -0.05, s: 1.02 },
      { y: -0.083, rx: 0.09, rz: -0.09, s: 1.01 },
      { y: -0.091, rx: -0.07, rz: 0.07, s: 1.0 },
      { y: -0.099, rx: 0.06, rz: -0.04, s: 0.99 },
    ];
    for (const bs of bandSpecs) {
      const band = new THREE.Mesh(WEAPON_GEOS.glockRubberBand, m.rubberBandMat);
      band.position.set(0, bs.y, 0.0022);
      band.rotation.set(bs.rx, 0, bs.rz);
      band.scale.set(bs.s, 1, bs.s);
      gripAxisGroup.add(band);
    }

    // Flush stock 17rd Glock magazine by default; 33rd extended stick mag ONLY when Extended Mags mod is bought!
    const glockMagGroup = new THREE.Group();
    if (hasExtMag) {
      const extMag = new THREE.Mesh(WEAPON_GEOS.glockExtMag, m.darkPolymer);
      extMag.position.set(0, -0.203, 0);
      // Authentic Glock 33rd rear spine witness holes strip
      for (let wi = 0; wi < 6; wi++) {
        const wDot = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.002, 6), m.brassMat);
        wDot.rotation.x = Math.PI / 2;
        wDot.position.set(0, -0.148 - wi * 0.022, 0.018);
        glockMagGroup.add(wDot);
      }
      const extCollar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0265, 0.007, 0.039, 0.0012), m.gunMetal);
      extCollar.position.set(0, -0.292, 0);
      const magBase = new THREE.Mesh(WEAPON_GEOS.glockMagBase, m.darkPolymer);
      magBase.position.set(0, -0.305, 0.002);
      magBase.rotation.x = 0.24;
      glockMagGroup.add(extMag, extCollar, magBase);
    } else {
      // Flush Glock 19 15/17rd polymer floorplate matching reference photos
      const stockBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.026, 0.01, 0.043, 0.0018), m.darkPolymer);
      stockBase.position.set(0, -0.124, 0.002);
      stockBase.rotation.x = 0.22;
      glockMagGroup.add(stockBase);
    }
    gripAxisGroup.add(glockMagGroup);
    group.add(gripAxisGroup);
    magGroup = glockMagGroup;

    muzzleZ = -0.188;
    muzzleY = 0.049;
    sightY = 0.072;
    adsZ = -0.29;
    // Per-weapon FPS & TPS placement (crisp Image 2 presentation & clean iron sight picture!)
    fpsHipPos = new THREE.Vector3(0.205, -0.184, -0.395);
    fpsHipRot = new THREE.Euler(0.012, 0.055, -0.035);
    rightHandPos = new THREE.Vector3(0.0, -0.048, 0.032);
    rightHandRot = new THREE.Euler(0.22, -0.12, -0.05);
    leftHandPos = new THREE.Vector3(-0.011, -0.056, 0.018);
    leftHandRot = new THREE.Euler(0.2, 0.56, 0.08);
    gripStyle = 'pistol_support';
    leftHandOffset.copy(leftHandPos);
    tpsMountOffset = new THREE.Vector3(0.0, 0.054, -0.022);
    tpsArmPose = {
      rightArmX: Math.PI * 0.45,
      leftArmX: Math.PI * 0.43,
      leftArmZ: -0.36,
      rightElbowX: 0.14,
      leftElbowX: 0.28,
    };
  } else if (weaponId === 'draco') {
    // REFERENCE MATCH (image_ff768dad.png): Ultra-Compact Micro Draco 7.62 AK Pistol!
    // Matte parkerized black stamped steel receiver, angled smooth rear trunnion,
    // short oiled walnut wood handguard wrapped tightly in a gang-colored paisley flag bandana
    // securing a compact side tactical laser module, curved ribbed black polymer 30rd AK mag,
    // stubby front sight gas block, and compact slotted birdcage flash hider!
    const receiver = new THREE.Mesh(WEAPON_GEOS.akReceiver, m.bluedSteel);
    receiver.position.set(0, 0.032, -0.068);
    // Subtle pressed magwell dimples & flat dark parkerized steel rivets
    const dimpleL = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.022, 4, 6), m.darkPolymer);
    dimpleL.rotation.x = Math.PI / 2;
    dimpleL.position.set(-0.0255, 0.014, -0.145);
    const dimpleR = dimpleL.clone();
    dimpleR.position.x = 0.0255;
    group.add(receiver, dimpleL, dimpleR);

    for (const rz of [-0.205, -0.175, 0.045, 0.072]) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.053, 8), m.gunMetal);
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(0, 0.05, rz);
      group.add(rivet);
    }

    // Stamped matte-black AK dust cover with low profile + angled smooth Micro Draco rear trunnion
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.025, 0.305, 14), m.bluedSteel);
    cover.rotation.x = Math.PI / 2;
    cover.position.set(0, 0.074, -0.07);
    const recoilBtn = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.012, 0.011, 0.012, 0.002), m.gunMetal);
    recoilBtn.position.set(0, 0.072, 0.088);
    const rearTrunnion = new THREE.Mesh(WEAPON_GEOS.akRearTrunnion, m.bluedSteel);
    rearTrunnion.position.set(0, 0.032, 0.098);
    rearTrunnion.rotation.x = -0.14;
    // Steel rear-trunnion sling swivel D-ring + stamped ejection slot recess behind bolt carrier
    const slingMount = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), m.gunMetal);
    slingMount.rotation.x = Math.PI / 2;
    slingMount.position.set(0, 0.036, 0.114);
    const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0024, 6, 14), m.chromeSteel);
    slingLoop.position.set(0, 0.024, 0.118);
    const akEjectSlot = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.005, 0.018, 0.088, 0.0008), m.darkPolymer);
    akEjectSlot.position.set(0.0238, 0.058, -0.072);
    // Stamped steel AK side optics rail mount on left side of receiver
    const sideRail = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0055, 0.014, 0.105, 0.0014), m.gunMetal);
    sideRail.position.set(-0.027, 0.034, -0.055);
    group.add(cover, recoilBtn, rearTrunnion, slingMount, slingLoop, akEjectSlot, sideRail);

    // Reciprocating brushed-steel AK bolt carrier & curved charging handle
    const boltGroup = new THREE.Group();
    boltGroup.position.set(0.023, 0.06, -0.062);
    slideRestZ = -0.062;
    const carrier = new THREE.Mesh(WEAPON_GEOS.akBoltCarrier, m.chromeSteel);
    const handleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0058, 0.028, 10), m.chromeSteel);
    handleStem.rotation.z = Math.PI / 2;
    handleStem.position.set(0.014, 0.004, -0.032);
    const handleTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.011, 4, 10), m.chromeSteel);
    handleTip.position.set(0.028, 0.009, -0.032);
    boltGroup.add(carrier, handleStem, handleTip);
    group.add(boltGroup);
    slideOrBolt = boltGroup;

    // Compact Sculpted Dark Walnut Micro Draco Wood Handguard (exact stubby Micro Draco length!)
    const handguardWood = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.058, 0.062, 0.215, 0.01, 0.012), m.darkWalnutMat);
    handguardWood.position.set(0, 0.028, -0.326);
    // Horizontal sculpted Romanian palm-groove indent strips along left & right wood sides
    for (const side of [-1, 1]) {
      const palmGroove = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.14, 4, 8), m.darkWalnutMat);
      palmGroove.rotation.x = Math.PI / 2;
      palmGroove.position.set(side * 0.027, 0.018, -0.318);
      group.add(palmGroove);
    }
    const upperGasWood = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.02, 0.145, 14), m.darkWalnutMat);
    upperGasWood.rotation.x = Math.PI / 2;
    upperGasWood.position.set(0, 0.064, -0.312);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.195, 12), m.bluedSteel);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.064, -0.338);
    group.add(handguardWood, upperGasWood, gasTube);

    // SIGNATURE GANG-COLORED PAISLEY FLAG BANDANA WRAPPED TIGHTLY AROUND WOOD HANDGUARD!
    // Built with 3 overlapping sculpted fabric wrap collars + side tucked knot fold so the paisley print pops from both FPS & TPS!
    const bandanaGroup = new THREE.Group();
    bandanaGroup.position.set(0, 0.044, -0.352);

    const wrapMain = new THREE.Mesh(new THREE.CylinderGeometry(0.0415, 0.0425, 0.068, 18, 1, false), m.bandanaMat);
    wrapMain.rotation.x = Math.PI / 2;
    wrapMain.scale.set(0.96, 1.0, 1.18);
    bandanaGroup.add(wrapMain);

    // Layered diagonal cloth folds for authentic hand-tied bandana bulk (matches reference crease ridges!)
    const wrapFoldFront = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0135, 10, 20), m.bandanaMat);
    wrapFoldFront.position.set(0, 0.002, -0.022);
    wrapFoldFront.rotation.y = 0.09;
    wrapFoldFront.scale.set(0.95, 1.16, 1.0);

    const wrapFoldRear = new THREE.Mesh(new THREE.TorusGeometry(0.0385, 0.0125, 10, 20), m.bandanaMat);
    wrapFoldRear.position.set(0, -0.001, 0.022);
    wrapFoldRear.rotation.y = -0.11;
    wrapFoldRear.scale.set(0.97, 1.14, 1.0);

    // Side folded fabric tuck / knot crease on left & bottom of forend
    const wrapKnot = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 6, 10), m.bandanaMat);
    wrapKnot.position.set(-0.036, -0.012, 0.004);
    wrapKnot.rotation.set(0.45, 0.2, 0.65);

    const wrapTail = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.018, 0.026, 0.036, 0.005, 0.006), m.bandanaMat);
    wrapTail.position.set(-0.032, -0.028, 0.016);
    wrapTail.rotation.set(0.25, -0.2, 0.4);
    bandanaGroup.add(wrapFoldFront, wrapFoldRear, wrapKnot, wrapTail);
    group.add(bandanaGroup);

    // Compact Matte-Black Side Tactical Laser / Rail Light Module strapped cleanly under the bandana!
    const tacLaserGroup = new THREE.Group();
    tacLaserGroup.position.set(-0.036, 0.034, -0.348);
    const tacBody = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.024, 0.032, 0.082, 0.004, 0.005), m.darkPolymer);
    const tacEmitter = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0085, 0.016, 10), m.bluedSteel);
    tacEmitter.rotation.x = Math.PI / 2;
    tacEmitter.position.set(0, 0.004, -0.044);
    const tacLens = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 10), m.reticleMat);
    tacLens.rotation.y = Math.PI;
    tacLens.position.set(0, 0.004, -0.0525);
    const tacCap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), m.gunMetal);
    tacCap.rotation.x = Math.PI / 2;
    tacCap.position.set(0, -0.004, 0.043);
    tacLaserGroup.add(tacBody, tacEmitter, tacLens, tacCap);
    group.add(tacLaserGroup);

    // Stubby Micro Draco Combined Gas Block + Front Sight Tower + Short Barrel + Slotted Birdcage Flash Hider!
    const gasBlock = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.032, 0.058, 0.036, 0.003, 0.004), m.bluedSteel);
    gasBlock.position.set(0, 0.062, -0.436);
    const frontRetainer = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.054, 0.056, 0.014, 0.003, 0.004), m.bluedSteel);
    frontRetainer.position.set(0, 0.036, -0.422);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.0145, 0.088, 14), m.bluedSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.038, -0.456);

    // Compact slotted A2-style birdcage flash hider (exact reference muzzle!)
    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.052, 12), m.bluedSteel);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.038, -0.506);
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.026), m.darkPolymer);
      slot.position.set(Math.cos(ang) * 0.0145, 0.038 + Math.sin(ang) * 0.0145, -0.508);
      slot.rotation.z = ang;
      group.add(slot);
    }
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 12), m.darkPolymer);
    bore.rotation.y = Math.PI;
    bore.position.set(0, 0.038, -0.533);
    group.add(gasBlock, frontRetainer, barrel, flashHider, bore);

    // Co-aligned Micro Draco Iron Sights (Rear Notch Block + Compact Front Sight Tower Ears + Tritium Post at y = 0.104)
    const rearSightBlock = new THREE.Mesh(WEAPON_GEOS.akRearSightBase, m.bluedSteel);
    rearSightBlock.position.set(0, 0.086, -0.222);
    for (const sx of [-0.0095, 0.0095]) {
      const notchWall = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.007, 0.013, 0.012, 0.0014), m.bluedSteel);
      notchWall.position.set(sx, 0.103, -0.202);
      const rearGlow = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 6), m.tritiumGreen);
      rearGlow.position.set(sx, 0.104, -0.195);
      group.add(notchWall, rearGlow);
    }
    // Protective Micro Draco front sight ears (open top U-ear silhouette like reference!)
    for (const ex of [-0.012, 0.012]) {
      const ear = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0045, 0.026, 0.022, 0.0012), m.bluedSteel);
      ear.position.set(ex, 0.103, -0.436);
      group.add(ear);
    }
    const sightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0022, 0.017, 6), m.tritiumGreen);
    sightPost.position.set(0, 0.102, -0.436);
    group.add(rearSightBlock, sightPost);

    // Stamped AK safety selector lever, trigger guard bow, curved trigger & mag release paddle
    const akSelector = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0055, 0.014, 0.142, 0.0015), m.bluedSteel);
    akSelector.position.set(0.0275, 0.028, -0.055);
    akSelector.rotation.x = 0.08;
    const akTg = new THREE.Mesh(WEAPON_GEOS.triggerGuardBow, m.bluedSteel);
    akTg.position.set(0, -0.032, -0.026);
    const akTrig = new THREE.Mesh(WEAPON_GEOS.curvedTrigger, m.gunMetal);
    akTrig.position.set(0, -0.015, -0.02);
    const magPaddle = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.013, 0.028, 0.007, 0.0015), m.bluedSteel);
    magPaddle.position.set(0, -0.026, -0.106);
    group.add(akSelector, akTg, akTrig, magPaddle);

    // Matte black polymer AK pistol grip
    const grip = new THREE.Mesh(WEAPON_GEOS.akGrip, m.darkPolymer);
    grip.position.set(0, -0.064, 0.038);
    grip.rotation.x = 0.26;
    group.add(grip);

    // Curved Ribbed Matte-Black Polymer 30rd Magpul/Bulgarian AK Magazine (exact reference look!)
    const bananaMag = new THREE.Mesh(WEAPON_GEOS.akBananaMag, m.darkPolymer);
    const magPlate = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.041, 0.017, 0.074, 0.003, 0.004), m.darkPolymer);
    magPlate.position.set(0, -0.285, -0.274);
    magPlate.rotation.x = -0.52;
    group.add(bananaMag, magPlate);

    // Sculpted horizontal stiffening ribs stepping down the curved black polymer magazine
    for (let r = 0; r < 6; r++) {
      const t = (r + 1) / 7;
      const ribY = -0.045 - t * 0.215;
      const ribZ = -0.146 - Math.pow(t, 1.48) * 0.118;
      const rib = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.037, 0.008, 0.068, 0.0015), m.gangPolymer);
      rib.position.set(0, ribY, ribZ);
      rib.rotation.x = -0.14 - t * 0.36;
      group.add(rib);
    }

    muzzleZ = -0.545;
    muzzleY = 0.038;
    sightY = 0.104;
    adsZ = -0.34;
    // Per-weapon FPS & TPS placement (compact Micro Draco sits cleanly with paisley flag clearly visible!)
    fpsHipPos = new THREE.Vector3(0.225, -0.218, -0.44);
    fpsHipRot = new THREE.Euler(0.008, 0.05, -0.024);
    rightHandPos = new THREE.Vector3(0.0, -0.05, 0.04);
    rightHandRot = new THREE.Euler(0.25, -0.15, -0.05);
    leftHandPos = new THREE.Vector3(-0.006, -0.002, -0.325);
    leftHandRot = new THREE.Euler(0.04, 0.34, 1.04);
    gripStyle = 'ak_forend';
    leftHandOffset.copy(leftHandPos);
    tpsMountOffset = new THREE.Vector3(0.0, 0.062, -0.032);
    tpsArmPose = {
      rightArmX: Math.PI * 0.42,
      leftArmX: Math.PI * 0.39,
      leftArmZ: -0.28,
      rightElbowX: 0.22,
      leftElbowX: 0.44,
    };
  } else if (weaponId === 'arp') {
    // AAA REFERENCE MATCH (Image 1): Matte-Black Forged Billet ARP 5.56 Pistol w/ Bare Cylindrical Buffer Tube,
    // Sculpted Octagonal Free-Float M-LOK Handguard, Exposed Steel Gas System, A2 Birdcage Flash Hider &
    // Live 30-Round Translucent Smoked Lancer L5AWM Magazine showing ALL 30 double-stack 5.56 brass rounds,
    // rising anti-tilt follower & expanding zigzag steel spring!

    // 1. Sculpted Forged Upper & Billet Lower Receiver + Flared Magwell
    const upper = new THREE.Mesh(WEAPON_GEOS.arUpper, m.bluedSteel);
    upper.position.set(0, 0.062, -0.06);
    const lower = new THREE.Mesh(WEAPON_GEOS.arLower, m.gunMetal);
    const magwellFlare = new THREE.Mesh(WEAPON_GEOS.arMagwell, m.bluedSteel);
    magwellFlare.position.set(0, -0.001, -0.126);

    // Front magwell tactical grip serrations (4 crisp horizontal ridges on front strap)
    for (let g = 0; g < 4; g++) {
      const serration = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.036, 0.0032, 0.004, 0.0006), m.gunMetal);
      serration.position.set(0, -0.011 + g * 0.009, -0.171);
      group.add(serration);
    }

    // Left-side receiver hardware (directly visible in FPS view!): bolt catch paddle, takedown/pivot pins,
    // ambidextrous safety selector lever, trigger pins, and forged pocket relief
    const boltCatch = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0055, 0.028, 0.012, 0.0012), m.bluedSteel);
    boltCatch.position.set(-0.025, 0.028, -0.095);
    const boltCatchPad = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.007, 0.012, 0.014, 0.0014), m.gunMetal);
    boltCatchPad.position.set(-0.026, 0.037, -0.095);

    // 3-Position Ambidextrous Binary Safety Selector (SAFE / SEMI / BINARY) + satin red-anodized indicator
    const binaryAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      metalness: 0.68,
      roughness: 0.44,
      anisotropy: 0.32,
      clearcoat: 0.12,
      envMapIntensity: 0.55,
    });
    const safetyHub = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.054, 10), m.gunMetal);
    safetyHub.rotation.z = Math.PI / 2;
    safetyHub.position.set(0, 0.018, 0.03);
    const safetyPivot = new THREE.Group();
    safetyPivot.position.set(0, 0.018, 0.03);
    safetyPivot.rotation.x = -0.78; // Default 3rd-position BINARY (angled rearward!)
    const safetyLeverL = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0065, 0.0075, 0.024, 0.0014), binaryAnodizedMat);
    safetyLeverL.position.set(-0.027, 0.0, -0.009);
    const safetyLeverR = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0055, 0.0065, 0.018, 0.0012), binaryAnodizedMat);
    safetyLeverR.position.set(0.0265, 0.0, -0.007);
    safetyPivot.add(safetyLeverL, safetyLeverR);
    group.add(safetyPivot);

    // Engraved selector detent dots (SAFE / SEMI / BINARY) on left receiver face
    const dotGeo = new THREE.CylinderGeometry(0.0016, 0.0016, 0.002, 6);
    dotGeo.rotateZ(Math.PI / 2);
    const semiDot = new THREE.Mesh(dotGeo, m.chromeSteel);
    semiDot.position.set(-0.0252, 0.03, 0.03);
    const binaryDot = new THREE.Mesh(dotGeo, binaryAnodizedMat);
    binaryDot.position.set(-0.0252, 0.025, 0.041);
    group.add(semiDot, binaryDot);

    // Front pivot, rear takedown, and KNS-style anti-walk binary hammer & trigger cross-pins + retaining bars
    for (const [py, pz, r] of [
      [0.032, -0.152, 0.0042],
      [0.032, 0.056, 0.0042],
      [0.014, -0.044, 0.0031],
      [0.008, -0.012, 0.0031],
    ] as [number, number, number][]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.052, 8), m.chromeSteel);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(0, py, pz);
      group.add(pin);
    }
    for (const sx of [-1, 1]) {
      const antiWalkBar = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.0026, 0.0055, 0.036, 0.0008),
        binaryAnodizedMat
      );
      antiWalkBar.position.set(sx * 0.0256, 0.011, -0.028);
      antiWalkBar.rotation.x = 0.18;
      group.add(antiWalkBar);
    }

    // Right-side receiver hardware: teardrop forward assist, contoured brass deflector,
    // recessed open ejection port cavity, flipped-open ribbed dust cover & grooved mag release button
    const forwardAssistHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.011, 0.03, 10), m.bluedSteel);
    forwardAssistHousing.rotation.x = Math.PI / 2;
    forwardAssistHousing.rotation.z = -0.35;
    forwardAssistHousing.position.set(0.028, 0.058, 0.018);
    const forwardAssistCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0072, 0.014, 10), m.gunMetal);
    forwardAssistCap.rotation.x = Math.PI / 2;
    forwardAssistCap.rotation.z = -0.35;
    forwardAssistCap.position.set(0.033, 0.056, 0.034);

    const deflector = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.016, 0.021, 0.022, 0.003), m.bluedSteel);
    deflector.position.set(0.029, 0.062, -0.01);
    const portRecess = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.006, 0.019, 0.072, 0.001), m.darkPolymer);
    portRecess.position.set(0.0245, 0.062, -0.065);
    const dustFlap = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.004, 0.016, 0.072, 0.0012), m.darkPolymer);
    dustFlap.position.set(0.0275, 0.043, -0.065);
    dustFlap.rotation.z = -0.18;
    const dustPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.078, 6), m.chromeSteel);
    dustPin.rotation.x = Math.PI / 2;
    dustPin.position.set(0.0265, 0.052, -0.065);
    const magReleaseBtn = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.007, 0.011, 0.018, 0.0018), m.gunMetal);
    magReleaseBtn.position.set(0.026, 0.018, -0.095);

    // Ambidextrous T-handle charging handle (reciprocates cleanly on reload rack!)
    const chGroup = new THREE.Group();
    chGroup.position.set(0, 0.082, 0.085);
    chargingHandleRestZ = 0.085;
    const chBar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.052, 0.01, 0.018, 0.0022), m.gunMetal);
    const chLatch = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.016, 0.009, 0.016, 0.0018), m.gangAnodized);
    chLatch.position.set(-0.024, 0, -0.004);
    const chShaft = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.014, 0.008, 0.045, 0.0015), m.bluedSteel);
    chShaft.position.set(0, 0, -0.024);
    chGroup.add(chBar, chLatch, chShaft);
    chargingHandle = chGroup;

    group.add(
      upper,
      lower,
      magwellFlare,
      boltCatch,
      boltCatchPad,
      safetyHub,
      forwardAssistHousing,
      forwardAssistCap,
      deflector,
      portRecess,
      dustFlap,
      dustPin,
      magReleaseBtn,
      chGroup
    );

    // 2. Reciprocating Machined Chrome/Nickel-Boron BCG visible inside open ejection port (locks back on empty!)
    const bcgGroup = new THREE.Group();
    bcgGroup.position.set(0.0225, 0.062, -0.065);
    slideRestZ = -0.065;
    const bcgBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0096, 0.0096, 0.072, 10), m.chromeSteel);
    bcgBody.rotation.x = Math.PI / 2;
    const bcgCuts = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.004, 0.007, 0.026, 0.0008), m.gunMetal);
    bcgCuts.position.set(0.0078, 0.001, 0.014);
    for (const vz of [-0.012, -0.004]) {
      const gasVent = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.004, 6), m.darkPolymer);
      gasVent.rotation.z = Math.PI / 2;
      gasVent.position.set(0.0086, -0.002, vz);
      bcgGroup.add(gasVent);
    }
    bcgGroup.add(bcgBody, bcgCuts);
    group.add(bcgGroup);
    slideOrBolt = bcgGroup;

    // 3. Turned Bare Cylindrical Black Pistol Buffer Tube + Notched Castle Nut + QD Endplate (exact Image 1!)
    const endPlate = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.044, 0.044, 0.007, 0.002), m.bluedSteel);
    endPlate.position.set(0, 0.056, 0.09);
    const castleNut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 12), m.gunMetal);
    castleNut.rotation.x = Math.PI / 2;
    castleNut.position.set(0, 0.058, 0.102);
    for (let n = 0; n < 4; n++) {
      const a = (n / 4) * Math.PI * 2 + Math.PI / 4;
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.007), m.darkPolymer);
      notch.position.set(Math.cos(a) * 0.0245, 0.058 + Math.sin(a) * 0.0245, 0.109);
      group.add(notch);
    }
    const bufferTube = new THREE.Mesh(WEAPON_GEOS.arBufferTube, m.darkPolymer);
    bufferTube.position.set(0, 0.058, 0.106);
    group.add(endPlate, castleNut, bufferTube);

    // 4. Sculpted Octagonal Free-Float M-LOK Handguard + Continuous Picatinny Rail + Internal Gas System!
    const shroud = new THREE.Mesh(WEAPON_GEOS.arHandguard, m.bluedSteel);
    shroud.position.set(0, 0.054, -0.356);
    const topRail = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.022, 0.011, 0.596, 0.002), m.gunMetal);
    topRail.position.set(0, 0.09, -0.222);

    // Internal stainless gas tube + low-profile steel gas block peeking subtly behind M-LOK slots
    const innerGasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.28, 6), m.chromeSteel);
    innerGasTube.rotation.x = Math.PI / 2;
    innerGasTube.position.set(0, 0.072, -0.33);
    const lowProGasBlock = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.024, 0.032, 0.03, 0.0025), m.gunMetal);
    lowProGasBlock.position.set(0, 0.06, -0.455);
    group.add(shroud, topRail, innerGasTube, lowProGasBlock);

    // Continuous machined 1913 Picatinny top rail cross-slots (20 crisp teeth from upper to muzzle end)
    for (let r = 0; r < 20; r++) {
      const tooth = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0235, 0.0044, 0.011, 0.0009), m.bluedSteel);
      tooth.position.set(0, 0.0968, 0.054 - r * 0.0295);
      group.add(tooth);
    }

    // Crisp multi-row oblong M-LOK ventilation cutouts (3, 9, 1:30, 10:30, 6 o'clock) + rear clamp screws & QD socket!
    for (let v = 0; v < 5; v++) {
      const vz = -0.236 - v * 0.056;
      const vent = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.029, 3, 6), m.darkPolymer);
      vent.rotation.x = Math.PI / 2;
      vent.position.set(-0.0278, 0.054, vz);
      const ventR = vent.clone();
      ventR.position.x = 0.0278;

      const ventTopL = vent.clone();
      ventTopL.scale.set(0.78, 0.78, 0.85);
      ventTopL.position.set(-0.0212, 0.0745, vz);
      ventTopL.rotation.z = Math.PI / 4;
      const ventTopR = ventTopL.clone();
      ventTopR.position.x = 0.0212;
      ventTopR.rotation.z = -Math.PI / 4;

      const ventBot = vent.clone();
      ventBot.scale.set(0.85, 0.85, 0.9);
      ventBot.position.set(0, 0.0235, vz);

      group.add(vent, ventR, ventTopL, ventTopR, ventBot);
    }

    // Rear handguard barrel-nut clamp collar + countersunk steel hex bolts + left QD sling socket
    const clampLug = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.044, 0.018, 0.052, 0.0025), m.gunMetal);
    clampLug.position.set(0, 0.025, -0.214);
    const qdSocket = new THREE.Mesh(new THREE.TorusGeometry(0.0056, 0.0018, 6, 12), m.chromeSteel);
    qdSocket.rotation.y = Math.PI / 2;
    qdSocket.position.set(-0.0282, 0.054, -0.198);
    group.add(clampLug, qdSocket);
    for (const sz of [-0.201, -0.227]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.048, 6), m.chromeSteel);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(0, 0.025, sz);
      group.add(screw);
    }

    // 5. Heavy 7.5" 5.56 Nitride Barrel + Crush Washer + Turned A2 Birdcage Flash Hider with Longitudinal Slots!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0112, 0.0128, 0.165, 16), m.bluedSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.054, -0.556);
    const crushWasher = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0138, 0.008, 14), m.chromeSteel);
    crushWasher.rotation.x = Math.PI / 2;
    crushWasher.position.set(0, 0.054, -0.616);
    const flashHider = new THREE.Mesh(WEAPON_GEOS.arFlashHider, m.gunMetal);
    flashHider.position.set(0, 0.054, -0.642);
    for (let s = 0; s < 5; s++) {
      const ang = -Math.PI * 0.5 + (s - 2) * 0.56;
      const slot = new THREE.Mesh(new THREE.CapsuleGeometry(0.0023, 0.019, 3, 5), m.darkPolymer);
      slot.rotation.x = Math.PI / 2;
      slot.position.set(Math.cos(ang) * 0.0145, 0.054 + Math.sin(ang) * 0.0145, -0.649);
      group.add(slot);
    }
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 12), m.darkPolymer);
    bore.rotation.y = Math.PI;
    bore.position.set(0, 0.054, -0.672);
    group.add(barrel, crushWasher, flashHider, bore);

    // 6. Low-Profile Flip-Up AR Combat Iron Sights (crisp unobstructed sight picture aligned at y = 0.118)
    const rearSightBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.028, 0.014, 0.024, 0.002), m.bluedSteel);
    rearSightBase.position.set(0, 0.104, 0.024);
    const rearPeep = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0026, 8, 16), m.bluedSteel);
    rearPeep.position.set(0, 0.118, 0.024);
    const frontSightBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.024, 0.012, 0.024, 0.002), m.bluedSteel);
    frontSightBase.position.set(0, 0.103, -0.498);
    const frontGuardL = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0034, 0.022, 0.012, 0.0008), m.bluedSteel);
    frontGuardL.position.set(-0.011, 0.116, -0.498);
    const frontGuardR = frontGuardL.clone();
    frontGuardR.position.x = 0.011;
    const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.002, 0.016, 6), m.tritiumGreen);
    frontPost.position.set(0, 0.114, -0.498);
    group.add(rearSightBase, rearPeep, frontSightBase, frontGuardL, frontGuardR, frontPost);

    // 7. Oversized Trigger Guard Bow, Flat-Face Red-Anodized Binary Trigger Shoe & Magpul MOE Grip
    const arTg = new THREE.Mesh(WEAPON_GEOS.triggerGuardBow, m.bluedSteel);
    arTg.position.set(0, -0.029, -0.028);
    const arTrig = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.0072, 0.028, 0.0068, 0.0012),
      binaryAnodizedMat
    );
    arTrig.position.set(0, -0.014, -0.023);
    arTrig.rotation.x = 0.08;
    const arTrigLip = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.0074, 0.0045, 0.0095, 0.0008),
      binaryAnodizedMat
    );
    arTrigLip.position.set(0, -0.027, -0.025);
    const grip = new THREE.Mesh(WEAPON_GEOS.arGrip, m.darkPolymer);
    grip.position.set(0, -0.06, 0.03);
    grip.rotation.x = 0.24;
    const gripCap = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.034, 0.01, 0.048, 0.002), m.bluedSteel);
    gripCap.position.set(0, -0.121, 0.044);
    gripCap.rotation.x = 0.24;
    group.add(arTg, arTrig, arTrigLip, grip, gripCap);

    setFireSelector = (binaryMode: boolean) => {
      // 3rd position (rearward) for Binary, upright/forward for Semi
      safetyPivot.rotation.x = binaryMode ? -0.78 : 0.24;
    };

    // 8. LIVE 30-ROUND TRANSLUCENT SMOKED LANCER L5AWM MAGAZINE WITH ALL 30 ANIMATED 5.56x45mm ROUNDS!
    const arMagGroup = new THREE.Group();
    const MAG_CAPACITY = 30;
    const SPRING_COILS = 10;

    // 30 Bottlenecked Brass Casings + 30 Copper FMJ Spitzer Bullets (2 GPU-instanced draw calls total!)
    const casingsInst = new THREE.InstancedMesh(WEAPON_GEOS.ar556Casing, m.brassMat, MAG_CAPACITY);
    const bulletsInst = new THREE.InstancedMesh(WEAPON_GEOS.ar556Bullet, m.copperMat, MAG_CAPACITY);
    casingsInst.frustumCulled = false;
    bulletsInst.frustumCulled = false;
    casingsInst.renderOrder = 2;
    bulletsInst.renderOrder = 2;

    // Stepped High-Contrast Anti-Tilt Polymer Follower (rises smoothly as rounds are fired!)
    const followerMesh = new THREE.Mesh(WEAPON_GEOS.arMagFollower, _sharedArFollowerMat);
    followerMesh.renderOrder = 2;

    // Expanding 10-Coil Stainless Steel Zigzag Magazine Spring (stretches upward under follower!)
    const springInst = new THREE.InstancedMesh(_sharedMagSpringWireGeo, m.chromeSteel, SPRING_COILS);
    springInst.frustumCulled = false;
    springInst.renderOrder = 2;

    // Signature Lancer L5AWM Hardened Black Steel Feed-Lip Reinforcement Collar at top of mag
    const feedLipCollar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.032, 0.026, 0.068, 0.002), m.bluedSteel);
    const topSample = sampleArMagCurve(0.04);
    feedLipCollar.position.set(0, topSample.y, topSample.z);
    feedLipCollar.rotation.x = topSample.pitch;

    // Translucent Clear-Smoked Polymer Body Shell (renderOrder > interior rounds for crystal-clear view!)
    const magShell = new THREE.Mesh(WEAPON_GEOS.arPmag, m.clearMagMat);
    magShell.renderOrder = 6;

    // Subtle molded front & rear vertical spine trims + witness round-count ticks (10 / 20 / 30) on both flanks
    for (const markerT of [0.32, 0.59, 0.86]) {
      const ms = sampleArMagCurve(markerT);
      for (const sx of [-0.0158, 0.0158]) {
        const tick = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.0014, 0.0028, 0.016, 0.0004), m.darkPolymer);
        tick.position.set(sx, ms.y, ms.z + 0.018);
        tick.rotation.x = ms.pitch;
        tick.renderOrder = 7;
        arMagGroup.add(tick);
      }
    }
    // Lower tactical polymer grip ribs around bottom third of the clear mag (leaving all 30 brass rounds unobstructed!)
    for (let r = 0; r < 3; r++) {
      const rt = 0.72 + r * 0.085;
      const rs = sampleArMagCurve(rt);
      const frontRib = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.028, 0.0042, 0.005, 0.0008), m.darkPolymer);
      frontRib.position.set(0, rs.y + 0.033 * Math.sin(rs.pitch), rs.z - 0.033 * Math.cos(rs.pitch));
      frontRib.rotation.x = rs.pitch;
      const rearRib = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.028, 0.0042, 0.005, 0.0008), m.darkPolymer);
      rearRib.position.set(0, rs.y - 0.033 * Math.sin(rs.pitch), rs.z + 0.033 * Math.cos(rs.pitch));
      rearRib.rotation.x = rs.pitch;
      arMagGroup.add(frontRib, rearRib);
    }

    // Contoured Detachable Floorplate aligned cleanly to the bottom of sampleArMagCurve(1.0)
    const botSample = sampleArMagCurve(1.0);
    const magBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.037, 0.015, 0.075, 0.0028, 0.0035), m.darkPolymer);
    magBase.position.set(0, botSample.y - 0.004, botSample.z - 0.002);
    magBase.rotation.x = botSample.pitch;
    const magBaseLock = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.014, 0.004, 0.016, 0.0008), m.gunMetal);
    magBaseLock.position.set(0, botSample.y - 0.011, botSample.z - 0.004);
    magBaseLock.rotation.x = botSample.pitch;

    arMagGroup.add(
      casingsInst,
      bulletsInst,
      followerMesh,
      springInst,
      feedLipCollar,
      magShell,
      magBase,
      magBaseLock
    );
    group.add(arMagGroup);
    magGroup = arMagGroup;

    // Live zero-GC updater: displays exact remaining 5.56 rounds pressed to the top by the spring,
    // advancing staggered left/right double-stack columns upward on each shot while raising the follower & stretching the spring!
    let lastVisCount = -1;
    let lastPulseQuant = -1;
    const slotTopT = 0.068;
    const slotBotT = 0.885;
    const stepT = (slotBotT - slotTopT) / (MAG_CAPACITY - 1);

    const updateArMagVisual = (inMag: number, maxMag: number, feedPulse = 0) => {
      const safeMax = Math.max(1, maxMag);
      const visCount =
        safeMax <= MAG_CAPACITY
          ? Math.max(0, Math.min(MAG_CAPACITY, Math.round(inMag)))
          : inMag <= 0
          ? 0
          : Math.max(1, Math.min(MAG_CAPACITY, Math.ceil((inMag / safeMax) * MAG_CAPACITY)));
      const clampedPulse = Math.max(0, Math.min(1, feedPulse));
      const pulseQuant = Math.round(clampedPulse * 40);
      if (visCount === lastVisCount && pulseQuant === lastPulseQuant) return;
      lastVisCount = visCount;
      lastPulseQuant = pulseQuant;

      const shotsFired = MAG_CAPACITY - visCount;
      const springLagT = clampedPulse * stepT * 0.92;

      for (let k = 0; k < MAG_CAPACITY; k++) {
        if (k < visCount) {
          const t = Math.min(0.92, slotTopT + k * stepT + springLagT);
          const s = sampleArMagCurve(t);
          // True double-stack alternating column tracking: each bullet keeps its left/right lane as it climbs!
          const laneX = ((k + shotsFired) % 2 === 0 ? -1 : 1) * 0.0044;
          // Subtle forward chamber-strip nudge on the very top round right as bolt cycles
          const topStripZ = k === 0 && clampedPulse > 0.25 ? -0.0045 * clampedPulse : 0;

          _magDummy.position.set(laneX, s.y, s.z + topStripZ);
          _magDummy.rotation.set(s.pitch, 0, 0);
          _magDummy.scale.set(1, 1, 1);
          _magDummy.updateMatrix();
        } else {
          _magDummy.position.set(0, -10, 0);
          _magDummy.rotation.set(0, 0, 0);
          _magDummy.scale.set(0, 0, 0);
          _magDummy.updateMatrix();
        }
        casingsInst.setMatrixAt(k, _magDummy.matrix);
        bulletsInst.setMatrixAt(k, _magDummy.matrix);
      }
      casingsInst.instanceMatrix.needsUpdate = true;
      bulletsInst.instanceMatrix.needsUpdate = true;

      // Position rising anti-tilt follower snugly beneath the bottom-most remaining cartridge
      const followerT =
        visCount === 0
          ? slotTopT
          : Math.min(0.935, slotTopT + visCount * stepT + springLagT + 0.015);
      const fs = sampleArMagCurve(followerT);
      followerMesh.position.set(0, fs.y, fs.z);
      followerMesh.rotation.set(fs.pitch, 0, 0);

      // Stretch internal 10-coil zigzag steel magazine spring between floorplate and follower underside
      const springTopT = Math.min(0.96, followerT + 0.022);
      const springBotT = 0.972;
      const coilSpan = Math.max(0.012, springBotT - springTopT);
      const zigZ = 0.0185;
      for (let c = 0; c < SPRING_COILS; c++) {
        const t0 = springTopT + (c / SPRING_COILS) * coilSpan;
        const t1 = springTopT + ((c + 1) / SPRING_COILS) * coilSpan;
        const p0 = sampleArMagCurve(t0);
        const p1 = sampleArMagCurve(t1);
        const zOff0 = c % 2 === 0 ? -zigZ : zigZ;
        const zOff1 = c % 2 === 0 ? zigZ : -zigZ;
        const xOff0 = c % 2 === 0 ? -0.003 : 0.003;
        const xOff1 = c % 2 === 0 ? 0.003 : -0.003;

        _magPosA.set(xOff0, p0.y - zOff0 * Math.sin(p0.pitch), p0.z + zOff0 * Math.cos(p0.pitch));
        _magPosB.set(xOff1, p1.y - zOff1 * Math.sin(p1.pitch), p1.z + zOff1 * Math.cos(p1.pitch));
        _magMid.addVectors(_magPosA, _magPosB).multiplyScalar(0.5);
        _magDir.subVectors(_magPosB, _magPosA);
        const len = Math.max(0.002, _magDir.length());
        _magDir.divideScalar(len);
        _magQuat.setFromUnitVectors(_magUp, _magDir);

        _magDummy.position.copy(_magMid);
        _magDummy.quaternion.copy(_magQuat);
        _magDummy.scale.set(1, len, 1);
        _magDummy.updateMatrix();
        springInst.setMatrixAt(c, _magDummy.matrix);
      }
      springInst.instanceMatrix.needsUpdate = true;
    };

    // Initialize full 30-round magazine immediately on build
    updateArMagVisual(MAG_CAPACITY, MAG_CAPACITY, 0);
    setMagAmmo = updateArMagVisual;

    muzzleZ = -0.68;
    muzzleY = 0.054;
    sightY = 0.118;
    adsZ = -0.35;
    // Per-weapon FPS & TPS placement: subtle tactical cant in hip-fire showcases the forged billet receiver &
    // gleaming 30-round clear magazine cleanly in FPS while snapping razor-flat on ADS!
    fpsHipPos = new THREE.Vector3(0.214, -0.188, -0.495);
    fpsHipRot = new THREE.Euler(0.022, 0.09, -0.115);
    rightHandPos = new THREE.Vector3(0.0, -0.046, 0.032);
    rightHandRot = new THREE.Euler(0.24, -0.14, -0.05);
    leftHandPos = new THREE.Vector3(-0.012, 0.006, -0.365);
    leftHandRot = new THREE.Euler(0.06, 0.38, 0.68);
    gripStyle = 'ar_cclamp';
    leftHandOffset.copy(leftHandPos);
    tpsMountOffset = new THREE.Vector3(0.0, 0.058, -0.03);
    tpsArmPose = {
      rightArmX: Math.PI * 0.43,
      leftArmX: Math.PI * 0.4,
      leftArmZ: -0.26,
      rightElbowX: 0.2,
      leftElbowX: 0.4,
    };
  } else {
    // Mossberg 500 12-Gauge Tactical Pump Shotgun — rounded-crown receiver & contoured stock
    const receiver = new THREE.Mesh(WEAPON_GEOS.sgReceiver, m.gangCerakote);
    receiver.position.set(0, 0.036, -0.04);
    const portBolt = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.007, 0.022, 0.084, 0.0018), m.chromeSteel);
    portBolt.position.set(0.0245, 0.042, -0.055);
    const sgRail = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.022, 0.009, 0.178, 0.0018), m.bluedSteel);
    sgRail.position.set(0, 0.078, -0.045);
    const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0032, 8, 18), m.bluedSteel);
    ghostRing.position.set(0, 0.095, 0.035);
    const ghostGuardL = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.004, 0.022, 0.015, 0.001), m.gangAnodized);
    ghostGuardL.position.set(-0.016, 0.095, 0.035);
    const ghostGuardR = ghostGuardL.clone();
    ghostGuardR.position.x = 0.016;
    group.add(receiver, portBolt, sgRail, ghostRing, ghostGuardL, ghostGuardR);

    // 6-shell side-saddle carrier loaded with 12ga hulls, brass heads & gleaming silver primers
    const saddlePlate = new THREE.Mesh(WEAPON_GEOS.sgSaddle, m.darkPolymer);
    saddlePlate.position.set(-0.029, 0.035, -0.045);
    group.add(saddlePlate);
    for (let s = 0; s < 6; s++) {
      const sz = -0.125 + s * 0.032;
      const shellHull = new THREE.Mesh(new THREE.CylinderGeometry(0.0088, 0.0088, 0.05, 12), m.gangAnodized);
      shellHull.position.set(-0.037, 0.034, sz);
      const shellBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.0094, 0.0094, 0.016, 12), m.brassMat);
      shellBrass.position.set(-0.037, 0.061, sz);
      const shellPrimer = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.002, 8), m.chromeSteel);
      shellPrimer.position.set(-0.037, 0.0695, sz);
      group.add(shellHull, shellBrass, shellPrimer);
    }

    // Contoured extruded tactical buttstock + ergonomic pistol grip + trigger guard + curved trigger
    const stock = new THREE.Mesh(WEAPON_GEOS.sgStock, m.darkPolymer);
    const cheekRest = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.135, 14, 1, false, -Math.PI * 0.5, Math.PI), m.gangPolymer);
    cheekRest.rotation.x = Math.PI / 2 - 0.1;
    cheekRest.position.set(0, 0.036, 0.215);
    const sgGrip = new THREE.Mesh(WEAPON_GEOS.sgGrip, m.darkPolymer);
    sgGrip.position.set(0, -0.054, 0.098);
    sgGrip.rotation.x = 0.28;
    const sgTg = new THREE.Mesh(WEAPON_GEOS.triggerGuardBow, m.bluedSteel);
    sgTg.position.set(0, -0.028, 0.025);
    const sgTrig = new THREE.Mesh(WEAPON_GEOS.curvedTrigger, m.chromeSteel);
    sgTrig.position.set(0, -0.013, 0.032);
    const buttpad = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.044, 0.112, 0.02, 0.005, 0.006), m.gangPolymer);
    buttpad.position.set(0, -0.026, 0.369);
    group.add(stock, cheekRest, sgGrip, sgTg, sgTrig, buttpad);

    // Heavy 18.5" 12-gauge barrel + perforated ventilated heat shield + fiber-optic front sight (y = 0.095!)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0175, 0.59, 16), m.bluedSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.062, -0.465);
    const muzzleCrown = new THREE.Mesh(new THREE.TorusGeometry(0.0148, 0.0022, 8, 16), m.chromeSteel);
    muzzleCrown.position.set(0, 0.062, -0.76);
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.013, 12), m.darkPolymer);
    bore.rotation.y = Math.PI;
    bore.position.set(0, 0.062, -0.761);
    const heatShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0225, 0.0225, 0.4, 16, 1, false, -Math.PI * 0.65, Math.PI * 1.3),
      m.gangCerakote
    );
    heatShield.rotation.x = Math.PI / 2;
    heatShield.position.set(0, 0.064, -0.38);
    // Perforated cooling vent holes along top/sides of heat shield
    for (let h = 0; h < 9; h++) {
      const hz = -0.21 - h * 0.042;
      for (const ang of [-0.55, 0, 0.55]) {
        const ventHole = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.003, 8), m.darkPolymer);
        ventHole.position.set(Math.sin(ang) * 0.0225, 0.064 + Math.cos(ang) * 0.0225, hz);
        ventHole.rotation.z = -ang;
        group.add(ventHole);
      }
    }
    const frontRamp = new THREE.Mesh(WEAPON_GEOS.sgFrontRamp, m.bluedSteel);
    frontRamp.position.set(0, 0.083, -0.732);
    const fiberSight = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.018, 8), m.tritiumGreen);
    fiberSight.rotation.x = Math.PI / 2;
    fiberSight.position.set(0, 0.095, -0.735);
    group.add(barrel, muzzleCrown, bore, heatShield, frontRamp, fiberSight);

    // Under-barrel 8-rd tubular magazine + contoured barrel clamp + knurled tactical barrel flashlight
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.53, 14), m.gunMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.024, -0.435);
    const magCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.0155, 0.028, 14), m.gangAnodized);
    magCap.rotation.x = Math.PI / 2;
    magCap.position.set(0, 0.024, -0.71);
    const clamp = new THREE.Mesh(WEAPON_GEOS.sgClamp, m.gangAnodized);
    clamp.position.set(0, 0.044, -0.645);
    const sgLight = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.014, 0.095, 14), m.bluedSteel);
    sgLight.rotation.x = Math.PI / 2;
    sgLight.position.set(0.032, 0.028, -0.655);
    const sgBezel = new THREE.Mesh(new THREE.TorusGeometry(0.0148, 0.0022, 6, 14), m.chromeSteel);
    sgBezel.position.set(0.032, 0.028, -0.702);
    const sgLens = new THREE.Mesh(new THREE.CircleGeometry(0.0118, 12), m.tacLensMat);
    sgLens.rotation.y = Math.PI;
    sgLens.position.set(0.032, 0.028, -0.704);
    group.add(tube, magCap, clamp, sgLight, sgBezel, sgLens);

    // Sculpted LatheGeometry ribbed sliding pump forend + dual steel action bars
    const pumpGroup = new THREE.Group();
    pumpGroup.position.set(0, 0.024, -0.39);
    slideRestZ = -0.39;
    const pumpMesh = new THREE.Mesh(WEAPON_GEOS.sgPump, m.gangPolymer);
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.24, 6), m.chromeSteel);
    barL.rotation.x = Math.PI / 2;
    barL.position.set(-0.02, 0.004, 0.14);
    const barR = barL.clone();
    barR.position.x = 0.02;
    pumpGroup.add(pumpMesh, barL, barR);
    group.add(pumpGroup);
    slideOrBolt = pumpGroup;

    muzzleZ = -0.77;
    muzzleY = 0.062;
    sightY = 0.095;
    adsZ = -0.38;
    // Per-weapon FPS & TPS placement (clear sight picture over ghost ring & fiber front sight)
    fpsHipPos = new THREE.Vector3(0.235, -0.228, -0.485);
    fpsHipRot = new THREE.Euler(0.008, 0.035, -0.02);
    rightHandPos = new THREE.Vector3(0.0, -0.042, 0.102);
    rightHandRot = new THREE.Euler(0.28, -0.15, -0.06);
    leftHandPos = new THREE.Vector3(-0.004, -0.004, -0.39);
    leftHandRot = new THREE.Euler(0.02, 0.28, 1.18);
    gripStyle = 'pump_forend';
    leftHandOffset.copy(leftHandPos);
    leftHandTracksSlide = true;
    tpsMountOffset = new THREE.Vector3(0.0, 0.052, -0.098);
    tpsArmPose = {
      rightArmX: Math.PI * 0.41,
      leftArmX: Math.PI * 0.42,
      leftArmZ: -0.24,
      rightElbowX: 0.24,
      leftElbowX: 0.3,
    };
  }

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, muzzleY, muzzleZ);
  group.add(muzzle);

  // Volumetric multi-plane starburst muzzle flash — crisp & compact in FPS so target visibility stays 100% clear!
  const muzzleFlash = new THREE.Group();
  const isDraco = weaponId === 'draco';
  const baseFlashScale = isDraco ? 1.55 : weaponId === 'shotgun' ? 1.35 : 0.92;
  const flashScale = isFirstPerson ? baseFlashScale * 0.36 : baseFlashScale;
  muzzleFlash.position.set(
    0,
    muzzleY,
    muzzleZ - (isFirstPerson ? 0.085 : isDraco ? 0.1 : 0.07)
  );
  const flareA = new THREE.Mesh(_sharedFlashCoreGeo, m.flashMatCore);
  flareA.scale.setScalar(flashScale * (isFirstPerson ? 0.8 : 1.0));
  const flareB = new THREE.Mesh(_sharedFlashOuterGeo, m.flashMatOuter);
  flareB.scale.set(1.32 * flashScale, 0.34 * flashScale, 1.18 * flashScale);
  const flareC = new THREE.Mesh(_sharedFlashOuterGeo, m.flashMatOuter);
  flareC.scale.set(0.34 * flashScale, 1.32 * flashScale, 1.18 * flashScale);
  muzzleFlash.add(flareA, flareB, flareC);

  if (isDraco) {
    // Diagonal X-fireball plumes (tighter in FPS so they frame the barrel without blinding the target)
    const flareD = new THREE.Mesh(_sharedFlashOuterGeo, m.flashMatOuter);
    flareD.scale.set(1.08 * flashScale, 0.32 * flashScale, 1.0 * flashScale);
    flareD.rotation.z = Math.PI / 4;
    const flareE = new THREE.Mesh(_sharedFlashOuterGeo, m.flashMatOuter);
    flareE.scale.set(1.08 * flashScale, 0.32 * flashScale, 1.0 * flashScale);
    flareE.rotation.z = -Math.PI / 4;
    muzzleFlash.add(flareD, flareE);
  }

  if (glowHaloTex) {
    const flashSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowHaloTex,
        color: isDraco ? 0xffb336 : 0xffc66d,
        transparent: true,
        opacity: isFirstPerson ? (isDraco ? 0.42 : 0.34) : isDraco ? 0.88 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    const spriteSz = isFirstPerson
      ? isDraco
        ? 0.36
        : weaponId === 'shotgun'
        ? 0.3
        : 0.22
      : isDraco
      ? 1.1
      : weaponId === 'shotgun'
      ? 0.82
      : 0.56;
    flashSprite.scale.set(spriteSz, spriteSz, 1);
    flashSprite.raycast = () => {};
    muzzleFlash.add(flashSprite);
  }
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return {
    group,
    muzzle,
    muzzleFlash,
    slideOrBolt,
    slideRestZ,
    chargingHandle,
    chargingHandleRestZ,
    magGroup,
    setMagAmmo,
    setFireSelector,
    sightY,
    adsZ,
    leftHandOffset,
    leftHandTracksSlide,
    laserBeam,
    fpsHipPos,
    fpsHipRot,
    rightHandPos,
    rightHandRot,
    leftHandPos,
    leftHandRot,
    gripStyle,
    tpsMountOffset,
    tpsArmPose,
  };
}

/**
 * Builds high-detail anatomical First-Person arms & hands matching the Saints Row 2 Boss silhouette:
 * black lambskin leather jacket sleeves with visible gang-colored ribbed cuffs, anatomically
 * sculpted palms (metacarpal dorsum, knuckle ridge, fleshy thenar & hypothenar pads), 3-joint
 * articulated fingers with tapered phalanges & fingernails, shiny gold signet rings, a luxury
 * gold presidential wristwatch on the left wrist, and dynamic per-weapon finger posing + trigger pull.
 *
 * Both rArm and lArm pivot directly at their palm grip center (0, 0, 0) so per-weapon
 * rightHandPos/Rot and leftHandPos/Rot lock cleanly onto each firearm's grip & forend.
 */
export function buildFpsArmsRig(
  faction: FactionId,
  fabricNormalTex?: THREE.Texture,
  skinNormalTex?: THREE.Texture,
  fabricRoughnessTex?: THREE.Texture
): FpsArmsRig {
  const g = new THREE.Group();
  const gangCfg = faction !== 'apd' && faction !== 'civilian' ? GANGS[faction] : null;
  const gangColor = gangCfg ? gangCfg.primaryColor : 0x1e293b;

  // Heavy matte jet-black micro-studded streetwear hoodie sleeve
  const leatherSleeveMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('studded_hoodie', 0x111317, gangColor, 'ZONE 6'),
    roughness: 0.9,
    roughnessMap: fabricRoughnessTex || null,
    metalness: 0.03,
    sheen: 0.18,
    sheenRoughness: 0.86,
    normalMap: fabricNormalTex || null,
    normalScale: new THREE.Vector2(0.76, 0.76),
    envMapIntensity: 0.22,
  });
  const gangCuffMat = new THREE.MeshPhysicalMaterial({
    color: 0x15171c,
    roughness: 0.92,
    roughnessMap: fabricRoughnessTex || null,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.88,
    envMapIntensity: 0.2,
    normalMap: fabricNormalTex || null,
    normalScale: new THREE.Vector2(0.75, 0.75),
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xb9825c,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.14,
    sheenColor: new THREE.Color(0xf4a882),
    sheenRoughness: 0.84,
    clearcoat: 0,
    clearcoatRoughness: 0.75,
    envMapIntensity: 0.24,
    normalMap: skinNormalTex || null,
    normalScale: new THREE.Vector2(0.36, 0.36),
  });
  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xb58567,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    specularIntensity: 0.18,
    envMapIntensity: 0.08,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0c43e,
    metalness: 0.56,
    roughness: 0.54,
    anisotropy: 0.22,
    clearcoat: 0,
    specularIntensity: 0.34,
    envMapIntensity: 0.22,
  });
  const watchDialMat = new THREE.MeshPhysicalMaterial({
    color: 0x070b14,
    metalness: 0.18,
    roughness: 0.44,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    specularIntensity: 0.28,
    envMapIntensity: 0.18,
  });
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f0fa,
    metalness: 0.08,
    roughness: 0.34,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    specularIntensity: 0.36,
    envMapIntensity: 0.26,
  });
  const dialTickMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  interface FingerJoints {
    prox: THREE.Group;
    mid: THREE.Group;
    dist: THREE.Group;
  }
  interface BuiltHand {
    group: THREE.Group;
    fingers: FingerJoints[];
    thumbProx: THREE.Group;
    thumbDist: THREE.Group;
  }

  const buildDetailedHand = (side: 'left' | 'right'): BuiltHand => {
    const hand = new THREE.Group();
    const s: 1 | -1 = side === 'right' ? 1 : -1;

    // Anatomically sculpted palm with dorsal tendon plane, knuckle ridge, and thenar/hypothenar pads
    const palm = new THREE.Mesh(
      side === 'right' ? WEAPON_GEOS.fpsPalmRight : WEAPON_GEOS.fpsPalmLeft,
      skinMat
    );
    palm.position.set(0.022 * s, 0.002, 0.025);
    hand.add(palm);

    // 4 Individually articulated 3-joint fingers (proximal -> middle -> distal + fingernail + knuckle spheres)
    const fingerSpecs = [
      {
        y: 0.025,
        z: -0.015,
        proxGeo: WEAPON_GEOS.fingerProxIndex,
        midGeo: WEAPON_GEOS.fingerMidIndex,
        distGeo: WEAPON_GEOS.fingerDistIndex,
        proxLen: 0.036,
        midLen: 0.024,
        distLen: 0.021,
        r: 0.0086,
      },
      {
        y: 0.009,
        z: -0.018,
        proxGeo: WEAPON_GEOS.fingerProxMid,
        midGeo: WEAPON_GEOS.fingerMidMid,
        distGeo: WEAPON_GEOS.fingerDistMid,
        proxLen: 0.04,
        midLen: 0.026,
        distLen: 0.022,
        r: 0.009,
      },
      {
        y: -0.007,
        z: -0.016,
        proxGeo: WEAPON_GEOS.fingerProxIndex,
        midGeo: WEAPON_GEOS.fingerMidIndex,
        distGeo: WEAPON_GEOS.fingerDistIndex,
        proxLen: 0.036,
        midLen: 0.024,
        distLen: 0.021,
        r: 0.0084,
      },
      {
        y: -0.022,
        z: -0.012,
        proxGeo: WEAPON_GEOS.fingerProxPinky,
        midGeo: WEAPON_GEOS.fingerMidPinky,
        distGeo: WEAPON_GEOS.fingerDistPinky,
        proxLen: 0.03,
        midLen: 0.02,
        distLen: 0.018,
        r: 0.0074,
      },
    ];

    const fingers: FingerJoints[] = [];
    for (let f = 0; f < 4; f++) {
      const sp = fingerSpecs[f];

      // Metacarpal knuckle sphere
      const mcp = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 1.12, 8, 6), skinMat);
      mcp.position.set(0.018 * s, sp.y, sp.z);
      hand.add(mcp);

      const prox = new THREE.Group();
      prox.position.set(0.018 * s, sp.y, sp.z);
      const proxMesh = new THREE.Mesh(sp.proxGeo, skinMat);
      prox.add(proxMesh);

      // Iconic Iced-Out Gold Signet Rings with diamond stone inlay on ring & pinky fingers
      if (f === 2 || (side === 'right' && f === 3)) {
        const ringBand = new THREE.Mesh(new THREE.TorusGeometry(sp.r * 1.12, 0.0026, 8, 16), goldMat);
        ringBand.position.set(0, 0, -sp.proxLen * 0.42);
        const signetTop = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.004, 0.0085, 0.009, 0.001), goldMat);
        signetTop.position.set(sp.r * 1.15 * s, 0, -sp.proxLen * 0.42);
        const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.0028, 0), diamondMat);
        stone.position.set((sp.r * 1.15 + 0.0024) * s, 0, -sp.proxLen * 0.42);
        prox.add(ringBand, signetTop, stone);
      }

      // PIP knuckle + middle phalanx
      const mid = new THREE.Group();
      mid.position.set(0, 0, -sp.proxLen * 0.96);
      const pip = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 0.94, 8, 6), skinMat);
      const midMesh = new THREE.Mesh(sp.midGeo, skinMat);
      mid.add(pip, midMesh);
      prox.add(mid);

      // DIP knuckle + distal fingertip + sculpted fingernail
      const dist = new THREE.Group();
      dist.position.set(0, 0, -sp.midLen * 0.96);
      const dip = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 0.82, 8, 6), skinMat);
      const distMesh = new THREE.Mesh(sp.distGeo, skinMat);
      const nail = new THREE.Mesh(WEAPON_GEOS.fingernail, nailMat);
      nail.position.set(sp.r * 0.68 * s, 0, -sp.distLen * 0.62);
      dist.add(dip, distMesh, nail);
      mid.add(dist);

      hand.add(prox);
      fingers.push({ prox, mid, dist });
    }

    // Articulated 2-joint opposable thumb anchored on the fleshy thenar pad
    const thumbProx = new THREE.Group();
    thumbProx.position.set(0.008 * s, 0.029, 0.008);
    const thumbKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 8, 6), skinMat);
    const thumbProxMesh = new THREE.Mesh(WEAPON_GEOS.thumbProx, skinMat);
    thumbProx.add(thumbKnuckle, thumbProxMesh);

    const thumbDist = new THREE.Group();
    thumbDist.position.set(0, 0, -0.034);
    const thumbIp = new THREE.Mesh(new THREE.SphereGeometry(0.0098, 8, 6), skinMat);
    const thumbDistMesh = new THREE.Mesh(WEAPON_GEOS.thumbDist, skinMat);
    const thumbNail = new THREE.Mesh(WEAPON_GEOS.fingernail, nailMat);
    thumbNail.scale.set(1.0, 1.25, 1.2);
    thumbNail.position.set(0.0072 * s, 0.002, -0.018);
    thumbDist.add(thumbIp, thumbDistMesh, thumbNail);
    thumbProx.add(thumbDist);

    hand.add(thumbProx);

    return { group: hand, fingers, thumbProx, thumbDist };
  };

  // Helper to curl all 3 joints of a finger smoothly around a grip/forend
  const setFingerCurl = (f: FingerJoints, s: 1 | -1, proxY: number, midY: number, distY: number, spreadX = 0) => {
    f.prox.rotation.set(spreadX, s * proxY, 0);
    f.mid.rotation.set(0, s * midY, 0);
    f.dist.rotation.set(0, s * distY, 0);
  };

  // --- RIGHT SHOOTING ARM (pivoted cleanly at palm grip center!) ---
  const rightRestPos = new THREE.Vector3(0.0, -0.046, 0.02);
  const rightRestRot = new THREE.Euler(0.22, -0.14, -0.05);
  const rArm = new THREE.Group();
  rArm.position.copy(rightRestPos);
  rArm.rotation.copy(rightRestRot);

  const rHandBuilt = buildDetailedHand('right');
  const rHand = rHandBuilt.group;

  const rWrist = new THREE.Mesh(WEAPON_GEOS.fpsWrist, skinMat);
  rWrist.position.set(0.024, -0.005, 0.052);
  rWrist.rotation.set(0.04, 0.08, 0);

  const rGangCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.042, 0.038, 16), gangCuffMat);
  rGangCuff.rotation.x = Math.PI / 2;
  rGangCuff.scale.set(0.92, 1.0, 1.08);
  rGangCuff.position.set(0.028, -0.008, 0.11);

  const rForearm = new THREE.Mesh(WEAPON_GEOS.fpsForearm, leatherSleeveMat);
  rForearm.position.set(0.031, -0.011, 0.122);
  rForearm.rotation.set(0.07, 0.14, 0);

  const rCuffBtn = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 6), goldMat);
  rCuffBtn.position.set(0.074, -0.012, 0.142);

  // Fanned stack of $100 bills with gold currency band (shown during Flex Cash emote!)
  const cashProp = buildCashFanProp(1.0);
  cashProp.position.set(-0.012, 0.014, -0.056);
  cashProp.rotation.set(0.18, 0.35, -0.25);
  cashProp.visible = false;
  rHand.add(cashProp);

  // Iced-Out Diamond Tennis Bracelet on right shooting wrist
  const rBracelet = new THREE.Group();
  rBracelet.position.set(0.025, -0.006, 0.078);
  const rBraceletBand = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0038, 8, 22), goldMat);
  rBraceletBand.scale.set(0.9, 1.1, 1);
  rBracelet.add(rBraceletBand);
  for (let b = 0; b < 12; b++) {
    const a = (b / 12) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0032, 0), diamondMat);
    gem.position.set(Math.cos(a) * 0.034, Math.sin(a) * 0.041, 0);
    rBracelet.add(gem);
  }
  rArm.add(rHand, rWrist, rBracelet, rGangCuff, rForearm, rCuffBtn);
  g.add(rArm);

  // --- LEFT SUPPORT ARM + ICED-OUT LUXURY GOLD PRESIDENTIAL WATCH ---
  const leftRestPos = new THREE.Vector3(-0.01, -0.052, 0.002);
  const leftRestRot = new THREE.Euler(0.2, 0.56, 0.08);
  const lArm = new THREE.Group();
  lArm.position.copy(leftRestPos);
  lArm.rotation.copy(leftRestRot);

  const lHandBuilt = buildDetailedHand('left');
  const lHand = lHandBuilt.group;

  const lWrist = new THREE.Mesh(WEAPON_GEOS.fpsWrist, skinMat);
  lWrist.position.set(-0.024, -0.005, 0.052);
  lWrist.rotation.set(0.04, -0.08, 0);

  // Luxury Iced-Out Gold Presidential Watch with diamond-studded bezel, sapphire crystal dial, luminous hands & crown
  const watchGroup = new THREE.Group();
  watchGroup.position.set(-0.026, -0.006, 0.082);
  const watchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.022, 20), goldMat);
  watchBand.rotation.x = Math.PI / 2;
  watchBand.scale.set(0.88, 1.0, 1.12);
  const watchFaceGroup = new THREE.Group();
  watchFaceGroup.position.set(-0.026, 0.018, 0);
  watchFaceGroup.rotation.z = 0.78;
  const watchBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.0215, 0.0225, 0.01, 22), goldMat);
  const watchDial = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.011, 20), watchDialMat);
  watchDial.position.y = 0.0005;
  const watchCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.008, 10), goldMat);
  watchCrown.rotation.x = Math.PI / 2;
  watchCrown.position.set(0, 0.001, -0.0225);
  // Hour & minute gold watch hands
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0012, 0.009), goldMat);
  hourHand.position.set(0.0025, 0.0066, -0.002);
  hourHand.rotation.y = -0.7;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0012, 0.0135), dialTickMat);
  minHand.position.set(-0.003, 0.007, -0.0035);
  minHand.rotation.y = 0.65;
  watchFaceGroup.add(watchBezel, watchDial, watchCrown, hourHand, minHand);
  for (let h = 0; h < 12; h++) {
    const a = (h * Math.PI) / 6;
    const bezelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0022, 0), diamondMat);
    bezelGem.position.set(Math.sin(a) * 0.0192, 0.0056, Math.cos(a) * 0.0192);
    watchFaceGroup.add(bezelGem);
    if (h % 3 === 0) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.0016, 0.0046), dialTickMat);
      tick.position.set(Math.sin(a) * 0.012, 0.0064, Math.cos(a) * 0.012);
      tick.rotation.y = a;
      watchFaceGroup.add(tick);
    }
  }
  watchGroup.add(watchBand, watchFaceGroup);

  const lGangCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.041, 0.038, 16), gangCuffMat);
  lGangCuff.rotation.x = Math.PI / 2;
  lGangCuff.scale.set(0.92, 1.0, 1.08);
  lGangCuff.position.set(-0.028, -0.008, 0.112);

  const lForearm = new THREE.Mesh(WEAPON_GEOS.fpsForearm, leatherSleeveMat);
  lForearm.position.set(-0.031, -0.011, 0.124);
  lForearm.rotation.set(0.07, -0.15, 0);

  lArm.add(lHand, lWrist, watchGroup, lGangCuff, lForearm);
  g.add(lArm);

  // Per-weapon & per-gang-sign articulated 5-finger & thumb pose controller
  let activePose: FpsGripOrEmotePose | '' = '';
  let triggerPullAmt = 0;

  const isWeaponGrip = (p: FpsGripOrEmotePose | ''): boolean =>
    p === 'pistol_support' || p === 'ak_forend' || p === 'ar_cclamp' || p === 'pump_forend';

  const updateRightTriggerFinger = () => {
    const idx = rHandBuilt.fingers[0];
    if (!isWeaponGrip(activePose)) return;
    // Trigger finger reaches forward into trigger guard and squeezes smoothly on gunfire
    const squeeze = triggerPullAmt * 0.34;
    setFingerCurl(idx, 1, 0.24 + squeeze, 0.44 + squeeze * 0.9, 0.56 + squeeze * 0.7, 0.12);
  };

  const applyGripPose = (style: FpsGripOrEmotePose) => {
    if (style === activePose) return;
    activePose = style;
    cashProp.visible = style === 'cash_hold';

    // --- 1. DISTINCT GANG SIGNS & RP EMOTE TWO-HAND POSES ---
    if (style === 'open_palm') {
      // Surrender / Hands Up / Push-ups flat palms: all 5 fingers straight & splayed
      for (const [hand, s] of [
        [lHandBuilt, -1 as const],
        [rHandBuilt, 1 as const],
      ] as const) {
        setFingerCurl(hand.fingers[0], s, 0.05, 0.05, 0.04, -0.14);
        setFingerCurl(hand.fingers[1], s, 0.05, 0.05, 0.04, -0.04);
        setFingerCurl(hand.fingers[2], s, 0.06, 0.06, 0.04, 0.05);
        setFingerCurl(hand.fingers[3], s, 0.08, 0.08, 0.06, 0.16);
        hand.thumbProx.rotation.set(0.26, s * 0.06, s * 0.14);
        hand.thumbDist.rotation.set(0.04, s * 0.04, 0);
      }
      return;
    }

    if (style === 'fist') {
      for (const [hand, s] of [
        [lHandBuilt, -1 as const],
        [rHandBuilt, 1 as const],
      ] as const) {
        setFingerCurl(hand.fingers[0], s, 1.16, 1.28, 1.02, -0.04);
        setFingerCurl(hand.fingers[1], s, 1.2, 1.32, 1.05, 0);
        setFingerCurl(hand.fingers[2], s, 1.24, 1.34, 1.06, 0.03);
        setFingerCurl(hand.fingers[3], s, 1.28, 1.36, 1.08, 0.06);
        hand.thumbProx.rotation.set(-0.24, s * 0.72, 0.1);
        hand.thumbDist.rotation.set(0.06, s * 0.45, 0);
      }
      return;
    }

    if (style === 'cash_hold') {
      // Left hand relaxed flat to showcase gleaming Gold Presidential Watch
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.16, 0.18, 0.14, -0.08);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.2, 0.22, 0.16, -0.02);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.24, 0.26, 0.18, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.28, 0.3, 0.22, 0.1);
      lHandBuilt.thumbProx.rotation.set(0.12, -0.22, 0.14);
      lHandBuilt.thumbDist.rotation.set(0, -0.14, 0);

      // Right hand pinches & fans the 3D $100 cash stack
      setFingerCurl(rHandBuilt.fingers[0], 1, 0.34, 0.42, 0.28, -0.08);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.44, 0.52, 0.36, 0.02);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.88, 0.96, 0.74, 0.06);
      setFingerCurl(rHandBuilt.fingers[3], 1, 0.96, 1.04, 0.8, 0.1);
      rHandBuilt.thumbProx.rotation.set(-0.08, 0.48, 0.16);
      rHandBuilt.thumbDist.rotation.set(0.04, 0.26, 0);
      return;
    }

    if (style === 'sign_westend') {
      // GRAPE STREET CRIPS: Left Hand = Curved "C" Claw, Right Hand = Watts "W" (3 fanned up, pinky tucked)
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.44, 0.62, 0.54, -0.12);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.48, 0.64, 0.56, -0.04);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.52, 0.68, 0.58, 0.03);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.56, 0.72, 0.62, 0.08);
      lHandBuilt.thumbProx.rotation.set(0.46, -0.34, 0.24);
      lHandBuilt.thumbDist.rotation.set(0.22, -0.48, 0);

      setFingerCurl(rHandBuilt.fingers[0], 1, 0.06, 0.06, 0.04, -0.22);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.06, 0.06, 0.04, -0.02);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.08, 0.08, 0.06, 0.2);
      setFingerCurl(rHandBuilt.fingers[3], 1, 1.26, 1.34, 1.05, 0.08);
      rHandBuilt.thumbProx.rotation.set(-0.28, 0.84, 0.14);
      rHandBuilt.thumbDist.rotation.set(0.06, 0.48, 0);
      return;
    }

    if (style === 'sign_eastside') {
      // 4TH STREET PIRUS: Left Hand = Crisp "4-Up" (all 4 straight, thumb tucked), Right Hand = Piru "P" Loop
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.05, 0.05, 0.04, -0.17);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.05, 0.05, 0.04, -0.05);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.05, 0.05, 0.04, 0.06);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.06, 0.06, 0.05, 0.18);
      lHandBuilt.thumbProx.rotation.set(-0.34, -0.92, 0.12);
      lHandBuilt.thumbDist.rotation.set(0.08, -0.52, 0);

      setFingerCurl(rHandBuilt.fingers[0], 1, 0.72, 0.92, 0.74, -0.08);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.08, 0.1, 0.06, -0.05);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.1, 0.12, 0.08, 0.08);
      setFingerCurl(rHandBuilt.fingers[3], 1, 0.12, 0.14, 0.08, 0.22);
      rHandBuilt.thumbProx.rotation.set(0.2, 0.58, 0.2);
      rHandBuilt.thumbDist.rotation.set(0.14, 0.5, 0);
      return;
    }

    if (style === 'sign_edgewood') {
      // ATL SLIME: Left Hand = Sharp "Slatt" Horns (index + pinky), Right Hand = Wipe-Nose Two-Finger Glide
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.05, 0.06, 0.04, -0.22);
      setFingerCurl(lHandBuilt.fingers[1], -1, 1.24, 1.32, 1.04, 0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 1.26, 1.34, 1.06, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.07, 0.08, 0.06, 0.22);
      lHandBuilt.thumbProx.rotation.set(-0.24, -0.78, 0.1);
      lHandBuilt.thumbDist.rotation.set(0.04, -0.44, 0);

      setFingerCurl(rHandBuilt.fingers[0], 1, 0.05, 0.05, 0.04, -0.04);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.05, 0.05, 0.04, 0.03);
      setFingerCurl(rHandBuilt.fingers[2], 1, 1.26, 1.34, 1.06, 0.04);
      setFingerCurl(rHandBuilt.fingers[3], 1, 1.28, 1.36, 1.08, 0.08);
      rHandBuilt.thumbProx.rotation.set(-0.26, 0.78, 0.12);
      rHandBuilt.thumbDist.rotation.set(0.05, 0.44, 0);
      return;
    }

    if (style === 'sign_oldnatl') {
      // HOOVER 30S: Left Hand = Crisp "3-Up" (30s), Right Hand = Spread "H-Fork / Groove" (index + middle V)
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.06, 0.06, 0.04, -0.2);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.06, 0.06, 0.04, 0.0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.08, 0.08, 0.06, 0.2);
      setFingerCurl(lHandBuilt.fingers[3], -1, 1.28, 1.35, 1.08, 0.08);
      lHandBuilt.thumbProx.rotation.set(-0.28, -0.84, 0.12);
      lHandBuilt.thumbDist.rotation.set(0.06, -0.48, 0);

      setFingerCurl(rHandBuilt.fingers[0], 1, 0.05, 0.06, 0.04, -0.2);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.05, 0.06, 0.04, 0.16);
      setFingerCurl(rHandBuilt.fingers[2], 1, 1.24, 1.32, 1.05, 0.04);
      setFingerCurl(rHandBuilt.fingers[3], 1, 1.26, 1.34, 1.06, 0.08);
      rHandBuilt.thumbProx.rotation.set(0.14, 0.44, 0.08);
      rHandBuilt.thumbDist.rotation.set(0.04, 0.28, 0);
      return;
    }

    // --- 2. STANDARD WEAPON GRIPS & HOLSTERED / RELAXED ---
    if (style === 'holstered' || style === 'relaxed') {
      setFingerCurl(rHandBuilt.fingers[0], 1, 0.45, 0.55, 0.4, -0.06);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.5, 0.62, 0.45, 0);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.56, 0.68, 0.48, 0.04);
      setFingerCurl(rHandBuilt.fingers[3], 1, 0.62, 0.72, 0.52, 0.08);
      rHandBuilt.thumbProx.rotation.set(-0.1, 0.42, 0.12);
      rHandBuilt.thumbDist.rotation.set(0, 0.28, 0);
    } else if (style === 'taunt') {
      setFingerCurl(rHandBuilt.fingers[0], 1, 0.35, 0.45, 0.35, -0.06);
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.92, 1.05, 0.85, 0.02);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.98, 1.08, 0.88, 0.04);
      setFingerCurl(rHandBuilt.fingers[3], 1, 1.04, 1.12, 0.9, 0.06);
      rHandBuilt.thumbProx.rotation.set(-0.18, 0.55, -0.15);
      rHandBuilt.thumbDist.rotation.set(0.06, 0.42, 0);
    } else {
      // Tight weapon grip on middle, ring & pinky fingers
      setFingerCurl(rHandBuilt.fingers[1], 1, 0.92, 1.05, 0.85, 0.02);
      setFingerCurl(rHandBuilt.fingers[2], 1, 0.98, 1.08, 0.88, 0.04);
      setFingerCurl(rHandBuilt.fingers[3], 1, 1.04, 1.12, 0.9, 0.06);
      // Right thumb wraps securely around backstrap / safety selector
      rHandBuilt.thumbProx.rotation.set(-0.18, 0.55, -0.15);
      rHandBuilt.thumbDist.rotation.set(0.06, 0.42, 0);
    }
    updateRightTriggerFinger();

    // Left support hand: tailored finger curl & thumb positioning per weapon!
    if (style === 'pistol_support') {
      // Glock 19 Switch: Modern thumbs-forward combat wrap over right knuckles
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.88, 0.96, 0.75, 0.02);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.92, 1.0, 0.78, 0.03);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.96, 1.04, 0.82, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 1.0, 1.08, 0.86, 0.06);
      lHandBuilt.thumbProx.rotation.set(0.06, -0.14, 0.14);
      lHandBuilt.thumbDist.rotation.set(0.02, -0.06, 0);
    } else if (style === 'ak_forend') {
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.76, 0.82, 0.65, -0.08);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.82, 0.88, 0.68, -0.02);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.86, 0.92, 0.72, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.9, 0.96, 0.76, 0.08);
      lHandBuilt.thumbProx.rotation.set(-0.08, -0.28, 0.18);
      lHandBuilt.thumbDist.rotation.set(-0.04, -0.22, 0);
    } else if (style === 'ar_cclamp') {
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.86, 0.94, 0.76, -0.06);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.92, 1.0, 0.8, 0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.96, 1.04, 0.84, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 1.0, 1.06, 0.86, 0.08);
      lHandBuilt.thumbProx.rotation.set(0.18, -0.58, 0.12);
      lHandBuilt.thumbDist.rotation.set(0.08, -0.42, 0);
    } else if (style === 'pump_forend') {
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.92, 0.98, 0.82, -0.04);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.96, 1.02, 0.85, 0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.98, 1.04, 0.86, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 1.02, 1.08, 0.88, 0.08);
      lHandBuilt.thumbProx.rotation.set(-0.05, -0.44, 0.15);
      lHandBuilt.thumbDist.rotation.set(0.0, -0.34, 0);
    } else if (style === 'taunt') {
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.12, 0.14, 0.1, -0.14);
      setFingerCurl(lHandBuilt.fingers[1], -1, 1.18, 1.25, 0.95, 0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 1.22, 1.28, 0.98, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.14, 0.16, 0.12, 0.16);
      lHandBuilt.thumbProx.rotation.set(-0.22, -0.68, 0.08);
      lHandBuilt.thumbDist.rotation.set(0, -0.42, 0);
    } else {
      setFingerCurl(lHandBuilt.fingers[0], -1, 0.42, 0.52, 0.38, -0.05);
      setFingerCurl(lHandBuilt.fingers[1], -1, 0.48, 0.58, 0.42, 0);
      setFingerCurl(lHandBuilt.fingers[2], -1, 0.54, 0.64, 0.46, 0.04);
      setFingerCurl(lHandBuilt.fingers[3], -1, 0.6, 0.7, 0.5, 0.08);
      lHandBuilt.thumbProx.rotation.set(-0.1, -0.4, 0.12);
      lHandBuilt.thumbDist.rotation.set(0, -0.26, 0);
    }
  };

  const setTriggerPull = (amount: number) => {
    const clamped = THREE.MathUtils.clamp(amount, 0, 1);
    if (Math.abs(clamped - triggerPullAmt) > 0.01) {
      triggerPullAmt = clamped;
      updateRightTriggerFinger();
    }
  };

  applyGripPose('pistol_support');

  return {
    group: g,
    rightArm: rArm,
    leftArm: lArm,
    leftHand: lHand,
    rightHand: rHand,
    cashProp,
    leftRestPos,
    leftRestRot,
    rightRestPos,
    rightRestRot,
    applyGripPose,
    setTriggerPull,
  };
}

/**
 * Shared procedural 3D fanned stack of $100 bills wrapped in a gold bank strap
 * for the Flex Cash emote in both First-Person and Third-Person!
 */
export function buildCashFanProp(scale = 1): THREE.Group {
  const stack = new THREE.Group();
  const billMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c4a,
    roughness: 0.78,
    metalness: 0.04,
  });
  const billLightMat = new THREE.MeshStandardMaterial({
    color: 0x52a862,
    roughness: 0.74,
    metalness: 0.05,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.45,
    metalness: 0.25,
  });

  // 5 fanned bills fanning cleanly outward
  for (let i = 0; i < 5; i++) {
    const fan = (i - 2) * 0.14;
    const bill = new THREE.Mesh(
      new THREE.BoxGeometry(0.068 * scale, 0.004 * scale, 0.135 * scale),
      i % 2 === 0 ? billMat : billLightMat
    );
    bill.position.set(Math.sin(fan) * 0.022 * scale, (i - 2) * 0.0042 * scale, -0.02 * scale);
    bill.rotation.y = fan;
    stack.add(bill);
  }
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.078 * scale, 0.024 * scale, 0.028 * scale),
    strapMat
  );
  strap.position.set(0, 0, -0.008 * scale);
  stack.add(strap);
  return stack;
}

/**
 * Builds an anatomical, multi-part Saints Row 2 inspired urban character with sculpted
 * LatheGeometry human proportions and 6 distinct crew archetypes straight from the SR2 crew art:
 *   0: The Boss (Black leather overcoat + gang turtleneck + double gold medallion + Kangol cap + wheat Timbs)
 *   1: Enforcer / Gat (Open gang button-up over white tee + bleached spiky fade + rimless shades + gold watch)
 *   2: Street Runner / Shaundi (Athletic female build + black zip leather vest + gang white-stripe track pants + ponytail)
 *   3: Street OG / Pierce (Slate denim work jacket over striped gang polo + sideways snapback/bandana + wheat Timbs)
 *   4: Lieutenant / Troy (Black short-sleeve polo w/ gang stripe + bare tattooed forearms + slicked brown hair + light slacks)
 *   5: Alley Brawler (White ribbed tank-top + bare muscular arms + vibrant gang joggers + hip bandana + white AF1s)
 * Plus upgraded Civilians & APD SWAT Task Force rigs.
 */
// ============================================================================
// MODULE-CACHED LOCALIZED 3D BULLET WOUND & WET BLOOD SPLATTER ASSETS
// ============================================================================
interface WoundAssetBundle {
  splatterMats: THREE.MeshPhysicalMaterial[];
  dripMat: THREE.MeshPhysicalMaterial;
  craterRimMat: THREE.MeshPhysicalMaterial;
  craterCoreMat: THREE.MeshPhysicalMaterial;
  splatterCapGeo: THREE.BufferGeometry;
  dripGeo: THREE.BufferGeometry;
  craterRimGeo: THREE.BufferGeometry;
  craterCoreGeo: THREE.BufferGeometry;
}

let cachedWoundAssets: WoundAssetBundle | null = null;
const _woundLocal = new THREE.Vector3();
const _boneCenterWorld = new THREE.Vector3();
const _woundNormal = new THREE.Vector3();
const _woundZAxis = new THREE.Vector3(0, 0, 1);
const _woundQuat = new THREE.Quaternion();
const _woundRollQuat = new THREE.Quaternion();

function makeBloodSplatterCanvasTexture(seed: number, isDrip = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  let s = (seed * 9301 + 49297) % 233280;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  if (isDrip) {
    // Glossy downward blood soak & gravity streaks
    for (let i = 0; i < 6; i++) {
      const x = 68 + i * 24 + (rand() - 0.5) * 18;
      const topY = 18 + rand() * 34;
      const len = 95 + rand() * 125;
      const w = 8 + rand() * 14;
      const grad = ctx.createLinearGradient(x, topY, x, topY + len);
      grad.addColorStop(0, 'rgba(92, 6, 12, 0.92)');
      grad.addColorStop(0.55, 'rgba(118, 9, 16, 0.86)');
      grad.addColorStop(1, 'rgba(62, 4, 8, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, topY + len * 0.5, w * 0.5, len * 0.5, (rand() - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Organic irregular blood-soak radial blotch
    const cx = 128;
    const cy = 128;
    const outerGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
    outerGrad.addColorStop(0, 'rgba(42, 2, 5, 0.98)');
    outerGrad.addColorStop(0.28, 'rgba(98, 7, 13, 0.95)');
    outerGrad.addColorStop(0.62, 'rgba(124, 10, 18, 0.78)');
    outerGrad.addColorStop(0.86, 'rgba(84, 5, 11, 0.34)');
    outerGrad.addColorStop(1, 'rgba(60, 4, 8, 0.0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    const lobes = 24;
    for (let i = 0; i <= lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2;
      const rad = 74 + Math.sin(ang * 3 + seed) * 20 + Math.cos(ang * 5 - seed * 2) * 14 + rand() * 16;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Jagged secondary soak clusters & directional splatter streaks
    for (let i = 0; i < 16; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 34 + rand() * 68;
      const rx = 10 + rand() * 24;
      const ry = 5 + rand() * 11;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
      ctx.rotate(ang + (rand() - 0.5) * 0.5);
      ctx.fillStyle = `rgba(${86 + Math.floor(rand() * 42)}, ${5 + Math.floor(rand() * 7)}, ${9 + Math.floor(rand() * 8)}, ${0.65 + rand() * 0.32})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine arterial satellite micro-droplets around perimeter
    for (let i = 0; i < 28; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 62 + rand() * 58;
      const r = 2 + rand() * 5.5;
      ctx.fillStyle = `rgba(110, 7, 14, ${0.55 + rand() * 0.4})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep coagulated bullet entry cavity center + wet specular highlight ring
    const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    coreGrad.addColorStop(0, 'rgba(14, 1, 2, 1.0)');
    coreGrad.addColorStop(0.55, 'rgba(48, 2, 6, 0.98)');
    coreGrad.addColorStop(0.82, 'rgba(138, 12, 20, 0.88)');
    coreGrad.addColorStop(1, 'rgba(92, 6, 12, 0.0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getWoundAssets(): WoundAssetBundle {
  if (cachedWoundAssets) return cachedWoundAssets;
  const splatterMats = [11, 29, 53].map((seed) => {
    const tex = makeBloodSplatterCanvasTexture(seed, false);
    return new THREE.MeshPhysicalMaterial({
      map: tex,
      color: 0xffffff,
      roughness: 0.13,
      metalness: 0.04,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
    });
  });

  const dripTex = makeBloodSplatterCanvasTexture(77, true);
  const dripMat = new THREE.MeshPhysicalMaterial({
    map: dripTex,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.03,
    clearcoat: 0.94,
    clearcoatRoughness: 0.1,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });

  const craterRimMat = new THREE.MeshPhysicalMaterial({
    color: 0x56050a,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.98,
    clearcoatRoughness: 0.07,
  });
  const craterCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x180103,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -6,
  });

  // Gently curved spherical cap facing +Z so splatter hugs arms, hood & torso organically
  const splatterCapGeo = new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.34);
  splatterCapGeo.rotateX(Math.PI / 2);
  splatterCapGeo.translate(0, 0, -0.128);
  const dripGeo = new THREE.PlaneGeometry(0.085, 0.155);
  const craterRimGeo = new THREE.TorusGeometry(0.019, 0.0058, 6, 12);
  const craterCoreGeo = new THREE.CircleGeometry(0.019, 10);

  cachedWoundAssets = {
    splatterMats,
    dripMat,
    craterRimMat,
    craterCoreMat,
    splatterCapGeo,
    dripGeo,
    craterRimGeo,
    craterCoreGeo,
  };
  return cachedWoundAssets;
}

/**
 * Compact secondary tactical rifle/carbine slung diagonally across the fighter's back
 * (matching reference image: buffer tube/stock peeking cleanly above the shoulder!).
 */
function buildBackSlungCarbine(gangAccentColor: number): THREE.Group {
  const g = new THREE.Group();
  const gunMat = new THREE.MeshPhysicalMaterial({
    color: 0x161a22,
    roughness: 0.34,
    metalness: 0.84,
    anisotropy: 0.55,
    clearcoat: 0.22,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.84,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: gangAccentColor,
    roughness: 0.28,
    metalness: 0.72,
    clearcoat: 0.45,
  });
  const slingMat = new THREE.MeshStandardMaterial({
    color: 0x121316,
    roughness: 0.9,
    metalness: 0.04,
  });

  // Orient full sculpted WEAPON_GEOS AR carbine vertically along Y so stock rises above shoulder & muzzle points down
  const rifleBody = new THREE.Group();
  rifleBody.rotation.x = Math.PI / 2;
  rifleBody.scale.setScalar(0.86);

  const upper = new THREE.Mesh(WEAPON_GEOS.arUpper, gunMat);
  upper.position.set(0, 0.062, -0.06);
  const lower = new THREE.Mesh(WEAPON_GEOS.arLower, gunMat);
  const handguard = new THREE.Mesh(WEAPON_GEOS.arHandguard, gunMat);
  handguard.position.set(0, 0.054, -0.356);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.0125, 0.16, 12), gunMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.054, -0.55);
  const flashHider = new THREE.Mesh(WEAPON_GEOS.arFlashHider, gunMat);
  flashHider.position.set(0, 0.054, -0.635);
  const bufferTube = new THREE.Mesh(WEAPON_GEOS.arBufferTube, polymerMat);
  bufferTube.position.set(0, 0.058, 0.106);
  const grip = new THREE.Mesh(WEAPON_GEOS.arGrip, polymerMat);
  grip.position.set(0, -0.06, 0.03);
  grip.rotation.x = 0.24;
  const mag = new THREE.Mesh(WEAPON_GEOS.arPmag, polymerMat);
  const magBand = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.035, 0.022, 0.068, 0.002), accentMat);
  magBand.position.set(0, -0.145, -0.132);
  magBand.rotation.x = -0.18;
  const optic = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.03, 0.036, 0.068, 0.004), polymerMat);
  optic.position.set(0, 0.114, -0.08);
  rifleBody.add(upper, lower, handguard, barrel, flashHider, bufferTube, grip, mag, magBand, optic);

  // Nylon tactical sling strap hugging diagonal rifle line
  const slingStrap = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.56, 0.012), slingMat);
  slingStrap.position.set(0, 0.04, -0.022);

  g.add(rifleBody, slingStrap);
  return g;
}

export function buildCharacterModel(
  faction: FactionId,
  weaponId: WeaponId,
  contactShadowTex: THREE.Texture,
  variantIndex: number,
  npcId?: string,
  woodGrainTex?: THREE.Texture,
  fabricNormalTex?: THREE.Texture,
  metalNormalTex?: THREE.Texture,
  glowHaloTex?: THREE.Texture,
  pbrMaps?: CharacterPbrMaps
): CharacterRig {
  const isApd = faction === 'apd';
  const isCivilian = faction === 'civilian';
  const isPlayer = Boolean(pbrMaps?.isPlayer);
  const gang = isApd || isCivilian ? null : GANGS[faction];
  const outfitStyle = isPlayer
    ? 0
    : isCivilian
    ? [1, 2, 3, 4][variantIndex % 4]
    : variantIndex % 6;
  const isFemale = !isApd && !isPlayer && outfitStyle === 2;
  const isBaggyPants = !isApd && !isFemale && (outfitStyle === 0 || outfitStyle === 3 || outfitStyle === 5);

  const effFabricNormal = pbrMaps?.fabricNormal || fabricNormalTex || null;
  const effFabricRough = pbrMaps?.fabricRoughness || null;
  const effMetalNormal = pbrMaps?.metalNormal || metalNormalTex || null;
  const effMetalRough = pbrMaps?.metalRoughness || undefined;
  const effSkinNormal = pbrMaps?.skinNormal || null;

  const streetNeutrals = [
    0x272a30,
    0x3b4236,
    0x544d43,
    0xc8c2b6,
    0x323d4a,
    0x626670,
    0x362e33,
    0x857058,
  ];
  const neutralBase = streetNeutrals[(variantIndex * 3 + 2) % streetNeutrals.length];

  const gangAccentColor = isApd
    ? 0x162138
    : isCivilian
    ? streetNeutrals[(variantIndex + 3) % streetNeutrals.length]
    : gang!.primaryColor;
  const gangDark = isApd ? 0x0d1016 : isCivilian ? 0x1e2024 : gang!.secondaryColor;
  const primaryGarmentColor = isApd ? 0x162138 : isCivilian ? neutralBase : gangAccentColor;

  // Authentic realistic skin tones & hair colors matching Reference Images 2 & 4
  const skinPaletteByStyle = [0xb9825c, 0xc7956d, 0xd4a47e, 0x7c4a26, 0xd8a882, 0x9b643a];
  const skinColor = isPlayer
    ? 0xb9825c // Warm realistic tan/brown matching Image 2 hero & FPS hands
    : isApd
    ? SKIN_TONES[variantIndex % SKIN_TONES.length]
    : isCivilian
    ? SKIN_TONES[(variantIndex * 2 + 1) % SKIN_TONES.length]
    : skinPaletteByStyle[outfitStyle];

  const hairColor =
    outfitStyle === 1 && !isCivilian && !isPlayer
      ? 0xe8dfc6 // Bleached platinum-blonde swept top
      : outfitStyle === 4 && !isCivilian
      ? 0x6f4a28 // Slicked warm chestnut-brown hair
      : outfitStyle === 2
      ? 0x261a14 // Rich dark brunette ponytail
      : 0x131110;

  const facialHairKind: 'none' | 'stubble' | 'goatee' | 'beard' =
    isFemale || isApd
      ? 'none'
      : isPlayer
      ? 'goatee' // Image 2 sculpted subtle chin goatee
      : outfitStyle === 4
      ? 'goatee'
      : outfitStyle === 5
      ? 'beard'
      : outfitStyle === 0 || outfitStyle === 3
      ? 'stubble'
      : 'none';

  const faceTattooKind: 'none' | 'script_cheek' | 'brow_cross' | 'atl_ink' =
    isFemale || isApd || isCivilian
      ? 'none'
      : isPlayer
      ? 'script_cheek' // Image 2 forehead cursive script + cheek emblem tattoo
      : outfitStyle === 0 || outfitStyle === 1
      ? 'atl_ink'
      : outfitStyle === 5
      ? 'brow_cross'
      : 'none';

  // Strictly matte natural human skin (zero oily/plastic clearcoat glare)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.04,
    sheenColor: new THREE.Color(0xe6a582),
    sheenRoughness: 0.92,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.08,
    normalMap: effSkinNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  // Procedural painted face material (pores, brows, lips, subtle tattoos — strictly matte)
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getCharacterFaceTexture({
      skinHex: skinColor,
      hairHex: hairColor,
      isFemale,
      facialHair: facialHairKind,
      faceTattoos: faceTattooKind,
    }),
    roughness: 0.82,
    metalness: 0.0,
    sheen: 0.04,
    sheenColor: new THREE.Color(0xe6a582),
    sheenRoughness: 0.92,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    envMapIntensity: 0.08,
    normalMap: effSkinNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
  });

  // Tattooed skin material for realistic street ink sleeves & neck art
  const tattooSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getTattooSkinTexture(skinColor),
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.04,
    sheenColor: new THREE.Color(0xe6a582),
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.08,
    normalMap: effSkinNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  const gangFabricMat = new THREE.MeshPhysicalMaterial({
    color: primaryGarmentColor,
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.05,
    sheenRoughness: 0.94,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    side: THREE.DoubleSide,
  });

  const accentFabricMat = new THREE.MeshPhysicalMaterial({
    color: gangAccentColor,
    roughness: 0.94,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.05,
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
  });

  const darkFabricMat = new THREE.MeshPhysicalMaterial({
    color: gangDark,
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.06,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
  });

  const denimJacketMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('denim_stitched', 0x5c758e),
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    side: THREE.DoubleSide,
  });

  const whiteCottonMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e8ec,
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });

  const ribbedTankMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('ribbed_tank', 0xe8eaee),
    roughness: 0.94,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.62, 0.62),
  });

  const poloStripedMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture(
      'polo_striped',
      outfitStyle === 4 ? gangDark : primaryGarmentColor,
      outfitStyle === 4 ? gangAccentColor : 0x16171d
    ),
    roughness: 0.94,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
  });

  // Strictly matte grained leather (no plastic clearcoat gloss)
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('leather_seamed', 0x1b1d24),
    roughness: 0.82,
    metalness: 0.02,
    clearcoat: 0,
    normalMap: effSkinNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    envMapIntensity: 0.1,
    side: THREE.DoubleSide,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairColor,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.06,
    sheenRoughness: 0.86,
    clearcoat: 0,
    envMapIntensity: 0.08,
  });

  // Streetwear Textures: matte heavyweight fleece hoodie + graphic tee & varsity bomber
  const gangTag = gang?.shortName ?? 'Z6';
  const studdedHoodieMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('studded_hoodie', 0x13161b, gangAccentColor, gangTag),
    roughness: 0.94,
    roughnessMap: effFabricRough,
    metalness: 0.01,
    sheen: 0.05,
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.08,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    side: THREE.DoubleSide,
  });

  const graphicTeeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('graphic_tee', 0xe4e1d8, gangAccentColor, gangTag),
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    side: THREE.DoubleSide,
  });

  const varsityJacketMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getGarmentDetailTexture('varsity_jacket', 0x1a1e25, gangAccentColor, gangTag),
    roughness: 0.93,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.05,
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.08,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.76, 0.76),
    side: THREE.DoubleSide,
  });

  // Brushed satin silver (refined metallic accent without blinding chrome glare)
  const silverIceMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e0ea,
    metalness: 0.68,
    roughness: 0.42,
    clearcoat: 0,
    envMapIntensity: 0.24,
  });

  // Tactical Hood-Up Shooter materials (style 0 = olive-slate hoodie, style 4 = matte off-white windbreaker hoodie)
  const isHoodUpTactical = !isApd && !isCivilian && !isPlayer && (outfitStyle === 0 || outfitStyle === 4);
  const isTacticalGloved = isApd || isHoodUpTactical;

  const tacticalHoodieMat = new THREE.MeshPhysicalMaterial({
    color: outfitStyle === 4 ? 0xd8dbe0 : 0x3b423a,
    roughness: 0.94,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.05,
    sheenRoughness: 0.92,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.84, 0.84),
    side: THREE.DoubleSide,
  });

  const tacticalGloveMat = new THREE.MeshPhysicalMaterial({
    color: 0x17191f,
    roughness: 0.86,
    metalness: 0.02,
    clearcoat: 0,
    envMapIntensity: 0.08,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
  });

  // Style-accurate pants colors
  const effectivePantsColor = isApd
    ? 0x121928
    : isCivilian
    ? [0x242830, 0x3b4d63, 0x2e2a26, 0x455264][variantIndex % 4]
    : isPlayer
    ? 0x232833 // Distressed matte charcoal-indigo stacked street denim
    : outfitStyle === 0
    ? 0x1f2228 // Tactical charcoal cargo pants
    : outfitStyle === 1
    ? 0x18181f // Sleek matte black slacks
    : outfitStyle === 2
    ? gangAccentColor // Gang track pants with white stripe
    : outfitStyle === 3
    ? 0x5c758e // Baggy faded light-wash denim jeans
    : outfitStyle === 4
    ? 0x22262d // Tactical dark slate combat pants under white hoodie
    : gangAccentColor; // Gang joggers

  const useDenimTex =
    !isCivilian && !isApd && (isPlayer || outfitStyle === 3);
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: useDenimTex ? 0xffffff : effectivePantsColor,
    map: useDenimTex
      ? getGarmentDetailTexture(
          'denim_stitched',
          isPlayer ? 0x2a3140 : 0x627c98
        )
      : null,
    roughness: 0.95,
    roughnessMap: effFabricRough,
    metalness: 0.0,
    sheen: 0.04,
    clearcoat: 0,
    envMapIntensity: 0.07,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
  });

  const isTimbs = !isPlayer && !isApd && !isCivilian && outfitStyle === 0;
  const isBoot = isTimbs || isApd;
  const shoeUpperColor = isApd
    ? 0x12141a
    : isTimbs
    ? 0xc9964e // Wheat Timberland boots
    : isPlayer || outfitStyle === 3 || outfitStyle === 5
    ? 0xecedf0 // Crisp matte white low-top street sneakers
    : 0x1a1c22;

  const sneakerMat = new THREE.MeshPhysicalMaterial({
    color: shoeUpperColor,
    roughness: isTimbs ? 0.88 : 0.82,
    metalness: 0.0,
    clearcoat: 0,
    envMapIntensity: 0.09,
    normalMap: effFabricNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: isApd
      ? 0x0b0c0e
      : isTimbs
      ? 0x422a15
      : outfitStyle === 1 || outfitStyle === 2
      ? 0x14151a
      : 0xecedf0,
    roughness: 0.92,
    envMapIntensity: 0.07,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2b83f,
    metalness: 0.72,
    roughness: 0.42,
    clearcoat: 0,
    envMapIntensity: 0.26,
  });

  const diamondIceMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f1fa,
    metalness: 0.16,
    roughness: 0.34,
    clearcoat: 0,
    envMapIntensity: 0.3,
  });

  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xb08368,
    roughness: 0.76,
    metalness: 0.0,
    clearcoat: 0,
    envMapIntensity: 0.08,
  });

  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [
    gangFabricMat,
    accentFabricMat,
    darkFabricMat,
    denimJacketMat,
    leatherMat,
    poloStripedMat,
    ribbedTankMat,
    studdedHoodieMat,
    graphicTeeMat,
    varsityJacketMat,
    tacticalHoodieMat,
  ];

  const root = new THREE.Group();

  // Grounded contact shadow beneath footwear
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 1.16),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.66,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  root.add(shadowMesh);

  // --- SCULPTED 2-BONE ANATOMICAL LEGS + CURVED 3D FOOTWEAR (Zero box shoes!) ---
  const thighGeo = isBaggyPants
    ? CHAR_GEOS.thighBaggy
    : isFemale
    ? CHAR_GEOS.thighFittedFemale
    : CHAR_GEOS.thighFittedMale;
  const shinGeo = isBaggyPants
    ? CHAR_GEOS.shinBaggy
    : isFemale
    ? CHAR_GEOS.shinFittedFemale
    : CHAR_GEOS.shinFittedMale;
  const shoeUpperGeo = isBoot ? CHAR_GEOS.shoeBootUpper : CHAR_GEOS.shoeSneakerUpper;

  const buildLeg = (sideX: number) => {
    const legGroup = new THREE.Group();
    // Local hip pivot relative to bodyGroup (bodyGroup sits at y = 0.88 when standing),
    // keeping legs anatomically attached to the pelvis during sitting, crouching, laying & push-ups!
    legGroup.position.set(sideX, 0, 0);

    const hipCap = new THREE.Mesh(
      new THREE.SphereGeometry(isBaggyPants ? 0.125 : isFemale ? 0.105 : 0.116, 12, 10),
      pantsMat
    );
    hipCap.position.y = -0.015;
    legGroup.add(hipCap);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    legGroup.add(thigh);

    // Shaundi's crisp contoured white racing side-stripe hugging the outer thigh
    if (isFemale && !isCivilian) {
      const stripeHi = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.39, 6), whiteCottonMat);
      stripeHi.scale.set(0.45, 1, 1.35);
      stripeHi.position.set(Math.sign(sideX) * 0.095, -0.21, 0);
      legGroup.add(stripeHi);
    } else if (isBaggyPants || isApd) {
      // Sculpted cargo pocket + flap on outer thigh of streetwear cargo pants & APD tactical trousers
      const pocket = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.03, 0.13, 0.105, 0.006), pantsMat);
      pocket.position.set(Math.sign(sideX) * 0.115, -0.25, 0.006);
      const pocketFlap = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.034, 0.028, 0.11, 0.005), darkFabricMat);
      pocketFlap.position.set(Math.sign(sideX) * 0.117, -0.19, 0.006);
      legGroup.add(pocket, pocketFlap);
    }

    // Articulated Knee Joint Pivot at y = -0.43
    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.43, 0);
    legGroup.add(kneeGroup);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(isBaggyPants ? 0.102 : isFemale ? 0.072 : 0.084, 10, 8),
      pantsMat
    );
    kneeGroup.add(kneeJoint);

    if (isApd) {
      // Curved ballistic hard-shell knee pad
      const kneePad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.088, 0.135, 12, 1, false, Math.PI * 0.68, Math.PI * 0.64),
        leatherMat
      );
      kneePad.position.set(0, 0.008, -0.015);
      kneeGroup.add(kneePad);
    }

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.castShadow = true;
    shin.receiveShadow = true;
    kneeGroup.add(shin);

    if (isFemale && !isCivilian) {
      const stripeLo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.008, 0.34, 6), whiteCottonMat);
      stripeLo.scale.set(0.45, 1, 1.35);
      stripeLo.position.set(Math.sign(sideX) * 0.07, -0.17, 0);
      kneeGroup.add(stripeLo);
    }

    // Jogger elastic ankle cuff for Alley Brawler & stacked denim ankle folds for Player Hero
    if (outfitStyle === 5 && !isApd && !isCivilian) {
      const joggerCuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 6, 14), accentFabricMat);
      joggerCuff.rotation.x = Math.PI / 2;
      joggerCuff.position.y = -0.325;
      kneeGroup.add(joggerCuff);
    } else if (isPlayer) {
      // Sculpted stacked-denim ankle drapery folds + reinforced knee seam stitch bar
      for (const stackY of [-0.285, -0.328]) {
        const stackFold = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.02, 6, 14), pantsMat);
        stackFold.rotation.x = Math.PI / 2;
        stackFold.position.y = stackY;
        kneeGroup.add(stackFold);
      }
      const kneeStitch = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.11, 0.012, 0.022, 0.003),
        darkFabricMat
      );
      kneeStitch.position.set(0, -0.012, -0.095);
      kneeGroup.add(kneeStitch);
    }

    // Sculpted Curved 3D Shoe Last + Midsole/Lug Outsole (sits cleanly at y = -0.438)
    const shoeScale = isFemale ? 0.88 : 1.0;
    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.438, 0.02);
    footGroup.scale.set(shoeScale, shoeScale, shoeScale);

    const sole = new THREE.Mesh(CHAR_GEOS.shoeSole, soleMat);
    sole.castShadow = true;
    sole.receiveShadow = true;
    const upper = new THREE.Mesh(shoeUpperGeo, sneakerMat);
    upper.position.y = 0.032;
    upper.castShadow = true;
    upper.receiveShadow = true;
    footGroup.add(sole, upper);

    if (isTimbs) {
      // Iconic dark-brown padded leather Timberland ankle collar + dual row of gleaming hex brass lace eyelets!
      const bootCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.02, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.7 })
      );
      bootCollar.rotation.x = Math.PI / 2;
      bootCollar.position.set(0, 0.168, -0.005);
      footGroup.add(bootCollar);
      for (let ei = 0; ei < 4; ei++) {
        for (const es of [-0.034, 0.034]) {
          const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.002, 6, 8), goldMat);
          eyelet.position.set(es, 0.095 + ei * 0.018, -0.105 + ei * 0.018);
          eyelet.rotation.y = es < 0 ? -0.45 : 0.45;
          footGroup.add(eyelet);
        }
      }
    } else if (!isApd) {
      // Crisp sneaker lace vamp straps, metallic lace dubrae, side swoosh wing, padded heel tab & midsole air-unit!
      const laceMat = shoeUpperColor === 0xecedf0 ? whiteCottonMat : accentFabricMat;
      const wingMat = isCivilian
        ? darkFabricMat
        : isPlayer
        ? silverIceMat
        : accentFabricMat;
      for (let li = 0; li < 4; li++) {
        const lace = new THREE.Mesh(new THREE.CapsuleGeometry(0.0044, 0.048, 4, 6), laceMat);
        lace.rotation.z = Math.PI / 2;
        lace.position.set(0, 0.088 + li * 0.014, -0.118 + li * 0.022);
        footGroup.add(lace);
      }
      // Metallic AF1 lace dubrae tag at bottom lace
      const dubrae = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.022, 0.007, 0.01, 0.0015), silverIceMat);
      dubrae.position.set(0, 0.086, -0.124);
      // Sculpted contrasting side-quarter sneaker wing/swoosh on both sides
      const sideWing = new THREE.Mesh(CHAR_GEOS.shoeSideWing, wingMat);
      sideWing.position.set(0, 0.036, 0);
      const heelTab = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.052, 0.032, 0.016, 0.004),
        isCivilian ? darkFabricMat : accentFabricMat
      );
      heelTab.position.set(0, 0.104, 0.078);
      const airPod = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.088, 0.016, 0.048, 0.004),
        isCivilian ? darkFabricMat : silverIceMat
      );
      airPod.position.set(0, 0.024, 0.028);
      footGroup.add(dubrae, sideWing, heelTab, airPod);
    }

    kneeGroup.add(footGroup);
    return { legGroup, kneeGroup };
  };

  // --- SCULPTED ANATOMICAL PELVIS, BELT LOOPS & DESIGNER BUCKLE AT HIP HEIGHT (y = 0.88) ---
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.88, 0);
  root.add(bodyGroup);

  const hipOffsetX = isFemale ? 0.114 : 0.132;
  const leftLegBuilt = buildLeg(-hipOffsetX);
  const rightLegBuilt = buildLeg(hipOffsetX);
  const leftLeg = leftLegBuilt.legGroup;
  const rightLeg = rightLegBuilt.legGroup;
  const leftKnee = leftLegBuilt.kneeGroup;
  const rightKnee = rightLegBuilt.kneeGroup;
  bodyGroup.add(leftLeg, rightLeg);

  const pelvis = new THREE.Mesh(isFemale ? CHAR_GEOS.pelvisFemale : CHAR_GEOS.pelvisMale, pantsMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.184 : 0.204, 0.023, 8, 24),
    leatherMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.72, 1.0);
  belt.position.y = 0.072;
  // Sculpted belt loops around waistband
  const loopGeo = WEAPON_GEOS.beveledBox(0.014, 0.056, 0.016, 0.003);
  for (const [lx, lz, ry] of [
    [-0.125, -0.132, 0.45],
    [0.125, -0.132, -0.45],
    [-0.145, 0.115, -0.5],
    [0.145, 0.115, 0.5],
  ] as [number, number, number][]) {
    const loop = new THREE.Mesh(loopGeo, pantsMat);
    loop.position.set(lx * (isFemale ? 0.92 : 1), 0.072, lz * (isFemale ? 0.92 : 1));
    loop.rotation.y = ry;
    bodyGroup.add(loop);
  }
  // Sculpted beveled designer belt buckle frame + metal center bar
  const buckleMat = isApd || isCivilian ? leatherMat : goldMat;
  const buckle = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.068, 0.048, 0.02, 0.005), buckleMat);
  buckle.position.set(0, 0.072, isFemale ? -0.145 : -0.16);
  const buckleInlay = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.046, 0.028, 0.022, 0.003), darkFabricMat);
  buckleInlay.position.set(0, 0.072, isFemale ? -0.147 : -0.162);
  const buckleBar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.012, 0.044, 0.024, 0.002), buckleMat);
  buckleBar.position.set(0, 0.072, isFemale ? -0.148 : -0.163);
  bodyGroup.add(belt, buckle, buckleInlay, buckleBar);

  // --- ARTICULATED SCULPTED UPPER TORSO PIVOT (Native Clavicles, Trapezius, Hoodie/Tee Drape!) ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.08, 0);
  bodyGroup.add(torsoPivot);

  const torsoGeo = isFemale
    ? CHAR_GEOS.torsoFemale
    : isPlayer || isHoodUpTactical
    ? CHAR_GEOS.torsoHoodie // Heavyweight draped hoodie with ribbed hem & integrated 3D kangaroo pouch!
    : outfitStyle === 3 && !isCivilian && !isApd
    ? CHAR_GEOS.torsoStreetTee // Boxy oversized ATL streetwear graphic tee!
    : outfitStyle === 5
    ? CHAR_GEOS.torsoMaleMuscular
    : CHAR_GEOS.torsoMale;

  const torsoBaseMat = isApd
    ? gangFabricMat
    : isPlayer
    ? studdedHoodieMat // Heavy jet-black micro-studded designer hoodie!
    : isHoodUpTactical
    ? tacticalHoodieMat // Tactical olive-slate / off-white draped pullover hoodie!
    : isFemale
    ? skinMat // Bare toned midriff below cropped zip leather vest
    : outfitStyle === 5
    ? ribbedTankMat // Ribbed white cotton tank-top!
    : outfitStyle === 1
    ? whiteCottonMat // Crisp white tee under open button-up
    : outfitStyle === 3 && !isCivilian
    ? graphicTeeMat // Oversized off-white graphic streetwear tee!
    : outfitStyle === 0 && !isCivilian
    ? varsityJacketMat // Two-tone melton varsity bomber!
    : outfitStyle === 3 || outfitStyle === 4
    ? poloStripedMat // Clean UV-mapped striped polo
    : gangFabricMat;

  const torso = new THREE.Mesh(torsoGeo, torsoBaseMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoPivot.add(torso);

  // Subtle anatomical acromion/deltoid shoulder blend (tucked cleanly inside torso silhouette — zero hotdog capsule!)
  const shoulderYokeMat = isFemale
    ? skinMat
    : isPlayer
    ? studdedHoodieMat
    : isHoodUpTactical
    ? tacticalHoodieMat
    : outfitStyle === 0 && !isCivilian
    ? whiteCottonMat
    : outfitStyle === 0
    ? leatherMat
    : outfitStyle === 3 && !isCivilian
    ? graphicTeeMat
    : outfitStyle === 3
    ? denimJacketMat
    : outfitStyle === 1
    ? gangFabricMat
    : outfitStyle === 4
    ? darkFabricMat
    : torsoBaseMat;
  for (const sx of [-1, 1]) {
    const trapCap = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.068 : 0.088, 12, 10),
      shoulderYokeMat
    );
    trapCap.scale.set(1.25, 0.72, 0.92);
    trapCap.position.set(sx * (isFemale ? 0.175 : 0.225), 0.515, 0.004);
    torsoPivot.add(trapCap);
  }

  // Sculpted anatomical neck with visible sternocleidomastoid V-tendons & suprasternal notch
  const neckMat = outfitStyle === 1 && !isCivilian && !isApd ? tattooSkinMat : skinMat;
  const neck = new THREE.Mesh(CHAR_GEOS.neck, neckMat);
  neck.scale.set(isFemale ? 0.86 : 1.0, 1, isFemale ? 0.86 : 1.0);
  neck.position.set(0, 0.562, 0.005);
  torsoPivot.add(neck);

  // Helper for sculpted 3D Iced-Out Diamond Cross Pendant
  const buildIcedCross = (metalMat: THREE.Material) => {
    const cross = new THREE.Group();
    const vBar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.015, 0.056, 0.009, 0.002), metalMat);
    const hBar = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.038, 0.015, 0.009, 0.002), metalMat);
    hBar.position.y = 0.009;
    const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), diamondIceMat);
    centerGem.position.set(0, 0.009, -0.006);
    cross.add(vBar, hBar, centerGem);
    for (const [gx, gy] of [
      [0, 0.024],
      [0, -0.008],
      [0, -0.022],
      [-0.013, 0.009],
      [0.013, 0.009],
    ] as [number, number][]) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0052, 0), diamondIceMat);
      gem.position.set(gx, gy, -0.0055);
      cross.add(gem);
    }
    return cross;
  };

  // --- CONTOURED DRAPED CLOTHING SHELLS & TACTICAL GEAR (Zero raw BoxGeometry slabs!) ---
  let upperSleeveMat: THREE.MeshStandardMaterial = gangFabricMat;
  let forearmMat: THREE.MeshStandardMaterial = gangFabricMat;
  let upperSleeved = true;
  let forearmSleeved = true;
  let hasForearmTattoos = false;
  let hasBicepGoldCuff = false;

  if (isApd) {
    upperSleeveMat = gangFabricMat;
    forearmMat = gangFabricMat;
    const vest = new THREE.Mesh(CHAR_GEOS.tacticalVestApd, darkFabricMat);
    vest.castShadow = true;
    vest.receiveShadow = true;
    torsoPivot.add(vest);
    // Beveled triple MOLLE magazine pouches + retention bungee loops
    for (const px of [-0.118, 0, 0.118]) {
      const pouch = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.084, 0.142, 0.052, 0.009), leatherMat);
      pouch.position.set(px, 0.21, -0.19);
      const bungee = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 10), darkFabricMat);
      bungee.position.set(px, 0.278, -0.195);
      torsoPivot.add(pouch, bungee);
    }
    // Sculpted 6-point metallic APD shield badge + bevel Velcro chest nametape
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.012, 6), goldMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.13, 0.425, -0.184);
    const chestPatch = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.14, 0.04, 0.01, 0.003), darkFabricMat);
    chestPatch.position.set(-0.02, 0.445, -0.184);
    // Beveled Motorola shoulder speaker mic + coiled antenna
    const radio = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.056, 0.11, 0.044, 0.008), leatherMat);
    radio.position.set(-0.195, 0.43, -0.148);
    const micLed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    micLed.position.set(-0.195, 0.472, -0.172);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.007, 0.25, 6), leatherMat);
    antenna.position.set(-0.215, 0.59, -0.148);
    const backStripe = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.32, 0.056, 0.014, 0.003),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    backStripe.position.set(0, 0.41, 0.192);
    // Upgraded APD Tactical Duty Belt Pouches + Matte Shoulder Pauldrons
    const holster = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.052, 0.145, 0.085, 0.008), leatherMat);
    holster.position.set(0.228, -0.04, -0.01);
    const cuffCase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.068, 0.082, 0.048, 0.006), leatherMat);
    cuffCase.position.set(-0.185, -0.02, -0.11);
    const radioHip = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.055, 0.105, 0.055, 0.006), darkFabricMat);
    radioHip.position.set(-0.225, -0.02, 0.04);
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        WEAPON_GEOS.beveledBox(0.11, 0.042, 0.16, 0.01),
        darkFabricMat
      );
      pauldron.position.set(sx * 0.235, 0.538, 0.005);
      pauldron.rotation.z = sx * -0.22;
      torsoPivot.add(pauldron);
    }
    torsoPivot.add(badge, chestPatch, radio, micLed, antenna, backStripe, holster, cuffCase, radioHip);
  } else if (isPlayer) {
    // UPGRADED HERO DRIP: Matte Heavyweight Micro-Studded Hoodie + Layered Oversized White Tee Hem
    // + Sculpted Matte Quilted Puffer Vest + Gang Crest + MOLLE Tactical Crossbody Sling + Iced Cuban Chain!
    upperSleeveMat = studdedHoodieMat;
    forearmMat = studdedHoodieMat;
    const hoodDown = new THREE.Mesh(CHAR_GEOS.hoodDownCollar, studdedHoodieMat);
    hoodDown.castShadow = true;
    hoodDown.receiveShadow = true;

    // Layered oversized white tee hem peeking cleanly beneath the hoodie waist
    const layeredHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.214, 0.224, 0.085, 22, 1, true),
      whiteCottonMat
    );
    layeredHem.scale.set(1.08, 1, 0.78);
    layeredHem.position.set(0, 0.012, 0.002);
    torsoPivot.add(layeredHem);

    // Sculpted Matte Quilted Streetwear Puffer Vest Panels (gives crisp layered third-person silhouette!)
    const pufferMat = new THREE.MeshStandardMaterial({
      color: 0x171a22,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.07,
      normalMap: effFabricNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
    });
    const vestPanelGeo = WEAPON_GEOS.beveledBox(0.148, 0.084, 0.042, 0.012);
    const backPanelGeo = WEAPON_GEOS.beveledBox(0.355, 0.086, 0.046, 0.012);
    for (let bi = 0; bi < 4; bi++) {
      const by = 0.145 + bi * 0.095;
      const frontL = new THREE.Mesh(vestPanelGeo, pufferMat);
      frontL.position.set(-0.096, by, -0.17);
      frontL.rotation.y = 0.14;
      frontL.castShadow = true;
      const frontR = new THREE.Mesh(vestPanelGeo, pufferMat);
      frontR.position.set(0.096, by, -0.17);
      frontR.rotation.y = -0.14;
      frontR.castShadow = true;
      const backBaffle = new THREE.Mesh(backPanelGeo, pufferMat);
      backBaffle.position.set(0, by, 0.168);
      backBaffle.castShadow = true;
      torsoPivot.add(frontL, frontR, backBaffle);
    }
    // High stand-up matte vest collar + subtle gang-accent inner trim + left-chest embroidered crest
    const vestCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.168, 0.088, 20, 1, true, -Math.PI * 0.78, Math.PI * 1.56),
      pufferMat
    );
    vestCollar.position.set(0, 0.558, 0.014);
    const collarPiping = new THREE.Mesh(
      new THREE.TorusGeometry(0.146, 0.0085, 6, 20, Math.PI * 1.45),
      accentFabricMat
    );
    collarPiping.rotation.x = Math.PI / 2;
    collarPiping.rotation.z = Math.PI * 0.78;
    collarPiping.position.set(0, 0.6, 0.012);
    const chestCrest = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.072, 0.042, 0.012, 0.003),
      accentFabricMat
    );
    chestCrest.position.set(0.105, 0.435, -0.194);
    const backTrimBar = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.22, 0.022, 0.012, 0.003),
      accentFabricMat
    );
    backTrimBar.position.set(0, 0.485, 0.192);
    torsoPivot.add(vestCollar, collarPiping, chestCrest, backTrimBar);

    // Curved braided cotton drawstrings with brushed satin aglets
    for (const dx of [-0.048, 0.048]) {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.9, 0.55, -0.172),
        new THREE.Vector3(dx * 1.05, 0.46, -0.196),
        new THREE.Vector3(dx * 1.12, 0.375, -0.194),
      ]);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.0042, 6, false), darkFabricMat);
      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.02, 8), silverIceMat);
      aglet.position.set(dx * 1.12, 0.365, -0.194);
      torsoPivot.add(cord, aglet);
    }

    // Anatomically draped Satin Silver Cuban Chain + diamond-cut links + Iced Cross Pendant!
    const playerChain = new THREE.Mesh(CHAR_GEOS.chainShort, silverIceMat);
    playerChain.position.z = -0.016;
    for (let li = 0; li < 14; li++) {
      const t = (li / 13) * 2 - 1;
      const ang = t * 1.05;
      const lx = Math.sin(ang) * 0.125;
      const lz = -Math.cos(ang) * 0.182 - 0.006;
      const ly = 0.578 - Math.pow(Math.cos(ang), 1.35) * 0.145;
      const link = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.02, 0.015, 0.01, 0.003), silverIceMat);
      link.position.set(lx, ly, lz);
      link.rotation.set(0.32, -ang * 0.85, t * 0.45);
      torsoPivot.add(link);
    }
    const playerCross = buildIcedCross(silverIceMat);
    playerCross.position.set(0, 0.398, -0.202);
    torsoPivot.add(playerChain, playerCross);

    // Sculpted beveled strictly-matte tactical crossbody sling bag + MOLLE loops + front buckle clasp
    const slingMat = new THREE.MeshStandardMaterial({
      color: 0x151820,
      roughness: 0.9,
      metalness: 0.04,
      envMapIntensity: 0.07,
    });
    const slingBag = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.21, 0.265, 0.086, 0.016), slingMat);
    slingBag.position.set(0.045, 0.285, 0.214);
    slingBag.rotation.z = -0.18;
    slingBag.castShadow = true;
    const slingPocket = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.168, 0.128, 0.024, 0.006), leatherMat);
    slingPocket.position.set(0.036, 0.245, 0.258);
    slingPocket.rotation.z = -0.18;
    const slingZip = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.155, 0.011, 0.012, 0.002), silverIceMat);
    slingZip.position.set(0.052, 0.335, 0.258);
    slingZip.rotation.z = -0.18;
    const slingTag = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.058, 0.024, 0.012, 0.003), accentFabricMat);
    slingTag.position.set(0.072, 0.372, 0.258);
    slingTag.rotation.z = -0.18;
    // Diagonal front crossbody strap + matte tactical quick-release buckle
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.145, 0.56, -0.085),
      new THREE.Vector3(-0.04, 0.4, -0.198),
      new THREE.Vector3(0.095, 0.22, -0.198),
      new THREE.Vector3(0.225, 0.12, -0.05),
    ]);
    const crossStrap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 12, 0.017, 6, false), slingMat);
    crossStrap.scale.set(1.0, 1.0, 0.42);
    const strapBuckle = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.044, 0.056, 0.018, 0.004), darkFabricMat);
    strapBuckle.position.set(0.01, 0.335, -0.204);
    strapBuckle.rotation.z = -0.58;
    // Compact secondary tactical carbine slung diagonally across back
    const playerBackRifle = buildBackSlungCarbine(gangAccentColor);
    playerBackRifle.position.set(0.02, 0.34, 0.242);
    playerBackRifle.rotation.set(0.06, 0.14, -0.52);
    torsoPivot.add(hoodDown, slingBag, slingPocket, slingZip, slingTag, crossStrap, strapBuckle, playerBackRifle);
  } else if (isHoodUpTactical) {
    // TACTICAL HOOD-UP SHOOTER: Uses native CHAR_GEOS.torsoHoodie (integrated kangaroo pocket!) + sculpted chest rig!
    upperSleeveMat = tacticalHoodieMat;
    forearmMat = tacticalHoodieMat;
    upperSleeved = true;
    forearmSleeved = true;

    const cowlNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.195, 0.115, 20, 1, true),
      tacticalHoodieMat
    );
    cowlNeck.position.set(0, 0.555, 0.01);

    for (const dx of [-0.048, 0.048]) {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.9, 0.55, -0.158),
        new THREE.Vector3(dx * 1.05, 0.46, -0.18),
        new THREE.Vector3(dx * 1.12, 0.37, -0.176),
      ]);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.0042, 6, false), darkFabricMat);
      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.02, 6), accentFabricMat);
      aglet.position.set(dx * 1.12, 0.36, -0.176);
      torsoPivot.add(cord, aglet);
    }

    // Gang-colored Velcro morale patch + contoured 3-cell beveled tactical chest rig
    const gangPatch = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.086, 0.052, 0.014, 0.003), accentFabricMat);
    gangPatch.position.set(-0.115, 0.44, -0.176);
    const rigBase = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.265, 0.125, 0.036, 0.008), tacticalGloveMat);
    rigBase.position.set(0, 0.325, -0.176);
    for (const mx of [-0.075, 0, 0.075]) {
      const magCell = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.06, 0.11, 0.026, 0.005), leatherMat);
      magCell.position.set(mx, 0.32, -0.194);
      torsoPivot.add(magCell);
    }
    const backRifle = buildBackSlungCarbine(gangAccentColor);
    backRifle.position.set(0.03, 0.355, 0.22);
    backRifle.rotation.set(0.06, 0.12, -0.5);
    torsoPivot.add(cowlNeck, gangPatch, rigBase, backRifle);
  } else if (outfitStyle === 0) {
    // CIVILIAN / VARSITY STYLE 0 — LEATHER / VARSITY JACKET
    upperSleeveMat = leatherMat;
    forearmMat = leatherMat;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.024, 8, 22), leatherMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.564, 0.008);
    torsoPivot.add(collar);
  } else if (outfitStyle === 1) {
    // ARCHETYPE 1 — ENFORCER: Draped Open Gang Button-Up Shell over White Tee + Draped Heavy Gold Cuban Chain
    upperSleeveMat = gangFabricMat;
    forearmMat = gangFabricMat;
    const openShirt = new THREE.Mesh(CHAR_GEOS.openShirtGat, gangFabricMat);
    openShirt.castShadow = true;
    openShirt.receiveShadow = true;
    const shirtCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.138, 0.09, 18, 1, true, -Math.PI * 0.7, Math.PI * 1.4),
      gangFabricMat
    );
    shirtCollar.position.set(0, 0.565, 0.012);
    const goldChain = new THREE.Mesh(CHAR_GEOS.chainShort, goldMat);
    const cross = buildIcedCross(goldMat);
    cross.position.set(0, 0.402, -0.172);
    torsoPivot.add(openShirt, shirtCollar, goldChain, cross);
    if (!isCivilian) {
      const enforcerBackRifle = buildBackSlungCarbine(gangAccentColor);
      enforcerBackRifle.position.set(0.03, 0.34, 0.215);
      enforcerBackRifle.rotation.set(0.06, 0.12, -0.48);
      torsoPivot.add(enforcerBackRifle);
    }
  } else if (outfitStyle === 2) {
    // ARCHETYPE 2 — STREET RUNNER: Contoured Plunging V-Neck Cropped Zip Leather Vest + Bare Athletic Arms + Gold Choker
    upperSleeveMat = skinMat;
    forearmMat = skinMat;
    upperSleeved = false;
    forearmSleeved = false;
    hasBicepGoldCuff = !isCivilian;
    const vestTop = new THREE.Mesh(CHAR_GEOS.croppedVestFemale, leatherMat);
    vestTop.castShadow = true;
    vestTop.receiveShadow = true;
    const strapL = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.13, 4, 8), leatherMat);
    strapL.position.set(-0.072, 0.535, -0.095);
    strapL.rotation.set(0.36, 0, -0.22);
    const strapR = strapL.clone();
    strapR.position.x = 0.072;
    strapR.rotation.set(0.36, 0, 0.22);
    const zipper = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.012, 0.19, 0.012, 0.002), goldMat);
    zipper.position.set(0, 0.345, -0.145);
    const choker = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.006, 6, 18), goldMat);
    choker.rotation.x = Math.PI / 2;
    choker.position.set(0, 0.6, 0.004);
    torsoPivot.add(vestTop, strapL, strapR, zipper, choker);
  } else if (outfitStyle === 3) {
    // ARCHETYPE 3 — OVERSIZED OFF-WHITE GRAPHIC STREETWEAR TEE + DOUBLE LAYERED DRAPED CUBAN CHAINS
    upperSleeveMat = isCivilian ? denimJacketMat : graphicTeeMat;
    forearmMat = isCivilian ? denimJacketMat : tattooSkinMat;
    upperSleeved = true;
    forearmSleeved = isCivilian;
    hasForearmTattoos = !isCivilian;
    const teeCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.019, 8, 20),
      isCivilian ? whiteCottonMat : graphicTeeMat
    );
    teeCollar.rotation.x = Math.PI / 2;
    teeCollar.position.set(0, 0.566, 0.006);
    const chain = new THREE.Mesh(CHAR_GEOS.chainShort, silverIceMat);
    const chain2 = new THREE.Mesh(CHAR_GEOS.chainLong, goldMat);
    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.011, 8), silverIceMat);
    pendant.rotation.x = Math.PI / 2;
    pendant.position.set(0, 0.352, -0.184);
    const gemCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), diamondIceMat);
    gemCenter.position.set(0, 0.352, -0.192);
    torsoPivot.add(teeCollar, chain, chain2, pendant, gemCenter);
  } else if (outfitStyle === 4) {
    // ARCHETYPE 4 — LIEUTENANT: Fitted Black Short-Sleeve Piqué Polo + Bare Tattooed Forearms + Iced Pendant
    upperSleeveMat = darkFabricMat;
    forearmMat = isCivilian ? skinMat : tattooSkinMat;
    upperSleeved = true;
    forearmSleeved = false;
    hasForearmTattoos = !isCivilian;
    const innerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.108, 0.072, 16), gangFabricMat);
    innerNeck.position.set(0, 0.568, 0.005);
    const poloCollar = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.022, 8, 20), darkFabricMat);
    poloCollar.rotation.x = Math.PI / 2;
    poloCollar.position.set(0, 0.565, 0.005);
    const goldChain = new THREE.Mesh(CHAR_GEOS.chainShort, goldMat);
    const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), diamondIceMat);
    medallion.scale.set(1, 1.25, 0.45);
    medallion.position.set(0, 0.415, -0.172);
    torsoPivot.add(innerNeck, poloCollar, goldChain, medallion);
  } else {
    // ARCHETYPE 5 — ALLEY BRAWLER: Muscular Sculpted Ribbed White Tank-Top + Bare Tattooed Arms + Layered Cuban Chains
    upperSleeveMat = isCivilian ? whiteCottonMat : skinMat;
    forearmMat = isCivilian ? whiteCottonMat : tattooSkinMat;
    upperSleeved = isCivilian;
    forearmSleeved = isCivilian;
    hasForearmTattoos = !isCivilian;
    for (const sx of [-0.135, 0.135]) {
      const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 6, 8), ribbedTankMat);
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(1.25, 1.0, 0.45);
      strap.position.set(sx, 0.565, 0.005);
      torsoPivot.add(strap);
    }
    const hipFlag = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.25, 4), accentFabricMat);
    hipFlag.rotation.set(0.08, 0.4, Math.PI - 0.16);
    hipFlag.scale.set(1.15, 1, 0.32);
    hipFlag.position.set(0.22, -0.04, 0.055);
    const chain = new THREE.Mesh(CHAR_GEOS.chainShort, goldMat);
    const chainLong = new THREE.Mesh(CHAR_GEOS.chainLong, goldMat);
    const brawlerMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.011, 12), goldMat);
    brawlerMedallion.rotation.x = Math.PI / 2;
    brawlerMedallion.position.set(0, 0.352, -0.186);
    const brawlerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), diamondIceMat);
    brawlerGem.position.set(0, 0.352, -0.194);
    torsoPivot.add(hipFlag, chain, chainLong, brawlerMedallion, brawlerGem);
  }

  // --- HIGH-DEFINITION VERTEX-SCULPTED HUMAN HEAD + LIVING PHOTOREAL EYES + 3D HAIRSTYLES ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.655, 0);
  torsoPivot.add(headGroup);

  const headMesh = new THREE.Mesh(isFemale ? CHAR_GEOS.headFemale : CHAR_GEOS.headMale, faceMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Natural soft-sheen eyeballs (subtle realism without blown-out plastic glare)
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xeef0f4,
    roughness: 0.38,
    metalness: 0.0,
    envMapIntensity: 0.12,
  });
  const irisColor = outfitStyle === 4 ? 0x6b4b2a : outfitStyle === 1 ? 0x3b281a : 0x4e321e;
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getEyeIrisTexture(irisColor),
    roughness: 0.32,
    metalness: 0.0,
    envMapIntensity: 0.14,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashRimMat = new THREE.MeshStandardMaterial({ color: 0x161110, roughness: 0.84 });

  const eyeXOff = isFemale ? 0.0345 : 0.0385;
  const eyeYPos = isFemale ? 0.156 : 0.168;
  const eyeZPos = isFemale ? -0.106 : -0.116;

  for (const dir of [-1, 1]) {
    const ex = dir * eyeXOff;
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0145 : 0.0155, 14, 12), scleraMat);
    eyeBall.scale.set(1.06, 0.88, 0.84);
    eyeBall.position.set(ex, eyeYPos, eyeZPos);

    // Forward-facing textured radial iris disc nested flush onto anterior cornea!
    const iris = new THREE.Mesh(new THREE.CircleGeometry(isFemale ? 0.008 : 0.0085, 16), irisMat);
    iris.rotation.y = Math.PI; // Face -Z forward
    iris.position.set(ex, eyeYPos, eyeZPos - (isFemale ? 0.0128 : 0.0136));

    // Dual corneal specular catchlights (key sun reflection + subtle lower fill sparkle)
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 6, 6), glintMat);
    glint.position.set(ex + 0.0032, eyeYPos + 0.0028, eyeZPos - (isFemale ? 0.0142 : 0.0152));
    const glintSub = new THREE.Mesh(new THREE.SphereGeometry(0.0011, 5, 5), glintMat);
    glintSub.position.set(ex - 0.0026, eyeYPos - 0.0024, eyeZPos - (isFemale ? 0.014 : 0.015));

    // Sculpted upper eyelid arch + crisp dark upper eyelash rim + subtle lower lid rim
    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.0144 : 0.0154, 0.0038, 6, 12, Math.PI),
      skinMat
    );
    upperLid.position.set(ex, eyeYPos + 0.0024, eyeZPos - 0.0055);
    upperLid.rotation.set(0.24, 0, dir * -0.08);

    const lashLine = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.0142 : 0.015, 0.0016, 5, 10, Math.PI),
      lashRimMat
    );
    lashLine.position.set(ex, eyeYPos + 0.0014, eyeZPos - 0.0085);
    lashLine.rotation.set(0.22, 0, dir * -0.08);

    const lowerLid = new THREE.Mesh(
      new THREE.TorusGeometry(isFemale ? 0.0138 : 0.0148, 0.0024, 5, 10, Math.PI),
      skinMat
    );
    lowerLid.position.set(ex, eyeYPos - 0.0018, eyeZPos - 0.005);
    lowerLid.rotation.set(-0.22, 0, Math.PI);

    headGroup.add(eyeBall, iris, glint, glintSub, upperLid, lashLine, lowerLid);
  }

  // Sculpted anatomical ears (outer helix rim + rounded earlobe) + iced diamond studs
  const earX = isFemale ? 0.112 : 0.124;
  for (const dir of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0072, 8, 14, Math.PI * 1.48), skinMat);
    ear.position.set(dir * earX, isFemale ? 0.14 : 0.15, 0.006);
    ear.rotation.set(0.1, dir * (Math.PI / 2 - 0.25), -0.35);
    const earLobe = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), skinMat);
    earLobe.scale.set(0.55, 1.05, 0.85);
    earLobe.position.set(dir * (earX - 0.003), isFemale ? 0.123 : 0.132, 0.005);
    headGroup.add(ear, earLobe);
    if (!isApd && !isCivilian && (outfitStyle === 1 || outfitStyle === 2 || outfitStyle === 3 || isPlayer)) {
      const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.0075, 0), diamondIceMat);
      stud.position.set(dir * (earX + 0.006), isFemale ? 0.12 : 0.128, 0.004);
      headGroup.add(stud);
    }
  }

  // --- SCULPTED 3D LAYERED HAIRSTYLES, FAST HELMET, PLEATED BANDANA & DESIGNER SHADES ---
  if (isApd) {
    const helmetMat = new THREE.MeshStandardMaterial({
      color: 0x171c26,
      roughness: 0.72,
      metalness: 0.14,
      envMapIntensity: 0.12,
    });
    // High-cut tactical FAST ballistic helmet + beveled 3-hole NVG shroud + ARC side rails + Peltor comms earcups!
    const helmetDome = new THREE.Mesh(CHAR_GEOS.fastHelmet, helmetMat);
    helmetDome.position.set(0, 0.178, 0.008);
    helmetDome.castShadow = true;
    const nvgMount = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.056, 0.062, 0.036, 0.007), leatherMat);
    nvgMount.position.set(0, 0.258, -0.156);
    for (const dir of [-1, 1]) {
      const arcRail = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.014, 0.022, 0.135, 0.003), darkFabricMat);
      arcRail.position.set(dir * 0.152, 0.215, 0.01);
      const earCup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.032, 12), leatherMat);
      earCup.rotation.z = Math.PI / 2;
      earCup.position.set(dir * 0.142, 0.152, 0.008);
      headGroup.add(arcRail, earCup);
    }
    const boomMic = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), leatherMat);
    boomMic.rotation.z = Math.PI / 2;
    boomMic.rotation.y = 0.48;
    boomMic.position.set(-0.095, 0.105, -0.078);
    // Smoked matte-satin ballistic tactical goggles wrapping around brow
    const goggles = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.132, 0.072, 18, 1, false, Math.PI * 0.68, Math.PI * 0.64),
      new THREE.MeshStandardMaterial({ color: 0x0f141e, metalness: 0.32, roughness: 0.42, envMapIntensity: 0.18 })
    );
    goggles.position.set(0, 0.168, -0.012);
    const gaiter = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.115, 18), darkFabricMat);
    gaiter.position.set(0, 0.062, -0.004);
    headGroup.add(helmetDome, nvgMount, boomMic, goggles, gaiter);
  } else if (isPlayer) {
    // HERO HEADGEAR: Strictly Matte Pleated Black Cloth Headwrap + Gang Accent Emblem + Flowing Tails + 18 Ribbed Locs!
    const bandanaMat = new THREE.MeshStandardMaterial({
      color: 0x15171c,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.06,
      normalMap: effFabricNormal,
      normalScale: new THREE.Vector2(0.76, 0.76),
      side: THREE.DoubleSide,
    });
    const locMat = new THREE.MeshStandardMaterial({
      color: 0x121215,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.07,
    });

    // Sculpted pleated cloth bandana wrap hugging forehead & temples + gang accent woven side label
    const wrapBand = new THREE.Mesh(CHAR_GEOS.bandanaWrap, bandanaMat);
    wrapBand.castShadow = true;
    wrapBand.receiveShadow = true;
    const wrapTag = new THREE.Mesh(
      WEAPON_GEOS.beveledBox(0.036, 0.018, 0.008, 0.002),
      accentFabricMat
    );
    wrapTag.position.set(0.076, 0.228, -0.106);
    wrapTag.rotation.y = -0.58;
    headGroup.add(wrapTag);

    // Back tie knot + two curved flowing TubeGeometry cloth tails draping behind nape
    const backKnot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), bandanaMat);
    backKnot.scale.set(1.2, 0.86, 0.92);
    backKnot.position.set(0, 0.212, 0.15);
    for (const side of [-1, 1]) {
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.012, 0.21, 0.152),
        new THREE.Vector3(side * 0.036, 0.16, 0.172),
        new THREE.Vector3(side * 0.052, 0.095, 0.165),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.015, 6, false), bandanaMat);
      tail.scale.set(1.2, 1.0, 0.38);
      headGroup.add(tail);
    }

    // Short dark scalp base + 18 textured ribbed freeform locs/twists peeking organically above the wrap
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.141, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
      locMat
    );
    hairBase.scale.set(0.9, 1.0, 1.02);
    hairBase.position.set(0, 0.205, 0.008);
    headGroup.add(wrapBand, backKnot, hairBase);

    const twistTufts: [number, number, number, number, number, number][] = [
      [-0.088, 0.3, -0.044, -0.38, 0.46, 0.94],
      [-0.052, 0.318, -0.068, -0.46, 0.24, 1.04],
      [-0.014, 0.326, -0.078, -0.54, 0.06, 1.08],
      [0.022, 0.324, -0.074, -0.5, -0.08, 1.02],
      [0.06, 0.314, -0.058, -0.42, -0.28, 0.96],
      [0.092, 0.298, -0.036, -0.34, -0.48, 0.92],
      [-0.1, 0.292, 0.012, 0.06, 0.58, 0.96],
      [-0.064, 0.324, -0.008, -0.08, 0.3, 1.08],
      [-0.022, 0.334, -0.01, -0.04, 0.1, 1.12],
      [0.024, 0.334, -0.004, 0.02, -0.1, 1.1],
      [0.066, 0.322, 0.008, 0.06, -0.3, 1.04],
      [0.1, 0.292, 0.018, 0.08, -0.58, 0.94],
      [-0.082, 0.298, 0.06, 0.42, 0.38, 0.98],
      [-0.042, 0.316, 0.072, 0.48, 0.18, 1.04],
      [0.0, 0.322, 0.078, 0.52, 0.0, 1.06],
      [0.042, 0.316, 0.072, 0.48, -0.18, 1.04],
      [0.082, 0.296, 0.058, 0.4, -0.38, 0.96],
      [0.0, 0.305, 0.105, 0.72, 0.0, 0.92],
    ];
    for (let ti = 0; ti < twistTufts.length; ti++) {
      const [tx, ty, tz, rx, rz, sc] = twistTufts[ti];
      const twist = new THREE.Mesh(CHAR_GEOS.twistedLocShort, locMat);
      twist.position.set(tx, ty, tz);
      twist.rotation.set(rx, ti * 0.7, rz);
      twist.scale.setScalar(sc);
      twist.castShadow = true;
      headGroup.add(twist);
    }
  } else if (isHoodUpTactical) {
    // DRAPED HOOD-UP COWL + DARK SKULLCAP + WRAPAROUND SHADES + FACE GAITER MASK!
    const hoodCowl = new THREE.Mesh(CHAR_GEOS.hoodUpCowl, tacticalHoodieMat);
    hoodCowl.castShadow = true;
    hoodCowl.receiveShadow = true;

    const beanieRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.136, 0.134, 0.065, 22),
      tacticalGloveMat
    );
    beanieRim.scale.set(0.9, 1, 1.02);
    beanieRim.position.set(0, 0.242, -0.004);

    const tacShadeMat = new THREE.MeshStandardMaterial({
      color: 0x0e1118,
      metalness: 0.28,
      roughness: 0.42,
      envMapIntensity: 0.16,
    });
    const wrapShades = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.128, 0.056, 20, 1, false, Math.PI * 0.66, Math.PI * 0.68),
      tacShadeMat
    );
    wrapShades.position.set(0, eyeYPos + 0.002, -0.01);

    const maskMat = outfitStyle === 4 ? accentFabricMat : darkFabricMat;
    const faceMask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.116, 0.122, 0.118, 20),
      maskMat
    );
    faceMask.scale.set(0.92, 1, 1.02);
    faceMask.position.set(0, 0.068, -0.008);
    headGroup.add(hoodCowl, beanieRim, wrapShades, faceMask);
  } else if (outfitStyle === 0) {
    // CIVILIAN STYLE 0: Contoured Curved Kangol Flat Cap
    const kangolCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.156, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      darkFabricMat
    );
    kangolCrown.scale.set(0.96, 0.78, 1.12);
    kangolCrown.position.set(0, 0.212, 0.006);
    kangolCrown.castShadow = true;
    const kangolBand = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.016, 8, 24), leatherMat);
    kangolBand.rotation.x = Math.PI / 2;
    kangolBand.scale.set(0.94, 1.06, 1);
    kangolBand.position.set(0, 0.212, 0.004);
    headGroup.add(kangolCrown, kangolBand);
  } else if (outfitStyle === 1) {
    // ENFORCER: Tapered Dark Undercut + Layered Swept-Up Platinum Locks + Sculpted Cartier Designer Rimless Shades!
    const undercut = new THREE.Mesh(
      new THREE.SphereGeometry(0.144, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.85 })
    );
    undercut.scale.set(0.88, 1.08, 1.02);
    undercut.position.set(0, 0.166, 0.008);
    headGroup.add(undercut);

    const lockPositions: [number, number, number, number, number][] = [
      [0, 0.312, -0.068, -0.35, 0],
      [-0.048, 0.305, -0.052, -0.28, 0.22],
      [0.048, 0.305, -0.052, -0.28, -0.22],
      [0, 0.322, -0.008, -0.14, 0],
      [-0.062, 0.302, 0.004, -0.1, 0.32],
      [0.062, 0.302, 0.004, -0.1, -0.32],
      [-0.036, 0.312, 0.056, 0.18, 0.16],
      [0.036, 0.312, 0.056, 0.18, -0.16],
      [0, 0.295, 0.095, 0.42, 0],
    ];
    for (const [lx, ly, lz, rx, rz] of lockPositions) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.052, 6, 8), hairMat);
      lock.position.set(lx, ly, lz);
      lock.rotation.set(rx, 0, rz);
      lock.castShadow = true;
      headGroup.add(lock);
    }

    // Sculpted Curved Cartier Rimless Sunglasses (matte-smoked lenses + satin gold temples)
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0x3b2818,
      metalness: 0.24,
      roughness: 0.38,
      transparent: true,
      opacity: 0.82,
      envMapIntensity: 0.16,
    });
    for (const sx of [-1, 1]) {
      const lens = new THREE.Mesh(CHAR_GEOS.designerLens, shadeMat);
      lens.position.set(sx * 0.046, eyeYPos, eyeZPos - 0.026);
      lens.rotation.y = sx < 0 ? 0.16 : -0.16;
      if (sx < 0) lens.scale.x = -1;
      const hinge = new THREE.Mesh(WEAPON_GEOS.beveledBox(0.01, 0.008, 0.008, 0.0015), goldMat);
      hinge.position.set(sx * 0.084, eyeYPos + 0.002, eyeZPos - 0.02);
      const templeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.086, eyeYPos + 0.002, eyeZPos - 0.02),
        new THREE.Vector3(sx * 0.118, eyeYPos + 0.004, eyeZPos + 0.045),
        new THREE.Vector3(sx * 0.122, eyeYPos - 0.012, eyeZPos + 0.115),
      ]);
      const temple = new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 8, 0.0038, 6, false), goldMat);
      headGroup.add(lens, hinge, temple);
    }
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0026, 6, 10, Math.PI), goldMat);
    bridge.position.set(0, eyeYPos + 0.001, eyeZPos - 0.029);
    headGroup.add(bridge);
  } else if (outfitStyle === 2) {
    // SHAUNDI / STREET RUNNER: Sleek Swept-Back Hair Cap + Multi-Strand Curved Flowing Ponytail + Wispy Bangs
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCrown.scale.set(0.86, 1.1, 1.06);
    hairCrown.position.set(0, 0.156, 0.012);
    hairCrown.castShadow = true;
    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.011, 8, 14), gangFabricMat);
    hairTie.position.set(0, 0.192, 0.135);
    hairTie.rotation.x = 0.35;

    // Flowing curved 3-strand TubeGeometry ponytail draping naturally behind neck & upper back
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.192, 0.135),
      new THREE.Vector3(0, 0.165, 0.195),
      new THREE.Vector3(0, 0.065, 0.215),
      new THREE.Vector3(0, -0.055, 0.192),
    ]);
    const ponyMain = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 14, 0.034, 8, false), hairMat);
    ponyMain.castShadow = true;
    const ponyTip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.11, 8), hairMat);
    ponyTip.position.set(0, -0.105, 0.184);
    ponyTip.rotation.x = Math.PI - 0.18;

    // Wispy side hair sweeps framing cheekbones
    for (const dir of [-1, 1]) {
      const wispCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.055, 0.245, -0.068),
        new THREE.Vector3(dir * 0.108, 0.195, -0.042),
        new THREE.Vector3(dir * 0.114, 0.115, -0.015),
      ]);
      const wisp = new THREE.Mesh(new THREE.TubeGeometry(wispCurve, 8, 0.013, 6, false), hairMat);
      headGroup.add(wisp);
    }
    headGroup.add(hairCrown, hairTie, ponyMain, ponyTip);
  } else if (outfitStyle === 3) {
    // PIERCE / STREET OG: Tapered Fade + Cloth Gang Headband + Tilted Curved-Brim Sideways Snapback Cap!
    const capCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      accentFabricMat
    );
    capCrown.scale.set(0.9, 1.06, 1.06);
    capCrown.position.set(0, 0.186, 0.006);
    capCrown.castShadow = true;
    const capButton = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), darkFabricMat);
    capButton.position.set(0, 0.345, 0.006);
    const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.136, 0.046, 20), accentFabricMat);
    headband.scale.set(0.92, 1, 1.04);
    headband.position.set(0, 0.214, 0.004);
    // Authentic curved crescent snapback brim tilted sideways!
    const brim = new THREE.Mesh(CHAR_GEOS.capBrim, accentFabricMat);
    brim.position.set(0, 0.216, 0.004);
    brim.rotation.set(0.06, -0.82, -0.08);
    brim.castShadow = true;
    headGroup.add(capCrown, capButton, headband, brim);
  } else if (outfitStyle === 4) {
    // TROY / LIEUTENANT: Sculpted Side-Parted Slicked-Back Chestnut Hair Waves
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairBase.scale.set(0.9, 1.08, 1.06);
    hairBase.position.set(0, 0.172, 0.008);
    hairBase.castShadow = true;
    headGroup.add(hairBase);
    for (const dir of [-1, 1]) {
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.04, 0.285, -0.085),
        new THREE.Vector3(dir * 0.085, 0.295, -0.01),
        new THREE.Vector3(dir * 0.092, 0.245, 0.095),
      ]);
      const wave = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 10, 0.028, 8, false), hairMat);
      headGroup.add(wave);
    }
  } else {
    // ALLEY BRAWLER: Authentic ATL Freeform Hanging Dreads/Locs with Gold Hair Cuffs over Tapered Fade!
    const fadeTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat
    );
    fadeTop.scale.set(0.89, 1.06, 1.04);
    fadeTop.position.set(0, 0.178, 0.006);
    fadeTop.castShadow = true;
    headGroup.add(fadeTop);
    if (!isCivilian) {
      for (let d = 0; d < 12; d++) {
        const ang = -Math.PI * 0.65 + (d / 11) * Math.PI * 1.3;
        const dx = Math.sin(ang);
        const dz = Math.cos(ang);
        const locCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dx * 0.06, 0.305, dz * 0.06 + 0.01),
          new THREE.Vector3(dx * 0.138, 0.255, dz * 0.138 + 0.015),
          new THREE.Vector3(dx * 0.152, 0.145, dz * 0.155 + 0.02),
          new THREE.Vector3(dx * 0.142, 0.055, dz * 0.148 + 0.025),
        ]);
        const loc = new THREE.Mesh(new THREE.TubeGeometry(locCurve, 8, 0.0145, 6, false), hairMat);
        loc.castShadow = true;
        headGroup.add(loc);
        if (d % 4 === 1) {
          const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 8), goldMat);
          cuff.position.set(dx * 0.147, 0.11, dz * 0.152 + 0.022);
          headGroup.add(cuff);
        }
      }
    }
  }

  // --- ARTICULATED 2-BONE ANATOMICAL ARMS + SCULPTED 5-FINGER HANDS ---
  const armScale = isFemale ? 0.8 : outfitStyle === 5 ? 1.1 : 1.0;
  const shoulderX = isFemale ? 0.245 : 0.315;
  const upperArmGeo = upperSleeved ? CHAR_GEOS.upperArmSleeved : CHAR_GEOS.upperArmBare;
  const forearmGeo = forearmSleeved ? CHAR_GEOS.forearmSleeved : CHAR_GEOS.forearmBare;

  const buildArm = (sideX: number, addWatch: boolean) => {
    const s = Math.sign(sideX);
    const arm = new THREE.Group();
    arm.position.set(sideX, 0.515, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.086 * armScale, 14, 10), upperSleeveMat);
    shoulder.scale.set(0.95, 1.08, 0.96);
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, upperSleeveMat);
    upperArm.scale.set(armScale, 1, armScale);
    upperArm.castShadow = true;
    upperArm.receiveShadow = true;
    arm.add(upperArm);

    // Short-sleeve ribbed hem for civilian Style 4 polo (not long-sleeve hooded tactical fighters)
    if (outfitStyle === 4 && !isApd && !isCivilian && !isHoodUpTactical) {
      const sleeveHem = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 6, 14), gangFabricMat);
      sleeveHem.rotation.x = Math.PI / 2;
      sleeveHem.position.y = -0.22;
      arm.add(sleeveHem);
    }

    // Twin gold bicep cuffs on Shaundi's bare arm
    if (hasBicepGoldCuff && sideX > 0) {
      for (const cy of [-0.125, -0.152]) {
        const armCuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0085, 6, 16), goldMat);
        armCuff.rotation.x = Math.PI / 2;
        armCuff.position.y = cy;
        arm.add(armCuff);
      }
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    arm.add(elbow);

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry((forearmSleeved ? 0.068 : 0.06) * armScale, 10, 8),
      forearmMat
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(forearmGeo, forearmMat);
    forearm.scale.set(armScale, 1, armScale);
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    elbow.add(forearm);

    // Subtle bare wrist transition below tattooed forearm
    if (hasForearmTattoos && !forearmSleeved) {
      const wristBlend = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042 * armScale, 0.04 * armScale, 0.04, 10),
        skinMat
      );
      wristBlend.position.y = -0.22;
      elbow.add(wristBlend);
    }

    // Tailored cuff on hooded tactical jackets, Boss overcoat, or Pierce denim jacket
    if (!isApd && (outfitStyle === 0 || outfitStyle === 3 || isHoodUpTactical)) {
      const cuffMat =
        outfitStyle === 3 ? whiteCottonMat : isHoodUpTactical ? forearmMat : gangFabricMat;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.059, 0.042, 14), cuffMat);
      cuff.position.y = -0.212;
      elbow.add(cuff);
    }

    if (addWatch && !isApd) {
      const watchBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052 * armScale, 0.052 * armScale, 0.024, 14),
        goldMat
      );
      watchBand.position.y = -0.205;
      const watchFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.012, 12),
        new THREE.MeshStandardMaterial({ color: 0x101624, roughness: 0.42, metalness: 0.2, envMapIntensity: 0.16 })
      );
      watchFace.rotation.z = Math.PI / 2;
      watchFace.position.set(s * 0.05 * armScale, -0.205, -0.012);
      elbow.add(watchBand, watchFace);
    }

    // Sculpted Articulated 5-Finger Third-Person Hand (Dark Tactical Gloves for APD & Hood-Up Fighters!)
    const handMat = isApd ? leatherMat : isTacticalGloved ? tacticalGloveMat : skinMat;
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.242, 0);

    // Orient sculpted palm vertically along forearm (-Y = fingertips, +Y = wrist, -Z = thumb edge)
    const palm = new THREE.Mesh(
      s < 0 ? WEAPON_GEOS.tpsPalmLeft : WEAPON_GEOS.tpsPalmRight,
      handMat
    );
    palm.rotation.x = Math.PI / 2;
    palm.scale.setScalar(armScale * 0.94);
    palm.position.set(0.004 * s * armScale, -0.018 * armScale, -0.002);
    handGroup.add(palm);

    const fingerPivots: { prox: THREE.Group; dist: THREE.Group }[] = [];
    for (let fi = 0; fi < 4; fi++) {
      const fz = -0.024 + fi * 0.0155;
      const proxLen = (fi === 3 ? 0.028 : 0.036) * armScale;
      const distLen = (fi === 3 ? 0.022 : 0.028) * armScale;

      const proxPivot = new THREE.Group();
      proxPivot.position.set(0.006 * s * armScale, -0.05 * armScale, fz * armScale);

      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0074 * armScale, 6, 5), handMat);
      proxPivot.add(knuckle);

      const proxMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0064 * armScale, proxLen * 0.58, 3, 6),
        handMat
      );
      proxMesh.position.y = -proxLen * 0.5;
      proxPivot.add(proxMesh);

      if (!isApd && !isCivilian && fi === 2) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0085 * armScale, 0.0026, 6, 12), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -proxLen * 0.38;
        const ringGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.003 * armScale, 0), diamondIceMat);
        ringGem.position.set(s * 0.0095 * armScale, -proxLen * 0.38, 0);
        proxPivot.add(ring, ringGem);
      }

      const distPivot = new THREE.Group();
      distPivot.position.y = -proxLen * 0.92;
      const distMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0054 * armScale, distLen * 0.55, 3, 6),
        handMat
      );
      distMesh.position.y = -distLen * 0.48;
      distPivot.add(distMesh);
      if (!isApd && !isTacticalGloved) {
        const tpsNail = new THREE.Mesh(WEAPON_GEOS.fingernail, nailMat);
        tpsNail.rotation.x = -Math.PI / 2;
        tpsNail.scale.setScalar(armScale * 0.85);
        tpsNail.position.set(s * 0.0045 * armScale, -distLen * 0.68, 0);
        distPivot.add(tpsNail);
      }
      proxPivot.add(distPivot);

      handGroup.add(proxPivot);
      fingerPivots.push({ prox: proxPivot, dist: distPivot });
    }

    // Articulated 2-segment opposable thumb pivot
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-s * 0.01 * armScale, -0.016 * armScale, -0.028 * armScale);
    const thumbBase = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0082 * armScale, 0.025 * armScale, 3, 6),
      handMat
    );
    thumbBase.position.set(0, -0.016 * armScale, -0.006 * armScale);
    thumbPivot.add(thumbBase);

    const thumbTipPivot = new THREE.Group();
    thumbTipPivot.position.set(0, -0.028 * armScale, -0.01 * armScale);
    const thumbTip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0068 * armScale, 0.022 * armScale, 3, 6),
      handMat
    );
    thumbTip.position.set(0, -0.013 * armScale, -0.004 * armScale);
    thumbTipPivot.add(thumbTip);
    thumbPivot.add(thumbTipPivot);
    handGroup.add(thumbPivot);

    elbow.add(handGroup);
    return { arm, elbow, handGroup, fingerPivots, thumbPivot, thumbTipPivot, sideSign: s };
  };

  const leftArmBuilt = buildArm(-shoulderX, true);
  const rightArmBuilt = buildArm(shoulderX, false);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  const leftElbow = leftArmBuilt.elbow;
  const rightElbow = rightArmBuilt.elbow;

  // Fanned $100 Cash Stack mounted in TPS right hand (visible only during Flex Cash emote!)
  const tpsCashProp = buildCashFanProp(1.22);
  tpsCashProp.position.set(-0.02, -0.072, -0.032);
  tpsCashProp.rotation.set(Math.PI * 0.48, 0.25, -0.2);
  tpsCashProp.visible = false;
  rightArmBuilt.handGroup.add(tpsCashProp);

  // Composite 3D Lit Blunt / Backwood prop in TPS right hand (visible during chill smoking states!)
  const tpsBluntProp = new THREE.Group();
  const bluntWrapMat = new THREE.MeshStandardMaterial({
    color: 0x4e2d18,
    roughness: 0.94,
    metalness: 0.01,
  });
  const bluntAshMat = new THREE.MeshStandardMaterial({
    color: 0x8a8784,
    roughness: 0.96,
    metalness: 0.0,
  });
  const bluntEmberMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff3b00,
    emissiveIntensity: 1.15,
    roughness: 0.65,
    metalness: 0.0,
  });
  const bluntBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0068, 0.105, 7), bluntWrapMat);
  bluntBody.rotation.x = Math.PI / 2;
  bluntBody.position.set(0, 0, -0.02);
  const bluntAsh = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0084, 0.016, 7), bluntAshMat);
  bluntAsh.rotation.x = Math.PI / 2;
  bluntAsh.position.set(0, 0, -0.078);
  const bluntEmber = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 7, 6), bluntEmberMat);
  bluntEmber.position.set(0, 0, -0.088);
  const tpsBluntTip = new THREE.Object3D();
  tpsBluntTip.position.set(0, 0, -0.095);
  tpsBluntProp.add(bluntBody, bluntAsh, bluntEmber, tpsBluntTip);
  // Held cleanly between index & middle fingers; mouthpiece (+Z) faces lips when hand lifts to mouth
  tpsBluntProp.position.set(-0.018, -0.072, -0.022);
  tpsBluntProp.rotation.set(0.18, -0.28, 0.08);
  tpsBluntProp.visible = false;
  rightArmBuilt.handGroup.add(tpsBluntProp);

  // Composite 3D Double-Stacked Styrofoam Lean Cup prop in TPS left hand (visible during chill lean sipping!)
  const tpsLeanCupProp = new THREE.Group();
  const styroHandMat = new THREE.MeshStandardMaterial({
    color: 0xe8e4da,
    roughness: 0.92,
    metalness: 0.01,
  });
  const leanLiquidMat = new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: 0x3b0764,
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.04,
  });
  const iceCubeMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.18,
    metalness: 0.02,
    transparent: true,
    opacity: 0.78,
  });
  const strawHandMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f5,
    roughness: 0.55,
    metalness: 0.02,
  });
  const outerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.031, 0.105, 10), styroHandMat);
  outerCup.position.y = -0.012;
  const innerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.034, 0.108, 10), styroHandMat);
  innerCup.position.y = 0.008;
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.0465, 0.0045, 6, 12), styroHandMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.062;
  const leanTop = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.008, 10), leanLiquidMat);
  leanTop.position.y = 0.052;
  const ice1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.016), iceCubeMat);
  ice1.position.set(-0.012, 0.056, 0.008);
  ice1.rotation.set(0.25, 0.4, 0.2);
  const ice2 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.013, 0.015), iceCubeMat);
  ice2.position.set(0.014, 0.055, -0.01);
  ice2.rotation.set(-0.2, 0.8, 0.15);
  const cupStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.088, 6), strawHandMat);
  cupStraw.position.set(0.012, 0.085, -0.004);
  cupStraw.rotation.z = -0.22;
  tpsLeanCupProp.add(outerCup, innerCup, cupRim, leanTop, ice1, ice2, cupStraw);
  // Orient upright when forearm is raised horizontally in front of chest/lap, tilting smoothly to mouth on sip
  tpsLeanCupProp.position.set(0.024, -0.062, -0.022);
  tpsLeanCupProp.rotation.set(-Math.PI * 0.46, 0, -0.1);
  tpsLeanCupProp.visible = false;
  leftArmBuilt.handGroup.add(tpsLeanCupProp);

  // Composite 3D Illuminated Smartphone prop in TPS right hand (visible when NPC checks/texts on phone!)
  const tpsPhoneProp = new THREE.Group();
  const phoneBodyMat = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    roughness: 0.42,
    metalness: 0.55,
  });
  const phoneScreenMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.132, 0.01), phoneBodyMat);
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.12), phoneScreenMat);
  phoneScreen.position.z = 0.0056;
  const phoneCamBump = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.004), phoneBodyMat);
  phoneCamBump.position.set(-0.016, 0.044, -0.006);
  tpsPhoneProp.add(phoneBody, phoneScreen, phoneCamBump);
  tpsPhoneProp.position.set(-0.024, -0.066, -0.032);
  tpsPhoneProp.rotation.set(Math.PI * 0.36, 0.24, -0.12);
  tpsPhoneProp.visible = false;
  rightArmBuilt.handGroup.add(tpsPhoneProp);

  // Per-finger articulation helper for TPS character hands (extends/curls fingers for every gang sign!)
  let currentTpsHandPose: HandSignPose | '' = '';
  const setTpsFinger = (
    built: typeof leftArmBuilt,
    idx: number,
    curlZ: number,
    distZ: number,
    spreadX = 0
  ) => {
    const f = built.fingerPivots[idx];
    const s = built.sideSign;
    f.prox.rotation.set(spreadX, 0, -s * curlZ);
    f.dist.rotation.set(0, 0, -s * distZ);
  };
  const setTpsThumb = (
    built: typeof leftArmBuilt,
    rx: number,
    rz: number,
    tipZ: number
  ) => {
    const s = built.sideSign;
    built.thumbPivot.rotation.set(rx, 0, -s * rz);
    built.thumbTipPivot.rotation.set(0, 0, -s * tipZ);
  };

  const applyHandPose = (pose: HandSignPose) => {
    if (pose === currentTpsHandPose) return;
    currentTpsHandPose = pose;
    tpsCashProp.visible = pose === 'cash_hold';

    if (pose === 'open_palm') {
      for (const h of [leftArmBuilt, rightArmBuilt]) {
        setTpsFinger(h, 0, 0.05, 0.04, -0.18);
        setTpsFinger(h, 1, 0.05, 0.04, -0.05);
        setTpsFinger(h, 2, 0.06, 0.05, 0.06);
        setTpsFinger(h, 3, 0.08, 0.06, 0.18);
        setTpsThumb(h, 0.55, -0.1, 0.05);
      }
      return;
    }

    if (pose === 'fist') {
      for (const h of [leftArmBuilt, rightArmBuilt]) {
        setTpsFinger(h, 0, 1.35, 1.3, 0);
        setTpsFinger(h, 1, 1.4, 1.35, 0);
        setTpsFinger(h, 2, 1.42, 1.35, 0);
        setTpsFinger(h, 3, 1.45, 1.38, 0);
        setTpsThumb(h, 0.18, 0.95, 0.65);
      }
      return;
    }

    if (pose === 'cash_hold') {
      // Left hand relaxed flat showing off watch; right hand gripping fanned bills
      setTpsFinger(leftArmBuilt, 0, 0.16, 0.14, -0.08);
      setTpsFinger(leftArmBuilt, 1, 0.2, 0.18, -0.02);
      setTpsFinger(leftArmBuilt, 2, 0.24, 0.2, 0.04);
      setTpsFinger(leftArmBuilt, 3, 0.28, 0.24, 0.1);
      setTpsThumb(leftArmBuilt, 0.35, 0.18, 0.12);

      setTpsFinger(rightArmBuilt, 0, 0.38, 0.32, -0.08);
      setTpsFinger(rightArmBuilt, 1, 0.46, 0.38, 0.02);
      setTpsFinger(rightArmBuilt, 2, 0.95, 0.9, 0.05);
      setTpsFinger(rightArmBuilt, 3, 1.05, 0.95, 0.08);
      setTpsThumb(rightArmBuilt, 0.28, 0.62, 0.42);
      return;
    }

    if (pose === 'sign_westend') {
      // Grape Street Crips: Left = Curved "C" Claw, Right = Watts "W"
      setTpsFinger(leftArmBuilt, 0, 0.68, 0.72, -0.1);
      setTpsFinger(leftArmBuilt, 1, 0.72, 0.76, -0.02);
      setTpsFinger(leftArmBuilt, 2, 0.76, 0.8, 0.04);
      setTpsFinger(leftArmBuilt, 3, 0.8, 0.84, 0.08);
      setTpsThumb(leftArmBuilt, 0.78, 0.38, 0.58);

      setTpsFinger(rightArmBuilt, 0, 0.04, 0.04, -0.26);
      setTpsFinger(rightArmBuilt, 1, 0.04, 0.04, -0.02);
      setTpsFinger(rightArmBuilt, 2, 0.06, 0.05, 0.24);
      setTpsFinger(rightArmBuilt, 3, 1.45, 1.38, 0.06);
      setTpsThumb(rightArmBuilt, 0.15, 1.05, 0.72);
      return;
    }

    if (pose === 'sign_eastside') {
      // 4th Street Pirus: Left = Crisp "4-Up", Right = Piru "P" Loop
      setTpsFinger(leftArmBuilt, 0, 0.04, 0.04, -0.2);
      setTpsFinger(leftArmBuilt, 1, 0.04, 0.04, -0.06);
      setTpsFinger(leftArmBuilt, 2, 0.04, 0.04, 0.07);
      setTpsFinger(leftArmBuilt, 3, 0.06, 0.05, 0.2);
      setTpsThumb(leftArmBuilt, 0.05, 1.25, 0.85);

      setTpsFinger(rightArmBuilt, 0, 0.92, 1.05, -0.08);
      setTpsFinger(rightArmBuilt, 1, 0.06, 0.06, -0.06);
      setTpsFinger(rightArmBuilt, 2, 0.08, 0.08, 0.1);
      setTpsFinger(rightArmBuilt, 3, 0.1, 0.08, 0.24);
      setTpsThumb(rightArmBuilt, 0.42, 0.72, 0.65);
      return;
    }

    if (pose === 'sign_edgewood') {
      // ATL Slime: Left = Slatt Horns (index + pinky), Right = Wipe-Nose Two-Finger Glide
      setTpsFinger(leftArmBuilt, 0, 0.04, 0.04, -0.24);
      setTpsFinger(leftArmBuilt, 1, 1.44, 1.38, 0);
      setTpsFinger(leftArmBuilt, 2, 1.46, 1.4, 0.02);
      setTpsFinger(leftArmBuilt, 3, 0.06, 0.05, 0.24);
      setTpsThumb(leftArmBuilt, 0.14, 1.05, 0.7);

      setTpsFinger(rightArmBuilt, 0, 0.04, 0.04, -0.04);
      setTpsFinger(rightArmBuilt, 1, 0.04, 0.04, 0.04);
      setTpsFinger(rightArmBuilt, 2, 1.45, 1.38, 0.04);
      setTpsFinger(rightArmBuilt, 3, 1.48, 1.4, 0.08);
      setTpsThumb(rightArmBuilt, 0.14, 1.05, 0.68);
      return;
    }

    if (pose === 'sign_oldnatl') {
      // Hoover 30s: Left = 3-Up, Right = Spread H-Fork / Groove
      setTpsFinger(leftArmBuilt, 0, 0.04, 0.04, -0.24);
      setTpsFinger(leftArmBuilt, 1, 0.04, 0.04, 0);
      setTpsFinger(leftArmBuilt, 2, 0.06, 0.05, 0.24);
      setTpsFinger(leftArmBuilt, 3, 1.46, 1.4, 0.06);
      setTpsThumb(leftArmBuilt, 0.12, 1.12, 0.74);

      setTpsFinger(rightArmBuilt, 0, 0.04, 0.04, -0.24);
      setTpsFinger(rightArmBuilt, 1, 0.04, 0.04, 0.22);
      setTpsFinger(rightArmBuilt, 2, 1.44, 1.38, 0.04);
      setTpsFinger(rightArmBuilt, 3, 1.46, 1.4, 0.08);
      setTpsThumb(rightArmBuilt, 0.38, 0.62, 0.42);
      return;
    }

    // Default relaxed / weapon-grip curl
    for (const h of [leftArmBuilt, rightArmBuilt]) {
      setTpsFinger(h, 0, 0.45, 0.95, -0.04);
      setTpsFinger(h, 1, 0.48, 1.0, 0);
      setTpsFinger(h, 2, 0.52, 1.05, 0.03);
      setTpsFinger(h, 3, 0.56, 1.1, 0.06);
      setTpsThumb(h, 0.35, 0.52, 0.48);
    }
  };
  applyHandPose('relaxed');

  // Weapon mount centered right inside the sculpted right palm (follows elbow articulation & recoil!)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.016, -0.295, -0.016);
  weaponMount.rotation.x = -Math.PI * 0.45;
  rightElbow.add(weaponMount);

  const weaponRig = buildWeaponModel(
    weaponId,
    woodGrainTex,
    faction,
    effMetalNormal || undefined,
    glowHaloTex,
    effMetalRough
  );
  // Align this specific weapon's pistol grip cleanly inside the character's right palm
  weaponRig.group.position.copy(weaponRig.tpsMountOffset);
  if (isCivilian) {
    weaponRig.group.visible = false;
  }
  weaponMount.add(weaponRig.group);

  if (isCivilian) {
    rightArm.rotation.x = 0;
    leftArm.rotation.x = 0;
    leftArm.rotation.z = 0;
  } else {
    rightArm.rotation.x = weaponRig.tpsArmPose.rightArmX;
    rightElbow.rotation.x = weaponRig.tpsArmPose.rightElbowX;
    leftArm.rotation.x = weaponRig.tpsArmPose.leftArmX;
    leftArm.rotation.z = weaponRig.tpsArmPose.leftArmZ;
    leftElbow.rotation.x = weaponRig.tpsArmPose.leftElbowX;
  }
  torsoPivot.add(leftArm, rightArm);

  // Invisible simplified raycast hitboxes (exact same dimensions & positions to preserve gameplay!)
  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  const bodyHitbox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.38, 0.54), hitboxMat);
  bodyHitbox.position.set(0, 0.72, 0);
  bodyHitbox.userData = { hitbox: 'body', npcId, faction };
  root.add(bodyHitbox);

  const headHitbox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), hitboxMat);
  headHitbox.position.set(0, 1.72, 0);
  headHitbox.userData = { hitbox: 'head', npcId, faction };
  root.add(headHitbox);

  // --- LOCALIZED 3D BULLET WOUND & WET GLOSSY BLOOD SPLATTER SYSTEM ---
  const activeWounds: { parent: THREE.Object3D; node: THREE.Object3D }[] = [];
  const MAX_WOUNDS_PER_RIG = 18;

  const addWound = (worldPoint: THREE.Vector3, isHeadshot: boolean): HitZone => {
    const assets = getWoundAssets();
    root.updateWorldMatrix(true, true);

    let zone: HitZone = 'torso';
    let targetBone: THREE.Object3D = torsoPivot;

    if (isHeadshot) {
      zone = 'head';
      targetBone = headGroup;
    } else {
      const candidates: {
        zone: HitZone;
        bone: THREE.Object3D;
        localCenter: [number, number, number];
        weight: number;
      }[] = [
        { zone: 'torso', bone: torsoPivot, localCenter: [0, 0.3, 0], weight: 1.0 },
        { zone: 'leftArm', bone: leftArm, localCenter: [0, -0.14, 0], weight: 0.92 },
        { zone: 'leftArm', bone: leftElbow, localCenter: [0, -0.11, 0], weight: 0.92 },
        { zone: 'rightArm', bone: rightArm, localCenter: [0, -0.14, 0], weight: 0.92 },
        { zone: 'rightArm', bone: rightElbow, localCenter: [0, -0.11, 0], weight: 0.92 },
        { zone: 'leftLeg', bone: leftLeg, localCenter: [0, -0.22, 0], weight: 0.96 },
        { zone: 'rightLeg', bone: rightLeg, localCenter: [0, -0.22, 0], weight: 0.96 },
      ];
      let bestDistSq = Infinity;
      for (const c of candidates) {
        _boneCenterWorld.set(c.localCenter[0], c.localCenter[1], c.localCenter[2]);
        c.bone.localToWorld(_boneCenterWorld);
        const dSq = _boneCenterWorld.distanceToSquared(worldPoint) * c.weight;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          zone = c.zone;
          targetBone = c.bone;
        }
      }
    }

    // Transform impact point into struck bone's local frame & project flush onto anatomical surface
    _woundLocal.copy(worldPoint);
    targetBone.worldToLocal(_woundLocal);

    let patchScale = 1.0;
    if (zone === 'head') {
      const cy = 0.165;
      const rx = isHoodUpTactical ? 0.184 : 0.152;
      const ry = isHoodUpTactical ? 0.186 : 0.162;
      const rz = isHoodUpTactical ? 0.194 : 0.158;
      const dx = _woundLocal.x;
      const dy = _woundLocal.y - cy;
      const dz = _woundLocal.z;
      const len = Math.hypot(dx / rx, dy / ry, dz / rz) || 1;
      const nx = dx / (rx * len);
      const ny = dy / (ry * len);
      const nz = dz / (rz * len);
      _woundLocal.set(nx * rx, cy + ny * ry, nz * rz);
      _woundNormal.set(nx / rx, ny / ry, nz / rz).normalize();
      patchScale = isHoodUpTactical ? 1.05 : 0.78;
    } else if (zone === 'torso') {
      const yClamped = THREE.MathUtils.clamp(_woundLocal.y, 0.08, 0.52);
      const rx = isHoodUpTactical || isApd ? 0.258 : 0.238;
      const rz = isHoodUpTactical || isApd ? 0.182 : 0.164;
      const len = Math.hypot(_woundLocal.x / rx, _woundLocal.z / rz) || 1;
      const nx = _woundLocal.x / (rx * len);
      const nz = _woundLocal.z / (rz * len);
      _woundLocal.set(nx * rx, yClamped, nz * rz);
      _woundNormal.set(nx / rx, 0.04, nz / rz).normalize();
      patchScale = 1.24;
    } else if (zone === 'leftArm' || zone === 'rightArm') {
      const isForearm = targetBone === leftElbow || targetBone === rightElbow;
      const yClamped = THREE.MathUtils.clamp(_woundLocal.y, isForearm ? -0.2 : -0.23, -0.02);
      const r = (isForearm ? 0.068 : 0.088) * armScale;
      const len = Math.hypot(_woundLocal.x, _woundLocal.z) || 1;
      const nx = _woundLocal.x / len;
      const nz = _woundLocal.z / len;
      _woundLocal.set(nx * r, yClamped, nz * r);
      _woundNormal.set(nx, 0, nz).normalize();
      patchScale = isForearm ? 0.76 : 0.9;
    } else {
      const yClamped = THREE.MathUtils.clamp(_woundLocal.y, -0.38, -0.04);
      const r = isBaggyPants ? 0.128 : 0.106;
      const len = Math.hypot(_woundLocal.x, _woundLocal.z) || 1;
      const nx = _woundLocal.x / len;
      const nz = _woundLocal.z / len;
      _woundLocal.set(nx * r, yClamped, nz * r);
      _woundNormal.set(nx, 0, nz).normalize();
      patchScale = 0.96;
    }

    // Enforce bounded per-rig wound pool
    while (activeWounds.length >= MAX_WOUNDS_PER_RIG) {
      const oldest = activeWounds.shift();
      if (oldest) oldest.parent.remove(oldest.node);
    }

    const woundCluster = new THREE.Group();
    woundCluster.position.copy(_woundLocal).addScaledVector(_woundNormal, 0.005);
    _woundQuat.setFromUnitVectors(_woundZAxis, _woundNormal);
    _woundRollQuat.setFromAxisAngle(_woundZAxis, Math.random() * Math.PI * 2);
    woundCluster.quaternion.copy(_woundQuat).multiply(_woundRollQuat);

    const matIdx = Math.floor(Math.random() * assets.splatterMats.length);
    const splatMesh = new THREE.Mesh(assets.splatterCapGeo, assets.splatterMats[matIdx]);
    const s = patchScale * (0.86 + Math.random() * 0.34);
    splatMesh.scale.set(s, s, s);
    woundCluster.add(splatMesh);

    // Sculpted 3D coagulated bullet entry crater rim + sunken dark core
    const craterRim = new THREE.Mesh(assets.craterRimGeo, assets.craterRimMat);
    const cScale = 0.75 + Math.random() * 0.45;
    craterRim.scale.set(cScale, cScale * (0.85 + Math.random() * 0.3), cScale * 0.75);
    craterRim.position.z = 0.003;
    const craterCore = new THREE.Mesh(assets.craterCoreGeo, assets.craterCoreMat);
    craterCore.scale.set(cScale, cScale, 1);
    craterCore.position.z = 0.004;
    woundCluster.add(craterRim, craterCore);

    // Secondary wet blood-drip run below major wounds
    if (Math.random() < 0.72) {
      const drip = new THREE.Mesh(assets.dripGeo, assets.dripMat);
      drip.scale.setScalar(patchScale * (0.7 + Math.random() * 0.35));
      drip.position.set((Math.random() - 0.5) * 0.025, -0.055 * patchScale, 0.002);
      woundCluster.add(drip);
    }

    targetBone.add(woundCluster);
    activeWounds.push({ parent: targetBone, node: woundCluster });
    return zone;
  };

  const clearWounds = () => {
    for (let i = 0; i < activeWounds.length; i++) {
      activeWounds[i].parent.remove(activeWounds[i].node);
    }
    activeWounds.length = 0;
  };

  return {
    root,
    bodyGroup,
    torsoPivot,
    headGroup,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftHand: leftArmBuilt.handGroup,
    rightHand: rightArmBuilt.handGroup,
    cashProp: tpsCashProp,
    bluntProp: tpsBluntProp,
    bluntTip: tpsBluntTip,
    bluntEmberMat,
    leanCupProp: tpsLeanCupProp,
    phoneProp: tpsPhoneProp,
    applyHandPose,
    weaponMount,
    weaponRig,
    headHitbox,
    bodyHitbox,
    hitFlashMaterials,
    contactShadow: shadowMesh,
    addWound,
    clearWounds,
  };
}

/**
 * Builds a realistic multi-part GTA-style muscle car (Hellcat/Charger), urban SUV,
 * or APD Interceptor cruiser with sloped windshields, hood scoop, alloy rims, red calipers,
 * side mirrors, dual exhausts, and clearcoat car paint.
 */
export interface VehicleRig {
  bodyTiltGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelSpinGroups: THREE.Group[];
  steerWheel: THREE.Object3D;
  brakeLightMat: THREE.MeshBasicMaterial;
  headlightMat: THREE.MeshBasicMaterial;
  headlightHalos: THREE.Sprite[];
  taillightHalos: THREE.Sprite[];
  roofY: number;
  length: number;
  width: number;
  wheelRadius: number;
  driverSeatX: number;
  driverSeatY: number;
  driverSeatZ: number;
}

let _policeDoorTex: THREE.CanvasTexture | null = null;
let _policeHoodTex: THREE.CanvasTexture | null = null;

function getPoliceDoorDecalTex(): THREE.CanvasTexture {
  if (_policeDoorTex) return _policeDoorTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(0, 0, 512, 192);
    // Subtle lower dark trim band
    ctx.fillStyle = '#1b202b';
    ctx.fillRect(0, 166, 512, 26);
    // Bold matte charcoal POLICE lettering (Reference Image 2)
    ctx.fillStyle = '#141923';
    ctx.font = '900 104px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', 256, 92);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _policeDoorTex = tex;
  return tex;
}

function getPoliceHoodDecalTex(): THREE.CanvasTexture {
  if (_policeHoodTex) return _policeHoodTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    // Crisp white POLICE lettering across front nose of hood (Reference Image 2)
    ctx.fillStyle = '#eef2f7';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', 256, 84);
    // Side fender "SPEED ENFORCEMENT" strips
    ctx.font = 'bold 20px sans-serif';
    ctx.save();
    ctx.translate(42, 290);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('SPEED ENFORCEMENT', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(470, 290);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('SPEED ENFORCEMENT', 0, 0);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _policeHoodTex = tex;
  return tex;
}

export function buildVehicleModel(
  paintColor: number,
  style: VehicleStyle,
  contactShadowTex: THREE.Texture,
  glowHaloTex?: THREE.Texture,
  tireNormalTex?: THREE.Texture,
  customOpts?: { underglowColor?: number; goldTrim?: boolean; openSideWindows?: boolean }
): THREE.Group {
  const vGeos = getVehicleGeos();
  const group = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  group.add(bodyTiltGroup);

  const isSuv = style === 'suv';
  const isPickup = style === 'pickup';
  const isBoxTruck = style === 'box_truck';
  const isApd = style === 'apd_cruiser';
  const isTruck = isPickup || isBoxTruck;
  const hasGoldTrim = Boolean(customOpts?.goldTrim);
  const openSideWindows = Boolean(customOpts?.openSideWindows);
  const underglowColor = customOpts?.underglowColor;

  // Realistic lived-in street automotive paint (clean matte-satin finish with zero plastic glare)
  const carPaint = new THREE.MeshPhysicalMaterial({
    color: isApd ? 0x0e131e : paintColor,
    metalness: 0.04,
    roughness: isBoxTruck ? 0.92 : 0.86,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    specularIntensity: 0.10,
    reflectivity: 0.08,
    envMapIntensity: 0.03,
  });
  carPaint.userData.preserveCarPaint = true;

  const whiteDoorMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ecf2,
    metalness: 0.02,
    roughness: 0.88,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    specularIntensity: 0.10,
    reflectivity: 0.08,
    envMapIntensity: 0.03,
  });
  whiteDoorMat.userData.preserveCarPaint = true;

  const cargoBoxMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e7ec,
    metalness: 0.0,
    roughness: 1.0,
    clearcoat: 0,
    specularIntensity: 0.0,
    envMapIntensity: 0.0,
  });

  const cargoRibMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2cdd9,
    metalness: 0.18,
    roughness: 0.86,
    clearcoat: 0,
    specularIntensity: 0.12,
    envMapIntensity: 0.04,
  });

  const bedLinerMat = new THREE.MeshStandardMaterial({
    color: 0x14161c,
    metalness: 0.0,
    roughness: 1.0,
    envMapIntensity: 0.0,
  });

  // Matte charcoal trim & diffuser polymer
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    metalness: 0.0,
    roughness: 1.0,
    envMapIntensity: 0.0,
  });

  const darkGrillMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d12,
    metalness: 0.0,
    roughness: 1.0,
    envMapIntensity: 0.0,
  });

  // Dark privacy-tinted matte-satin automotive glass (blocks seeing straight through closed cars!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1420,
    metalness: 0.04,
    roughness: 0.52,
    transparent: openSideWindows,
    opacity: openSideWindows ? 0.54 : 0.94,
    depthWrite: !openSideWindows,
    clearcoat: 0,
    clearcoatRoughness: 1.0,
    specularIntensity: 0.14,
    envMapIntensity: 0.06,
    side: THREE.DoubleSide,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: hasGoldTrim ? 0xdcb246 : 0xbec7d4,
    metalness: 0.24,
    roughness: 0.82,
    clearcoat: 0,
    specularIntensity: 0.16,
    envMapIntensity: 0.05,
  });

  const gunmetalRimMat = new THREE.MeshPhysicalMaterial({
    color: isApd ? 0x161922 : 0x232732,
    metalness: 0.22,
    roughness: 0.84,
    clearcoat: 0,
    specularIntensity: 0.14,
    envMapIntensity: 0.04,
  });

  const rotorSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f99a8,
    metalness: 0.22,
    roughness: 0.84,
    clearcoat: 0,
    specularIntensity: 0.14,
    envMapIntensity: 0.04,
  });

  const goldTrimMat = hasGoldTrim ? chromeMat : trimMat;

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x13151a,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
    normalMap: tireNormalTex || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });

  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: hasGoldTrim ? 0xeab308 : 0xdc2626,
    metalness: 0.12,
    roughness: 0.84,
    clearcoat: 0,
    specularIntensity: 0.12,
    envMapIntensity: 0.04,
  });

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const amberMarkerMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef233c });
  const plateMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const gaugeGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const headlightHalos: THREE.Sprite[] = [];
  const taillightHalos: THREE.Sprite[] = [];

  const length = isBoxTruck ? 6.5 : isPickup ? 5.65 : isSuv ? 5.05 : 4.88;
  const width = isBoxTruck ? 2.42 : isPickup ? 2.26 : isSuv ? 2.2 : 2.04;
  const bodyH = isBoxTruck ? 0.86 : isPickup ? 0.82 : isSuv ? 0.84 : 0.64;
  const bodyY = isBoxTruck ? 0.86 : isPickup ? 0.82 : isSuv ? 0.74 : 0.6;
  const beltY = bodyY + bodyH / 2;

  // Ground contact shadow (stays flat on road outside bodyTiltGroup)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 1.15, length + 1.15),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  // Matte interior cabin materials
  const interiorDarkMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.0 });
  const seatLeatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x252934,
    roughness: 0.96,
    metalness: 0.0,
    clearcoat: 0,
    specularIntensity: 0.04,
    sheen: 0,
    envMapIntensity: 0.0,
  });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.0 });

  // Cabin layout dimensions per vehicle style
  const roofLen = isBoxTruck ? 1.56 : isPickup ? 1.62 : isSuv ? 2.75 : 1.72;
  const roofH = isBoxTruck ? 0.84 : isPickup ? 0.74 : isSuv ? 0.72 : 0.56;
  const roofY = beltY + roofH;
  const roofZ = isBoxTruck ? -2.02 : isPickup ? -0.35 : isSuv ? 0.35 : 0.22;
  const cabWidth = isBoxTruck ? width - 0.16 : width;
  const cabHalfW = cabWidth * 0.5 - 0.13;
  const driverSeatX = isBoxTruck ? -0.52 : -0.44;
  const driverSeatY = isBoxTruck ? 1.18 : isPickup ? 1.1 : isSuv ? 1.02 : 0.78;
  const driverSeatZ = isBoxTruck ? -2.06 : isPickup ? -0.42 : isSuv ? 0.08 : -0.02;

  if (isBoxTruck) {
    // Structural I-beam chassis rails under the box truck
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.26, length - 0.35), trimMat);
    frame.position.set(0, 0.54, 0.1);
    bodyTiltGroup.add(frame);

    // Sculpted beveled cab-over lower body with integrated wheel arch cutout
    const cabLower = new THREE.Mesh(vGeos.boxTruckCab, carPaint);
    cabLower.castShadow = true;
    cabLower.receiveShadow = true;
    bodyTiltGroup.add(cabLower);

    // Aerodynamic wind deflector fairing bridging cab roof to tall cargo box
    const fairing = new THREE.Mesh(vGeos.boxTruckFairing, cargoBoxMat);
    fairing.position.set(0, roofY + 0.02, roofZ + 0.32);
    fairing.castShadow = true;
    bodyTiltGroup.add(fairing);

    // Tall corrugated aluminum delivery cargo box behind cab with beveled aluminum corner extrusions
    const boxLen = 4.22;
    const boxH = 2.38;
    const boxZ = 1.08;
    const boxY = 0.76 + boxH / 2;
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, boxH - 0.04, boxLen - 0.04), cargoBoxMat);
    cargoBox.position.set(0, boxY, boxZ);
    cargoBox.castShadow = true;
    cargoBox.receiveShadow = true;
    bodyTiltGroup.add(cargoBox);

    // Brushed aluminum perimeter frame rails on cargo box
    for (const sy of [-1, 1]) {
      const topRailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, boxLen + 0.02), cargoRibMat);
      topRailL.position.set(-width / 2 + 0.02, boxY + sy * (boxH / 2 - 0.02), boxZ);
      const topRailR = topRailL.clone();
      topRailR.position.x = width / 2 - 0.02;
      bodyTiltGroup.add(topRailL, topRailR);
    }

    const stripeMat = new THREE.MeshPhysicalMaterial({
      color: paintColor,
      roughness: 0.88,
      metalness: 0.02,
      clearcoat: 0,
      specularIntensity: 0.08,
      envMapIntensity: 0.02,
    });
    for (const sx of [-1, 1]) {
      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, boxLen - 0.16), stripeMat);
      sideStripe.position.set(sx * (width / 2 + 0.005), boxY + 0.14, boxZ);
      bodyTiltGroup.add(sideStripe);

      const dotBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, boxLen - 0.14), taillightMat);
      dotBar.position.set(sx * (width / 2 + 0.01), 0.92, boxZ);
      bodyTiltGroup.add(dotBar);

      for (let r = -1.7; r <= 1.71; r += 0.56) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.032, boxH - 0.2, 0.048), cargoRibMat);
        rib.position.set(sx * (width / 2 + 0.005), boxY, boxZ + r);
        bodyTiltGroup.add(rib);
      }

      // Cylindrical polished aluminum diesel tank with mounting straps & mudflaps
      const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.94, 14), chromeMat);
      fuelTank.rotation.x = Math.PI / 2;
      fuelTank.position.set(sx * (width * 0.36), 0.56, -0.35);
      for (const stz of [-0.26, 0.26]) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 6, 14), trimMat);
        strap.position.set(sx * (width * 0.36), 0.56, -0.35 + stz);
        bodyTiltGroup.add(strap);
      }
      const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.04), trimMat);
      mudFlap.position.set(sx * (width * 0.36), 0.34, length * 0.35 + 0.48);
      bodyTiltGroup.add(fuelTank, mudFlap);
    }

    // Rear roll-up metal cargo door slats + chrome latch bar + ICC steel step bumper
    const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, boxH - 0.18, 0.05), cargoRibMat);
    rearFrame.position.set(0, boxY, boxZ + boxLen / 2 + 0.01);
    bodyTiltGroup.add(rearFrame);
    for (let ry = -0.84; ry <= 0.84; ry += 0.21) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, 0.022, 0.06), trimMat);
      slat.position.set(0, boxY + ry, boxZ + boxLen / 2 + 0.02);
      bodyTiltGroup.add(slat);
    }
    const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.06), chromeMat);
    doorHandle.position.set(0, 1.08, boxZ + boxLen / 2 + 0.04);
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.15, 0.34), trimMat);
    rearStep.position.set(0, 0.56, length / 2 + 0.06);
    bodyTiltGroup.add(doorHandle, rearStep);

    for (const mx of [-0.72, -0.24, 0.24, 0.72]) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.07), amberMarkerMat);
      marker.position.set(mx, boxY + boxH / 2 - 0.08, boxZ - boxLen / 2 - 0.02);
      bodyTiltGroup.add(marker);
    }
  } else if (isPickup) {
    // Sculpted beveled American crew-cab lower chassis with front wheel arch cutouts & crowned hood
    const cabChassis = new THREE.Mesh(vGeos.pickupCabChassis, carPaint);
    cabChassis.castShadow = true;
    cabChassis.receiveShadow = true;
    bodyTiltGroup.add(cabChassis);

    // Sculpted power-bulge hood scoop on pickup
    const hoodBulge = new THREE.Mesh(vGeos.hoodScoop, carPaint);
    hoodBulge.position.set(0, beltY + 0.01, -length / 2 + 1.02);
    hoodBulge.scale.set(1.22, 0.72, 1.35);
    bodyTiltGroup.add(hoodBulge);

    // Open Recessed Pickup Bed with sculpted side panels (real rear wheel-arch cutouts!)
    const bedLen = 2.08;
    const bedZ = length / 2 - bedLen / 2;
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.22, bedLen), bedLinerMat);
    bedFloor.position.set(0, bodyY - bodyH / 2 + 0.14, bedZ);
    bedFloor.castShadow = true;
    bedFloor.receiveShadow = true;
    bodyTiltGroup.add(bedFloor);

    for (const sx of [-1, 1]) {
      const bedWall = new THREE.Mesh(vGeos.pickupBedWall, carPaint);
      bedWall.position.set(sx * (width / 2 - 0.11), 0, 0);
      bedWall.castShadow = true;
      bedWall.receiveShadow = true;
      const bedRailCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, bedLen + 0.02), trimMat);
      bedRailCap.position.set(sx * (width / 2 - 0.1), beltY + 0.01, bedZ);
      // Tubular stainless side running boards with black step pads
      const stepTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.06, 10), chromeMat);
      stepTube.rotation.x = Math.PI / 2;
      stepTube.position.set(sx * (width / 2 + 0.06), 0.36, -0.32);
      const stepPad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 1.56), trimMat);
      stepPad.position.set(sx * (width / 2 + 0.06), 0.415, -0.32);
      bodyTiltGroup.add(bedWall, bedRailCap, stepTube, stepPad);
    }

    // Rear tailgate + black cap + chrome emblem handle + diamond-plate toolbox
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, bodyH * 0.94, 0.15), carPaint);
    tailgate.position.set(0, bodyY, length / 2 - 0.08);
    tailgate.castShadow = true;
    const gateCap = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.055, 0.18), trimMat);
    gateCap.position.set(0, beltY + 0.01, length / 2 - 0.08);
    const gateLatch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.045), chromeMat);
    gateLatch.position.set(0, beltY - 0.14, length / 2 + 0.01);
    const toolBox = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 0.44, 0.52), chromeMat);
    toolBox.position.set(0, bodyY + 0.06, bedZ - bedLen / 2 + 0.3);
    const toolBoxLid = new THREE.Mesh(new THREE.BoxGeometry(width - 0.36, 0.06, 0.56), cargoRibMat);
    toolBoxLid.position.set(0, bodyY + 0.29, bedZ - bedLen / 2 + 0.3);
    bodyTiltGroup.add(tailgate, gateCap, gateLatch, toolBox, toolBoxLid);
  } else {
    // Sculpted beveled Charger / APD Cruiser / Luxury SUV monocoque body with wheel arches & tumblehome!
    const bodyShell = new THREE.Mesh(isSuv ? vGeos.suvBody : vGeos.chargerBody, carPaint);
    bodyShell.castShadow = true;
    bodyShell.receiveShadow = true;
    bodyTiltGroup.add(bodyShell);

    // Lower front aero splitter chin + side rocker sill blades + rear diffuser fins
    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(width - 0.02, 0.055, 0.36), trimMat);
    frontSplitter.position.set(0, isSuv ? 0.31 : 0.23, -length / 2 + 0.06);
    bodyTiltGroup.add(frontSplitter);

    for (const sx of [-1, 1]) {
      const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, length * 0.46), trimMat);
      sideSkirt.position.set(sx * (width * 0.5 - 0.02), isSuv ? 0.32 : 0.25, 0);
      bodyTiltGroup.add(sideSkirt);
    }

    // Rear lower aero diffuser with 4 vertical strakes
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.12, 0.14), trimMat);
    diffuser.position.set(0, isSuv ? 0.33 : 0.26, length / 2 - 0.02);
    bodyTiltGroup.add(diffuser);
    for (const fx of [-0.42, -0.15, 0.15, 0.42]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.16), darkGrillMat);
      fin.position.set(fx, isSuv ? 0.32 : 0.25, length / 2 + 0.02);
      bodyTiltGroup.add(fin);
    }

    // Solid opaque underbody floor pan & dark cabin core bulkhead so you NEVER see through the car body or wheel wells!
    const underbodyPan = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.18, bodyH * 0.86, length - 0.32),
      interiorDarkMat
    );
    underbodyPan.position.set(0, bodyY - 0.04, 0);
    bodyTiltGroup.add(underbodyPan);

    // Two-tone matte black & white APD Interceptor livery with crisp POLICE door & hood decals (Reference Image 2!)
    if (isApd) {
      const policeDoorMat = new THREE.MeshStandardMaterial({
        map: getPoliceDoorDecalTex(),
        roughness: 0.86,
        metalness: 0.02,
        envMapIntensity: 0.04,
      });
      const sideWhite = new THREE.Mesh(new THREE.BoxGeometry(width - 0.01, bodyH * 0.82, 2.12), whiteDoorMat);
      sideWhite.position.set(0, bodyY + 0.01, 0.06);
      bodyTiltGroup.add(sideWhite);
      for (const sx of [-1, 1]) {
        const doorDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.04, bodyH * 0.78), policeDoorMat);
        doorDecal.position.set(sx * (width * 0.5 + 0.008), bodyY + 0.01, 0.06);
        doorDecal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyTiltGroup.add(doorDecal);
      }
      const hoodDecalMat = new THREE.MeshStandardMaterial({
        map: getPoliceHoodDecalTex(),
        transparent: true,
        roughness: 0.85,
        metalness: 0.0,
        depthWrite: false,
      });
      const hoodDecal = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.26, 1.52), hoodDecalMat);
      hoodDecal.rotation.x = -Math.PI / 2;
      hoodDecal.position.set(0, beltY + 0.032, -1.42);
      bodyTiltGroup.add(hoodDecal);
    }

    // Sculpted aerodynamic hood intake vents + optional twin matte racing stripes on Chargers / Cruisers (Reference Image 2!)
    if (!isSuv) {
      if (isApd) {
        for (const vx of [-0.36, 0.36]) {
          const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.38), darkGrillMat);
          hoodVent.position.set(vx, beltY + 0.024, -1.32);
          bodyTiltGroup.add(hoodVent);
        }
      } else {
        const scoop = new THREE.Mesh(vGeos.hoodScoop, trimMat);
        scoop.position.set(0, beltY + 0.012, -1.36);
        const scoopMouth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.04), darkGrillMat);
        scoopMouth.position.set(0, beltY + 0.06, -1.8);
        bodyTiltGroup.add(scoop, scoopMouth);

        // Twin widebody muscle racing stripes on light/bright Chargers (Reference Image 2 left!)
        const cTmp = new THREE.Color(paintColor);
        const lum = cTmp.r * 0.299 + cTmp.g * 0.587 + cTmp.b * 0.114;
        if (lum > 0.42 || hasGoldTrim) {
          const stripeMat = new THREE.MeshStandardMaterial({
            color: hasGoldTrim ? 0xd8b24c : lum > 0.65 ? 0x1d4ed8 : 0x14171f,
            roughness: 0.86,
            metalness: 0.04,
            envMapIntensity: 0.04,
          });
          for (const rx of [-0.21, 0.21]) {
            const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 1.62), stripeMat);
            hoodStripe.position.set(rx, beltY + 0.022, -1.48);
            const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, roofLen - 0.04), stripeMat);
            roofStripe.position.set(rx, roofY + 0.046, roofZ);
            const trunkStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.78), stripeMat);
            trunkStripe.position.set(rx, beltY + 0.022, length / 2 - 0.5);
            bodyTiltGroup.add(hoodStripe, roofStripe, trunkStripe);
          }
        }
      }
    } else {
      // Sculpted upper rear tailgate aero wing on SUV
      const suvWing = new THREE.Mesh(vGeos.suvRearSpoiler, trimMat);
      suvWing.position.set(0, roofY + 0.01, roofZ + roofLen / 2 + 0.08);
      bodyTiltGroup.add(suvWing);
    }

    // Crisp amber corner fender side-marker lights (Reference Image 2!)
    for (const sx of [-1, 1]) {
      const frontMarker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.16), amberMarkerMat);
      frontMarker.position.set(sx * (width * 0.5 + 0.008), bodyY - 0.04, -length * 0.42);
      const rearMarker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.16), taillightMat);
      rearMarker.position.set(sx * (width * 0.5 + 0.008), bodyY - 0.02, length * 0.41);
      bodyTiltGroup.add(frontMarker, rearMarker);
    }
  }

  // Sculpted Beveled Domed Roof Cap (Matte White roof on APD Police Interceptor & black contrast roof on bright SUVs!)
  const roofGeo = isBoxTruck
    ? vGeos.boxTruckRoof
    : isPickup
    ? vGeos.pickupRoof
    : isSuv
    ? vGeos.suvRoof
    : vGeos.chargerRoof;
  const roofMat = isApd ? whiteDoorMat : isSuv ? trimMat : carPaint;
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, roofY - 0.02, roofZ);
  roof.castShadow = true;
  bodyTiltGroup.add(roof);

  // Shark-fin roof antenna on Chargers, SUVs & Pickups
  if (!isBoxTruck) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 4), isApd ? trimMat : carPaint);
    fin.rotation.x = -0.35;
    fin.scale.set(0.55, 1, 1.8);
    fin.position.set(0, roofY + 0.09, roofZ + roofLen * 0.35);
    bodyTiltGroup.add(fin);
  }

  const headliner = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.34, 0.03, roofLen - 0.14), headlinerMat);
  headliner.position.set(0, roofY - 0.04, roofZ);
  bodyTiltGroup.add(headliner);

  // Sculpted Dashboard, Glowing Infotainment + Digital Gauge Cluster, Center Console & Shifter
  const dashZ = roofZ - roofLen * 0.42;
  const dash = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.34, 0.22, 0.48), interiorDarkMat);
  dash.position.set(0, beltY + 0.09, dashZ);
  const gaugeBinnacle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.14), interiorDarkMat);
  gaugeBinnacle.position.set(driverSeatX, beltY + 0.2, dashZ - 0.08);
  const gaugeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.065), gaugeGlowMat);
  gaugeScreen.position.set(driverSeatX, beltY + 0.2, dashZ - 0.005);
  const infoScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), gaugeGlowMat);
  infoScreen.position.set(0, beltY + 0.18, dashZ + 0.02);
  const centerConsole = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.2, Math.min(1.35, roofLen - 0.25)),
    interiorDarkMat
  );
  centerConsole.position.set(0, beltY + 0.02, roofZ - 0.06);
  const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 10), chromeMat);
  shifter.position.set(0, beltY + 0.16, dashZ + 0.38);
  const shiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), trimMat);
  shiftKnob.position.set(0, beltY + 0.24, dashZ + 0.38);

  // 3D Steering Column & 3-Spoke Sport Steering Wheel Pivot
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.28, 10), trimMat);
  steerCol.rotation.x = Math.PI * 0.38;
  steerCol.position.set(driverSeatX, beltY + 0.16, dashZ + 0.14);
  const steerWheelPivot = new THREE.Group();
  steerWheelPivot.position.set(driverSeatX, beltY + 0.21, dashZ + 0.26);
  steerWheelPivot.rotation.x = -0.35;
  const steerWheelMesh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 22), trimMat);
  const steerSpokeH = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.03, 0.02), chromeMat);
  const steerSpokeV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.02), chromeMat);
  steerSpokeV.position.set(0, -0.075, 0);
  const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.032, 12), interiorDarkMat);
  steerHub.rotation.x = Math.PI / 2;
  steerWheelPivot.add(steerWheelMesh, steerSpokeH, steerSpokeV, steerHub);

  const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.036), trimMat);
  rearMirror.position.set(0, roofY - 0.12, roofZ - roofLen * 0.45);
  bodyTiltGroup.add(
    dash,
    gaugeBinnacle,
    gaugeScreen,
    infoScreen,
    centerConsole,
    shifter,
    shiftKnob,
    steerCol,
    steerWheelPivot,
    rearMirror
  );

  // Sculpted Contoured Bucket Seats with Side Bolsters + Headrests
  for (const sx of [driverSeatX, -driverSeatX]) {
    const seatBack = new THREE.Mesh(vGeos.bucketSeatBack, seatLeatherMat);
    seatBack.position.set(sx, beltY + 0.18, roofZ + 0.12);
    seatBack.rotation.x = 0.16;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.15, 0.095), seatLeatherMat);
    headrest.position.set(sx, beltY + 0.46, roofZ + 0.17);
    bodyTiltGroup.add(seatBack, headrest);
  }
  if (!isBoxTruck) {
    const rearSeatBack = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.44, 0.36, 0.14), seatLeatherMat);
    rearSeatBack.position.set(0, beltY + 0.16, roofZ + roofLen * 0.42);
    rearSeatBack.rotation.x = 0.18;
    bodyTiltGroup.add(rearSeatBack);
    for (const rx of [-0.44, 0.44]) {
      const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.09), seatLeatherMat);
      rHead.position.set(rx, beltY + 0.37, roofZ + roofLen * 0.44);
      bodyTiltGroup.add(rHead);
    }
  }

  // Painted Roof Support Pillars (Angled A-pillars, gloss-black B-pillars, C-pillars) framing clear windows
  const wsLen = isBoxTruck ? 0.9 : isPickup ? 0.88 : isSuv ? 0.88 : 0.98;
  const wsAngle = isBoxTruck ? 0.28 : isPickup ? 0.56 : isSuv ? 0.62 : 0.88;
  const rearLen = isBoxTruck ? 0.86 : isPickup ? 0.76 : isSuv ? 0.72 : 0.94;
  const rearAngle = isBoxTruck ? 0.04 : isPickup ? 0.12 : isSuv ? 0.35 : 0.82;
  for (const sx of [-1, 1]) {
    const px = sx * (cabHalfW - 0.03);
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, wsLen + 0.04), carPaint);
    aPillar.position.set(px, beltY + roofH * 0.5, roofZ - roofLen / 2 - wsLen * (isBoxTruck ? 0.16 : 0.32));
    aPillar.rotation.x = -wsAngle;
    aPillar.castShadow = true;

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, roofH + 0.02, 0.13), trimMat);
    bPillar.position.set(px, beltY + roofH * 0.5, roofZ + (isBoxTruck ? 0.36 : 0.05));

    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, rearLen + 0.05), carPaint);
    cPillar.position.set(px, beltY + roofH * 0.5, roofZ + roofLen / 2 + (isTruck ? 0.05 : isSuv ? 0.18 : 0.3));
    cPillar.rotation.x = rearAngle;
    cPillar.castShadow = true;

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, roofLen + (isBoxTruck ? 0.18 : 0.52)), chromeMat);
    sill.position.set(px, beltY + 0.015, roofZ);
    bodyTiltGroup.add(aPillar, bPillar, cPillar, sill);

    const paneH = openSideWindows ? 0.055 : roofH - 0.08;
    const paneY = openSideWindows ? beltY + 0.055 : beltY + roofH * 0.5;
    const sidePane = new THREE.Mesh(
      new THREE.PlaneGeometry(roofLen + (isBoxTruck ? 0.08 : 0.28), paneH),
      glassMat
    );
    sidePane.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    sidePane.position.set(sx * (cabHalfW - 0.02), paneY, roofZ);
    bodyTiltGroup.add(sidePane);
  }

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.32, 0.028, wsLen), glassMat);
  windshield.position.set(0, beltY + roofH * 0.5, roofZ - roofLen / 2 - wsLen * (isBoxTruck ? 0.16 : 0.32));
  windshield.rotation.x = -wsAngle;
  bodyTiltGroup.add(windshield);

  if (isBoxTruck) {
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.24, roofH + 0.04, 0.08), carPaint);
    cabBack.position.set(0, beltY + roofH * 0.5, roofZ + roofLen / 2 + 0.02);
    bodyTiltGroup.add(cabBack);
  } else {
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(cabWidth - 0.36, 0.028, rearLen), glassMat);
    rearGlass.position.set(0, beltY + roofH * 0.5, roofZ + roofLen / 2 + (isPickup ? 0.05 : isSuv ? 0.18 : 0.3));
    rearGlass.rotation.x = rearAngle;
    bodyTiltGroup.add(rearGlass);
  }

  // Sculpted Aerodynamic Side-View Mirrors with Stems (Heavy Tow Mirrors on Trucks)
  const mirrorZ = isBoxTruck ? -length / 2 + 0.48 : isPickup ? -1.16 : -0.58;
  for (const sx of [-1, 1]) {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(isTruck ? 0.15 : 0.075, 0.04, 0.055), trimMat);
    stem.position.set(sx * (cabWidth / 2 + (isTruck ? 0.04 : 0.01)), beltY + 0.1, mirrorZ);
    if (isTruck) {
      const towMirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.09), trimMat);
      towMirror.position.set(sx * (cabWidth / 2 + 0.16), beltY + 0.16, mirrorZ);
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.2), chromeMat);
      mirrorGlass.position.set(sx * (cabWidth / 2 + 0.16), beltY + 0.16, mirrorZ + 0.048);
      bodyTiltGroup.add(stem, towMirror, mirrorGlass);
    } else {
      const housing = new THREE.Mesh(vGeos.sideMirror, carPaint);
      housing.position.set(sx * (cabWidth / 2 + 0.02), beltY + 0.13, mirrorZ);
      if (sx < 0) housing.scale.x = -1;
      bodyTiltGroup.add(stem, housing);
    }
  }

  // Style-specific roof racks, sculpted police lightbar + push bumper, airfoil spoilers & cab lights
  if (isSuv) {
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.075, 2.55), goldTrimMat);
      rail.position.set(sx * (width * 0.36), roofY + 0.07, roofZ);
      bodyTiltGroup.add(rail);
    }
    if (hasGoldTrim) {
      for (const rz of [-0.65, 0.15, 1.05]) {
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 0.05, 0.065), chromeMat);
        crossbar.position.set(0, roofY + 0.09, roofZ + rz * 0.85);
        bodyTiltGroup.add(crossbar);
      }
      for (const lx of [-0.42, 0, 0.42]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.11, 12), chromeMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(lx, roofY + 0.18, roofZ - 0.85);
        const podLens = new THREE.Mesh(new THREE.CircleGeometry(0.072, 12), headlightMat);
        podLens.rotation.y = Math.PI;
        podLens.position.set(lx, roofY + 0.18, roofZ - 0.908);
        bodyTiltGroup.add(pod, podLens);
      }
      for (const sx of [-1, 1]) {
        const stepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10), chromeMat);
        stepBar.rotation.x = Math.PI / 2;
        stepBar.position.set(sx * (width / 2 + 0.06), 0.34, 0.08);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.46), chromeMat);
        vent.position.set(sx * 0.66, bodyY + bodyH / 2 + 0.025, -1.42);
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.028, roofH - 0.04, 2.5), chromeMat);
        winFrame.position.set(sx * (width / 2 - 0.12), bodyY + bodyH / 2 + roofH * 0.48, roofZ);
        bodyTiltGroup.add(stepBar, vent, winFrame);
      }
      const bullTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, width * 0.82, 10), chromeMat);
      bullTop.rotation.z = Math.PI / 2;
      bullTop.position.set(0, bodyY + 0.28, -length / 2 - 0.19);
      const bullBot = bullTop.clone();
      bullBot.position.y = 0.44;
      bodyTiltGroup.add(bullTop, bullBot);
      for (const bx of [-0.74, -0.34, 0.34, 0.74]) {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.62, 0.085), chromeMat);
        upright.position.set(bx, bodyY + 0.01, -length / 2 - 0.18);
        bodyTiltGroup.add(upright);
      }
      const spareWheel = vGeos.getWheelSet(0.41, 0.26);
      const spare = new THREE.Mesh(spareWheel.tire, tireMat);
      spare.rotation.y = Math.PI / 2;
      spare.position.set(0, bodyY + 0.16, length / 2 + 0.17);
      const spareSpokes = new THREE.Mesh(spareWheel.spokes, chromeMat);
      spareSpokes.rotation.y = Math.PI / 2;
      spareSpokes.position.copy(spare.position);
      bodyTiltGroup.add(spare, spareSpokes);
    }
  } else if (isPickup) {
    for (const mx of [-0.46, 0, 0.46]) {
      const cabLight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.07), amberMarkerMat);
      cabLight.position.set(mx, roofY + 0.06, roofZ - roofLen / 2 + 0.12);
      bodyTiltGroup.add(cabLight);
    }
    // Tubular steel rear headache roll bar behind cab
    const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, width - 0.34, 10), trimMat);
    barTop.rotation.z = Math.PI / 2;
    barTop.position.set(0, roofY - 0.02, roofZ + roofLen / 2 + 0.18);
    bodyTiltGroup.add(barTop);
    for (const sx of [-1, 1]) {
      const barLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, roofH + 0.06, 10), trimMat);
      barLeg.position.set(sx * (width / 2 - 0.2), beltY + roofH * 0.48, roofZ + roofLen / 2 + 0.18);
      const barBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 8), trimMat);
      barBrace.rotation.x = 0.65;
      barBrace.position.set(sx * (width / 2 - 0.2), beltY + 0.26, roofZ + roofLen / 2 + 0.46);
      bodyTiltGroup.add(barLeg, barBrace);
    }
  } else if (isApd) {
    // Sleek sculpted aerodynamic LED police lightbar + tubular steel PIT push-bumper!
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.05, 0.22), trimMat);
    barBase.position.set(0, roofY + 0.06, 0.05);
    const barRedMat = new THREE.MeshBasicMaterial({ color: 0x6b141d });
    const barRed = new THREE.Mesh(vGeos.lightbarPod, barRedMat);
    barRed.position.set(-0.31, roofY + 0.075, 0.05);
    const barBlueMat = new THREE.MeshBasicMaterial({ color: 0x162b5c });
    const barBlue = new THREE.Mesh(vGeos.lightbarPod, barBlueMat);
    barBlue.position.set(0.31, roofY + 0.075, 0.05);
    const centerPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.22), chromeMat);
    centerPod.position.set(0, roofY + 0.11, 0.05);
    bodyTiltGroup.add(barBase, barRed, barBlue, centerPod);

    let strobeRed: THREE.Sprite | null = null;
    let strobeBlue: THREE.Sprite | null = null;
    if (glowHaloTex) {
      strobeRed = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowHaloTex,
          color: 0xff2233,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      strobeRed.position.set(-0.34, roofY + 0.17, 0.05);
      strobeRed.scale.set(2.9, 2.9, 1);
      strobeRed.raycast = () => {};

      strobeBlue = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowHaloTex,
          color: 0x3b82f6,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      strobeBlue.position.set(0.34, roofY + 0.17, 0.05);
      strobeBlue.scale.set(2.9, 2.9, 1);
      strobeBlue.raycast = () => {};
      bodyTiltGroup.add(strobeRed, strobeBlue);
    }

    group.userData.apdLightbar = {
      redMat: barRedMat,
      blueMat: barBlueMat,
      strobeRed,
      strobeBlue,
    };

    // Heavy-duty wide wrap-around tubular steel police PIT push bumper (Reference Image 2!)
    for (const bx of [-0.48, 0.48]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.62, 0.16), trimMat);
      upright.position.set(bx, bodyY + 0.04, -length / 2 - 0.17);
      bodyTiltGroup.add(upright);
    }
    for (const cy of [bodyY - 0.14, bodyY + 0.18]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.12, 10), trimMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, cy, -length / 2 - 0.19);
      bodyTiltGroup.add(bar);
    }
    // Wrap-around headlamp brush-guard wings on Police Interceptor
    for (const sx of [-1, 1]) {
      const wingBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8), trimMat);
      wingBar.rotation.z = Math.PI / 2;
      wingBar.rotation.y = sx * -0.24;
      wingBar.position.set(sx * 0.72, bodyY + 0.12, -length / 2 - 0.12);
      bodyTiltGroup.add(wingBar);
    }
  } else if (!isBoxTruck) {
    // Sleek matte-black decklid lip spoiler on Widebody Muscle Charger (Reference Image 2!)
    const spoiler = new THREE.Mesh(vGeos.chargerSpoiler, trimMat);
    spoiler.position.set(0, beltY + 0.095, length / 2 - 0.18);
    for (const sx of [-0.58, 0.58]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.14), trimMat);
      strut.position.set(sx, beltY + 0.055, length / 2 - 0.18);
      strut.rotation.x = 0.18;
      bodyTiltGroup.add(strut);
    }
    bodyTiltGroup.add(spoiler);
  }

  // Side door panel seams, sculpted chrome door handles & front wipers
  for (const sx of [-1, 1]) {
    const seamB = new THREE.Mesh(new THREE.BoxGeometry(0.015, bodyH * 0.8, 0.02), darkGrillMat);
    seamB.position.set(sx * (cabWidth / 2 - 0.01), bodyY, isBoxTruck ? roofZ + 0.36 : roofZ - 0.08);
    const handleF = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.036, 0.16), chromeMat);
    handleF.position.set(sx * (cabWidth / 2 - 0.005), bodyY + 0.14, roofZ - 0.34);
    bodyTiltGroup.add(seamB, handleF);
    if (!isBoxTruck) {
      const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.036, 0.16), chromeMat);
      handleR.position.set(sx * (cabWidth / 2 - 0.005), bodyY + 0.14, roofZ + 0.42);
      bodyTiltGroup.add(handleR);
    }
  }
  for (const wx of [-0.36, 0.24]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.022), trimMat);
    wiper.position.set(wx, beltY + 0.06, roofZ - roofLen / 2 - wsLen * (isBoxTruck ? 0.28 : 0.56));
    wiper.rotation.y = 0.22;
    bodyTiltGroup.add(wiper);
  }

  // Contoured Wrap-Around Bumpers, Recessed Multi-Slatted Mesh Grille, License Plates & Quad Exhausts
  const bumperMat = isPickup ? chromeMat : trimMat;
  const bumperGeo = isBoxTruck
    ? vGeos.boxTruckBumper
    : isPickup
    ? vGeos.pickupBumper
    : isSuv
    ? vGeos.suvBumper
    : vGeos.chargerBumper;
  const frontBumper = new THREE.Mesh(bumperGeo, bumperMat);
  frontBumper.position.set(0, isTruck ? 0.46 : 0.35, -length / 2 + 0.02);
  const rearBumper = new THREE.Mesh(bumperGeo, bumperMat);
  rearBumper.rotation.y = Math.PI;
  rearBumper.position.set(0, isTruck ? 0.48 : 0.35, length / 2 - 0.02);

  // Recessed honeycomb/slatted dark grille + chrome surround bars + lower air dam intake
  const grilleW = cabWidth * (isTruck ? 0.6 : 0.52);
  const grilleH = isTruck ? 0.34 : 0.21;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(grilleW, grilleH, 0.07), darkGrillMat);
  grille.position.set(0, bodyY + 0.03, -length / 2 + 0.005);
  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(grilleW * 0.92, 0.11, 0.07), darkGrillMat);
  lowerDam.position.set(0, isTruck ? 0.48 : 0.36, -length / 2 - 0.045);
  const grilleBar = new THREE.Mesh(
    new THREE.BoxGeometry(grilleW * 0.96, isTruck ? 0.048 : 0.032, 0.09),
    chromeMat
  );
  grilleBar.position.set(0, bodyY + 0.04, -length / 2 - 0.015);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.035), plateMat);
  rearPlate.position.set(0, isBoxTruck ? 0.68 : bodyY - 0.03, length / 2 + 0.035);
  bodyTiltGroup.add(frontBumper, rearBumper, grille, lowerDam, grilleBar, rearPlate);

  if (isPickup || isSuv) {
    const grilleBar2 = new THREE.Mesh(new THREE.BoxGeometry(grilleW * 0.96, 0.042, 0.09), chromeMat);
    grilleBar2.position.set(0, bodyY + 0.13, -length / 2 - 0.015);
    bodyTiltGroup.add(grilleBar2);
  }

  // Iconic Charger full-width LED racetrack taillight bar with dark bezel
  if (!isSuv && !isTruck) {
    const tailBezel = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.16, 0.055), darkGrillMat);
    tailBezel.position.set(0, bodyY + 0.13, length / 2 + 0.005);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.83, 0.095, 0.065), taillightMat);
    tailBar.position.set(0, bodyY + 0.13, length / 2 + 0.018);
    bodyTiltGroup.add(tailBezel, tailBar);
  }

  // Multi-element Projector LED Headlamps + Signature C-Shaped DRL Bars + Fog Lights + Quad Exhaust Tips
  const hlY = isBoxTruck ? bodyY - 0.06 : bodyY + 0.085;
  const tlY = isBoxTruck ? 0.72 : bodyY + 0.14;
  for (const sx of [-1, 1]) {
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.48, isTruck ? 0.22 : 0.165, 0.06), darkGrillMat);
    hlHousing.position.set(sx * (cabWidth * 0.34), hlY, -length / 2 + 0.01);
    // Dual twin round muscle halo headlamps on Chargers & Police Interceptors (Reference Image 2!)
    const projector = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), headlightMat);
    projector.rotation.x = Math.PI / 2;
    projector.position.set(sx * (cabWidth * 0.31), hlY, -length / 2 - 0.015);
    if (!isSuv && !isTruck) {
      const innerHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 14), drlMat);
      innerHalo.rotation.x = Math.PI / 2;
      innerHalo.position.set(sx * (cabWidth * 0.23), hlY, -length / 2 - 0.015);
      bodyTiltGroup.add(innerHalo);
    }
    const drlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.055), drlMat);
    drlStrip.position.set(sx * (cabWidth * 0.33), hlY - (isTruck ? 0.08 : 0.055), -length / 2 - 0.012);
    const amberTurn = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.065), amberMarkerMat);
    amberTurn.position.set(sx * (cabWidth * 0.43), hlY, -length / 2 - 0.005);
    // Lower bumper LED fog lamp
    const fogLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 10), drlMat);
    fogLamp.rotation.x = Math.PI / 2;
    fogLamp.position.set(sx * (cabWidth * 0.36), isTruck ? 0.46 : 0.35, -length / 2 - 0.085);
    bodyTiltGroup.add(hlHousing, projector, drlStrip, amberTurn, fogLamp);

    if (glowHaloTex) {
      const hlHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowHaloTex,
          color: 0xfff0cc,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      hlHalo.position.set(sx * (cabWidth * 0.33), hlY, -length / 2 - 0.11);
      hlHalo.scale.set(0.72, 0.48, 1);
      hlHalo.raycast = () => {};
      headlightHalos.push(hlHalo);
      bodyTiltGroup.add(hlHalo);

      const tlHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowHaloTex,
          color: 0xff2233,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      tlHalo.position.set(sx * (width * 0.37), tlY, length / 2 + 0.1);
      tlHalo.scale.set(0.62, 0.42, 1);
      tlHalo.raycast = () => {};
      taillightHalos.push(tlHalo);
      bodyTiltGroup.add(tlHalo);
    }

    if (isSuv || isTruck) {
      const tlHousing = new THREE.Mesh(
        new THREE.BoxGeometry(isBoxTruck ? 0.36 : 0.3, isBoxTruck ? 0.16 : 0.35, 0.06),
        darkGrillMat
      );
      tlHousing.position.set(sx * (width * 0.38), tlY, length / 2 + 0.005);
      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(isBoxTruck ? 0.31 : 0.24, isBoxTruck ? 0.11 : 0.29, 0.075),
        taillightMat
      );
      tl.position.set(sx * (width * 0.38), tlY, length / 2 + 0.018);
      bodyTiltGroup.add(tlHousing, tl);
    }

    // Dual / Quad rolled stainless exhaust tips with hollow dark inner bore!
    const tipOffsets = !isTruck && !isApd ? [0.54, 0.68] : [0.58];
    for (const tx of tipOffsets) {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.18, 12), chromeMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(sx * tx, isTruck ? 0.34 : 0.27, length / 2 + 0.08);
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.044, 10), darkGrillMat);
      bore.position.set(sx * tx, isTruck ? 0.34 : 0.27, length / 2 + 0.172);
      bodyTiltGroup.add(exhaust, bore);
    }
  }

  // 4 High-Detail Articulated Wheels (LatheGeometry Radial Tires + Deep-Dish Concave 5-Split Y-Spoke Rims + Rotors & Brembo Calipers!)
  const wheelR = isBoxTruck ? 0.48 : isPickup ? 0.47 : isSuv ? 0.43 : 0.37;
  const tireW = isBoxTruck ? 0.36 : isPickup ? 0.34 : 0.3;
  const wheelSet = vGeos.getWheelSet(wheelR, tireW);

  const frontAxleZ = isBoxTruck ? -length * 0.34 : -length * 0.31;
  const rearAxleZ = isBoxTruck ? length * 0.3 : length * 0.31;
  const trackHalfW = (isBoxTruck ? cabWidth : width) / 2 - 0.04;

  const wheelDefs: { x: number; z: number; isFront: boolean }[] = [
    { x: -trackHalfW, z: frontAxleZ, isFront: true },
    { x: trackHalfW, z: frontAxleZ, isFront: true },
    { x: -trackHalfW, z: rearAxleZ, isFront: false },
    { x: trackHalfW, z: rearAxleZ, isFront: false },
  ];

  const frontWheelPivots: THREE.Group[] = [];
  const wheelSpinGroups: THREE.Group[] = [];
  const spokeMat = isApd || isBoxTruck ? gunmetalRimMat : chromeMat;

  for (const wd of wheelDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelR, wd.z);
    group.add(pivot);
    if (wd.isFront) {
      frontWheelPivots.push(pivot);
    }

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheelSpinGroups.push(spinGroup);

    const tire = new THREE.Mesh(wheelSet.tire, tireMat);
    tire.castShadow = true;
    spinGroup.add(tire);

    const rimBarrel = new THREE.Mesh(wheelSet.rimBarrel, darkGrillMat);
    const rimLip = new THREE.Mesh(wheelSet.rimLip, chromeMat);
    const spokes = new THREE.Mesh(wheelSet.spokes, spokeMat);
    const hub = new THREE.Mesh(wheelSet.hub, chromeMat);
    spinGroup.add(rimBarrel, rimLip, spokes, hub);

    // Widebody sculpted overfender flare + opaque inner wheel-well liner (blocks seeing daylight through wheel arches!)
    if (!isBoxTruck) {
      const arch = new THREE.Mesh(wheelSet.fenderFlare, hasGoldTrim ? chromeMat : trimMat);
      arch.position.set(wd.x + Math.sign(wd.x) * 0.048, wheelR + 0.015, wd.z);
      arch.scale.set(1.22, 1.04, 1.04);
      const wheelWellBack = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelR + 0.06, wheelR + 0.06, tireW + 0.14, 12, 1, false, 0, Math.PI),
        interiorDarkMat
      );
      wheelWellBack.rotation.z = Math.PI / 2;
      wheelWellBack.rotation.x = -Math.PI / 2;
      wheelWellBack.position.set(wd.x - Math.sign(wd.x) * 0.06, wheelR + 0.01, wd.z);
      bodyTiltGroup.add(arch, wheelWellBack);
    }

    // Ventilated brushed-steel brake disc + bright red Brembo brake caliper (including Police Interceptors like Reference Image 2!)
    if (!isBoxTruck) {
      const rotor = new THREE.Mesh(wheelSet.rotor, rotorSteelMat);
      pivot.add(rotor);
      const caliper = new THREE.Mesh(wheelSet.caliper, caliperMat);
      caliper.rotation.x = wd.isFront ? 0.15 : Math.PI - 0.15;
      pivot.add(caliper);
    }
  }

  // Saints Row 2 Signature Neon Underglow Tube Kit + Additive Wet-Street Reflection Pool
  if (underglowColor !== undefined) {
    const neonTubeMat = new THREE.MeshBasicMaterial({ color: underglowColor });
    for (const sx of [-1, 1]) {
      const sideTube = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, length * 0.68), neonTubeMat);
      sideTube.position.set(sx * (width / 2 - 0.09), 0.24, 0);
      bodyTiltGroup.add(sideTube);
    }
    const frontTube = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.04, 0.055), neonTubeMat);
    frontTube.position.set(0, 0.24, -length / 2 + 0.16);
    const rearTube = frontTube.clone();
    rearTube.position.z = length / 2 - 0.16;
    bodyTiltGroup.add(frontTube, rearTube);

    if (glowHaloTex) {
      const underglowPool = new THREE.Mesh(
        new THREE.PlaneGeometry(width + 1.5, length + 1.25),
        new THREE.MeshBasicMaterial({
          map: glowHaloTex,
          color: underglowColor,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        })
      );
      underglowPool.rotation.x = -Math.PI / 2;
      underglowPool.position.y = 0.056;
      underglowPool.raycast = () => {};
      group.add(underglowPool);

      const underglowCore = new THREE.Mesh(
        new THREE.PlaneGeometry(width + 0.55, length + 0.35),
        new THREE.MeshBasicMaterial({
          map: glowHaloTex,
          color: underglowColor,
          transparent: true,
          opacity: 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        })
      );
      underglowCore.rotation.x = -Math.PI / 2;
      underglowCore.position.y = 0.072;
      underglowCore.raycast = () => {};
      group.add(underglowCore);
    }
  }

  const vehicleRig: VehicleRig = {
    bodyTiltGroup,
    frontWheelPivots,
    wheelSpinGroups,
    steerWheel: steerWheelPivot,
    brakeLightMat: taillightMat,
    headlightMat,
    headlightHalos,
    taillightHalos,
    roofY: isBoxTruck ? 3.16 : roofY,
    length,
    width,
    wheelRadius: wheelR,
    driverSeatX,
    driverSeatY,
    driverSeatZ,
  };
  group.userData.vehicleRig = vehicleRig;

  return group;
}

export interface DriveByShooterRig {
  root: THREE.Group;
  leanPivot: THREE.Group;
  aimPivot: THREE.Group;
  weaponRig: WeaponRig;
  side: -1 | 1;
  baseX: number;
  baseY: number;
  baseZ: number;
  setPose: (leanOut: number, aimYawLocal: number, aimPitch: number, recoilKick: number) => void;
}

/**
 * Builds a realistic sculpted visible driver seated behind the steering wheel inside a vehicle cabin.
 */
export function buildVehicleDriver(
  faction: FactionId,
  variantIndex: number,
  styleOrIsSuv: boolean | VehicleStyle
): THREE.Group {
  const style: VehicleStyle =
    typeof styleOrIsSuv === 'boolean' ? (styleOrIsSuv ? 'suv' : 'charger') : styleOrIsSuv;
  const driver = new THREE.Group();
  const isApd = faction === 'apd';
  const isCiv = faction === 'civilian';
  const gang = !isApd && !isCiv ? GANGS[faction] : null;
  const skinColor = SKIN_TONES[variantIndex % SKIN_TONES.length];
  const shirtColor = isApd
    ? 0x162138
    : isCiv
    ? [0x2a2f38, 0x4b5563, 0x5c3c2e, 0x374151, 0x7c2d12][variantIndex % 5]
    : gang!.primaryColor;

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.74,
    metalness: 0.0,
    sheen: 0.12,
    sheenRoughness: 0.86,
    envMapIntensity: 0.22,
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getCharacterFaceTexture({
      skinHex: skinColor,
      hairHex: 0x141210,
      isFemale: false,
      facialHair: variantIndex % 2 === 0 ? 'stubble' : 'goatee',
    }),
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.12,
    sheenRoughness: 0.86,
    envMapIntensity: 0.22,
  });
  const garmentMat = new THREE.MeshPhysicalMaterial({
    color: shirtColor,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.88,
    envMapIntensity: 0.18,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.9, envMapIntensity: 0.2 });
  const shadesMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0e14,
    metalness: 0.25,
    roughness: 0.26,
    clearcoat: 0.3,
    envMapIntensity: 0.45,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0c23c,
    metalness: 0.8,
    roughness: 0.34,
    clearcoat: 0.15,
    envMapIntensity: 0.65,
  });

  const seatX = style === 'box_truck' ? -0.52 : -0.44;
  const seatBaseY =
    style === 'box_truck' ? 1.18 : style === 'pickup' ? 1.1 : style === 'suv' ? 1.02 : 0.78;
  const seatZ =
    style === 'box_truck' ? -2.06 : style === 'pickup' ? -0.42 : style === 'suv' ? 0.08 : -0.02;
  driver.position.set(seatX, seatBaseY, seatZ);

  // Anatomical sculpted torso & neck (CHAR_GEOS)
  const torso = new THREE.Mesh(CHAR_GEOS.torsoMale, garmentMat);
  torso.scale.set(0.84, 0.82, 0.82);
  torso.position.set(0, 0.02, 0.04);
  const neck = new THREE.Mesh(CHAR_GEOS.neck, skinMat);
  neck.scale.setScalar(0.86);
  neck.position.set(0, 0.43, 0.02);

  // Sculpted anatomical head looking forward (-Z)
  const head = new THREE.Mesh(CHAR_GEOS.headMale, faceMat);
  head.scale.setScalar(0.84);
  head.position.set(0, 0.49, 0.01);
  head.rotation.y = Math.PI; // align face forward (-Z)

  // Fitted cap crown + curved brim (CHAR_GEOS.capBrim)
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    isApd ? garmentMat : darkMat
  );
  cap.position.set(0, 0.625, 0.015);
  driver.add(torso, neck, head, cap);

  if (isApd || !isCiv) {
    const brim = new THREE.Mesh(CHAR_GEOS.capBrim, isApd ? darkMat : garmentMat);
    brim.scale.setScalar(0.84);
    brim.position.set(0, 0.615, -0.02);
    driver.add(brim);
  }

  if (!isCiv) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.04, 0.036), shadesMat);
    shades.position.set(0, 0.6, -0.095);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 18), goldMat);
    chain.rotation.x = 0.45;
    chain.position.set(0, 0.39, -0.075);
    driver.add(shades, chain);
  }

  // Sculpted anatomical arms reaching naturally onto steering wheel
  for (const side of [-1, 1]) {
    const upperArm = new THREE.Mesh(CHAR_GEOS.upperArmSleeved, garmentMat);
    upperArm.scale.setScalar(0.84);
    upperArm.position.set(side * 0.2, 0.42, 0.0);
    upperArm.rotation.x = 1.1;
    upperArm.rotation.z = side * 0.14;
    const foreArm = new THREE.Mesh(CHAR_GEOS.forearmBare, skinMat);
    foreArm.scale.setScalar(0.84);
    foreArm.position.set(side * 0.18, 0.31, -0.18);
    foreArm.rotation.x = 1.48;
    foreArm.rotation.z = -side * 0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skinMat);
    hand.position.set(side * 0.14, 0.29, -0.37);
    driver.add(upperArm, foreArm, hand);
  }

  return driver;
}

/**
 * Builds an articulated sculpted gang drive-by shooter seated inside a car who smoothly leans OUT the
 * rolled-down side window holding a real 3D weapon (Glock 19 Switch / Micro Draco) to shoot!
 */
export function buildDriveByShooter(
  faction: GangId,
  side: -1 | 1,
  isSuv: boolean,
  weaponId: WeaponId,
  variantIndex: number,
  woodGrainTex?: THREE.Texture,
  metalNormalTex?: THREE.Texture,
  glowHaloTex?: THREE.Texture
): DriveByShooterRig {
  const gang = GANGS[faction];
  const root = new THREE.Group();
  const baseX = side * 0.44;
  const baseY = isSuv ? 1.02 : 0.78;
  const baseZ = side > 0 ? (isSuv ? 0.08 : -0.02) : (isSuv ? 0.92 : 0.68);
  root.position.set(baseX, baseY, baseZ);

  const skinColor = SKIN_TONES[(variantIndex + 2) % SKIN_TONES.length];
  const skinMat = new THREE.MeshPhysicalMaterial({ color: skinColor, roughness: 0.74, metalness: 0.0, sheen: 0.12, envMapIntensity: 0.22 });
  const hoodieMat = new THREE.MeshPhysicalMaterial({
    color: gang.primaryColor,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.88,
    envMapIntensity: 0.18,
  });
  const maskMat = new THREE.MeshPhysicalMaterial({ color: 0x111318, roughness: 0.95, sheen: 0.14, envMapIntensity: 0.18 });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0c23c,
    metalness: 0.8,
    roughness: 0.34,
    clearcoat: 0.15,
    envMapIntensity: 0.65,
  });

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  // Sculpted anatomical hoodie torso + Cuban link chain + draped hood cowl
  const torso = new THREE.Mesh(CHAR_GEOS.torsoMaleMuscular, hoodieMat);
  torso.scale.set(0.86, 0.84, 0.84);
  torso.position.set(0, 0.04, 0);
  torso.castShadow = true;
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 18), goldMat);
  chain.rotation.x = 0.45;
  chain.position.set(0, 0.36, -0.095);
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.04, 8, 16), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2;
  hoodCollar.position.set(0, 0.46, 0.02);

  const aimPivot = new THREE.Group();
  aimPivot.position.set(0, 0.44, 0);
  leanPivot.add(torso, chain, hoodCollar, aimPivot);

  // Sculpted masked shooter head (CHAR_GEOS.headMale wrapped in shiesty ski mask + eye slit + gang bandana)
  const head = new THREE.Mesh(CHAR_GEOS.headMale, maskMat);
  head.scale.setScalar(0.86);
  head.position.set(0, 0.03, 0);
  head.rotation.y = Math.PI;
  head.castShadow = true;
  const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.038, 0.036), skinMat);
  eyeSlit.position.set(0, 0.16, -0.096);
  const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.12, 0.052, 14), hoodieMat);
  bandana.position.set(0, 0.21, 0);
  aimPivot.add(head, eyeSlit, bandana);

  // Sculpted shooting & bracing arms holding real 3D weapon forward (-Z in aimPivot space)
  const rightUpper = new THREE.Mesh(CHAR_GEOS.upperArmSleeved, hoodieMat);
  rightUpper.scale.setScalar(0.84);
  rightUpper.position.set(0.21, 0.02, -0.02);
  rightUpper.rotation.x = Math.PI * 0.46;
  const rightFore = new THREE.Mesh(CHAR_GEOS.forearmBare, skinMat);
  rightFore.scale.setScalar(0.84);
  rightFore.position.set(0.18, -0.01, -0.22);
  rightFore.rotation.x = Math.PI * 0.48;
  const leftUpper = new THREE.Mesh(CHAR_GEOS.upperArmSleeved, hoodieMat);
  leftUpper.scale.setScalar(0.84);
  leftUpper.position.set(-0.2, 0.0, -0.02);
  leftUpper.rotation.x = Math.PI * 0.42;
  leftUpper.rotation.z = -0.22;
  const leftFore = new THREE.Mesh(CHAR_GEOS.forearmBare, skinMat);
  leftFore.scale.setScalar(0.84);
  leftFore.position.set(-0.12, -0.03, -0.22);
  leftFore.rotation.x = Math.PI * 0.48;
  leftFore.rotation.z = -0.32;
  aimPivot.add(rightUpper, rightFore, leftUpper, leftFore);

  const weaponRig = buildWeaponModel(
    weaponId,
    woodGrainTex,
    faction,
    metalNormalTex,
    glowHaloTex,
    undefined,
    false
  );
  weaponRig.group.position.set(0.12, -0.01, -0.44);
  weaponRig.group.scale.setScalar(1.05);
  aimPivot.add(weaponRig.group);

  const setPose = (leanOut: number, aimYawLocal: number, aimPitch: number, recoilKick: number) => {
    const t = THREE.MathUtils.clamp(leanOut, 0, 1);
    leanPivot.position.set(side * (0.58 * t), 0.2 * t, 0);
    leanPivot.rotation.z = -side * (0.26 * t);
    const restYaw = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    aimPivot.rotation.y = THREE.MathUtils.lerp(0, aimYawLocal, t) * 0.85 + restYaw * (1 - t) * 0.15;
    aimPivot.rotation.x = THREE.MathUtils.clamp(aimPitch, -0.35, 0.35) * t + recoilKick * 0.35;
    weaponRig.group.position.z = -0.44 + recoilKick * 0.08;
  };
  setPose(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);

  return {
    root,
    leanPivot,
    aimPivot,
    weaponRig,
    side,
    baseX,
    baseY,
    baseZ,
    setPose,
  };
}

// Cached sculpted geometries for repeated urban street fixtures & aircraft (zero per-spawn allocs)
interface CityPropGeoCache {
  poleBase: THREE.LatheGeometry;
  armPos: THREE.TubeGeometry;
  armNeg: THREE.TubeGeometry;
  cobraHead: THREE.ExtrudeGeometry;
  hydrantBarrel: THREE.LatheGeometry;
  hydrantChain: THREE.TubeGeometry;
  trainHull: THREE.ExtrudeGeometry;
  trainRoof: THREE.ExtrudeGeometry;
  trainNose: THREE.ExtrudeGeometry;
  heliFuselage: THREE.ExtrudeGeometry;
  heliCanopy: THREE.ExtrudeGeometry;
  heliCowling: THREE.ExtrudeGeometry;
  heliTailFin: THREE.ExtrudeGeometry;
  heliSkid: THREE.TubeGeometry;
  heliBlade: THREE.ExtrudeGeometry;
  bmxSaddle: THREE.ExtrudeGeometry;
}

let _cityPropGeos: CityPropGeoCache | null = null;

function getCityPropGeos(): CityPropGeoCache {
  if (_cityPropGeos) return _cityPropGeos;

  // 1. Cast-iron fluted municipal lamp pedestal base
  const poleBasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.31, 0.09),
    new THREE.Vector2(0.26, 0.14),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.21, 0.65),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.145, 0.86),
    new THREE.Vector2(0.138, 0.94),
  ];
  const poleBase = new THREE.LatheGeometry(poleBasePts, 10);

  // 2. Curved gooseneck mast arms (+X and -X)
  const makeArm = (dir: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 7.18, 0),
      new THREE.Vector3(dir * 0.42, 7.62, 0),
      new THREE.Vector3(dir * 1.15, 7.78, 0),
      new THREE.Vector3(dir * 1.78, 7.64, 0),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.048, 8, false);
  };
  const armPos = makeArm(1);
  const armNeg = makeArm(-1);

  // 3. Streamlined cobra-head luminaire housing (side profile in XY, extruded Z)
  const cobraShape = new THREE.Shape();
  cobraShape.moveTo(-0.32, 0.0);
  cobraShape.lineTo(0.3, -0.02);
  cobraShape.quadraticCurveTo(0.38, 0.03, 0.32, 0.12);
  cobraShape.quadraticCurveTo(0.06, 0.21, -0.26, 0.11);
  cobraShape.quadraticCurveTo(-0.35, 0.06, -0.32, 0.0);
  const cobraHead = new THREE.ExtrudeGeometry(cobraShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 10,
  });
  cobraHead.translate(0, 0, -0.14);

  // 4. Seamless Mueller cast-iron Fire Hydrant Lathe profile
  const hydPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.23, 0.0),
    new THREE.Vector2(0.23, 0.065),
    new THREE.Vector2(0.185, 0.085),
    new THREE.Vector2(0.168, 0.16),
    new THREE.Vector2(0.155, 0.34),
    new THREE.Vector2(0.152, 0.66),
    new THREE.Vector2(0.195, 0.7),
    new THREE.Vector2(0.198, 0.75),
    new THREE.Vector2(0.162, 0.775),
    new THREE.Vector2(0.145, 0.85),
    new THREE.Vector2(0.085, 0.9),
    new THREE.Vector2(0.045, 0.915),
    new THREE.Vector2(0.0, 0.915),
  ];
  const hydrantBarrel = new THREE.LatheGeometry(hydPts, 16);

  // Drooping cap security chain
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.52, 0.24),
    new THREE.Vector3(0.11, 0.42, 0.2),
    new THREE.Vector3(0.22, 0.46, 0.09),
    new THREE.Vector3(0.23, 0.56, 0.0),
  ]);
  const hydrantChain = new THREE.TubeGeometry(chainCurve, 10, 0.008, 5, false);

  // 5. Sleek beveled stainless MARTA / Stilwater El-Train cross-section (extruded along Z)
  const carLen = 8.4;
  const hullProfile = new THREE.Shape();
  hullProfile.moveTo(-1.26, 0.25);
  hullProfile.lineTo(1.26, 0.25);
  hullProfile.lineTo(1.42, 0.65);
  hullProfile.lineTo(1.42, 2.38);
  hullProfile.quadraticCurveTo(1.38, 2.98, 1.06, 3.1);
  hullProfile.lineTo(-1.06, 3.1);
  hullProfile.quadraticCurveTo(-1.38, 2.98, -1.42, 2.38);
  hullProfile.lineTo(-1.42, 0.65);
  hullProfile.closePath();
  const trainHull = new THREE.ExtrudeGeometry(hullProfile, {
    depth: carLen - 0.16,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 8,
  });
  trainHull.translate(0, 0, -(carLen - 0.16) / 2);

  // Curved rooftop shroud
  const roofProfile = new THREE.Shape();
  roofProfile.moveTo(-1.12, 3.06);
  roofProfile.quadraticCurveTo(0, 3.3, 1.12, 3.06);
  roofProfile.lineTo(1.06, 3.0);
  roofProfile.lineTo(-1.06, 3.0);
  roofProfile.closePath();
  const trainRoof = new THREE.ExtrudeGeometry(roofProfile, {
    depth: carLen - 0.3,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  trainRoof.translate(0, 0, -(carLen - 0.3) / 2);

  // Sloped aerodynamic lead cab nose (profile in YZ mapped via XY + rotateY(-PI/2))
  const noseProfile = new THREE.Shape();
  noseProfile.moveTo(0.0, 0.35);
  noseProfile.lineTo(0.72, 0.42);
  noseProfile.quadraticCurveTo(0.92, 0.72, 0.84, 1.25);
  noseProfile.lineTo(0.32, 2.86);
  noseProfile.quadraticCurveTo(0.12, 3.08, 0.0, 3.08);
  noseProfile.closePath();
  const trainNose = new THREE.ExtrudeGeometry(noseProfile, {
    depth: 2.52,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 8,
  });
  trainNose.translate(0, 0, -1.26);
  trainNose.rotateY(Math.PI / 2); // +x_2d -> -Z (lead car front is -Z!)

  // 6. Sleek sculpted Eurocopter / Bell 407 APD Helicopter fuselage (x_2d -> +Z via rotateY(-PI/2))
  const heliShape = new THREE.Shape();
  heliShape.moveTo(-2.25, 0.06);
  heliShape.quadraticCurveTo(-1.25, -0.58, 0.25, -0.66);
  heliShape.lineTo(2.15, -0.6);
  heliShape.quadraticCurveTo(3.22, -0.5, 3.68, -0.1);
  heliShape.quadraticCurveTo(3.84, 0.12, 3.45, 0.36);
  heliShape.quadraticCurveTo(2.55, 0.88, 1.38, 1.06);
  heliShape.lineTo(-1.32, 1.04);
  heliShape.quadraticCurveTo(-1.95, 0.92, -2.28, 0.56);
  heliShape.closePath();
  const heliFuselage = new THREE.ExtrudeGeometry(heliShape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.16,
    bevelSegments: 3,
    curveSegments: 14,
  });
  heliFuselage.translate(0, 0, -0.88);
  heliFuselage.rotateY(-Math.PI / 2);

  // Wrap-around aerodynamic bubble cockpit canopy (x_2d -> +Z)
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(1.22, 0.16);
  canopyShape.lineTo(3.48, 0.02);
  canopyShape.quadraticCurveTo(3.54, 0.26, 3.24, 0.44);
  canopyShape.quadraticCurveTo(2.42, 0.92, 1.34, 1.04);
  canopyShape.closePath();
  const heliCanopy = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.88,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 12,
  });
  heliCanopy.translate(0, 0, -0.94);
  heliCanopy.rotateY(-Math.PI / 2);

  // Twin-turbine rooftop engine cowling fairing
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-2.05, 0.96);
  cowlShape.lineTo(1.22, 0.98);
  cowlShape.quadraticCurveTo(1.06, 1.48, 0.45, 1.62);
  cowlShape.lineTo(-1.28, 1.56);
  cowlShape.quadraticCurveTo(-1.88, 1.44, -2.05, 0.96);
  const heliCowling = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 1.04,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 10,
  });
  heliCowling.translate(0, 0, -0.52);
  heliCowling.rotateY(-Math.PI / 2);

  // Swept vertical tail fin (ventral & dorsal swept stabilizer)
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.78, -0.62);
  finShape.lineTo(0.28, -0.45);
  finShape.lineTo(0.68, 0.25);
  finShape.lineTo(-0.18, 1.58);
  finShape.lineTo(-0.88, 1.58);
  finShape.lineTo(-0.52, 0.15);
  finShape.closePath();
  const heliTailFin = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  heliTailFin.translate(0, 0, -0.06);
  heliTailFin.rotateY(-Math.PI / 2);

  // Curved landing skid with upturned ski toe (+Z forward)
  const skidCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.16, -2.05),
    new THREE.Vector3(0, -1.16, 0.35),
    new THREE.Vector3(0, -1.16, 2.35),
    new THREE.Vector3(0, -1.04, 2.86),
    new THREE.Vector3(0, -0.78, 3.16),
  ]);
  const heliSkid = new THREE.TubeGeometry(skidCurve, 18, 0.072, 8, false);

  // Tapered aerodynamic rotor blade (along X from 0 to 5.45)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.32, -0.15);
  bladeShape.lineTo(5.38, -0.11);
  bladeShape.quadraticCurveTo(5.52, 0.0, 5.38, 0.11);
  bladeShape.lineTo(0.32, 0.17);
  bladeShape.closePath();
  const heliBlade = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  heliBlade.translate(0, 0, -0.016);
  heliBlade.rotateX(Math.PI / 2);

  // Contoured BMX pivotal saddle (side profile -> extruded X)
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.12, 0.015);
  seatShape.quadraticCurveTo(-0.08, 0.052, -0.02, 0.036);
  seatShape.lineTo(0.115, 0.024);
  seatShape.quadraticCurveTo(0.125, 0.008, 0.1, 0.0);
  seatShape.lineTo(-0.1, 0.0);
  seatShape.closePath();
  const bmxSaddle = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.086,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  bmxSaddle.translate(0, 0, -0.043);
  bmxSaddle.rotateY(-Math.PI / 2);

  _cityPropGeos = {
    poleBase,
    armPos,
    armNeg,
    cobraHead,
    hydrantBarrel,
    hydrantChain,
    trainHull,
    trainRoof,
    trainNose,
    heliFuselage,
    heliCanopy,
    heliCowling,
    heliTailFin,
    heliSkid,
    heliBlade,
    bmxSaddle,
  };
  return _cityPropGeos;
}

/**
 * Builds a multi-part sculpted urban gooseneck cobra-head streetlight with warm glowing sodium lamp + volumetric additive halo.
 */
export function buildStreetlight(
  x: number,
  z: number,
  armDirX: number,
  glowHaloTex?: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  const pGeos = getCityPropGeos();

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x262c34,
    metalness: 0.45,
    roughness: 0.68,
    envMapIntensity: 0.28,
  });
  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    metalness: 0.42,
    roughness: 0.74,
    envMapIntensity: 0.25,
  });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xf9d896 });

  // Sculpted cast-iron fluted pedestal base + anchor bolts
  const base = new THREE.Mesh(pGeos.poleBase, castIronMat);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Tapered galvanized steel mast + mounting collar + finial cap
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.132, 7.1, 12), poleMat);
  pole.position.y = 4.38;
  pole.castShadow = true;
  g.add(pole);

  const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), castIronMat);
  topCap.position.y = 7.93;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.24, 10), castIronMat);
  collar.position.y = 7.22;
  g.add(topCap, collar);

  // Curved gooseneck mast arm + diagonal truss brace
  const arm = new THREE.Mesh(armDirX >= 0 ? pGeos.armPos : pGeos.armNeg, poleMat);
  arm.castShadow = true;
  g.add(arm);

  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 6), poleMat);
  brace.position.set(armDirX * 0.42, 7.22, 0);
  brace.rotation.z = armDirX * -0.96;
  g.add(brace);

  // Streamlined cobra-head luminaire housing + photocell sensor + recessed diffuser lens
  const lampHousing = new THREE.Mesh(pGeos.cobraHead, poleMat);
  lampHousing.position.set(armDirX * 1.94, 7.52, 0);
  if (armDirX < 0) lampHousing.rotation.y = Math.PI;
  lampHousing.castShadow = true;
  g.add(lampHousing);

  const photocell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.07, 8), castIronMat);
  photocell.position.set(armDirX * 1.82, 7.72, 0);
  g.add(photocell);

  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.055, 12), lensMat);
  bulb.scale.set(1.45, 1.0, 0.78);
  bulb.position.set(armDirX * 1.98, 7.49, 0);
  g.add(bulb);

  if (glowHaloTex) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowHaloTex,
        color: 0xffb858,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    halo.position.set(armDirX * 1.98, 7.36, 0);
    halo.scale.set(2.25, 2.25, 1);
    halo.name = 'streetLightHalo';
    halo.raycast = () => {};
    g.add(halo);
  }

  // Subtle volumetric sodium-vapor downward light cone (shown softly at dusk/midnight)
  const coneGeo = new THREE.ConeGeometry(2.65, 7.25, 12, 1, true);
  coneGeo.translate(0, -3.625, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffbe68,
    transparent: true,
    opacity: 0.028,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(armDirX * 1.98, 7.42, 0);
  cone.name = 'streetLightCone';
  cone.raycast = () => {};
  g.add(cone);

  return g;
}

/**
 * Builds a realistic Atlanta intersection Traffic Signal Mast Arm with visors, Red/Amber/Green lenses & active glow halo.
 */
export function buildTrafficSignal(
  x: number,
  z: number,
  rotY: number,
  greenActive: boolean,
  glowHaloTex?: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  g.rotation.y = rotY;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x333942,
    metalness: 0.55,
    roughness: 0.48,
  });
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xd99b1e,
    roughness: 0.55,
    metalness: 0.25,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.7,
  });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.8, 10), steelMat);
  mast.position.y = 3.4;
  mast.castShadow = true;
  g.add(mast);

  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 7.2, 8), steelMat);
  crossArm.rotation.z = Math.PI / 2;
  crossArm.position.set(3.4, 6.45, 0);
  g.add(crossArm);

  for (const hx of [2.6, 5.4]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.08, 0.36), boxMat);
    housing.position.set(hx, 5.85, 0);
    g.add(housing);

    for (const vy of [6.28, 5.95, 5.62]) {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.18), visorMat);
      visor.position.set(hx, vy, 0.26);
      g.add(visor);
    }

    const redLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10),
      new THREE.MeshBasicMaterial({ color: greenActive ? 0x381212 : 0xff2a2a })
    );
    redLens.position.set(hx, 6.18, 0.19);
    const amberLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10),
      new THREE.MeshBasicMaterial({ color: 0x3d2e0c })
    );
    amberLens.position.set(hx, 5.85, 0.19);
    const greenLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10),
      new THREE.MeshBasicMaterial({ color: greenActive ? 0x22c55e : 0x12331f })
    );
    greenLens.position.set(hx, 5.52, 0.19);
    g.add(redLens, amberLens, greenLens);

    if (glowHaloTex) {
      const activeHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowHaloTex,
          color: greenActive ? 0x22c55e : 0xff2a2a,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      activeHalo.position.set(hx, greenActive ? 5.52 : 6.18, 0.26);
      activeHalo.scale.set(0.72, 0.72, 1);
      activeHalo.raycast = () => {};
      g.add(activeHalo);
    }
  }

  return g;
}

/**
 * Builds a weathered safety-yellow 3-nozzle municipal cast-iron Fire Hydrant with sculpted Lathe profile, flange bolts & cap chains.
 */
export function buildFireHydrant(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  const pGeos = getCityPropGeos();

  const yellowIron = new THREE.MeshStandardMaterial({
    color: 0xdca71c,
    metalness: 0.12,
    roughness: 0.76,
    envMapIntensity: 0.24,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    metalness: 0.45,
    roughness: 0.66,
    envMapIntensity: 0.26,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    metalness: 0.52,
    roughness: 0.64,
    envMapIntensity: 0.3,
  });

  // Seamless LatheGeometry cast-iron barrel, flanges & domed bonnet
  const body = new THREE.Mesh(pGeos.hydrantBarrel, yellowIron);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Top operating pentagon valve nut
  const topNut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.085, 5), capMat);
  topNut.position.y = 0.955;
  g.add(topNut);

  // Bonnet & base perimeter flange hex bolts (6 lugs each)
  const boltGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.024, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const upperBolt = new THREE.Mesh(boltGeo, capMat);
    upperBolt.position.set(Math.cos(a) * 0.175, 0.76, Math.sin(a) * 0.175);
    const lowerBolt = new THREE.Mesh(boltGeo, capMat);
    lowerBolt.position.set(Math.cos(a) * 0.2, 0.072, Math.sin(a) * 0.2);
    g.add(upperBolt, lowerBolt);
  }

  // Side 2.5" hose nozzles + stepped hex caps + operating lugs
  const sideNozzles = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.44, 12), yellowIron);
  sideNozzles.rotation.z = Math.PI / 2;
  sideNozzles.position.y = 0.57;
  g.add(sideNozzles);

  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.048, 6), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx * 0.23, 0.57, 0);
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.032, 5), capMat);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(sx * 0.262, 0.57, 0);
    g.add(cap, lug);
  }

  // Front 4.5" steamer port + hex cap + drooping steel security chains
  const frontPort = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.094, 0.19, 14), yellowIron);
  frontPort.rotation.x = Math.PI / 2;
  frontPort.position.set(0, 0.52, 0.135);
  const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.05, 6), capMat);
  frontCap.rotation.x = Math.PI / 2;
  frontCap.position.set(0, 0.52, 0.235);
  const frontLug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.034, 5), capMat);
  frontLug.rotation.x = Math.PI / 2;
  frontLug.position.set(0, 0.52, 0.27);
  const chainR = new THREE.Mesh(pGeos.hydrantChain, chainMat);
  const chainL = new THREE.Mesh(pGeos.hydrantChain, chainMat);
  chainL.scale.x = -1;
  g.add(frontPort, frontCap, frontLug, chainR, chainL);

  return g;
}

/**
 * Builds a wooden Georgia neighborhood utility pole with crossarm, ceramic insulators & transformer drum.
 */
export function buildUtilityPole(
  x: number,
  z: number,
  withTransformer = false,
  barkTex?: THREE.Texture,
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodPoleMat = new THREE.MeshStandardMaterial({
    color: barkTex ? 0x6f5b49 : 0x3f3023,
    map: barkTex || null,
    roughness: 0.92,
    metalness: 0.04,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x565d66,
    metalness: 0.65,
    roughness: 0.45,
  });
  const insulatorMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a6e,
    roughness: 0.22,
    metalness: 0.15,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.195, 10.6, 8), woodPoleMat);
  pole.position.y = 5.3;
  pole.castShadow = true;
  g.add(pole);

  // Dual Atlanta wooden power cross-arms with angled steel support braces & ceramic insulators
  for (const [cy, armW] of [[9.85, 2.75], [8.85, 2.25]] as [number, number][]) {
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.16, 0.16), woodPoleMat);
    crossArm.position.y = cy;
    crossArm.castShadow = true;
    g.add(crossArm);

    for (const dir of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.85, 0.045), metalMat);
      brace.position.set(dir * 0.36, cy - 0.36, 0.08);
      brace.rotation.z = dir * 0.72;
      g.add(brace);

      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 6), insulatorMat);
      ins.position.set(dir * (armW * 0.42), cy + 0.15, 0);
      g.add(ins);
    }
  }

  if (withTransformer) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.96, 10), metalMat);
    drum.position.set(0.38, 7.6, 0);
    drum.castShadow = true;
    g.add(drum);
  }
  return g;
}

/**
 * Builds an organic lush Atlanta shade oak/maple tree with flared root trunk, spreading limbs,
 * and rich multi-tone green leafy foliage clusters casting crisp shadows over residential streets.
 */
const _sharedFoliageMats: THREE.MeshStandardMaterial[] = [
  new THREE.MeshStandardMaterial({ color: 0x1d3518, roughness: 0.9, metalness: 0.01 }),
  new THREE.MeshStandardMaterial({ color: 0x2b4d21, roughness: 0.86, metalness: 0.01 }),
  new THREE.MeshStandardMaterial({ color: 0x3d672b, roughness: 0.82, metalness: 0.01 }),
  new THREE.MeshStandardMaterial({ color: 0x527a36, roughness: 0.84, metalness: 0.01 }),
];

export function getSharedFoliageMaterials(): THREE.MeshStandardMaterial[] {
  return _sharedFoliageMats;
}

export function buildUrbanTree(
  seed: number,
  barkTex?: THREE.Texture,
  barkNormalTex?: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: barkTex ? 0x8b7563 : 0x453528,
    map: barkTex || null,
    normalMap: barkNormalTex || null,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.94,
    metalness: 0.02,
  });

  // Shared lush Atlanta deciduous foliage greens (frosted dynamically in Snow weather!)
  const leafMatDeep = _sharedFoliageMats[0];
  const leafMatMid = _sharedFoliageMats[1];
  const leafMatSun = _sharedFoliageMats[2];
  const leafMatWarm = _sharedFoliageMats[3];

  const h = 3.5 + (seed % 4) * 0.46;
  const leanX = (((seed * 17) % 11) - 5) * 0.018;
  const leanZ = (((seed * 23) % 11) - 5) * 0.018;

  // Flared root collar + lower trunk + slightly kinked upper trunk
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 0.72, 9), trunkMat);
  rootFlare.position.y = 0.36;
  rootFlare.castShadow = true;
  rootFlare.receiveShadow = true;
  g.add(rootFlare);

  const lowerTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.3, h * 0.58, 9), trunkMat);
  lowerTrunk.position.set(leanX * 2, h * 0.29 + 0.45, leanZ * 2);
  lowerTrunk.rotation.set(leanZ, 0, -leanX);
  lowerTrunk.castShadow = true;
  g.add(lowerTrunk);

  const upperTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, h * 0.48, 8), trunkMat);
  upperTrunk.position.set(leanX * 4.2, h * 0.78 + 0.3, leanZ * 4.2);
  upperTrunk.rotation.set(-leanZ * 0.7, 0, leanX * 0.8);
  upperTrunk.castShadow = true;
  g.add(upperTrunk);

  // 5 organic spreading main limbs + secondary upper twigs
  const limbs: [number, number, number, number, number, number][] = [
    [0.62, h + 0.15, 0.35, 0.35, -0.62, 1.9],
    [-0.58, h + 0.08, -0.32, -0.32, 0.65, 1.85],
    [0.18, h + 0.22, -0.58, -0.58, -0.18, 1.75],
    [-0.25, h + 0.18, 0.56, 0.56, 0.28, 1.7],
    [0.42, h + 0.62, -0.22, -0.25, -0.42, 1.45],
  ];
  for (const [lx, ly, lz, rx, rz, len] of limbs) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.125, len, 6), trunkMat);
    b.position.set(lx, ly, lz);
    b.rotation.set(rx, 0, rz);
    b.castShadow = true;
    g.add(b);
  }

  // 14 irregular asymmetric leaf clusters forming airy, natural silhouette breaks
  const clusters: [number, number, number, number, number, number, number, number][] = [
    [0.05, h + 1.95, 0.08, 1.72, 1.18, 0.78, 1.12, 2],
    [1.45, h + 0.95, 0.78, 1.42, 1.24, 0.72, 1.0, 1],
    [-1.38, h + 1.02, -0.66, 1.46, 1.18, 0.76, 1.14, 2],
    [0.32, h + 0.88, -1.35, 1.34, 1.08, 0.74, 1.24, 0],
    [-0.45, h + 2.42, 0.42, 1.3, 1.14, 0.7, 1.08, 3],
    [1.12, h + 1.78, -0.82, 1.28, 1.22, 0.74, 0.98, 2],
    [-1.16, h + 1.54, 0.98, 1.24, 1.08, 0.72, 1.18, 1],
    [1.82, h + 1.32, -0.14, 1.08, 1.18, 0.68, 0.96, 3],
    [-1.72, h + 1.38, 0.2, 1.1, 1.14, 0.7, 1.0, 0],
    [0.62, h + 1.42, 1.45, 1.16, 1.1, 0.68, 1.2, 2],
    [-0.2, h + 1.58, -1.52, 1.08, 1.16, 0.7, 0.96, 1],
    [0.88, h + 2.32, 0.48, 1.04, 1.14, 0.66, 1.08, 3],
    [-0.84, h + 2.08, -0.62, 1.0, 1.08, 0.68, 1.16, 1],
    [0.0, h + 1.05, 0.14, 1.28, 1.22, 0.62, 1.2, 0],
  ];

  const leafGeo = new THREE.DodecahedronGeometry(1, 1);
  clusters.forEach(([cx, cy, cz, r, sx, sy, sz, tone], idx) => {
    const mat =
      tone === 3 ? leafMatWarm : tone === 2 ? leafMatSun : tone === 1 ? leafMatMid : leafMatDeep;
    const blob = new THREE.Mesh(leafGeo, mat);
    blob.scale.set(r * sx, r * sy, r * sz);
    blob.rotation.set(
      ((seed + idx * 3) % 7) * 0.35,
      ((seed + idx * 5) % 9) * 0.42,
      ((seed + idx * 2) % 5) * 0.25
    );
    blob.position.set(cx, cy, cz);
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  });

  return g;
}

/**
 * Authentic Atlanta Suburban Trenches Vinyl/Clapboard Siding Gable House (1-story or 2-story)
 * with extruded triangular gable roof prism, overhanging dark shingle eaves, dark-trimmed windows,
 * concrete front steps, and side-yard clearance matching the Atlanta Trenches gameplay corridor.
 */
export function buildSidingGableHouse(opts: {
  x: number;
  z: number;
  rotY: number;
  sidingTex: THREE.Texture;
  sidingNormal: THREE.Texture;
  sidingTint: number;
  stories?: 1 | 2;
  width?: number;
  depth?: number;
}): { group: THREE.Group; w: number; h: number; d: number } {
  const g = new THREE.Group();
  g.position.set(opts.x, 0.16, opts.z);
  g.rotation.y = opts.rotY;

  const stories = opts.stories ?? 2;
  const w = opts.width ?? 10.6;
  const d = opts.depth ?? 11.4;
  const wallH = stories === 2 ? 6.4 : 3.7;
  const ridgeH = stories === 2 ? 2.85 : 2.35;

  const sidingMat = new THREE.MeshStandardMaterial({
    map: opts.sidingTex,
    normalMap: opts.sidingNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: opts.sidingTint,
    roughness: 0.86,
    metalness: 0.03,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe4e7eb, roughness: 0.78 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.68, metalness: 0.22 });
  const shingleMat = new THREE.MeshStandardMaterial({ color: 0x282b31, roughness: 0.94, metalness: 0.04 });
  const foundationMat = new THREE.MeshStandardMaterial({ color: 0x6f737a, roughness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x182330,
    roughness: 0.12,
    metalness: 0.62,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  // Concrete foundation skirt
  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.56, d + 0.18), foundationMat);
  found.position.y = 0.28;
  found.receiveShadow = true;
  g.add(found);

  // Main clapboard siding house body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), sidingMat);
  body.position.y = 0.56 + wallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Vertical corner vinyl trim boards
  for (const [cx, cz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH + 0.04, 0.18), trimMat);
    corner.position.set(cx, 0.56 + wallH / 2, cz);
    g.add(corner);
  }

  // Solid triangular gable attic prism (faces street on +Z / -Z, zero hollow gaps!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w / 2, 0);
  gableShape.lineTo(w / 2, 0);
  gableShape.lineTo(0, ridgeH);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
  gableGeo.translate(0, 0, -d / 2);
  const gableMesh = new THREE.Mesh(gableGeo, sidingMat);
  gableMesh.position.y = 0.56 + wallH;
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Overhanging pitched dark asphalt shingle roof slopes
  const slopeLen = Math.hypot(w / 2 + 0.55, ridgeH + 0.15);
  const slopeAngle = Math.atan2(ridgeH, w / 2);
  const roofY = 0.56 + wallH + ridgeH / 2 + 0.06;
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, d + 1.0), shingleMat);
  roofL.position.set(-(w / 4 + 0.12), roofY, 0);
  roofL.rotation.z = slopeAngle;
  roofL.castShadow = true;
  roofL.receiveShadow = true;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, d + 1.0), shingleMat);
  roofR.position.set(w / 4 + 0.12, roofY, 0);
  roofR.rotation.z = -slopeAngle;
  roofR.castShadow = true;
  roofR.receiveShadow = true;
  g.add(roofL, roofR);

  // Front concrete stoop, porch roof canopy & dark front door (+Z street-facing facade)
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.56, 2.2), foundationMat);
  stoop.position.set(0, 0.28, d / 2 + 1.05);
  stoop.receiveShadow = true;
  const porchCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 2.35), shingleMat);
  porchCanopy.position.set(0, 3.25, d / 2 + 1.05);
  porchCanopy.rotation.x = 0.14;
  porchCanopy.castShadow = true;
  for (const px of [-1.55, 1.55]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 0.14), trimMat);
    post.position.set(px, 1.88, d / 2 + 1.98);
    post.castShadow = true;
    g.add(post);
  }
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 0.14), trimMat);
  doorFrame.position.set(0, 1.72, d / 2 + 0.03);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.15, 0.16), darkTrimMat);
  door.position.set(0, 1.68, d / 2 + 0.05);
  g.add(stoop, porchCanopy, doorFrame, door);

  // Recessed dark-framed windows on front (+Z), back (-Z) & side walls
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.62, 0.12), trimMat);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.42, 0.14), darkTrimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.3, 0.16), glassMat);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.18), trimMat);
    wg.add(frame, sash, pane, mullH);
    g.add(wg);
  };

  // Front windows
  for (const wx of [-w * 0.31, w * 0.31]) {
    addWindow(wx, 2.15, d / 2 + 0.04, 0);
    if (stories === 2) addWindow(wx, 5.15, d / 2 + 0.04, 0);
  }
  if (stories === 2) {
    addWindow(0, 5.15, d / 2 + 0.04, 0);
  }
  // Side-yard windows (visible when diving between houses!)
  for (const side of [-1, 1]) {
    for (const wz of [-d * 0.24, d * 0.24]) {
      addWindow(side * (w / 2 + 0.04), 2.15, wz, side * (Math.PI / 2));
      if (stories === 2) addWindow(side * (w / 2 + 0.04), 5.15, wz, side * (Math.PI / 2));
    }
  }

  return { group: g, w, h: 0.56 + wallH + ridgeH, d };
}

/**
 * Iconic Atlanta Trenches Black Wrought-Iron Picket Fence Run (1.22m tall — shootable over AND dive-vaultable!).
 */
export function buildWroughtIronFenceRun(opts: {
  length: number;
  height?: number;
  withGateGap?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 1.22;
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x15181d,
    metalness: 0.78,
    roughness: 0.38,
  });

  const postGeo = new THREE.BoxGeometry(0.085, h + 0.08, 0.085);
  const picketGeo = new THREE.BoxGeometry(0.026, h - 0.06, 0.026);
  const railGeo = new THREE.BoxGeometry(1, 0.04, 0.04);

  const half = opts.length / 2;
  const gapHalf = opts.withGateGap ? 1.15 : -1;

  // Fence posts every ~3.2m + end posts
  const postStep = 3.2;
  const postXs: number[] = [-half, half];
  for (let x = -half + postStep; x < half - 0.8; x += postStep) {
    if (opts.withGateGap && Math.abs(x) < gapHalf + 0.25) continue;
    postXs.push(x);
  }
  if (opts.withGateGap) {
    postXs.push(-gapHalf, gapHalf);
  }
  for (const px of postXs) {
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(px, (h + 0.08) / 2, 0);
    post.castShadow = true;
    g.add(post);
  }

  // Horizontal top & bottom rails (split around gate gap if present)
  const segments: [number, number][] = opts.withGateGap
    ? [[-half, -gapHalf], [gapHalf, half]]
    : [[-half, half]];

  for (const [x0, x1] of segments) {
    const segLen = x1 - x0;
    if (segLen <= 0.2) continue;
    const cx = (x0 + x1) / 2;
    for (const ry of [0.18, h - 0.14]) {
      const rail = new THREE.Mesh(railGeo, ironMat);
      rail.scale.set(segLen, 1, 1);
      rail.position.set(cx, ry, 0);
      rail.castShadow = true;
      g.add(rail);
    }
    const picketSpacing = 0.24;
    for (let px = x0 + 0.16; px <= x1 - 0.14; px += picketSpacing) {
      const p = new THREE.Mesh(picketGeo, ironMat);
      p.position.set(px, h / 2 + 0.02, 0);
      p.castShadow = true;
      g.add(p);
    }
  }

  return g;
}

/**
 * Dense Lush Dark-Green Leafy Bush / Hedge Cluster for front-yard cover behind wrought-iron fences
 * and side-yard hiding spots between Atlanta houses (walk-through & crouch concealment!).
 */
export function buildLushBushCluster(opts: {
  seed: number;
  width?: number;
  depth?: number;
  height?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 3.6;
  const d = opts.depth ?? 2.2;
  const h = opts.height ?? 1.45;
  const seed = opts.seed;

  const matDeep = _sharedFoliageMats[0];
  const matMid = _sharedFoliageMats[1];
  const matLeaf = _sharedFoliageMats[2];
  const leafGeo = new THREE.DodecahedronGeometry(1, 1);

  const count = Math.max(7, Math.min(18, Math.round((w * d) * 1.45)));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const rx = (t - 0.5) * w * 0.86 + Math.sin(seed * 3.1 + i * 2.7) * 0.24;
    const rz = Math.cos(seed * 1.9 + i * 3.3) * (d * 0.34);
    const rad = 0.56 + ((seed + i * 7) % 5) * 0.11;
    const sy = (0.62 + ((seed + i * 3) % 4) * 0.14) * (h / 1.35);
    const mat = i % 3 === 0 ? matDeep : i % 3 === 1 ? matMid : matLeaf;
    const puff = new THREE.Mesh(leafGeo, mat);
    puff.position.set(rx, rad * sy * 0.72, rz);
    puff.scale.set(rad * 1.15, rad * sy, rad * 1.08);
    puff.rotation.set((i * 0.7) % 3, (seed + i * 1.3) % 6, (i * 0.5) % 2);
    puff.castShadow = true;
    puff.receiveShadow = true;
    puff.raycast = () => {}; // Bullets & camera raycasts slice smoothly through leafy bushes!
    g.add(puff);
  }
  return g;
}

/**
 * Builds an Atlanta MARTA-style glass & steel Bus Stop shelter with slatted bench & backlit ad poster.
 */
export function buildBusStop(
  x: number,
  z: number,
  rotY: number,
  adTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  g.rotation.y = rotY;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    metalness: 0.78,
    roughness: 0.36,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8fb8d6,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.32,
    clearcoat: 1.0,
  });
  const benchWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4b32,
    roughness: 0.78,
  });

  // 4 Vertical posts + cantilevered roof
  for (const [px, pz] of [[-1.9, -0.7], [1.9, -0.7], [-1.9, 0.7], [1.9, 0.7]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.45, 0.09), frameMat);
    post.position.set(px, 1.225, pz);
    post.castShadow = true;
    g.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.85), frameMat);
  roof.position.set(0, 2.48, 0.1);
  roof.rotation.x = 0.05;
  roof.castShadow = true;
  g.add(roof);

  // Back glass wall
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.65, 2.05, 0.05), glassMat);
  backGlass.position.set(0, 1.25, -0.7);
  g.add(backGlass);

  // Illuminated Ad Box on right side wall
  const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 1.32), frameMat);
  adBox.position.set(1.9, 1.22, 0);
  const adPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 1.76),
    new THREE.MeshBasicMaterial({ map: adTex })
  );
  adPoster.rotation.y = Math.PI / 2;
  adPoster.position.set(2.0, 1.22, 0);
  const adPosterInner = adPoster.clone();
  adPosterInner.rotation.y = -Math.PI / 2;
  adPosterInner.position.x = 1.8;
  g.add(adBox, adPoster, adPosterInner);

  // Slatted Wooden Transit Bench
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.52), benchWoodMat);
  seat.position.set(-0.35, 0.52, -0.32);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.44), frameMat);
  legL.position.set(-1.35, 0.25, -0.32);
  const legR = legL.clone();
  legR.position.x = 0.65;
  g.add(seat, legL, legR);

  return g;
}

/**
 * Builds a green Atlanta Municipal Street Sign Post with perpendicular street blades.
 */
export function buildStreetSignPost(
  x: number,
  z: number,
  bladeTexA: THREE.Texture,
  bladeTexB: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    metalness: 0.75,
    roughness: 0.42,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.6, 8), poleMat);
  pole.position.y = 1.8;
  pole.castShadow = true;
  g.add(pole);

  const bladeA = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.28, 0.04),
    new THREE.MeshStandardMaterial({ map: bladeTexA, roughness: 0.45 })
  );
  bladeA.position.set(0, 3.45, 0);
  const bladeB = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.28, 1.35),
    new THREE.MeshStandardMaterial({ map: bladeTexB, roughness: 0.45 })
  );
  bladeB.position.set(0, 3.16, 0);
  g.add(bladeA, bladeB);

  return g;
}

/**
 * Builds an urban dark-steel street trash receptacle for sidewalk realism.
 */
export function buildTrashCan(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  const steel = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    metalness: 0.65,
    roughness: 0.55,
  });
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.88, 10), steel);
  bin.position.y = 0.44;
  bin.castShadow = true;
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
    steel
  );
  hood.position.y = 0.86;
  g.add(bin, hood);
  return g;
}

/**
 * Classic timber-barrel Atlanta rooftop water tank on steel trestle legs for authentic urban roof silhouettes.
 */
export function buildRooftopWaterTower(woodTex?: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x262a31, metalness: 0.72, roughness: 0.48 });
  const timber = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xa38268 : 0x5c4431,
    map: woodTex || null,
    roughness: 0.88,
  });
  for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), steel);
    leg.position.set(lx, 1.1, lz);
    g.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.14, 12), steel);
  deck.position.y = 2.2;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.26, 2.35, 14), timber);
  barrel.position.y = 3.42;
  barrel.castShadow = true;
  const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.95, 14), steel);
  coneRoof.position.y = 5.05;
  for (const hy of [2.65, 3.35, 4.05]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.028, 6, 16), steel);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    g.add(hoop);
  }
  g.add(deck, barrel, coneRoof);
  return g;
}

/**
 * Sidewalk cast-iron tree grate & curb surround so trees sit grounded inside concrete sidewalks.
 */
export function buildTreeGrate(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.165, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x24272d, metalness: 0.75, roughness: 0.55 });
  const soil = new THREE.MeshStandardMaterial({ color: 0x2c2219, roughness: 0.96 });
  const pit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.9), soil);
  const frameN = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.12), iron);
  frameN.position.set(0, 0.02, -0.99);
  const frameS = frameN.clone();
  frameS.position.z = 0.99;
  const frameW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 1.86), iron);
  frameW.position.set(-0.99, 0.02, 0);
  const frameE = frameW.clone();
  frameE.position.x = 0.99;
  g.add(pit, frameN, frameS, frameW, frameE);
  return g;
}

/**
 * Weathered navy USPS street collection mailbox for Peachtree & main boulevard corners.
 */
export function buildMailbox(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);
  g.rotation.y = rotY;
  const navy = new THREE.MeshPhysicalMaterial({
    color: 0x162f59,
    metalness: 0.58,
    roughness: 0.36,
    clearcoat: 0.45,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.56), navy);
  body.position.y = 0.66;
  body.castShadow = true;
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 12, 1, false, 0, Math.PI), navy);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.y = 1.12;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), navy);
  slot.position.set(0, 0.98, 0.29);
  for (const [lx, lz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), navy);
    leg.position.set(lx, 0.12, lz);
    g.add(leg);
  }
  g.add(body, arch, slot);
  return g;
}

/**
 * Lived-in back-alley clutter cluster (wooden pallets, cardboard cartons, galvanized AC condenser).
 */
export function buildAlleyClutter(x: number, z: number, rotY: number, woodTex?: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const palletMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xb09070 : 0x7c5e3f,
    map: woodTex || null,
    roughness: 0.9,
  });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x8d6e4e, roughness: 0.94 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0x5c636c, metalness: 0.62, roughness: 0.46 });
  const fanMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.7 });

  const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.0), palletMat);
  pallet.position.set(0, 0.07, 0);
  pallet.receiveShadow = true;
  const cartonA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.48), boxMat);
  cartonA.position.set(-0.22, 0.38, -0.1);
  cartonA.rotation.y = 0.18;
  cartonA.castShadow = true;
  const cartonB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.42), boxMat);
  cartonB.position.set(0.28, 0.32, 0.14);
  cartonB.rotation.y = -0.25;
  cartonB.castShadow = true;
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.72), acMat);
  acBox.position.set(1.15, 0.39, -0.08);
  acBox.castShadow = true;
  const acGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), fanMat);
  acGrille.position.set(1.15, 0.79, -0.08);
  g.add(pallet, cartonA, cartonB, acBox, acGrille);
  return g;
}

/**
 * Gritty 55-gallon rusted alley Fire Burn Barrel with glowing ember bed, layered flickering flame sprites,
 * wet asphalt reflection pool, and optional dynamic flickering warm PointLight (Image 1).
 */
export function buildBurnBarrel(
  x: number,
  z: number,
  flameTex: THREE.Texture,
  glowHaloTex: THREE.Texture,
  withLight = false
): { group: THREE.Group; flames: THREE.Sprite[]; light?: THREE.PointLight } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const rustedDrumMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    roughness: 0.84,
    metalness: 0.55,
  });
  const sootRimMat = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.94,
    metalness: 0.35,
  });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.94, 14), rustedDrumMat);
  drum.position.y = 0.47;
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  // 3 classic stamped barrel rolling ribs + scorched top rim
  for (const ry of [0.22, 0.48, 0.74, 0.93]) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.352, 0.018, 6, 16),
      ry > 0.85 ? sootRimMat : rustedDrumMat
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = ry;
    g.add(hoop);
  }

  // Glowing ember bed recessed near top of open drum
  const embers = new THREE.Mesh(new THREE.CircleGeometry(0.31, 12), emberMat);
  embers.rotation.x = -Math.PI / 2;
  embers.position.y = 0.86;
  g.add(embers);

  // 3 layered flickering additive fire tongue sprites (raycast disabled for safety!)
  const flames: THREE.Sprite[] = [];
  const flameSpecs: [number, number, number, number, number, number][] = [
    [0, 1.32, 0, 1.05, 1.28, 0xffffff],
    [-0.1, 1.24, 0.08, 0.78, 1.02, 0xffaa33],
    [0.11, 1.2, -0.07, 0.72, 0.96, 0xff6a1a],
  ];
  flameSpecs.forEach(([fx, fy, fz, sw, sh, col], idx) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameTex,
        color: col,
        transparent: true,
        opacity: 0.92 - idx * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sp.position.set(fx, fy, fz);
    sp.scale.set(sw, sh, 1);
    sp.userData = { baseScaleX: sw, baseScaleY: sh, baseY: fy, phase: (x * 0.7 + z * 0.4 + idx * 2.1) };
    sp.raycast = () => {};
    g.add(sp);
    flames.push(sp);
  });

  // Warm orange glow spill reflected gently around burn barrel
  const groundFireGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 3.1),
    new THREE.MeshBasicMaterial({
      map: glowHaloTex,
      color: 0xff6a18,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  groundFireGlow.rotation.x = -Math.PI / 2;
  groundFireGlow.position.y = 0.046;
  groundFireGlow.raycast = () => {};
  g.add(groundFireGlow);

  let light: THREE.PointLight | undefined;
  if (withLight) {
    light = new THREE.PointLight(0xff7722, 1.95, 12, 2.0);
    light.position.set(0, 1.65, 0);
    light.userData = { baseIntensity: 1.95, phase: x * 0.5 + z * 0.3 };
    g.add(light);
  }

  return { group: g, flames, light };
}

/**
 * Warm amber alley bulkhead wall sconce for mounting over graffiti shutters & hideout back alleys (Image 1).
 */
export function buildWallBulkheadLight(glowHaloTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const cageMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, metalness: 0.6, roughness: 0.52 });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.22), cageMat);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.08, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xf7c978 })
  );
  bulb.position.y = -0.07;
  g.add(housing, bulb);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowHaloTex,
      color: 0xff9a38,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  halo.position.set(0, -0.14, 0.14);
  halo.scale.set(1.35, 1.35, 1);
  halo.raycast = () => {};
  g.add(halo);
  return g;
}

/**
 * Classic Saints Row 2 residential clapboard wood-siding porch house with pitched shingled roof,
 * front steps, white porch columns & railings, warm windows, curbside green wheeled bins & mailbox (Image 4).
 */
export function buildPorchHouse(opts: {
  x: number;
  z: number;
  rotY: number;
  sidingTex: THREE.Texture;
  sidingNormal: THREE.Texture;
  sidingTint: number;
}): { group: THREE.Group; w: number; h: number; d: number } {
  const g = new THREE.Group();
  g.position.set(opts.x, 0.16, opts.z);
  g.rotation.y = opts.rotY;

  const w = 11.2;
  const h = 6.8;
  const d = 10.0;

  const sidingMat = new THREE.MeshStandardMaterial({
    map: opts.sidingTex,
    normalMap: opts.sidingNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    color: opts.sidingTint,
    roughness: 0.86,
    metalness: 0.04,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.78 });
  const porchFloorMat = new THREE.MeshStandardMaterial({ color: 0x565a62, roughness: 0.9 });
  const roofShingleMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.94 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: 0x263242,
    emissive: 0xffbe6b,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.55,
  });
  const greenBinMat = new THREE.MeshStandardMaterial({ color: 0x245d36, roughness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.72, metalness: 0.35 });

  // Main 2-story wood-siding house body (set back 1.4m to make room for front porch on +Z face)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d - 2.6), sidingMat);
  mainBody.position.set(0, h / 2 + 0.55, -1.3);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Concrete foundation crawlspace skirt
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.15, 0.65, d - 2.4), porchFloorMat);
  foundation.position.set(0, 0.325, -1.3);
  g.add(foundation);

  // Pitched Gable Roof (triangular prism using 4-sided cone stretched or tilted roof slabs)
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.28, 5.1), roofShingleMat);
  roofL.position.set(0, h + 1.55, -3.3);
  roofL.rotation.x = -0.42;
  roofL.castShadow = true;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.28, 5.1), roofShingleMat);
  roofR.position.set(0, h + 1.55, 0.7);
  roofR.rotation.x = 0.42;
  roofR.castShadow = true;
  g.add(roofL, roofR);

  // Front Raised Wooden Porch Deck + Sloped Porch Roof Overhang (+Z side)
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.75, 2.7), porchFloorMat);
  porchDeck.position.set(0, 0.375, 3.65);
  porchDeck.receiveShadow = true;
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 2.95), roofShingleMat);
  porchRoof.position.set(0, 3.85, 3.7);
  porchRoof.rotation.x = 0.14;
  porchRoof.castShadow = true;
  g.add(porchDeck, porchRoof);

  // 4 White Porch Columns + White Handrails & Vertical Balusters (Image 4 signature detail!)
  for (const cx of [-4.8, -1.45, 1.45, 4.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.15, 0.22), whiteTrimMat);
    col.position.set(cx, 2.25, 4.85);
    col.castShadow = true;
    g.add(col);
  }
  for (const [rx, rw] of [[-3.12, 3.18], [3.12, 3.18]] as [number, number][]) {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.1, 0.14), whiteTrimMat);
    topRail.position.set(rx, 1.65, 4.85);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.08, 0.12), whiteTrimMat);
    botRail.position.set(rx, 0.9, 4.85);
    g.add(topRail, botRail);
    for (let b = -4; b <= 4; b++) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), whiteTrimMat);
      bal.position.set(rx + b * 0.34, 1.28, 4.85);
      g.add(bal);
    }
  }

  // Front Wooden Porch Steps leading down to sidewalk
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 0.38), porchFloorMat);
    step.position.set(0, 0.65 - s * 0.18, 5.15 + s * 0.34);
    g.add(step);
  }

  // Front Door + Warm Lit Windows with crisp white casings
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.45, 0.14), whiteTrimMat);
  doorFrame.position.set(0, 1.98, 2.42);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.3, 0.16), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.75 }));
  doorLeaf.position.set(0, 1.95, 2.44);
  g.add(doorFrame, doorLeaf);

  const winSpots: [number, number][] = [
    [-3.3, 2.2], [3.3, 2.2],
    [-3.3, 5.15], [0, 5.15], [3.3, 5.15],
  ];
  for (const [wx, wy] of winSpots) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.85, 0.12), whiteTrimMat);
    trim.position.set(wx, wy, 2.42);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.56, 0.14), warmGlassMat);
    pane.position.set(wx, wy, 2.44);
    g.add(trim, pane);
  }

  // Two Green Curbside Wheeled Trash Bins + Street-Side Post Mailbox (Image 4!)
  for (const [bx, bz, rot] of [[-2.35, 5.55, 0.12], [-3.25, 5.45, -0.08]] as [number, number, number][]) {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.66), greenBinMat);
    bin.position.set(bx, 0.525, bz);
    bin.rotation.y = rot;
    bin.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.7), darkMat);
    lid.position.set(bx, 1.08, bz);
    lid.rotation.y = rot;
    g.add(bin, lid);
  }
  const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), darkMat);
  mbPost.position.set(2.8, 0.625, 6.4);
  const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.52), darkMat);
  mbBox.position.set(2.8, 1.32, 6.4);
  g.add(mbPost, mbBox);

  return { group: g, w, h: h + 1.5, d };
}

/**
 * 3-Car Articulated MARTA / Zone 6 Elevated Metro Rail Train with sculpted stainless hull,
 * sloped aerodynamic cab nose, ribbed gangways, glowing destination sign & bogie wheelsets.
 */
export function buildElevatedTrainCar(): THREE.Group {
  const train = new THREE.Group();
  const pGeos = getCityPropGeos();

  const steelBodyMat = new THREE.MeshStandardMaterial({
    color: 0xc4ccd6,
    metalness: 0.52,
    roughness: 0.56,
    envMapIntensity: 0.38,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x353b44, roughness: 0.82, metalness: 0.28, envMapIntensity: 0.24 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.66,
    metalness: 0.14,
    envMapIntensity: 0.28,
  });
  const goldStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.58,
    metalness: 0.32,
    envMapIntensity: 0.34,
  });
  const litWindowMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const darkWindowFrame = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.72, metalness: 0.28, envMapIntensity: 0.24 });
  const cabGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x09131f,
    roughness: 0.24,
    metalness: 0.38,
    clearcoat: 0.3,
    emissive: 0x102338,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.48,
  });
  const darkCouplerMat = new THREE.MeshStandardMaterial({ color: 0x181b21, roughness: 0.86, metalness: 0.22, envMapIntensity: 0.2 });
  const wheelSteelMat = new THREE.MeshStandardMaterial({ color: 0x47505c, roughness: 0.62, metalness: 0.55, envMapIntensity: 0.32 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const amberSignMat = new THREE.MeshBasicMaterial({ color: 0xffb324 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const carLen = 8.4;
  const carGap = 0.65;
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14);
  wheelGeo.rotateZ(Math.PI / 2);

  for (let c = -1; c <= 1; c++) {
    const cz = c * (carLen + carGap);
    const car = new THREE.Group();
    car.position.z = cz;

    // Sculpted beveled stainless-steel railcar hull + arched roof shroud
    const hull = new THREE.Mesh(pGeos.trainHull, steelBodyMat);
    hull.castShadow = true;
    const roof = new THREE.Mesh(pGeos.trainRoof, roofMat);
    car.add(hull, roof);

    // Side corrugated fluting ribs + MARTA blue/gold transit livery stripes
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.34, carLen - 0.1), stripeMat);
    stripe.position.y = 1.08;
    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.11, carLen - 0.08), goldStripeMat);
    goldLine.position.y = 1.32;
    const lowerRib = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.08, carLen - 0.12), darkWindowFrame);
    lowerRib.position.y = 0.72;
    car.add(stripe, goldLine, lowerRib);

    // Continuous dark window band with warm glowing recessed passenger panes & sliding doors
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.87, 0.96, carLen - 0.4), darkWindowFrame);
    winBand.position.y = 2.02;
    car.add(winBand);

    for (let w = -2; w <= 2; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.78, 1.08), litWindowMat);
      win.position.set(0, 2.02, w * 1.48);
      car.add(win);
    }

    // Twin rooftop louvered HVAC pods + pantograph / antenna rails
    for (const hz of [-2.1, 2.1]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 2.05), roofMat);
      hvac.position.set(0, 3.3, hz);
      const fanGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12), darkCouplerMat);
      fanGrille.position.set(0, 3.45, hz);
      car.add(hvac, fanGrille);
    }

    // Detailed underbody wheel bogies with dual steel wheelsets
    for (const bz of [-2.55, 2.55]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.36, 1.85), darkCouplerMat);
      bogie.position.set(0, 0.3, bz);
      car.add(bogie);
      for (const wz of [-0.58, 0.58]) {
        for (const wx of [-1.06, 1.06]) {
          const wh = new THREE.Mesh(wheelGeo, wheelSteelMat);
          wh.position.set(wx, 0.14, bz + wz);
          car.add(wh);
        }
      }
    }

    // Sculpted sloped aerodynamic cab nose on lead (-Z) and trailing (+Z) cars
    if (c === -1 || c === 1) {
      const isLead = c === -1;
      const nose = new THREE.Mesh(pGeos.trainNose, steelBodyMat);
      nose.position.z = isLead ? -carLen / 2 + 0.04 : carLen / 2 - 0.04;
      if (!isLead) nose.rotation.y = Math.PI;
      nose.castShadow = true;
      car.add(nose);

      const dir = isLead ? -1 : 1;
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.96, 0.1), cabGlassMat);
      cabGlass.position.set(0, 2.04, dir * (carLen / 2 + 0.55));
      cabGlass.rotation.x = dir * 0.32;
      car.add(cabGlass);

      // Glowing amber LED destination header ("ZONE 6 EXPRESS")
      const destSign = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.08), amberSignMat);
      destSign.position.set(0, 2.74, dir * (carLen / 2 + 0.3));
      destSign.rotation.x = dir * 0.28;
      car.add(destSign);

      // Heavy steel cowcatcher skirt
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.3, 0.34), darkCouplerMat);
      bumper.position.set(0, 0.48, dir * (carLen / 2 + 0.72));
      car.add(bumper);

      // Dual circular projector headlamps (lead) or red marker lamps (rear)
      const lampMat = isLead ? headlightMat : tailMat;
      for (const hx of [-0.82, 0.82]) {
        const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.1, 12), darkCouplerMat);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(hx, 0.96, dir * (carLen / 2 + 0.82));
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), lampMat);
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(hx, 0.96, dir * (carLen / 2 + 0.86));
        car.add(bezel, lamp);
      }
    }

    train.add(car);

    // Ribbed accordion rubber gangway bellows between articulated cars
    if (c < 1) {
      const midZ = cz + (carLen + carGap) / 2;
      for (let b = -1; b <= 1; b++) {
        const pleat = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.38, 0.22), darkCouplerMat);
        pleat.position.set(0, 1.62, midZ + b * 0.24);
        train.add(pleat);
      }
    }
  }

  return train;
}

/**
 * Signature Stilwater Curved-Arch Brick & Stone Pillar Courtyard Wall Run:
 * Alternating flat-coped brick spans and curved semicircular arched brick bays with
 * cast-bronze relief plaques, flanked by thick ashlar stone pillars & beveled capstones.
 */
export function buildArchedBrickWallRun(opts: {
  bays: number;
  bayWidth: number;
  brickMat: THREE.Material;
  stoneMat: THREE.Material;
  bronzeMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const { bays, bayWidth, brickMat, stoneMat, bronzeMat } = opts;
  const wallH = 2.05;
  const wallThick = 0.56;
  const pillarW = 1.08;
  const pillarH = 2.85;
  const totalW = bays * bayWidth;
  const startX = -totalW / 2;

  // Build reusable arched bay silhouette via ExtrudeGeometry (curved semicircular top!)
  const spanClear = Math.max(2.4, bayWidth - pillarW);
  const halfSpan = spanClear / 2;
  const archR = Math.min(halfSpan * 0.62, 1.48);

  const archShape = new THREE.Shape();
  archShape.moveTo(-halfSpan, 0);
  archShape.lineTo(halfSpan, 0);
  archShape.lineTo(halfSpan, wallH);
  archShape.lineTo(archR, wallH);
  archShape.absarc(0, wallH, archR, 0, Math.PI, false);
  archShape.lineTo(-halfSpan, wallH);
  archShape.closePath();

  const archWallGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: wallThick,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  });
  archWallGeo.translate(0, 0, -wallThick / 2);

  // Curved stone arch coping ring hugging the arched crest
  const copingShape = new THREE.Shape();
  copingShape.absarc(0, wallH, archR + 0.16, 0, Math.PI, false);
  copingShape.absarc(0, wallH, archR - 0.04, Math.PI, 0, true);
  copingShape.closePath();
  const copingGeo = new THREE.ExtrudeGeometry(copingShape, {
    depth: wallThick + 0.18,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 18,
  });
  copingGeo.translate(0, 0, -(wallThick + 0.18) / 2);

  const addStonePillar = (px: number) => {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(pillarW + 0.18, 0.34, pillarW + 0.18), stoneMat);
    pBase.position.set(px, 0.17, 0);
    pBase.receiveShadow = true;

    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(pillarW, pillarH - 0.34, pillarW), stoneMat);
    pShaft.position.set(px, 0.34 + (pillarH - 0.34) / 2, 0);
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;

    // Stepped beveled capstone cornice
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(pillarW + 0.24, 0.16, pillarW + 0.24), stoneMat);
    cap1.position.set(px, pillarH + 0.08, 0);
    cap1.castShadow = true;
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(pillarW + 0.04, 0.14, pillarW + 0.04), stoneMat);
    cap2.position.set(px, pillarH + 0.22, 0);
    cap2.castShadow = true;

    g.add(pBase, pShaft, cap1, cap2);
  };

  for (let i = 0; i <= bays; i++) {
    addStonePillar(startX + i * bayWidth);
  }

  for (let i = 0; i < bays; i++) {
    const cx = startX + (i + 0.5) * bayWidth;
    const isArched = i % 2 === 0;

    // Continuous stone base plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(spanClear + 0.08, 0.36, wallThick + 0.14), stoneMat);
    plinth.position.set(cx, 0.18, 0);
    plinth.receiveShadow = true;
    g.add(plinth);

    if (isArched) {
      const archWall = new THREE.Mesh(archWallGeo, brickMat);
      archWall.position.set(cx, 0, 0);
      archWall.castShadow = true;
      archWall.receiveShadow = true;
      const archCap = new THREE.Mesh(copingGeo, stoneMat);
      archCap.position.set(cx, 0, 0);
      archCap.castShadow = true;
      g.add(archWall, archCap);

      // Recessed dark cast-bronze relief plaques on both faces of the arch bay
      for (const side of [-1, 1]) {
        const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.06, 0.08), stoneMat);
        plaqueFrame.position.set(cx, 1.52, side * (wallThick / 2 + 0.03));
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 0.09), bronzeMat);
        plaque.position.set(cx, 1.52, side * (wallThick / 2 + 0.05));
        g.add(plaqueFrame, plaque);
      }
    } else {
      const flatWall = new THREE.Mesh(new THREE.BoxGeometry(spanClear, wallH, wallThick), brickMat);
      flatWall.position.set(cx, wallH / 2, 0);
      flatWall.castShadow = true;
      flatWall.receiveShadow = true;
      const flatCap = new THREE.Mesh(new THREE.BoxGeometry(spanClear + 0.08, 0.16, wallThick + 0.18), stoneMat);
      flatCap.position.set(cx, wallH + 0.08, 0);
      flatCap.castShadow = true;
      g.add(flatWall, flatCap);
    }
  }

  return g;
}

/**
 * Ornate Stilwater Chinatown Crimson-Timber Upturned-Eave Archway Gate (Paifang)
 * with carved stone pedestals, crossbeam fretwork, curved swept roof, and glowing lanterns.
 */
export function buildChinatownGate(opts: {
  span?: number;
  stoneMat: THREE.Material;
  glowHaloTex?: THREE.Texture;
}): THREE.Group {
  const g = new THREE.Group();
  const span = opts.span ?? 6.2;
  const colH = 5.4;

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x6b2820,
    roughness: 0.72,
    metalness: 0.08,
  });
  const darkRoofMat = new THREE.MeshStandardMaterial({
    color: 0x2e2a2c,
    roughness: 0.78,
    metalness: 0.18,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a43a,
    roughness: 0.36,
    metalness: 0.75,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    emissive: 0xff6229,
    emissiveIntensity: 0.9,
    roughness: 0.45,
  });

  // Twin carved stone plinths + round tapered crimson timber columns
  for (const sx of [-span / 2, span / 2]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.96), opts.stoneMat);
    base.position.set(sx, 0.39, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.32, 12), opts.stoneMat);
    collar.position.set(sx, 0.92, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, colH, 12), timberMat);
    col.position.set(sx, 0.78 + colH / 2, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    // Angled timber buttress struts stabilizing the columns
    for (const sz of [-0.62, 0.62]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 0.16), timberMat);
      strut.position.set(sx, 1.45, sz);
      strut.rotation.x = sz > 0 ? -0.34 : 0.34;
      strut.castShadow = true;
      g.add(strut);
    }
    g.add(base, collar, col);
  }

  // Twin horizontal tie-beams + carved fretwork vertical struts + central plaque board
  const beamLower = new THREE.Mesh(new THREE.BoxGeometry(span + 1.4, 0.32, 0.36), timberMat);
  beamLower.position.y = colH - 0.35;
  beamLower.castShadow = true;
  const beamUpper = new THREE.Mesh(new THREE.BoxGeometry(span + 2.1, 0.36, 0.42), timberMat);
  beamUpper.position.y = colH + 0.58;
  beamUpper.castShadow = true;
  g.add(beamLower, beamUpper);

  for (let i = -3; i <= 3; i++) {
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.18), timberMat);
    fret.position.set((i / 3.4) * (span * 0.46), colH + 0.12, 0);
    g.add(fret);
  }
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 0.24), darkRoofMat);
  plaque.position.set(0, colH + 0.12, 0);
  const plaqueRim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.78, 0.18), goldTrimMat);
  plaqueRim.position.set(0, colH + 0.12, 0);
  g.add(plaque, plaqueRim);

  // Curved Upturned-Eave Pagoda Roof Ridge via ExtrudeGeometry!
  const roofW = span + 2.9;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-roofW / 2, 0.42);
  roofShape.quadraticCurveTo(-roofW * 0.26, -0.05, 0, 0.08);
  roofShape.quadraticCurveTo(roofW * 0.26, -0.05, roofW / 2, 0.42);
  roofShape.lineTo(roofW / 2 - 0.15, 0.68);
  roofShape.quadraticCurveTo(roofW * 0.22, 0.28, 0, 0.42);
  roofShape.quadraticCurveTo(-roofW * 0.22, 0.28, -roofW / 2 + 0.15, 0.68);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.55,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 16,
  });
  roofGeo.translate(0, 0, -0.775);
  const curvedRoof = new THREE.Mesh(roofGeo, darkRoofMat);
  curvedRoof.position.y = colH + 0.76;
  curvedRoof.castShadow = true;
  curvedRoof.receiveShadow = true;
  g.add(curvedRoof);

  // Twin glowing hanging crimson lanterns tucked beneath the lower crossbeam
  for (const lx of [-span * 0.28, span * 0.28]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), goldTrimMat);
    cord.position.set(lx, colH - 0.72, 0);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lanternMat);
    lantern.scale.set(1, 1.25, 1);
    lantern.position.set(lx, colH - 1.08, 0);
    g.add(cord, lantern);
    if (opts.glowHaloTex) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: opts.glowHaloTex,
          color: 0xff7b36,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      sp.position.set(lx, colH - 1.08, 0);
      sp.scale.set(1.5, 1.5, 1);
      sp.raycast = () => {};
      g.add(sp);
    }
  }

  return g;
}

/**
 * Curved Arched Wooden Pedestrian Footbridge with parabolic timber stringers,
 * stepped wooden plank deck, curved railings, and carved stone abutments.
 */
export function buildArchedFootbridge(opts: {
  length?: number;
  width?: number;
  archHeight?: number;
  woodTex?: THREE.Texture;
  stoneMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const len = opts.length ?? 10.6;
  const w = opts.width ?? 2.75;
  const archH = opts.archHeight ?? 1.25;

  const deckWoodMat = new THREE.MeshStandardMaterial({
    color: opts.woodTex ? 0x9b7454 : 0x6b4b32,
    map: opts.woodTex || null,
    roughness: 0.88,
    metalness: 0.04,
  });
  const railTimberMat = new THREE.MeshStandardMaterial({
    color: 0x5c271d,
    roughness: 0.78,
    metalness: 0.06,
  });

  // Curved parabolic side stringers via ExtrudeGeometry
  const stringerShape = new THREE.Shape();
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -len / 2 + t * len;
    const y = Math.sin(t * Math.PI) * archH + 0.24;
    if (i === 0) stringerShape.moveTo(x, y);
    else stringerShape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = -len / 2 + t * len;
    const y = Math.sin(t * Math.PI) * (archH * 0.85) - 0.12;
    stringerShape.lineTo(x, y);
  }
  stringerShape.closePath();

  const stringerGeo = new THREE.ExtrudeGeometry(stringerShape, {
    depth: 0.2,
    bevelEnabled: false,
  });
  stringerGeo.translate(0, 0, -0.1);

  for (const sz of [-w / 2 + 0.12, w / 2 - 0.12]) {
    const beam = new THREE.Mesh(stringerGeo, railTimberMat);
    beam.position.z = sz;
    beam.castShadow = true;
    beam.receiveShadow = true;
    g.add(beam);
  }

  // Individual wooden plank treads following the parabolic arch curve
  const plankCount = 24;
  const plankGeo = new THREE.BoxGeometry(len / plankCount - 0.015, 0.1, w - 0.14);
  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const x = -len / 2 + t * len;
    const y = Math.sin(t * Math.PI) * archH + 0.22;
    const slope = Math.cos(t * Math.PI) * (Math.PI * archH / len);
    const plank = new THREE.Mesh(plankGeo, deckWoodMat);
    plank.position.set(x, y, 0);
    plank.rotation.z = Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  // Curved handrail posts + segmented top & middle rails on both sides
  const postCount = 7;
  const postGeo = new THREE.BoxGeometry(0.14, 1.08, 0.14);
  for (const sz of [-w / 2 + 0.1, w / 2 - 0.1]) {
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const x = -len / 2 + 0.25 + t * (len - 0.5);
      const y = Math.sin(t * Math.PI) * archH + 0.24;
      const post = new THREE.Mesh(postGeo, railTimberMat);
      post.position.set(x, y + 0.54, sz);
      post.castShadow = true;
      g.add(post);
      railPts.push(new THREE.Vector3(x, y + 1.04, sz));
    }
    for (let i = 0; i < railPts.length - 1; i++) {
      const a = railPts[i];
      const b = railPts[i + 1];
      const segLen = a.distanceTo(b);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, 0.1, 0.14), railTimberMat);
      topRail.position.copy(a).lerp(b, 0.5);
      topRail.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      topRail.castShadow = true;
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.07, 0.08), railTimberMat);
      midRail.position.copy(topRail.position);
      midRail.position.y -= 0.44;
      midRail.rotation.z = topRail.rotation.z;
      g.add(topRail, midRail);
    }
  }

  // Stone bridge abutments anchoring both ends into the ground
  for (const ex of [-len / 2 - 0.25, len / 2 + 0.25]) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, w + 0.5), opts.stoneMat);
    abut.position.set(ex, 0.24, 0);
    abut.receiveShadow = true;
    g.add(abut);
  }

  return g;
}

/**
 * Traditional Curved-Eave Garden Pagoda Gazebo (LatheGeometry swept roofs + crimson timber pillars).
 */
export function buildPagodaGazebo(stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6c2720, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x302e32, roughness: 0.76, metalness: 0.16 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a43a, roughness: 0.35, metalness: 0.78 });

  // Octagonal stepped stone base
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.75, 0.26, 8), stoneMat);
  step1.position.y = 0.13;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 0.22, 8), stoneMat);
  step2.position.y = 0.36;
  step2.receiveShadow = true;
  g.add(step1, step2);

  // 8 crimson timber perimeter columns
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.25, 8), timberMat);
    col.position.set(Math.cos(ang) * 2.72, 2.05, Math.sin(ang) * 2.72);
    col.castShadow = true;
    g.add(col);
  }

  // Concave swept pagoda roof built via LatheGeometry!
  const roofProfile = [
    new THREE.Vector2(4.05, 3.55),
    new THREE.Vector2(3.85, 3.38),
    new THREE.Vector2(2.75, 3.72),
    new THREE.Vector2(1.45, 4.45),
    new THREE.Vector2(0.45, 5.25),
    new THREE.Vector2(0.06, 5.65),
  ];
  const sweptRoof = new THREE.Mesh(new THREE.LatheGeometry(roofProfile, 8), roofMat);
  sweptRoof.castShadow = true;
  sweptRoof.receiveShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), goldMat);
  finial.position.y = 5.75;
  g.add(sweptRoof, finial);

  return g;
}

/**
 * Rounded-End Raised Concrete Curb & Sunlit Grass Boulevard Median (stadium ExtrudeGeometry).
 */
export function buildCurvedGrassMedian(opts: {
  length: number;
  width: number;
  curbMat: THREE.Material;
  grassMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const r = opts.width / 2;
  const straightHalf = Math.max(0.5, opts.length / 2 - r);

  const makeStadiumShape = (halfL: number, rad: number) => {
    const s = new THREE.Shape();
    s.absarc(-halfL, 0, rad, Math.PI / 2, (Math.PI * 3) / 2, false);
    s.absarc(halfL, 0, rad, -Math.PI / 2, Math.PI / 2, false);
    s.closePath();
    return s;
  };

  // Extruded beveled rounded concrete curb
  const curbGeo = new THREE.ExtrudeGeometry(makeStadiumShape(straightHalf, r), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 16,
  });
  curbGeo.rotateX(-Math.PI / 2);
  const curb = new THREE.Mesh(curbGeo, opts.curbMat);
  curb.position.y = 0.02;
  curb.receiveShadow = true;
  curb.castShadow = true;

  // Inner grassy turf pad sitting cleanly above the rounded curb top (zero coplanar Z-fighting!)
  const grassGeo = new THREE.ExtrudeGeometry(
    makeStadiumShape(Math.max(0.2, straightHalf - 0.08), Math.max(0.25, r - 0.28)),
    {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 14,
    }
  );
  grassGeo.rotateX(-Math.PI / 2);
  const turf = new THREE.Mesh(grassGeo, opts.grassMat);
  turf.position.y = 0.25;
  turf.receiveShadow = true;

  g.add(curb, turf);
  return g;
}

/**
 * Open Steel-Truss Glowing Rooftop Neon Skyline Sign (matching Stilwater cyan & orange rooftop signs).
 */
export function buildRooftopNeonSign(opts: {
  signTex: THREE.Texture;
  glowColor: number;
  width?: number;
  height?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 8.2;
  const h = opts.height ?? 3.1;
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    metalness: 0.78,
    roughness: 0.44,
  });

  // Vertical support truss columns + angled rear roof braces
  for (const sx of [-w * 0.38, 0, w * 0.38]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 1.4, 0.14), steelMat);
    leg.position.set(sx, (h + 1.4) / 2, 0);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 1.5, 0.1), steelMat);
    brace.position.set(sx, (h + 1.1) / 2, -0.95);
    brace.rotation.x = 0.44;
    g.add(leg, brace);
  }
  // Horizontal steel truss stringers
  for (const ry of [1.15, h + 0.95]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 0.12), steelMat);
    bar.position.set(0, ry, 0);
    g.add(bar);
  }

  // Glowing double-sided transparent neon sign panel
  const neonMat = new THREE.MeshBasicMaterial({
    map: opts.signTex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
  });
  const signPanel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), neonMat);
  signPanel.position.set(0, 1.15 + h / 2, 0.12);
  g.add(signPanel);

  // Subtle top accent neon tube bar
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.92, 0.1, 0.1),
    new THREE.MeshBasicMaterial({ color: opts.glowColor })
  );
  topBar.position.set(0, 1.2 + h, 0.12);
  g.add(topBar);

  return g;
}

/**
 * Sculpted Stepped & Arched Rooftop Masonry Pediment Crown (ExtrudeGeometry)
 * Breaks flat horizontal box rooflines into authentic pre-war Stilwater architecture.
 */
export function buildRoofPedimentCrown(opts: {
  width: number;
  wallMat: THREE.Material;
  stoneMat: THREE.Material;
  arched?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const w = Math.min(opts.width, 9.4);
  const hw = w / 2;
  const hSide = 0.72;
  const hPeak = opts.arched !== false ? 2.15 : 1.75;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, hSide);
  if (opts.arched !== false) {
    const archR = Math.min(hw * 0.56, 1.95);
    shape.lineTo(archR, hSide);
    shape.absarc(0, hSide, archR, 0, Math.PI, false);
    shape.lineTo(-hw, hSide);
  } else {
    // Classic Art-Deco stepped crest
    shape.lineTo(hw * 0.62, hSide);
    shape.lineTo(hw * 0.62, hSide + 0.55);
    shape.lineTo(hw * 0.3, hSide + 0.55);
    shape.lineTo(hw * 0.3, hPeak);
    shape.lineTo(-hw * 0.3, hPeak);
    shape.lineTo(-hw * 0.3, hSide + 0.55);
    shape.lineTo(-hw * 0.62, hSide + 0.55);
    shape.lineTo(-hw * 0.62, hSide);
    shape.lineTo(-hw, hSide);
  }
  shape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  pedGeo.translate(0, 0, -0.22);
  const pediment = new THREE.Mesh(pedGeo, opts.wallMat);
  pediment.castShadow = true;
  pediment.receiveShadow = true;
  g.add(pediment);

  // Carved stone relief molding & keystone crest along pediment face
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.2, 0.58), opts.stoneMat);
  baseTrim.position.set(0, 0.08, 0.02);
  g.add(baseTrim);

  if (opts.arched !== false) {
    const archR = Math.min(hw * 0.56, 1.95);
    const archRim = new THREE.Mesh(
      new THREE.TorusGeometry(archR + 0.04, 0.11, 6, 18, Math.PI),
      opts.stoneMat
    );
    archRim.position.set(0, hSide, 0.18);
    // Decorative round stone medallion inside the arch tympanum
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 14), opts.stoneMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, hSide + archR * 0.48, 0.22);
    g.add(archRim, medallion);
  } else {
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.16, 0.58), opts.stoneMat);
    capTop.position.set(0, hPeak + 0.06, 0.02);
    g.add(capTop);
  }

  // Twin carved stone urn finials flanking the pediment
  for (const sx of [-hw + 0.24, hw - 0.24]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.48), opts.stoneMat);
    plinth.position.set(sx, hSide + 0.18, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), opts.stoneMat);
    orb.position.set(sx, hSide + 0.48, 0);
    g.add(plinth, orb);
  }

  return g;
}

/**
 * 3-Sided Chamfered Projecting Bay Window Shaft (ExtrudeGeometry)
 * Juts 0.88m outward from upper building stories (+Z local forward) for authentic Chicago/Stilwater depth.
 */
export function buildProjectingBayShaft(opts: {
  height: number;
  width: number;
  wallMat: THREE.Material;
  stoneMat: THREE.Material;
  glassMat: THREE.Material;
  trimMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width;
  const hw = w / 2;
  const proj = 0.88;
  const frontHw = hw - 0.52;
  const h = opts.height;

  // 3-sided bay trapezoid footprint (built in -Y so rotateX(-PI/2) extrudes up +Y and projects forward +Z)
  const fwdShape = new THREE.Shape();
  fwdShape.moveTo(-hw, 0);
  fwdShape.lineTo(hw, 0);
  fwdShape.lineTo(frontHw, -proj);
  fwdShape.lineTo(-frontHw, -proj);
  fwdShape.closePath();

  const shaftGeo = new THREE.ExtrudeGeometry(fwdShape, {
    depth: h,
    bevelEnabled: false,
  });
  shaftGeo.rotateX(-Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, opts.wallMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Sculpted flared stone corbel base & overhanging cornice crown
  const capShape = new THREE.Shape();
  capShape.moveTo(-(hw + 0.12), 0.04);
  capShape.lineTo(hw + 0.12, 0.04);
  capShape.lineTo(frontHw + 0.1, -(proj + 0.14));
  capShape.lineTo(-(frontHw + 0.1), -(proj + 0.14));
  capShape.closePath();

  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  capGeo.rotateX(-Math.PI / 2);

  const baseCorbel = new THREE.Mesh(capGeo, opts.stoneMat);
  baseCorbel.position.y = -0.22;
  baseCorbel.castShadow = true;
  const topCrown = new THREE.Mesh(capGeo, opts.stoneMat);
  topCrown.position.y = h - 0.02;
  topCrown.castShadow = true;
  g.add(baseCorbel, topCrown);

  // Tapered bottom masonry bracket under the projecting bay
  const corbelSub = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.48, proj * 0.56), opts.stoneMat);
  corbelSub.position.set(0, -0.44, proj * 0.28);
  g.add(corbelSub);

  // Multi-story recessed front + angled side windows on the bay shaft
  const storyH = 3.4;
  const numFloors = Math.max(1, Math.floor((h - 0.4) / storyH));
  const frontW = Math.max(0.85, frontHw * 2 - 0.42);
  const sideDx = hw - frontHw;
  const sideLen = Math.hypot(sideDx, proj);
  const sideAngle = Math.atan2(proj, sideDx);
  const sideWinW = Math.max(0.45, sideLen - 0.36);

  for (let f = 0; f < numFloors; f++) {
    const wy = 1.65 + f * storyH;
    if (wy + 1.1 > h) break;

    // Front bay window (dark frame + glass + stone sill + lintel + transom mullion)
    const fFrame = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.16, 1.88, 0.12), opts.trimMat);
    fFrame.position.set(0, wy, proj + 0.02);
    const fGlass = new THREE.Mesh(new THREE.BoxGeometry(frontW, 1.72, 0.06), opts.glassMat);
    fGlass.position.set(0, wy, proj + 0.06);
    const fMullion = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.06, 0.08, 0.12), opts.trimMat);
    fMullion.position.set(0, wy + 0.12, proj + 0.07);
    const fSill = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.28, 0.14, 0.24), opts.stoneMat);
    fSill.position.set(0, wy - 0.96, proj + 0.08);
    const fLintel = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.24, 0.16, 0.2), opts.stoneMat);
    fLintel.position.set(0, wy + 0.98, proj + 0.06);
    g.add(fFrame, fGlass, fMullion, fSill, fLintel);

    // Angled left & right bay side windows
    for (const side of [-1, 1]) {
      const sx = side * (hw + frontHw) * 0.5;
      const sz = proj * 0.5;
      const swGroup = new THREE.Group();
      swGroup.position.set(sx, wy, sz);
      swGroup.rotation.y = side * sideAngle;

      const sFrame = new THREE.Mesh(new THREE.BoxGeometry(sideWinW + 0.1, 1.82, 0.1), opts.trimMat);
      const sGlass = new THREE.Mesh(new THREE.BoxGeometry(sideWinW, 1.68, 0.06), opts.glassMat);
      sGlass.position.z = 0.035;
      const sSill = new THREE.Mesh(new THREE.BoxGeometry(sideWinW + 0.18, 0.12, 0.2), opts.stoneMat);
      sSill.position.set(0, -0.92, 0.06);
      swGroup.add(sFrame, sGlass, sSill);
      g.add(swGroup);
    }

    // Horizontal stone spandrel band between bay stories
    if (f > 0) {
      const band = new THREE.Mesh(capGeo, opts.stoneMat);
      band.scale.set(0.98, 0.65, 0.98);
      band.position.y = f * storyH;
      g.add(band);
    }
  }

  return g;
}

/**
 * Architectural Street-Level Entrance Stoop, Double Glass Lobby Doors & Marquee Canopy
 * Projects along +Z local forward from the building wall.
 */
export function buildBuildingEntranceStoop(opts: {
  stoneMat: THREE.Material;
  ironMat: THREE.Material;
  glassMat: THREE.Material;
  canopyColor: number;
  awningTex?: THREE.Texture;
}): THREE.Group {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9a24b,
    metalness: 0.85,
    roughness: 0.28,
  });
  const surroundMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    roughness: 0.58,
    metalness: 0.4,
  });

  // 3 stepped stone entrance treads + flanking cheek walls
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.16, 0.38 + (2 - s) * 0.34),
      opts.stoneMat
    );
    step.position.set(0, 0.08 + s * 0.16, 0.22 + (2 - s) * 0.17);
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  }

  // Carved stone portal pilasters & pedimented header framing the lobby doors
  for (const sx of [-1.42, 1.42]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.65, 0.38), opts.stoneMat);
    pil.position.set(sx, 1.82, 0.14);
    pil.castShadow = true;
    // Wrought-iron stair handrails
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.15), opts.ironMat);
    rail.position.set(sx * 0.96, 1.05, 0.62);
    rail.rotation.x = 0.36;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.88, 0.07), opts.ironMat);
    post.position.set(sx * 0.96, 0.46, 1.14);
    g.add(pil, rail, post);
  }
  const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 0.44), opts.stoneMat);
  portalHeader.position.set(0, 3.74, 0.18);
  portalHeader.castShadow = true;
  g.add(portalHeader);

  // Recessed vestibule surround + double lobby doors with brass handles & kickplates
  const casing = new THREE.Mesh(new THREE.BoxGeometry(2.52, 3.2, 0.16), surroundMat);
  casing.position.set(0, 2.04, 0.05);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.65, 0.08), opts.glassMat);
  doorGlass.position.set(0, 1.98, 0.1);
  const centerStile = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.14), surroundMat);
  centerStile.position.set(0, 1.98, 0.12);
  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 0.16), surroundMat);
  transomBar.position.set(0, 2.92, 0.12);
  g.add(casing, doorGlass, centerStile, transomBar);

  for (const hx of [-0.14, 0.14]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), brassMat);
    handle.position.set(hx, 1.65, 0.18);
    g.add(handle);
  }
  const kickplate = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.24, 0.09), brassMat);
  kickplate.position.set(0, 0.72, 0.11);
  g.add(kickplate);

  // Projecting Entrance Marquee Canopy with angled steel tie-rods
  const canopyMat = new THREE.MeshStandardMaterial({
    color: opts.awningTex ? 0xffffff : opts.canopyColor,
    map: opts.awningTex,
    roughness: 0.72,
    metalness: 0.12,
  });
  const marquee = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.2, 1.48), canopyMat);
  marquee.position.set(0, 3.36, 0.82);
  marquee.rotation.x = 0.14;
  marquee.castShadow = true;
  const marqueeTrim = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.22, 0.08), opts.ironMat);
  marqueeTrim.position.set(0, 3.26, 1.54);
  g.add(marquee, marqueeTrim);

  for (const tx of [-1.32, 1.32]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.38, 6), opts.ironMat);
    rod.position.set(tx, 3.82, 0.74);
    rod.rotation.x = -0.92;
    g.add(rod);
  }

  return g;
}

/**
 * Projecting Vertical Corner Blade Sign (mounted perpendicular to facade, projecting along +Z).
 */
export function buildVerticalBladeSign(opts: {
  signTex: THREE.Texture;
  glowColor: number;
  ironMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const signH = 4.2;
  const signW = 1.25;
  const proj = 0.92;

  // Heavy wrought-iron mounting brackets bolted into the building facade
  for (const by of [-signH * 0.34, signH * 0.34]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, proj + 0.15), opts.ironMat);
    arm.position.set(0, by, proj * 0.5);
    const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), opts.ironMat);
    wallPlate.position.set(0, by, 0.04);
    g.add(arm, wallPlate);
  }

  // Metal housing cabinet + glowing double-sided blade sign faces
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.22, signH + 0.14, signW + 0.12), opts.ironMat);
  cabinet.position.set(0, 0, proj + signW * 0.46);
  cabinet.castShadow = true;
  g.add(cabinet);

  const faceMat = new THREE.MeshBasicMaterial({ map: opts.signTex });
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), faceMat);
    face.rotation.y = side * (Math.PI / 2);
    face.position.set(side * 0.118, 0, proj + signW * 0.46);
    g.add(face);
  }

  // Glowing outer vertical neon accent rail
  const edgeGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, signH - 0.15, 0.08),
    new THREE.MeshBasicMaterial({ color: opts.glowColor })
  );
  edgeGlow.position.set(0, 0, proj + signW + 0.08);
  g.add(edgeGlow);

  return g;
}

/**
 * Stepped Brick Rooftop Chimney Stack, Twin Terracotta Flue Pots & Exhaust Ductwork.
 */
export function buildRoofChimneyCluster(opts: {
  brickMat: THREE.Material;
  stoneMat: THREE.Material;
  metalMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const terraMat = new THREE.MeshStandardMaterial({ color: 0x9b563d, roughness: 0.85 });

  // Stepped masonry chimney stack + overhanging stone cap
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, 1.05), opts.brickMat);
  base.position.y = 1.18;
  base.castShadow = true;
  base.receiveShadow = true;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 1.24), opts.stoneMat);
  crown.position.y = 2.42;
  g.add(base, crown);

  // Twin terracotta flue pots
  for (const fx of [-0.36, 0.36]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.62, 10), terraMat);
    pot.position.set(fx, 2.78, 0);
    g.add(pot);
  }

  // Adjacent rooftop galvanized HVAC duct run + turbine vent
  const duct = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 0.56), opts.metalMat);
  duct.position.set(1.9, 0.34, 0.1);
  duct.castShadow = true;
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 10), opts.metalMat);
  riser.position.set(2.9, 0.72, 0.1);
  g.add(duct, riser);

  return g;
}

export interface HelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  searchlightCone: THREE.Mesh;
  searchlightMat: THREE.MeshBasicMaterial;
  navBeaconRed: THREE.Mesh;
  navBeaconMat: THREE.MeshBasicMaterial;
}

/**
 * Procedural Atlanta PD / News Patrol Helicopter for living sky ambience.
 * Features dark tactical fuselage, tinted wrap-around cockpit canopy, twin landing skids,
 * Sculpts an aerodynamic APD Phoenix Police Eurocopter/Bell 407 Helicopter (+Z forward):
 * contoured fuselage, wrap-around clearcoat bubble cockpit, twin-turbine nacelles, FLIR thermal gimbal turret,
 * curved upturned skids, swept Fenestron tail fin, tapered 4-blade main rotor + swashplate hub,
 * blinking red anti-collision beacon, and a volumetric night searchlight cone.
 */
export function buildHelicopterModel(): HelicopterRig {
  const group = new THREE.Group();
  const pGeos = getCityPropGeos();

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x121924,
    roughness: 0.48,
    metalness: 0.36,
    clearcoat: 0.26,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.44,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    roughness: 0.58,
    metalness: 0.14,
    envMapIntensity: 0.32,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a82b,
    roughness: 0.48,
    metalness: 0.58,
    envMapIntensity: 0.42,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x071320,
    roughness: 0.2,
    metalness: 0.42,
    clearcoat: 0.34,
    iridescence: 0.2,
    emissive: 0x102944,
    emissiveIntensity: 0.28,
    envMapIntensity: 0.5,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1d232b,
    roughness: 0.66,
    metalness: 0.5,
    envMapIntensity: 0.32,
  });
  const exhaustSteel = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.3,
    metalness: 0.92,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x11151b,
    roughness: 0.38,
    metalness: 0.62,
  });
  const yellowTipMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.18,
  });

  // Sculpted aerodynamic police helicopter fuselage (+Z forward)
  const fuselage = new THREE.Mesh(pGeos.heliFuselage, hullMat);
  fuselage.castShadow = true;
  group.add(fuselage);

  // Side APD white & gold chevron livery stripes + recessed side cabin windows
  for (const sx of [-1, 1]) {
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 3.65), stripeMat);
    sideStripe.position.set(sx * 1.12, -0.04, 0.05);
    const goldPin = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 3.68), goldTrimMat);
    goldPin.position.set(sx * 1.125, 0.09, 0.05);
    const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.55), glassMat);
    cabinWin.position.set(sx * 1.11, 0.48, 0.15);
    group.add(sideStripe, goldPin, cabinWin);
  }

  // Wrap-around clearcoat bubble cockpit canopy + center windshield mullion
  const canopy = new THREE.Mesh(pGeos.heliCanopy, glassMat);
  group.add(canopy);
  const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.48, 6), darkMetal);
  mullion.position.set(0, 0.62, 2.48);
  mullion.rotation.x = 1.12;
  group.add(mullion);

  // Sculpted rooftop twin-turbine engine cowling + twin stainless exhaust ducts + intake vents
  const cowling = new THREE.Mesh(pGeos.heliCowling, darkMetal);
  cowling.castShadow = true;
  group.add(cowling);

  for (const ex of [-0.34, 0.34]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.72, 12), exhaustSteel);
    exhaust.rotation.x = Math.PI / 2 - 0.12;
    exhaust.position.set(ex, 1.32, -2.08);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), bladeMat);
    bore.rotation.x = Math.PI / 2 - 0.12;
    bore.position.set(ex, 1.28, -2.42);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 10), exhaustSteel);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(ex, 1.34, 0.92);
    group.add(exhaust, bore, intake);
  }

  // Tapered aluminum tail boom + white stripe ring + dorsal UHF wire cutter antenna
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.54, 6.25, 12), hullMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 0.35, -5.0);
  tailBoom.castShadow = true;
  group.add(tailBoom);

  const boomBand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.42, 12), stripeMat);
  boomBand.rotation.x = Math.PI / 2;
  boomBand.position.set(0, 0.35, -5.65);
  const tailAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.78, 5), darkMetal);
  tailAntenna.position.set(0, 0.92, -4.4);
  tailAntenna.rotation.x = -0.35;
  group.add(boomBand, tailAntenna);

  // Sculpted swept vertical tail fin + horizontal stabilizer with endplate winglets
  const tailFin = new THREE.Mesh(pGeos.heliTailFin, hullMat);
  tailFin.position.set(0, 0.42, -7.85);
  tailFin.castShadow = true;
  group.add(tailFin);

  const tailHStab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.08, 0.54), darkMetal);
  tailHStab.position.set(0, 0.44, -6.5);
  group.add(tailHStab);
  for (const wx of [-1.22, 1.22]) {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.48), stripeMat);
    winglet.position.set(wx, 0.48, -6.52);
    group.add(winglet);
  }

  // Curved upturned landing skids, angled cross-tubes & cabin boarding step bars
  for (const sx of [-1.28, 1.28]) {
    const skid = new THREE.Mesh(pGeos.heliSkid, darkMetal);
    skid.position.x = sx;
    skid.castShadow = true;
    group.add(skid);

    const stepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.65, 6), exhaustSteel);
    stepBar.rotation.x = Math.PI / 2;
    stepBar.position.set(sx * 0.96, -0.78, 0.25);
    group.add(stepBar);

    for (const sz of [-0.95, 1.35]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 1.02, 8), darkMetal);
      strut.position.set(sx * 0.8, -0.72, sz);
      strut.rotation.z = sx > 0 ? -0.36 : 0.36;
      group.add(strut);
    }
  }

  // Main rotor mast, swashplate collar & sculpted tapered 4-blade airfoil rotor head
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.72, 12), exhaustSteel);
  mast.position.set(0, 1.68, 0.1);
  const swashplate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.12, 12), darkMetal);
  swashplate.position.set(0, 1.84, 0.1);
  group.add(mast, swashplate);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.04, 0.1);
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), darkMetal);
  hubCap.scale.set(1.0, 0.56, 1.0);
  mainRotor.add(hubCap);

  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.y = (b * Math.PI) / 2;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.42, 8), exhaustSteel);
    grip.rotation.z = Math.PI / 2;
    grip.position.x = 0.24;
    const blade = new THREE.Mesh(pGeos.heliBlade, bladeMat);
    const tipStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.044, 0.24), yellowTipMat);
    tipStripe.position.x = 5.1;
    arm.add(grip, blade, tipStripe);
    mainRotor.add(arm);
  }
  group.add(mainRotor);

  // Shrouded 4-blade tail rotor assembly + gearbox hub
  const tailGearbox = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 10), darkMetal);
  tailGearbox.rotation.z = Math.PI / 2;
  tailGearbox.position.set(0.14, 1.22, -8.12);
  group.add(tailGearbox);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 1.22, -8.12);
  const tailBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.82, 0.15), bladeMat);
  const tailBladeB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.82, 0.15), bladeMat);
  tailBladeB.rotation.x = Math.PI / 2;
  const tailHub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), exhaustSteel);
  tailRotor.add(tailBladeA, tailBladeB, tailHub);
  group.add(tailRotor);

  // Under-nose FLIR thermal imaging gimbal turret (classic police air-support pod!)
  const flirYoke = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.24, 10), darkMetal);
  flirYoke.position.set(-0.42, -0.58, 2.75);
  const flirBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), darkMetal);
  flirBall.position.set(-0.42, -0.8, 2.78);
  const flirLens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10), glassMat);
  flirLens.rotation.x = Math.PI / 2 + 0.25;
  flirLens.position.set(-0.42, -0.84, 3.0);
  group.add(flirYoke, flirBall, flirLens);

  // Anti-collision blinking red beacon + starboard green / port red nav lights
  const navBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff2b3a });
  const navBeaconRed = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), navBeaconMat);
  navBeaconRed.position.set(0, 2.04, -8.1);
  group.add(navBeaconRed);

  const portNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  portNav.position.set(-1.18, 0.22, 1.3);
  const stbdNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  stbdNav.position.set(1.18, 0.22, 1.3);
  group.add(portNav, stbdNav);

  // Chin Nightsun searchlight housing + lens + volumetric night searchlight cone
  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 12), darkMetal);
  lampHousing.rotation.x = Math.PI / 2 + 0.26;
  lampHousing.position.set(0, -0.52, 3.12);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef9e7 })
  );
  lamp.position.set(0, -0.58, 3.25);
  group.add(lampHousing, lamp);

  const searchlightMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.085,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const coneGeo = new THREE.ConeGeometry(8.8, 52, 16, 1, true);
  coneGeo.translate(0, -26, 0);
  const searchlightCone = new THREE.Mesh(coneGeo, searchlightMat);
  searchlightCone.position.set(0, -0.58, 3.25);
  searchlightCone.rotation.x = 0.26;
  group.add(searchlightCone);

  return {
    group,
    mainRotor,
    tailRotor,
    searchlightCone,
    searchlightMat,
    navBeaconRed,
    navBeaconMat,
  };
}

/**
 * Iconic Downtown Atlanta SkyView Ferris Wheel for the North Horizon Skyline.
 * Features steel A-frame supports, glowing golden-cyan LED perimeter rings, spokes, and 16 gondolas.
 */
export function buildSkyViewFerrisWheel(): { group: THREE.Group; wheel: THREE.Group } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.38,
  });
  const ledGoldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const gondolaMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffd27a,
    emissiveIntensity: 0.32,
    roughness: 0.48,
  });

  // Twin steel A-frame leg towers supporting hub at y = 30
  for (const lz of [-3.4, 3.4]) {
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 33, 6), steelMat);
      leg.position.set(sx * 7.8, 15.2, lz);
      leg.rotation.z = sx * 0.45;
      group.add(leg);
    }
  }

  const wheel = new THREE.Group();
  wheel.position.set(0, 30, 0);

  // Outer illuminated golden LED rim + inner cyan LED ring
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(22.5, 0.65, 8, 32), ledGoldMat);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.45, 8, 28), ledCyanMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 7.6, 12), ledGoldMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(outerRim, innerRim, hub);

  // 16 Radial spokes + illuminated passenger gondolas
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 44.6, 0.32), steelMat);
    spoke.rotation.z = ang;
    if (i < 8) wheel.add(spoke);

    const gond = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.2), gondolaMat);
    gond.position.set(Math.cos(ang) * 22.5, Math.sin(ang) * 22.5, 0);
    wheel.add(gond);
  }

  group.add(wheel);
  return { group, wheel };
}

/**
 * Tiered Granite & Illuminated Turquoise Reflection Fountain Monument for Urban Pocket Parks.
 */
export function buildPlazaFountain(stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    emissive: 0x0891b2,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.52,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.88,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x92682a,
    metalness: 0.68,
    roughness: 0.36,
  });
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.78,
  });

  // Outer carved octagonal granite basin coping + stepped plinth
  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.28, 8), stoneMat);
  baseStep.position.y = 0.14;
  baseStep.receiveShadow = true;
  const wallOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.0, 0.78, 8), stoneMat);
  wallOuter.position.y = 0.62;
  wallOuter.castShadow = true;
  wallOuter.receiveShadow = true;
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.1, 16), waterMat);
  waterDisc.position.y = 0.96;

  // Underwater turquoise LED perimeter glow ring
  const ledRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.06, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 1.02;

  // Center sculpted pedestal, upper tier bowl & stylized bronze peach/orb crown + water jets
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.55, 8), stoneMat);
  ped.position.y = 1.48;
  ped.castShadow = true;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 0.72, 0.42, 10), stoneMat);
  upperBowl.position.y = 2.28;
  upperBowl.castShadow = true;
  const upperWater = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 12), waterMat);
  upperWater.position.y = 2.48;
  const orbCrown = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10), bronzeMat);
  orbCrown.position.y = 3.05;
  orbCrown.castShadow = true;

  // Crystalline central & cascading water spray plumes
  const centerJet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 1.15, 8), jetMat);
  centerJet.position.y = 3.85;
  g.add(baseStep, wallOuter, waterDisc, ledRing, ped, upperBowl, upperWater, orbCrown, centerJet);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 1.48, 6), jetMat);
    stream.position.set(Math.cos(a) * 1.55, 1.72, Math.sin(a) * 1.55);
    stream.rotation.z = -Math.cos(a) * 0.24;
    stream.rotation.x = Math.sin(a) * 0.24;
    g.add(stream);
  }

  return g;
}

export interface HoodDogRig {
  group: THREE.Group;
  head: THREE.Group;
  chest: THREE.Mesh;
  tail: THREE.Mesh;
}

/**
 * Builds a sculpted 3D sitting Pitbull / American Bully neighborhood guard dog.
 * Features muscular chest & seated haunches, sculpted rounded muzzle with jowls,
 * glossy eyes with catchlights & brow ridges, rose-folded ears, paw toes, and studded leather collar.
 */
export function buildHoodDog(seed: number, contactShadowTex?: THREE.Texture): HoodDogRig {
  const group = new THREE.Group();

  // Varied authentic Pitbull / Cane Corso / Rottweiler coat palettes
  const coatPalette = [0x6e472d, 0x4b3324, 0x262426, 0x7c5c3e];
  const chestPalette = [0xc9b79f, 0x9e7d5f, 0x5c3c24, 0xd8cab6];
  const coatHex = coatPalette[Math.abs(seed) % coatPalette.length];
  const chestHex = chestPalette[Math.abs(seed) % chestPalette.length];

  const coatMat = new THREE.MeshPhysicalMaterial({
    color: coatHex,
    roughness: 0.82,
    metalness: 0.02,
    sheen: 0.42,
    sheenRoughness: 0.72,
  });
  const chestMat = new THREE.MeshPhysicalMaterial({
    color: chestHex,
    roughness: 0.84,
    metalness: 0.01,
    sheen: 0.36,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0x7e4d47,
    roughness: 0.78,
  });
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: 0x111216,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.85,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a180a,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x16171c,
    roughness: 0.48,
    metalness: 0.16,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe0b135,
    metalness: 0.9,
    roughness: 0.2,
  });

  if (contactShadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.15),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.018, 0.04);
    group.add(sh);
  }

  // Seated muscular lower haunches resting on pavement
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), coatMat);
  haunch.scale.set(0.94, 0.9, 1.16);
  haunch.position.set(0, 0.2, -0.18);
  haunch.castShadow = true;
  haunch.receiveShadow = true;
  group.add(haunch);

  // Broad sloping muscular Pitbull chest & spine (animates subtle breathing)
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.178, 0.28, 10, 14), coatMat);
  chest.scale.set(1.08, 1.0, 0.96);
  chest.position.set(0, 0.42, 0.03);
  chest.rotation.x = 0.56;
  chest.castShadow = true;
  chest.receiveShadow = true;
  group.add(chest);

  // Light chest blaze fur patch
  const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 8), chestMat);
  blaze.scale.set(0.86, 1.28, 0.55);
  blaze.position.set(0, 0.44, 0.172);
  blaze.rotation.x = 0.25;
  group.add(blaze);

  const toeGeo = new THREE.SphereGeometry(0.018, 7, 6);

  // Folded hind legs & muscular forelegs with sculpted 3-toe paws
  for (const sx of [-1, 1]) {
    const hindThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.18, 8, 10), coatMat);
    hindThigh.position.set(sx * 0.165, 0.16, -0.12);
    hindThigh.rotation.set(1.15, 0, sx * 0.22);
    hindThigh.castShadow = true;
    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), chestMat);
    hindPaw.scale.set(0.92, 0.54, 1.32);
    hindPaw.position.set(sx * 0.16, 0.032, 0.03);
    group.add(hindThigh, hindPaw);

    // Muscular shoulder bulge + tapered foreleg + paw with toes
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), coatMat);
    shoulder.position.set(sx * 0.125, 0.44, 0.13);
    const foreLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.44, 10), coatMat);
    foreLeg.position.set(sx * 0.115, 0.24, 0.165);
    foreLeg.rotation.x = -0.06;
    foreLeg.castShadow = true;
    const forePaw = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), chestMat);
    forePaw.scale.set(0.94, 0.54, 1.3);
    forePaw.position.set(sx * 0.115, 0.032, 0.212);
    group.add(shoulder, foreLeg, forePaw);

    for (const tx of [-0.022, 0, 0.022]) {
      const toe = new THREE.Mesh(toeGeo, chestMat);
      toe.scale.set(0.9, 0.72, 1.25);
      toe.position.set(sx * 0.115 + tx, 0.018, 0.268);
      group.add(toe);
    }
  }

  // Thick muscular neck + studded leather collar + brass D-ring & ID tag
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.148, 0.18, 12), coatMat);
  neck.position.set(0, 0.59, 0.14);
  neck.rotation.x = 0.28;
  neck.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.024, 10, 18), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.28;
  collar.position.set(0, 0.585, 0.145);
  const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 10), brassMat);
  dRing.position.set(0, 0.558, 0.275);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 12), brassMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.528, 0.278);
  group.add(neck, collar, dRing, tag);

  // Brass collar studs
  for (let si = 0; si < 8; si++) {
    const a = (si / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.022, 5), brassMat);
    stud.position.set(Math.sin(a) * 0.146, 0.585 - Math.cos(a) * 0.038, 0.145 + Math.cos(a) * 0.146);
    stud.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2);
    group.add(stud);
  }

  // Articulated broad Pitbull head group (subtle attentive look-around animation)
  const head = new THREE.Group();
  head.position.set(0, 0.71, 0.19);
  group.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), coatMat);
  cranium.scale.set(1.08, 0.94, 1.06);
  cranium.castShadow = true;

  // Sculpted rounded Bully snout (replaces boxy cubes with contoured nasal bridge + bilateral jowls)
  const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.078, 8, 10), coatMat);
  snoutBridge.rotation.x = Math.PI / 2 + 0.08;
  snoutBridge.scale.set(1.25, 1.0, 0.92);
  snoutBridge.position.set(0, -0.018, 0.122);
  snoutBridge.castShadow = true;

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), chestMat);
  chin.scale.set(1.08, 0.62, 1.22);
  chin.position.set(0, -0.068, 0.125);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), noseMat);
  nose.scale.set(1.3, 0.85, 0.92);
  nose.position.set(0, -0.002, 0.196);
  head.add(cranium, snoutBridge, chin, nose);

  // Expressive sculpted eyes with brow ridges, catchlights, jowls & folded rose ears
  for (const sx of [-1, 1]) {
    const jowl = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), coatMat);
    jowl.scale.set(0.95, 0.9, 1.25);
    jowl.position.set(sx * 0.048, -0.044, 0.128);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.032, 5, 6), coatMat);
    brow.rotation.z = Math.PI / 2 - sx * 0.25;
    brow.position.set(sx * 0.06, 0.048, 0.102);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), eyeMat);
    eye.position.set(sx * 0.06, 0.028, 0.108);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 5), glintMat);
    glint.position.set(sx * 0.056, 0.034, 0.124);

    // Cropped / folded muscular Pitbull ear with recessed inner pink ear hollow
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 7), coatMat);
    ear.position.set(sx * 0.098, 0.106, 0.004);
    ear.rotation.set(0.28, 0, -sx * 0.5);
    ear.scale.set(1.0, 1.0, 0.42);
    ear.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 6), innerEarMat);
    earInner.position.set(sx * 0.095, 0.098, 0.014);
    earInner.rotation.set(0.28, 0, -sx * 0.5);
    earInner.scale.set(0.85, 0.9, 0.3);

    head.add(jowl, brow, eye, glint, ear, earInner);
  }

  // Short sturdy tail resting behind haunches
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.22, 6, 8), coatMat);
  tail.position.set(0, 0.12, -0.42);
  tail.rotation.x = 1.25;
  group.add(tail);

  return { group, head, chest, tail };
}

/**
 * Builds a hyper-detailed 3D ATL street BMX bicycle with sculpted saddle, stunt axle pegs,
 * 8-spoke chrome wheels, crankset, platform pedals, drive chain & caliper brake lever.
 */
export function buildBmxBike(frameColorHex = 0x991b1b): THREE.Group {
  const bike = new THREE.Group();
  const pGeos = getCityPropGeos();

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: frameColorHex,
    metalness: 0.36,
    roughness: 0.5,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.4,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15171b,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0ea,
    metalness: 0.68,
    roughness: 0.4,
    envMapIntensity: 0.46,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    roughness: 0.84,
    metalness: 0.08,
    envMapIntensity: 0.22,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x454a54,
    metalness: 0.56,
    roughness: 0.62,
    envMapIntensity: 0.3,
  });

  // Front & rear 20" BMX wheels with double-wall chrome rims, 8 spokes & knurled stunt pegs
  for (const wz of [-0.46, 0.46]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.038, 10, 22), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.29, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.013, 8, 20), chromeMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(0, 0.29, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(0, 0.29, wz);
    bike.add(tire, rim, hub);

    // 8 cross-laced spokes
    for (let s = 0; s < 8; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.44, 4), chromeMat);
      spoke.position.set(0, 0.29, wz);
      spoke.rotation.x = (s / 8) * Math.PI;
      bike.add(spoke);
    }

    // Classic ATL street BMX front & rear chrome stunt axle pegs
    for (const sx of [-1, 1]) {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.095, 8), chromeMat);
      peg.rotation.z = Math.PI / 2;
      peg.position.set(sx * 0.095, 0.29, wz);
      bike.add(peg);
    }
  }

  // Tubular BMX triangle frame (top tube, down tube, seat tube, rear stays)
  const addTube = (
    p1: [number, number, number],
    p2: [number, number, number],
    r: number,
    mat: THREE.Material
  ) => {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const len = a.distanceTo(b);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    cyl.position.copy(a).add(b).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    cyl.castShadow = true;
    bike.add(cyl);
  };

  addTube([0, 0.62, -0.16], [0, 0.66, 0.34], 0.018, frameMat); // top tube
  addTube([0, 0.28, -0.05], [0, 0.6, 0.35], 0.02, frameMat); // down tube
  addTube([0, 0.28, -0.05], [0, 0.69, -0.18], 0.018, frameMat); // seat tube
  addTube([0, 0.69, 0.33], [0, 0.56, 0.37], 0.023, frameMat); // head tube
  for (const sx of [-0.045, 0.045]) {
    addTube([sx * 0.5, 0.58, 0.36], [sx, 0.29, 0.46], 0.013, frameMat);
    addTube([sx, 0.29, -0.46], [sx * 0.5, 0.6, -0.16], 0.012, frameMat);
    addTube([sx, 0.29, -0.46], [sx * 0.5, 0.28, -0.05], 0.012, frameMat);
  }

  // High-rise 2-piece chrome BMX handlebars + stem block + flanged rubber grips + brake lever
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, 0.068), blackMat);
  stem.position.set(0, 0.72, 0.32);
  bike.add(stem);
  addTube([0, 0.69, 0.33], [0, 0.86, 0.3], 0.016, chromeMat);
  addTube([-0.28, 0.94, 0.28], [0.28, 0.94, 0.28], 0.013, chromeMat);
  addTube([-0.22, 0.86, 0.29], [0.22, 0.86, 0.29], 0.01, chromeMat);
  for (const sx of [-1, 1]) {
    addTube([sx * 0.14, 0.78, 0.31], [sx * 0.26, 0.94, 0.28], 0.012, chromeMat);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.125, 10), blackMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx * 0.26, 0.94, 0.28);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 10), blackMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(sx * 0.198, 0.94, 0.28);
    bike.add(grip, flange);
  }
  const brakeLever = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.02), chromeMat);
  brakeLever.position.set(0.16, 0.92, 0.31);
  brakeLever.rotation.y = 0.24;
  bike.add(brakeLever);

  // Sculpted contoured pivotal BMX saddle + seatpost clamp
  const seatClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 8), chromeMat);
  seatClamp.position.set(0, 0.68, -0.18);
  const seat = new THREE.Mesh(pGeos.bmxSaddle, blackMat);
  seat.position.set(0, 0.7, -0.18);
  seat.castShadow = true;
  bike.add(seatClamp, seat);

  // Drivetrain: front chainring sprocket, rear freewheel cog, top/bottom drive chain, crank arms & pedals
  const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.012, 16), chromeMat);
  sprocket.rotation.z = Math.PI / 2;
  sprocket.position.set(0.052, 0.28, -0.05);
  const rearCog = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 12), chromeMat);
  rearCog.rotation.z = Math.PI / 2;
  rearCog.position.set(0.052, 0.29, -0.46);
  bike.add(sprocket, rearCog);

  addTube([0.052, 0.35, -0.05], [0.052, 0.32, -0.46], 0.006, chainMat);
  addTube([0.052, 0.21, -0.05], [0.052, 0.26, -0.46], 0.006, chainMat);

  // Crank arms + platform pedals
  addTube([0.068, 0.28, -0.05], [0.078, 0.21, 0.08], 0.01, chromeMat);
  addTube([-0.068, 0.28, -0.05], [-0.078, 0.35, -0.18], 0.01, chromeMat);
  const pedalR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.078), blackMat);
  pedalR.position.set(0.115, 0.21, 0.08);
  const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.078), blackMat);
  pedalL.position.set(-0.115, 0.35, -0.18);
  bike.add(pedalR, pedalL);

  return bike;
}

/**
 * Artifact Prop (image_1f940c7b.png): Strictly matte hard-shell Glock pistol case
 * paired with two smoked clear ETS extended magazines showing stacked matte brass rounds.
 */
export function buildGlockCaseAndClearMags(accentColor = 0x2563eb): THREE.Group {
  const group = new THREE.Group();

  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.02,
  });
  const latchMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d34,
    roughness: 0.88,
    metalness: 0.08,
    envMapIntensity: 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.84,
    metalness: 0.1,
    envMapIntensity: 0.04,
  });
  const clearMagMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.72,
    metalness: 0.02,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb69546,
    roughness: 0.82,
    metalness: 0.22,
    envMapIntensity: 0.05,
  });

  // Molded polymer hard pistol case body + top reinforcement ribs + latches + carry handle
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.068, 0.24), caseMat);
  body.position.set(0, 0.034, 0);
  body.castShadow = true;
  group.add(body);

  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.008, 0.012), latchMat);
    rib.position.set(0, 0.071, i * 0.042);
    group.add(rib);
  }
  for (const lx of [-0.085, 0.085]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.014), latchMat);
    latch.position.set(lx, 0.036, 0.124);
    group.add(latch);
  }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.022), latchMat);
  handle.position.set(0, 0.034, 0.135);
  group.add(handle);

  // Two clear ETS extended mags lying angled beside the case with visible brass rounds
  const magSpecs: [number, number, number, number][] = [
    [0.24, 0.018, -0.02, 0.28],
    [0.31, 0.018, 0.03, -0.18],
  ];
  for (const [mx, my, mz, rotY] of magSpecs) {
    const mag = new THREE.Group();
    mag.position.set(mx, my, mz);
    mag.rotation.y = rotY;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.2), clearMagMat);
    const baseplate = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.022), accentMat);
    baseplate.position.set(0, 0, 0.105);
    mag.add(shell, baseplate);

    // Stacked matte brass 9mm cartridges visible inside smoked mag
    for (let r = 0; r < 6; r++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.024, 6), brassMat);
      round.rotation.z = Math.PI / 2;
      round.position.set(0, 0, -0.072 + r * 0.024);
      mag.add(round);
    }
    group.add(mag);
  }

  return group;
}

/**
 * Artifact Prop (image_8583684e.png): Matte driveway garage-mounted basketball hoop
 * with weathered backboard, red target box, steel rim, and white cord net.
 */
export function buildGarageBasketballHoop(): THREE.Group {
  const group = new THREE.Group();

  const boardMat = new THREE.MeshStandardMaterial({
    color: 0xd6d9de,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.02,
  });
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.02,
  });
  const bracketMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.9,
    metalness: 0.16,
    envMapIntensity: 0.03,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd9480f,
    roughness: 0.86,
    metalness: 0.14,
    envMapIntensity: 0.03,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.96,
    metalness: 0.0,
    wireframe: true,
    envMapIntensity: 0.0,
  });

  // Steel wall mount struts
  for (const sx of [-0.32, 0.32]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.52), bracketMat);
    strut.position.set(sx, 0, 0.24);
    group.add(strut);
  }
  // Backboard + red perimeter & shooter's square
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.94, 0.055), boardMat);
  board.position.set(0, 0.08, 0.5);
  board.castShadow = true;
  group.add(board);

  const sqTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.015), borderMat);
  sqTop.position.set(0, 0.16, 0.532);
  const sqBot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.015), borderMat);
  sqBot.position.set(0, -0.18, 0.532);
  const sqL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.37, 0.015), borderMat);
  sqL.position.set(-0.235, -0.01, 0.532);
  const sqR = sqL.clone();
  sqR.position.x = 0.235;
  group.add(sqTop, sqBot, sqL, sqR);

  // Orange hoop rim + hanging cord net
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, -0.16, 0.8);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.14, 0.42, 10, 4, true), netMat);
  net.position.set(0, -0.37, 0.8);
  group.add(rim, net);

  return group;
}

/**
 * Procedural 3D Tactical Turf Warboard (inspired by Saints Row 2 city map board):
 * Weathered oak frame, procedural Atlanta Zone 6 map canvas, 3D color-coded push-pins & tray.
 * Strictly matte (roughness 0.92–1.0, metalness 0, envMapIntensity 0).
 */
export function buildTacticalWarboard(
  warboardTex: THREE.Texture,
  width = 1.85,
  height = 1.38
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.01,
  });
  const mapMat = new THREE.MeshStandardMaterial({
    map: warboardTex,
    color: 0xefefef,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });

  // 4-sided raised oak border frame + rear backing board + bottom marker ledge
  const backing = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, height + 0.04, 0.03), woodMat);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.065, 0.06), woodMat);
  topBar.position.set(0, height / 2 + 0.03, 0.018);
  const botBar = topBar.clone();
  botBar.position.y = -height / 2 - 0.03;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, height + 0.14, 0.06), woodMat);
  leftBar.position.set(-width / 2 - 0.03, 0, 0.018);
  const rightBar = leftBar.clone();
  rightBar.position.x = width / 2 + 0.03;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 0.028, 0.095), woodMat);
  tray.position.set(0, -height / 2 - 0.055, 0.06);

  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mapMat);
  mapFace.position.z = 0.022;
  group.add(backing, topBar, botBar, leftBar, rightBar, tray, mapFace);

  // Actual 3D push-pins stuck into the 4 gang HQ spots + central Peachtree hub
  const pinSpecs: [number, number, number][] = [
    [-width * 0.31, height * 0.06, 0xef4444],
    [width * 0.31, height * 0.06, 0x3b82f6],
    [0, height * 0.31, 0x22c55e],
    [0, -height * 0.31, 0xeab308],
    [0, 0, 0xf8fafc],
  ];
  for (const [px, py, pCol] of pinSpecs) {
    const pinMat = new THREE.MeshStandardMaterial({
      color: pCol,
      roughness: 0.85,
      metalness: 0.04,
      envMapIntensity: 0.02,
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), pinMat);
    head.position.set(px, py, 0.045);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), woodMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(px, py, 0.03);
    group.add(head, stem);
  }
  return group;
}

/**
 * Residential Curbside Mailbox + Twin Wheeled Green/Charcoal Trash Bins
 * (inspired by residential street details in image_88e66376.png & image_8583684e.png).
 * Strictly matte PBR materials.
 */
export function buildCurbsideMailboxAndBins(): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x4b3d30,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  const mailboxMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.88,
    metalness: 0.14,
    envMapIntensity: 0.03,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xc8232c,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.02,
  });
  const binGreenMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a38,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.02,
  });
  const binDarkMat = new THREE.MeshStandardMaterial({
    color: 0x25282e,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.02,
  });

  // Mailbox post + curved US rural mailbox + red outgoing flag
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.18, 0.11), postMat);
  post.position.set(0, 0.59, 0);
  post.castShadow = true;
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.36), postMat);
  bracket.position.set(0, 1.18, 0.04);
  const boxLower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.48), mailboxMat);
  boxLower.position.set(0, 1.29, 0.04);
  const boxTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.48, 10, 1, false, 0, Math.PI), mailboxMat);
  boxTop.rotation.x = Math.PI / 2;
  boxTop.rotation.z = Math.PI / 2;
  boxTop.position.set(0, 1.37, 0.04);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.04), flagMat);
  flag.position.set(0.12, 1.34, 0.14);
  group.add(post, bracket, boxLower, boxTop, flag);

  // Twin wheeled municipal curb bins (one green, one dark charcoal)
  const binConfigs: [number, number, number, THREE.MeshStandardMaterial][] = [
    [0.72, 0.1, 0.08, binGreenMat],
    [1.36, -0.06, -0.14, binDarkMat],
  ];
  for (const [bx, bz, rotY, bMat] of binConfigs) {
    const bin = new THREE.Group();
    bin.position.set(bx, 0, bz);
    bin.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.92, 0.54), bMat);
    body.position.set(0, 0.52, 0);
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.58), bMat);
    lid.position.set(0, 1.0, 0);
    lid.rotation.x = -0.05;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6), binDarkMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.98, -0.31);
    for (const wx of [-0.27, 0.27]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), binDarkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.1, -0.22);
      bin.add(wheel);
    }
    bin.add(body, lid, handle);
    group.add(bin);
  }
  return group;
}

/**
 * Gritty Trap-House Exposed Timber Wall Studs & Wall Light-Switch Plate
 * (inspired by torn corridor drywall in image_aab2dcea.png).
 */
export function buildExposedWallStudFrame(): THREE.Group {
  const group = new THREE.Group();
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x171412,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  const studMat = new THREE.MeshStandardMaterial({
    color: 0x5c4835,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  const plasterEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x8f8778,
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  const switchPlateMat = new THREE.MeshStandardMaterial({
    color: 0xb9b4a8,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.02,
  });

  // Recessed dark interior wall cavity + 4 vertical 2x4 studs + horizontal fire-blocking + plaster lip
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.95, 0.04), cavityMat);
  group.add(cavity);
  for (const sx of [-0.66, -0.22, 0.22, 0.66]) {
    const stud = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.88, 0.075), studMat);
    stud.position.set(sx, 0, 0.03);
    group.add(stud);
  }
  const blockH = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.085, 0.07), studMat);
  blockH.position.set(0, 0.12, 0.028);
  const topLip = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.09, 0.065), plasterEdgeMat);
  topLip.position.set(0, 0.98, 0.03);
  const botLip = topLip.clone();
  botLip.position.y = -0.98;
  group.add(blockH, topLip, botLip);

  // Classic matte wall toggle light-switch plate mounted beside the damaged wall
  const swPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.018), switchPlateMat);
  swPlate.position.set(1.12, -0.18, 0.025);
  const swToggle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.042, 0.032), switchPlateMat);
  swToggle.position.set(1.12, -0.18, 0.04);
  swToggle.rotation.x = 0.28;
  group.add(swPlate, swToggle);
  return group;
}

/**
 * Industrial Corrugated Roll-Up Alley Shutter w/ Procedural Crowned Skull & "STREET GANG" Graffiti
 * + Hooded Warm Amber Alley Sconce Lamp (inspired by image_7fdc71c7.png).
 */
export function buildAlleyShutterMural(shutterTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1d1a19,
    roughness: 0.92,
    metalness: 0.14,
    envMapIntensity: 0.03,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    map: shutterTex,
    color: 0xdddddd,
    roughness: 0.96,
    metalness: 0.06,
    envMapIntensity: 0.02,
  });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });

  const shutterW = 3.5;
  const shutterH = 3.2;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(shutterW, shutterH), doorMat);
  panel.position.set(0, shutterH / 2, 0.04);
  // Side steel roller tracks + top roller drum hood + bottom steel pull bar
  for (const tx of [-shutterW / 2 - 0.08, shutterW / 2 + 0.08]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.14, shutterH + 0.1, 0.16), steelMat);
    track.position.set(tx, shutterH / 2, 0.05);
    group.add(track);
  }
  const hood = new THREE.Mesh(new THREE.BoxGeometry(shutterW + 0.34, 0.36, 0.34), steelMat);
  hood.position.set(0, shutterH + 0.18, 0.14);
  hood.castShadow = true;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.1), steelMat);
  handle.position.set(0, 0.28, 0.09);

  // Warm industrial alley wall sconce mounted right above the shutter
  const sconceHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), steelMat);
  sconceHousing.position.set(-shutterW * 0.48, shutterH + 0.56, 0.14);
  const sconceLens = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.14), lampGlowMat);
  sconceLens.position.set(-shutterW * 0.48, shutterH + 0.48, 0.14);

  group.add(panel, hood, handle, sconceHousing, sconceLens);
  return group;
}



