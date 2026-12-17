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
  | 'painkiller_drip'
  | 'spray_can'
  | 'jerry_can';

export type RpOutfitId =
  | 'crew_classic'
  | 'all_black'
  | 'ice_white'
  | 'camo_olive'
  | 'burgundy_velour'
  | 'gold_drip';

export type RpChainId = 'none' | 'silver_cuban' | 'gold_cuban' | 'iced_pendant';

export type RpHatId = 'default' | 'fitted_cap' | 'durag' | 'gold_shades';

export type RpWalkStyle = 'standard' | 'strut' | 'lowkey';

export type RpChatMode = 'say' | 'me' | 'do' | 'shout';

export type CrewOrderMode = 'follow' | 'guard' | 'aggressive';

export interface PlayerDripConfig {
  outfit: RpOutfitId;
  chain: RpChainId;
  hat: RpHatId;
  walkStyle: RpWalkStyle;
  streetBio: string;
}

export interface RpInventory {
  streetPacks: number;
  sprayCans: number;
  backwoods: number;
  doubleCups: number;
  wingBoxes: number;
  jerryCans: number;
}

export interface RpChargeRecord {
  charge: string;
  count: number;
  lastZone: string;
}

export interface RpStats {
  diceWon: number;
  diceLost: number;
  diceNetCash: number;
  tagsSprayed: number;
  packsFlipped: number;
  hoopsMade: number;
  hoopsBestStreak: number;
  carsWashed: number;
  carsCustomized: number;
  dirtyLaundered: number;
}

export interface NpcInteractionOption {
  keyNum: string;
  id: string;
  label: string;
  sublabel: string;
  accent: string;
  disabled?: boolean;
}

export interface NpcInteractionMenu {
  targetId: string;
  targetName: string;
  targetRole: string;
  faction: FactionId;
  options: NpcInteractionOption[];
}

export interface CeeLoDiceState {
  open: boolean;
  opponentName: string;
  opponentFaction: FactionId;
  stake: number;
  playerDice: [number, number, number] | null;
  opponentDice: [number, number, number] | null;
  playerLabel: string;
  opponentLabel: string;
  outcome: 'idle' | 'win' | 'loss' | 'push' | 'reroll';
  statusLine: string;
  streak: number;
}

export interface AutoCustomsState {
  open: boolean;
  mode: 'garage' | 'car_wash';
  vehicleId: string;
  vehicleName: string;
  paintHex: string;
  underglowHex: string | null;
  armorLevel: number;
  turboLevel: number;
  hp: number;
  maxHp: number;
  fuel: number;
  isStolen: boolean;
}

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
  spray_can: {
    id: 'spray_can',
    label: '3-Pack Graffiti Spray Cans',
    effect: '+3 Spray Cans · Press [K] to tag walls (+Turf & Rep)',
    category: 'gear',
    cost: 45,
    accent: '#f43f5e',
  },
  jerry_can: {
    id: 'jerry_can',
    label: '5-Gallon Fuel Jerry Can',
    effect: '+1 Jerry Can in Pockets · Refuels any ride +65%',
    category: 'gear',
    cost: 55,
    accent: '#f59e0b',
  },
};

export const SHOP_INVENTORIES: Record<ShopType, StoreItemId[]> = {
  bodega: ['wings', 'drink', 'energy_drink', 'spray_can', 'jerry_can', 'ski_mask', 'ammo'],
  wings: ['wings', 'wing_combo', 'drink', 'fresh_cut', 'ski_mask'],
  liquor: ['henny_flask', 'backwood', 'energy_drink', 'spray_can', 'clear_heat'],
  armory: ['ammo', 'armor', 'heavy_armor', 'extended_mags', 'hollow_points', 'tactical_grip', 'spray_can'],
  clinic: ['bandage', 'meds', 'painkiller_drip', 'adrenaline', 'armor'],
  hideout_stash: ['ammo', 'armor', 'meds', 'backup', 'spray_can', 'jerry_can', 'clear_heat'],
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
  | 'sit'
  | 'smoke'
  | 'drink'
  | 'lay'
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
    name: 'Westside W & 4PF Stack',
    shortLabel: 'Westside W · 4PF',
    description: 'Stack the Westside W and 4PF pocket sign with Bankhead bounce',
    shout: 'Westside 4PF! Throwing up the W on Bankhead & Hollowell!',
  },
  eastside: {
    name: '4L Up & Zone 6 Stack',
    shortLabel: '4L Up · Zone 6',
    description: 'Chest thump into crisp 4L fingers and the Eastside Zone 6 stack',
    shout: 'Zone 6 4L! Throwing 4s up on Bouldercrest — we run the Eastside!',
  },
  edgewood: {
    name: 'YSL Slatt & Wipe-Nose',
    shortLabel: 'Slatt · Wipe-Nose',
    description: 'Throw sharp Slatt horns with the Zone 3 Slime wipe-nose sweep',
    shout: 'YSL Slime! Slatt — wipe your nose from Cleveland Ave to Edgewood!',
  },
  oldnatl: {
    name: 'Southside 85 & A-Town Cross',
    shortLabel: '85 South · A-Town',
    description: 'Lock the A-Town cross at the chest and throw up Southside 85s',
    shout: 'Southside 85s! Old Nat’l to College Park — we locked in!',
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
  | 'glock_switch_mod'
  | 'arp_binary_mod'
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
    cost: 250,
    tagline: 'Stock semi-auto 9mm G19 · add Switch in Mods for full-auto',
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
    tagline: 'Stock semi-auto 5.56 AR pistol · add Binary Trigger in Mods',
    tier: 'Elite',
  },
];

export const BLACK_MARKET_GEAR: {
  id: BlackMarketGearId;
  label: string;
  desc: string;
  cost: number;
  section: 'mod' | 'gear';
}[] = [
  {
    id: 'glock_switch_mod',
    label: 'G19 Auto Switch',
    desc: 'Compact rear auto-sear switch · converts stock G19 to 22.5/s full-auto',
    cost: 280,
    section: 'mod',
  },
  {
    id: 'arp_binary_mod',
    label: 'ARP Binary Trigger',
    desc: 'Fires on pull & release [N] with 16/s rapid binary cadence',
    cost: 360,
    section: 'mod',
  },
  {
    id: 'extended_mags',
    label: 'Extended & 33rd Stick Mags',
    desc: 'Fits 33rd stick mag on G19 & +50% capacity on all guns',
    cost: 380,
    section: 'mod',
  },
  {
    id: 'hollow_points',
    label: '+P Hollow-Point Rounds',
    desc: '+22% Bullet Damage on all guns',
    cost: 420,
    section: 'mod',
  },
  {
    id: 'tactical_grip',
    label: 'Compensator & Grip Kit',
    desc: '-32% Recoil & tighter aim spread',
    cost: 340,
    section: 'mod',
  },
  {
    id: 'ammo',
    label: 'Full Ammo Crate',
    desc: 'Refill mags & reserve for all owned guns',
    cost: 115,
    section: 'gear',
  },
  {
    id: 'armor',
    label: 'Level IIIA Kevlar Vest',
    desc: 'Restores ballistic armor up to 100',
    cost: 140,
    section: 'gear',
  },
  {
    id: 'ski_mask',
    label: 'Ski Mask / Shiesty',
    desc: '-35% ATL Heat gain · Toggle [H]',
    cost: 120,
    section: 'gear',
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
  fuel: number; // 0..100
  armorLevel: number;
  turboLevel: number;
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
    | 'vehicle_carjack'
    | 'car_wash'
    | 'gas_pump'
    | 'auto_customs'
    | 'basketball_hoop'
    | 'trap_table';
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
    name: 'Westside 4PF',
    shortName: '4PF',
    blockName: 'Bankhead Row',
    streetName: 'Hollowell Pkwy & West End NW',
    districtTag: 'Zone 1 Westside · Royal Blue',
    tagline: 'Royal blue Bankhead Scat Packs, West End walk-ups, 24H Liquor, and 4PF Studio Crib HQ.',
    primaryHex: '#2563EB',
    primaryColor: 0x1d4ed8,
    secondaryColor: 0x0f172a,
    accentHex: '#60A5FA',
    underglowHex: 0x3b82f6,
    carColor: 0x1e3a8a,
    spawnCenter: { x: 92, z: 0 },
    npcNames: [
      'Bankhead Loc',
      'Lil Westside',
      'Hollowell Jay',
      'Big 4PF',
      'Oakland Dre',
      'Baby Bank',
      'Meech NW',
      'Slick Beezy',
    ],
  },
  eastside: {
    id: 'eastside',
    name: 'Zone 6 4L',
    shortName: '4L',
    blockName: 'Bouldercrest Rd',
    streetName: 'Bouldercrest & Glenwood SE',
    districtTag: 'Zone 6 Eastside · Crimson Red',
    tagline: 'Red brick projects, burn-barrel cuts, Kirkwood trap houses, and Zone 6 4L HQ.',
    primaryHex: '#DC2626',
    primaryColor: 0xb91c1c,
    secondaryColor: 0x191315,
    accentHex: '#F87171',
    underglowHex: 0xef4444,
    carColor: 0x7f1d1d,
    spawnCenter: { x: -92, z: 0 },
    npcNames: [
      'Big 6',
      'Eastside Tre',
      'Bouldercrest Kev',
      'Lil Savage',
      'Zay 4L',
      'Glenwood D',
      'Rico Zone 6',
      'Redline Tone',
    ],
  },
  edgewood: {
    id: 'edgewood',
    name: 'YSL Slime',
    shortName: 'YSL',
    blockName: 'Edgewood & Zone 3',
    streetName: 'Edgewood Ave & Cleveland NE',
    districtTag: 'Zone 3 Midtown · Slime Green',
    tagline: 'North boulevard corner market, mid-rise brick rows, MARTA station, and YSL Slime Loft HQ.',
    primaryHex: '#16A34A',
    primaryColor: 0x15803d,
    secondaryColor: 0x111a14,
    accentHex: '#4ADE80',
    underglowHex: 0x22c55e,
    carColor: 0x14532d,
    spawnCenter: { x: 0, z: -132 },
    npcNames: [
      'Slimeball',
      'Lil Spider',
      'Green Dot',
      'Bleveland Jay',
      'Trey Slime',
      'Marlo ATL',
      'Spazz G',
      'Yung Slatt',
    ],
  },
  oldnatl: {
    id: 'oldnatl',
    name: 'Southside 85s',
    shortName: '85S',
    blockName: 'Old Nat’l Strip',
    streetName: 'Old National Hwy & Camp Creek S',
    districtTag: 'Zone 4 Southside · Black & Gold',
    tagline: 'Old National quick stop, Mechanicsville Customs, warehouse alleys, and Southside 85s HQ.',
    primaryHex: '#EAB308',
    primaryColor: 0xca8a04,
    secondaryColor: 0x1c1910,
    accentHex: '#FACC15',
    underglowHex: 0xfacc15,
    carColor: 0x854d0e,
    spawnCenter: { x: 0, z: 132 },
    npcNames: [
      'Southside Bo',
      'Old Nat’l Kev',
      '85 Mook',
      'College Park Dre',
      'Camp Creek Rico',
      'Lil Riverdale',
      'Choppa 85',
      'Big South',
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

export const GLOCK_SWITCH_MOD_STATS = {
  name: 'Glock 19 Switch',
  shortName: 'G19 Switch',
  category: '9mm Full-Auto Switch',
  fireRate: 22.5,
  automatic: true,
  magSize: 33,
  maxReserve: 198,
  spreadHip: 0.031,
  spreadAds: 0.0082,
  recoilPitch: 0.0155,
  recoilYaw: 0.0095,
} as const;

export const ARP_BINARY_MOD_STATS = {
  name: 'AR-P 5.56 Binary',
  shortName: 'AR-P Binary',
  category: '5.56 Binary Trigger',
  fireRate: 16.0,
  binaryTrigger: true,
} as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  glock_switch: {
    id: 'glock_switch',
    slot: 2,
    name: 'Glock 19',
    shortName: 'G19',
    category: '9mm Semi-Auto',
    damage: 34,
    headshotInstaKill: true,
    armorPenetration: 0.38,
    falloffStart: 22,
    falloffEnd: 68,
    minDamageMult: 0.52,
    adsFov: 54,
    fireRate: 7.8,
    automatic: false,
    magSize: 17,
    maxReserve: 136,
    reloadTime: 1.24,
    spreadHip: 0.022,
    spreadAds: 0.0054,
    recoilPitch: 0.0125,
    recoilYaw: 0.0052,
    pellets: 1,
    range: 95,
    moveSpeedMult: 1.07,
    tracerColor: 0xffd27a,
    soundRadius: 50,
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
    name: 'AR-P 5.56',
    shortName: 'AR-P 5.56',
    category: '5.56 Semi-Auto',
    damage: 44,
    headshotInstaKill: true,
    armorPenetration: 0.68,
    falloffStart: 56,
    falloffEnd: 140,
    minDamageMult: 0.82,
    adsFov: 40,
    fireRate: 6.4,
    automatic: false,
    binaryTrigger: false,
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
  customWaypoint: { x: number; z: number; label: string } | null;
  buildings: MinimapBuilding[];
  stores: StoreLocation[];
  hideouts: HideoutLocation[];
  trainStations: TrainStationLocation[];
  territories: TerritoryZone[];
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  zone: string;
  timestamp: string;
  caption: string;
}

export interface RingSecuritySnapshot {
  hqName: string;
  nearbyRivals: number;
  nearestThreatDist: number | null;
  homiesGuarding: number;
  activeAlert: string | null;
}

export interface CombatPopup {
  id: number;
  label: string;
  sublabel?: string;
  accent: string;
  opacity: number;
}

export interface WorldSpeechBubble {
  id: string;
  speaker: string;
  text: string;
  accent: string;
  screenX: number; // 0..100 viewport %
  screenY: number; // 0..100 viewport %
  scale: number;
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
    glockSwitch: boolean;
    arpBinary: boolean;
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
  worldBubbles: WorldSpeechBubble[];
  ringSecurity: RingSecuritySnapshot;
  studioBeatPlaying: boolean;
  studioBeatIndex: number;
  // Expanded Immersive Roleplay Systems
  dirtyCash: number;
  rpHubOpen: boolean;
  rpChatOpen: boolean;
  playerDrip: PlayerDripConfig;
  ownedDrip: { outfits: RpOutfitId[]; chains: RpChainId[]; hats: RpHatId[] };
  rpInventory: RpInventory;
  rpStats: RpStats;
  rapSheet: RpChargeRecord[];
  crewOrderMode: CrewOrderMode;
  npcInteractionMenu: NpcInteractionMenu | null;
  diceGame: CeeLoDiceState;
  autoCustoms: AutoCustomsState | null;
  hoopsStreak: number;
  minimap: MinimapData;
}
