export type GangId = 'eastside' | 'westend' | 'edgewood' | 'oldnatl';

export type FactionId = GangId | 'apd' | 'civilian';

export type WeaponId = 'glock_switch' | 'draco' | 'arp' | 'shotgun';
export type PrisonWeaponId = 'fists' | 'shank';

export type TimeOfDay = 'dusk' | 'midnight' | 'overcast';

export type CameraPerspective = 'tps' | 'fps';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type GamePhase = 'select' | 'playing' | 'paused' | 'dead';

export type ShopType =
  | 'bodega'
  | 'wings'
  | 'liquor'
  | 'armory'
  | 'clinic'
  | 'hideout_stash';

export type StoreItemId =
  | 'armor'
  | 'heavy_armor'
  | 'meds'
  | 'bandage'
  | 'ammo'
  | 'clear_heat'
  | 'backup'
  | 'wings'
  | 'wing_combo'
  | 'fresh_cut'
  | 'drink'
  | 'energy_drink'
  | 'ski_mask'
  | 'henny_flask'
  | 'backwood'
  | 'extended_mags'
  | 'hollow_points'
  | 'tactical_grip'
  | 'adrenaline'
  | 'painkiller_drip';

export interface StoreItemDef {
  id: StoreItemId;
  label: string;
  effect: string;
  category: 'gear' | 'upgrade' | 'consumable' | 'service';
  cost: number;
  accent: string;
}

export const STORE_CATALOG: Record<StoreItemId, StoreItemDef> = {
  armor: {
    id: 'armor',
    label: 'Level IIIA Kevlar Vest',
    effect: 'Restores Armor up to 100',
    category: 'gear',
    cost: 140,
    accent: '#38bdf8',
  },
  heavy_armor: {
    id: 'heavy_armor',
    label: 'Ceramic Plate Carrier',
    effect: 'Upgrades Max Armor to 150 & fills plates',
    category: 'upgrade',
    cost: 320,
    accent: '#60a5fa',
  },
  meds: {
    id: 'meds',
    label: 'Full Trauma Medkit',
    effect: 'Restores Health to 100%',
    category: 'consumable',
    cost: 95,
    accent: '#4ade80',
  },
  bandage: {
    id: 'bandage',
    label: 'Trauma Gauze Wrap',
    effect: 'Quick +45 Health patch-up',
    category: 'consumable',
    cost: 55,
    accent: '#4ade80',
  },
  ammo: {
    id: 'ammo',
    label: 'Full Ammo Crate',
    effect: 'Maxes mags & reserve on all weapons',
    category: 'gear',
    cost: 115,
    accent: '#facc15',
  },
  extended_mags: {
    id: 'extended_mags',
    label: 'Drum & Extended Mags',
    effect: '+50% Mag Capacity & Reserve on all guns',
    category: 'upgrade',
    cost: 380,
    accent: '#f59e0b',
  },
  hollow_points: {
    id: 'hollow_points',
    label: '+P Hollow-Point Rounds',
    effect: '+22% Bullet Damage on all weapons',
    category: 'upgrade',
    cost: 420,
    accent: '#ef4444',
  },
  tactical_grip: {
    id: 'tactical_grip',
    label: 'Compensator & Grip Kit',
    effect: '-32% Recoil & tighter aim spread',
    category: 'upgrade',
    cost: 340,
    accent: '#a78bfa',
  },
  clear_heat: {
    id: 'clear_heat',
    label: 'Lay Low / Bribe Dispatch',
    effect: 'Drops all Wanted Stars & calls off APD',
    category: 'service',
    cost: 280,
    accent: '#fbbf24',
  },
  backup: {
    id: 'backup',
    label: 'Call Block Backup',
    effect: 'Rallies 4 armed homies to slide with you',
    category: 'service',
    cost: 250,
    accent: '#f97316',
  },
  wings: {
    id: 'wings',
    label: '6pc Lemon Pepper Wings',
    effect: '+60 Hunger & +25 Health',
    category: 'consumable',
    cost: 35,
    accent: '#fb923c',
  },
  wing_combo: {
    id: 'wing_combo',
    label: '12pc Loaded Wing Combo',
    effect: 'Full Hunger, +50 Health & Full Stamina',
    category: 'consumable',
    cost: 75,
    accent: '#f97316',
  },
  fresh_cut: {
    id: 'fresh_cut',
    label: 'Fresh Fade & Lineup',
    effect: 'Drops 2 Wanted Stars · +25% Rep for 3m',
    category: 'service',
    cost: 140,
    accent: '#c084fc',
  },
  drink: {
    id: 'drink',
    label: 'Cold Corner Lemonade',
    effect: '+65 Thirst & +40 Stamina',
    category: 'consumable',
    cost: 20,
    accent: '#38bdf8',
  },
  energy_drink: {
    id: 'energy_drink',
    label: 'Zone 6 Rush Energy',
    effect: 'Full Thirst · +45% Stamina Regen (60s)',
    category: 'consumable',
    cost: 45,
    accent: '#22d3ee',
  },
  ski_mask: {
    id: 'ski_mask',
    label: 'Ski Mask / Shiesty',
    effect: '-35% ATL Heat gain · Toggle with H',
    category: 'gear',
    cost: 120,
    accent: '#a1a1aa',
  },
  henny_flask: {
    id: 'henny_flask',
    label: 'Top-Shelf Street Flask',
    effect: 'Grit: -25% Incoming Damage for 60s',
    category: 'consumable',
    cost: 95,
    accent: '#d97706',
  },
  backwood: {
    id: 'backwood',
    label: 'Zone 6 Cigar Wrap',
    effect: 'Steady Aim: -30% Recoil for 75s',
    category: 'consumable',
    cost: 80,
    accent: '#a3e635',
  },
  adrenaline: {
    id: 'adrenaline',
    label: 'Adrenaline Syringe',
    effect: '+22% Sprint Speed & Max Stamina (50s)',
    category: 'consumable',
    cost: 165,
    accent: '#f43f5e',
  },
  painkiller_drip: {
    id: 'painkiller_drip',
    label: 'Clinic Recovery IV Drip',
    effect: 'Passive +5 HP/sec healing for 60s',
    category: 'consumable',
    cost: 150,
    accent: '#10b981',
  },
};

export const SHOP_INVENTORIES: Record<ShopType, StoreItemId[]> = {
  bodega: ['wings', 'drink', 'energy_drink', 'bandage', 'ski_mask', 'ammo'],
  wings: ['wings', 'wing_combo', 'drink', 'fresh_cut', 'ski_mask'],
  liquor: ['henny_flask', 'backwood', 'energy_drink', 'drink', 'clear_heat'],
  armory: ['ammo', 'armor', 'heavy_armor', 'extended_mags', 'hollow_points', 'tactical_grip'],
  clinic: ['bandage', 'meds', 'painkiller_drip', 'adrenaline', 'armor'],
  hideout_stash: ['ammo', 'armor', 'meds', 'backup', 'clear_heat', 'ski_mask'],
};

export const SHOP_TYPE_META: Record<
  ShopType,
  { categoryLabel: string; accentHex: string; mapGlyph: string }
> = {
  bodega: { categoryLabel: 'Corner Bodega', accentHex: '#f59e0b', mapGlyph: '$' },
  wings: { categoryLabel: 'Kitchen & Barbershop', accentHex: '#fb923c', mapGlyph: 'W' },
  liquor: { categoryLabel: '24H Spirits & Smoke', accentHex: '#c084fc', mapGlyph: 'L' },
  armory: { categoryLabel: 'Underground Armory', accentHex: '#ef4444', mapGlyph: 'A' },
  clinic: { categoryLabel: 'Street Clinic & Rx', accentHex: '#10b981', mapGlyph: '+' },
  hideout_stash: { categoryLabel: 'Crew Safe House', accentHex: '#38bdf8', mapGlyph: 'H' },
};

export type WeatherMode = 'clear' | 'rain' | 'snow';

export type EmoteId =
  | 'none'
  | 'gang_sign'
  | 'hands_up'
  | 'flex_cash'
  | 'chill'
  | 'pushups';

export type HandSignPose =
  | 'relaxed'
  | 'open_palm'
  | 'fist'
  | 'cash_hold'
  | 'sign_westend'
  | 'sign_eastside'
  | 'sign_edgewood'
  | 'sign_oldnatl';

export const GANG_SIGN_INFO: Record<
  GangId,
  { name: string; shortLabel: string; description: string; shout: string }
> = {
  westend: {
    name: 'Grape C & Watts W',
    shortLabel: 'Grape C · Watts W',
    description: 'Stack the Grape C-claw and Watts W with West-Coast bounce',
    shout: 'Grape Street Crips! Throwing up the C & Watts W on the row!',
  },
  eastside: {
    name: '4th St. 4-Up & P-Stack',
    shortLabel: '4-Up · Piru P',
    description: 'Chest thump into 4-Up fingers and the Piru P-loop',
    shout: '4th Street Piru! Throwing 4s up — we run these blocks!',
  },
  edgewood: {
    name: 'Slime Slatt & Wipe-Nose',
    shortLabel: 'Slatt · Wipe-Nose',
    description: 'Throw sharp Slatt horns with the ATL Slime wipe-nose sweep',
    shout: 'ATL Slime! Slatt — wipe your nose on Edgewood Ave!',
  },
  oldnatl: {
    name: 'Hoover 3-Up & H-Cross',
    shortLabel: 'Hoover 3s · H-Cross',
    description: 'Lock the H-cross at the chest and snap out Hoover 30s 3-Up',
    shout: 'Hoover 30s! Crossing H and throwing 3s up on the Southside!',
  },
};

export type HustleType = 'package_drop' | 'corner_flip' | 'hit_contract' | 'store_collect';

export interface ActiveHustle {
  id: number;
  type: HustleType;
  title: string;
  subtitle: string;
  targetX: number;
  targetZ: number;
  targetName: string;
  rewardCash: number;
  rewardRep: number;
  progress: number; // 0..100 for hold/flip hustles
  timeLeft: number;
}

export interface PhoneMessage {
  id: number;
  sender: string;
  role: string;
  faction: FactionId;
  text: string;
  timeLabel: string;
  unread: boolean;
}

export interface NewsItem {
  id: number;
  headline: string;
  category: 'shooting' | 'police' | 'turf' | 'street';
  faction: FactionId | 'neutral';
  timeLabel: string;
  createdAt: number;
}

export type BlackMarketGearId =
  | 'ammo'
  | 'armor'
  | 'ski_mask'
  | 'extended_mags'
  | 'hollow_points'
  | 'tactical_grip';

export interface BlackMarketWeaponOffer {
  id: WeaponId;
  cost: number;
  tagline: string;
  tier: 'Starter' | 'Close Range' | 'Heavy' | 'Elite';
}

export const BLACK_MARKET_WEAPONS: BlackMarketWeaponOffer[] = [
  {
    id: 'glock_switch',
    cost: 350,
    tagline: 'Concealed 9mm full-auto switch · 33rd stick mag',
    tier: 'Starter',
  },
  {
    id: 'shotgun',
    cost: 500,
    tagline: '12-gauge 9-pellet buckshot pump · brutal up close',
    tier: 'Close Range',
  },
  {
    id: 'draco',
    cost: 700,
    tagline: '7.62x39 compact AK pistol · punches through vests',
    tier: 'Heavy',
  },
  {
    id: 'arp',
    cost: 950,
    tagline: '5.56 AR pistol with live binary trigger [N]',
    tier: 'Elite',
  },
];

export const BLACK_MARKET_GEAR: {
  id: BlackMarketGearId;
  label: string;
  desc: string;
  cost: number;
}[] = [
  {
    id: 'ammo',
    label: 'Full Ammo Crate',
    desc: 'Refill mags & reserve for all owned guns',
    cost: 115,
  },
  {
    id: 'armor',
    label: 'Level IIIA Kevlar Vest',
    desc: 'Restores ballistic armor up to 100',
    cost: 140,
  },
  {
    id: 'ski_mask',
    label: 'Ski Mask / Shiesty',
    desc: '-35% ATL Heat gain · Toggle [H]',
    cost: 120,
  },
  {
    id: 'extended_mags',
    label: 'Drum & Extended Mags',
    desc: '+50% Mag Capacity & Reserve on all guns',
    cost: 380,
  },
  {
    id: 'hollow_points',
    label: '+P Hollow-Point Rounds',
    desc: '+22% Bullet Damage on all guns',
    cost: 420,
  },
  {
    id: 'tactical_grip',
    label: 'Compensator & Grip Kit',
    desc: '-32% Recoil & tighter aim spread',
    cost: 340,
  },
];

export type PoliceStatus = 'clear' | 'pursuit' | 'searching';
export type PrisonRegime = 'rec_time' | 'lockdown';

export type VehicleStyle = 'charger' | 'suv' | 'pickup' | 'box_truck' | 'apd_cruiser';

export interface DrivingVehicleHud {
  name: string;
  style: VehicleStyle;
  speedMph: number;
  gear: string;
  rpmPct: number;
  radioStation: string;
  hp: number;
  maxHp: number;
  headlightsOn: boolean;
  sirenOn: boolean;
  canSiren: boolean;
  isStolen: boolean;
}

export interface DistrictReveal {
  name: string;
  subtitle: string;
  accent: string;
  opacity: number;
}

export interface NearbyRpPrompt {
  kind:
    | 'homie'
    | 'civilian'
    | 'inmate'
    | 'hustle_point'
    | 'prison_workout'
    | 'prison_bail'
    | 'prison_work'
    | 'prison_meal'
    | 'vehicle_enter'
    | 'vehicle_carjack';
  label: string;
  sublabel: string;
  targetId?: string;
}

export interface StoreLocation {
  id: string;
  name: string;
  subtitle: string;
  shopType: ShopType;
  x: number;
  z: number;
  gang?: GangId;
  isHideout?: boolean;
}

export interface HideoutLocation {
  id: string;
  gang: GangId;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface TrainStationLocation {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface TerritoryZone {
  id: string;
  name: string;
  subtitle: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  owner: GangId | 'neutral';
  /** 0..100 live takeover progress toward capturingGang */
  captureProgress: number;
  capturingGang: GangId | null;
  contested: boolean;
  incomePerTick: number;
}

export interface GangConfig {
  id: GangId;
  name: string;
  shortName: string;
  blockName: string;
  streetName: string;
  districtTag: string;
  tagline: string;
  primaryHex: string;
  primaryColor: number;
  secondaryColor: number;
  accentHex: string;
  underglowHex: number;
  carColor: number;
  spawnCenter: { x: number; z: number };
  npcNames: string[];
}

export const GANG_ORDER: GangId[] = ['westend', 'eastside', 'edgewood', 'oldnatl'];

export const GANGS: Record<GangId, GangConfig> = {
  westend: {
    id: 'westend',
    name: 'Grape Street Crips',
    shortName: 'GRAPE',
    blockName: 'Grape St. Row',
    streetName: 'Grape St. & Bankhead NW',
    districtTag: 'East Row · Grape Purple',
    tagline: 'Grape purple custom rides, Bankhead walk-ups, 24H Liquor, and Grape St. Crib HQ.',
    primaryHex: '#9333EA',
    primaryColor: 0x7e22ce,
    secondaryColor: 0x16111f,
    accentHex: '#C084FC',
    underglowHex: 0xa855f7,
    carColor: 0x581c87,
    spawnCenter: { x: 92, z: 0 },
    npcNames: [
      'Grape Loc',
      'Lil Watts',
      'Big G-Loc',
      'C-Loc 103',
      'P-Nut',
      'Baby Grape',
      'Tray Loc',
      'Scoop G',
    ],
  },
  eastside: {
    id: 'eastside',
    name: '4th Street Pirus',
    shortName: 'PIRU',
    blockName: '4th St. Projects',
    streetName: '4th St. & Bouldercrest SE',
    districtTag: 'West Blocks · Piru Red',
    tagline: 'Red brick projects, burn-barrel alleys, basketball courts, and 4th St. Piru HQ.',
    primaryHex: '#DC2626',
    primaryColor: 0xb91c1c,
    secondaryColor: 0x191315,
    accentHex: '#F87171',
    underglowHex: 0xef4444,
    carColor: 0x7f1d1d,
    spawnCenter: { x: -92, z: 0 },
    npcNames: [
      'Big Piru',
      '4th St. Tre',
      'Red Flame',
      'Lil B-Red',
      'Zay Piru',
      'D-Block',
      'Rico 4th',
      'Slick Tone',
    ],
  },
  edgewood: {
    id: 'edgewood',
    name: 'ATL Slime',
    shortName: 'SLIME',
    blockName: 'Slime Midtown',
    streetName: 'Edgewood Ave NE',
    districtTag: 'North City · Slime Green',
    tagline: 'North boulevard corner market, mid-rise brick rows, El-Train station, and ATL Slime Loft HQ.',
    primaryHex: '#16A34A',
    primaryColor: 0x15803d,
    secondaryColor: 0x111a14,
    accentHex: '#4ADE80',
    underglowHex: 0x22c55e,
    carColor: 0x14532d,
    spawnCenter: { x: 0, z: -132 },
    npcNames: [
      'Slimeball',
      'Lil Gunna',
      'Green Dot',
      'Northside Jay',
      'Trey Slime',
      'Marlo ATL',
      'Spazz G',
    ],
  },
  oldnatl: {
    id: 'oldnatl',
    name: 'Hoover 30s',
    shortName: 'HOOVER',
    blockName: 'Hoover 30s Strip',
    streetName: 'Hoover Ave & Old Nat’l S',
    districtTag: 'Southside · Hoover Orange',
    tagline: 'Southside quick stop, car wash cuts, warehouse alleys, and Hoover 30s Trap HQ.',
    primaryHex: '#F97316',
    primaryColor: 0xea580c,
    secondaryColor: 0x1f140d,
    accentHex: '#FB923C',
    underglowHex: 0xf97316,
    carColor: 0x9a3412,
    spawnCenter: { x: 0, z: 132 },
    npcNames: [
      'Groove 30',
      'Orange Rag',
      'Hoover Bo',
      'Lil 30',
      'Mook H30',
      'Choppa 30',
      'Killa Kev',
    ],
  },
};

export const CIVILIAN_NAMES: string[] = [
  'Marcus',
  'Devon',
  'Keisha',
  'Andre',
  'Tasha',
  'Malik',
  'Darnell',
  'Brianna',
  'Shawn',
  'Tyrese',
  'Jordan',
  'Chris',
];

export function getFactionAccent(faction: FactionId | 'neutral'): string {
  if (faction === 'apd') return '#38BDF8';
  if (faction === 'civilian' || faction === 'neutral') return '#D4D4D8';
  return GANGS[faction].accentHex;
}

export function getFactionColorHex(faction: FactionId | 'neutral'): string {
  if (faction === 'apd') return '#38BDF8';
  if (faction === 'civilian' || faction === 'neutral') return '#71717A';
  return GANGS[faction].primaryHex;
}

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  shortName: string;
  category: string;
  damage: number;
  headshotInstaKill: boolean;
  armorPenetration: number; // 0..1 fraction of damage bypassing ballistic vests
  falloffStart: number; // meters before damage begins dropping
  falloffEnd: number; // meters at minimum damage multiplier
  minDamageMult: number; // minimum damage fraction at max falloff
  adsFov: number; // per-weapon optical ADS field of view
  fireRate: number; // rounds per second
  automatic: boolean;
  binaryTrigger?: boolean; // fires on trigger pull AND trigger release!
  magSize: number;
  maxReserve: number;
  reloadTime: number; // seconds
  spreadHip: number; // radians
  spreadAds: number; // radians
  recoilPitch: number;
  recoilYaw: number;
  pellets: number;
  range: number;
  moveSpeedMult: number;
  tracerColor: number;
  soundRadius: number; // meters that gunfire alerts rivals
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  glock_switch: {
    id: 'glock_switch',
    slot: 2,
    name: 'Glock 19 Switch',
    shortName: 'G19 Switch',
    category: '9mm Full-Auto Switch',
    damage: 34,
    headshotInstaKill: true,
    armorPenetration: 0.38,
    falloffStart: 22,
    falloffEnd: 68,
    minDamageMult: 0.52,
    adsFov: 54,
    fireRate: 22.5,
    automatic: true,
    magSize: 33,
    maxReserve: 198,
    reloadTime: 1.32,
    spreadHip: 0.031,
    spreadAds: 0.0082,
    recoilPitch: 0.0155,
    recoilYaw: 0.0095,
    pellets: 1,
    range: 95,
    moveSpeedMult: 1.07,
    tracerColor: 0xffd27a,
    soundRadius: 52,
  },
  draco: {
    id: 'draco',
    slot: 1,
    name: 'Micro Draco 7.62',
    shortName: 'Micro Draco',
    category: '7.62x39 Semi-Auto',
    damage: 42,
    headshotInstaKill: true,
    armorPenetration: 0.78,
    falloffStart: 42,
    falloffEnd: 118,
    minDamageMult: 0.76,
    adsFov: 44,
    fireRate: 13.2,
    automatic: false,
    magSize: 30,
    maxReserve: 180,
    reloadTime: 1.55,
    spreadHip: 0.024,
    spreadAds: 0.005,
    recoilPitch: 0.023,
    recoilYaw: 0.0095,
    pellets: 1,
    range: 150,
    moveSpeedMult: 0.99,
    tracerColor: 0xffc857,
    soundRadius: 68, // Micro Draco barks across the whole residential block
  },
  arp: {
    id: 'arp',
    slot: 3,
    name: 'AR-P 5.56 Binary',
    shortName: 'AR-P Binary',
    category: '5.56 Binary Trigger',
    damage: 44,
    headshotInstaKill: true,
    armorPenetration: 0.68,
    falloffStart: 56,
    falloffEnd: 140,
    minDamageMult: 0.82,
    adsFov: 40,
    fireRate: 16.0,
    automatic: false,
    binaryTrigger: true,
    magSize: 30,
    maxReserve: 180,
    reloadTime: 1.7,
    spreadHip: 0.021,
    spreadAds: 0.0026,
    recoilPitch: 0.0145,
    recoilYaw: 0.006,
    pellets: 1,
    range: 170,
    moveSpeedMult: 0.98,
    tracerColor: 0xffe49e,
    soundRadius: 62,
  },
  shotgun: {
    id: 'shotgun',
    slot: 4,
    name: 'Mossberg 500 Pump',
    shortName: 'M500 Pump',
    category: '12-Gauge Buckshot',
    damage: 28,
    headshotInstaKill: true,
    armorPenetration: 0.48,
    falloffStart: 13,
    falloffEnd: 42,
    minDamageMult: 0.34,
    adsFov: 52,
    fireRate: 1.38,
    automatic: false,
    magSize: 8,
    maxReserve: 40,
    reloadTime: 2.05,
    spreadHip: 0.068,
    spreadAds: 0.042,
    recoilPitch: 0.064,
    recoilYaw: 0.02,
    pellets: 9,
    range: 52,
    moveSpeedMult: 0.95,
    tracerColor: 0xffc864,
    soundRadius: 54,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['draco', 'glock_switch', 'arp', 'shotgun'];

export interface RosterEntry {
  name: string;
  tag: string;
  color: string;
  isAlly: boolean;
  isPlayer?: boolean;
}

export interface StreetChatterEntry {
  id: number;
  speaker: string;
  faction: FactionId;
  text: string;
  timestamp: number;
}

export interface MinimapBuilding {
  x: number;
  z: number;
  w: number;
  d: number;
  gang?: GangId;
}

export interface MinimapEntity {
  x: number;
  z: number;
  yaw?: number;
  faction: FactionId;
  firing: boolean;
  followingPlayer?: boolean;
}

export type StreetEventType = 'driveby' | 'creeping' | 'turf_raid';

export interface ActiveStreetEvent {
  id: number;
  type: StreetEventType;
  title: string;
  subtitle: string;
  faction: GangId;
  x: number;
  z: number;
  remaining: number;
  total: number;
  vehicleHpPct?: number;
  rewardCash: number;
  rewardRep: number;
  timeLeft: number;
}

export interface MinimapVehicleBlip {
  x: number;
  z: number;
  yaw: number;
  faction: GangId;
  firing: boolean;
}

export interface MinimapMovingActor {
  x: number;
  z: number;
  yaw: number;
  style?: VehicleStyle;
  isPlayerCar?: boolean;
  parked?: boolean;
}

export interface MinimapCruiserBlip {
  x: number;
  z: number;
  yaw: number;
  code3: boolean;
}

export interface MinimapData {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  playerGang: GangId;
  wantedLevel: number;
  isAds: boolean;
  zoneName: string;
  entities: MinimapEntity[];
  vehicles: MinimapVehicleBlip[];
  policeCruisers: MinimapCruiserBlip[];
  ambientVehicles: MinimapMovingActor[];
  elTrain: MinimapMovingActor | null;
  helicopter: MinimapMovingActor | null;
  activeEvent: { type: StreetEventType; faction: GangId; x: number; z: number } | null;
  hustleWaypoint: { x: number; z: number; label: string } | null;
  buildings: MinimapBuilding[];
  stores: StoreLocation[];
  hideouts: HideoutLocation[];
  trainStations: TrainStationLocation[];
  territories: TerritoryZone[];
}

export interface CombatPopup {
  id: number;
  label: string;
  sublabel?: string;
  accent: string;
  opacity: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  playerGang: GangId;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  hunger: number; // 0..100
  thirst: number; // 0..100
  inBush: boolean;
  isVaulting: boolean;
  nearFenceVault: boolean;
  nearbyRoster: RosterEntry[];
  cash: number;
  bankCash: number;
  rep: number;
  rank: string;
  streetAlias: string;
  hustlesCompleted: number;
  wantedLevel: number; // 0..5 Stars
  policeStatus: PoliceStatus;
  arpBinaryMode: boolean;
  kills: number;
  deaths: number;
  streak: number;
  bodiesThisLife: number;
  bestBodiesInLife: number;
  weaponId: WeaponId;
  ownedWeapons: WeaponId[];
  ammoInMag: number;
  ammoReserve: number;
  reloading: boolean;
  reloadProgress: number;
  holstered: boolean;
  isAds: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  crosshairSpread: number; // pixels
  zoneName: string;
  districtOwner: string;
  activeTerritory: TerritoryZone | null;
  activeEvent: ActiveStreetEvent | null;
  ownedHoodCount: number;
  totalHoodCount: number;
  territoryMapOpen: boolean;
  nearStore: StoreLocation | null;
  storeOpen: boolean;
  pointerLocked: boolean;
  perspective: CameraPerspective;
  graphicsQuality: GraphicsQuality;
  hitmarkerType: 'none' | 'body' | 'head' | 'kill';
  damageFlash: number; // 0..1
  damageAngle: number; // radians relative to player forward (0=front, +PI/2=right, PI=back, -PI/2=left)
  damageIndicators: { id: number; angle: number; opacity: number }[];
  combatPopups: CombatPopup[];
  chatter: StreetChatterEntry[];
  rallyCooldown: number;
  rallyActiveCount: number;
  respawnTimer: number;
  bannerMessage: string | null;
  // Police arrest & Prison system
  arrestProgress: number; // 0..1 while APD officer is cuffing player
  inPrison: boolean;
  prisonTimeLeft: number; // seconds remaining on sentence
  prisonBlock: 'Block A' | 'Block B' | 'Guard Hall';
  prisonFloor: 1 | 2;
  prisonBodies: number; // bodies caught inside prison (each adds time)
  prisonInitialBodies: number; // street bodies that set the sentence
  prisonRegime: PrisonRegime;
  prisonBailCost: number;
  prisonChargesLabel: string;
  prisonGoodBehavior: boolean;
  prisonGuardsAlert: boolean;
  playerInmateNumber: string;
  hasShank: boolean;
  prisonWeapon: PrisonWeaponId;
  nearShank: boolean;
  bustedNotice: string | null;
  // Roleplay & Immersion systems
  phoneOpen: boolean;
  emoteWheelOpen: boolean;
  activeEmote: EmoteId;
  hasSkiMask: boolean;
  wearingMask: boolean;
  flashlightOn: boolean;
  policeScannerOn: boolean;
  weather: WeatherMode;
  clockText: string;
  unreadMessages: number;
  phoneMessages: PhoneMessage[];
  newsFeed: NewsItem[];
  activeHustle: ActiveHustle | null;
  nearbyRpPrompt: NearbyRpPrompt | null;
  workoutBuffTimer: number;
  effectiveMagSize: number;
  upgrades: {
    extendedMags: boolean;
    hollowPoints: boolean;
    tacticalGrip: boolean;
    heavyArmor: boolean;
  };
  activeBuffs: {
    id: string;
    label: string;
    timeLeft: number;
    accent: string;
  }[];
  drivingVehicle: DrivingVehicleHud | null;
  deploySwoopActive: boolean;
  slowMoActive: boolean;
  districtReveal: DistrictReveal | null;
  radioToast: string | null;
  minimap: MinimapData;
}
