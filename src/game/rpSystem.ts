import * as THREE from 'three';
import {
  GANGS,
  GangId,
  PlayerDripConfig,
  RpChainId,
  RpChargeRecord,
  RpHatId,
  RpOutfitId,
  RpStats,
  RpWalkStyle,
} from './types';
import { CharacterRig } from './models';

export interface RpOutfitPreset {
  id: RpOutfitId;
  label: string;
  desc: string;
  swatchHex: string;
  tintHex: number | null; // null = gang default colorway
  cost: number;
}

export const RP_OUTFITS: RpOutfitPreset[] = [
  {
    id: 'crew_classic',
    label: 'Crew Classic',
    desc: 'Signature block colors with matte fleece hoodie',
    swatchHex: '#6366f1',
    tintHex: null,
    cost: 0,
  },
  {
    id: 'all_black',
    label: 'Midnight Demon',
    desc: 'Matte jet-black stealth hoodie & dark denim',
    swatchHex: '#18181b',
    tintHex: 0x262930,
    cost: 120,
  },
  {
    id: 'ice_white',
    label: 'Fresh White Out',
    desc: 'Crisp off-white heavyweight pullover & clean trim',
    swatchHex: '#e4e4e7',
    tintHex: 0xd8dce3,
    cost: 160,
  },
  {
    id: 'camo_olive',
    label: 'Zone 6 Tactical Olive',
    desc: 'Weathered military olive drab street fleece',
    swatchHex: '#4d5d42',
    tintHex: 0x5c6d4f,
    cost: 150,
  },
  {
    id: 'burgundy_velour',
    label: 'Atlanta Wine Velour',
    desc: 'Deep oxblood velvet-matte tracksuit top',
    swatchHex: '#7f1d1d',
    tintHex: 0x8d2b36,
    cost: 185,
  },
  {
    id: 'gold_drip',
    label: 'Peachtree Gold Edition',
    desc: 'Warm sandstone & champagne-gold streetwear cut',
    swatchHex: '#b45309',
    tintHex: 0xb98a4a,
    cost: 240,
  },
];

export const RP_CHAINS: { id: RpChainId; label: string; desc: string; cost: number }[] = [
  { id: 'none', label: 'No Extra Chain', desc: 'Clean neckline · low-key look', cost: 0 },
  { id: 'silver_cuban', label: 'Silver Cuban Link', desc: 'Heavy brushed sterling curb chain', cost: 140 },
  { id: 'gold_cuban', label: '24K Gold Cuban', desc: 'Thick Atlanta gold Cuban link chain', cost: 260 },
  { id: 'iced_pendant', label: 'Iced Zone 6 Medallion', desc: 'Double gold link + diamond-cut crest pendant', cost: 420 },
];

export const RP_HATS: { id: RpHatId; label: string; desc: string; cost: number }[] = [
  { id: 'default', label: 'Natural / Crew Cut', desc: 'Standard block style', cost: 0 },
  { id: 'fitted_cap', label: 'ATL Fitted Cap', desc: 'Flat-brim matte fitted in crew colors', cost: 85 },
  { id: 'durag', label: 'Silky Street Durag', desc: 'Tied crown wrap with trailing back tails', cost: 75 },
  { id: 'gold_shades', label: 'Gold Buffs / Shades', desc: 'Cartier-style dark gold frame street shades', cost: 180 },
];

export const RP_WALK_STYLES: { id: RpWalkStyle; label: string; desc: string }[] = [
  { id: 'standard', label: 'Regular Pace', desc: 'Balanced street stride' },
  { id: 'strut', label: 'Block Boss Strut', desc: 'Confident swagger with wider shoulder roll' },
  { id: 'lowkey', label: 'Low-Key Creep', desc: 'Tight posture · blends in around APD' },
];

export const CAR_PAINT_PRESETS: { name: string; hex: string; num: number; cost: number }[] = [
  { name: 'Matte Obsidian', hex: '#1c1f26', num: 0x1c1f26, cost: 120 },
  { name: '4PF Royal Blue', hex: '#1d4ed8', num: 0x1d4ed8, cost: 160 },
  { name: 'Zone 6 Crimson', hex: '#991b1b', num: 0x991b1b, cost: 160 },
  { name: 'YSL Slime Emerald', hex: '#15803d', num: 0x15803d, cost: 160 },
  { name: 'Southside 85 Gold', hex: '#a16207', num: 0xa16207, cost: 160 },
  { name: 'Chalk White', hex: '#d4d8df', num: 0xd4d8df, cost: 140 },
  { name: 'Midnight Navy', hex: '#1e3a5f', num: 0x1e3a5f, cost: 140 },
  { name: 'Champagne Gold', hex: '#9a7b4f', num: 0x9a7b4f, cost: 210 },
];

export const CAR_UNDERGLOW_PRESETS: { name: string; hex: string | null; num: number | null; cost: number }[] = [
  { name: 'Stock (Off)', hex: null, num: null, cost: 0 },
  { name: '4PF Royal Blue', hex: '#3b82f6', num: 0x3b82f6, cost: 130 },
  { name: '4L Crimson Red', hex: '#ef4444', num: 0xef4444, cost: 130 },
  { name: 'Slime Green', hex: '#22c55e', num: 0x22c55e, cost: 130 },
  { name: '85 South Gold', hex: '#facc15', num: 0xfacc15, cost: 130 },
  { name: 'Ice Cyan', hex: '#22d3ee', num: 0x22d3ee, cost: 150 },
  { name: 'Pure White', hex: '#f8fafc', num: 0xf8fafc, cost: 150 },
];

export const RP_QUICK_ACTIONS: { mode: 'me' | 'do' | 'say' | 'shout'; label: string; text: string }[] = [
  { mode: 'me', label: 'Check Watch', text: 'glances down at the iced watch and scans the corner' },
  { mode: 'me', label: 'Spark Wood', text: 'cracks a Backwood, rolls it tight, and sparks up' },
  { mode: 'me', label: 'Pat Waistband', text: 'adjusts his hoodie and checks the grip at his hip' },
  { mode: 'say', label: 'Who Runs This', text: 'Zone 6 locked down — watch how you step on this block.' },
  { mode: 'do', label: 'Heavy Presence', text: 'Air on the strip gets quiet as the crew posts up.' },
  { mode: 'shout', label: 'Call Out', text: 'AYO! Pull up to the set if you really on that!' },
];

export const DEFAULT_PLAYER_DRIP: PlayerDripConfig = {
  outfit: 'crew_classic',
  chain: 'silver_cuban',
  hat: 'default',
  walkStyle: 'standard',
  streetBio: 'Born in Zone 6 · Running blocks & stacking clean paper.',
};

export const DEFAULT_RP_STATS: RpStats = {
  diceWon: 0,
  diceLost: 0,
  diceNetCash: 0,
  tagsSprayed: 0,
  packsFlipped: 0,
  hoopsMade: 0,
  hoopsBestStreak: 0,
  carsWashed: 0,
  carsCustomized: 0,
  dirtyLaundered: 0,
};

export interface PersistedRpProfile {
  drip: PlayerDripConfig;
  ownedOutfits: RpOutfitId[];
  ownedChains: RpChainId[];
  ownedHats: RpHatId[];
  stats: RpStats;
  rapSheet: RpChargeRecord[];
}

const RP_STORAGE_KEY = 'zone6_atl_rp_profile_v1';

export function loadRpProfile(): PersistedRpProfile {
  try {
    const raw = window.localStorage.getItem(RP_STORAGE_KEY);
    if (!raw) throw new Error('empty');
    const parsed = JSON.parse(raw) as Partial<PersistedRpProfile>;
    return {
      drip: { ...DEFAULT_PLAYER_DRIP, ...(parsed.drip ?? {}) },
      ownedOutfits: Array.isArray(parsed.ownedOutfits) ? parsed.ownedOutfits : ['crew_classic'],
      ownedChains: Array.isArray(parsed.ownedChains) ? parsed.ownedChains : ['none', 'silver_cuban'],
      ownedHats: Array.isArray(parsed.ownedHats) ? parsed.ownedHats : ['default'],
      stats: { ...DEFAULT_RP_STATS, ...(parsed.stats ?? {}) },
      rapSheet: Array.isArray(parsed.rapSheet) ? parsed.rapSheet.slice(0, 14) : [],
    };
  } catch {
    return {
      drip: { ...DEFAULT_PLAYER_DRIP },
      ownedOutfits: ['crew_classic'],
      ownedChains: ['none', 'silver_cuban'],
      ownedHats: ['default'],
      stats: { ...DEFAULT_RP_STATS },
      rapSheet: [],
    };
  }
}

export function saveRpProfile(profile: PersistedRpProfile): void {
  try {
    window.localStorage.setItem(RP_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

/**
 * Evaluates a 3-die Cee-Lo roll according to authentic Atlanta street rules.
 * rank > 0: valid scoring roll (100 = 4-5-6 auto-win, 20..26 = trips, 1..6 = point, -100 = 1-2-3 auto-loss)
 * rank === 0: no point (re-roll required).
 */
export function evaluateCeeLoRoll(dice: [number, number, number]): {
  rank: number;
  label: string;
  isInstantWin: boolean;
  isInstantLoss: boolean;
  isReroll: boolean;
} {
  const s = [...dice].sort((a, b) => a - b);
  if (s[0] === 4 && s[1] === 5 && s[2] === 6) {
    return { rank: 100, label: '4-5-6 · AUTO WIN!', isInstantWin: true, isInstantLoss: false, isReroll: false };
  }
  if (s[0] === 1 && s[1] === 2 && s[2] === 3) {
    return { rank: -100, label: '1-2-3 · AUTO LOSS', isInstantWin: false, isInstantLoss: true, isReroll: false };
  }
  if (s[0] === s[1] && s[1] === s[2]) {
    return {
      rank: 20 + s[0],
      label: `TRIPS (${s[0]}-${s[0]}-${s[0]})`,
      isInstantWin: false,
      isInstantLoss: false,
      isReroll: false,
    };
  }
  if (s[0] === s[1]) {
    return {
      rank: s[2],
      label: `POINT ${s[2]}`,
      isInstantWin: false,
      isInstantLoss: false,
      isReroll: false,
    };
  }
  if (s[1] === s[2]) {
    return {
      rank: s[0],
      label: `POINT ${s[0]}`,
      isInstantWin: false,
      isInstantLoss: false,
      isReroll: false,
    };
  }
  return { rank: 0, label: 'NO POINT · ROLL AGAIN', isInstantWin: false, isInstantLoss: false, isReroll: true };
}

export function rollThreeDice(): [number, number, number] {
  return [
    1 + Math.floor(Math.random() * 6),
    1 + Math.floor(Math.random() * 6),
    1 + Math.floor(Math.random() * 6),
  ];
}

/**
 * Builds modular 3D Drip attachments (Chains, Fitted Cap, Durag, Gold Shades) directly onto a player CharacterRig
 * and applies live colorway / visibility updates without rebuilding the entire skeleton.
 */
export function applyPlayerDripToRig(
  rig: CharacterRig,
  drip: PlayerDripConfig,
  gang: GangId
): void {
  const gangColor = GANGS[gang].primaryColor;
  const accentColor = parseInt(GANGS[gang].accentHex.replace('#', ''), 16);

  // 1. Ensure 3D drip accessory group exists on torsoPivot & headGroup
  let chainGroup = rig.torsoPivot.getObjectByName('rpDripChains') as THREE.Group | undefined;
  if (!chainGroup) {
    chainGroup = new THREE.Group();
    chainGroup.name = 'rpDripChains';

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd4dae3,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 0.65,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xdca944,
      roughness: 0.26,
      metalness: 0.9,
      envMapIntensity: 0.72,
    });
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xe6f4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.82,
      envMapIntensity: 0.8,
    });

    const silverCuban = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 22), silverMat);
    silverCuban.name = 'chain_silver_cuban';
    silverCuban.position.set(0, 0.56, 0.04);
    silverCuban.rotation.x = Math.PI * 0.42;

    const goldCuban = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.017, 8, 22), goldMat);
    goldCuban.name = 'chain_gold_cuban';
    goldCuban.position.set(0, 0.545, 0.048);
    goldCuban.rotation.x = Math.PI * 0.44;

    const icedGroup = new THREE.Group();
    icedGroup.name = 'chain_iced_pendant';
    const longChain = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.015, 8, 24), goldMat);
    longChain.position.set(0, 0.5, 0.062);
    longChain.rotation.x = Math.PI * 0.48;
    const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 1), goldMat);
    medallion.scale.set(1, 1.1, 0.35);
    medallion.position.set(0, 0.37, 0.155);
    const diamondCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), iceMat);
    diamondCore.scale.set(1, 1.1, 0.45);
    diamondCore.position.set(0, 0.37, 0.168);
    icedGroup.add(longChain, medallion, diamondCore);

    chainGroup.add(silverCuban, goldCuban, icedGroup);
    rig.torsoPivot.add(chainGroup);
  }

  const cSilver = chainGroup.getObjectByName('chain_silver_cuban');
  const cGold = chainGroup.getObjectByName('chain_gold_cuban');
  const cIced = chainGroup.getObjectByName('chain_iced_pendant');
  if (cSilver) cSilver.visible = drip.chain === 'silver_cuban';
  if (cGold) cGold.visible = drip.chain === 'gold_cuban' || drip.chain === 'iced_pendant';
  if (cIced) cIced.visible = drip.chain === 'iced_pendant';

  let headAccessoryGroup = rig.headGroup.getObjectByName('rpDripHead') as THREE.Group | undefined;
  if (!headAccessoryGroup) {
    headAccessoryGroup = new THREE.Group();
    headAccessoryGroup.name = 'rpDripHead';

    // Fitted Cap (composite crown + flat brim + front crest)
    const capGroup = new THREE.Group();
    capGroup.name = 'hat_fitted_cap';
    const capMat = new THREE.MeshStandardMaterial({
      color: gangColor,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.08,
    });
    const capCrestMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.72,
      metalness: 0.12,
    });
    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    capCrown.position.set(0, 0.055, 0);
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.14), capMat);
    capBrim.position.set(0, 0.062, 0.14);
    capBrim.rotation.x = 0.06;
    const capLogo = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.015), capCrestMat);
    capLogo.position.set(0, 0.11, 0.142);
    capGroup.add(capCrown, capBrim, capLogo);

    // Silky Street Durag (crown wrap + knot + twin draped tails)
    const duragGroup = new THREE.Group();
    duragGroup.name = 'hat_durag';
    const duragMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.58,
      metalness: 0.06,
      envMapIntensity: 0.16,
    });
    const duragCrown = new THREE.Mesh(new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), duragMat);
    duragCrown.position.set(0, 0.052, 0);
    const duragTailL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.014), duragMat);
    duragTailL.position.set(-0.03, -0.05, -0.145);
    duragTailL.rotation.z = 0.12;
    const duragTailR = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.014), duragMat);
    duragTailR.position.set(0.03, -0.05, -0.145);
    duragTailR.rotation.z = -0.12;
    duragGroup.add(duragCrown, duragTailL, duragTailR);

    // Gold Buffs / Street Shades (twin dark tinted lenses + gold wire bridge & arms)
    const shadesGroup = new THREE.Group();
    shadesGroup.name = 'hat_gold_shades';
    const goldFrameMat = new THREE.MeshStandardMaterial({
      color: 0xdca944,
      roughness: 0.28,
      metalness: 0.88,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x0d1016,
      roughness: 0.16,
      metalness: 0.42,
      envMapIntensity: 0.65,
    });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.012), lensMat);
    lensL.position.set(-0.048, 0.025, 0.144);
    const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.012), lensMat);
    lensR.position.set(0.048, 0.025, 0.144);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.01, 0.012), goldFrameMat);
    bridge.position.set(0, 0.032, 0.145);
    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.15), goldFrameMat);
    templeL.position.set(-0.095, 0.03, 0.072);
    const templeR = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.15), goldFrameMat);
    templeR.position.set(0.095, 0.03, 0.072);
    shadesGroup.add(lensL, lensR, bridge, templeL, templeR);

    headAccessoryGroup.add(capGroup, duragGroup, shadesGroup);
    rig.headGroup.add(headAccessoryGroup);
  }

  const hCap = headAccessoryGroup.getObjectByName('hat_fitted_cap');
  const hDurag = headAccessoryGroup.getObjectByName('hat_durag');
  const hShades = headAccessoryGroup.getObjectByName('hat_gold_shades');
  if (hCap) hCap.visible = drip.hat === 'fitted_cap';
  if (hDurag) hDurag.visible = drip.hat === 'durag';
  if (hShades) hShades.visible = drip.hat === 'gold_shades';

  // 2. Apply outfit colorway tint onto the player's torso & upper arm hoodie meshes (preserving original color on reset)
  const outfitPreset = RP_OUTFITS.find((o) => o.id === drip.outfit) ?? RP_OUTFITS[0];
  const garmentTargets = [rig.torsoPivot, rig.leftArm, rig.rightArm];
  for (const branch of garmentTargets) {
    branch.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.name.startsWith('chain_') || obj.parent?.name === 'rpDripChains' || obj.parent?.name === 'chain_iced_pendant') {
        return;
      }
      // Skip head/weapon/skin/props
      let cur: THREE.Object3D | null = obj;
      while (cur && cur !== branch) {
        if (cur === rig.headGroup || cur === rig.weaponMount || cur.name === 'rpDripChains') return;
        cur = cur.parent;
      }
      const mat = obj.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      // Only tint fabric garment materials (matte roughness >= 0.72, low metalness <= 0.12)
      if (mat.roughness < 0.72 || mat.metalness > 0.15) return;
      if (obj.userData.origDripHex === undefined) {
        obj.userData.origDripHex = mat.color.getHex();
      }
      // Clone once so tinting the player never mutates shared NPC garment materials!
      if (!obj.userData.rpMatCloned) {
        obj.material = mat.clone();
        obj.userData.rpMatCloned = true;
      }
      const m = obj.material as THREE.MeshStandardMaterial;
      if (outfitPreset.tintHex === null) {
        m.color.setHex(obj.userData.origDripHex as number);
      } else {
        m.color.setHex(outfitPreset.tintHex);
      }
    });
  }
}

/**
 * Generates a matte procedural spray-paint graffiti tag mesh for live wall/curb gang tagging.
 */
export function createGraffitiTagMesh(gang: GangId, alias: string, seed: number): THREE.Mesh {
  const g = GANGS[gang];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);

    // Spray mist under-glow splatter
    const grad = ctx.createRadialGradient(256, 126, 22, 256, 126, 225);
    grad.addColorStop(0, `${g.primaryHex}cc`);
    grad.addColorStop(0.65, `${g.primaryHex}44`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Aerosol paint drips
    ctx.fillStyle = g.accentHex;
    for (let i = 0; i < 16; i++) {
      const dx = 72 + ((seed * 37 + i * 29) % 368);
      const dy = 135 + ((i * 17) % 45);
      const len = 18 + ((seed + i * 13) % 44);
      ctx.fillRect(dx, dy, 4, len);
    }

    // Bold street wildstyle crew tag + player alias
    ctx.save();
    ctx.translate(256, 118);
    ctx.rotate(-0.07 + ((seed % 5) - 2) * 0.025);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 84px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#090b10';
    ctx.strokeText(g.shortName, 0, 0);
    ctx.fillStyle = g.accentHex;
    ctx.fillText(g.shortName, 0, 0);

    // Tag crown / underline swoosh
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-155, 52);
    ctx.quadraticCurveTo(0, 34, 165, 54);
    ctx.stroke();

    ctx.font = '800 32px Impact, Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#090b10';
    const cleanAlias = (alias || 'ZONE 6').toUpperCase().slice(0, 14);
    ctx.strokeText(`BY ${cleanAlias}`, 0, 74);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`BY ${cleanAlias}`, 0, 74);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.06,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.06,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.28), mat);
  mesh.userData.terrainConformed = true;
  return mesh;
}

/**
 * Builds a composite matte procedural leather basketball with dark channel grooves for live hoop shooting.
 */
export function createBasketballMesh(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c85b1b';
    ctx.fillRect(0, 0, 256, 128);
    // Pebbled leather grain
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,170,0.08)';
      ctx.fillRect((i * 53) % 256, (i * 29) % 128, 2, 2);
    }
    // Black rubber seam channels
    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(256, 64);
    ctx.moveTo(64, 0);
    ctx.lineTo(64, 128);
    ctx.moveTo(192, 0);
    ctx.lineTo(192, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.08,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), mat);
}
