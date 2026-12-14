import * as THREE from 'three';
import {
  ActiveHustle,
  ActiveStreetEvent,
  BLACK_MARKET_GEAR,
  BLACK_MARKET_WEAPONS,
  BlackMarketGearId,
  CameraPerspective,
  CIVILIAN_NAMES,
  CombatPopup,
  DistrictReveal,
  DrivingVehicleHud,
  EmoteId,
  FactionId,
  GANG_ORDER,
  GANG_SIGN_INFO,
  GANGS,
  GamePhase,
  GangId,
  getFactionAccent,
  GraphicsQuality,
  HandSignPose,
  HudSnapshot,
  HustleType,
  MinimapCruiserBlip,
  MinimapEntity,
  MinimapVehicleBlip,
  NearbyRpPrompt,
  NewsItem,
  PhoneMessage,
  PoliceStatus,
  PrisonRegime,
  PrisonWeaponId,
  RosterEntry,
  SHOP_INVENTORIES,
  STORE_CATALOG,
  StoreItemId,
  StoreLocation,
  StreetChatterEntry,
  StreetEventType,
  TerritoryZone,
  TimeOfDay,
  VehicleStyle,
  WEAPON_ORDER,
  WEAPONS,
  WeaponId,
  WeatherMode,
} from './types';
import {
  BuiltPrison,
  FpsPrisonMeleeRig,
  InmateRig,
  PrisonGuardRig,
  PrisonShankSpawn,
  buildFpsPrisonMeleeRig,
  buildInmateModel,
  buildPrisonGuardModel,
  buildPrisonInterior,
  generateInmateNumber,
  getPrisonFloorHeight,
  getPrisonLocationInfo,
} from './prisonBuilder';
import { CAR_RADIO_STATIONS, SoundEngine } from './audio';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  buildCharacterModel,
  buildDriveByShooter,
  buildFpsArmsRig,
  buildHelicopterModel,
  buildVehicleDriver,
  buildVehicleModel,
  buildWeaponModel,
  CharacterPbrMaps,
  CharacterRig,
  DriveByShooterRig,
  FpsArmsRig,
  HelicopterRig,
  HitZone,
  VehicleRig,
  WeaponRig,
} from './models';
import { buildAtlantaMap, BuiltCityMap, ChillHabit, HangoutSeat, WorldBoxCollider } from './mapBuilder';
import {
  calibrateWorldMaterials,
  CinematicPostPipeline,
  createAtmosphericSkyMaterial,
  createUrbanEnvironmentMaps,
  updateAtmosphericSkyUniforms,
} from './postprocessing';
import { optimizeStaticCityMeshes } from './staticBatcher';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _smokeOrigin = new THREE.Vector3();

interface DriveableVehicle {
  id: string;
  name: string;
  style: VehicleStyle;
  group: THREE.Group;
  rig: VehicleRig | null;
  driverMesh: THREE.Group | null;
  driverFaction: FactionId | null;
  driverVariant: number;
  mode: 'traffic' | 'parked' | 'player';
  waypoints: { x: number; z: number }[];
  segIdx: number;
  segT: number;
  speed: number;
  curSpeed: number;
  x: number;
  z: number;
  yaw: number;
  steerAngle: number;
  wheelSpin: number;
  pitchTilt: number;
  rollTilt: number;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brakeDecel: number;
  turnRate: number;
  collisionRadius: number;
  hp: number;
  maxHp: number;
  headlightsOn: boolean;
  sirenOn: boolean;
  isStolen: boolean;
  everDrivenByPlayer: boolean;
  hornCooldown: number;
  driftSmokeTimer: number;
  crashCooldown: number;
  ramCooldown: number;
}
const _v3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _losA = new THREE.Vector3();
const _losB = new THREE.Vector3();
const _losDir = new THREE.Vector3();
const _bulletOrigin = new THREE.Vector3();
const _bulletEnd = new THREE.Vector3();
const _bulletDir = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _decalUp = new THREE.Vector3(0, 0, 1);
const _decalQuat = new THREE.Quaternion();
const _objQuat = new THREE.Quaternion();
const _aimNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

interface TracerVfx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface SparkVfx {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface ShellVfx {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface SmokeVfx {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  drag: number;
  baseOpacity: number;
  warmFade: boolean;
}

interface PickupItem {
  id: number;
  kind: 'cash' | 'armor';
  mesh: THREE.Group;
  x: number;
  z: number;
  life: number;
}

interface NpcActor {
  id: string;
  name: string;
  faction: FactionId;
  isApd: boolean;
  isCivilian: boolean;
  weaponId: WeaponId;
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  targetX: number;
  targetZ: number;
  aiThinkTimer: number;
  fireCooldown: number;
  burstRemaining: number;
  burstPause: number;
  magAmmo: number;
  reloadingTimer: number;
  crouching: boolean;
  coverTimer: number;
  panicTimer: number;
  chatterCooldown: number;
  strafeDir: number;
  walkPhase: number;
  muzzleFlashTimer: number;
  hitFlashTimer: number;
  firingRecentlyTimer: number;
  followingPlayer: boolean;
  signTimer?: number;
  deathTilt: number;
  deadBodyTimer: number;
  flinchTimer: number;
  flinchZone: HitZone;
  deathFallPitch: number;
  deathFallRoll: number;
  role:
    | 'block_guard'
    | 'cut_runner'
    | 'patrol'
    | 'apd_swat'
    | 'civilian'
    | 'turf_chiller'
    | 'event_creeper'
    | 'event_raider';
  alertTimer: number;
  postSpotIndex: number;
  isEventNpc?: boolean;
  eventId?: number;
  cachedTargetIsPlayer?: boolean;
  cachedTargetNpcId?: string | null;
  seat?: HangoutSeat | null;
  isSeated?: boolean;
  chillHabit?: 'none' | ChillHabit;
  chillPhase?: number;
  smokePuffCooldown?: number;
}

interface PrisonInmateActor {
  id: string;
  name: string;
  inmateNumber: string;
  gang: GangId;
  rig: InmateRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  homeBlock: 'Block A' | 'Block B';
  homeFloor: 1 | 2;
  targetX: number;
  targetY: number;
  targetZ: number;
  aiThinkTimer: number;
  attackCooldown: number;
  swingTimer: number;
  swingLeft: boolean;
  walkPhase: number;
  hitFlashTimer: number;
  aggroTimer: number;
  chatterCooldown: number;
  hasShank: boolean;
  deathTilt: number;
  deadBodyTimer: number;
}

interface PrisonGuardActor {
  id: string;
  badgeNumber: string;
  name: string;
  rig: PrisonGuardRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  floor: 1 | 2;
  targetX: number;
  targetY: number;
  targetZ: number;
  aiThinkTimer: number;
  attackCooldown: number;
  swingTimer: number;
  walkPhase: number;
  chatterCooldown: number;
  warnedContrabandTimer: number;
  alertTimer: number;
}

interface DriveByVehicle {
  id: number;
  faction: GangId;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  leftFlash: THREE.Sprite;
  rightFlash: THREE.Sprite;
  leftShooter: DriveByShooterRig;
  rightShooter: DriveByShooterRig;
  leftLean: number;
  rightLean: number;
  recoilKick: number;
  x: number;
  z: number;
  yaw: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  endCoord: number;
  hp: number;
  maxHp: number;
  speed: number;
  fireCooldown: number;
  burstLeft: number;
  burstPause: number;
  flashTimer: number;
  firingRecently: number;
  smokeAccum: number;
  honkedNear: boolean;
  wrecked: boolean;
  wreckTimer: number;
}

interface InternalStreetEvent {
  id: number;
  type: StreetEventType;
  title: string;
  subtitle: string;
  faction: GangId;
  x: number;
  z: number;
  total: number;
  rewardCash: number;
  rewardRep: number;
  timeLeft: number;
  npcIds: string[];
  vehicle: DriveByVehicle | null;
  targetZoneId?: string;
}

interface WeaponAmmoState {
  inMag: number;
  reserve: number;
}

interface BloodDropletVfx {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  floorY: number;
  active: boolean;
  life: number;
  maxLife: number;
  baseScale: number;
  canSplatter: boolean;
}

interface BloodMistVfx {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface BloodDecalVfx {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  startScale: number;
  targetScale: number;
  growDuration: number;
  baseOpacity: number;
}

export class TrenchesEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private postPipeline: CinematicPostPipeline | null = null;
  private urbanEnvMaps: Record<TimeOfDay, THREE.Texture>;
  private graphicsQuality: GraphicsQuality = 'high';
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sound = new SoundEngine();
  private textures: ProceduralTextureSet;
  private pbrMaps: CharacterPbrMaps;
  private map: BuiltCityMap;

  private isSoftwareGl: boolean;
  private frameId = 0;
  private frameCounter = 0;
  private disposed = false;
  private lastTime = performance.now();
  private hudEmitAccum = 0;
  private breatheTime = 0;

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private muzzleLight: THREE.PointLight;
  private streetPointLights: THREE.PointLight[] = [];
  private skyDomeMat!: THREE.ShaderMaterial;
  private skyDomeMesh!: THREE.Mesh;
  private ambientMotes: THREE.Points | null = null;
  private ambientMotesMat: THREE.PointsMaterial | null = null;
  private timeOfDay: TimeOfDay = 'overcast';
  private tallColliders: WorldBoxCollider[] = [];
  private solidColliders: WorldBoxCollider[] = [];
  private lastShadowSnapX = 9999;
  private lastShadowSnapZ = 9999;

  // Game phase & state
  private phase: GamePhase = 'select';
  private playerGang: GangId = 'westend';
  private perspective: CameraPerspective = 'tps';
  private sensitivity = 1.0;

  // Saints Row 2 Territory & Live City State
  private territories: TerritoryZone[] = [];
  private territoryMapOpen = false;
  private hoodIncomeTimer = 25;
  private elTrainSegIdx = 0;
  private elTrainSegT = 0.5;
  private elTrainPauseTimer = 0;

  // Player state
  private playerRig: CharacterRig | null = null;
  private fpsViewHolder = new THREE.Group();
  private fpsArms: FpsArmsRig | null = null;
  private fpsWeapons: Partial<Record<WeaponId, WeaponRig>> = {};
  private playerX = 50;
  private playerY = 0;
  private playerZ = 62;
  private playerVelY = 0;
  private playerOnGround = true;
  private playerYaw = Math.PI / 2;
  private playerPitch = 0;
  private playerHealth = 100;
  private playerArmor = 50;
  private playerMaxArmor = 100;
  private playerStamina = 100;
  private playerHunger = 100;
  private playerThirst = 100;
  // Armory permanent-session upgrades & Shop timed buffs
  private hasHeavyArmor = false;
  private hasExtendedMags = false;
  private hasHollowPoints = false;
  private hasTacticalGrip = false;
  private gritBuffTimer = 0;
  private steadyAimTimer = 0;
  private adrenalineTimer = 0;
  private regenDripTimer = 0;
  private repBoostTimer = 0;
  private energyDrinkTimer = 0;
  private vaultTimer = 0;
  private vaultDuration = 0.48;
  private isFenceVault = false;
  private vaultDirX = 0;
  private vaultDirZ = -1;
  private nearFenceVault = false;
  private playerInBush = false;
  private playerFiredRecently = 0;
  private bushRustleCooldown = 0;
  private playerCash = 500;
  private bankCash = 250;
  private playerRep = 0;
  private streetAlias = 'Zone 6 Youngin';
  private hustlesCompleted = 0;
  private wantedHeat = 0; // 0..100 -> 0..5 GTA Stars
  private heatDecayDelay = 0;
  private sirenTimer = 6;
  private holstered = false;
  private tauntTimer = 0;
  private storeOpen = false;
  private nearStore: StoreLocation | null = null;
  private playerKills = 0;
  private playerDeaths = 0;
  private playerStreak = 0;
  private bodiesThisLife = 0;
  private bestBodiesInLife = 0;
  private playerWalkPhase = 0;
  private playerFootstepAccum = 0;
  private playerRespawnTimer = 0;

  // Roleplay & Immersion State
  private phoneOpen = false;
  private emoteWheelOpen = false;
  private activeEmote: EmoteId = 'none';
  private emoteTimer = 0;
  private emoteElapsed = 0;
  private emoteCamBlend = 0;
  private pushupLastRep = 0;
  private workoutBuffTimer = 0;
  private workoutPrisonCooldown = 0;
  private hasSkiMask = false;
  private wearingMask = false;
  private flashlightOn = false;
  private flashlightSpot!: THREE.SpotLight;
  private flashlightTarget!: THREE.Object3D;
  private policeScannerOn = true;
  private scannerTimer = 18;
  private weather: WeatherMode = 'clear';
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private rainCount = 0;
  private rainThunderTimer = 16;
  private snowPoints!: THREE.Points;
  private snowPositions!: Float32Array;
  private snowSeeds!: Float32Array;
  private snowCount = 0;
  private snowTime = 0;
  private gameClockMinutes = 19 * 60 + 30;
  private phoneMessages: PhoneMessage[] = [];
  private nextPhoneMsgId = 1;
  private newsFeed: NewsItem[] = [];
  private nextNewsId = 1;
  private activeHustle: ActiveHustle | null = null;
  private activeHustleTargetNpcId: string | null = null;
  private nextHustleId = 1;
  private hustleBeaconGroup!: THREE.Group;
  private hustleBeaconRing!: THREE.Mesh;
  private nearbyRpPrompt: NearbyRpPrompt | null = null;
  private npcInteractCooldowns = new Map<string, number>();

  // Weapons & gunplay state (player spawns UNARMED and buys guns off the Black Market phone app!)
  private ownedWeapons = new Set<WeaponId>();
  private unarmedNoticeCooldown = 0;
  private currentWeapon: WeaponId = 'glock_switch';
  private ammo: Record<WeaponId, WeaponAmmoState> = {
    glock_switch: { inMag: WEAPONS.glock_switch.magSize, reserve: WEAPONS.glock_switch.maxReserve },
    draco: { inMag: WEAPONS.draco.magSize, reserve: WEAPONS.draco.maxReserve },
    arp: { inMag: WEAPONS.arp.magSize, reserve: WEAPONS.arp.maxReserve },
    shotgun: { inMag: WEAPONS.shotgun.magSize, reserve: WEAPONS.shotgun.maxReserve },
  };
  private fireCooldown = 0;
  private reloading = false;
  private reloadTimer = 0;
  private isFiring = false;
  private semiAutoLock = false;
  private arpBinaryMode = true;
  private binaryReleaseArmed = false;
  private binaryReleasePending = false;
  private isAds = false;
  private adsBlend = 0;
  private recoilPitchOffset = 0;
  private recoilYawOffset = 0;
  private weaponKickZ = 0;
  private weaponKickRotX = 0;
  private weaponSlideKick = 0;
  private magFeedPulse = 0;
  private drawAnim = 0;
  private bloom = 0;
  private playerMuzzleFlashTimer = 0;
  private fovCurrent = 68;
  private fovPunch = 0;
  private cameraShake = 0;
  private camRollSmooth = 0;
  private landingDip = 0;
  private eyeHeightSmooth = 1.66;
  private fpsSprintBlend = 0;
  private fpsLookSwayX = 0;
  private fpsLookSwayY = 0;
  private weaponKickRoll = 0;
  private fpsWallPullback = 0;
  private camPosSmooth = new THREE.Vector3();

  // Hit feedback & UI state
  private hitmarkerType: 'none' | 'body' | 'head' | 'kill' = 'none';
  private hitmarkerTimer = 0;
  private damageFlash = 0;
  private damageAngle = 0;
  private damageIndicators: {
    id: number;
    sourceX: number;
    sourceZ: number;
    life: number;
    maxLife: number;
  }[] = [];
  private nextDamageIndicatorId = 1;
  private chatter: StreetChatterEntry[] = [];
  private nextChatterId = 1;
  private ambientChatterTimer = 7;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private multiKillCount = 0;
  private multiKillTimer = 0;
  private combatPopups: {
    id: number;
    label: string;
    sublabel?: string;
    accent: string;
    life: number;
    maxLife: number;
  }[] = [];
  private nextCombatPopupId = 1;

  // Living City World Ambience & Driveable Urban Vehicle Fleet
  private helicopter: HelicopterRig | null = null;
  private heliAngle = 0.65;
  private ambientTraffic: DriveableVehicle[] = [];
  private drivingVehicle: DriveableVehicle | null = null;
  private lastPlayerVehicleId: string | null = null;
  private vehicleCamYawOffset = 0;
  private vehicleCamPitch = 0.22;
  private vehicleCamLookIdle = 0;
  private vehicleCamSmoothPos = new THREE.Vector3();
  private vehicleCamInit = false;
  private policeCruisers: {
    group: THREE.Group;
    waypoints: { x: number; z: number }[];
    segIdx: number;
    segT: number;
    speed: number;
    curSpeed: number;
    hornCooldown: number;
    sirenCooldown: number;
    code3: boolean;
  }[] = [];
  private policeStatus: PoliceStatus = 'clear';
  private lastKnownPlayerX = 0;
  private lastKnownPlayerZ = 0;
  private policeSightTimer = 0;
  private pending911Timer = 0;
  private pending911Heat = 0;
  private pending911X = 0;
  private pending911Z = 0;
  private crimesAssaults = 0;
  private crimesCopAssaults = 0;
  private crimesHomicides = 0;
  private crimesCarjackings = 0;
  private manholeSteam: {
    sprite: THREE.Sprite;
    baseX: number;
    baseZ: number;
    phase: number;
    speed: number;
  }[] = [];
  private bulletHolePool: THREE.Mesh[] = [];
  private bulletHoleCursor = 0;
  private bulletHoleGeo = new THREE.CircleGeometry(0.068, 8);
  private bulletHoleMat = new THREE.MeshBasicMaterial({
    color: 0x0b0c0e,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Police arrest & Fulton County Prison system
  private prison!: BuiltPrison;
  private inPrison = false;
  private prisonTimeLeft = 0;
  private prisonBodies = 0;
  private prisonInitialBodies = 0;
  private playerInmateNumber = generateInmateNumber();
  private playerInmateRig: InmateRig | null = null;
  private fpsPrisonRig: FpsPrisonMeleeRig | null = null;
  private hasShank = false;
  private prisonWeapon: PrisonWeaponId = 'fists';
  private nearShank: PrisonShankSpawn | null = null;
  private meleeCooldown = 0;
  private meleeSwingTimer = 0;
  private meleeSwingLeft = false;
  private arrestProgress = 0;
  private arrestCuffSfxPlayed = false;
  private bustedNotice: string | null = null;
  private bustedNoticeTimer = 0;
  private inmates: PrisonInmateActor[] = [];
  private prisonGuards: PrisonGuardActor[] = [];
  private prisonRegime: PrisonRegime = 'rec_time';
  private prisonLockdownTimer = 0;
  private prisonInfractions = 0;
  private prisonBailCost = 200;
  private prisonChargesLabel = 'Disorderly Conduct';
  private prisonWorkCooldown = 0;
  private prisonMealClaimed = false;
  private prisonGuardsAlert = false;

  // Rally crew ability
  private rallyCooldown = 0;
  private rallyTimer = 0;

  // NPCs, Dynamic Street Events & VFX pools
  private npcs: NpcActor[] = [];
  private npcById = new Map<string, NpcActor>();
  private npcHitboxes: THREE.Object3D[] = [];
  private activeStreetEvent: InternalStreetEvent | null = null;
  private nextStreetEventId = 1;
  private nextStreetEventTimer = 14;
  private lastStreetEventType: StreetEventType | null = null;
  private driveByHitboxes: THREE.Object3D[] = [];
  private driveByHitboxGeo = new THREE.BoxGeometry(2.4, 1.85, 5.15);
  private driveByHitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  private tracers: TracerVfx[] = [];
  private sparks: SparkVfx[] = [];
  private shells: ShellVfx[] = [];
  private smokePool: SmokeVfx[] = [];
  private smokePoolCursor = 0;
  private bloodDropletPool: BloodDropletVfx[] = [];
  private bloodDropletCursor = 0;
  private bloodMistPool: BloodMistVfx[] = [];
  private bloodMistCursor = 0;
  private bloodDecalPool: BloodDecalVfx[] = [];
  private bloodDecalCursor = 0;
  private pickups: PickupItem[] = [];
  private nextPickupId = 1;

  // Input state
  private keys = new Set<string>();
  private pointerLocked = false;
  private pointerLockRequestInFlight = false;
  private programmaticUnlock = false;
  private lastPointerUnlockAt = 0;
  private isDraggingLook = false;
  private flyoverAngle = 0;
  private flyoverFocusX = 0;
  private flyoverFocusZ = 0;
  private flyoverTargetX = 0;
  private flyoverTargetZ = 0;
  private flyoverFocusedGang = false;

  // AAA Cinematic Camera, Slow-Mo, District Reveal & Car Radio state
  private deploySwoopTimer = 0;
  private readonly deploySwoopDuration = 1.15;
  private deploySwoopStartPos = new THREE.Vector3();
  private deploySwoopStartLook = new THREE.Vector3();
  private deploySwoopEndPos = new THREE.Vector3();
  private deploySwoopEndLook = new THREE.Vector3();
  private deploySwoopCurLook = new THREE.Vector3();
  private slowMoTimer = 0;
  private slowMoBlend = 0;
  private deathOrbitAngle = 0;
  private lastDistrictName = '';
  private districtReveal: {
    name: string;
    subtitle: string;
    accent: string;
    timer: number;
    maxTimer: number;
  } | null = null;
  private carRadioStationIdx = 1;
  private radioToast: string | null = null;
  private radioToastTimer = 0;

  // Shared VFX & Pickup geometries/materials (zero per-shot or per-kill allocations!)
  private tracerGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 5, 1, true);
  private tracerMats = new Map<number, THREE.MeshBasicMaterial>();
  private sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
  private sparkMats = new Map<number, THREE.MeshBasicMaterial>();
  private shellGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.04, 6);
  private shellMat = new THREE.MeshStandardMaterial({
    color: 0xdcb448,
    metalness: 0.9,
    roughness: 0.25,
  });
  private bloodDropGeo = new THREE.SphereGeometry(0.032, 6, 5);
  private bloodDropMatDark = new THREE.MeshStandardMaterial({
    color: 0x5c0508,
    roughness: 0.18,
    metalness: 0.08,
  });
  private bloodDropMatBright = new THREE.MeshStandardMaterial({
    color: 0xa60b12,
    roughness: 0.2,
    metalness: 0.06,
  });
  private bloodDecalGeo = new THREE.PlaneGeometry(1, 1);
  private cashStackGeo = new THREE.BoxGeometry(0.42, 0.16, 0.24);
  private cashBandGeo = new THREE.BoxGeometry(0.12, 0.17, 0.25);
  private armorPlateGeo = new THREE.BoxGeometry(0.38, 0.42, 0.16);
  private armorCrossGeo = new THREE.BoxGeometry(0.22, 0.08, 0.18);
  private cashMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x0a4d22, roughness: 0.86, envMapIntensity: 0.22 });
  private cashBandMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8, envMapIntensity: 0.22 });
  private armorMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x102a66, roughness: 0.72, metalness: 0.15, envMapIntensity: 0.28 });
  private armorCrossMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Bound event listeners for clean removal
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundPointerLockChange: () => void;
  private boundResize: () => void;
  private boundFullscreenChange: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private boundContextLost: (e: Event) => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // Software WebGL detection (strictly per renderer string)
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = Math.max(1, container.clientWidth || window.innerWidth);
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(initW, initH, false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(68, initW / initH, 0.04, 340);
    this.scene.add(this.camera);
    _raycaster.camera = this.camera;

    // Procedural Time-of-Day Urban HDR Environment Maps (PMREM IBL for realistic reflections on cars, wet roads & gun steel)
    this.urbanEnvMaps = createUrbanEnvironmentMaps(this.renderer);
    this.scene.environment = this.urbanEnvMaps[this.timeOfDay];

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x7c8db8, 0x2b2420, 0.72);
    this.scene.add(this.hemiLight);

    this.tracerGeo.rotateX(Math.PI / 2);

    this.sunLight = new THREE.DirectionalLight(0xffa463, 1.9);
    this.sunLight.position.set(-55, 65, 38);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = this.isSoftwareGl ? 512 : 2048;
    this.sunLight.shadow.mapSize.height = this.isSoftwareGl ? 512 : 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 195;
    const d = 40;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.022;
    this.sunLight.shadow.radius = 2.4;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x6488d4, 0.45);
    this.rimLight.position.set(60, 42, -55);
    this.scene.add(this.rimLight);

    // Dynamic player muzzle flash point light (kept permanently in scene to avoid shader recompiles on fire)
    this.muzzleLight = new THREE.PointLight(0xffb85c, 0, 14, 2);
    this.scene.add(this.muzzleLight);

    // Warm sodium streetlight point lights (attached ONLY in Midnight mode so Daytime/Dusk shaders stay blazing fast!)
    const lampSpots: [number, number][] = [
      [0, -92],
      [0, 0],
      [0, 92],
      [-86, 0],
      [86, 0],
    ];
    for (const [lx, lz] of lampSpots) {
      const pl = new THREE.PointLight(0xffae52, 2.1, 36, 2.0);
      pl.position.set(lx, 7.6, lz);
      this.streetPointLights.push(pl);
    }

    // Textures, Shared Character PBR Maps & Atlanta Big City Map
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createProceduralTextures(maxAniso);
    this.pbrMaps = {
      fabricNormal: this.textures.fabricNormal,
      fabricRoughness: this.textures.fabricRoughness,
      metalNormal: this.textures.metalNormal,
      metalRoughness: this.textures.metalRoughness,
      skinNormal: this.textures.skinNormal,
    };

    // Live Procedural GLSL Atmospheric Sky Dome (Rayleigh/Mie scattering, drifting FBM clouds & twinkling stars)
    this.skyDomeMat = createAtmosphericSkyMaterial();
    this.skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 20), this.skyDomeMat);
    this.skyDomeMesh.renderOrder = -1;
    this.skyDomeMesh.frustumCulled = false;
    this.scene.add(this.skyDomeMesh);

    this.map = buildAtlantaMap(this.scene, this.textures);
    calibrateWorldMaterials(this.scene);
    for (const entry of this.map.wetSurfaceMaterials) {
      entry.dryRoughness = Math.max(0.84, entry.mat.roughness);
      entry.dryEnv = Math.min(0.24, entry.mat.envMapIntensity);
      entry.mat.roughness = entry.dryRoughness;
      entry.mat.envMapIntensity = entry.dryEnv;
    }
    for (const entry of this.map.snowSurfaceMaterials) {
      entry.dryRoughness = Math.max(0.84, entry.mat.roughness);
      entry.dryEnv = Math.min(0.24, entry.mat.envMapIntensity);
      entry.mat.roughness = entry.dryRoughness;
      entry.mat.envMapIntensity = entry.dryEnv;
    }
    this.territories = this.map.territories.map((t) => ({ ...t }));

    // Pre-filter solid non-vaultable colliders (buildings, hideout walls, houses, SUVs, barriers, dumpsters) for exact LOS, bullet & camera AABB slab checks
    this.tallColliders = this.map.colliders.filter((b) => !b.vaultable && b.maxY >= 0.45);
    this.solidColliders = this.tallColliders;

    // Spatial-chunked static city mesh batcher: collapses thousands of static draw calls into ~160-220 frustum-culled batches!
    optimizeStaticCityMeshes(this.scene, {
      excludeRoots: [
        this.camera,
        this.skyDomeMesh,
        this.map.elTrainGroup,
        this.map.ferrisWheelGroup,
        ...this.map.skylineBeacons,
        ...this.map.streetLightCones,
      ],
      excludeMeshes: this.map.raycastMeshes,
      protectedMaterials: [
        ...this.map.emissiveMaterials,
        this.map.puddleMat,
        ...this.map.wetSurfaceMaterials.map((w) => w.mat),
        ...this.map.snowSurfaceMaterials.map((s) => s.mat),
      ],
      chunkSize: 88,
    });

    // Subtle Drifting Urban Atmospheric Motes (sunlit dust in daytime/dusk, warm floating embers/fireflies at midnight)
    if (!this.isSoftwareGl) {
      const moteCount = 140;
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (Math.random() - 0.5) * 68;
        motePos[i * 3 + 1] = 0.8 + Math.random() * 14.5;
        motePos[i * 3 + 2] = (Math.random() - 0.5) * 68;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      this.ambientMotesMat = new THREE.PointsMaterial({
        map: this.textures.glowHalo,
        color: 0xfff3d4,
        size: 0.34,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      this.ambientMotes = new THREE.Points(moteGeo, this.ambientMotesMat);
      this.ambientMotes.frustumCulled = false;
      this.scene.add(this.ambientMotes);
    }

    // Build isolated 2-floor, 2-block (Block A & B) Fulton County Jail interior AFTER city batching
    this.prison = buildPrisonInterior();
    calibrateWorldMaterials(this.prison.root);
    this.scene.add(this.prison.root);

    // Pre-allocate zero-GC Smoke & Blood VFX Pools (no per-shot material creation/disposal!)
    this.initSmokePool(this.isSoftwareGl ? 24 : 48);
    this.initBloodPools(
      this.isSoftwareGl ? 56 : 104,
      this.isSoftwareGl ? 16 : 28,
      this.isSoftwareGl ? 20 : 40
    );
    this.initBulletHolePool(this.isSoftwareGl ? 24 : 48);
    this.initLivingCity();
    this.initImmersionObjects();

    // Setup FPS viewmodel holder attached to camera (rebuilt to match player gang color on deploy)
    this.camera.add(this.fpsViewHolder);
    this.rebuildFpsWeapons();

    this.graphicsQuality = this.isSoftwareGl ? 'low' : 'high';
    this.applyTimeOfDay(this.timeOfDay);
    this.spawnInitialNpcs();

    if (!this.isSoftwareGl) {
      // High-FPS GPU Post-Processing Pipeline (Bloom + Filmic Grade on High; GTAO reserved for Ultra; direct pass on Low/Med)
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.postPipeline = new CinematicPostPipeline(
        this.renderer,
        this.scene,
        this.camera,
        w,
        h,
        this.graphicsQuality,
        this.timeOfDay
      );
      this.applyGraphicsQuality(this.graphicsQuality);
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundContextMenu = (e: MouseEvent) => e.preventDefault();
    this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundFullscreenChange = () => {
      this.handleResize();
      requestAnimationFrame(() => this.handleResize());
      window.setTimeout(() => {
        if (!this.disposed) this.handleResize();
      }, 120);
    };
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('resize', this.boundResize);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    document.addEventListener('fullscreenchange', this.boundFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.boundFullscreenChange);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.boundContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);

    this.handleResize();
    this.emitHud();
    this.startLoop();
  }

  // --- PUBLIC API FOR REACT UI ---

  public previewGang(gang: GangId): void {
    const center = GANGS[gang].spawnCenter;
    this.flyoverTargetX = center.x;
    this.flyoverTargetZ = center.z;
    this.flyoverFocusedGang = true;
  }

  public startGame(gang: GangId, timeOfDay: TimeOfDay): void {
    this.sound.unlock();
    this.playerGang = gang;
    this.setTimeOfDay(timeOfDay);
    this.phase = 'playing';

    // Capture live aerial flyover camera for smooth GTA V cloud-to-street deploy swoop
    this.deploySwoopStartPos.copy(this.camera.position);
    this.deploySwoopStartLook.set(this.flyoverFocusX, 6, this.flyoverFocusZ);
    this.deploySwoopTimer = this.deploySwoopDuration;
    this.slowMoTimer = 0;
    this.slowMoBlend = 0;
    this.lastDistrictName = GANGS[gang].blockName;
    this.districtReveal = {
      name: GANGS[gang].blockName,
      subtitle: `${GANGS[gang].streetName} · ${GANGS[gang].name}`,
      accent: GANGS[gang].accentHex,
      timer: 3.1,
      maxTimer: 3.1,
    };
    this.sound.playDeploySwoop();
    this.playerKills = 0;
    this.playerDeaths = 0;
    this.playerStreak = 0;
    this.bodiesThisLife = 0;
    this.bestBodiesInLife = 0;
    this.playerCash = 500;
    this.bankCash = 250;
    this.playerRep = 0;
    this.playerHunger = 100;
    this.playerThirst = 100;
    this.hustlesCompleted = 0;
    this.wantedHeat = 0;
    this.heatDecayDelay = 0;
    this.policeStatus = 'clear';
    this.policeSightTimer = 0;
    this.pending911Timer = 0;
    this.pending911Heat = 0;
    this.crimesAssaults = 0;
    this.crimesCopAssaults = 0;
    this.crimesHomicides = 0;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.multiKillCount = 0;
    this.multiKillTimer = 0;
    this.combatPopups = [];
    this.ownedWeapons.clear();
    this.currentWeapon = 'glock_switch';
    this.holstered = true;
    this.unarmedNoticeCooldown = 0;
    this.tauntTimer = 0;
    this.storeOpen = false;
    this.territoryMapOpen = false;
    this.phoneOpen = false;
    this.emoteWheelOpen = false;
    this.activeEmote = 'none';
    this.emoteTimer = 0;
    this.workoutBuffTimer = 0;
    this.workoutPrisonCooldown = 0;
    this.playerMaxArmor = 100;
    this.hasHeavyArmor = false;
    this.hasExtendedMags = false;
    this.hasHollowPoints = false;
    this.hasTacticalGrip = false;
    this.gritBuffTimer = 0;
    this.steadyAimTimer = 0;
    this.adrenalineTimer = 0;
    this.regenDripTimer = 0;
    this.repBoostTimer = 0;
    this.energyDrinkTimer = 0;
    this.hasSkiMask = false;
    this.wearingMask = false;
    this.flashlightOn = false;
    if (this.flashlightSpot) this.flashlightSpot.visible = false;
    this.activeHustle = null;
    this.activeHustleTargetNpcId = null;
    if (this.hustleBeaconGroup) this.hustleBeaconGroup.visible = false;
    this.nearbyRpPrompt = null;
    this.npcInteractCooldowns.clear();
    this.phoneMessages = [];
    this.newsFeed = [];
    this.gameClockMinutes =
      timeOfDay === 'midnight' ? 23 * 60 + 15 : timeOfDay === 'dusk' ? 19 * 60 + 25 : 14 * 60 + 10;
    this.hoodIncomeTimer = 25;
    this.territories = this.map.territories.map((t) => ({ ...t }));
    this.nearStore = null;
    this.chatter = [];
    if (this.inPrison) {
      this.exitPrisonVisuals();
    }
    this.inPrison = false;
    this.prisonTimeLeft = 0;
    this.prisonBodies = 0;
    this.prisonInitialBodies = 0;
    this.hasShank = false;
    this.prisonWeapon = 'fists';
    this.nearShank = null;
    this.arrestProgress = 0;
    this.arrestCuffSfxPlayed = false;
    this.bustedNotice = null;
    this.bustedNoticeTimer = 0;
    this.playerInmateNumber = generateInmateNumber();
    this.clearStreetEvent();
    this.nextStreetEventTimer = 13;

    this.rebuildPlayerCharacter();
    this.rebuildFpsWeapons();
    this.respawnPlayer(true);
    this.resetNpcsForNewMatch();

    const rivalSeed = GANG_ORDER.find((g) => g !== gang) ?? 'eastside';
    this.pushNews(
      `APD STEPPING UP PATROLS ACROSS ZONE 6 AFTER REPORTS OF ${GANGS[rivalSeed].shortName} ACTIVITY NEAR PEACHTREE.`,
      'police',
      'apd'
    );
    this.pushNews(
      `TENSIONS HIGH ON ${GANGS[gang].blockName.toUpperCase()} — CREWS LOCKING DOWN BLOCKS TONIGHT.`,
      'street',
      gang
    );

    const introLines: Record<GangId, string> = {
      eastside: 'Posted outside 4th Street Pirus HQ unarmed — open your phone [P] and hit Black Market to grab a strap.',
      westend: 'Grape Street Crips HQ locked in — open your phone [P] → Black Market to buy your first piece.',
      edgewood: 'ATL Slime Loft HQ lit up on Edgewood Ave — pull out your phone [P] and cop a gun off Black Market.',
      oldnatl: 'Hoover 30s HQ live on the Southside Strip — open [P] → Black Market to arm up before sliding.',
    };
    this.pushChatter(GANGS[gang].npcNames[0], gang, introLines[gang]);
    this.pushPhoneMessage(
      'Black Market Plug',
      'Encrypted Drop',
      'civilian',
      `You spawned unarmed. Open the Black Market app on your phone [P] to buy a G19 Switch ($350), M500 Pump ($500), Micro Draco ($700), or AR-P Binary ($950).`,
      false
    );
    this.pushPhoneMessage(
      GANGS[gang].npcNames[0],
      `${GANGS[gang].shortName} OG`,
      gang,
      `Yo ${this.streetAlias} — run hustles on your phone [P] to stack cash fast, deposit to PayUp so APD can’t take it, and watch ATL News for live hits.`,
      false
    );
    this.showBanner(`UNARMED · Open Phone [P] → Black Market to Buy Your First Gun`);
    this.lockPointer();
    this.emitHud();
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.applyTimeOfDay(tod);
  }

  public getTimeOfDay(): TimeOfDay {
    return this.timeOfDay;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.applyGraphicsQuality(quality);
    this.emitHud();
  }

  public getGraphicsQuality(): GraphicsQuality {
    return this.graphicsQuality;
  }

  private applyGraphicsQuality(quality: GraphicsQuality): void {
    if (this.isSoftwareGl) {
      this.graphicsQuality = 'low';
      return;
    }
    this.graphicsQuality = quality;
    let shadowSize = 1024;
    let shadowBound = 46;
    let castShadows = true;

    if (quality === 'low') {
      castShadows = false;
    } else if (quality === 'medium') {
      shadowSize = 1024;
      shadowBound = 46;
      castShadows = true;
    } else if (quality === 'high') {
      shadowSize = 2048;
      shadowBound = 64;
      castShadows = true;
    } else {
      shadowSize = 2048;
      shadowBound = 78;
      castShadows = true;
    }

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(this.computeTargetPixelRatio(w, h));
    this.renderer.shadowMap.enabled = castShadows;
    this.renderer.shadowMap.autoUpdate = quality !== 'medium';
    if (quality === 'medium') {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.sunLight.castShadow = castShadows;
    this.sunLight.shadow.radius = quality === 'ultra' ? 2.4 : quality === 'high' ? 2.0 : 1.5;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    if (castShadows && this.sunLight.shadow.mapSize.width !== shadowSize) {
      this.sunLight.shadow.mapSize.width = shadowSize;
      this.sunLight.shadow.mapSize.height = shadowSize;
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    if (this.postPipeline) {
      this.postPipeline.setQuality(quality);
      this.postPipeline.setTimeOfDay(this.timeOfDay);
    }
    this.handleResize();
  }

  public setPerspective(mode: CameraPerspective): void {
    this.perspective = mode;
    this.syncWeaponVisibility();
    this.emitHud();
  }

  public togglePerspective(): void {
    this.setPerspective(this.perspective === 'tps' ? 'fps' : 'tps');
  }

  public setSensitivity(val: number): void {
    this.sensitivity = THREE.MathUtils.clamp(val, 0.3, 2.5);
  }

  public setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
  }

  public isMuted(): boolean {
    return this.sound.isMuted();
  }

  public resumeGame(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.sound.unlock();
      if (this.drivingVehicle) {
        this.sound.startVehicleEngine(
          this.drivingVehicle.style === 'pickup' || this.drivingVehicle.style === 'box_truck'
        );
        if (this.carRadioStationIdx > 0) {
          this.sound.setCarRadioStation(this.carRadioStationIdx, true);
        }
      }
      this.lockPointer();
      this.emitHud();
    }
  }

  public pauseGame(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.isFiring = false;
      this.isAds = false;
      this.keys.clear();
      this.sound.stopVehicleEngine();
      this.sound.stopCarRadio();
      if (document.pointerLockElement) {
        this.programmaticUnlock = true;
        document.exitPointerLock?.();
      }
      this.emitHud();
    }
  }

  public returnToGangSelect(): void {
    if (this.drivingVehicle) {
      this.exitCurrentVehicle(true);
    }
    this.sound.stopCarRadio();
    this.deploySwoopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoBlend = 0;
    this.districtReveal = null;
    this.radioToast = null;
    this.radioToastTimer = 0;
    if (this.inPrison) {
      this.exitPrisonVisuals();
      this.inPrison = false;
      this.applyTimeOfDay(this.timeOfDay);
    }
    this.phase = 'select';
    this.isFiring = false;
    this.isAds = false;
    this.storeOpen = false;
    this.territoryMapOpen = false;
    this.phoneOpen = false;
    this.emoteWheelOpen = false;
    this.activeEmote = 'none';
    this.emoteTimer = 0;
    this.emoteCamBlend = 0;
    this.damageFlash = 0;
    this.damageIndicators.length = 0;
    this.arrestProgress = 0;
    this.bustedNotice = null;
    this.bustedNoticeTimer = 0;
    this.keys.clear();
    this.clearStreetEvent();
    if (document.pointerLockElement) {
      this.programmaticUnlock = true;
      document.exitPointerLock?.();
    }
    this.syncWeaponVisibility();
    this.emitHud();
  }

  public lockPointer(): void {
    if (
      this.pointerLocked ||
      document.pointerLockElement === this.renderer.domElement ||
      this.pointerLockRequestInFlight
    ) {
      return;
    }
    // Chromium rejects pointer lock acquisition for ~1.25s right after a user exits via Esc
    if (this.lastPointerUnlockAt > 0 && performance.now() - this.lastPointerUnlockAt < 1300) {
      return;
    }
    try {
      const req = this.renderer.domElement.requestPointerLock?.() as unknown as
        | Promise<void>
        | undefined;
      if (req && typeof req.then === 'function') {
        this.pointerLockRequestInFlight = true;
        req.then(
          () => {
            this.pointerLockRequestInFlight = false;
          },
          () => {
            this.pointerLockRequestInFlight = false;
          }
        );
      }
    } catch {
      this.pointerLockRequestInFlight = false;
    }
  }

  public useArmorPlate(): void {
    if (this.phase !== 'playing') return;
    if (this.playerArmor >= 100 && this.playerHealth >= 100) return;
    const cost = 150;
    if (this.playerCash < cost) {
      this.showBanner('Need $150 street cash for Armor & Meds');
      return;
    }
    this.playerCash -= cost;
    this.playerArmor = Math.min(100, this.playerArmor + 50);
    this.playerHealth = Math.min(100, this.playerHealth + 35);
    this.sound.playPickup('armor');
    this.showBanner('Armor Plate Equipped (+50 Armor · +35 HP)');
    this.emitHud();
  }

  public rallyCrew(): void {
    if (this.phase !== 'playing' || this.rallyCooldown > 0) return;
    this.rallyCooldown = 18;
    this.rallyTimer = 18;
    const count = this.assignBackupHomies(3);
    this.sound.playRallySignal();
    this.pushChatter(
      'YOU',
      this.playerGang,
      `Yo ${GANGS[this.playerGang].shortName}, slide with me right now!`
    );
    this.showBanner(`${count} ${GANGS[this.playerGang].shortName} Homies Pushing With You`);
    this.emitHud();
  }

  private assignBackupHomies(maxCount: number): number {
    let count = 0;
    const friendlies = this.npcs
      .filter((n) => n.alive && n.faction === this.playerGang)
      .sort((a, b) => {
        const da = (a.x - this.playerX) ** 2 + (a.z - this.playerZ) ** 2;
        const db = (b.x - this.playerX) ** 2 + (b.z - this.playerZ) ** 2;
        return da - db;
      });

    for (const n of friendlies) {
      if (count < maxCount) {
        n.followingPlayer = true;
        count++;
      } else {
        n.followingPlayer = false;
      }
    }
    return count;
  }

  private hasAnyOwnedWeapon(): boolean {
    return this.ownedWeapons.size > 0;
  }

  private hasWeapon(wid: WeaponId): boolean {
    return this.ownedWeapons.has(wid);
  }

  public toggleHolster(): void {
    if (this.phase !== 'playing' || this.storeOpen) return;
    if (!this.hasAnyOwnedWeapon()) {
      this.holstered = true;
      this.sound.playEmptyClick();
      this.showBanner('Unarmed · Open Phone [P] → Black Market to Buy a Gun');
      this.emitHud();
      return;
    }
    this.holstered = !this.holstered;
    if (this.holstered) {
      this.isFiring = false;
      this.isAds = false;
      this.reloading = false;
      this.reloadTimer = 0;
      this.binaryReleaseArmed = false;
      this.binaryReleasePending = false;
    } else {
      this.drawAnim = 0.85;
    }
    this.sound.playHolster(this.holstered);
    this.syncWeaponVisibility();
    this.showBanner(
      this.holstered
        ? 'Weapon Concealed · Blend In & Scout Cuts'
        : `${WEAPONS[this.currentWeapon].shortName} Drawn`
    );
    this.emitHud();
  }

  public toggleArpBinaryMode(): void {
    if (
      this.phase !== 'playing' ||
      this.inPrison ||
      this.currentWeapon !== 'arp' ||
      !this.hasWeapon('arp')
    )
      return;
    this.arpBinaryMode = !this.arpBinaryMode;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.sound.playEmptyClick();
    this.fpsWeapons.arp?.setFireSelector?.(this.arpBinaryMode);
    if (this.playerRig && this.currentWeapon === 'arp') {
      this.playerRig.weaponRig.setFireSelector?.(this.arpBinaryMode);
    }
    this.showBanner(
      this.arpBinaryMode
        ? 'AR-P SELECTOR · BINARY [PULL + RELEASE]'
        : 'AR-P SELECTOR · SEMI-AUTO'
    );
    this.emitHud();
  }

  public triggerTaunt(): void {
    if (this.phase !== 'playing' || this.storeOpen || this.tauntTimer > 0) return;
    this.tauntTimer = 1.65;
    this.sound.playRallySignal();

    const tauntLines: Record<GangId, string[]> = {
      eastside: [
        '4th Street Pirus run the West Blocks! Pull up on the block!',
        'Piru red on every cut — who stepping on Peachtree?!',
      ],
      westend: [
        'Grape Street Crips run this whole city! Purple rags all day!',
        'Grape St. outside deep — come try to hold your hood!',
      ],
      edgewood: [
        'ATL Slime run Midtown North! Don’t come up North lacking!',
        'Slime green on Edgewood Ave — pull up!',
      ],
      oldnatl: [
        'Hoover 30s run the Southside Strip! Step past the Rail Corridor!',
        'Orange flags outside deep — watch them warehouse cuts!',
      ],
    };
    const pool = tauntLines[this.playerGang];
    this.pushChatter('YOU', this.playerGang, pool[Math.floor(Math.random() * pool.length)]);

    // Provoke & alert nearby rival crew members within 42m (locals stay neutral)
    let provoked = 0;
    for (const n of this.npcs) {
      if (!n.alive || n.isCivilian || n.faction === this.playerGang) continue;
      const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
      if (dSq < 42 * 42) {
        n.alertTimer = Math.max(n.alertTimer, 14);
        n.targetX = this.playerX;
        n.targetZ = this.playerZ;
        provoked++;
      }
    }
    this.playerRep += 5;

    // Throwing up your set inside a neutral or rival neighborhood triggers/pushes Hood Takeover!
    const here = this.getTerritoryAt(this.playerX, this.playerZ);
    if (here && here.owner !== this.playerGang) {
      this.advanceTerritoryCapture(here, this.playerGang, 18);
    }

    this.showBanner(
      provoked > 0
        ? `Threw Up ${GANGS[this.playerGang].shortName} · Provoked ${provoked} Opps (+5 Rep)`
        : here && here.owner !== this.playerGang
        ? `Claiming ${here.name} (${Math.round(here.captureProgress)}%) · +5 Rep`
        : `Repped ${GANGS[this.playerGang].name} (+5 Rep)`
    );
    this.emitHud();
  }

  public toggleTerritoryMap(): void {
    if (this.phase !== 'playing') return;
    if (this.territoryMapOpen) {
      this.closeTerritoryMap();
      return;
    }
    this.storeOpen = false;
    this.territoryMapOpen = true;
    this.isFiring = false;
    this.isAds = false;
    this.keys.clear();
    if (document.pointerLockElement) {
      this.programmaticUnlock = true;
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeTerritoryMap(): void {
    if (!this.territoryMapOpen) return;
    this.territoryMapOpen = false;
    this.lockPointer();
    this.emitHud();
  }

  public toggleStore(): void {
    if (this.phase !== 'playing') return;
    if (this.storeOpen) {
      this.closeStore();
      return;
    }
    if (!this.nearStore) return;
    this.territoryMapOpen = false;
    this.storeOpen = true;
    this.isFiring = false;
    this.isAds = false;
    this.keys.clear();
    if (document.pointerLockElement) {
      this.programmaticUnlock = true;
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeStore(): void {
    if (!this.storeOpen) return;
    this.storeOpen = false;
    this.lockPointer();
    this.emitHud();
  }

  private getEffectiveMagSize(wid: WeaponId): number {
    return Math.round(WEAPONS[wid].magSize * (this.hasExtendedMags ? 1.5 : 1));
  }

  private getEffectiveMaxReserve(wid: WeaponId): number {
    return Math.round(WEAPONS[wid].maxReserve * (this.hasExtendedMags ? 1.5 : 1));
  }

  public buyStoreItem(item: StoreItemId): void {
    if (this.phase !== 'playing' || !this.storeOpen || !this.nearStore) return;
    const allowedItems = SHOP_INVENTORIES[this.nearStore.shopType];
    if (!allowedItems.includes(item)) return;

    const def = STORE_CATALOG[item];
    const isOwnHideout = Boolean(this.nearStore.isHideout && this.nearStore.gang === this.playerGang);
    const cost = isOwnHideout ? Math.round(def.cost * 0.75) : def.cost;
    if (this.playerCash < cost) {
      this.showBanner(`Need $${cost} Street Cash`);
      return;
    }

    if (item === 'armor') {
      const targetCap = Math.max(100, this.playerMaxArmor);
      if (this.playerArmor >= targetCap) {
        this.showBanner(`Armor Already Full (${targetCap})`);
        return;
      }
      this.playerCash -= cost;
      this.playerArmor = Math.min(targetCap, Math.max(100, this.playerArmor + 100));
      this.sound.playPickup('armor');
      this.showBanner(`Kevlar Equipped (${Math.ceil(this.playerArmor)}/${targetCap} Armor)`);
    } else if (item === 'heavy_armor') {
      if (this.hasHeavyArmor && this.playerArmor >= 150) {
        this.showBanner('Ceramic Plate Carrier Already Full (150)');
        return;
      }
      this.playerCash -= cost;
      this.hasHeavyArmor = true;
      this.playerMaxArmor = 150;
      this.playerArmor = 150;
      this.sound.playPickup('armor');
      this.showBanner('Ceramic Plate Carrier Equipped (150 Max Armor)');
    } else if (item === 'meds') {
      if (this.playerHealth >= 100) {
        this.showBanner('Health Already Full');
        return;
      }
      this.playerCash -= cost;
      this.playerHealth = 100;
      this.sound.playPickup('armor');
      this.showBanner('Full Trauma Medkit Applied (100 HP)');
    } else if (item === 'bandage') {
      if (this.playerHealth >= 100) {
        this.showBanner('Health Already Full');
        return;
      }
      this.playerCash -= cost;
      this.playerHealth = Math.min(100, this.playerHealth + 45);
      this.sound.playPickup('armor');
      this.showBanner('Trauma Gauze Applied (+45 HP)');
    } else if (item === 'ammo') {
      if (!this.hasAnyOwnedWeapon()) {
        this.showBanner('Buy a Gun on the Black Market App [P] First');
        return;
      }
      this.playerCash -= cost;
      for (const wid of WEAPON_ORDER) {
        if (!this.ownedWeapons.has(wid)) continue;
        this.ammo[wid] = {
          inMag: this.getEffectiveMagSize(wid),
          reserve: this.getEffectiveMaxReserve(wid),
        };
      }
      this.sound.playReload('end');
      this.showBanner('Full Ammo Crate Restocked on Owned Weapons');
    } else if (item === 'extended_mags') {
      if (this.hasExtendedMags) {
        this.showBanner('Drum & Extended Mags Already Installed');
        return;
      }
      this.playerCash -= cost;
      this.hasExtendedMags = true;
      for (const wid of WEAPON_ORDER) {
        this.ammo[wid] = {
          inMag: this.getEffectiveMagSize(wid),
          reserve: this.getEffectiveMaxReserve(wid),
        };
      }
      this.sound.playReload('end');
      this.showBanner('Drum & Extended Mags Installed (+50% Capacity)');
    } else if (item === 'hollow_points') {
      if (this.hasHollowPoints) {
        this.showBanner('+P Hollow-Point Rounds Already Loaded');
        return;
      }
      this.playerCash -= cost;
      this.hasHollowPoints = true;
      this.sound.playReload('end');
      this.showBanner('+P Hollow-Points Loaded (+22% Weapon Damage)');
    } else if (item === 'tactical_grip') {
      if (this.hasTacticalGrip) {
        this.showBanner('Compensator & Grip Kit Already Installed');
        return;
      }
      this.playerCash -= cost;
      this.hasTacticalGrip = true;
      this.sound.playPickup('armor');
      this.showBanner('Compensator & Grip Installed (-32% Recoil)');
    } else if (item === 'clear_heat') {
      if (this.wantedHeat <= 0) {
        this.showBanner('No ATL Heat on You Right Now');
        return;
      }
      this.playerCash -= cost;
      this.wantedHeat = 0;
      this.heatDecayDelay = 0;
      this.withdrawApdUnits();
      this.sound.playPickup('cash');
      this.pushChatter(
        this.nearStore.name,
        this.playerGang,
        'Police scanner quiet — APD Task Force called off the block.'
      );
      this.showBanner('ATL Heat Cleared · 0 Stars');
    } else if (item === 'backup') {
      this.playerCash -= cost;
      this.rallyTimer = 26;
      const count = this.assignBackupHomies(4);
      this.sound.playRallySignal();
      this.pushChatter(
        GANGS[this.playerGang].npcNames[1],
        this.playerGang,
        'Say less — we sliding right behind you!'
      );
      this.showBanner(`${count} Block Shooters Riding With You`);
    } else if (item === 'wings') {
      this.playerCash -= cost;
      this.playerHunger = Math.min(100, this.playerHunger + 60);
      this.playerHealth = Math.min(100, this.playerHealth + 25);
      this.sound.playEatDrink(false);
      this.showBanner('Lemon Pepper Wings (+60 Hunger · +25 HP)');
    } else if (item === 'wing_combo') {
      this.playerCash -= cost;
      this.playerHunger = 100;
      this.playerHealth = Math.min(100, this.playerHealth + 50);
      this.playerStamina = 100;
      this.sound.playEatDrink(false);
      this.showBanner('12pc Loaded Wing Combo (Full Hunger · +50 HP)');
    } else if (item === 'fresh_cut') {
      this.playerCash -= cost;
      this.wantedHeat = Math.max(0, this.wantedHeat - 42);
      if (this.wantedHeat <= 0) this.withdrawApdUnits();
      this.repBoostTimer = 180;
      this.sound.playPickup('cash');
      this.showBanner('Fresh Fade & Lineup (-2 Stars · +25% Rep for 3m)');
    } else if (item === 'drink') {
      this.playerCash -= cost;
      this.playerThirst = Math.min(100, this.playerThirst + 65);
      this.playerStamina = Math.min(100, this.playerStamina + 40);
      this.sound.playEatDrink(true);
      this.showBanner('Cold Lemonade (+65 Thirst · +40 Stamina)');
    } else if (item === 'energy_drink') {
      this.playerCash -= cost;
      this.playerThirst = 100;
      this.playerStamina = 100;
      this.energyDrinkTimer = 60;
      this.sound.playEatDrink(true);
      this.showBanner('Zone 6 Rush Energy (+45% Stamina Regen · 60s)');
    } else if (item === 'ski_mask') {
      if (this.hasSkiMask) {
        this.showBanner('Already Own Ski Mask · Press [H] to Toggle');
        return;
      }
      this.playerCash -= cost;
      this.hasSkiMask = true;
      this.wearingMask = true;
      this.sound.playPickup('armor');
      this.showBanner('Ski Mask Equipped (-35% ATL Heat Gain · [H] Toggle)');
    } else if (item === 'henny_flask') {
      this.playerCash -= cost;
      this.gritBuffTimer = 60;
      this.playerThirst = Math.min(100, this.playerThirst + 25);
      this.sound.playEatDrink(true);
      this.showBanner('Street Flask Grit Active (-25% Incoming Damage · 60s)');
    } else if (item === 'backwood') {
      this.playerCash -= cost;
      this.steadyAimTimer = 75;
      this.sound.playEatDrink(false);
      this.showBanner('Steady Aim Active (-30% Recoil & Tighter Spread · 75s)');
    } else if (item === 'adrenaline') {
      this.playerCash -= cost;
      this.adrenalineTimer = 50;
      this.playerStamina = 100;
      this.sound.playPickup('armor');
      this.showBanner('Adrenaline Surge (+22% Sprint & Infinite Stamina · 50s)');
    } else if (item === 'painkiller_drip') {
      this.playerCash -= cost;
      this.regenDripTimer = 60;
      this.playerHealth = Math.min(100, this.playerHealth + 20);
      this.sound.playPickup('armor');
      this.showBanner('Recovery IV Drip Active (+5 HP/sec · 60s)');
    }

    this.emitHud();
  }

  // --- ROLEPLAY PUBLIC CONTROLS (BURNER PHONE, EMOTES, BANK, HUSTLES, WEATHER, MASK, FLASHLIGHT) ---

  public togglePhone(): void {
    if (this.phase !== 'playing') return;
    if (this.phoneOpen) {
      this.closePhone();
      return;
    }
    this.storeOpen = false;
    this.territoryMapOpen = false;
    this.emoteWheelOpen = false;
    this.phoneOpen = true;
    this.isFiring = false;
    this.isAds = false;
    this.keys.clear();
    for (const m of this.phoneMessages) m.unread = false;
    this.sound.playPhoneChime(false);
    if (document.pointerLockElement) {
      this.programmaticUnlock = true;
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closePhone(): void {
    if (!this.phoneOpen) return;
    this.phoneOpen = false;
    this.lockPointer();
    this.emitHud();
  }

  public toggleEmoteWheel(): void {
    if (this.phase !== 'playing') return;
    if (this.emoteWheelOpen) {
      this.closeEmoteWheel();
      return;
    }
    this.storeOpen = false;
    this.territoryMapOpen = false;
    this.phoneOpen = false;
    this.emoteWheelOpen = true;
    this.isFiring = false;
    this.isAds = false;
    this.keys.clear();
    if (document.pointerLockElement) {
      this.programmaticUnlock = true;
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeEmoteWheel(): void {
    if (!this.emoteWheelOpen) return;
    this.emoteWheelOpen = false;
    this.lockPointer();
    this.emitHud();
  }

  private getGangSignPose(gang: GangId): HandSignPose {
    if (gang === 'westend') return 'sign_westend';
    if (gang === 'eastside') return 'sign_eastside';
    if (gang === 'edgewood') return 'sign_edgewood';
    return 'sign_oldnatl';
  }

  public playEmote(emote: EmoteId): void {
    if (this.phase !== 'playing') return;
    this.emoteWheelOpen = false;
    this.activeEmote = emote;
    this.emoteElapsed = 0;
    this.pushupLastRep = 0;

    if (emote === 'none') {
      this.emoteTimer = 0;
      this.syncWeaponVisibility();
      this.lockPointer();
      this.emitHud();
      return;
    }

    this.isFiring = false;
    this.isAds = false;

    if (emote === 'gang_sign') {
      this.emoteTimer = 3.4;
      this.tauntTimer = 0;
      this.sound.playDapUp();
      const info = GANG_SIGN_INFO[this.playerGang];
      this.pushChatter(this.streetAlias, this.playerGang, info.shout);
      this.showBanner(`Throwing Up ${info.name}`);

      // Nearby friendly homies throw the same gang sign right back at you!
      if (!this.inPrison) {
        const replies: Record<GangId, string[]> = {
          westend: ['On Grape! Watts up!', 'Grape St. C-Sign all day!'],
          eastside: ['4s up! 4th St. Piru!', 'On Piru, we locked in!'],
          edgewood: ['Slatt! Wipe your nose!', 'ATL Slime on the block!'],
          oldnatl: ['3s up! On Hoover 30s!', 'Groove! Crossing H all day!'],
        };
        let replied = false;
        for (const n of this.npcs) {
          if (!n.alive || n.faction !== this.playerGang) continue;
          const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
          if (dSq <= 16 * 16) {
            n.signTimer = 2.8;
            n.yaw = Math.atan2(-(this.playerX - n.x), -(this.playerZ - n.z));
            if (!replied) {
              const pool = replies[this.playerGang];
              this.pushChatter(n.name, this.playerGang, pool[Math.floor(Math.random() * pool.length)]);
              replied = true;
            }
          }
        }
      }
    } else if (emote === 'hands_up') {
      this.emoteTimer = 6.5;
      this.holstered = true;
      this.pushChatter(this.streetAlias, this.playerGang, 'Hands up! Don’t shoot, I’m unarmed!');
      this.showBanner('Hands Up · Surrendering (APD Gives -15s Cooperation Cut)');
    } else if (emote === 'flex_cash') {
      this.emoteTimer = 3.8;
      this.sound.playPickup('cash');
      this.pushChatter(
        this.streetAlias,
        this.playerGang,
        `Check the wrist & the racks — $${(this.playerCash + this.bankCash).toLocaleString()} stacked up.`
      );
      this.showBanner(`Flexing Gold Watch & $${this.playerCash.toLocaleString()} Cash`);
    } else if (emote === 'chill') {
      this.emoteTimer = 8.5;
      this.holstered = true;
      this.showBanner('Chilling on the Block · Faster Stamina & Heat Cooldown');
    } else if (emote === 'pushups') {
      this.emoteTimer = 5.0;
      this.holstered = true;
      this.showBanner(
        this.inPrison
          ? 'Cellblock Workout · Push-Up Set in Progress...'
          : 'Hitting Push-Ups · Stamina & Melee Buff Incoming...'
      );
    }

    this.syncWeaponVisibility();
    this.lockPointer();
    this.emitHud();
  }

  public toggleSkiMask(): void {
    if (this.inPrison) {
      this.showBanner('No Ski Masks Allowed Inside Fulton County Jail');
      return;
    }
    if (!this.hasSkiMask) {
      this.showBanner('Buy a Ski Mask ($120) at any Corner Store first');
      return;
    }
    this.wearingMask = !this.wearingMask;
    this.sound.playHolster(this.wearingMask);
    this.showBanner(
      this.wearingMask
        ? 'Ski Mask Pulled Down (-35% ATL Heat Gain)'
        : 'Ski Mask Pulled Up (Face Visible)'
    );
    this.emitHud();
  }

  public toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    if (this.flashlightSpot) {
      this.flashlightSpot.visible = this.flashlightOn;
    }
    this.sound.playFlashlightClick();
    this.showBanner(this.flashlightOn ? 'Tactical Flashlight ON [L]' : 'Tactical Flashlight OFF');
    this.emitHud();
  }

  public togglePoliceScanner(): void {
    this.policeScannerOn = !this.policeScannerOn;
    this.sound.playRadioSquelch();
    this.showBanner(
      this.policeScannerOn ? 'APD Police Scanner ON' : 'APD Police Scanner Muted'
    );
    this.emitHud();
  }

  public setWeather(mode: WeatherMode): void {
    this.weather = mode;
    const isRain = mode === 'rain';
    const isSnow = mode === 'snow';
    if (this.rainLines) {
      this.rainLines.visible = isRain && !this.inPrison;
    }
    if (this.snowPoints) {
      this.snowPoints.visible = isSnow && !this.inPrison;
    }

    // First restore/apply snow blanket & frost tint across roofs, lawns, sidewalks, dusted roads & foliage
    const snowTint = new THREE.Color(
      this.timeOfDay === 'midnight' ? 0x8ea4c2 : this.timeOfDay === 'dusk' ? 0xdde2ee : 0xeaf2fa
    );
    for (let i = 0; i < this.map.snowSurfaceMaterials.length; i++) {
      const entry = this.map.snowSurfaceMaterials[i];
      if (isSnow) {
        entry.mat.color.copy(entry.dryColor).lerp(snowTint, entry.snowBlend);
        entry.mat.roughness = THREE.MathUtils.lerp(entry.dryRoughness, 0.92, entry.snowBlend);
        entry.mat.envMapIntensity = THREE.MathUtils.lerp(entry.dryEnv, 0.42, entry.snowBlend);
      } else {
        entry.mat.color.copy(entry.dryColor);
        entry.mat.roughness = entry.dryRoughness;
        entry.mat.envMapIntensity = entry.dryEnv;
      }
    }

    // Realistic rain-dampened asphalt & puddle sheen OR frozen frosty puddles in Snow
    for (let i = 0; i < this.map.wetSurfaceMaterials.length; i++) {
      const entry = this.map.wetSurfaceMaterials[i];
      if (isRain) {
        entry.mat.roughness = Math.max(0.52, entry.dryRoughness * 0.68);
        entry.mat.envMapIntensity = Math.min(0.55, entry.dryEnv * 1.6);
      } else if (isSnow) {
        entry.mat.roughness = Math.min(0.95, entry.dryRoughness + 0.04);
        entry.mat.envMapIntensity = Math.max(0.2, entry.dryEnv * 0.95);
      } else {
        entry.mat.roughness = entry.dryRoughness;
        entry.mat.envMapIntensity = entry.dryEnv;
      }
    }

    if (isRain) {
      this.map.puddleMat.color.setHex(0x1e293b);
      this.map.puddleMat.opacity = 0.5;
      this.map.puddleMat.envMapIntensity = 0.65;
      this.map.puddleMat.clearcoat = 0.45;
      this.map.puddleMat.roughness = 0.16;
    } else if (isSnow) {
      // Frosted frozen slush patches
      this.map.puddleMat.color.setHex(0x9fb8cf);
      this.map.puddleMat.opacity = 0.36;
      this.map.puddleMat.envMapIntensity = 0.34;
      this.map.puddleMat.clearcoat = 0.12;
      this.map.puddleMat.roughness = 0.48;
    } else {
      this.map.puddleMat.color.setHex(0x1e293b);
      this.map.puddleMat.opacity = 0.22;
      this.map.puddleMat.envMapIntensity = 0.42;
      this.map.puddleMat.clearcoat = 0.22;
      this.map.puddleMat.roughness = 0.28;
    }

    this.postPipeline?.setWeather(mode);
    this.applyTimeOfDay(this.timeOfDay);

    if (isRain) {
      this.sound.playThunder();
      this.showBanner('ATL Weather · Heavy Rainstorm Rolling In');
    } else if (isSnow) {
      this.showBanner('ATL Weather · Winter Snowfall Blanketing Zone 6');
    } else {
      this.showBanner('ATL Weather · Skies Cleared');
    }
    this.emitHud();
  }

  public setStreetAlias(alias: string): void {
    const cleaned = alias.trim().slice(0, 18);
    if (!cleaned) return;
    this.streetAlias = cleaned;
    this.showBanner(`Street Alias Updated · ${cleaned}`);
    this.emitHud();
  }

  public depositCash(amount: number): void {
    const val = Math.min(this.playerCash, Math.max(0, Math.floor(amount)));
    if (val <= 0) {
      this.showBanner('No Street Cash to Deposit');
      return;
    }
    this.playerCash -= val;
    this.bankCash += val;
    this.sound.playPickup('cash');
    this.showBanner(`Deposited $${val.toLocaleString()} into Safe Stash Bank`);
    this.emitHud();
  }

  public withdrawCash(amount: number): void {
    if (this.inPrison) {
      this.showBanner('Cannot Withdraw Cash Inside Fulton County Jail');
      return;
    }
    const val = Math.min(this.bankCash, Math.max(0, Math.floor(amount)));
    if (val <= 0) {
      this.showBanner('Insufficient Stash Bank Balance');
      return;
    }
    this.bankCash -= val;
    this.playerCash += val;
    this.sound.playPickup('cash');
    this.showBanner(`Withdrew $${val.toLocaleString()} to Pocket`);
    this.emitHud();
  }

  public startHustle(type: HustleType): void {
    if (this.inPrison) {
      this.showBanner('Serve Your Sentence Before Running Street Hustles');
      return;
    }
    if (this.activeHustle) {
      this.showBanner(`Finish or Cancel Current Hustle First`);
      return;
    }

    const dropSpots = [
      { name: 'Peachtree Strip Alley', x: -12, z: -64 },
      { name: 'Bankhead 24H Back Lot', x: 26, z: 32 },
      { name: 'Bouldercrest Courts Cut', x: -48, z: -20 },
      { name: 'Edgewood El-Train Arch', x: -20, z: -116 },
      { name: 'Old Nat’l Car Wash Cut', x: 28, z: 112 },
      { name: 'Downtown Loading Dock', x: 18, z: -26 },
    ];
    const spot = dropSpots[Math.floor(Math.random() * dropSpots.length)];

    if (type === 'package_drop') {
      this.activeHustle = {
        id: this.nextHustleId++,
        type,
        title: 'Duffel Package Drop',
        subtitle: `Deliver sealed duffel to ${spot.name} and press [F]`,
        targetX: spot.x,
        targetZ: spot.z,
        targetName: spot.name,
        rewardCash: 260,
        rewardRep: 40,
        progress: 0,
        timeLeft: 95,
      };
      this.activeHustleTargetNpcId = null;
    } else if (type === 'corner_flip') {
      this.activeHustle = {
        id: this.nextHustleId++,
        type,
        title: 'Corner Trap Flip',
        subtitle: `Hold ${spot.name} for 10s to move street packs`,
        targetX: spot.x,
        targetZ: spot.z,
        targetName: spot.name,
        rewardCash: 320,
        rewardRep: 55,
        progress: 0,
        timeLeft: 105,
      };
      this.activeHustleTargetNpcId = null;
    } else if (type === 'store_collect') {
      const store = this.map.stores[Math.floor(Math.random() * this.map.stores.length)];
      this.activeHustle = {
        id: this.nextHustleId++,
        type,
        title: 'Shop Protection Envelope',
        subtitle: `Collect weekly envelope at ${store.name} ([F])`,
        targetX: store.x,
        targetZ: store.z,
        targetName: store.name,
        rewardCash: 225,
        rewardRep: 35,
        progress: 0,
        timeLeft: 90,
      };
      this.activeHustleTargetNpcId = null;
    } else {
      // Hit contract on a live rival gang member
      const rivals = this.npcs.filter(
        (n) => n.alive && !n.isCivilian && !n.isApd && n.faction !== this.playerGang
      );
      const target = rivals[Math.floor(Math.random() * rivals.length)];
      if (!target) {
        this.showBanner('No Rival Targets Available Right Now');
        return;
      }
      this.activeHustleTargetNpcId = target.id;
      this.activeHustle = {
        id: this.nextHustleId++,
        type: 'hit_contract',
        title: `Bounty: ${target.name}`,
        subtitle: `Eliminate ${target.name} (${GANGS[target.faction as GangId].shortName})`,
        targetX: target.x,
        targetZ: target.z,
        targetName: target.name,
        rewardCash: 420,
        rewardRep: 75,
        progress: 0,
        timeLeft: 120,
      };
    }

    this.sound.playPhoneChime(true);
    this.pushPhoneMessage(
      'Zone 6 Plug',
      'Street Broker',
      this.playerGang,
      `Contract locked: ${this.activeHustle.title}. Waypoint sent to your GPS — $${this.activeHustle.rewardCash} on completion.`
    );
    this.showBanner(`HUSTLE STARTED · ${this.activeHustle.title}`);
    this.closePhone();
  }

  public cancelHustle(): void {
    if (!this.activeHustle) return;
    this.activeHustle = null;
    this.activeHustleTargetNpcId = null;
    if (this.hustleBeaconGroup) this.hustleBeaconGroup.visible = false;
    this.showBanner('Hustle Contract Cancelled');
    this.emitHud();
  }

  public phoneCallService(service: 'backup' | 'lawyer' | 'plug' | 'commissary'): void {
    if (service === 'backup') {
      if (this.inPrison) {
        this.showBanner('Cannot Call Street Shooters Inside Jail');
        return;
      }
      const cost = 200;
      if (this.playerCash + this.bankCash < cost) {
        this.showBanner(`Need $${cost} Total Cash/Bank`);
        return;
      }
      if (this.playerCash >= cost) this.playerCash -= cost;
      else {
        const rem = cost - this.playerCash;
        this.playerCash = 0;
        this.bankCash -= rem;
      }
      this.rallyTimer = 28;
      const count = this.assignBackupHomies(4);
      this.sound.playRallySignal();
      this.pushPhoneMessage(
        GANGS[this.playerGang].npcNames[1],
        `${GANGS[this.playerGang].shortName} Shooter`,
        this.playerGang,
        `Say less — ${count} of us sliding to your lo right now!`
      );
      this.showBanner(`Crew Dispatched · ${count} Homies Sliding`);
    } else if (service === 'lawyer') {
      const cost = this.inPrison ? 350 : 280;
      const bankAvailable = this.inPrison ? this.bankCash : this.playerCash + this.bankCash;
      if (bankAvailable < cost) {
        this.showBanner(
          this.inPrison
            ? `Need $${cost} in Stash Bank to Wire Lawyer`
            : `Need $${cost} Cash/Bank to Call Attorney`
        );
        return;
      }
      if (this.inPrison) {
        this.bankCash -= cost;
        this.prisonTimeLeft = Math.max(3, this.prisonTimeLeft - 30);
        this.sound.playPhoneChime(true);
        this.pushPhoneMessage(
          'Attorney Vance',
          'Defense Counsel',
          'civilian',
          'Motion filed with Fulton County court — shaved 30 seconds off your sentence.'
        );
        this.showBanner('Attorney Filed Motion · -30s Sentence Time!');
      } else {
        if (this.playerCash >= cost) this.playerCash -= cost;
        else {
          const rem = cost - this.playerCash;
          this.playerCash = 0;
          this.bankCash -= rem;
        }
        this.wantedHeat = Math.max(0, this.wantedHeat - 55);
        if (this.getWantedLevel() < 1) this.withdrawApdUnits();
        this.sound.playPhoneChime(true);
        this.pushPhoneMessage(
          'Attorney Vance',
          'Defense Counsel',
          'civilian',
          'Made a few calls downtown — APD cooled off your warrant.'
        );
        this.showBanner('Attorney Pulled Strings · ATL Heat Dropped!');
      }
    } else if (service === 'plug') {
      if (this.inPrison) {
        this.showBanner('Use Commissary Tab While Locked Up');
        return;
      }
      const cost = 180;
      if (this.playerCash + this.bankCash < cost) {
        this.showBanner(`Need $${cost} Cash/Bank`);
        return;
      }
      if (this.playerCash >= cost) this.playerCash -= cost;
      else {
        const rem = cost - this.playerCash;
        this.playerCash = 0;
        this.bankCash -= rem;
      }
      if (this.ownedWeapons.size > 0) {
        for (const wid of WEAPON_ORDER) {
          if (!this.ownedWeapons.has(wid)) continue;
          this.ammo[wid].reserve = Math.min(
            this.getEffectiveMaxReserve(wid),
            this.ammo[wid].reserve + this.getEffectiveMagSize(wid) * 2
          );
        }
      }
      this.playerHunger = Math.min(100, this.playerHunger + 45);
      this.playerThirst = Math.min(100, this.playerThirst + 45);
      this.sound.playEatDrink(false);
      this.pushPhoneMessage(
        'Zone 6 Plug',
        'Supply Drop',
        this.playerGang,
        this.ownedWeapons.size > 0
          ? 'Dropped off fresh mags, lemon pepper wings & cold drinks. Stay fed out there.'
          : 'Dropped off lemon pepper wings & cold drinks. Cop a gun on Black Market for ammo drops.'
      );
      this.showBanner(
        this.ownedWeapons.size > 0
          ? 'Plug Supply Drop · +Ammo, +45 Hunger & Thirst'
          : 'Plug Food Drop · +45 Hunger & Thirst'
      );
    } else if (service === 'commissary') {
      const cost = 85;
      if (this.bankCash < cost) {
        this.showBanner(`Need $${cost} in Stash Bank for Commissary`);
        return;
      }
      this.bankCash -= cost;
      this.playerHunger = 100;
      this.playerThirst = 100;
      this.playerHealth = Math.min(100, this.playerHealth + 35);
      this.sound.playEatDrink(false);
      this.showBanner('Prison Commissary Pack · Full Hunger/Thirst & +35 HP');
    }
    this.emitHud();
  }

  private spendPhoneFunds(cost: number): boolean {
    if (this.playerCash + this.bankCash < cost) return false;
    if (this.playerCash >= cost) {
      this.playerCash -= cost;
    } else {
      const rem = cost - this.playerCash;
      this.playerCash = 0;
      this.bankCash -= rem;
    }
    return true;
  }

  public buyBlackMarketWeapon(wid: WeaponId): void {
    if (this.phase !== 'playing') return;
    if (this.inPrison) {
      this.sound.playEmptyClick();
      this.showBanner('Black Market Drops Are Blocked Inside Fulton County Jail');
      return;
    }
    if (this.ownedWeapons.has(wid)) {
      this.selectWeapon(wid);
      this.showBanner(`${WEAPONS[wid].shortName} Equipped`);
      return;
    }
    const offer = BLACK_MARKET_WEAPONS.find((w) => w.id === wid);
    if (!offer) return;
    if (!this.spendPhoneFunds(offer.cost)) {
      this.sound.playEmptyClick();
      this.showBanner(`Need $${offer.cost} Total Cash/Bank for ${WEAPONS[wid].shortName}`);
      return;
    }

    this.ownedWeapons.add(wid);
    this.ammo[wid] = {
      inMag: this.getEffectiveMagSize(wid),
      reserve: this.getEffectiveMaxReserve(wid),
    };
    this.currentWeapon = wid;
    this.holstered = false;
    this.reloading = false;
    this.reloadTimer = 0;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.drawAnim = 1.0;
    this.rebuildPlayerWeapon();
    this.syncWeaponVisibility();
    this.sound.playReload('end');
    this.pushPhoneMessage(
      'Black Market Plug',
      'Order Delivered',
      'civilian',
      `${WEAPONS[wid].name} dropped off with full mags. Paid $${offer.cost}. Keep it tucked [X] around APD.`,
      false
    );
    this.showBanner(`BLACK MARKET · ${WEAPONS[wid].name.toUpperCase()} PURCHASED & EQUIPPED`);
    this.emitHud();
  }

  public buyBlackMarketGear(item: BlackMarketGearId): void {
    if (this.phase !== 'playing') return;
    if (this.inPrison) {
      this.sound.playEmptyClick();
      this.showBanner('Black Market Gear Unavailable Inside Jail');
      return;
    }
    const def = BLACK_MARKET_GEAR.find((g) => g.id === item);
    if (!def) return;

    if (item === 'ammo' && !this.hasAnyOwnedWeapon()) {
      this.sound.playEmptyClick();
      this.showBanner('Buy a Gun First Before Ordering Ammo');
      return;
    }
    if (item === 'armor' && this.playerArmor >= Math.max(100, this.playerMaxArmor)) {
      this.showBanner('Armor Already Full');
      return;
    }
    if (item === 'ski_mask' && this.hasSkiMask) {
      this.showBanner('Already Own Ski Mask · Press [H] to Toggle');
      return;
    }
    if (item === 'extended_mags' && this.hasExtendedMags) {
      this.showBanner('Drum & Extended Mags Already Installed');
      return;
    }
    if (item === 'hollow_points' && this.hasHollowPoints) {
      this.showBanner('+P Hollow-Points Already Loaded');
      return;
    }
    if (item === 'tactical_grip' && this.hasTacticalGrip) {
      this.showBanner('Compensator & Grip Kit Already Installed');
      return;
    }

    if (!this.spendPhoneFunds(def.cost)) {
      this.sound.playEmptyClick();
      this.showBanner(`Need $${def.cost} Total Cash/Bank`);
      return;
    }

    if (item === 'ammo') {
      for (const wid of WEAPON_ORDER) {
        if (!this.ownedWeapons.has(wid)) continue;
        this.ammo[wid] = {
          inMag: this.getEffectiveMagSize(wid),
          reserve: this.getEffectiveMaxReserve(wid),
        };
      }
      this.sound.playReload('end');
      this.showBanner('Black Market Ammo Crate Delivered');
    } else if (item === 'armor') {
      const cap = Math.max(100, this.playerMaxArmor);
      this.playerArmor = Math.min(cap, Math.max(100, this.playerArmor + 100));
      this.sound.playPickup('armor');
      this.showBanner(`Level IIIA Kevlar Equipped (${Math.ceil(this.playerArmor)}/${cap})`);
    } else if (item === 'ski_mask') {
      this.hasSkiMask = true;
      this.wearingMask = true;
      this.sound.playPickup('armor');
      this.showBanner('Ski Mask Delivered & Equipped [H]');
    } else if (item === 'extended_mags') {
      this.hasExtendedMags = true;
      for (const wid of WEAPON_ORDER) {
        if (!this.ownedWeapons.has(wid)) continue;
        this.ammo[wid] = {
          inMag: this.getEffectiveMagSize(wid),
          reserve: this.getEffectiveMaxReserve(wid),
        };
      }
      this.sound.playReload('end');
      this.showBanner('Drum & Extended Mags Installed (+50% Capacity)');
    } else if (item === 'hollow_points') {
      this.hasHollowPoints = true;
      this.sound.playReload('end');
      this.showBanner('+P Hollow-Point Rounds Loaded (+22% Damage)');
    } else if (item === 'tactical_grip') {
      this.hasTacticalGrip = true;
      this.sound.playPickup('armor');
      this.showBanner('Compensator & Grip Kit Installed (-32% Recoil)');
    }

    this.emitHud();
  }

  public interactNearbyRp(): void {
    if (this.phase !== 'playing' || !this.nearbyRpPrompt) return;
    const p = this.nearbyRpPrompt;
    const now = performance.now();

    if ((p.kind === 'vehicle_carjack' || p.kind === 'vehicle_enter') && p.targetId) {
      const car = this.ambientTraffic.find((v) => v.id === p.targetId);
      if (car && car.mode !== 'player') {
        this.enterOrCarjackVehicle(car);
      }
      return;
    }

    if (p.kind === 'hustle_point' && this.activeHustle) {
      if (this.activeHustle.type === 'package_drop' || this.activeHustle.type === 'store_collect') {
        this.completeActiveHustle();
      }
      return;
    }

    if (p.kind === 'prison_workout') {
      this.playEmote('pushups');
      return;
    }

    if (p.kind === 'prison_bail') {
      if (this.bankCash < this.prisonBailCost) {
        this.sound.playEmptyClick();
        this.showBanner(`Need $${this.prisonBailCost} in Stash Bank to Post Bail (Have $${this.bankCash})`);
        return;
      }
      this.bankCash -= this.prisonBailCost;
      this.sound.playPickup('cash');
      this.pushChatter(
        'Fulton Bail Clerk',
        'apd',
        `Bail bond of $${this.prisonBailCost} cleared from bank account. Inmate #${this.playerInmateNumber} processed for immediate release.`
      );
      this.releaseFromPrison();
      return;
    }

    if (p.kind === 'prison_work') {
      if (this.prisonRegime === 'lockdown') {
        this.showBanner('Work detail suspended during Cellblock Lockdown!');
        return;
      }
      if (this.prisonWorkCooldown > 0) {
        this.showBanner(`Next laundry shift ready in ${Math.ceil(this.prisonWorkCooldown)}s`);
        return;
      }
      this.prisonWorkCooldown = 12;
      this.prisonTimeLeft = Math.max(1, this.prisonTimeLeft - 12);
      this.bankCash += 25;
      this.playerStamina = Math.max(0, this.playerStamina - 18);
      this.sound.playPickup('cash');
      this.showBanner('Laundry Detail Complete · -12s Sentence · +$25 Bank Pay');
      this.pushChatter(
        'Fulton CO Guard',
        'apd',
        `Good work detail, Inmate #${this.playerInmateNumber}. 12 seconds shaved off your bid.`
      );
      this.emitHud();
      return;
    }

    if (p.kind === 'prison_meal') {
      if (this.prisonMealClaimed) {
        this.showBanner('Already claimed your hot tray for this bid');
        return;
      }
      this.prisonMealClaimed = true;
      this.playerHunger = Math.min(100, this.playerHunger + 45);
      this.playerThirst = Math.min(100, this.playerThirst + 45);
      this.playerHealth = Math.min(100, this.playerHealth + 20);
      this.sound.playPickup('armor');
      this.showBanner('Cafeteria Meal Tray · +45 Food/Drink · +20 HP');
      this.emitHud();
      return;
    }

    if (p.targetId) {
      const cd = this.npcInteractCooldowns.get(p.targetId) ?? 0;
      if (now < cd) {
        this.showBanner('Already talked to them recently');
        return;
      }
      this.npcInteractCooldowns.set(p.targetId, now + 18000);
    }

    if (p.kind === 'homie' && p.targetId) {
      const npc = this.npcById.get(p.targetId);
      if (npc && npc.alive) {
        npc.followingPlayer = true;
        this.rallyTimer = Math.max(this.rallyTimer, 35);
        this.sound.playDapUp();
        this.playerRep += 8;
        const lines = [
          `What’s good ${this.streetAlias}! I’m sliding right with you.`,
          `Dap up fam — ${GANGS[this.playerGang].shortName} locked in, lead the way.`,
          `I got your six out here. Let’s check these cuts.`,
        ];
        this.pushChatter(npc.name, npc.faction, lines[Math.floor(Math.random() * lines.length)]);
        this.showBanner(`Dapped Up ${npc.name} · Rolling With You (+8 Rep)`);
      }
    } else if (p.kind === 'civilian' && p.targetId) {
      const npc = this.npcById.get(p.targetId);
      if (npc && npc.alive) {
        const earned = 45 + Math.floor(Math.random() * 45);
        this.playerCash += earned;
        this.playerRep += 6;
        this.sound.playPickup('cash');
        this.addWantedHeat(this.wearingMask ? 2.5 : 4.5);
        const lines = [
          `Good looking out — appreciate the quick hustle. Watch Peachtree, saw APD cruising.`,
          `Appreciate you fam, here’s $${earned}. Heard rivals posted near the courts.`,
          `Stay safe out here — rain or shine Zone 6 stays hot.`,
        ];
        this.pushChatter(npc.name, 'civilian', lines[Math.floor(Math.random() * lines.length)]);
        this.showBanner(`Street Hustle With ${npc.name} · +$${earned} · +6 Rep`);
      }
    } else if (p.kind === 'inmate' && p.targetId) {
      const inm = this.inmates.find((x) => x.id === p.targetId);
      if (inm && inm.alive) {
        this.sound.playDapUp();
        const availableShank = this.prison.shankSpawns.find((s) => !s.collected);
        const tip = availableShank
          ? `Word on the tier: somebody stashed a shank in ${availableShank.locationLabel}. Stay sharp.`
          : `Keep your hands up in the dayroom — rival crews watching Floor ${inm.homeFloor}.`;
        this.pushChatter(inm.name, inm.gang, tip);
        this.showBanner(`Inmate #${inm.inmateNumber} Shared Cellblock Intel`);
      }
    }
    this.emitHud();
  }

  public selectWeapon(wid: WeaponId): void {
    if (this.inPrison) {
      if (wid === 'draco') this.selectPrisonWeapon('fists');
      else if (wid === 'glock_switch') this.selectPrisonWeapon('shank');
      return;
    }
    if (!this.hasWeapon(wid)) {
      this.sound.playEmptyClick();
      this.showBanner(`${WEAPONS[wid].shortName} Locked · Buy on Black Market App [P]`);
      return;
    }
    if (this.holstered) {
      this.holstered = false;
      this.sound.playHolster(false);
    }
    if (this.currentWeapon === wid) {
      this.syncWeaponVisibility();
      this.emitHud();
      return;
    }
    this.currentWeapon = wid;
    this.reloading = false;
    this.reloadTimer = 0;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.semiAutoLock = this.isFiring && !WEAPONS[wid].automatic;
    this.drawAnim = 1.0;
    this.rebuildPlayerWeapon();
    this.syncWeaponVisibility();
    this.sound.playReload('end');
    this.emitHud();
  }

  public selectPrisonWeapon(wid: PrisonWeaponId): void {
    if (!this.inPrison) return;
    if (wid === 'shank' && !this.hasShank) {
      this.showBanner('Search the cells in Block A & B to find a hidden Prison Shank!');
      return;
    }
    this.prisonWeapon = wid;
    this.holstered = false;
    this.syncWeaponVisibility();
    this.sound.playHolster(false);
    this.emitHud();
  }

  // --- INTERNAL SETUP & HELPERS ---

  private applyTimeOfDay(tod: TimeOfDay): void {
    this.scene.environment = this.urbanEnvMaps[tod];
    this.postPipeline?.setTimeOfDay(tod);

    // Keep far clip generous across all times of day so the upgraded Downtown Atlanta skyline is always crisp!
    const targetFar = 480;
    if (Math.abs(this.camera.far - targetFar) > 1) {
      this.camera.far = targetFar;
      this.camera.updateProjectionMatrix();
    }
    this.skyDomeMesh.scale.setScalar(1.18);

    // Attach street & burn-barrel PointLights ONLY when visually needed (eliminates idle PBR light loops in Daytime!)
    const wantStreetLights = tod === 'midnight';
    for (const pl of this.streetPointLights) {
      if (wantStreetLights && !pl.parent) this.scene.add(pl);
      else if (!wantStreetLights && pl.parent) pl.parent.remove(pl);
    }
    const wantBarrelLights = tod === 'midnight' || tod === 'dusk';
    for (const bl of this.map.burnBarrelLights) {
      bl.visible = wantBarrelLights;
    }

    if (tod === 'dusk') {
      // Rich Golden-Hour Atlanta Sunset: warm amber key sun, cool twilight fill, balanced glowing signs
      const sky = 0xd9afa0;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.FogExp2(0xd8aea0, 0.00205);
      this.scene.environmentIntensity = 0.38;
      this.sunLight.color.setHex(0xffc98e);
      this.sunLight.intensity = 2.0;
      this.sunLight.position.set(-76, 32, 48);
      this.hemiLight.color.setHex(0x98b0e8);
      this.hemiLight.groundColor.setHex(0x6d564c);
      this.hemiLight.intensity = 0.82;
      this.rimLight.color.setHex(0x9cb4f0);
      this.rimLight.intensity = 0.24;
      this.map.emissiveMaterials.forEach((m) => {
        const scale = typeof m.userData.emissiveScale === 'number' ? m.userData.emissiveScale : 1;
        m.emissiveIntensity = 0.42 * scale;
      });
      this.map.streetLightHalos.forEach((s) => {
        s.visible = true;
        (s.material as THREE.SpriteMaterial).opacity = 0.22;
      });
      this.map.streetLightCones.forEach((c) => {
        c.visible = !this.isSoftwareGl;
        (c.material as THREE.MeshBasicMaterial).opacity = 0.018;
      });
      if (this.ambientMotesMat) {
        this.ambientMotesMat.color.setHex(0xffd298);
        this.ambientMotesMat.opacity = 0.32;
      }
      this.renderer.toneMappingExposure = 0.96;
    } else if (tod === 'midnight') {
      // Vivid Atlanta Neon Midnight: crisp moonlit silhouettes, warm sodium pools & controlled neon glow
      const sky = 0x0a1020;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.FogExp2(0x0c1528, 0.00235);
      this.scene.environmentIntensity = 0.34;
      this.sunLight.color.setHex(0x96c0f8);
      this.sunLight.intensity = 0.92;
      this.sunLight.position.set(45, 72, -40);
      this.hemiLight.color.setHex(0x3e588c);
      this.hemiLight.groundColor.setHex(0x181c26);
      this.hemiLight.intensity = 0.6;
      this.rimLight.color.setHex(0xffa44a);
      this.rimLight.intensity = 0.22;
      this.streetPointLights.forEach((l) => (l.intensity = 2.15));
      this.map.emissiveMaterials.forEach((m) => {
        const scale = typeof m.userData.emissiveScale === 'number' ? m.userData.emissiveScale : 1;
        m.emissiveIntensity = 0.74 * scale;
      });
      this.map.streetLightHalos.forEach((s) => {
        s.visible = true;
        (s.material as THREE.SpriteMaterial).opacity = 0.42;
      });
      this.map.streetLightCones.forEach((c) => {
        c.visible = !this.isSoftwareGl;
        (c.material as THREE.MeshBasicMaterial).opacity = 0.032;
      });
      if (this.ambientMotesMat) {
        this.ambientMotesMat.color.setHex(0xffb454);
        this.ambientMotesMat.opacity = 0.38;
      }
      this.renderer.toneMappingExposure = 0.98;
    } else {
      // Photoreal NaturalVision Sunny Daylight (Images 2 & 4): crisp sunlit warmth, cool sky fill & hazy horizon depth
      const sky = 0xc5daf0;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.FogExp2(0xc8dcf0, 0.00168);
      this.scene.environmentIntensity = 0.34;
      this.sunLight.color.setHex(0xfff3de);
      this.sunLight.intensity = 1.92;
      this.sunLight.position.set(-54, 90, 52);
      this.hemiLight.color.setHex(0xa8cceb);
      this.hemiLight.groundColor.setHex(0x665e50);
      this.hemiLight.intensity = 0.82;
      this.rimLight.color.setHex(0xaecbf0);
      this.rimLight.intensity = 0.18;
      this.map.emissiveMaterials.forEach((m) => {
        const scale = typeof m.userData.emissiveScale === 'number' ? m.userData.emissiveScale : 1;
        m.emissiveIntensity = 0.12 * scale;
      });
      this.map.streetLightHalos.forEach((s) => {
        s.visible = false;
      });
      this.map.streetLightCones.forEach((c) => {
        c.visible = false;
      });
      if (this.ambientMotesMat) {
        this.ambientMotesMat.color.setHex(0xfff7e2);
        this.ambientMotesMat.opacity = 0.16;
      }
      this.renderer.toneMappingExposure = 0.96;
    }

    // Realistic weather-reactive lighting, snow ground-bounce & winter/storm fog modulation
    const isRain = this.weather === 'rain';
    const isSnow = this.weather === 'snow';
    if (isRain) {
      const stormFogHex = tod === 'midnight' ? 0x0b1220 : tod === 'dusk' ? 0x615d6b : 0x7b8999;
      this.scene.background = new THREE.Color(stormFogHex);
      this.scene.fog = new THREE.FogExp2(stormFogHex, tod === 'midnight' ? 0.0036 : 0.0032);
      this.sunLight.intensity *= 0.62;
      this.hemiLight.intensity *= 1.12;
      this.hemiLight.color.lerp(new THREE.Color(0x7c8ea4), 0.55);
      this.hemiLight.groundColor.lerp(new THREE.Color(0x232933), 0.5);
      this.scene.environmentIntensity *= 0.82;
      this.renderer.toneMappingExposure *= 0.96;
    } else if (isSnow) {
      // Crisp winter snowfall: bright snow-reflected ground bounce lifts underside shadows realistically!
      const snowFogHex = tod === 'midnight' ? 0x162238 : tod === 'dusk' ? 0xb7bfd0 : 0xd2deea;
      this.scene.background = new THREE.Color(snowFogHex);
      this.scene.fog = new THREE.FogExp2(snowFogHex, tod === 'midnight' ? 0.0042 : 0.0038);
      this.sunLight.color.lerp(new THREE.Color(0xdceaff), 0.42);
      this.sunLight.intensity *= tod === 'midnight' ? 1.12 : 0.74;
      this.hemiLight.color.lerp(new THREE.Color(tod === 'midnight' ? 0x6280ad : 0xd4e2f2), 0.65);
      this.hemiLight.groundColor.lerp(new THREE.Color(tod === 'midnight' ? 0x4b5c78 : 0xb8c6d6), 0.78);
      this.hemiLight.intensity *= tod === 'midnight' ? 1.25 : 1.18;
      this.rimLight.color.setHex(0xbcd6f6);
      this.rimLight.intensity = tod === 'midnight' ? 0.36 : 0.42;
      this.scene.environmentIntensity *= 0.92;
      this.renderer.toneMappingExposure = tod === 'midnight' ? 1.0 : 0.94;
      // Re-tint snow surfaces for the current time-of-day
      const snowTint = new THREE.Color(
        tod === 'midnight' ? 0x8ea4c2 : tod === 'dusk' ? 0xdde2ee : 0xeaf2fa
      );
      for (let i = 0; i < this.map.snowSurfaceMaterials.length; i++) {
        const entry = this.map.snowSurfaceMaterials[i];
        entry.mat.color.copy(entry.dryColor).lerp(snowTint, entry.snowBlend);
      }
    }

    updateAtmosphericSkyUniforms(this.skyDomeMat, tod, this.sunLight.position, this.weather);
    this.lastShadowSnapX = 9999;
    this.lastShadowSnapZ = 9999;
  }

  private rebuildPlayerCharacter(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerRig = buildCharacterModel(
      this.playerGang,
      this.currentWeapon,
      this.textures.contactShadow,
      0,
      undefined,
      this.textures.woodGrain,
      this.textures.fabricNormal,
      this.textures.metalNormal,
      this.textures.glowHalo,
      {
        ...this.pbrMaps,
        dripCapTex: this.textures.dripCapTex,
        backpackTex: this.textures.backpackTextures[this.playerGang],
        isPlayer: true,
      }
    );
    this.scene.add(this.playerRig.root);
    this.syncWeaponVisibility();
  }

  private rebuildFpsWeapons(): void {
    this.fpsViewHolder.clear();
    this.fpsWeapons = {};
    // Articulated First-Person Arms & Hands in player's gang sleeve colors with PBR fabric & skin normal maps
    this.fpsArms = buildFpsArmsRig(
      this.playerGang,
      this.textures.fabricNormal,
      this.textures.skinNormal,
      this.textures.fabricRoughness
    );
    this.fpsViewHolder.add(this.fpsArms.group);
    for (const wid of WEAPON_ORDER) {
      const rig = buildWeaponModel(
        wid,
        this.textures.woodGrain,
        this.playerGang,
        this.textures.metalNormal,
        this.textures.glowHalo,
        this.textures.metalRoughness,
        true
      );
      rig.setMagAmmo?.(this.ammo[wid].inMag, this.getEffectiveMagSize(wid), 0);
      if (wid === 'arp') rig.setFireSelector?.(this.arpBinaryMode);
      rig.group.visible = false;
      this.fpsViewHolder.add(rig.group);
      this.fpsWeapons[wid] = rig;
    }
    this.syncWeaponVisibility();
  }

  private rebuildPlayerWeapon(): void {
    if (!this.playerRig) return;
    this.playerRig.weaponMount.clear();
    this.playerRig.weaponRig = buildWeaponModel(
      this.currentWeapon,
      this.textures.woodGrain,
      this.playerGang,
      this.textures.metalNormal,
      this.textures.glowHalo,
      this.textures.metalRoughness
    );
    this.playerRig.weaponRig.setMagAmmo?.(
      this.ammo[this.currentWeapon].inMag,
      this.getEffectiveMagSize(this.currentWeapon),
      0
    );
    if (this.currentWeapon === 'arp') {
      this.playerRig.weaponRig.setFireSelector?.(this.arpBinaryMode);
    }
    this.playerRig.weaponRig.group.position.copy(this.playerRig.weaponRig.tpsMountOffset);
    this.playerRig.weaponMount.add(this.playerRig.weaponRig.group);
  }

  private syncWeaponVisibility(): void {
    const inPlay = this.phase === 'playing' || this.phase === 'paused';
    const isFps = this.perspective === 'fps' && inPlay;
    const hideForEmote = this.activeEmote !== 'none';

    if (this.inPrison) {
      if (this.playerRig) this.playerRig.root.visible = false;
      if (this.fpsArms) this.fpsArms.group.visible = false;
      for (const wid of WEAPON_ORDER) {
        const w = this.fpsWeapons[wid];
        if (w) {
          w.group.visible = false;
          if (w.laserBeam) w.laserBeam.visible = false;
        }
      }
      if (this.playerInmateRig) {
        this.playerInmateRig.root.visible = inPlay && !isFps;
        this.playerInmateRig.shankMesh.visible =
          !hideForEmote && this.prisonWeapon === 'shank' && this.hasShank;
      }
      if (this.fpsPrisonRig) {
        this.fpsPrisonRig.root.visible = isFps;
        this.fpsPrisonRig.shankMesh.visible =
          !hideForEmote && this.prisonWeapon === 'shank' && this.hasShank;
      }
      return;
    }

    if (this.playerInmateRig) this.playerInmateRig.root.visible = false;
    if (this.fpsPrisonRig) this.fpsPrisonRig.root.visible = false;

    const inCar = Boolean(this.drivingVehicle);
    const hasEquippedGun = this.hasWeapon(this.currentWeapon) && !this.holstered;
    if (this.playerRig) {
      this.playerRig.root.visible = inPlay && !isFps && !inCar;
      this.playerRig.weaponRig.group.visible = hasEquippedGun && !hideForEmote && !inCar;
    }
    if (this.fpsArms) {
      this.fpsArms.group.visible = isFps && !inCar;
    }
    for (const wid of WEAPON_ORDER) {
      const w = this.fpsWeapons[wid];
      if (w) {
        const isActive = isFps && wid === this.currentWeapon && hasEquippedGun && !hideForEmote && !inCar;
        w.group.visible = isActive;
        if (w.laserBeam && !isActive) {
          w.laserBeam.visible = false;
        }
      }
    }
  }

  private respawnPlayer(atHideoutStoop = false): void {
    if (this.drivingVehicle) {
      this.exitCurrentVehicle(true);
    }
    const spots = this.map.spawns[this.playerGang];
    const spot = atHideoutStoop ? spots[0] : spots[Math.floor(Math.random() * spots.length)];
    this.playerX = spot.x;
    this.playerY = 0;
    this.playerZ = spot.z;
    this.playerVelY = 0;
    this.playerOnGround = true;
    // Face straight down the Atlanta residential trenches street so houses, iron fences, power lines & mist open ahead
    this.playerYaw = Math.abs(Math.abs(spot.z) - 62) < 8
      ? spot.x >= 0
        ? Math.PI / 2
        : -Math.PI / 2
      : this.playerGang === 'eastside'
      ? -Math.PI / 2
      : this.playerGang === 'westend'
      ? Math.PI / 2
      : this.playerGang === 'edgewood'
      ? Math.PI
      : 0;
    this.playerPitch = 0;
    this.playerHealth = 100;
    this.playerArmor = this.hasHeavyArmor ? 75 : 50;
    this.playerStamina = 100;
    this.vaultTimer = 0;
    this.isFenceVault = false;
    this.playerInBush = false;
    this.playerFiredRecently = 0;
    this.playerStreak = 0;
    this.bodiesThisLife = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.damageFlash = 0;
    this.damageIndicators.length = 0;
    this.activeEmote = 'none';
    this.emoteTimer = 0;
    this.emoteCamBlend = 0;
    this.arrestProgress = 0;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.crimesAssaults = 0;
    this.crimesCopAssaults = 0;
    this.crimesHomicides = 0;
    this.recoilPitchOffset = 0;
    this.recoilYawOffset = 0;

    // Keep player unarmed if they haven't purchased any weapons yet; otherwise refill owned mags
    if (!this.hasAnyOwnedWeapon()) {
      this.holstered = true;
    } else {
      if (!this.hasWeapon(this.currentWeapon)) {
        const firstOwned = WEAPON_ORDER.find((w) => this.ownedWeapons.has(w));
        if (firstOwned) this.currentWeapon = firstOwned;
      }
      for (const wid of WEAPON_ORDER) {
        if (!this.ownedWeapons.has(wid)) continue;
        this.ammo[wid] = {
          inMag: this.getEffectiveMagSize(wid),
          reserve: this.getEffectiveMaxReserve(wid),
        };
      }
    }

    if (this.playerRig) {
      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.bodyGroup.rotation.x = 0;
      this.playerRig.clearWounds();
    }
    this.camPosSmooth.set(
      this.playerX + Math.sin(this.playerYaw) * 2.55,
      1.95,
      this.playerZ + Math.cos(this.playerYaw) * 2.55
    );
    this.syncWeaponVisibility();
  }

  private spawnInitialNpcs(): void {
    // Spread-out city population across all 4 Atlanta neighborhoods (no Red-vs-Blue zerg!)
    const gangCounts: { gang: GangId; count: number }[] = [
      { gang: 'eastside', count: 6 },
      { gang: 'westend', count: 6 },
      { gang: 'edgewood', count: 5 },
      { gang: 'oldnatl', count: 5 },
    ];
    const npcWeaponPool: WeaponId[] = ['glock_switch', 'draco', 'arp'];
    const roles: NpcActor['role'][] = ['block_guard', 'patrol', 'block_guard', 'cut_runner'];

    for (const { gang, count } of gangCounts) {
      const hangouts = this.map.blockHangouts[gang];
      const names = GANGS[gang].npcNames;
      for (let i = 0; i < count; i++) {
        const id = `${gang}_${i}`;
        const role = roles[i % roles.length];
        const weaponId = npcWeaponPool[i % npcWeaponPool.length];
        const rig = buildCharacterModel(
          gang,
          weaponId,
          this.textures.contactShadow,
          i + (gang === 'westend' ? 2 : gang === 'edgewood' ? 4 : gang === 'oldnatl' ? 1 : 0),
          id,
          this.textures.woodGrain,
          this.textures.fabricNormal,
          this.textures.metalNormal,
          this.textures.glowHalo,
          this.pbrMaps
        );

        const baseSpot = hangouts[i % hangouts.length];
        const ox = (Math.random() - 0.5) * 4.5;
        const oz = (Math.random() - 0.5) * 4.5;
        rig.root.position.set(baseSpot.x + ox, 0, baseSpot.z + oz);
        this.scene.add(rig.root);

        this.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);

        this.npcs.push({
          id,
          name: names[i % names.length],
          faction: gang,
          isApd: false,
          isCivilian: false,
          weaponId,
          rig,
          x: baseSpot.x + ox,
          y: 0,
          z: baseSpot.z + oz,
          homeX: baseSpot.x,
          homeZ: baseSpot.z,
          yaw: Math.random() * Math.PI * 2,
          hp: 100,
          maxHp: 100,
          alive: true,
          respawnTimer: 0,
          targetX: baseSpot.x,
          targetZ: baseSpot.z,
          aiThinkTimer: Math.random() * 1.8,
          fireCooldown: 0.3 + Math.random() * 0.45,
          burstRemaining: 4,
          burstPause: 0,
          magAmmo: 14,
          reloadingTimer: 0,
          crouching: false,
          coverTimer: 0,
          panicTimer: 0,
          chatterCooldown: 8 + Math.random() * 14,
          strafeDir: Math.random() > 0.5 ? 1 : -1,
          walkPhase: Math.random() * Math.PI * 2,
          muzzleFlashTimer: 0,
          hitFlashTimer: 0,
          firingRecentlyTimer: 0,
          followingPlayer: false,
          deathTilt: 0,
          deadBodyTimer: 0,
          flinchTimer: 0,
          flinchZone: 'torso',
          deathFallPitch: Math.PI / 2,
          deathFallRoll: 0,
          role,
          alertTimer: 0,
          postSpotIndex: i % hangouts.length,
          chillHabit: role === 'block_guard' ? (i % 3 === 0 ? 'both' : i % 3 === 1 ? 'smoke' : 'lean') : 'none',
          chillPhase: Math.random() * 9.0,
          smokePuffCooldown: 0.4 + Math.random() * 1.2,
        });
      }
    }

    // Dedicated Turf Hangout Crew Members chilling on couches, barstools, porch benches, and inside the Grape St. Studio!
    const hangoutSeats = this.map.hangoutSeats;
    for (let si = 0; si < hangoutSeats.length; si++) {
      const seat = hangoutSeats[si];
      const gang = seat.gang;
      const names = GANGS[gang].npcNames;
      const id = `chiller_${seat.id}`;
      const weaponId = npcWeaponPool[si % npcWeaponPool.length];
      const rig = buildCharacterModel(
        gang,
        weaponId,
        this.textures.contactShadow,
        si + 7,
        id,
        this.textures.woodGrain,
        this.textures.fabricNormal,
        this.textures.metalNormal,
        this.textures.glowHalo,
        this.pbrMaps
      );
      rig.root.position.set(seat.x, 0, seat.z);
      rig.root.rotation.y = seat.yaw;
      rig.weaponRig.group.visible = false;
      this.scene.add(rig.root);
      this.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);

      const isSeatedSeat = seat.kind !== 'studio_booth';
      this.npcs.push({
        id,
        name:
          seat.kind === 'studio_booth'
            ? 'Lil Grape (In Booth)'
            : seat.kind === 'studio_chair'
            ? 'Metro (Producer)'
            : names[(si + 3) % names.length],
        faction: gang,
        isApd: false,
        isCivilian: false,
        weaponId,
        rig,
        x: seat.x,
        y: 0,
        z: seat.z,
        homeX: seat.standX,
        homeZ: seat.standZ,
        yaw: seat.yaw,
        hp: 100,
        maxHp: 100,
        alive: true,
        respawnTimer: 0,
        targetX: seat.standX,
        targetZ: seat.standZ,
        aiThinkTimer: 1.5 + Math.random() * 2.5,
        fireCooldown: 0.35 + Math.random() * 0.4,
        burstRemaining: 4,
        burstPause: 0,
        magAmmo: 14,
        reloadingTimer: 0,
        crouching: false,
        coverTimer: 0,
        panicTimer: 0,
        chatterCooldown: 10 + Math.random() * 14,
        strafeDir: si % 2 === 0 ? 1 : -1,
        walkPhase: Math.random() * Math.PI * 2,
        muzzleFlashTimer: 0,
        hitFlashTimer: 0,
        firingRecentlyTimer: 0,
        followingPlayer: false,
        deathTilt: 0,
        deadBodyTimer: 0,
        flinchTimer: 0,
        flinchZone: 'torso',
        deathFallPitch: Math.PI / 2,
        deathFallRoll: 0,
        role: 'turf_chiller',
        alertTimer: 0,
        postSpotIndex: si,
        seat,
        isSeated: isSeatedSeat,
        chillHabit: seat.preferredHabit,
        chillPhase: (si * 1.73) % 9.0,
        smokePuffCooldown: 0.4 + Math.random() * 1.1,
      });
    }

    // 11 Unarmed Atlanta Street Locals / Civilians strolling sidewalks & plazas across the city
    const civSpots = this.map.civilianWaypoints;
    for (let i = 0; i < 11; i++) {
      const id = `civ_${i}`;
      const rig = buildCharacterModel(
        'civilian',
        'glock_switch',
        this.textures.contactShadow,
        i * 2 + 1,
        id,
        this.textures.woodGrain,
        this.textures.fabricNormal,
        this.textures.metalNormal,
        this.textures.glowHalo,
        this.pbrMaps
      );
      const spot = civSpots[(i * 2) % civSpots.length];
      rig.root.position.set(spot.x, 0, spot.z);
      this.scene.add(rig.root);
      this.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);

      this.npcs.push({
        id,
        name: CIVILIAN_NAMES[i % CIVILIAN_NAMES.length],
        faction: 'civilian',
        isApd: false,
        isCivilian: true,
        weaponId: 'glock_switch',
        rig,
        x: spot.x,
        y: 0,
        z: spot.z,
        homeX: spot.x,
        homeZ: spot.z,
        yaw: Math.random() * Math.PI * 2,
        hp: 65,
        maxHp: 65,
        alive: true,
        respawnTimer: 0,
        targetX: spot.x,
        targetZ: spot.z,
        aiThinkTimer: 1 + Math.random() * 3,
        fireCooldown: 99,
        burstRemaining: 0,
        burstPause: 0,
        magAmmo: 0,
        reloadingTimer: 0,
        crouching: false,
        coverTimer: 0,
        panicTimer: 0,
        chatterCooldown: 10 + Math.random() * 15,
        strafeDir: 1,
        walkPhase: Math.random() * Math.PI * 2,
        muzzleFlashTimer: 0,
        hitFlashTimer: 0,
        firingRecentlyTimer: 0,
        followingPlayer: false,
        deathTilt: 0,
        deadBodyTimer: 0,
        flinchTimer: 0,
        flinchZone: 'torso',
        deathFallPitch: Math.PI / 2,
        deathFallRoll: 0,
        role: 'civilian',
        alertTimer: 0,
        postSpotIndex: (i * 2) % civSpots.length,
        chillHabit: i % 3 === 0 ? 'smoke' : i % 3 === 1 ? 'lean' : 'none',
        chillPhase: Math.random() * 9.0,
        smokePuffCooldown: 0.6 + Math.random() * 1.5,
      });
    }

    // 4 Fixed Active APD Patrol Officers stationed on distant city beats (no dynamic spawning on top of player!)
    const apdConfigs: { name: string; weapon: WeaponId; hp: number; x: number; z: number }[] = [
      { name: 'APD Patrol 1', weapon: 'glock_switch', hp: 95, x: -9, z: -66 },
      { name: 'APD Patrol 2', weapon: 'glock_switch', hp: 95, x: 9, z: 66 },
      { name: 'APD Patrol 3', weapon: 'glock_switch', hp: 100, x: 72, z: -124 },
      { name: 'APD Patrol 4', weapon: 'arp', hp: 105, x: -70, z: 124 },
    ];
    for (let i = 0; i < apdConfigs.length; i++) {
      const cfg = apdConfigs[i];
      const id = `apd_${i}`;
      const rig = buildCharacterModel(
        'apd',
        cfg.weapon,
        this.textures.contactShadow,
        i + 2,
        id,
        this.textures.woodGrain,
        this.textures.fabricNormal,
        this.textures.metalNormal,
        this.textures.glowHalo,
        this.pbrMaps
      );
      const safePost = this.resolveHorizontalCollisions(cfg.x, cfg.z, 0.55, 1.7);
      rig.root.visible = true;
      rig.root.position.set(safePost.x, 0, safePost.z);
      this.scene.add(rig.root);
      this.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);

      this.npcs.push({
        id,
        name: cfg.name,
        faction: 'apd',
        isApd: true,
        isCivilian: false,
        weaponId: cfg.weapon,
        rig,
        x: safePost.x,
        y: 0,
        z: safePost.z,
        homeX: safePost.x,
        homeZ: safePost.z,
        yaw: 0,
        hp: cfg.hp,
        maxHp: cfg.hp,
        alive: true,
        respawnTimer: 0,
        targetX: safePost.x,
        targetZ: safePost.z,
        aiThinkTimer: 1.5 + i * 0.6,
        fireCooldown: 0.45,
        burstRemaining: 3,
        burstPause: 0,
        magAmmo: 16,
        reloadingTimer: 0,
        crouching: false,
        coverTimer: 0,
        panicTimer: 0,
        chatterCooldown: 12,
        strafeDir: i % 2 === 0 ? 1 : -1,
        walkPhase: 0,
        muzzleFlashTimer: 0,
        hitFlashTimer: 0,
        firingRecentlyTimer: 0,
        followingPlayer: false,
        deathTilt: 0,
        deadBodyTimer: 0,
        flinchTimer: 0,
        flinchZone: 'torso',
        deathFallPitch: Math.PI / 2,
        deathFallRoll: 0,
        role: 'apd_swat',
        alertTimer: 0,
        postSpotIndex: i,
      });
    }

    this.npcById.clear();
    for (const npc of this.npcs) {
      this.npcById.set(npc.id, npc);
    }
  }

  private resetNpcsForNewMatch(): void {
    const civSpots = this.map.civilianWaypoints;
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.isApd) {
        npc.x = npc.homeX;
        npc.z = npc.homeZ;
        npc.targetX = npc.homeX;
        npc.targetZ = npc.homeZ;
        npc.hp = npc.maxHp;
        npc.alive = true;
        npc.respawnTimer = 0;
        npc.deathTilt = 0;
        npc.deadBodyTimer = 0;
        npc.flinchTimer = 0;
        npc.alertTimer = 0;
        npc.crouching = false;
        npc.coverTimer = 0;
        npc.reloadingTimer = 0;
        npc.magAmmo = 16;
        npc.cachedTargetIsPlayer = false;
        npc.cachedTargetNpcId = null;
        npc.rig.clearWounds();
        npc.rig.root.scale.setScalar(1);
        npc.rig.root.rotation.set(0, 0, 0);
        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.visible = true;
        npc.rig.contactShadow.visible = true;
        continue;
      }
      if (npc.isCivilian) {
        const sp = civSpots[npc.postSpotIndex % civSpots.length];
        npc.x = sp.x;
        npc.z = sp.z;
        npc.hp = npc.maxHp;
        npc.alive = true;
        npc.deathTilt = 0;
        npc.deadBodyTimer = 0;
        npc.flinchTimer = 0;
        npc.panicTimer = 0;
        npc.crouching = false;
        npc.rig.clearWounds();
        npc.rig.root.scale.setScalar(1);
        npc.rig.root.rotation.set(0, npc.yaw, 0);
        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.visible = true;
        npc.rig.contactShadow.visible = true;
        continue;
      }
      const gang = npc.faction as GangId;
      const hangouts = this.map.blockHangouts[gang];
      const sp = hangouts[npc.postSpotIndex % hangouts.length];
      npc.x = sp.x + (Math.random() - 0.5) * 4;
      npc.z = sp.z + (Math.random() - 0.5) * 4;
      npc.homeX = sp.x;
      npc.homeZ = sp.z;
      npc.hp = npc.maxHp;
      npc.alive = true;
      npc.deathTilt = 0;
      npc.deadBodyTimer = 0;
      npc.flinchTimer = 0;
      npc.alertTimer = 0;
      npc.crouching = false;
      npc.coverTimer = 0;
      npc.reloadingTimer = 0;
      npc.magAmmo = 14;
      npc.followingPlayer = false;
      npc.rig.clearWounds();
      npc.rig.root.scale.setScalar(1);
      npc.rig.root.rotation.set(0, npc.yaw, 0);
      npc.rig.root.position.set(npc.x, 0, npc.z);
      npc.rig.root.visible = true;
      npc.rig.contactShadow.visible = true;
    }
  }

  private withdrawApdUnits(): void {
    // Active cops peacefully stand down & resume patrolling their home beat (no despawning/respawning pop-in!)
    this.policeStatus = 'clear';
    this.policeSightTimer = 0;
    this.pending911Timer = 0;
    this.pending911Heat = 0;
    for (const npc of this.npcs) {
      if (!npc.isApd) continue;
      npc.alertTimer = 0;
      npc.cachedTargetIsPlayer = false;
      npc.cachedTargetNpcId = null;
      npc.targetX = npc.homeX;
      npc.targetZ = npc.homeZ;
      npc.rig.weaponRig.muzzleFlash.visible = false;
    }
    for (const cruiser of this.policeCruisers) {
      cruiser.code3 = false;
    }
  }

  // --- INPUT HANDLERS ---

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.phase === 'select') return;

    // Burner Phone modal hotkeys
    if (this.phoneOpen) {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.closePhone();
      }
      return;
    }

    // Emote Wheel modal hotkeys
    if (this.emoteWheelOpen) {
      if (e.code === 'Escape' || e.code === 'KeyB') {
        e.preventDefault();
        this.closeEmoteWheel();
      } else if (e.code === 'Digit1') this.playEmote('gang_sign');
      else if (e.code === 'Digit2') this.playEmote('hands_up');
      else if (e.code === 'Digit3') this.playEmote('flex_cash');
      else if (e.code === 'Digit4') this.playEmote('chill');
      else if (e.code === 'Digit5') this.playEmote('pushups');
      return;
    }

    // Territory Map modal hotkeys
    if (this.territoryMapOpen) {
      if (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'Tab') {
        e.preventDefault();
        this.closeTerritoryMap();
      }
      return;
    }

    // Specialized store menu hotkeys (dynamically mapped to current shop's inventory!)
    if (this.storeOpen) {
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        this.closeStore();
      } else if (this.nearStore && e.code.startsWith('Digit')) {
        const idx = parseInt(e.code.slice(5), 10) - 1;
        const list = SHOP_INVENTORIES[this.nearStore.shopType];
        if (idx >= 0 && idx < list.length) {
          this.buyStoreItem(list[idx]);
        }
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'Tab') {
      e.preventDefault();
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') return;
    this.keys.add(e.code);

    if (this.drivingVehicle) {
      if (e.code === 'KeyF') {
        this.exitCurrentVehicle(false);
        return;
      }
      if (e.code === 'KeyV') {
        this.togglePerspective();
        return;
      }
      if (e.code === 'KeyE') {
        const isTruck =
          this.drivingVehicle.style === 'pickup' || this.drivingVehicle.style === 'box_truck';
        this.sound.playCarHorn(isTruck);
        this.triggerHornReaction();
        return;
      }
      if (e.code === 'KeyL') {
        this.drivingVehicle.headlightsOn = !this.drivingVehicle.headlightsOn;
        this.syncVehicleLights(this.drivingVehicle, false);
        this.sound.playEmptyClick();
        this.emitHud();
        return;
      }
      if (e.code === 'KeyQ' && this.drivingVehicle.style === 'apd_cruiser') {
        this.drivingVehicle.sirenOn = !this.drivingVehicle.sirenOn;
        if (this.drivingVehicle.sirenOn) this.sound.playDistantSiren();
        this.emitHud();
        return;
      }
      if (e.code === 'KeyT') {
        this.carRadioStationIdx = (this.carRadioStationIdx + 1) % CAR_RADIO_STATIONS.length;
        this.sound.setCarRadioStation(this.carRadioStationIdx);
        this.radioToast = CAR_RADIO_STATIONS[this.carRadioStationIdx];
        this.radioToastTimer = 2.4;
        this.emitHud();
        return;
      }
      if (e.code === 'KeyM') {
        this.toggleTerritoryMap();
        return;
      }
      if (e.code === 'KeyP') {
        this.togglePhone();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
      }
      return;
    }

    // Universal RP hotkeys (work both on streets and in prison!)
    if (e.code === 'KeyP') {
      this.togglePhone();
      return;
    }
    if (e.code === 'KeyB') {
      this.toggleEmoteWheel();
      return;
    }
    if (e.code === 'KeyL') {
      this.toggleFlashlight();
      return;
    }

    if (this.inPrison) {
      if (e.code === 'Digit1') this.selectPrisonWeapon('fists');
      else if (e.code === 'Digit2') this.selectPrisonWeapon('shank');
      else if (e.code === 'KeyV') this.togglePerspective();
      else if (e.code === 'KeyE' && this.nearShank) this.pickupNearShank();
      else if (e.code === 'KeyF' && this.nearbyRpPrompt) this.interactNearbyRp();
      else if (e.code === 'Space') {
        e.preventDefault();
        if (this.playerOnGround && this.vaultTimer <= 0) {
          this.playerVelY = 6.0;
          this.playerOnGround = false;
        }
      }
      return;
    }

    if (e.code === 'Digit1') this.selectWeapon('draco');
    else if (e.code === 'Digit2') this.selectWeapon('glock_switch');
    else if (e.code === 'Digit3') this.selectWeapon('arp');
    else if (e.code === 'Digit4') this.selectWeapon('shotgun');
    else if (e.code === 'KeyR') this.startReload();
    else if (e.code === 'KeyV') this.togglePerspective();
    else if (e.code === 'KeyH') this.toggleSkiMask();
    else if (e.code === 'KeyF') {
      if (this.nearbyRpPrompt) this.interactNearbyRp();
      else this.useArmorPlate();
    } else if (e.code === 'KeyG') this.rallyCrew();
    else if (e.code === 'KeyX') this.toggleHolster();
    else if (e.code === 'KeyN') this.toggleArpBinaryMode();
    else if (e.code === 'KeyT') this.triggerTaunt();
    else if (e.code === 'KeyM') this.toggleTerritoryMap();
    else if (e.code === 'KeyE' && this.nearStore) this.toggleStore();
    else if (e.code === 'KeyQ') {
      this.tryStartDiveOrVault(false);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (this.nearFenceVault && this.vaultTimer <= 0 && this.playerStamina >= 14) {
        this.tryStartDiveOrVault(true);
      } else if (
        this.playerOnGround &&
        this.vaultTimer <= 0 &&
        this.playerStamina >= 22 &&
        (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyC')) &&
        (this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD'))
      ) {
        this.tryStartDiveOrVault(false);
      } else if (this.playerOnGround && this.vaultTimer <= 0) {
        this.playerVelY = 6.2;
        this.playerOnGround = false;
      }
    }
  }

  private tryStartDiveOrVault(fenceVault: boolean): void {
    if (this.vaultTimer > 0) return;
    const cost = fenceVault ? 14 : 22;
    if (this.playerStamina < cost) return;
    if (!fenceVault && !this.playerOnGround) return;

    let moveF = 0;
    let moveR = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const rightX = Math.cos(this.playerYaw);
    const rightZ = -Math.sin(this.playerYaw);

    if (fenceVault || (moveF === 0 && moveR === 0)) {
      this.vaultDirX = fwdX;
      this.vaultDirZ = fwdZ;
    } else {
      const len = Math.hypot(moveF, moveR) || 1;
      this.vaultDirX = (fwdX * moveF + rightX * moveR) / len;
      this.vaultDirZ = (fwdZ * moveF + rightZ * moveR) / len;
    }

    this.playerStamina = Math.max(0, this.playerStamina - cost);
    this.isFenceVault = fenceVault;
    this.vaultDuration = fenceVault ? 0.44 : 0.48;
    this.vaultTimer = this.vaultDuration;
    this.playerOnGround = false;
    this.playerVelY = 0;
    this.sound.playDiveVault(fenceVault);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (
      this.phase !== 'playing' ||
      this.storeOpen ||
      this.territoryMapOpen ||
      this.phoneOpen ||
      this.emoteWheelOpen
    )
      return;
    this.sound.unlock();

    if (!this.pointerLocked) {
      this.lockPointer();
    }

    if (this.drivingVehicle) {
      if (e.button === 0) {
        this.isDraggingLook = true;
      }
      return;
    }

    if (e.button === 0) {
      if (this.activeEmote !== 'none') {
        this.activeEmote = 'none';
        this.emoteTimer = 0;
        this.syncWeaponVisibility();
      }
      if (!this.inPrison && !this.hasAnyOwnedWeapon()) {
        this.holstered = true;
        this.isDraggingLook = true;
        const now = performance.now();
        if (now - this.unarmedNoticeCooldown > 2400) {
          this.unarmedNoticeCooldown = now;
          this.sound.playEmptyClick();
          this.showBanner('Unarmed · Press [P] → Black Market App to Buy a Gun');
        }
        return;
      }
      if (this.holstered) {
        this.holstered = false;
        this.sound.playHolster(false);
        this.syncWeaponVisibility();
        this.emitHud();
      }
      this.isFiring = true;
      this.semiAutoLock = false;
      this.isDraggingLook = true;
    } else if (e.button === 2) {
      if (this.activeEmote !== 'none') {
        this.activeEmote = 'none';
        this.emoteTimer = 0;
        this.syncWeaponVisibility();
      }
      if (!this.holstered && !this.inPrison && this.hasWeapon(this.currentWeapon)) {
        this.isAds = true;
      }
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.isFiring = false;
      this.semiAutoLock = false;
      this.isDraggingLook = false;

      // Binary Trigger Release Shot on AR-P 5.56 (fires second crisp round on trigger release!)
      if (this.binaryReleaseArmed) {
        this.binaryReleaseArmed = false;
        if (
          this.phase === 'playing' &&
          !this.inPrison &&
          !this.drivingVehicle &&
          !this.holstered &&
          !this.reloading &&
          !this.storeOpen &&
          !this.territoryMapOpen &&
          !this.phoneOpen &&
          !this.emoteWheelOpen &&
          this.currentWeapon === 'arp' &&
          this.arpBinaryMode &&
          this.ammo.arp.inMag > 0
        ) {
          if (this.fireCooldown <= 0) {
            this.firePlayerWeapon();
          } else {
            this.binaryReleasePending = true;
          }
        }
      }
    } else if (e.button === 2) {
      this.isAds = false;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (
      this.phase !== 'playing' ||
      this.storeOpen ||
      this.territoryMapOpen ||
      this.phoneOpen ||
      this.emoteWheelOpen
    )
      return;
    if (!this.pointerLocked && !this.isDraggingLook) return;

    if (this.drivingVehicle) {
      const rate = 0.0023 * this.sensitivity;
      this.vehicleCamYawOffset -= e.movementX * rate;
      if (this.vehicleCamYawOffset > Math.PI) this.vehicleCamYawOffset -= Math.PI * 2;
      if (this.vehicleCamYawOffset < -Math.PI) this.vehicleCamYawOffset += Math.PI * 2;
      this.vehicleCamPitch = THREE.MathUtils.clamp(
        this.vehicleCamPitch + e.movementY * rate * 0.75,
        this.perspective === 'fps' ? -0.25 : 0.06,
        this.perspective === 'fps' ? 0.25 : 0.58
      );
      this.vehicleCamLookIdle = 0;
      return;
    }

    // Smooth precision sensitivity curve tied to ADS blend & optic zoom
    const adsScale = THREE.MathUtils.lerp(1.0, 0.52, this.adsBlend);
    const rate = 0.0022 * this.sensitivity * adsScale;
    const dx = e.movementX * rate;
    const dy = e.movementY * rate;
    this.playerYaw -= dx;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch - dy,
      -0.88,
      0.78
    );

    // Feed spring-damped first-person weapon inertia sway (attenuated cleanly during ADS)
    const swayMult = 1 - this.adsBlend * 0.8;
    this.fpsLookSwayX = THREE.MathUtils.clamp(this.fpsLookSwayX - dx * 0.45 * swayMult, -0.048, 0.048);
    this.fpsLookSwayY = THREE.MathUtils.clamp(this.fpsLookSwayY + dy * 0.35 * swayMult, -0.036, 0.036);
  }

  private handleWheel(e: WheelEvent): void {
    if (
      this.phase !== 'playing' ||
      this.storeOpen ||
      this.territoryMapOpen ||
      this.phoneOpen ||
      this.emoteWheelOpen ||
      this.drivingVehicle
    )
      return;
    if (this.inPrison) {
      if (this.hasShank) {
        this.selectPrisonWeapon(this.prisonWeapon === 'fists' ? 'shank' : 'fists');
      }
      return;
    }
    const ownedList = WEAPON_ORDER.filter((w) => this.ownedWeapons.has(w));
    if (ownedList.length === 0) return;
    const idx = Math.max(0, ownedList.indexOf(this.currentWeapon));
    const nextIdx = (idx + (e.deltaY > 0 ? 1 : -1) + ownedList.length) % ownedList.length;
    this.selectWeapon(ownedList[nextIdx]);
  }

  private handlePointerLockChange(): void {
    const wasLocked = this.pointerLocked;
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pointerLockRequestInFlight = false;
    if (!this.pointerLocked) {
      if (wasLocked) {
        if (this.programmaticUnlock) {
          this.programmaticUnlock = false;
        } else {
          this.lastPointerUnlockAt = performance.now();
        }
      }
      this.isFiring = false;
      this.isAds = false;
      this.binaryReleaseArmed = false;
      this.binaryReleasePending = false;
    } else {
      this.programmaticUnlock = false;
      this.lastPointerUnlockAt = 0;
    }
    this.emitHud();
  }

  private computeTargetPixelRatio(w: number, h: number): number {
    if (this.isSoftwareGl) return 1;
    const nativeDpr = window.devicePixelRatio || 1;
    // Guarantee crisp native 1920x1080 Full HD backing buffer even under 125%/150% OS DPI scaling
    const fullHdScale = Math.max(1920 / Math.max(1, w), 1080 / Math.max(1, h));
    const maxCapByWidth = 2560 / Math.max(1, w);
    let desired = nativeDpr;
    if (this.graphicsQuality === 'low') {
      desired = Math.min(Math.max(1, nativeDpr), 1.25);
    } else if (this.graphicsQuality === 'medium') {
      desired = Math.min(1.5, Math.max(nativeDpr, fullHdScale));
    } else if (this.graphicsQuality === 'high') {
      desired = Math.min(1.75, Math.max(nativeDpr, fullHdScale));
    } else {
      desired = Math.min(2.0, Math.max(nativeDpr, fullHdScale));
    }
    return Math.max(1, Math.min(desired, Math.max(1, maxCapByWidth)));
  }

  public syncViewport(): void {
    this.handleResize();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || this.container.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || this.container.clientHeight || window.innerHeight));
    const targetDpr = this.computeTargetPixelRatio(w, h);
    if (Math.abs(this.renderer.getPixelRatio() - targetDpr) > 0.01) {
      this.renderer.setPixelRatio(targetDpr);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.postPipeline) {
      this.postPipeline.setSize(w, h);
    }
  }

  // --- COMBAT & BALLISTICS ---

  private startReload(): void {
    if (this.reloading || !this.hasWeapon(this.currentWeapon)) return;
    const spec = WEAPONS[this.currentWeapon];
    const st = this.ammo[this.currentWeapon];
    if (st.inMag >= this.getEffectiveMagSize(this.currentWeapon) || st.reserve <= 0) return;

    this.reloading = true;
    this.reloadTimer = spec.reloadTime;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.sound.playReload('start');
    this.emitHud();
  }

  private firePlayerWeapon(): void {
    if (!this.hasWeapon(this.currentWeapon) || this.holstered) return;
    const spec = WEAPONS[this.currentWeapon];
    const st = this.ammo[this.currentWeapon];

    if (this.reloading) return;
    if (st.inMag <= 0) {
      this.binaryReleaseArmed = false;
      this.binaryReleasePending = false;
      this.sound.playEmptyClick();
      this.startReload();
      this.fireCooldown = 0.25;
      return;
    }

    st.inMag--;
    this.fireCooldown = 1 / spec.fireRate;
    if (!spec.automatic) {
      this.semiAutoLock = true;
    }
    if (this.currentWeapon === 'arp' && spec.binaryTrigger && this.arpBinaryMode && this.isFiring) {
      this.binaryReleaseArmed = true;
    }

    // Audio & Muzzle light (shorter & softer in FPS so target sight picture stays 100% clear!)
    const isFpsView = this.perspective === 'fps';
    this.sound.playGunshot(this.currentWeapon, 0);
    this.playerFiredRecently = 3.2;
    this.playerMuzzleFlashTimer = isFpsView
      ? this.currentWeapon === 'draco'
        ? 0.032
        : 0.026
      : this.currentWeapon === 'draco'
      ? 0.052
      : 0.044;

    // Tactile recoil kick & weapon impulse (reduced by Armory Compensator & Grip + Steady Aim Cigar!)
    const crouchMult = this.keys.has('KeyC') || this.keys.has('ControlLeft') ? 0.68 : 1.0;
    const adsMult = this.isAds ? 0.72 : 1.0;
    const gripMult = (this.hasTacticalGrip ? 0.68 : 1.0) * (this.steadyAimTimer > 0 ? 0.7 : 1.0);
    const kickPitch = spec.recoilPitch * crouchMult * adsMult * gripMult;
    const kickYaw = (Math.random() - 0.5) * 2 * spec.recoilYaw * crouchMult * adsMult * gripMult;
    const fpsVisMult = isFpsView ? 0.52 : 1.0;

    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch + kickPitch * 0.62, -0.88, 0.82);
    this.playerYaw += kickYaw * 0.45;
    this.recoilPitchOffset = Math.min(0.09, this.recoilPitchOffset + kickPitch * (isFpsView ? 0.55 : 0.9));
    this.recoilYawOffset += kickYaw * (isFpsView ? 0.6 : 1.0);
    this.weaponKickZ = Math.min(
      0.11,
      this.weaponKickZ + (this.currentWeapon === 'shotgun' ? 0.1 : 0.038) * (isFpsView ? 0.72 : 1.0)
    );
    this.weaponKickRotX = Math.min(
      isFpsView ? 0.14 : 0.28,
      this.weaponKickRotX + (this.currentWeapon === 'shotgun' ? 0.22 : 0.075) * fpsVisMult
    );
    this.weaponKickRoll = THREE.MathUtils.clamp(
      this.weaponKickRoll + (Math.random() - 0.5) * (this.currentWeapon === 'shotgun' ? 0.08 : 0.036) * fpsVisMult,
      -0.06,
      0.06
    );
    this.fovPunch = Math.min(
      2.2,
      this.fovPunch +
        (this.currentWeapon === 'shotgun' ? 1.8 : this.currentWeapon === 'draco' ? 0.85 : 0.42) * fpsVisMult
    );
    this.weaponSlideKick = this.currentWeapon === 'shotgun' ? 0.085 : 0.042;
    this.magFeedPulse = 1.0;
    this.bloom = Math.min(0.052, this.bloom + (this.isAds ? 0.0036 : 0.0075));
    this.cameraShake = Math.min(
      isFpsView ? 0.045 : 0.095,
      this.cameraShake +
        (this.currentWeapon === 'shotgun'
          ? 0.064
          : this.currentWeapon === 'draco'
          ? 0.024
          : this.currentWeapon === 'arp'
          ? 0.016
          : 0.014) *
          fpsVisMult
    );

    // Determine visual muzzle world origin
    const activeRig = isFpsView
      ? this.fpsWeapons[this.currentWeapon]
      : this.playerRig?.weaponRig;
    const muzzleOrigin = _v1.set(this.playerX, this.playerY + 1.45, this.playerZ);
    if (activeRig) {
      activeRig.muzzle.getWorldPosition(muzzleOrigin);
      activeRig.muzzleFlash.visible = true;
      activeRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleLight.position.copy(muzzleOrigin);
      if (this.currentWeapon === 'draco') {
        this.muzzleLight.color.setHex(0xffaa44);
        this.muzzleLight.distance = isFpsView ? 8.0 : 10.5;
        this.muzzleLight.intensity = isFpsView ? 3.4 : 7.8;
      } else {
        this.muzzleLight.color.setHex(0xffbe68);
        this.muzzleLight.distance = isFpsView ? 6.0 : 7.5;
        this.muzzleLight.intensity = isFpsView ? 2.1 : 4.6;
      }
    }

    // Eject brass shell casing + crisp unobtrusive gunsmoke (shifted forward & subtle in FPS!)
    this.spawnShellCasing(muzzleOrigin, this.playerYaw);
    this.camera.getWorldDirection(_dir);
    if (isFpsView) {
      // Subtle translucent smoke wisp pushed ahead of the muzzle so ADS / iron sights stay crystal clear
      _v2.copy(muzzleOrigin).addScaledVector(_dir, 0.55);
      this.spawnSmokePuff(
        _v2,
        0.12,
        0.58,
        0.48,
        this.currentWeapon === 'draco' ? 0xf3dfc2 : 0xdbe2ea,
        _dir.x * 2.8 + (Math.random() - 0.5) * 0.45,
        0.52 + Math.random() * 0.3,
        _dir.z * 2.8 + (Math.random() - 0.5) * 0.45,
        1.8,
        this.currentWeapon === 'draco' ? 0.2 : 0.14,
        false
      );
    } else if (this.currentWeapon === 'draco') {
      for (let k = 0; k < 2; k++) {
        const fwdSpeed = 2.4 + k * 1.35 + Math.random() * 0.9;
        this.spawnSmokePuff(
          muzzleOrigin,
          0.22 + k * 0.08,
          1.35 + k * 0.25,
          1.15 + Math.random() * 0.5,
          0xffe6c2,
          _dir.x * fwdSpeed + (Math.random() - 0.5) * 0.75,
          0.35 + Math.random() * 0.4,
          _dir.z * fwdSpeed + (Math.random() - 0.5) * 0.75,
          2.2,
          0.38,
          true
        );
      }
    } else {
      this.spawnSmokePuff(
        muzzleOrigin,
        0.2,
        0.95,
        0.55,
        0xe0e5ec,
        _dir.x * 1.8 + (Math.random() - 0.5) * 0.5,
        0.45 + Math.random() * 0.35,
        _dir.z * 1.8 + (Math.random() - 0.5) * 0.5,
        2.0,
        0.32,
        false
      );
    }

    // Base spread (tightened by Compensator & Grip Kit and Steady Aim!)
    const baseSpread = THREE.MathUtils.lerp(spec.spreadHip, spec.spreadAds, this.adsBlend);
    const totalSpread = (baseSpread + this.bloom) * crouchMult * gripMult;

    let anyBodyHit = false;
    let anyHeadHit = false;
    let anyKill = false;

    // Aggregate multi-pellet hits per NPC so shotgun blasts deal crisp combined damage without spam
    const pelletDamageByNpc = new Map<
      string,
      {
        npc: NpcActor;
        totalDamage: number;
        headshot: boolean;
        caughtLacking: boolean;
        hitPoint: THREE.Vector3;
      }
    >();

    // In TPS mode, ignore world/enemy intersections located *behind* the player's body along the camera ray
    const isTps = this.perspective === 'tps';
    let minPlayerDist = 0;
    if (isTps) {
      const toPlayerX = this.playerX - this.camera.position.x;
      const toPlayerY = this.playerY + 1.4 - this.camera.position.y;
      const toPlayerZ = this.playerZ - this.camera.position.z;
      this.camera.getWorldDirection(_dir);
      minPlayerDist = Math.max(0, toPlayerX * _dir.x + toPlayerY * _dir.y + toPlayerZ * _dir.z - 0.35);
    }

    // Raycast per pellet from camera center so aim matches crosshair & 3D sights 100%
    for (let p = 0; p < spec.pellets; p++) {
      const sx = (Math.random() - 0.5) * 2 * totalSpread;
      const sy = (Math.random() - 0.5) * 2 * totalSpread;

      _aimNdc.set(sx, sy);
      _raycaster.camera = this.camera;
      _raycaster.setFromCamera(_aimNdc, this.camera);
      _raycaster.far = spec.range;

      // 1. Check world obstacles (fast flat proxy mesh list, non-recursive!)
      const worldHits = _raycaster.intersectObjects(this.map.raycastMeshes, false);
      let maxDist = spec.range;
      let hasValidWorldHit = false;
      let hasWorldHitNormal = false;
      const hitPoint = _v2
        .copy(_raycaster.ray.origin)
        .addScaledVector(_raycaster.ray.direction, spec.range);

      for (let w = 0; w < worldHits.length; w++) {
        if (worldHits[w].distance >= minPlayerDist) {
          maxDist = worldHits[w].distance;
          hitPoint.copy(worldHits[w].point);
          hasValidWorldHit = true;
          if (worldHits[w].face) {
            _hitNormal.copy(worldHits[w].face!.normal);
            worldHits[w].object.getWorldQuaternion(_objQuat);
            _hitNormal.applyQuaternion(_objQuat).normalize();
            hasWorldHitNormal = true;
          }
          break;
        }
      }

      // 2. Check rival NPC hitboxes closer than wall hit (with strict headshot priority)
      const enemyHits = _raycaster.intersectObjects(this.npcHitboxes, false);
      let struckNpc: NpcActor | null = null;
      let struckHead = false;
      let struckDist = maxDist;

      for (let eIdx = 0; eIdx < enemyHits.length; eIdx++) {
        const h = enemyHits[eIdx];
        if (h.distance < minPlayerDist) continue;
        if (h.distance >= maxDist) break;
        const npcId = h.object.userData.npcId as string | undefined;
        const npcFaction = h.object.userData.faction as FactionId | undefined;
        if (!npcId || npcFaction === this.playerGang) continue;
        const npc = this.npcById.get(npcId);
        if (!npc || !npc.alive) continue;

        struckNpc = npc;
        struckHead = h.object.userData.hitbox === 'head';
        struckDist = h.distance;
        hitPoint.copy(h.point);

        // If body hitbox grazed first at neck/chin seam, promote to headshot if head hitbox is within 0.35m
        if (!struckHead) {
          for (let k = eIdx + 1; k < enemyHits.length; k++) {
            const hk = enemyHits[k];
            if (hk.distance - h.distance > 0.35 || hk.distance >= maxDist) break;
            if (hk.object.userData.npcId === npcId && hk.object.userData.hitbox === 'head') {
              struckHead = true;
              struckDist = hk.distance;
              hitPoint.copy(hk.point);
              break;
            }
          }
        }
        break;
      }

      // 2b. Check active Rival Drive-By Vehicle hitbox if closer than wall/NPC hit
      let struckDriveBy = false;
      if (this.driveByHitboxes.length > 0 && this.activeStreetEvent?.vehicle && !this.activeStreetEvent.vehicle.wrecked) {
        const carHits = _raycaster.intersectObjects(this.driveByHitboxes, false);
        for (let cIdx = 0; cIdx < carHits.length; cIdx++) {
          const ch = carHits[cIdx];
          if (ch.distance < minPlayerDist) continue;
          if (ch.distance < struckDist) {
            struckNpc = null;
            struckDriveBy = true;
            struckDist = ch.distance;
            hitPoint.copy(ch.point);
          }
          break;
        }
      }

      // Spawn volumetric bullet tracer from muzzle to impact point
      this.spawnTracer(muzzleOrigin, hitPoint, spec.tracerColor, 0.055);

      if (struckDriveBy) {
        const falloffT = THREE.MathUtils.clamp(
          (struckDist - spec.falloffStart) / Math.max(1, spec.falloffEnd - spec.falloffStart),
          0,
          1
        );
        const carDmg = Math.max(4, Math.round(spec.damage * THREE.MathUtils.lerp(1.0, spec.minDamageMult, falloffT) * 0.85));
        const wrecked = this.damageDriveByVehicle(carDmg, hitPoint);
        anyBodyHit = true;
        if (wrecked) anyKill = true;
        this.spawnSparks(hitPoint, 0xffd27a, 5);
      } else if (struckNpc) {
        // Check if player caught this opp lacking (unalerted or shot from behind/flank!)
        const toPlayerX = this.playerX - struckNpc.x;
        const toPlayerZ = this.playerZ - struckNpc.z;
        const distToOpp = Math.hypot(toPlayerX, toPlayerZ) || 1;
        const npcFwdX = -Math.sin(struckNpc.yaw);
        const npcFwdZ = -Math.cos(struckNpc.yaw);
        const facingDot = (npcFwdX * toPlayerX + npcFwdZ * toPlayerZ) / distToOpp;
        const caughtLacking = !struckNpc.isApd && (struckNpc.alertTimer <= 0 || facingDot < 0.05);

        // Realistic ballistic distance falloff + caliber armor penetration against SWAT body armor
        const falloffT = THREE.MathUtils.clamp(
          (struckDist - spec.falloffStart) / Math.max(1, spec.falloffEnd - spec.falloffStart),
          0,
          1
        );
        const falloffMult = THREE.MathUtils.lerp(1.0, spec.minDamageMult, falloffT);
        const armorMult =
          !struckHead && struckNpc.isApd
            ? THREE.MathUtils.lerp(0.6, 1.0, spec.armorPenetration)
            : 1.0;

        const hpRoundMult = this.hasHollowPoints ? 1.22 : 1.0;
        const pelletDmg =
          struckHead && spec.headshotInstaKill
            ? 999
            : Math.max(
                1,
                Math.round(spec.damage * falloffMult * armorMult * hpRoundMult * (caughtLacking ? 1.25 : 1.0))
              );

        const existing = pelletDamageByNpc.get(struckNpc.id);
        if (existing) {
          existing.totalDamage += pelletDmg;
          if (struckHead) existing.headshot = true;
          if (caughtLacking) existing.caughtLacking = true;
        } else {
          pelletDamageByNpc.set(struckNpc.id, {
            npc: struckNpc,
            totalDamage: pelletDmg,
            headshot: struckHead,
            caughtLacking,
            hitPoint: hitPoint.clone(),
          });
        }
      } else if (hasValidWorldHit) {
        this.spawnSparks(hitPoint, 0xffd27a, spec.pellets > 1 ? 2 : 4);
        if (hasWorldHitNormal && (spec.pellets === 1 || p % 2 === 0)) {
          this.spawnBulletHole(hitPoint, _hitNormal);
        }
        if (spec.pellets === 1 || p % 3 === 0) {
          this.spawnSmokePuff(hitPoint, 0.28, 1.15, 0.42, 0xc7c3bc);
        }
      }
    }

    // Apply aggregated ballistic damage once per struck target
    pelletDamageByNpc.forEach((hit) => {
      const killed = this.damageNpc(
        hit.npc,
        hit.totalDamage,
        'YOU',
        this.playerGang,
        spec.shortName,
        hit.headshot,
        hit.caughtLacking,
        hit.hitPoint,
        this.playerX,
        this.playerZ
      );
      if (hit.headshot) anyHeadHit = true;
      else anyBodyHit = true;
      if (killed) anyKill = true;
      const bdx = hit.hitPoint.x - this.playerX;
      const bdz = hit.hitPoint.z - this.playerZ;
      this.spawnBloodBurst(
        hit.hitPoint,
        bdx,
        bdz,
        hit.headshot ? 1.85 : killed ? 1.45 : 1.0,
        0
      );
    });

    // Realistic Police Sighting & 911 Witness Dispatch on Gunfire
    const shotHeat = this.currentWeapon === 'draco' ? 2.4 : this.currentWeapon === 'shotgun' ? 2.1 : 1.5;
    let copSawOrHeard = false;
    let civilianWitness: NpcActor | null = null;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.alive) continue;
      const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
      if (n.isApd) {
        if (
          dSq < 26 * 26 ||
          (dSq < 48 * 48 &&
            this.hasLineOfSight(n.x, 1.45, n.z, this.playerX, this.playerY + 1.35, this.playerZ))
        ) {
          copSawOrHeard = true;
          break;
        }
      } else if (n.isCivilian && dSq < 46 * 46 && !civilianWitness) {
        civilianWitness = n;
      }
    }
    const prevStars = this.getWantedLevel();
    if (copSawOrHeard) {
      this.addWantedHeat(shotHeat * 1.45);
      this.lastKnownPlayerX = this.playerX;
      this.lastKnownPlayerZ = this.playerZ;
      this.policeSightTimer = Math.max(this.policeSightTimer, 4.2);
      const newStars = this.getWantedLevel();
      if (newStars >= 1) {
        this.policeStatus = 'pursuit';
        if (newStars > prevStars) this.triggerApdDispatch(newStars);
      }
    } else if (civilianWitness) {
      // Civilian dials 911 with realistic ~2.1s delay (slower ID when wearing ski mask!)
      this.pending911Heat = Math.min(26, this.pending911Heat + shotHeat);
      this.pending911X = this.playerX;
      this.pending911Z = this.playerZ;
      if (this.pending911Timer <= 0) {
        this.pending911Timer = this.wearingMask ? 3.2 : 2.1;
        if (civilianWitness.chatterCooldown <= 0 && Math.random() < 0.42) {
          civilianWitness.chatterCooldown = 18;
          this.pushChatter(
            civilianWitness.name,
            'civilian',
            '911?! Shots fired right out here — send Atlanta PD!'
          );
        }
      }
    }

    const alertRadiusSq = spec.soundRadius * spec.soundRadius;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.alive || n.faction === this.playerGang) continue;
      const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
      if (dSq < alertRadiusSq) {
        if (n.isCivilian) {
          n.panicTimer = 10 + Math.random() * 5;
          if (dSq < 28 * 28 && Math.random() < 0.2 && n.chatterCooldown <= 0) {
            n.chatterCooldown = 16;
            this.pushChatter(n.name, 'civilian', 'Whoa, shots fired! Get out the street!');
          }
          continue;
        }
        n.alertTimer = Math.max(n.alertTimer, 11);
        if (dSq < 26 * 26 && Math.random() < 0.16 && n.chatterCooldown <= 0) {
          n.chatterCooldown = 14;
          const line =
            this.currentWeapon === 'draco'
              ? 'Watch out, he letting that Draco bark!'
              : 'Shots fired right here — get to cover!';
          this.pushChatter(n.name, n.faction, line);
        }
      }
    }

    if (anyKill || anyHeadHit || anyBodyHit) {
      this.hitmarkerType = anyKill ? 'kill' : anyHeadHit ? 'head' : 'body';
      this.hitmarkerTimer = anyKill ? 0.28 : 0.16;
      this.sound.playHitmarker(anyHeadHit, anyKill);
    }

    if (st.inMag === 0 && st.reserve > 0) {
      this.startReload();
    }
  }

  private damageNpc(
    npc: NpcActor,
    amount: number,
    killerName: string,
    killerFaction: FactionId,
    _weaponShortName: string,
    headshot: boolean,
    caughtLacking = false,
    hitPoint?: THREE.Vector3,
    sourceX?: number,
    sourceZ?: number
  ): boolean {
    if (!npc.alive) return false;
    npc.hp -= amount;
    npc.hitFlashTimer = 0.12;

    // Stamp localized 3D wet bullet wound & radial blood splatter directly onto struck limb/head/torso!
    const woundWorld = hitPoint
      ? _v1.copy(hitPoint)
      : _v1.set(
          npc.x + (Math.random() - 0.5) * 0.24,
          npc.y + (headshot ? 1.62 : 1.02 + Math.random() * 0.38),
          npc.z + (Math.random() - 0.5) * 0.24
        );
    const struckZone = npc.rig.addWound(woundWorld, headshot);
    npc.flinchTimer = 0.26;
    npc.flinchZone = struckZone;

    if (npc.isCivilian) {
      npc.panicTimer = 14;
    } else {
      npc.alertTimer = 14;
      // Wounded crew members immediately duck for cover like GTA gunfights
      if (npc.hp > 0 && npc.hp < 70) {
        npc.coverTimer = Math.max(npc.coverTimer, 3.6);
        this.alertNearbyAllies(npc, 28);
      }
    }

    for (const mat of npc.rig.hitFlashMaterials) {
      mat.emissive.setHex(headshot ? 0xff2a2a : 0xffffff);
      mat.emissiveIntensity = headshot ? 0.85 : 0.55;
    }

    if (killerName === 'YOU') {
      this.crimesAssaults++;
      if (npc.isApd) {
        this.crimesCopAssaults++;
        const prevCopStars = this.getWantedLevel();
        this.addWantedHeat(10);
        this.lastKnownPlayerX = this.playerX;
        this.lastKnownPlayerZ = this.playerZ;
        this.policeSightTimer = Math.max(this.policeSightTimer, 5.2);
        this.policeStatus = 'pursuit';
        this.alertNearbyAllies(npc, 75);
        const nextCopStars = this.getWantedLevel();
        if (nextCopStars >= 1 && nextCopStars > prevCopStars) {
          this.triggerApdDispatch(nextCopStars);
        }
      }
    }

    if (npc.hp <= 0) {
      npc.alive = false;
      npc.crouching = false;
      npc.deadBodyTimer = 3.0; // Dead bodies stay on ground for exactly 3 seconds before despawning!
      npc.respawnTimer = npc.isApd ? 90 : npc.isCivilian ? 14 : 9 + Math.random() * 4;
      npc.followingPlayer = false;
      npc.rig.weaponRig.muzzleFlash.visible = false;

      // Compute natural directional death collapse away from incoming shot
      let fallForward = true;
      if (sourceX !== undefined && sourceZ !== undefined) {
        const shotDx = npc.x - sourceX;
        const shotDz = npc.z - sourceZ;
        const fwdX = -Math.sin(npc.yaw);
        const fwdZ = -Math.cos(npc.yaw);
        fallForward = shotDx * fwdX + shotDz * fwdZ >= 0;
      }
      npc.deathFallPitch = fallForward ? Math.PI / 2 : -Math.PI / 2;
      npc.deathFallRoll = (Math.random() - 0.5) * 0.55;

      // Add secondary heavy lethal blood soak smear slightly offset on kill
      _v2.copy(woundWorld).add(
        _v3.set((Math.random() - 0.5) * 0.14, -0.08 + (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.14)
      );
      npc.rig.addWound(_v2, headshot);

      // Expanding glossy dark-crimson blood puddle beneath downed body
      this.spawnBloodPool(npc.x, 0, npc.z, headshot ? 1.85 : 1.45, true);

      if (killerName === 'YOU') {
        this.crimesHomicides++;
        if (npc.isCivilian) {
          const prevStars = this.getWantedLevel();
          this.addWantedHeat(22);
          this.lastKnownPlayerX = this.playerX;
          this.lastKnownPlayerZ = this.playerZ;
          const newStars = this.getWantedLevel();
          if (newStars >= 1) {
            this.policeStatus = this.policeSightTimer > 0 ? 'pursuit' : 'searching';
            if (newStars > prevStars) this.triggerApdDispatch(newStars);
          }
          this.showBanner(`LOCAL CIVILIAN DOWN · 911 DISPATCH ALERTED`);
        } else {
          this.playerKills++;
          this.playerStreak++;
          this.bodiesThisLife++;
          if (this.bodiesThisLife > this.bestBodiesInLife) {
            this.bestBodiesInLife = this.bodiesThisLife;
          }
          const baseReward = npc.isApd ? 325 : headshot ? 250 : 150;
          const lackingBonus = caughtLacking ? 100 : 0;
          const totalReward = baseReward + lackingBonus;
          this.playerCash += totalReward;

          const baseRepGain = (npc.isApd ? 60 : 25) + (headshot ? 20 : 0) + (caughtLacking ? 25 : 0);
          const repGain = Math.round(baseRepGain * (this.repBoostTimer > 0 ? 1.25 : 1.0));
          this.playerRep += repGain;

          const prevStars = this.getWantedLevel();
          this.addWantedHeat(npc.isApd ? 20 : 6);
          if (npc.isApd) {
            this.lastKnownPlayerX = this.playerX;
            this.lastKnownPlayerZ = this.playerZ;
            this.policeSightTimer = Math.max(this.policeSightTimer, 6.0);
            this.policeStatus = 'pursuit';
          }
          const newStars = this.getWantedLevel();
          if (newStars >= 1 && newStars > prevStars) {
            this.triggerApdDispatch(newStars);
          }

          if (npc.isApd) {
            this.showBanner(`OFFICER DOWN · +$${totalReward} · +${repGain} Rep · APD CODE 3`);
          } else if (caughtLacking && headshot) {
            this.showBanner(`CAUGHT ${npc.name.toUpperCase()} LACKING · INSTA HEADSHOT (+$${totalReward})`);
          } else if (caughtLacking) {
            this.showBanner(`CAUGHT ${npc.name.toUpperCase()} LACKING (+$${totalReward})`);
          } else if (headshot) {
            this.showBanner(`INSTA HEADSHOT · ${npc.name} (+$${totalReward})`);
          }

          this.registerCombatKill({
            isHeadshot: headshot,
            caughtLacking,
            isApd: npc.isApd,
            cashReward: totalReward,
          });

          if (this.playerStreak === 3) {
            this.showBanner('3x Street Streak · +$200 Bonus · +40 Rep');
            this.playerCash += 200;
            this.playerRep += 40;
          } else if (this.playerStreak === 5) {
            this.showBanner('5x City Demon · +$400 Bonus · +80 Rep');
            this.playerCash += 400;
            this.playerRep += 80;
          }

          // Saints Row 2 Gang Territory Takeover Progress on rival gang eliminations!
          if (!npc.isApd && npc.faction !== this.playerGang) {
            const fightZone =
              this.getTerritoryAt(npc.x, npc.z) ||
              this.getTerritoryAt(this.playerX, this.playerZ);
            if (fightZone && fightZone.owner !== this.playerGang) {
              const boost = headshot || caughtLacking ? 46 : 34;
              this.advanceTerritoryCapture(fightZone, this.playerGang, boost);
            }
          }
        }
      }

      // Broadcast live ATL NEWS breaking story for major Zone 6 eliminations
      if (npc.isApd) {
        this.pushNews(
          `APD OFFICER DOWN IN ZONE 6 — SWAT UNITS RESPONDING WITH CODE 3 BACKUP.`,
          'police',
          'apd'
        );
      } else if (npc.isCivilian) {
        this.pushNews(
          `SHOOTING REPORTED IN ATLANTA — CIVILIAN STRUCK, POLICE INVESTIGATING SCENE.`,
          'shooting',
          'civilian'
        );
      } else {
        const victimTag = GANGS[npc.faction as GangId]?.shortName ?? 'GANG';
        const killerTag =
          killerFaction === 'apd'
            ? 'APD OFFICER'
            : killerFaction === 'civilian'
            ? 'UNKNOWN SUSPECT'
            : `${GANGS[killerFaction].shortName} MEMBER`;
        this.pushNews(
          `A ${victimTag} MEMBER WAS GUNNED DOWN BY A ${killerTag}, POLICE ARE INVESTIGATING.`,
          'shooting',
          killerFaction
        );
      }

      // Drop loot on street for armed targets
      if (!npc.isCivilian) {
        this.spawnPickup(npc.x, npc.z, npc.isApd || Math.random() < 0.48 ? 'armor' : 'cash');
      }

      // If this NPC belonged to an active random street event, check if the threat is cleared!
      if (npc.isEventNpc && this.activeStreetEvent && npc.eventId === this.activeStreetEvent.id) {
        this.checkStreetEventSquadCleared();
      }

      // Check active Burner Phone Hit Contract bounty!
      if (
        this.activeHustle &&
        this.activeHustle.type === 'hit_contract' &&
        this.activeHustleTargetNpcId === npc.id
      ) {
        this.completeActiveHustle();
      }

      this.emitHud();
      return true;
    }
    return false;
  }

  private computeRelativeAngle(sourceX: number, sourceZ: number): number {
    // Returns signed angle in radians relative to player forward:
    // 0 = straight ahead (top), +PI/2 = right, +-PI = behind (bottom), -PI/2 = left
    const dx = sourceX - this.playerX;
    const dz = sourceZ - this.playerZ;
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const rightX = Math.cos(this.playerYaw);
    const rightZ = -Math.sin(this.playerYaw);
    return Math.atan2(dx * rightX + dz * rightZ, dx * fwdX + dz * fwdZ);
  }

  private damagePlayer(
    amount: number,
    attackerX: number,
    attackerZ: number,
    _attackerName: string,
    _attackerFaction: FactionId,
    _weaponName: string
  ): void {
    if (this.phase !== 'playing') return;

    // Top-Shelf Flask Grit buff cuts incoming damage by 25%
    const effectiveAmount = this.gritBuffTimer > 0 ? amount * 0.75 : amount;

    // Armor absorbs 62% of incoming gunfire
    let hpDamage = effectiveAmount;
    if (this.playerArmor > 0) {
      const absorbed = Math.min(this.playerArmor, effectiveAmount * 0.62);
      this.playerArmor = Math.max(0, this.playerArmor - absorbed);
      hpDamage = effectiveAmount - absorbed;
    }

    this.playerHealth = Math.max(0, this.playerHealth - hpDamage);
    this.damageFlash = Math.min(1, this.damageFlash + 0.55);
    this.cameraShake = Math.min(0.11, this.cameraShake + 0.045);

    // Compute exact directional hit indicator relative to player facing & store world source so it tracks as you turn!
    const relAngle = this.computeRelativeAngle(attackerX, attackerZ);
    this.damageAngle = relAngle;
    const maxLife = 1.35;
    let merged = false;
    for (let i = 0; i < this.damageIndicators.length; i++) {
      const existing = this.damageIndicators[i];
      const existingAng = this.computeRelativeAngle(existing.sourceX, existing.sourceZ);
      let diff = ((relAngle - existingAng + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.38) {
        existing.sourceX = attackerX;
        existing.sourceZ = attackerZ;
        existing.life = maxLife;
        existing.maxLife = maxLife;
        merged = true;
        break;
      }
    }
    if (!merged) {
      this.damageIndicators.push({
        id: this.nextDamageIndicatorId++,
        sourceX: attackerX,
        sourceZ: attackerZ,
        life: maxLife,
        maxLife,
      });
      if (this.damageIndicators.length > 4) {
        this.damageIndicators.shift();
      }
    }
    this.sound.playDamageTaken();
    this.emitHud();

    // Spray blood on player impact (visible in third-person & leaving splatters on floor)
    _v3.set(this.playerX, this.playerY + 1.15, this.playerZ);
    this.spawnBloodBurst(
      _v3,
      this.playerX - attackerX,
      this.playerZ - attackerZ,
      hpDamage >= 24 ? 1.15 : 0.72,
      this.playerY
    );
    if (this.playerRig) {
      const dxIn = attackerX - this.playerX;
      const dzIn = attackerZ - this.playerZ;
      const distIn = Math.hypot(dxIn, dzIn) || 1;
      const hitH = 0.85 + Math.random() * 0.65;
      _v3.set(
        this.playerX + (dxIn / distIn) * 0.22 + (Math.random() - 0.5) * 0.14,
        this.playerY + hitH,
        this.playerZ + (dzIn / distIn) * 0.22 + (Math.random() - 0.5) * 0.14
      );
      this.playerRig.addWound(_v3, hitH > 1.44);
    }

    if (this.playerHealth <= 0) {
      if (this.drivingVehicle) {
        this.exitCurrentVehicle(true);
      }
      this.spawnBloodPool(this.playerX, this.playerY, this.playerZ, 1.65, true);
      this.storeOpen = false;
      this.territoryMapOpen = false;
      this.phoneOpen = false;
      this.emoteWheelOpen = false;
      this.activeEmote = 'none';
      this.emoteTimer = 0;
      this.arrestProgress = 0;
      this.damageIndicators.length = 0;
      this.playerDeaths++;
      this.playerStreak = 0;
      this.isFiring = false;
      this.isAds = false;

      if (this.inPrison) {
        // Knocked out inside prison: lose shank, sentence keeps ticking, wake up back in Block A cell
        this.phase = 'dead';
        this.deathOrbitAngle = this.playerYaw + 0.6;
        this.sound.playWastedDrop();
        this.hasShank = false;
        this.prisonWeapon = 'fists';
        this.playerRespawnTimer = 3.0;
        this.showBanner('KNOCKED OUT IN CELLBLOCK · SHANK CONFISCATED');
        this.syncWeaponVisibility();
        this.emitHud();
        return;
      }

      // If killed by APD police (or downed while wanted with police right on scene) -> booked into Prison!
      const apdNearby =
        this.getWantedLevel() >= 1 &&
        this.npcs.some(
          (n) =>
            n.isApd &&
            n.alive &&
            (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2 < 24 * 24
        );
      if (_attackerFaction === 'apd' || apdNearby) {
        this.sendPlayerToPrison('killed_by_police');
        return;
      }

      this.phase = 'dead';
      this.deathOrbitAngle = this.playerYaw + 0.65;
      this.sound.playWastedDrop();
      this.wantedHeat = Math.max(0, this.wantedHeat - 45);
      if (this.getWantedLevel() < 1) {
        this.withdrawApdUnits();
      }
      this.playerRespawnTimer = 4.0;
      this.emitHud();
    }
  }

  private pushChatter(speaker: string, faction: FactionId, text: string): void {
    this.chatter.unshift({
      id: this.nextChatterId++,
      speaker,
      faction,
      text,
      timestamp: performance.now(),
    });
    if (this.chatter.length > 4) {
      this.chatter.pop();
    }
  }

  private addWantedHeat(amount: number): void {
    // Wearing a ski mask disguises your identity and cuts heat gain by 35%!
    const mult = this.wearingMask ? 0.65 : 1.0;
    this.wantedHeat = Math.min(100, this.wantedHeat + amount * mult);
    this.heatDecayDelay = 5.0;
  }

  private getWantedLevel(): number {
    if (this.wantedHeat >= 96) return 5;
    if (this.wantedHeat >= 85) return 4;
    if (this.wantedHeat >= 68) return 3;
    if (this.wantedHeat >= 46) return 2;
    if (this.wantedHeat >= 24) return 1;
    return 0;
  }

  private getStreetRank(): string {
    if (this.playerRep >= 900) return 'Zone 6 OG';
    if (this.playerRep >= 550) return 'Certified';
    if (this.playerRep >= 300) return 'Shooter';
    if (this.playerRep >= 120) return 'Block Runner';
    return 'Youngin';
  }

  private triggerApdDispatch(stars = this.getWantedLevel()): void {
    // NEVER spawn extra cops or teleport police in front of the player!
    // Only already-active spawned patrol cops on the map react if they spot you.
    if (this.inPrison || stars < 1) return;
    const activeCopNearby = this.npcs.some(
      (n) =>
        n.isApd &&
        n.alive &&
        (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2 < 68 * 68
    );
    if (activeCopNearby) {
      this.sound.playDistantSiren();
      this.showBanner(`${stars} STAR${stars > 1 ? 'S' : ''} · NEARBY APD PATROL ALERTED`);
    }
  }

  private alertNearbyAllies(source: NpcActor, radius: number): void {
    const rSq = radius * radius;
    for (const ally of this.npcs) {
      if (!ally.alive || ally.id === source.id || ally.faction !== source.faction) continue;
      const dSq = (ally.x - source.x) ** 2 + (ally.z - source.z) ** 2;
      if (dSq < rSq) {
        ally.alertTimer = Math.max(ally.alertTimer, 11);
      }
    }
  }

  private showBanner(msg: string): void {
    this.bannerMessage = msg;
    this.bannerTimer = 3.4;
  }

  // --- VFX SPAWNERS ---

  private getTracerMat(color: number): THREE.MeshBasicMaterial {
    let mat = this.tracerMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      this.tracerMats.set(color, mat);
    }
    return mat;
  }

  private getSparkMat(color: number): THREE.MeshBasicMaterial {
    let mat = this.sparkMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color, fog: false });
      this.sparkMats.set(color, mat);
    }
    return mat;
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3, color: number, duration: number): void {
    const dist = start.distanceTo(end);
    if (dist < 0.25) return;

    if (this.tracers.length >= 36) {
      const oldest = this.tracers.shift()!;
      this.scene.remove(oldest.mesh);
    }

    // Reuse shared unit-length tracer geometry & cached material (zero GPU buffer allocations!)
    const mesh = new THREE.Mesh(this.tracerGeo, this.getTracerMat(color));
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.scale.set(1, 1, Math.min(dist, 55));
    mesh.lookAt(end);
    this.scene.add(mesh);

    this.tracers.push({ mesh, life: duration, maxLife: duration });
  }

  private spawnSparks(point: THREE.Vector3, color: number, count: number): void {
    const mat = this.getSparkMat(color);
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 36) {
        const oldest = this.sparks.shift()!;
        this.scene.remove(oldest.mesh);
      }
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(point);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          1.2 + Math.random() * 4.2,
          (Math.random() - 0.5) * 6.5
        ),
        life: 0.24 + Math.random() * 0.16,
      });
    }
  }

  private spawnShellCasing(muzzlePos: THREE.Vector3, yaw: number): void {
    if (this.shells.length > 16) return;
    const mesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    mesh.position.copy(muzzlePos);
    this.scene.add(mesh);

    // Eject to the right of shooter
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    this.shells.push({
      mesh,
      vel: new THREE.Vector3(
        rightX * (1.8 + Math.random() * 1.1),
        1.6 + Math.random() * 0.8,
        rightZ * (1.8 + Math.random() * 1.1)
      ),
      rotVel: new THREE.Vector3(12, 18, 9),
      life: 0.85,
    });
  }

  private initBulletHolePool(poolSize: number): void {
    for (let i = 0; i < poolSize; i++) {
      const m = new THREE.Mesh(this.bulletHoleGeo, this.bulletHoleMat);
      m.raycast = () => {};
      m.visible = false;
      this.scene.add(m);
      this.bulletHolePool.push(m);
    }
  }

  private spawnBulletHole(hitPoint: THREE.Vector3, faceNormal: THREE.Vector3): void {
    const len = this.bulletHolePool.length;
    if (len === 0) return;
    const decal = this.bulletHolePool[this.bulletHoleCursor];
    this.bulletHoleCursor = (this.bulletHoleCursor + 1) % len;
    decal.position.copy(hitPoint).addScaledVector(faceNormal, 0.024);
    if (faceNormal.z < -0.999) {
      _decalQuat.setFromAxisAngle(_v1.set(0, 1, 0), Math.PI);
    } else {
      _decalQuat.setFromUnitVectors(_decalUp, faceNormal);
    }
    decal.quaternion.copy(_decalQuat);
    decal.rotateZ(Math.random() * Math.PI * 2);
    const s = 0.85 + Math.random() * 0.5;
    decal.scale.set(s, s, 1);
    decal.visible = true;
  }

  private pushCombatPopup(
    label: string,
    accent: string,
    sublabel?: string,
    duration = 1.65
  ): void {
    this.combatPopups.unshift({
      id: this.nextCombatPopupId++,
      label,
      sublabel,
      accent,
      life: duration,
      maxLife: duration,
    });
    if (this.combatPopups.length > 4) {
      this.combatPopups.pop();
    }
  }

  private registerCombatKill(opts: {
    isHeadshot: boolean;
    caughtLacking?: boolean;
    isApd?: boolean;
    isVehicle?: boolean;
    customLabel?: string;
    cashReward: number;
  }): void {
    this.multiKillCount++;
    this.multiKillTimer = 4.6;
    this.sound.playKillConfirm(opts.isHeadshot, this.multiKillCount);
    if (opts.isHeadshot || opts.isVehicle || this.multiKillCount >= 3) {
      this.slowMoTimer = Math.max(this.slowMoTimer, opts.isVehicle ? 0.34 : 0.22);
    }

    const primaryLabel = opts.customLabel
      ? opts.customLabel
      : opts.isVehicle
      ? 'DRIVE-BY WRECKED'
      : opts.isHeadshot
      ? 'HEADSHOT'
      : opts.caughtLacking
      ? 'CAUGHT LACKING'
      : opts.isApd
      ? 'APD UNIT DOWN'
      : 'ELIMINATED';

    const primaryAccent = opts.isVehicle
      ? '#f97316'
      : opts.isHeadshot
      ? '#ef4444'
      : opts.caughtLacking
      ? '#f59e0b'
      : opts.isApd
      ? '#38bdf8'
      : '#22c55e';

    this.pushCombatPopup(
      primaryLabel,
      primaryAccent,
      opts.cashReward > 0 ? `+$${opts.cashReward}` : undefined,
      1.55
    );

    if (this.multiKillCount >= 2) {
      let tierLabel = 'DOUBLE KILL';
      let tierBonus = 75;
      let tierAccent = '#f59e0b';
      if (this.multiKillCount === 3) {
        tierLabel = 'TRIPLE KILL';
        tierBonus = 150;
        tierAccent = '#f97316';
      } else if (this.multiKillCount === 4) {
        tierLabel = 'QUAD FEED';
        tierBonus = 250;
        tierAccent = '#ef4444';
      } else if (this.multiKillCount === 5) {
        tierLabel = 'UNSTOPPABLE';
        tierBonus = 400;
        tierAccent = '#ec4899';
      } else if (this.multiKillCount >= 6) {
        tierLabel = 'ZONE 6 LEGEND';
        tierBonus = 500;
        tierAccent = '#a855f7';
      }
      this.playerCash += tierBonus;
      this.playerRep += this.multiKillCount * 15;
      this.pushCombatPopup(tierLabel, tierAccent, `+$${tierBonus} STREAK`, 2.0);
    }
  }

  private initLivingCity(): void {
    // 1. Patrolling Atlanta Sky Helicopter (visible over Zone 6 & on live start flyover)
    this.helicopter = buildHelicopterModel();
    this.helicopter.group.position.set(110, 44, 0);
    this.scene.add(this.helicopter.group);

    // 2. Driveable Urban Traffic (Chargers, SUVs, Lifted Pickups, Box Trucks across outer + central Zone 6 avenues!)
    const outerLoop = [
      { x: -151.2, z: 115.2 },
      { x: 151.2, z: 115.2 },
      { x: 151.2, z: -115.2 },
      { x: -151.2, z: -115.2 },
    ];
    const innerLoop = [
      { x: -144.8, z: -108.8 },
      { x: 144.8, z: -108.8 },
      { x: 144.8, z: 108.8 },
      { x: -144.8, z: 108.8 },
    ];
    const centralPeachtreeLoop = [
      { x: 4.4, z: 108.8 },
      { x: 4.4, z: -108.8 },
      { x: -72, z: -108.8 },
      { x: -72, z: 108.8 },
    ];
    const centralCrossLoop = [
      { x: -144.8, z: 3.8 },
      { x: 144.8, z: 3.8 },
      { x: 144.8, z: -62 },
      { x: -144.8, z: -62 },
    ];

    const styleStats = (style: VehicleStyle) => {
      if (style === 'box_truck') {
        return { maxSpeed: 19.5, reverseSpeed: 7.5, accel: 9.2, brakeDecel: 18, turnRate: 1.55, radius: 2.05, maxHp: 460 };
      }
      if (style === 'pickup') {
        return { maxSpeed: 24.5, reverseSpeed: 9.5, accel: 13.4, brakeDecel: 22, turnRate: 1.98, radius: 1.82, maxHp: 340 };
      }
      if (style === 'suv') {
        return { maxSpeed: 25.5, reverseSpeed: 9.8, accel: 14.2, brakeDecel: 24, turnRate: 2.08, radius: 1.72, maxHp: 300 };
      }
      if (style === 'apd_cruiser') {
        return { maxSpeed: 30.8, reverseSpeed: 11.0, accel: 18.4, brakeDecel: 29, turnRate: 2.42, radius: 1.6, maxHp: 280 };
      }
      return { maxSpeed: 29.8, reverseSpeed: 10.8, accel: 17.6, brakeDecel: 28, turnRate: 2.38, radius: 1.58, maxHp: 230 };
    };

    const trafficSpecs: {
      name: string;
      loop: { x: number; z: number }[];
      segIdx: number;
      segT: number;
      speed: number;
      color: number;
      style: VehicleStyle;
      underglow?: number;
      goldTrim?: boolean;
    }[] = [
      { name: 'Scat Pack Charger', loop: outerLoop, segIdx: 0, segT: 0.16, speed: 12.6, color: 0xe5e7eb, style: 'charger', underglow: 0x22d3ee },
      { name: 'Escalade ESV', loop: outerLoop, segIdx: 1, segT: 0.48, speed: 11.4, color: 0x181c24, style: 'suv' },
      { name: 'Lifted F-150 Crew', loop: outerLoop, segIdx: 2, segT: 0.72, speed: 11.2, color: 0x1e3a8a, style: 'pickup' },
      { name: 'ATL Freight Box Truck', loop: outerLoop, segIdx: 3, segT: 0.34, speed: 9.6, color: 0xd97706, style: 'box_truck' },
      { name: 'Tahoe LTZ', loop: innerLoop, segIdx: 0, segT: 0.42, speed: 11.6, color: 0x94a3b8, style: 'suv' },
      { name: 'Silverado 1500', loop: innerLoop, segIdx: 1, segT: 0.65, speed: 11.0, color: 0x7f1d1d, style: 'pickup' },
      { name: 'Charger R/T', loop: innerLoop, segIdx: 2, segT: 0.18, speed: 12.8, color: 0x065f46, style: 'charger', underglow: 0x22c55e },
      { name: 'Zone 6 Express Truck', loop: innerLoop, segIdx: 3, segT: 0.78, speed: 9.4, color: 0x2563eb, style: 'box_truck' },
      { name: 'Peachtree Ram 1500', loop: centralPeachtreeLoop, segIdx: 0, segT: 0.35, speed: 10.6, color: 0x334155, style: 'pickup' },
      { name: 'Hellcat Widebody', loop: centralPeachtreeLoop, segIdx: 2, segT: 0.52, speed: 12.4, color: 0x991b1b, style: 'charger', underglow: 0xf59e0b, goldTrim: true },
      { name: 'Urban Denali SUV', loop: centralCrossLoop, segIdx: 0, segT: 0.28, speed: 10.8, color: 0x27272a, style: 'suv' },
      { name: 'Metro Delivery Truck', loop: centralCrossLoop, segIdx: 2, segT: 0.62, speed: 9.2, color: 0x15803d, style: 'box_truck' },
    ];

    for (let i = 0; i < trafficSpecs.length; i++) {
      const sp = trafficSpecs[i];
      const group = buildVehicleModel(
        sp.color,
        sp.style,
        this.textures.contactShadow,
        this.textures.glowHalo,
        this.textures.tireNormal,
        { underglowColor: sp.underglow, goldTrim: sp.goldTrim }
      );
      const rig = (group.userData.vehicleRig as VehicleRig | undefined) ?? null;
      const driverFaction: FactionId =
        sp.underglow ? GANG_ORDER[i % GANG_ORDER.length] : 'civilian';
      const driverMesh = buildVehicleDriver(driverFaction, i, sp.style);
      (rig?.bodyTiltGroup ?? group).add(driverMesh);

      const a = sp.loop[sp.segIdx];
      const b = sp.loop[(sp.segIdx + 1) % sp.loop.length];
      const sx = THREE.MathUtils.lerp(a.x, b.x, sp.segT);
      const sz = THREE.MathUtils.lerp(a.z, b.z, sp.segT);
      const syaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      group.position.set(sx, 0, sz);
      group.rotation.y = syaw;
      this.scene.add(group);
      const st = styleStats(sp.style);
      this.ambientTraffic.push({
        id: `veh_traffic_${i}`,
        name: sp.name,
        style: sp.style,
        group,
        rig,
        driverMesh,
        driverFaction,
        driverVariant: i,
        mode: 'traffic',
        waypoints: sp.loop,
        segIdx: sp.segIdx,
        segT: sp.segT,
        speed: sp.speed,
        curSpeed: sp.speed,
        x: sx,
        z: sz,
        yaw: syaw,
        steerAngle: 0,
        wheelSpin: 0,
        pitchTilt: 0,
        rollTilt: 0,
        maxSpeed: st.maxSpeed,
        reverseSpeed: st.reverseSpeed,
        accel: st.accel,
        brakeDecel: st.brakeDecel,
        turnRate: st.turnRate,
        collisionRadius: st.radius,
        hp: st.maxHp,
        maxHp: st.maxHp,
        headlightsOn: true,
        sirenOn: false,
        isStolen: false,
        everDrivenByPlayer: false,
        hornCooldown: 0,
        driftSmokeTimer: 0,
        crashCooldown: 0,
        ramCooldown: 0,
      });
    }

    // 2a. Parked Driveable Urban Cars, Pickups & Box Trucks ready along Zone 6 curbs
    const parkedSpecs: {
      name: string;
      x: number;
      z: number;
      yaw: number;
      color: number;
      style: VehicleStyle;
      underglow?: number;
      goldTrim?: boolean;
    }[] = [
      { name: 'Blackout Silverado', x: 7.4, z: -26, yaw: Math.PI, color: 0x181b20, style: 'pickup' },
      { name: 'Crimson Scat Pack', x: -7.4, z: 26, yaw: 0, color: 0x991b1b, style: 'charger', underglow: 0xef4444 },
      { name: 'F-150 Work Truck', x: -38, z: -6.2, yaw: Math.PI / 2, color: 0x1d4ed8, style: 'pickup' },
      { name: 'Pearl Escalade', x: 38, z: 6.2, yaw: -Math.PI / 2, color: 0xe2e8f0, style: 'suv', goldTrim: true },
      { name: 'Zone 6 Freight Truck', x: -42, z: -106.2, yaw: Math.PI / 2, color: 0x16a34a, style: 'box_truck' },
      { name: 'Hoover Lifted Pickup', x: 42, z: 106.2, yaw: -Math.PI / 2, color: 0xc2410c, style: 'pickup' },
      { name: 'Gunmetal Charger', x: 24, z: -64.8, yaw: Math.PI / 2, color: 0x3f4756, style: 'charger' },
      { name: 'ATL Moving Box Truck', x: -24, z: 64.8, yaw: -Math.PI / 2, color: 0xd97706, style: 'box_truck' },
      { name: 'APD Patrol Interceptor', x: -4.6, z: -88, yaw: 0, color: 0x111827, style: 'apd_cruiser' },
    ];
    for (let p = 0; p < parkedSpecs.length; p++) {
      const ps = parkedSpecs[p];
      const group = buildVehicleModel(
        ps.color,
        ps.style,
        this.textures.contactShadow,
        this.textures.glowHalo,
        this.textures.tireNormal,
        { underglowColor: ps.underglow, goldTrim: ps.goldTrim }
      );
      const rig = (group.userData.vehicleRig as VehicleRig | undefined) ?? null;
      group.position.set(ps.x, 0, ps.z);
      group.rotation.y = ps.yaw;
      this.scene.add(group);
      const st = styleStats(ps.style);
      const parkedEntry: DriveableVehicle = {
        id: `veh_parked_${p}`,
        name: ps.name,
        style: ps.style,
        group,
        rig,
        driverMesh: null,
        driverFaction: null,
        driverVariant: p,
        mode: 'parked',
        waypoints: [],
        segIdx: 0,
        segT: 0,
        speed: 0,
        curSpeed: 0,
        x: ps.x,
        z: ps.z,
        yaw: ps.yaw,
        steerAngle: 0,
        wheelSpin: 0,
        pitchTilt: 0,
        rollTilt: 0,
        maxSpeed: st.maxSpeed,
        reverseSpeed: st.reverseSpeed,
        accel: st.accel,
        brakeDecel: st.brakeDecel,
        turnRate: st.turnRate,
        collisionRadius: st.radius,
        hp: st.maxHp,
        maxHp: st.maxHp,
        headlightsOn: false,
        sirenOn: false,
        isStolen: false,
        everDrivenByPlayer: false,
        hornCooldown: 0,
        driftSmokeTimer: 0,
        crashCooldown: 0,
        ramCooldown: 0,
      };
      this.syncVehicleLights(parkedEntry, false);
      this.ambientTraffic.push(parkedEntry);
    }

    // 2b. Dedicated Live APD Patrol Cruisers (always active on avenue grid; switch to Code 3 strobes on dispatch!)
    const cruiserSpecs = [
      { loop: outerLoop, segIdx: 1, segT: 0.22, speed: 11.4 },
      { loop: innerLoop, segIdx: 3, segT: 0.58, speed: 11.8 },
    ];
    for (let c = 0; c < cruiserSpecs.length; c++) {
      const cs = cruiserSpecs[c];
      const group = buildVehicleModel(
        0x111827,
        'apd_cruiser',
        this.textures.contactShadow,
        this.textures.glowHalo,
        this.textures.tireNormal
      );
      group.add(buildVehicleDriver('apd', 10 + c, false));
      const a = cs.loop[cs.segIdx];
      const b = cs.loop[(cs.segIdx + 1) % cs.loop.length];
      group.position.set(
        THREE.MathUtils.lerp(a.x, b.x, cs.segT),
        0,
        THREE.MathUtils.lerp(a.z, b.z, cs.segT)
      );
      group.rotation.y = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      this.scene.add(group);
      this.policeCruisers.push({
        group,
        waypoints: cs.loop,
        segIdx: cs.segIdx,
        segT: cs.segT,
        speed: cs.speed,
        curSpeed: cs.speed,
        hornCooldown: 0,
        sirenCooldown: 4 + c * 6,
        code3: false,
      });
    }

    // 3. Rising Urban Street Manhole Steam Plumes along Peachtree & Cross Ave
    if (!this.isSoftwareGl) {
      const grates: [number, number][] = [
        [4.2, -28],
        [-4.2, 24],
        [28, 4.2],
        [-32, -4.2],
      ];
      for (let g = 0; g < grates.length; g++) {
        const [gx, gz] = grates[g];
        for (let k = 0; k < 2; k++) {
          const mat = new THREE.SpriteMaterial({
            map: this.textures.smokePuff,
            color: 0xdbe4ee,
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
          });
          const sprite = new THREE.Sprite(mat);
          sprite.raycast = () => {};
          sprite.position.set(gx, 0.3, gz);
          this.scene.add(sprite);
          this.manholeSteam.push({
            sprite,
            baseX: gx,
            baseZ: gz,
            phase: g * 0.27 + k * 0.5,
            speed: 0.24 + (g % 2) * 0.04,
          });
        }
      }
    }
  }

  private initSmokePool(poolSize: number): void {
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.smokePuff,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.raycast = () => {};
      sprite.visible = false;
      this.scene.add(sprite);
      this.smokePool.push({
        sprite,
        vel: new THREE.Vector3(),
        active: false,
        life: 0,
        maxLife: 1,
        startScale: 0.25,
        endScale: 1.4,
        drag: 1.0,
        baseOpacity: 0.42,
        warmFade: false,
      });
    }
  }

  private spawnSmokePuff(
    pos: THREE.Vector3,
    startScale: number,
    endScale: number,
    duration: number,
    colorHex: number,
    vx?: number,
    vy?: number,
    vz?: number,
    drag = 0.8,
    baseOpacity = 0.42,
    warmFade = false
  ): void {
    const len = this.smokePool.length;
    if (len === 0) return;

    // Grab next free or oldest ring-buffer slot (ZERO allocations, ZERO GPU disposals!)
    let slot: SmokeVfx | null = null;
    for (let tries = 0; tries < len; tries++) {
      const idx = (this.smokePoolCursor + tries) % len;
      if (!this.smokePool[idx].active) {
        slot = this.smokePool[idx];
        this.smokePoolCursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) {
      slot = this.smokePool[this.smokePoolCursor];
      this.smokePoolCursor = (this.smokePoolCursor + 1) % len;
    }

    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.drag = drag;
    slot.baseOpacity = baseOpacity;
    slot.warmFade = warmFade;
    slot.vel.set(
      vx ?? (Math.random() - 0.5) * 0.75,
      vy ?? 0.55 + Math.random() * 0.5,
      vz ?? (Math.random() - 0.5) * 0.75
    );
    slot.sprite.position.copy(pos);
    slot.sprite.scale.set(startScale, startScale, 1);
    slot.sprite.material.color.setHex(colorHex);
    slot.sprite.material.opacity = baseOpacity;
    slot.sprite.visible = true;
  }

  private initBloodPools(dropletCount: number, mistCount: number, decalCount: number): void {
    this.bloodDecalGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < dropletCount; i++) {
      const mat = i % 3 === 0 ? this.bloodDropMatBright : this.bloodDropMatDark;
      const mesh = new THREE.Mesh(this.bloodDropGeo, mat);
      mesh.raycast = () => {};
      mesh.visible = false;
      this.scene.add(mesh);
      this.bloodDropletPool.push({
        mesh,
        vel: new THREE.Vector3(),
        floorY: 0,
        active: false,
        life: 0,
        maxLife: 0.5,
        baseScale: 1,
        canSplatter: false,
      });
    }

    for (let i = 0; i < mistCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.bloodMist,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.raycast = () => {};
      sprite.visible = false;
      this.scene.add(sprite);
      this.bloodMistPool.push({
        sprite,
        vel: new THREE.Vector3(),
        active: false,
        life: 0,
        maxLife: 0.4,
        startScale: 0.2,
        endScale: 0.9,
        baseOpacity: 0.65,
      });
    }

    for (let i = 0; i < decalCount; i++) {
      const mat = new THREE.MeshStandardMaterial({
        map: this.textures.bloodSplatter,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        roughness: 0.14,
        metalness: 0.1,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(this.bloodDecalGeo, mat);
      mesh.raycast = () => {};
      mesh.visible = false;
      this.scene.add(mesh);
      this.bloodDecalPool.push({
        mesh,
        mat,
        active: false,
        age: 0,
        maxAge: 28,
        startScale: 0.25,
        targetScale: 1.4,
        growDuration: 2.0,
        baseOpacity: 0.9,
      });
    }
  }

  private spawnBloodMist(
    pos: THREE.Vector3,
    vx: number,
    vy: number,
    vz: number,
    startScale: number,
    endScale: number,
    duration: number,
    opacity = 0.72
  ): void {
    const len = this.bloodMistPool.length;
    if (len === 0) return;
    let slot: BloodMistVfx | null = null;
    for (let tries = 0; tries < len; tries++) {
      const idx = (this.bloodMistCursor + tries) % len;
      if (!this.bloodMistPool[idx].active) {
        slot = this.bloodMistPool[idx];
        this.bloodMistCursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) {
      slot = this.bloodMistPool[this.bloodMistCursor];
      this.bloodMistCursor = (this.bloodMistCursor + 1) % len;
    }
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.baseOpacity = opacity;
    slot.vel.set(vx, vy, vz);
    slot.sprite.position.copy(pos);
    slot.sprite.scale.set(startScale, startScale, 1);
    slot.sprite.material.opacity = opacity;
    slot.sprite.visible = true;
  }

  private spawnBloodPool(
    x: number,
    floorY: number,
    z: number,
    targetScale: number,
    isPuddle: boolean
  ): void {
    const len = this.bloodDecalPool.length;
    if (len === 0) return;
    let slot: BloodDecalVfx | null = null;
    for (let tries = 0; tries < len; tries++) {
      const idx = (this.bloodDecalCursor + tries) % len;
      if (!this.bloodDecalPool[idx].active) {
        slot = this.bloodDecalPool[idx];
        this.bloodDecalCursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) {
      slot = this.bloodDecalPool[this.bloodDecalCursor];
      this.bloodDecalCursor = (this.bloodDecalCursor + 1) % len;
    }

    slot.active = true;
    slot.age = 0;
    slot.maxAge = isPuddle ? 30 : 20;
    slot.startScale = isPuddle ? 0.28 : targetScale * 0.72;
    slot.targetScale = targetScale * (0.88 + Math.random() * 0.24);
    slot.growDuration = isPuddle ? 2.3 : 0.22;
    slot.baseOpacity = isPuddle ? 0.94 : 0.78;
    // Tiny Y jitter per slot prevents z-fighting when two blood pools overlap
    const yOffset = 0.016 + (this.bloodDecalCursor % 7) * 0.0018;
    slot.mesh.position.set(x, floorY + yOffset, z);
    slot.mesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
    slot.mesh.scale.set(slot.startScale, 1, slot.startScale);
    slot.mat.opacity = slot.baseOpacity;
    slot.mesh.visible = true;
  }

  private spawnBloodBurst(
    point: THREE.Vector3,
    dirX: number,
    dirZ: number,
    intensity = 1.0,
    floorY = 0
  ): void {
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / dLen;
    const nz = dirZ / dLen;

    // 1. Directional & radial wet blood droplets
    const dropPoolLen = this.bloodDropletPool.length;
    if (dropPoolLen > 0) {
      const count = Math.max(3, Math.min(18, Math.round(7 * intensity)));
      for (let i = 0; i < count; i++) {
        let slot: BloodDropletVfx | null = null;
        for (let tries = 0; tries < dropPoolLen; tries++) {
          const idx = (this.bloodDropletCursor + tries) % dropPoolLen;
          if (!this.bloodDropletPool[idx].active) {
            slot = this.bloodDropletPool[idx];
            this.bloodDropletCursor = (idx + 1) % dropPoolLen;
            break;
          }
        }
        if (!slot) {
          slot = this.bloodDropletPool[this.bloodDropletCursor];
          this.bloodDropletCursor = (this.bloodDropletCursor + 1) % dropPoolLen;
        }

        const forwardBoost = (1.6 + Math.random() * 3.8) * Math.min(1.5, intensity);
        const scatter = 2.4 * Math.min(1.4, intensity);
        slot.active = true;
        slot.life = 0.36 + Math.random() * 0.34;
        slot.maxLife = slot.life;
        slot.floorY = floorY;
        slot.baseScale = (0.65 + Math.random() * 0.95) * Math.min(1.35, 0.85 + intensity * 0.25);
        slot.canSplatter = i < Math.ceil(count * 0.35);
        slot.vel.set(
          nx * forwardBoost + (Math.random() - 0.5) * scatter,
          0.75 + Math.random() * (2.6 * Math.min(1.4, intensity)),
          nz * forwardBoost + (Math.random() - 0.5) * scatter
        );
        slot.mesh.position.set(
          point.x + (Math.random() - 0.5) * 0.14,
          point.y + (Math.random() - 0.5) * 0.14,
          point.z + (Math.random() - 0.5) * 0.14
        );
        slot.mesh.scale.set(slot.baseScale, slot.baseScale * 1.35, slot.baseScale);
        slot.mesh.visible = true;
      }
    }

    // 2. Soft arterial crimson mist burst (zero black boxes)
    const mistCount = intensity >= 1.35 ? 2 : 1;
    for (let m = 0; m < mistCount; m++) {
      this.spawnBloodMist(
        point,
        nx * (0.9 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.6,
        0.25 + Math.random() * 0.5,
        nz * (0.9 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.6,
        0.18 * intensity,
        (0.68 + Math.random() * 0.32) * Math.min(1.45, intensity),
        0.28 + Math.random() * 0.14,
        Math.min(0.84, 0.54 * intensity)
      );
    }
  }

  private spawnPickup(x: number, z: number, kind: 'cash' | 'armor'): void {
    if (this.pickups.length > 10) return;
    const group = new THREE.Group();
    group.position.set(x, 0.35, z);

    if (kind === 'cash') {
      const stack = new THREE.Mesh(this.cashStackGeo, this.cashMat);
      const band = new THREE.Mesh(this.cashBandGeo, this.cashBandMat);
      group.add(stack, band);
    } else {
      const plate = new THREE.Mesh(this.armorPlateGeo, this.armorMat);
      const cross = new THREE.Mesh(this.armorCrossGeo, this.armorCrossMat);
      group.add(plate, cross);
    }

    this.scene.add(group);
    this.pickups.push({
      id: this.nextPickupId++,
      kind,
      mesh: group,
      x,
      z,
      life: 24,
    });
  }

  // --- COLLISION & LINE OF SIGHT ---

  private resolveHorizontalCollisions(
    x: number,
    z: number,
    radius: number,
    height: number,
    ignoreVaultable = false,
    footY = 0
  ): { x: number; z: number } {
    const bounds = this.inPrison ? this.prison.bounds : this.map.worldBounds;
    let nx = THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX);
    let nz = THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ);

    const colliders: WorldBoxCollider[] = this.inPrison ? this.prison.colliders : this.map.colliders;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (height < b.minY) continue;
      if (this.inPrison && footY + 0.25 > b.maxY) continue;
      if (ignoreVaultable && b.vaultable) continue;
      if (nx + radius > b.minX && nx - radius < b.maxX && nz + radius > b.minZ && nz - radius < b.maxZ) {
        const penLeft = nx + radius - b.minX;
        const penRight = b.maxX - (nx - radius);
        const penTop = nz + radius - b.minZ;
        const penBottom = b.maxZ - (nz - radius);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) nx = b.minX - radius;
        else if (minPen === penRight) nx = b.maxX + radius;
        else if (minPen === penTop) nz = b.minZ - radius;
        else nz = b.maxZ + radius;
      }
    }

    return { x: nx, z: nz };
  }

  private hasLineOfSight(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    _losA.set(ax, ay, az);
    _losB.set(bx, by, bz);
    const dist = _losA.distanceTo(_losB);
    if (dist < 0.05) return true;
    _losDir.subVectors(_losB, _losA).divideScalar(dist);

    // Exact 3D segment-AABB test over [0, dist] with zero endpoint dead-zones (catches thin walls & corner hugging)
    const colliders = this.inPrison ? this.prison.colliders : this.tallColliders;
    for (let i = 0; i < colliders.length; i++) {
      if (this.segmentIntersectsAabb(_losA, _losDir, dist, colliders[i]) !== null) {
        return false;
      }
    }
    return true;
  }

  private raycastBulletObstruction(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number
  ): number | null {
    let closest: number | null = null;
    const colliders = this.inPrison ? this.prison.colliders : this.solidColliders;
    for (let i = 0; i < colliders.length; i++) {
      const tHit = this.segmentIntersectsAabb(origin, dir, maxDist, colliders[i]);
      if (tHit !== null && (closest === null || tHit < closest)) {
        closest = tHit;
      }
    }
    return closest;
  }

  private raycastSolidDistance(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): number {
    let closest = maxDist;
    const colliders = this.inPrison ? this.prison.colliders : this.solidColliders;
    for (let i = 0; i < colliders.length; i++) {
      const tHit = this.segmentIntersectsAabb(origin, dir, closest, colliders[i]);
      if (tHit !== null && tHit > 0.02 && tHit < closest) {
        closest = tHit;
      }
    }
    return closest;
  }

  private segmentIntersectsAabb(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
    b: WorldBoxCollider
  ): number | null {
    let tmin = 0;
    let tmax = maxDist;

    if (Math.abs(dir.x) > 1e-7) {
      const inv = 1 / dir.x;
      let t1 = (b.minX - origin.x) * inv;
      let t2 = (b.maxX - origin.x) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    } else if (origin.x < b.minX || origin.x > b.maxX) {
      return null;
    }

    if (Math.abs(dir.y) > 1e-7) {
      const inv = 1 / dir.y;
      let t1 = (b.minY - origin.y) * inv;
      let t2 = (b.maxY - origin.y) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    } else if (origin.y < b.minY || origin.y > b.maxY) {
      return null;
    }

    if (Math.abs(dir.z) > 1e-7) {
      const inv = 1 / dir.z;
      let t1 = (b.minZ - origin.z) * inv;
      let t2 = (b.maxZ - origin.z) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    } else if (origin.z < b.minZ || origin.z > b.maxZ) {
      return null;
    }

    return tmin;
  }

  // --- MAIN SIMULATION TICK ---

  private update(dt: number): void {
    // Clamp dt so tab-switching never teleports entities
    const step = Math.min(dt, 0.05);
    this.breatheTime += step;

    if (this.phase === 'select') {
      this.postPipeline?.setAdsFactor(0);
      this.postPipeline?.setGameplayFx(0, 0, 0);
      this.updateFlyoverCamera(step);
      this.updateNpcs(step);
      this.updateEnvironmentEffects(step);
      this.updateWeatherParticles(step, this.camera.position.x, this.camera.position.z, false);
      this.updateVfx(step);
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    if (this.phase === 'dead') {
      this.playerRespawnTimer -= step;
      this.slowMoBlend = THREE.MathUtils.damp(this.slowMoBlend, 0.92, 5.5, step);
      const deadSimStep = step * 0.24; // Dramatic AAA slow-motion Wasted physics
      this.deathOrbitAngle += step * 0.32;
      this.postPipeline?.setAdsFactor(0);
      this.postPipeline?.setGameplayFx(0, 0.38, this.slowMoBlend);

      if (this.inPrison) {
        this.prisonTimeLeft = Math.max(0, this.prisonTimeLeft - step);
        this.updatePrisonInmates(deadSimStep);
        this.updateVfx(deadSimStep);
        this.camera.position.lerp(
          _v1.set(
            this.playerX + Math.sin(this.deathOrbitAngle) * 3.4,
            this.playerY + 3.4,
            this.playerZ + Math.cos(this.deathOrbitAngle) * 3.4
          ),
          1 - Math.exp(-2.8 * step)
        );
        this.camera.lookAt(this.playerX, this.playerY + 0.5, this.playerZ);

        if (this.prisonTimeLeft <= 0) {
          this.releaseFromPrison();
          return;
        }
        if (this.playerRespawnTimer <= 0) {
          this.phase = 'playing';
          this.slowMoBlend = 0;
          const sp = this.prison.playerSpawns[0];
          this.playerX = sp.x;
          this.playerY = sp.y;
          this.playerZ = sp.z;
          this.playerYaw = sp.yaw;
          this.playerHealth = 100;
          this.playerStamina = 100;
          this.damageFlash = 0;
          this.damageIndicators.length = 0;
          this.activeEmote = 'none';
          this.emoteTimer = 0;
          this.emoteCamBlend = 0;
          this.playerOnGround = true;
          this.syncWeaponVisibility();
          this.showBanner('Back on your feet in Block A · Serve your time or grab a shank');
          this.emitHud();
        }
        return;
      }

      this.updateNpcs(deadSimStep);
      this.updateEnvironmentEffects(deadSimStep);
      this.updateVfx(deadSimStep);
      // Dramatic rising slow-motion orbital pull-back camera on Downed
      const elapsedDead = Math.max(0, 4.0 - this.playerRespawnTimer);
      const orbitDist = 4.6 + elapsedDead * 1.45;
      const orbitHeight = 3.2 + elapsedDead * 1.35;
      this.camera.position.lerp(
        _v1.set(
          this.playerX + Math.sin(this.deathOrbitAngle) * orbitDist,
          orbitHeight,
          this.playerZ + Math.cos(this.deathOrbitAngle) * orbitDist
        ),
        1 - Math.exp(-2.6 * step)
      );
      this.camera.lookAt(this.playerX, 0.65, this.playerZ);

      if (this.playerRespawnTimer <= 0) {
        this.phase = 'playing';
        this.slowMoBlend = 0;
        this.respawnPlayer();
        this.showBanner(`Back on ${GANGS[this.playerGang].blockName}`);
        this.emitHud();
      }
      return;
    }

    // --- ACTIVE PLAYING LOOP ---
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - step);
    }
    const targetSlow = this.slowMoTimer > 0 ? 0.55 : 0;
    this.slowMoBlend = THREE.MathUtils.damp(this.slowMoBlend, targetSlow, 16, step);
    const simStep = this.slowMoTimer > 0 ? step * 0.36 : step;

    if (this.bustedNoticeTimer > 0) {
      this.bustedNoticeTimer -= step;
      if (this.bustedNoticeTimer <= 0) this.bustedNotice = null;
    }
    if (this.radioToastTimer > 0) {
      this.radioToastTimer -= step;
      if (this.radioToastTimer <= 0) this.radioToast = null;
    }
    if (this.districtReveal) {
      this.districtReveal.timer -= step;
      if (this.districtReveal.timer <= 0) this.districtReveal = null;
    }

    if (!this.storeOpen && !this.territoryMapOpen && !this.phoneOpen && !this.emoteWheelOpen) {
      this.updatePlayerMovement(simStep);
      if (!this.drivingVehicle) {
        this.updatePlayerCombat(simStep);
      }
    }
    this.updateCamera(step);

    // Seamless GTA V cloud-to-street camera swoop overlay on initial deployment
    if (this.deploySwoopTimer > 0) {
      this.deploySwoopTimer = Math.max(0, this.deploySwoopTimer - step);
      const rawT = 1 - this.deploySwoopTimer / this.deploySwoopDuration;
      // Smooth quintic ease-out for weighty cinematic drop
      const ease = 1 - Math.pow(1 - Math.min(1, rawT), 3.2);
      this.deploySwoopEndPos.copy(this.camera.position);
      this.camera.getWorldDirection(_dir);
      this.deploySwoopEndLook.copy(this.deploySwoopEndPos).addScaledVector(_dir, 14);
      this.camera.position.lerpVectors(this.deploySwoopStartPos, this.deploySwoopEndPos, ease);
      this.deploySwoopCurLook.lerpVectors(this.deploySwoopStartLook, this.deploySwoopEndLook, ease);
      this.camera.lookAt(this.deploySwoopCurLook);
    }

    // Feed live gameplay-reactive FX to post-processing (high-speed velocity, low-HP arterial pulse, slow-mo noir)
    let speedFx = 0;
    if (this.drivingVehicle) {
      const spRatio = Math.abs(this.drivingVehicle.curSpeed) / Math.max(1, this.drivingVehicle.maxSpeed);
      speedFx = THREE.MathUtils.clamp((spRatio - 0.35) / 0.65, 0, 1);
    } else if (this.vaultTimer > 0) {
      speedFx = 0.28;
    }
    const lowHpPulse =
      this.playerHealth < 35
        ? ((35 - this.playerHealth) / 35) * (0.48 + 0.32 * Math.sin(this.breatheTime * 6.4))
        : 0;
    const dmgFx = Math.min(1, this.damageFlash * 0.85 + lowHpPulse * 0.72);
    this.postPipeline?.setGameplayFx(speedFx, dmgFx, this.slowMoBlend);

    this.updateUniversalImmersion(simStep);

    if (this.inPrison) {
      this.updatePrisonMode(simStep);
    } else {
      this.updateNpcs(simStep);
      this.updatePoliceArrest(simStep);
      this.updateStreetEvents(simStep);
      this.updatePickups(simStep);
      this.updateRpSystems(simStep);
      this.updateEnvironmentEffects(simStep);

      // Detect entering a new Zone 6 neighborhood for GTA-style District Entry Reveal
      if (this.deploySwoopTimer <= 0) {
        const zInfo = this.getCurrentZoneInfo();
        if (zInfo.zoneName && zInfo.zoneName !== this.lastDistrictName) {
          this.lastDistrictName = zInfo.zoneName;
          const accent = zInfo.activeTerritory
            ? zInfo.activeTerritory.owner === 'neutral'
              ? '#f59e0b'
              : GANGS[zInfo.activeTerritory.owner].accentHex
            : '#f4f5f7';
          this.districtReveal = {
            name: zInfo.zoneName,
            subtitle: `${zInfo.districtOwner} · Zone 6 Atlanta`,
            accent,
            timer: 2.8,
            maxTimer: 2.8,
          };
          this.sound.playDistrictChime();
        }
      }
    }
    this.updateVfx(simStep);

    // Timers
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer -= step;
      if (this.hitmarkerTimer <= 0) this.hitmarkerType = 'none';
    }
    this.damageFlash = THREE.MathUtils.damp(this.damageFlash, 0, 5, step);
    for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
      this.damageIndicators[i].life -= step;
      if (this.damageIndicators[i].life <= 0) {
        this.damageIndicators.splice(i, 1);
      }
    }
    if (this.rallyCooldown > 0) this.rallyCooldown = Math.max(0, this.rallyCooldown - step);
    if (this.tauntTimer > 0) this.tauntTimer = Math.max(0, this.tauntTimer - step);
    if (this.rallyTimer > 0) {
      this.rallyTimer -= step;
      if (this.rallyTimer <= 0) {
        this.npcs.forEach((n) => (n.followingPlayer = false));
      }
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= step;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }
    if (this.multiKillTimer > 0) {
      this.multiKillTimer -= step;
      if (this.multiKillTimer <= 0) this.multiKillCount = 0;
    }
    for (let i = this.combatPopups.length - 1; i >= 0; i--) {
      this.combatPopups[i].life -= step;
      if (this.combatPopups[i].life <= 0) {
        this.combatPopups.splice(i, 1);
      }
    }
    // Prune street chatter older than 9.5s
    const now = performance.now();
    if (this.chatter.length > 0 && now - this.chatter[this.chatter.length - 1].timestamp > 9500) {
      this.chatter.pop();
    }

    // Throttle HUD emissions (~20Hz) for crisp UI with zero React overhead
    this.hudEmitAccum += step;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateRpSystems(dt: number): void {
    // 1. Detect proximity to interactive Corner Stores / Stash Shops
    let closestStore: StoreLocation | null = null;
    let closestDistSq = 4.8 * 4.8;
    for (const st of this.map.stores) {
      const dSq = (st.x - this.playerX) ** 2 + (st.z - this.playerZ) ** 2;
      if (dSq < closestDistSq) {
        closestDistSq = dSq;
        closestStore = st;
      }
    }
    this.nearStore = closestStore;
    if (!closestStore && this.storeOpen) {
      this.storeOpen = false;
    }

    // 2. Realistic 911 Witness Dispatch, LOS Pursuit vs LKP Search & Heat Cooldown
    if (this.pending911Timer > 0) {
      this.pending911Timer -= dt;
      if (this.pending911Timer <= 0) {
        const prevStars911 = this.getWantedLevel();
        if (this.pending911Heat > 0) {
          this.addWantedHeat(this.pending911Heat);
          this.pending911Heat = 0;
        }
        this.lastKnownPlayerX = this.pending911X;
        this.lastKnownPlayerZ = this.pending911Z;
        const postStars911 = this.getWantedLevel();
        if (postStars911 >= 1) {
          this.policeStatus = this.policeSightTimer > 0 ? 'pursuit' : 'searching';
          if (postStars911 > prevStars911) {
            this.triggerApdDispatch(postStars911);
            this.pushChatter(
              'APD Dispatch',
              'apd',
              '911 call received — shots fired reported. All nearby patrol units sweep last known block.'
            );
          }
        }
      }
    }

    const inOwnHideout = this.map.hideouts.some(
      (h) =>
        h.gang === this.playerGang &&
        Math.abs(this.playerX - h.x) <= h.w / 2 &&
        Math.abs(this.playerZ - h.z) <= h.d / 2
    );
    const inAnyHideout = this.map.hideouts.some(
      (h) =>
        Math.abs(this.playerX - h.x) <= h.w / 2 &&
        Math.abs(this.playerZ - h.z) <= h.d / 2
    );
    const curStarsPre = this.getWantedLevel();

    // At 3+ stars, overhead APD helicopter can spot an exposed suspect on open streets
    if (
      curStarsPre >= 3 &&
      this.helicopter &&
      this.helicopter.group.visible &&
      !inAnyHideout &&
      !(this.playerInBush && (this.keys.has('KeyC') || this.keys.has('ControlLeft')))
    ) {
      const hdx = this.helicopter.group.position.x - this.playerX;
      const hdz = this.helicopter.group.position.z - this.playerZ;
      if (hdx * hdx + hdz * hdz < 36 * 36) {
        this.policeSightTimer = Math.max(this.policeSightTimer, 2.2);
        this.lastKnownPlayerX = this.playerX;
        this.lastKnownPlayerZ = this.playerZ;
      }
    }

    if (this.policeSightTimer > 0) {
      this.policeSightTimer = Math.max(0, this.policeSightTimer - dt);
    }

    if (curStarsPre >= 1) {
      if (this.policeSightTimer > 0) {
        this.policeStatus = 'pursuit';
        // Wanted stars NEVER decay while APD or Chopper has live visual contact!
        this.heatDecayDelay = Math.max(this.heatDecayDelay, 3.4);
      } else {
        this.policeStatus = 'searching';
      }
    } else {
      this.policeStatus = 'clear';
    }

    if (this.heatDecayDelay > 0) {
      this.heatDecayDelay -= dt;
    } else if (this.wantedHeat > 0) {
      const inBackCut = Math.abs(this.playerZ) > 60 || Math.abs(this.playerX) > 135;
      const inHomeBlock =
        (this.playerGang === 'eastside' && this.playerX < -65) ||
        (this.playerGang === 'westend' && this.playerX > 65) ||
        (this.playerGang === 'edgewood' && this.playerZ < -105) ||
        (this.playerGang === 'oldnatl' && this.playerZ > 105);
      const bushHidden =
        this.playerInBush && (this.keys.has('KeyC') || this.keys.has('ControlLeft'));
      const decayRate =
        (this.holstered ? 7.2 : 4.0) +
        (this.wearingMask ? 2.4 : 0) +
        (bushHidden ? 5.0 : 0) +
        (inOwnHideout ? 10.5 : inBackCut || inHomeBlock ? 4.2 : 0);
      const hadStars = curStarsPre >= 1;
      this.wantedHeat = Math.max(0, this.wantedHeat - decayRate * dt);
      if (this.getWantedLevel() < 1) {
        if (hadStars) {
          this.pushChatter(
            'APD Dispatch',
            'apd',
            'Lost visual on suspect — units stand down and return to normal patrol.'
          );
          this.showBanner('EVADED APD · HEAT CLEARED');
        }
        this.withdrawApdUnits();
      }
    }

    // 3. Occasional distant APD siren ONLY when an active patrolling officer or Code 3 cruiser is nearby
    const stars = this.getWantedLevel();
    if (stars >= 1) {
      this.sirenTimer -= dt;
      if (this.sirenTimer <= 0) {
        this.sirenTimer = 26 + Math.random() * 14;
        const copAlertedNear =
          this.npcs.some(
            (n) =>
              n.isApd &&
              n.alive &&
              n.alertTimer > 0 &&
              (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2 < 68 * 68
          ) ||
          this.policeCruisers.some(
            (c) =>
              c.code3 &&
              (c.group.position.x - this.playerX) ** 2 + (c.group.position.z - this.playerZ) ** 2 < 78 * 78
          );
        if (copAlertedNear) {
          this.sound.playDistantSiren();
        }
      }
    }

    // 4. Periodic GTA ambient street chatter from nearby locals & crew members
    this.ambientChatterTimer -= dt;
    if (this.ambientChatterTimer <= 0) {
      this.ambientChatterTimer = 11 + Math.random() * 9;
      const nearby = this.npcs.filter(
        (n) => n.alive && !n.isApd && (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2 < 46 * 46
      );
      if (nearby.length > 0) {
        const speaker = nearby[Math.floor(Math.random() * nearby.length)];
        const chatterMap: Record<Exclude<FactionId, 'apd'>, string[]> = {
          eastside: [
            'Bouldercrest quiet right now — watch the cuts off Moreland.',
            'Eastside Mart busy tonight, stay sharp by the courts.',
          ],
          westend: [
            'Bankhead locked down — keep eyes on 24H Liquor and West Lake.',
            'Sixties posted up along Bankhead Ave, heard noise down South.',
          ],
          edgewood: [
            'Edgewood Midtown busy tonight — APD been cruising Peachtree.',
            'Northside locked in by the Corner Market, watch them alleys.',
          ],
          oldnatl: [
            'Old Nat’l Strip calm til somebody slides past the Car Wash.',
            'Watch the South warehouses — folks cutting through Mechanicsville.',
          ],
          civilian: [
            'Atlanta traffic crazy tonight, just tryna hit the corner store.',
            'Heard sirens over on Peachtree earlier, staying on the sidewalk.',
            'Wings plaza smells fire right now.',
          ],
        };
        const pool = chatterMap[speaker.faction as Exclude<FactionId, 'apd'>];
        this.pushChatter(speaker.name, speaker.faction, pool[Math.floor(Math.random() * pool.length)]);
      }
    }

    // 5. Saints Row 2 Live Hood Takeover Presence & Passive Territory Income
    const activeZone = this.getTerritoryAt(this.playerX, this.playerZ);
    if (activeZone && activeZone.owner !== this.playerGang) {
      const canPushByPresence =
        activeZone.owner === 'neutral' ||
        (activeZone.contested && activeZone.capturingGang === this.playerGang);
      if (canPushByPresence) {
        let nearbyEnemies = 0;
        for (const n of this.npcs) {
          if (!n.alive || n.isCivilian || n.isApd || n.faction === this.playerGang) continue;
          const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
          if (dSq < 28 * 28) {
            nearbyEnemies++;
          }
        }
        if (nearbyEnemies === 0) {
          const rate = activeZone.owner === 'neutral' ? 9.5 : 13.5;
          this.advanceTerritoryCapture(activeZone, this.playerGang, rate * dt);
        }
      }
    }

    // Passive Hood Income Payout every 25s for every neighborhood controlled by player's gang!
    this.hoodIncomeTimer -= dt;
    if (this.hoodIncomeTimer <= 0) {
      this.hoodIncomeTimer = 25;
      let ownedCount = 0;
      let payout = 0;
      for (const z of this.territories) {
        if (z.owner === this.playerGang) {
          ownedCount++;
          payout += z.incomePerTick;
        }
      }
      if (payout > 0) {
        this.playerCash += payout;
        this.sound.playPickup('cash');
        this.showBanner(`HOOD INCOME: +$${payout} (${ownedCount}/${this.territories.length} Turf Controlled)`);
      }
    }

    // 6. Active Burner Phone Street Hustle (3D beacon, hold progress, hit-contract target tracking)
    if (this.activeHustle) {
      this.activeHustle.timeLeft -= dt;
      if (this.activeHustle.timeLeft <= 0) {
        this.showBanner(`HUSTLE EXPIRED · ${this.activeHustle.title}`);
        this.activeHustle = null;
        this.activeHustleTargetNpcId = null;
        if (this.hustleBeaconGroup) this.hustleBeaconGroup.visible = false;
      } else {
        if (this.activeHustle.type === 'hit_contract' && this.activeHustleTargetNpcId) {
          const target = this.npcById.get(this.activeHustleTargetNpcId);
          if (target && target.alive) {
            this.activeHustle.targetX = target.x;
            this.activeHustle.targetZ = target.z;
          }
        }
        if (this.hustleBeaconGroup) {
          this.hustleBeaconGroup.visible = true;
          this.hustleBeaconGroup.position.set(this.activeHustle.targetX, 0.06, this.activeHustle.targetZ);
          this.hustleBeaconRing.rotation.z += dt * 1.8;
        }
        const dSq =
          (this.playerX - this.activeHustle.targetX) ** 2 +
          (this.playerZ - this.activeHustle.targetZ) ** 2;
        if (this.activeHustle.type === 'corner_flip' && dSq < 4.5 * 4.5) {
          this.activeHustle.progress = Math.min(100, this.activeHustle.progress + dt * 10);
          if (this.activeHustle.progress >= 100) {
            this.completeActiveHustle();
          }
        }
      }
    } else if (this.hustleBeaconGroup) {
      this.hustleBeaconGroup.visible = false;
    }

    // 7. Live APD Police Scanner ambient radio dispatches
    if (this.policeScannerOn) {
      this.scannerTimer -= dt;
      if (this.scannerTimer <= 0) {
        this.scannerTimer = 58 + Math.random() * 26;
        const radioCalls = [
          'APD Scanner: 10-31 suspicious activity reported near Peachtree & Edgewood.',
          'APD Scanner: Units 4-Adam-12 patrolling Bankhead corridor — stay alert.',
          'APD Scanner: Noise complaint on Bouldercrest SE, possible gang gathering.',
          'APD Scanner: Be advised — Old Nat’l Strip busy, patrol checking corners.',
          'APD Scanner: Air-1 helicopter refueled — watch for masked suspects in Zone 6.',
        ];
        this.sound.playRadioSquelch();
        this.pushChatter(
          'APD Scanner',
          'apd',
          radioCalls[Math.floor(Math.random() * radioCalls.length)]
        );
      }
    }
  }

  private initImmersionObjects(): void {
    // 1. Tactical Flashlight SpotLight (Zero cost when toggled off)
    this.flashlightSpot = new THREE.SpotLight(0xfff4dc, 3.2, 32, Math.PI / 5.2, 0.48, 1.8);
    this.flashlightSpot.castShadow = false;
    this.flashlightSpot.visible = false;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlightSpot);
    this.scene.add(this.flashlightTarget);
    this.flashlightSpot.target = this.flashlightTarget;

    // 2. Single-draw-call 3D Atlanta Rainstorm LineSegments (Zero GC!)
    this.rainCount = this.isSoftwareGl ? 130 : 320;
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 42;
      const ry = Math.random() * 18;
      const rz = (Math.random() - 0.5) * 42;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.08;
      this.rainPositions[idx + 4] = ry - 0.65;
      this.rainPositions[idx + 5] = rz - 0.06;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa6c4de,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // 2B. Single-draw-call 3D Swirling Winter Snowfall Points (Zero GC!)
    this.snowCount = this.isSoftwareGl ? 420 : 1200;
    this.snowPositions = new Float32Array(this.snowCount * 3);
    this.snowSeeds = new Float32Array(this.snowCount * 2);
    for (let i = 0; i < this.snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.snowPositions[i * 3 + 1] = Math.random() * 20;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      this.snowSeeds[i * 2] = Math.random() * Math.PI * 2;
      this.snowSeeds[i * 2 + 1] = 0.72 + Math.random() * 0.75; // individual fall speed factor
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: this.textures.snowflake,
      color: 0xf4f9ff,
      size: 0.28,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.scene.add(this.snowPoints);

    // 3. 3D Glowing Street Hustle Waypoint Beacon
    this.hustleBeaconGroup = new THREE.Group();
    const beamGeo = new THREE.CylinderGeometry(0.12, 0.36, 18, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 9;
    const ringGeo = new THREE.RingGeometry(0.85, 1.25, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.hustleBeaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.hustleBeaconRing.rotation.x = -Math.PI / 2;
    this.hustleBeaconGroup.add(beam, this.hustleBeaconRing);
    this.hustleBeaconGroup.visible = false;
    this.scene.add(this.hustleBeaconGroup);
  }

  private formatClockText(): string {
    const minsTotal = Math.floor(this.gameClockMinutes) % (24 * 60);
    const h24 = Math.floor(minsTotal / 60);
    const m = minsTotal % 60;
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  }

  private pushPhoneMessage(
    sender: string,
    role: string,
    faction: FactionId,
    text: string,
    playSfx = true
  ): void {
    this.phoneMessages.unshift({
      id: this.nextPhoneMsgId++,
      sender,
      role,
      faction,
      text,
      timeLabel: this.formatClockText(),
      unread: !this.phoneOpen,
    });
    if (this.phoneMessages.length > 14) {
      this.phoneMessages.pop();
    }
    if (playSfx) {
      this.sound.playPhoneChime(true);
    }
  }

  private pushNews(
    headline: string,
    category: NewsItem['category'],
    faction: FactionId | 'neutral'
  ): void {
    this.newsFeed.unshift({
      id: this.nextNewsId++,
      headline,
      category,
      faction,
      timeLabel: this.formatClockText(),
      createdAt: Date.now(),
    });
    if (this.newsFeed.length > 16) {
      this.newsFeed.pop();
    }
  }

  private completeActiveHustle(): void {
    if (!this.activeHustle) return;
    const h = this.activeHustle;
    this.playerCash += h.rewardCash;
    this.playerRep += h.rewardRep;
    this.hustlesCompleted++;
    this.activeHustle = null;
    this.activeHustleTargetNpcId = null;
    if (this.hustleBeaconGroup) this.hustleBeaconGroup.visible = false;
    this.sound.playEventCleared();
    this.pushPhoneMessage(
      'Zone 6 Plug',
      'Street Broker',
      this.playerGang,
      `Clean work on ${h.title}. Wired $${h.rewardCash} cash & +${h.rewardRep} Rep. Open your Burner anytime for more work.`
    );
    this.showBanner(`HUSTLE COMPLETE · +$${h.rewardCash} · +${h.rewardRep} REP`);
    this.emitHud();
  }

  private updateWeatherParticles(
    dt: number,
    centerX: number,
    centerZ: number,
    allowThunder: boolean
  ): void {
    // Animate 3D Atlanta Rainstorm streaks
    if (this.rainLines) {
      const showRain = this.weather === 'rain' && !this.inPrison;
      this.rainLines.visible = showRain;
      if (showRain) {
        const pos = this.rainPositions;
        const fall = 24 * dt;
        const wind = -2.2 * dt;
        const maxTop = this.phase === 'select' ? Math.max(24, this.camera.position.y + 12) : 18;
        for (let i = 0; i < this.rainCount; i++) {
          const idx = i * 6;
          let y = pos[idx + 1] - fall;
          let x = pos[idx] + wind;
          let z = pos[idx + 2] + wind * 0.5;
          if (y < 0 || Math.abs(x - centerX) > 28 || Math.abs(z - centerZ) > 28) {
            y = y < 0 ? maxTop + Math.random() * 5 : y;
            x = centerX + (Math.random() - 0.5) * 44;
            z = centerZ + (Math.random() - 0.5) * 44;
          }
          pos[idx] = x;
          pos[idx + 1] = y;
          pos[idx + 2] = z;
          pos[idx + 3] = x - 0.08;
          pos[idx + 4] = y - 0.72;
          pos[idx + 5] = z - 0.05;
        }
        (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        if (allowThunder) {
          this.rainThunderTimer -= dt;
          if (this.rainThunderTimer <= 0) {
            this.rainThunderTimer = 18 + Math.random() * 18;
            this.sound.playThunder();
          }
        }
      }
    }

    // Animate 3D Swirling Winter Snowflakes (Zero GC!)
    if (this.snowPoints) {
      const showSnow = this.weather === 'snow' && !this.inPrison;
      this.snowPoints.visible = showSnow;
      if (showSnow) {
        this.snowTime += dt;
        const pos = this.snowPositions;
        const seeds = this.snowSeeds;
        const t = this.snowTime;
        const maxTop = this.phase === 'select' ? Math.max(24, this.camera.position.y + 12) : 16;
        for (let i = 0; i < this.snowCount; i++) {
          const i3 = i * 3;
          const phase = seeds[i * 2];
          const spd = seeds[i * 2 + 1];
          let x = pos[i3] + (Math.sin(t * 1.15 + phase) * 0.95 - 0.55) * dt;
          let y = pos[i3 + 1] - 2.35 * spd * dt;
          let z = pos[i3 + 2] + (Math.cos(t * 0.95 + phase * 1.3) * 0.85 - 0.35) * dt;
          if (y < 0.08 || Math.abs(x - centerX) > 28 || Math.abs(z - centerZ) > 28) {
            y = y < 0.08 ? maxTop + Math.random() * 5 : y;
            x = centerX + (Math.random() - 0.5) * 52;
            z = centerZ + (Math.random() - 0.5) * 52;
          }
          pos[i3] = x;
          pos[i3 + 1] = y;
          pos[i3 + 2] = z;
        }
        (this.snowPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  }

  private updateUniversalImmersion(dt: number): void {
    // 1. Advance live Atlanta clock (1 in-game min per 2 real sec)
    this.gameClockMinutes = (this.gameClockMinutes + dt * 0.5) % (24 * 60);

    // 2. Gentle Hunger & Thirst survival simulation (adds real purpose to Wings, Drinks & Commissary!)
    const sprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      (this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD'));
    this.playerHunger = Math.max(0, this.playerHunger - (sprinting ? 0.34 : 0.16) * dt);
    this.playerThirst = Math.max(0, this.playerThirst - (sprinting ? 0.44 : 0.21) * dt);

    if (this.playerHunger > 50 && this.playerThirst > 50 && this.playerHealth < 100 && this.phase === 'playing') {
      this.playerHealth = Math.min(100, this.playerHealth + 1.15 * dt);
    }
    if (this.workoutBuffTimer > 0) this.workoutBuffTimer = Math.max(0, this.workoutBuffTimer - dt);
    if (this.workoutPrisonCooldown > 0) this.workoutPrisonCooldown = Math.max(0, this.workoutPrisonCooldown - dt);
    if (this.gritBuffTimer > 0) this.gritBuffTimer = Math.max(0, this.gritBuffTimer - dt);
    if (this.steadyAimTimer > 0) this.steadyAimTimer = Math.max(0, this.steadyAimTimer - dt);
    if (this.adrenalineTimer > 0) this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
    if (this.repBoostTimer > 0) this.repBoostTimer = Math.max(0, this.repBoostTimer - dt);
    if (this.energyDrinkTimer > 0) this.energyDrinkTimer = Math.max(0, this.energyDrinkTimer - dt);
    if (this.regenDripTimer > 0) {
      this.regenDripTimer = Math.max(0, this.regenDripTimer - dt);
      if (this.phase === 'playing' && this.playerHealth < 100) {
        this.playerHealth = Math.min(100, this.playerHealth + 5.0 * dt);
      }
    }

    // 3. Active RP Emote timers & effects (chilling drops heat/restores stamina, pushups grant workout buff!)
    if (this.activeEmote !== 'none') {
      const moving =
        this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD');
      if (moving && this.activeEmote !== 'hands_up') {
        this.activeEmote = 'none';
        this.emoteTimer = 0;
        this.syncWeaponVisibility();
      } else {
        this.emoteTimer -= dt;
        this.emoteElapsed += dt;
        if (this.activeEmote === 'chill') {
          this.playerStamina = Math.min(100, this.playerStamina + 16 * dt);
          if (!this.inPrison && this.wantedHeat > 0) {
            this.wantedHeat = Math.max(0, this.wantedHeat - 6 * dt);
            if (this.getWantedLevel() < 1) {
              this.withdrawApdUnits();
            }
          }
        } else if (this.activeEmote === 'pushups') {
          const repIndex = Math.floor(this.emoteElapsed * 1.05);
          if (repIndex > this.pushupLastRep) {
            this.pushupLastRep = repIndex;
            this.sound.playFootstep(false);
          }
        }
        if (this.emoteTimer <= 0) {
          if (this.activeEmote === 'pushups') {
            this.workoutBuffTimer = 60;
            this.playerStamina = 100;
            if (this.inPrison && this.workoutPrisonCooldown <= 0) {
              this.prisonTimeLeft = Math.max(3, this.prisonTimeLeft - 8);
              this.workoutPrisonCooldown = 20;
              this.showBanner('Workout Complete · +Stamina Buff & -8s Good Behavior!');
            } else {
              this.showBanner('Workout Set Complete · 60s Stamina & Melee Buff Active!');
            }
          }
          this.activeEmote = 'none';
          this.syncWeaponVisibility();
        }
      }
    }

    // 4. Sync Tactical Flashlight beam with camera position & look direction
    if (this.flashlightSpot && this.flashlightOn) {
      this.flashlightSpot.visible = true;
      this.camera.getWorldDirection(_dir);
      this.flashlightSpot.position.set(
        this.playerX,
        this.playerY + this.eyeHeightSmooth - 0.1,
        this.playerZ
      );
      this.flashlightTarget.position.set(
        this.flashlightSpot.position.x + _dir.x * 16,
        this.flashlightSpot.position.y + _dir.y * 16,
        this.flashlightSpot.position.z + _dir.z * 16
      );
    }

    // 5. Animate 3D Atlanta Rainstorm streaks & Swirling Winter Snowflakes around player
    this.updateWeatherParticles(dt, this.playerX, this.playerZ, true);

    // 6. Detect closest contextual RP interaction prompt ([F])
    let prompt: NearbyRpPrompt | null = null;
    if (this.inPrison) {
      // Check interactive Fulton County Jail stations first (Bail Kiosk, Laundry Shift, Cafeteria Chow)
      let bestStationSq = 3.1 * 3.1;
      for (const st of this.prison.stations) {
        if (Math.abs(st.y - this.playerY) > 1.3) continue;
        const dSq = (st.x - this.playerX) ** 2 + (st.z - this.playerZ) ** 2;
        if (dSq < bestStationSq) {
          bestStationSq = dSq;
          if (st.kind === 'prison_bail') {
            prompt = {
              kind: 'prison_bail',
              label: `Post Bail ($${this.prisonBailCost})`,
              sublabel: `Stash Bank $${this.bankCash} · Instant Release`,
            };
          } else if (st.kind === 'prison_work') {
            prompt = {
              kind: 'prison_work',
              label: 'Prison Laundry Shift',
              sublabel:
                this.prisonRegime === 'lockdown'
                  ? 'Suspended During Lockdown'
                  : this.prisonWorkCooldown > 0
                  ? `Next shift in ${Math.ceil(this.prisonWorkCooldown)}s`
                  : '-12s Sentence · +$25 Bank Pay',
            };
          } else {
            prompt = {
              kind: 'prison_meal',
              label: 'Cafeteria Chow Window',
              sublabel: this.prisonMealClaimed
                ? 'Tray Already Claimed'
                : 'Free Hot Meal (+45 Food/Drink · +20 HP)',
            };
          }
        }
      }

      // Friendly inmate intel / trade
      if (!prompt) {
        let bestSq = 3.2 * 3.2;
        for (const inm of this.inmates) {
          if (!inm.alive || inm.gang !== this.playerGang) continue;
          if (Math.abs(inm.y - this.playerY) > 1.3) continue;
          const dSq = (inm.x - this.playerX) ** 2 + (inm.z - this.playerZ) ** 2;
          if (dSq < bestSq) {
            bestSq = dSq;
            prompt = {
              kind: 'inmate',
              label: `Talk to ${inm.name} (#${inm.inmateNumber})`,
              sublabel: 'Cellblock Intel & Shank Tips',
              targetId: inm.id,
            };
          }
        }
      }
      // Dayroom workout spot if no station or inmate right next to player
      if (!prompt && Math.abs(this.playerY) < 0.4 && Math.abs(this.playerX - 600) < 22 && Math.abs(this.playerZ) < 6) {
        prompt = {
          kind: 'prison_workout',
          label: 'Cellblock Push-Ups',
          sublabel: '-8s Good Behavior & Strength Buff',
        };
      }
    } else {
      // Check active Hustle drop-off / collection point first
      if (
        this.activeHustle &&
        (this.activeHustle.type === 'package_drop' || this.activeHustle.type === 'store_collect')
      ) {
        const dSq =
          (this.playerX - this.activeHustle.targetX) ** 2 +
          (this.playerZ - this.activeHustle.targetZ) ** 2;
        if (dSq < 4.6 * 4.6) {
          prompt = {
            kind: 'hustle_point',
            label:
              this.activeHustle.type === 'package_drop'
                ? `Drop Duffel at ${this.activeHustle.targetName}`
                : `Collect Envelope from ${this.activeHustle.targetName}`,
            sublabel: `+$${this.activeHustle.rewardCash} · +${this.activeHustle.rewardRep} Rep`,
          };
        }
      }
      // Check closest driveable / carjackable urban car or truck ([F]) when on foot
      if (!prompt && !this.drivingVehicle) {
        let bestCarSq = 5.1 * 5.1;
        let bestCar: DriveableVehicle | null = null;
        for (let i = 0; i < this.ambientTraffic.length; i++) {
          const car = this.ambientTraffic[i];
          if (car.mode === 'player') continue;
          const dSq = (car.x - this.playerX) ** 2 + (car.z - this.playerZ) ** 2;
          const reach = car.style === 'box_truck' ? 5.2 : 4.6;
          if (dSq < Math.min(bestCarSq, reach * reach)) {
            bestCarSq = dSq;
            bestCar = car;
          }
        }
        if (bestCar) {
          const occupied = bestCar.mode === 'traffic' && bestCar.driverMesh !== null;
          prompt = occupied
            ? {
                kind: 'vehicle_carjack',
                label: `Carjack ${bestCar.name}`,
                sublabel: 'Yank Driver Out & Steal Ride',
                targetId: bestCar.id,
              }
            : {
                kind: 'vehicle_enter',
                label: `Drive ${bestCar.name}`,
                sublabel: bestCar.everDrivenByPlayer
                  ? 'Your Parked Ride · Hop In'
                  : bestCar.style === 'apd_cruiser'
                  ? 'Unattended APD Cruiser · Steal'
                  : 'Hop Behind the Wheel',
                targetId: bestCar.id,
              };
        }
      }
      // Otherwise check nearby friendly gang homie or civilian for live street interaction
      if (!prompt && !this.drivingVehicle) {
        let bestSq = 3.4 * 3.4;
        for (const npc of this.npcs) {
          if (!npc.alive || npc.isApd) continue;
          if (!npc.isCivilian && npc.faction !== this.playerGang) continue;
          const dSq = (npc.x - this.playerX) ** 2 + (npc.z - this.playerZ) ** 2;
          if (dSq < bestSq) {
            bestSq = dSq;
            prompt = npc.isCivilian
              ? {
                  kind: 'civilian',
                  label: `Hustle / Talk to ${npc.name}`,
                  sublabel: 'Quick Street Sale & Rumors',
                  targetId: npc.id,
                }
              : {
                  kind: 'homie',
                  label: `Dap Up ${npc.name}`,
                  sublabel: `Recruit ${GANGS[this.playerGang].shortName} Homie`,
                  targetId: npc.id,
                };
          }
        }
      }
    }
    this.nearbyRpPrompt = prompt;
  }

  private getTerritoryAt(x: number, z: number): TerritoryZone | null {
    for (const zone of this.territories) {
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        return zone;
      }
    }
    return null;
  }

  private advanceTerritoryCapture(zone: TerritoryZone, gang: GangId, delta: number): void {
    if (zone.owner === gang) return;
    if (zone.capturingGang !== gang) {
      zone.capturingGang = gang;
      zone.captureProgress = 0;
    }
    zone.contested = true;
    zone.captureProgress = Math.min(100, zone.captureProgress + delta);

    if (zone.captureProgress >= 100) {
      const prevOwner = zone.owner;
      zone.owner = gang;
      zone.captureProgress = 0;
      zone.capturingGang = null;
      zone.contested = false;

      if (gang === this.playerGang) {
        this.playerCash += 500;
        this.playerRep += 150;
        this.sound.playRallySignal();
        const ownedCount = this.territories.filter((t) => t.owner === gang).length;
        this.showBanner(
          `HOOD CLAIMED: ${zone.name.toUpperCase()} (${ownedCount}/${this.territories.length}) · +$500 · +150 REP`
        );
        this.pushChatter(
          GANGS[gang].npcNames[0],
          gang,
          prevOwner === 'neutral'
            ? `${zone.name} belongs to ${GANGS[gang].name} now! Cash rolling in!`
            : `We just took ${zone.name} straight from ${GANGS[prevOwner].name}! Whole city ours!`
        );
        this.pushNews(
          `${GANGS[gang].name.toUpperCase()} CLAIMED ${zone.name.toUpperCase()} AFTER HEAVY STREET GUNFIRE.`,
          'turf',
          gang
        );

        // Shift 2 friendly crew patrols to hold the newly captured neighborhood!
        const cx = (zone.minX + zone.maxX) * 0.5;
        const cz = (zone.minZ + zone.maxZ) * 0.5;
        let shifted = 0;
        for (const n of this.npcs) {
          if (n.faction === gang && shifted < 2) {
            n.homeX = THREE.MathUtils.clamp(cx + (shifted === 0 ? -8 : 8), -190, 190);
            n.homeZ = THREE.MathUtils.clamp(cz + (shifted === 0 ? -8 : 8), -150, 150);
            shifted++;
          }
        }
      }
    }
  }

  private updateEnvironmentEffects(dt: number): void {
    const t = this.breatheTime;

    // 1. Live Alley Burn Barrel Flames & Flickering Warm Lights (Image 1!)
    for (let i = 0; i < this.map.burnBarrelFlames.length; i++) {
      const sp = this.map.burnBarrelFlames[i];
      const ud = sp.userData;
      const phase = (ud.phase as number) || 0;
      const flickA = Math.sin(t * 11.5 + phase) * 0.14 + Math.sin(t * 19.3 + phase * 1.7) * 0.08;
      const flickB = Math.cos(t * 9.2 + phase * 1.3) * 0.1;
      sp.scale.set(
        (ud.baseScaleX as number) * (1 + flickB),
        (ud.baseScaleY as number) * (1 + flickA),
        1
      );
      sp.position.y = (ud.baseY as number) + flickA * 0.18;
    }
    if (this.timeOfDay !== 'overcast') {
      for (let i = 0; i < this.map.burnBarrelLights.length; i++) {
        const pl = this.map.burnBarrelLights[i];
        if (!pl.visible) continue;
        const ud = pl.userData;
        const phase = (ud.phase as number) || 0;
        const base = (ud.baseIntensity as number) || 4.0;
        pl.intensity =
          base * (0.86 + Math.sin(t * 14.0 + phase) * 0.14 + Math.sin(t * 23.0 + phase) * 0.08);
      }
    }

    // 2. Live Overhead Stilwater Elevated El-Train Gliding Around the Viaduct Loop (Image 5!)
    const wps = this.map.elTrainWaypoints;
    if (wps.length >= 2) {
      if (this.elTrainPauseTimer > 0) {
        this.elTrainPauseTimer -= dt;
      } else {
        const a = wps[this.elTrainSegIdx];
        const b = wps[(this.elTrainSegIdx + 1) % wps.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const segLen = Math.hypot(dx, dz) || 1;
        const prevT = this.elTrainSegT;
        this.elTrainSegT += (16.5 * dt) / segLen;

        // Brief realistic commuter stop at each of the 4 mid-segment Elevated Train Stations (t = 0.5)
        if (prevT < 0.5 && this.elTrainSegT >= 0.5) {
          this.elTrainSegT = 0.5;
          this.elTrainPauseTimer = 2.0;
        } else if (this.elTrainSegT >= 1.0) {
          this.elTrainSegT = 0;
          this.elTrainSegIdx = (this.elTrainSegIdx + 1) % wps.length;
        }

        const ca = wps[this.elTrainSegIdx];
        const cb = wps[(this.elTrainSegIdx + 1) % wps.length];
        this.map.elTrainGroup.position.set(
          THREE.MathUtils.lerp(ca.x, cb.x, this.elTrainSegT),
          8.75,
          THREE.MathUtils.lerp(ca.z, cb.z, this.elTrainSegT)
        );
        // Lead car faces -Z locally, so align -Z with direction of travel (cb - ca)
        this.map.elTrainGroup.rotation.y = Math.atan2(-(cb.x - ca.x), -(cb.z - ca.z));
      }
    }

    // 3. Live GLSL Sky Dome Drifting Clouds, Twinkling Stars, Film Grain Time & Horizon Lock
    if (this.skyDomeMat.uniforms?.uTime) {
      this.skyDomeMat.uniforms.uTime.value = t;
    }
    this.postPipeline?.setTime(t);
    this.skyDomeMesh.position.set(this.camera.position.x, 0, this.camera.position.z);

    // 4. Blinking Downtown Atlanta Skyscraper Aviation Beacons & Rotating SkyView Ferris Wheel
    for (let i = 0; i < this.map.skylineBeacons.length; i++) {
      const bcn = this.map.skylineBeacons[i];
      const phase = (bcn.userData.phase as number) || 0;
      const pulse = Math.sin(t * 2.6 + phase);
      const on = pulse > 0.25;
      bcn.visible = !this.inPrison && (this.timeOfDay === 'midnight' || this.timeOfDay === 'dusk' ? on : pulse > 0.65);
    }
    if (this.map.ferrisWheelRotor) {
      this.map.ferrisWheelGroup.visible = !this.inPrison;
      if (!this.inPrison) {
        this.map.ferrisWheelRotor.rotation.z += dt * 0.14;
      }
    }

    // 4b. Loyal Turf Pitbull Guard Dogs: zero-GC breathing, attentive head-look & subtle tail wag
    if (this.map.hoodDogs && !this.inPrison) {
      for (let i = 0; i < this.map.hoodDogs.length; i++) {
        const d = this.map.hoodDogs[i];
        const breath = 1.0 + Math.sin(t * 2.4 + d.phase) * 0.032;
        d.rig.chest.scale.set(1.06 * breath, 1.0, 0.96 * breath);
        d.rig.head.rotation.y = d.baseHeadY + Math.sin(t * 0.68 + d.phase) * 0.34;
        d.rig.head.rotation.x = Math.sin(t * 1.15 + d.phase * 1.4) * 0.08;
        d.rig.tail.rotation.z = Math.sin(t * 5.2 + d.phase) * 0.22;
      }
    }

    // 5. Drifting Ambient Atmospheric Dust / Firefly Motes (zero-GC anchored volume around player)
    if (this.ambientMotes) {
      this.ambientMotes.visible = !this.inPrison;
      if (!this.inPrison) {
        this.ambientMotes.position.set(
          Math.floor(this.playerX / 34) * 34 + Math.sin(t * 0.22) * 1.4,
          Math.sin(t * 0.48) * 0.45,
          Math.floor(this.playerZ / 34) * 34 + Math.cos(t * 0.19) * 1.4
        );
      }
    }

    // 6. Patrolling Atlanta Sky Helicopter (orbits LKP at 3+ stars with searchlight!)
    if (this.helicopter) {
      this.helicopter.group.visible = !this.inPrison;
      if (!this.inPrison) {
        const heliStars = this.getWantedLevel();
        const heliPursuit = heliStars >= 3;
        this.heliAngle += dt * (heliPursuit ? 0.34 : 0.135);
        const cx = heliPursuit ? THREE.MathUtils.clamp(this.lastKnownPlayerX, -155, 155) : 0;
        const cz = heliPursuit ? THREE.MathUtils.clamp(this.lastKnownPlayerZ, -120, 120) : 0;
        const rx = heliPursuit ? 34 : 112;
        const rz = heliPursuit ? 30 : 84;
        const targetHx = cx + Math.cos(this.heliAngle) * rx;
        const targetHz = cz + Math.sin(this.heliAngle) * rz;
        const targetHy = (heliPursuit ? 34 : 43) + Math.sin(t * 0.55) * 2.2;
        const curPos = this.helicopter.group.position;
        const nextHx = THREE.MathUtils.damp(curPos.x, targetHx, heliPursuit ? 1.8 : 4.0, dt);
        const nextHy = THREE.MathUtils.damp(curPos.y, targetHy, 2.5, dt);
        const nextHz = THREE.MathUtils.damp(curPos.z, targetHz, heliPursuit ? 1.8 : 4.0, dt);
        const vx = nextHx - curPos.x;
        const vz = nextHz - curPos.z;
        curPos.set(nextHx, nextHy, nextHz);
        this.helicopter.group.rotation.order = 'YXZ';
        if (vx * vx + vz * vz > 0.0001) {
          this.helicopter.group.rotation.y = this.dampAngle(
            this.helicopter.group.rotation.y,
            Math.atan2(vx, vz),
            5.0,
            dt
          );
        }
        this.helicopter.group.rotation.x = 0.085;
        this.helicopter.group.rotation.z = -0.15;
        this.helicopter.mainRotor.rotation.y += dt * 28;
        this.helicopter.tailRotor.rotation.x += dt * 44;

        // Blinking anti-collision beacon
        const strobe = Math.sin(t * 6.4) > 0.55;
        this.helicopter.navBeaconRed.visible = strobe;

        // Volumetric night/dusk or 3+ star pursuit searchlight sweeping below
        const showLight =
          !this.isSoftwareGl &&
          (heliPursuit || this.timeOfDay === 'midnight' || this.timeOfDay === 'dusk');
        this.helicopter.searchlightCone.visible = showLight;
        if (showLight) {
          this.helicopter.searchlightMat.opacity = heliPursuit
            ? 0.14
            : this.timeOfDay === 'midnight'
            ? 0.095
            : 0.048;
          this.helicopter.searchlightCone.rotation.z = Math.sin(t * (heliPursuit ? 1.4 : 0.65)) * 0.24;
          this.helicopter.searchlightCone.rotation.x = 0.24 + Math.cos(t * 0.48) * 0.12;
        }
      }
    }

    // 7. Driveable Urban Traffic & Parked Fleet (cruises lanes, yields smoothly to player & animates wheels!)
    for (let i = 0; i < this.ambientTraffic.length; i++) {
      const car = this.ambientTraffic[i];
      car.group.visible = !this.inPrison;
      if (this.inPrison) continue;
      if (car.hornCooldown > 0) car.hornCooldown -= dt;
      if (car.crashCooldown > 0) car.crashCooldown -= dt;
      if (car.ramCooldown > 0) car.ramCooldown -= dt;

      if (car.mode === 'player') continue;

      if (car.mode === 'parked') {
        // Coast smoothly to a stop if player bailed out while rolling
        if (Math.abs(car.curSpeed) > 0.08) {
          car.curSpeed = THREE.MathUtils.damp(car.curSpeed, 0, 3.6, dt);
          const fwdX = -Math.sin(car.yaw);
          const fwdZ = -Math.cos(car.yaw);
          const next = this.resolveHorizontalCollisions(
            car.x + fwdX * car.curSpeed * dt,
            car.z + fwdZ * car.curSpeed * dt,
            car.collisionRadius,
            2.2,
            false
          );
          if (Math.hypot(next.x - (car.x + fwdX * car.curSpeed * dt), next.z - (car.z + fwdZ * car.curSpeed * dt)) > 0.05) {
            car.curSpeed *= -0.15;
          }
          car.x = next.x;
          car.z = next.z;
          car.group.position.set(car.x, 0, car.z);
          if (car.rig) {
            car.wheelSpin -= (car.curSpeed * dt) / car.rig.wheelRadius;
            for (const wg of car.rig.wheelSpinGroups) wg.rotation.x = car.wheelSpin;
            car.rig.bodyTiltGroup.rotation.x = THREE.MathUtils.damp(car.rig.bodyTiltGroup.rotation.x, 0, 8, dt);
            car.rig.bodyTiltGroup.rotation.z = THREE.MathUtils.damp(car.rig.bodyTiltGroup.rotation.z, 0, 8, dt);
          }
        }
        continue;
      }

      const a = car.waypoints[car.segIdx];
      const b = car.waypoints[(car.segIdx + 1) % car.waypoints.length];
      const segDx = b.x - a.x;
      const segDz = b.z - a.z;
      const segLen = Math.hypot(segDx, segDz) || 1;
      const dirX = segDx / segLen;
      const dirZ = segDz / segLen;

      // Check if player (on foot or in a car) or another vehicle is right ahead in this lane
      let targetSpd = car.speed;
      if (this.phase === 'playing') {
        const toPX = this.playerX - car.x;
        const toPZ = this.playerZ - car.z;
        const fwdDot = toPX * dirX + toPZ * dirZ;
        const latDist = Math.abs(toPX * -dirZ + toPZ * dirX);
        const proxDistSq = toPX * toPX + toPZ * toPZ;
        // Yield & slow down smoothly if player steps in front OR rushes right beside door to carjack!
        if ((fwdDot > -1.8 && fwdDot < 13.5 && latDist < 3.6) || (!this.drivingVehicle && proxDistSq < 5.6 * 5.6)) {
          targetSpd = 0;
          if (car.hornCooldown <= 0 && fwdDot > 1.5 && fwdDot < 11.5 && latDist < 3.2) {
            car.hornCooldown = 3.6;
            this.sound.playCarHorn(car.style === 'pickup' || car.style === 'box_truck');
          }
        }
      }
      if (targetSpd > 0) {
        for (let j = 0; j < this.ambientTraffic.length; j++) {
          if (i === j) continue;
          const other = this.ambientTraffic[j];
          const ox = other.x - car.x;
          const oz = other.z - car.z;
          const odot = ox * dirX + oz * dirZ;
          const olat = Math.abs(ox * -dirZ + oz * dirX);
          if (odot > 1.5 && odot < 10.5 && olat < 3.1) {
            targetSpd = 0;
            break;
          }
        }
      }

      const braking = targetSpd < car.curSpeed - 1.2;
      car.curSpeed = THREE.MathUtils.damp(car.curSpeed, targetSpd, 6.2, dt);
      car.segT += (car.curSpeed * dt) / segLen;
      if (car.segT >= 1.0) {
        car.segT -= 1.0;
        car.segIdx = (car.segIdx + 1) % car.waypoints.length;
      }
      const na = car.waypoints[car.segIdx];
      const nb = car.waypoints[(car.segIdx + 1) % car.waypoints.length];
      car.x = THREE.MathUtils.lerp(na.x, nb.x, car.segT);
      car.z = THREE.MathUtils.lerp(na.z, nb.z, car.segT);
      car.yaw = this.dampAngle(car.yaw, Math.atan2(-(nb.x - na.x), -(nb.z - na.z)), 8.5, dt);
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.yaw;

      if (car.rig) {
        car.wheelSpin -= (car.curSpeed * dt) / car.rig.wheelRadius;
        for (const wg of car.rig.wheelSpinGroups) wg.rotation.x = car.wheelSpin;
        car.rig.brakeLightMat.color.setHex(braking ? 0xff2b3d : 0xa91422);
      }
    }

    // 7b. Live APD Patrol Cruisers (Calm patrol at 0★ -> Code 3 strobes & perimeter response at 1+★!)
    const wantedNow = this.getWantedLevel();
    const strobeFlip = Math.floor(t * 9.5) % 2 === 0;
    for (let i = 0; i < this.policeCruisers.length; i++) {
      const car = this.policeCruisers[i];
      car.group.visible = !this.inPrison;
      if (this.inPrison) continue;
      if (car.hornCooldown > 0) car.hornCooldown -= dt;
      if (car.sirenCooldown > 0) car.sirenCooldown -= dt;

      car.code3 = wantedNow >= 1;
      const lightbar = car.group.userData.apdLightbar as
        | {
            redMat: THREE.MeshStandardMaterial;
            blueMat: THREE.MeshStandardMaterial;
            strobeRed: THREE.Sprite;
            strobeBlue: THREE.Sprite;
          }
        | undefined;
      if (lightbar) {
        if (car.code3) {
          const redHot = i % 2 === 0 ? strobeFlip : !strobeFlip;
          lightbar.redMat.emissiveIntensity = redHot ? 4.2 : 0.25;
          lightbar.blueMat.emissiveIntensity = redHot ? 0.25 : 4.2;
          lightbar.strobeRed.visible = redHot;
          lightbar.strobeBlue.visible = !redHot;
        } else {
          lightbar.redMat.emissiveIntensity = 0.08;
          lightbar.blueMat.emissiveIntensity = 0.08;
          lightbar.strobeRed.visible = false;
          lightbar.strobeBlue.visible = false;
        }
      }

      const a = car.waypoints[car.segIdx];
      const b = car.waypoints[(car.segIdx + 1) % car.waypoints.length];
      const segDx = b.x - a.x;
      const segDz = b.z - a.z;
      const segLen = Math.hypot(segDx, segDz) || 1;
      const dirX = segDx / segLen;
      const dirZ = segDz / segLen;

      let targetSpd = car.code3 ? car.speed * 1.48 : car.speed;
      if (car.code3) {
        const distToLkp = Math.hypot(
          this.lastKnownPlayerX - car.group.position.x,
          this.lastKnownPlayerZ - car.group.position.z
        );
        // Pull up & hold roadblock perimeter when near suspect's Last Known Position
        if (distToLkp < 24) {
          targetSpd = 0;
        }
        if (car.sirenCooldown <= 0 && distToLkp < 66) {
          car.sirenCooldown = 14 + Math.random() * 8;
          this.sound.playDistantSiren();
        }
      }

      if (this.phase === 'playing') {
        const toPX = this.playerX - car.group.position.x;
        const toPZ = this.playerZ - car.group.position.z;
        const fwdDot = toPX * dirX + toPZ * dirZ;
        const latDist = Math.abs(toPX * -dirZ + toPZ * dirX);
        if (fwdDot > -1.5 && fwdDot < 14.0 && latDist < 3.5) {
          targetSpd = 0;
          if (!car.code3 && car.hornCooldown <= 0 && fwdDot < 11.5) {
            car.hornCooldown = 3.4;
            this.sound.playCarHorn();
          }
        }
      }

      car.curSpeed = THREE.MathUtils.damp(car.curSpeed, targetSpd, 7.2, dt);
      car.segT += (car.curSpeed * dt) / segLen;
      if (car.segT >= 1.0) {
        car.segT -= 1.0;
        car.segIdx = (car.segIdx + 1) % car.waypoints.length;
      }
      const na = car.waypoints[car.segIdx];
      const nb = car.waypoints[(car.segIdx + 1) % car.waypoints.length];
      car.group.position.set(
        THREE.MathUtils.lerp(na.x, nb.x, car.segT),
        0,
        THREE.MathUtils.lerp(na.z, nb.z, car.segT)
      );
      car.group.rotation.y = Math.atan2(-(nb.x - na.x), -(nb.z - na.z));
    }

    // 8. Rising Urban Street Manhole Steam Plumes
    for (let i = 0; i < this.manholeSteam.length; i++) {
      const st = this.manholeSteam[i];
      st.sprite.visible = !this.inPrison;
      if (this.inPrison) continue;
      const p = (t * st.speed + st.phase) % 1;
      const driftX = Math.sin(t * 0.9 + st.phase * 6) * 0.32 * p;
      const driftZ = Math.cos(t * 0.7 + st.phase * 5) * 0.24 * p;
      st.sprite.position.set(st.baseX + driftX, 0.14 + p * 3.1, st.baseZ + driftZ);
      const sc = 0.65 + p * 1.55;
      st.sprite.scale.set(sc, sc * 1.15, 1);
      const mat = st.sprite.material as THREE.SpriteMaterial;
      const baseOp = this.timeOfDay === 'midnight' ? 0.14 : this.timeOfDay === 'dusk' ? 0.19 : 0.16;
      mat.opacity = Math.sin(p * Math.PI) * baseOp;
    }
  }

  private updateFlyoverCamera(dt: number): void {
    this.flyoverAngle += dt * 0.11;
    this.flyoverFocusX = THREE.MathUtils.damp(this.flyoverFocusX, this.flyoverTargetX, 2.2, dt);
    this.flyoverFocusZ = THREE.MathUtils.damp(this.flyoverFocusZ, this.flyoverTargetZ, 2.2, dt);
    const baseRadius = this.flyoverFocusedGang ? 56 : 112;
    const radius = baseRadius + Math.sin(this.flyoverAngle * 0.7) * 9;
    const cx = this.flyoverFocusX + Math.cos(this.flyoverAngle) * radius;
    const cz = this.flyoverFocusZ + Math.sin(this.flyoverAngle) * (radius * 0.78);
    const cy = (this.flyoverFocusedGang ? 26 : 36) + Math.sin(this.flyoverAngle * 1.35) * 5;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(
      this.flyoverFocusX + Math.sin(this.flyoverAngle * 0.5) * 7,
      5.5,
      this.flyoverFocusZ + Math.cos(this.flyoverAngle * 0.5) * 7
    );
  }

  /**
   * Weighty AAA 2-bone procedural human locomotion & upper-body animation controller.
   * Drives hip stride, anatomical backward knee flexion, vertical stride bounce,
   * subtle idle breathing, torso sprint lean/counter-twist, and articulated elbows.
   */
  private animateCharacterRig(
    rig: CharacterRig,
    opts: {
      dt: number;
      walkPhase: number;
      moving: boolean;
      sprinting: boolean;
      crouching: boolean;
      pitch: number;
      mode: 'armed' | 'holstered' | 'taunt' | 'panic' | 'reloading' | 'chill' | 'studio_mic';
      tauntTimer?: number;
      recoilKick?: number;
      breatheOffset?: number;
      seated?: boolean;
      seatY?: number;
      chillHabit?: 'none' | ChillHabit;
      chillPhase?: number;
    }
  ): void {
    const { dt, walkPhase, moving, sprinting, crouching, pitch, mode } = opts;
    const breathe = Math.sin(this.breatheTime * 2.25 + (opts.breatheOffset ?? 0));
    const seated = Boolean(opts.seated);

    // Toggle handheld chill props cleanly based on mode & habit
    const habit = opts.chillHabit ?? 'none';
    const showBlunt =
      mode === 'chill' && (habit === 'smoke' || habit === 'both');
    const showLean =
      (mode === 'chill' && (habit === 'lean' || habit === 'both')) ||
      mode === 'studio_mic';
    if (rig.bluntProp && rig.bluntProp.visible !== showBlunt) {
      rig.bluntProp.visible = showBlunt;
    }
    if (rig.leanCupProp && rig.leanCupProp.visible !== showLean) {
      rig.leanCupProp.visible = showLean;
    }

    if (seated) {
      // Relaxed seated pose on couch, barstool, swivel studio chair, porch bench, or bunk cot
      const hipTargetY = (opts.seatY ?? 0.54) + 0.08 + breathe * 0.005;
      rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, hipTargetY, 14, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 1.42, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 1.36, 12, dt);
      rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, -1.44, 12, dt);
      rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, -1.36, 12, dt);
      rig.torsoPivot.rotation.x = THREE.MathUtils.damp(rig.torsoPivot.rotation.x, 0.12 + breathe * 0.014, 10, dt);
      rig.torsoPivot.rotation.y = THREE.MathUtils.damp(
        rig.torsoPivot.rotation.y,
        Math.sin((opts.chillPhase ?? this.breatheTime) * 0.6) * 0.07,
        8,
        dt
      );
    } else {
      // Stride amplitude & natural two-step vertical hip bounce
      const legAmp = moving ? (sprinting ? 0.76 : crouching ? 0.34 : 0.48) : 0;
      const swingL = Math.sin(walkPhase) * legAmp;
      const swingR = -swingL;
      const strideBounce = moving ? Math.abs(Math.sin(walkPhase)) * (sprinting ? 0.055 : 0.03) : breathe * 0.008;

      const targetHipY = (crouching ? 0.66 : 0.88) + strideBounce;
      rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, targetHipY, 15, dt);

      // Thighs (positive rotation.x = forward swing toward -Z)
      const crouchThigh = crouching ? 0.52 : 0;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, swingL + crouchThigh, 14, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, swingR + crouchThigh, 14, dt);

      // Anatomical backward knee bend (negative rotation.x bends shin toward +Z)
      const kneeLiftL = moving ? Math.max(0, Math.cos(walkPhase)) * (sprinting ? 0.92 : 0.52) : 0;
      const kneeLiftR = moving ? Math.max(0, -Math.cos(walkPhase)) * (sprinting ? 0.92 : 0.52) : 0;
      const crouchKnee = crouching ? 0.72 : 0.05;
      rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, -(kneeLiftL + crouchKnee), 15, dt);
      rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, -(kneeLiftR + crouchKnee), 15, dt);

      // Torso pivot: natural forward sprint lean, crouch hunch, breathing & subtle shoulder counter-twist
      const targetTorsoPitch =
        (sprinting && moving ? -0.14 : crouching ? -0.12 : 0) +
        (opts.recoilKick ? opts.recoilKick * 0.25 : 0) +
        breathe * 0.014;
      const targetTorsoTwist = moving ? -swingL * (mode === 'armed' ? 0.14 : 0.26) : 0;
      rig.torsoPivot.rotation.x = THREE.MathUtils.damp(rig.torsoPivot.rotation.x, targetTorsoPitch, 12, dt);
      rig.torsoPivot.rotation.y = THREE.MathUtils.damp(rig.torsoPivot.rotation.y, targetTorsoTwist, 12, dt);
    }

    let headTargetX = pitch * 0.55;
    let headTargetY = 0;

    // Articulated upper arms & elbows per behavioral state
    if (mode === 'studio_mic') {
      // Spitting bars inside the Grape St. vocal booth: 142 BPM head nod + expressive mic hand + double cup in left!
      const p = opts.chillPhase ?? this.breatheTime;
      const beat = Math.sin(p * 7.4);
      const gesture = Math.sin(p * 3.7) * 0.22;
      rig.torsoPivot.rotation.x = THREE.MathUtils.damp(rig.torsoPivot.rotation.x, -0.06 + beat * 0.055, 14, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0.92 + gesture, 12, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, 1.05 + Math.cos(p * 5.2) * 0.24, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.58 + beat * 0.06, 12, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.16, 12, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, 1.08, 12, dt);
      headTargetX = -0.08 + beat * 0.14;
      headTargetY = Math.sin(p * 1.9) * 0.12;
    } else if (mode === 'chill') {
      // Smooth periodic smoking blunt & sipping double-cup lean cycle!
      const cycleT = (opts.chillPhase ?? this.breatheTime) % 9.0;
      const hasSmoke = habit === 'smoke' || habit === 'both';
      const hasLean = habit === 'lean' || habit === 'both';

      // Blunt puff curve (0.8s -> 2.9s) + relaxed lean-back exhale (3.0s -> 4.3s)
      let puffT = 0;
      let exhaleT = 0;
      if (hasSmoke && cycleT >= 0.8 && cycleT <= 2.9) {
        puffT = Math.sin(((cycleT - 0.8) / 2.1) * Math.PI);
      } else if (hasSmoke && cycleT > 2.9 && cycleT <= 4.3) {
        exhaleT = Math.sin(((cycleT - 2.9) / 1.4) * Math.PI);
      }
      if (rig.bluntEmberMat) {
        rig.bluntEmberMat.emissiveIntensity = 0.95 + puffT * 2.1;
      }

      // Lean double-cup sip curve (4.8s -> 7.2s when both, or 1.4s -> 3.8s when lean-only)
      let sipT = 0;
      const sipStart = hasSmoke ? 4.8 : 1.4;
      if (hasLean && cycleT >= sipStart && cycleT <= sipStart + 2.4) {
        sipT = Math.sin(((cycleT - sipStart) / 2.4) * Math.PI);
      }

      const swingArm = !seated && moving ? Math.sin(walkPhase) * 0.34 : 0;
      // Right arm: holds blunt & brings smoothly up to lips on puffT
      const rArmBase = hasSmoke ? (seated ? 0.44 : 0.36 - swingArm * 0.35) : seated ? 0.32 : -swingArm;
      const rElbowBase = hasSmoke ? (seated ? 0.72 : 0.62) : seated ? 0.56 : 0.24;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmBase + puffT * 0.88, 10, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, rElbowBase + puffT * 1.12, 10, dt);

      // Left arm: cradles double-cup lean upright & tilts up to mouth on sipT
      const lArmBase = hasLean ? (seated ? 0.52 : 0.48 + swingArm * 0.22) : seated ? 0.32 : swingArm;
      const lArmZBase = hasLean ? -0.18 - sipT * 0.2 : 0.08;
      const lElbowBase = hasLean ? (seated ? 0.88 : 0.84) : seated ? 0.54 : 0.24;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmBase + sipT * 0.76, 10, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZBase, 10, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, lElbowBase + sipT * 0.82, 10, dt);

      // Subtle head tilt back while exhaling smoke or taking a sip of lean, plus relaxed look-around
      headTargetX = exhaleT * 0.22 + sipT * 0.18 - puffT * 0.06 + breathe * 0.025;
      headTargetY = Math.sin((opts.chillPhase ?? this.breatheTime) * 0.55) * 0.18 * (1 - Math.max(puffT, sipT));
    } else if (mode === 'taunt') {
      const wave = Math.sin((opts.tauntTimer ?? 0) * 14) * 0.24;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, Math.PI * 0.84 + wave, 14, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, Math.PI * 0.84 - wave, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.28, 12, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, 0.55, 14, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, 0.55, 14, dt);
    } else if (mode === 'panic') {
      const flail = Math.sin(walkPhase * 1.2) * 0.22;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, Math.PI * 0.82 + flail, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, Math.PI * 0.82 - flail, 12, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.22, 10, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, 0.72, 12, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, 0.72, 12, dt);
    } else if (mode === 'holstered') {
      const armSwing = sprinting ? 0.85 : 0.56;
      const swingL = moving ? Math.sin(walkPhase) * (sprinting ? 0.76 : 0.48) : 0;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -swingL * armSwing, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, swingL * armSwing, 12, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.04, 12, dt);
      const rBend = sprinting ? 1.05 : 0.18 + Math.max(0, -swingL) * 0.32;
      const lBend = sprinting ? 1.05 : 0.18 + Math.max(0, swingL) * 0.32;
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, rBend, 12, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, lBend, 12, dt);
    } else if (mode === 'reloading') {
      const reloadOsc = Math.sin(this.breatheTime * 8) * 0.16;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, Math.PI * 0.32, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, Math.PI * 0.42 + reloadOsc, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, -0.38, 12, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, 0.48, 12, dt);
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, 0.88 + reloadOsc, 14, dt);
    } else {
      // Per-weapon tactical armed stance with subtle breathing sway & recoil kick
      const recoil = opts.recoilKick ?? 0;
      const pose = rig.weaponRig.tpsArmPose;
      const aimR = pose.rightArmX + pitch * 0.72 + recoil * 0.9 + breathe * 0.012;
      const aimL = pose.leftArmX + pitch * 0.55 + recoil * 0.5;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, aimR, 18, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, aimL, 16, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, pose.leftArmZ, 14, dt);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(
        rig.rightElbow.rotation.x,
        pose.rightElbowX + recoil * 0.65,
        18,
        dt
      );
      rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, pose.leftElbowX, 16, dt);
    }

    rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headTargetX, 14, dt);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headTargetY, 10, dt);
  }

  private syncVehicleLights(car: DriveableVehicle, braking: boolean): void {
    const rig = car.rig;
    if (!rig) return;
    rig.headlightMat.color.setHex(car.headlightsOn ? 0xfff6dc : 0x3b404c);
    for (const halo of rig.headlightHalos) {
      halo.visible = car.headlightsOn;
    }
    rig.brakeLightMat.color.setHex(braking ? 0xff2b3d : car.headlightsOn ? 0xc81e2b : 0x6b121b);
    for (const halo of rig.taillightHalos) {
      halo.visible = car.headlightsOn || braking;
      (halo.material as THREE.SpriteMaterial).opacity = braking ? 0.56 : 0.22;
    }
  }

  private triggerHornReaction(): void {
    if (!this.drivingVehicle) return;
    const vx = this.drivingVehicle.x;
    const vz = this.drivingVehicle.z;
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (!npc.alive || !npc.isCivilian) continue;
      const dSq = (npc.x - vx) ** 2 + (npc.z - vz) ** 2;
      if (dSq < 15 * 15) {
        npc.panicTimer = Math.max(npc.panicTimer, 4.5);
      }
    }
  }

  private enterOrCarjackVehicle(car: DriveableVehicle): void {
    if (this.inPrison || this.drivingVehicle) return;
    const isTruck = car.style === 'pickup' || car.style === 'box_truck';
    const wasOccupied = car.mode === 'traffic' && car.driverMesh !== null;
    const wasApd = car.style === 'apd_cruiser' && !car.everDrivenByPlayer;

    // Remove previous seated AI driver mesh if carjacking
    if (car.driverMesh) {
      car.driverMesh.parent?.remove(car.driverMesh);
      car.driverMesh = null;
    }

    // Eject a panicking fleeing citizen onto the asphalt right beside the driver door!
    if (wasOccupied) {
      this.sound.playCarHorn(isTruck);
      const leftX = -Math.cos(car.yaw);
      const leftZ = Math.sin(car.yaw);
      const eject = this.resolveHorizontalCollisions(
        car.x + leftX * 2.15,
        car.z + leftZ * 2.15,
        0.48,
        1.75
      );
      // Repurpose the farthest calm civilian NPC so they visibly sprint away screaming
      let victim: NpcActor | null = null;
      let maxDistSq = -1;
      for (const npc of this.npcs) {
        if (!npc.alive || !npc.isCivilian) continue;
        const dSq = (npc.x - car.x) ** 2 + (npc.z - car.z) ** 2;
        if (dSq > maxDistSq) {
          maxDistSq = dSq;
          victim = npc;
        }
      }
      if (victim) {
        victim.x = eject.x;
        victim.z = eject.z;
        victim.yaw = Math.atan2(-leftX, -leftZ);
        victim.panicTimer = 20;
        victim.rig.root.position.set(victim.x, 0, victim.z);
        victim.rig.root.rotation.set(0, victim.yaw, 0);
        const lines = isTruck
          ? [
              `Ay! He just pulled me out my ${car.name}!! Somebody call APD!`,
              `Yo! That's my work truck! Get back here!!`,
            ]
          : [
              `Hey!! He just jacked my ${car.name} right on the block!`,
              `Yo somebody call 911! He just stole my whip!!`,
            ];
        this.pushChatter(victim.name, 'civilian', lines[Math.floor(Math.random() * lines.length)]);
      }

      car.isStolen = true;
      this.crimesCarjackings++;
      this.playerRep += 6;

      // Realistic witness & APD line-of-sight heat escalation
      const apdSaw = this.npcs.some(
        (n) =>
          n.isApd &&
          n.alive &&
          (n.x - car.x) ** 2 + (n.z - car.z) ** 2 < 46 * 46 &&
          this.hasLineOfSight(n.x, 1.5, n.z, car.x, 1.4, car.z)
      );
      if (apdSaw) {
        this.addWantedHeat(18);
        this.lastKnownPlayerX = car.x;
        this.lastKnownPlayerZ = car.z;
        this.policeStatus = 'pursuit';
        this.policeSightTimer = 8;
        this.triggerApdDispatch();
        this.showBanner(`CARJACKED ${car.name.toUpperCase()} · APD WITNESSED!`);
      } else {
        this.pending911Timer = Math.max(this.pending911Timer, 4.4);
        this.pending911Heat = Math.max(this.pending911Heat, this.wearingMask ? 8 : 13);
        this.pending911X = car.x;
        this.pending911Z = car.z;
        this.showBanner(`CARJACKED ${car.name.toUpperCase()} · CITIZEN CALLING 911`);
      }
    } else if (wasApd) {
      car.isStolen = true;
      this.crimesCarjackings++;
      this.addWantedHeat(16);
      this.lastKnownPlayerX = car.x;
      this.lastKnownPlayerZ = car.z;
      this.triggerApdDispatch();
      this.showBanner('STOLE APD INTERCEPTOR · [Q] SIRENS · [F] EXIT');
    } else {
      this.showBanner(`DRIVING ${car.name.toUpperCase()} · [F] EXIT · [SPACE] DRIFT · [V] CAM`);
    }

    // Seat player's gang avatar inside the cabin behind the steering wheel
    const playerDriver = buildVehicleDriver(this.playerGang, 0, car.style);
    (car.rig?.bodyTiltGroup ?? car.group).add(playerDriver);
    car.driverMesh = playerDriver;
    car.driverFaction = this.playerGang;
    car.mode = 'player';
    car.everDrivenByPlayer = true;
    car.headlightsOn = true;
    car.curSpeed = Math.min(car.curSpeed, 3.5);
    this.syncVehicleLights(car, false);

    // Clean up on-foot state & engage vehicle controls
    this.isFiring = false;
    this.isAds = false;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeEmote = 'none';
    this.emoteTimer = 0;
    this.vaultTimer = 0;
    this.nearStore = null;
    this.nearbyRpPrompt = null;
    this.drivingVehicle = car;
    this.lastPlayerVehicleId = car.id;
    this.playerX = car.x;
    this.playerY = 0;
    this.playerZ = car.z;
    this.playerYaw = car.yaw;
    this.vehicleCamYawOffset = 0;
    this.vehicleCamPitch = this.perspective === 'fps' ? 0.02 : 0.22;
    this.vehicleCamLookIdle = 2;
    this.vehicleCamInit = false;

    this.sound.playCarDoor(true);
    this.sound.startVehicleEngine(isTruck);
    if (this.carRadioStationIdx > 0) {
      this.sound.setCarRadioStation(this.carRadioStationIdx, true);
      this.radioToast = CAR_RADIO_STATIONS[this.carRadioStationIdx];
      this.radioToastTimer = 2.2;
    }
    this.syncWeaponVisibility();
    this.emitHud();
  }

  private exitCurrentVehicle(silent = false): void {
    const car = this.drivingVehicle;
    if (!car) return;

    this.sound.stopVehicleEngine();
    this.sound.stopCarRadio();
    this.radioToast = null;
    this.radioToastTimer = 0;
    if (!silent) this.sound.playCarDoor(false);

    if (car.driverMesh) {
      car.driverMesh.parent?.remove(car.driverMesh);
      car.driverMesh = null;
    }
    car.driverFaction = null;
    car.mode = 'parked';
    car.sirenOn = false;
    car.headlightsOn = false;
    this.syncVehicleLights(car, false);

    // Find clear driver-side exit position (try left door -> right door -> rear)
    const leftX = -Math.cos(car.yaw);
    const leftZ = Math.sin(car.yaw);
    const fwdX = -Math.sin(car.yaw);
    const fwdZ = -Math.cos(car.yaw);
    const halfW = (car.rig?.width ?? 2.2) * 0.5 + 0.92;
    const halfL = (car.rig?.length ?? 5.0) * 0.5 + 0.9;
    const candidates: [number, number][] = [
      [car.x + leftX * halfW, car.z + leftZ * halfW],
      [car.x - leftX * halfW, car.z - leftZ * halfW],
      [car.x - fwdX * halfL, car.z - fwdZ * halfL],
      [car.x + fwdX * halfL, car.z + fwdZ * halfL],
    ];
    let exitPos = this.resolveHorizontalCollisions(candidates[0][0], candidates[0][1], 0.48, 1.75);
    for (const [cx, cz] of candidates) {
      const test = this.resolveHorizontalCollisions(cx, cz, 0.48, 1.75);
      if (Math.hypot(test.x - cx, test.z - cz) < 0.25) {
        exitPos = test;
        break;
      }
    }

    this.drivingVehicle = null;
    this.playerX = exitPos.x;
    this.playerY = 0;
    this.playerZ = exitPos.z;
    this.playerVelY = 0;
    this.playerOnGround = true;
    this.playerYaw = car.yaw;
    this.playerPitch = 0;

    this.syncWeaponVisibility();
    if (!silent) {
      this.emitHud();
    }
  }

  private updatePlayerDriving(dt: number): void {
    const car = this.drivingVehicle;
    if (!car) return;

    const throttleIn =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const steerIn =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const handbrake = this.keys.has('Space');

    const isBraking =
      handbrake ||
      (throttleIn < 0 && car.curSpeed > 0.8) ||
      (throttleIn > 0 && car.curSpeed < -0.8);

    // Longitudinal acceleration, braking, coasting drag & handbrake
    if (handbrake) {
      const hbDecel = car.brakeDecel * 0.92;
      if (Math.abs(car.curSpeed) <= hbDecel * dt) car.curSpeed = 0;
      else car.curSpeed -= Math.sign(car.curSpeed) * hbDecel * dt;
    } else if (throttleIn > 0) {
      if (car.curSpeed < -0.5) {
        car.curSpeed = Math.min(0, car.curSpeed + car.brakeDecel * dt);
      } else {
        const speedFrac = Math.max(0, car.curSpeed / car.maxSpeed);
        const torqueCurve = 1.0 - speedFrac * 0.42;
        car.curSpeed = Math.min(car.maxSpeed, car.curSpeed + car.accel * torqueCurve * dt);
      }
    } else if (throttleIn < 0) {
      if (car.curSpeed > 0.5) {
        car.curSpeed = Math.max(0, car.curSpeed - car.brakeDecel * dt);
      } else {
        car.curSpeed = Math.max(-car.reverseSpeed, car.curSpeed - car.accel * 0.62 * dt);
      }
    } else {
      // Natural rolling + aero drag
      const drag = 4.6 + Math.abs(car.curSpeed) * 0.16;
      if (Math.abs(car.curSpeed) <= drag * dt) car.curSpeed = 0;
      else car.curSpeed -= Math.sign(car.curSpeed) * drag * dt;
    }

    // Speed-sensitive steering (crisp at city speeds, steady at high speeds, snappy tail-out on handbrake drift)
    const speedRatio = Math.min(1, Math.abs(car.curSpeed) / car.maxSpeed);
    const maxSteer = THREE.MathUtils.lerp(0.46, 0.24, speedRatio);
    const targetSteer = steerIn * maxSteer;
    car.steerAngle = THREE.MathUtils.damp(car.steerAngle, targetSteer, steerIn !== 0 ? 10 : 12, dt);

    const driftTurnBoost = handbrake && Math.abs(car.curSpeed) > 6.5 ? 1.48 : 1.0;
    const minTurnSpeed = Math.min(1, Math.abs(car.curSpeed) / 3.8);
    const turnDir = car.curSpeed >= -0.05 ? 1 : -1;
    const yawRate = car.steerAngle * car.turnRate * 2.15 * minTurnSpeed * driftTurnBoost * turnDir;
    car.yaw += yawRate * dt;

    // Advance vehicle along forward axis (-Z in local model space)
    const fwdX = -Math.sin(car.yaw);
    const fwdZ = -Math.cos(car.yaw);
    const wantX = car.x + fwdX * car.curSpeed * dt;
    const wantZ = car.z + fwdZ * car.curSpeed * dt;

    // Resolve static city building/fence/world collisions
    const resolved = this.resolveHorizontalCollisions(wantX, wantZ, car.collisionRadius, 2.4, false);
    const penDist = Math.hypot(resolved.x - wantX, resolved.z - wantZ);
    car.x = resolved.x;
    car.z = resolved.z;

    if (penDist > 0.04) {
      const impactSpeed = Math.abs(car.curSpeed);
      if (impactSpeed > 4.5 && car.crashCooldown <= 0) {
        car.crashCooldown = 0.32;
        const intensity = Math.min(1, impactSpeed / 22);
        this.sound.playVehicleCrash(intensity);
        this.cameraShake = Math.max(this.cameraShake, 0.09 * intensity);
        car.hp = Math.max(25, car.hp - Math.round(impactSpeed * 0.9));
        const halfL = (car.rig?.length ?? 5.0) * 0.5;
        const sign = car.curSpeed >= 0 ? 1 : -1;
        this.spawnSparks(
          _v1.set(car.x + fwdX * halfL * sign, 0.65, car.z + fwdZ * halfL * sign),
          0xfbbf24,
          10
        );
      }
      // Slide / bounce off wall smoothly instead of dead-stopping awkwardly
      car.curSpeed *= impactSpeed > 9 ? -0.22 : 0.42;
    }

    // Vehicle-to-vehicle bump separation against other traffic & police cruisers
    for (let i = 0; i < this.ambientTraffic.length; i++) {
      const other = this.ambientTraffic[i];
      if (other === car) continue;
      const dx = car.x - other.x;
      const dz = car.z - other.z;
      const minSep = car.collisionRadius + other.collisionRadius;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.001 && dSq < minSep * minSep) {
        const d = Math.sqrt(dSq);
        const push = (minSep - d) * 0.65;
        const nx = dx / d;
        const nz = dz / d;
        car.x += nx * push;
        car.z += nz * push;
        if (Math.abs(car.curSpeed) > 5.5 && car.crashCooldown <= 0) {
          car.crashCooldown = 0.35;
          this.sound.playVehicleCrash(Math.min(1, Math.abs(car.curSpeed) / 20));
          this.cameraShake = Math.max(this.cameraShake, 0.07);
          this.spawnSparks(_v1.set(car.x - nx * car.collisionRadius, 0.7, car.z - nz * car.collisionRadius), 0xfbbf24, 8);
          car.curSpeed *= 0.48;
          other.curSpeed = 0;
          other.hornCooldown = 2.0;
          this.sound.playCarHorn(other.style === 'pickup' || other.style === 'box_truck');
        }
      }
    }

    // Pedestrian / Rival / Cop vehicle-impact physics when moving fast
    if (Math.abs(car.curSpeed) > 5.2 && car.ramCooldown <= 0) {
      const impactRad = car.collisionRadius + 0.58;
      const impactRadSq = impactRad * impactRad;
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        if (!npc.alive) continue;
        const dx = npc.x - car.x;
        const dz = npc.z - car.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < impactRadSq) {
          const d = Math.sqrt(dSq) || 1;
          const pushX = dx / d;
          const pushZ = dz / d;
          const knocked = this.resolveHorizontalCollisions(
            npc.x + pushX * 2.2,
            npc.z + pushZ * 2.2,
            0.46,
            1.75
          );
          npc.x = knocked.x;
          npc.z = knocked.z;
          npc.rig.root.position.set(npc.x, 0, npc.z);
          const dmg = Math.round(Math.abs(car.curSpeed) * 4.8);
          const killed = this.damageNpc(
            npc,
            dmg,
            'YOU',
            this.playerGang,
            car.name,
            false,
            false,
            _v1.set(npc.x, 1.0, npc.z),
            car.x,
            car.z
          );
          this.sound.playVehicleCrash(0.45);
          this.cameraShake = Math.max(this.cameraShake, 0.06);
          this.hitmarkerType = killed ? 'kill' : 'body';
          this.hitmarkerTimer = 0.24;
          car.curSpeed *= 0.86;
          car.ramCooldown = 0.14;
          break;
        }
      }
    }

    // Apply transform & sync player coordinates for minimap, territories, pickups & police pursuit
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.yaw;
    this.playerX = car.x;
    this.playerY = 0;
    this.playerZ = car.z;
    this.playerYaw = car.yaw;

    // Wheel spin, front steering angle, steering wheel turn, suspension squat/roll, brake lights & sirens!
    const rig = car.rig;
    const driftIntensity =
      (handbrake && Math.abs(car.curSpeed) > 6.5 ? 0.95 : 0) +
      (Math.abs(steerIn) > 0 && speedRatio > 0.62 ? 0.45 : 0);

    if (rig) {
      car.wheelSpin -= (car.curSpeed * dt) / rig.wheelRadius;
      for (const wg of rig.wheelSpinGroups) wg.rotation.x = car.wheelSpin;
      for (const fp of rig.frontWheelPivots) fp.rotation.y = car.steerAngle;
      rig.steerWheel.rotation.z = car.steerAngle * 2.4;

      const targetPitch = isBraking
        ? -0.032 * Math.min(1, Math.abs(car.curSpeed) / 10)
        : throttleIn > 0
        ? 0.024 * (1 - speedRatio * 0.45)
        : 0;
      const targetRoll = -car.steerAngle * speedRatio * (handbrake ? 0.18 : 0.12);
      car.pitchTilt = THREE.MathUtils.damp(car.pitchTilt, targetPitch, 9.5, dt);
      car.rollTilt = THREE.MathUtils.damp(car.rollTilt, targetRoll, 9.5, dt);
      rig.bodyTiltGroup.rotation.x = car.pitchTilt;
      rig.bodyTiltGroup.rotation.z = car.rollTilt;
      this.syncVehicleLights(car, isBraking);
    }

    // APD stolen cruiser lightbar animation
    if (car.style === 'apd_cruiser') {
      const lightbar = car.group.userData.apdLightbar as
        | {
            redMat: THREE.MeshBasicMaterial;
            blueMat: THREE.MeshBasicMaterial;
            strobeRed: THREE.Sprite | null;
            strobeBlue: THREE.Sprite | null;
          }
        | undefined;
      if (lightbar) {
        const flip = Math.floor(performance.now() * 0.0095) % 2 === 0;
        if (car.sirenOn) {
          lightbar.redMat.color.setHex(flip ? 0xff2233 : 0x551118);
          lightbar.blueMat.color.setHex(flip ? 0x162b5c : 0x3b82f6);
          if (lightbar.strobeRed) (lightbar.strobeRed.material as THREE.SpriteMaterial).opacity = flip ? 0.72 : 0;
          if (lightbar.strobeBlue) (lightbar.strobeBlue.material as THREE.SpriteMaterial).opacity = flip ? 0 : 0.72;
        } else {
          lightbar.redMat.color.setHex(0x6b141d);
          lightbar.blueMat.color.setHex(0x162b5c);
          if (lightbar.strobeRed) (lightbar.strobeRed.material as THREE.SpriteMaterial).opacity = 0;
          if (lightbar.strobeBlue) (lightbar.strobeBlue.material as THREE.SpriteMaterial).opacity = 0;
        }
      }
    }

    // Rear tire drift smoke puffs
    if (driftIntensity > 0.55 && Math.abs(car.curSpeed) > 6.0) {
      car.driftSmokeTimer -= dt;
      if (car.driftSmokeTimer <= 0) {
        car.driftSmokeTimer = 0.055;
        const rearDist = (rig?.length ?? 5.0) * 0.34;
        const halfW = (rig?.width ?? 2.1) * 0.44;
        const rightX = Math.cos(car.yaw);
        const rightZ = -Math.sin(car.yaw);
        for (const sx of [-1, 1]) {
          this.spawnSmokePuff(
            _v1.set(
              car.x - fwdX * rearDist + rightX * halfW * sx,
              0.24,
              car.z - fwdZ * rearDist + rightZ * halfW * sx
            ),
            0.34,
            1.45,
            0.65,
            0xcbd5e1,
            (Math.random() - 0.5) * 0.7,
            0.65,
            (Math.random() - 0.5) * 0.7,
            1.6,
            0.34
          );
        }
      }
    }

    // Update continuous engine RPM & tire screech audio
    this.sound.updateVehicleEngine(speedRatio, throttleIn, driftIntensity);
    this.playerStamina = Math.min(100, this.playerStamina + 16 * dt);
  }

  private updatePlayerMovement(dt: number): void {
    if (this.drivingVehicle) {
      this.updatePlayerDriving(dt);
      return;
    }
    const isCrouching = this.keys.has('KeyC') || this.keys.has('ControlLeft');
    if (this.playerFiredRecently > 0) this.playerFiredRecently = Math.max(0, this.playerFiredRecently - dt);
    if (this.bushRustleCooldown > 0) this.bushRustleCooldown = Math.max(0, this.bushRustleCooldown - dt);

    const spec = WEAPONS[this.currentWeapon];

    let moveF = 0;
    let moveR = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

    const moving = moveF !== 0 || moveR !== 0;
    const wantSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      !this.isAds &&
      !isCrouching &&
      moveF > 0 &&
      this.playerStamina > 4 &&
      this.vaultTimer <= 0;

    // Stamina drain while sprinting (Adrenaline grants unlimited sprint stamina; Energy & Workout boost regen!)
    if (wantSprint && moving) {
      if (this.adrenalineTimer <= 0) {
        this.playerStamina = Math.max(0, this.playerStamina - (this.workoutBuffTimer > 0 ? 11 : 15) * dt);
      }
    } else if (this.vaultTimer <= 0) {
      const regenMult =
        (this.workoutBuffTimer > 0 ? 1.4 : 1.0) * (this.energyDrinkTimer > 0 ? 1.45 : 1.0);
      this.playerStamina = Math.min(100, this.playerStamina + (moving ? 16 : 24) * regenMult * dt);
    }

    // Detect vaultable black wrought-iron picket fence directly ahead of player (street mode only)
    let foundFence = false;
    if (!this.inPrison) {
      const probeFwdX = -Math.sin(this.playerYaw);
      const probeFwdZ = -Math.cos(this.playerYaw);
      const colliders = this.map.colliders;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (!b.vaultable) continue;
        // Check two probe points ahead (0.85m and 1.55m) for responsive fence vault detection
        for (let stepD = 0.85; stepD <= 1.65; stepD += 0.75) {
          const px = this.playerX + probeFwdX * stepD;
          const pz = this.playerZ + probeFwdZ * stepD;
          if (px + 0.52 > b.minX && px - 0.52 < b.maxX && pz + 0.52 > b.minZ && pz - 0.52 < b.maxZ) {
            foundFence = true;
            break;
          }
        }
        if (foundFence) break;
      }
    }
    this.nearFenceVault = foundFence;

    // Active Tactical Fence Dive-Vault or Combat Dive-Roll
    let activeVaultAnim = 0;
    if (this.vaultTimer > 0 && !this.inPrison) {
      this.vaultTimer = Math.max(0, this.vaultTimer - dt);
      const t = 1 - this.vaultTimer / Math.max(0.01, this.vaultDuration);
      const lungeSpeed = this.isFenceVault ? 8.3 : 7.8;
      const res = this.resolveHorizontalCollisions(
        this.playerX + this.vaultDirX * lungeSpeed * dt,
        this.playerZ + this.vaultDirZ * lungeSpeed * dt,
        0.46,
        this.playerY + 1.7,
        this.isFenceVault
      );
      this.playerX = res.x;
      this.playerZ = res.z;
      this.playerY = Math.sin(t * Math.PI) * (this.isFenceVault ? 1.38 : 0.44);
      activeVaultAnim = this.isFenceVault
        ? Math.sin(t * Math.PI) * 1.18
        : t * Math.PI * 2;
      if (this.vaultTimer <= 0) {
        this.playerY = 0;
        this.playerOnGround = true;
        this.isFenceVault = false;
        this.landingDip = -0.18;
      }
    } else {
      let speed = this.inPrison ? 5.9 : 6.2 * (this.holstered ? 1.08 : spec.moveSpeedMult);
      if (wantSprint) speed *= this.adrenalineTimer > 0 ? 1.44 * 1.22 : 1.44;
      else if (isCrouching) speed *= 0.58;
      else if (this.isAds && !this.inPrison) speed *= 0.66;

      if (moving) {
        const len = Math.hypot(moveF, moveR);
        moveF /= len;
        moveR /= len;

        const forwardX = -Math.sin(this.playerYaw);
        const forwardZ = -Math.cos(this.playerYaw);
        const rightX = Math.cos(this.playerYaw);
        const rightZ = -Math.sin(this.playerYaw);

        const dx = (forwardX * moveF + rightX * moveR) * speed * dt;
        const dz = (forwardZ * moveF + rightZ * moveR) * speed * dt;

        const res = this.resolveHorizontalCollisions(
          this.playerX + dx,
          this.playerZ + dz,
          this.inPrison ? 0.4 : 0.48,
          this.playerY + 1.7,
          false,
          this.playerY
        );
        this.playerX = res.x;
        this.playerZ = res.z;

        this.playerWalkPhase += dt * (wantSprint ? 13 : 8.5);
        this.playerFootstepAccum += dt * (wantSprint ? 2.8 : 1.9);
        if (this.playerOnGround && this.playerFootstepAccum >= 1) {
          this.playerFootstepAccum = 0;
          this.sound.playFootstep(wantSprint);
        }

        // Slight movement bloom
        this.bloom = Math.min(0.055, this.bloom + dt * (wantSprint ? 0.04 : 0.015));
      }

      // Ground elevation (2-floor stairs & catwalks in prison, flat Y=0 in city)
      const groundY = this.inPrison
        ? getPrisonFloorHeight(this.prison.surfaces, this.playerX, this.playerZ, this.playerY)
        : 0;

      // Jump & gravity with weighty landing suspension dip
      const wasInAir = !this.playerOnGround;
      if (this.playerOnGround) {
        if (this.inPrison && groundY < this.playerY - 0.85) {
          // Stepped off upper tier edge -> fall cleanly down to Floor 1
          this.playerOnGround = false;
          this.playerVelY = 0;
        } else {
          this.playerY = THREE.MathUtils.damp(this.playerY, groundY, 26, dt);
        }
      }
      if (!this.playerOnGround) {
        this.playerVelY -= 17.5 * dt;
        this.playerY += this.playerVelY * dt;
        if (this.playerY <= groundY) {
          this.playerY = groundY;
          this.playerVelY = 0;
          this.playerOnGround = true;
          if (wasInAir) {
            this.landingDip = -0.16;
            this.sound.playFootstep(true);
          }
        }
      }
    }
    this.landingDip = THREE.MathUtils.damp(this.landingDip, 0, 14, dt);

    // Check Bush Concealment zones behind fences & between houses (street mode only)
    let inBushNow = false;
    if (!this.inPrison) {
      const bushes = this.map.bushZones;
      for (let i = 0; i < bushes.length; i++) {
        const bz = bushes[i];
        const dx = this.playerX - bz.x;
        const dz = this.playerZ - bz.z;
        const r = bz.r + 0.35;
        if (dx * dx + dz * dz <= r * r) {
          inBushNow = true;
          break;
        }
      }
      if (inBushNow && ((!this.playerInBush || moving) && this.bushRustleCooldown <= 0)) {
        this.sound.playBushRustle();
        this.bushRustleCooldown = 0.58;
      }
    }
    this.playerInBush = inBushNow;

    // Subtle cinematic strafe roll for responsive movement weight
    const targetRoll = -moveR * (this.isAds ? 0.006 : 0.018);
    this.camRollSmooth = THREE.MathUtils.damp(this.camRollSmooth, targetRoll, 11, dt);

    // Animate 3rd-person player character (orange jumpsuit inmate in prison, street drip in city)
    const activeRig = this.inPrison ? this.playerInmateRig : this.playerRig;
    if (activeRig) {
      activeRig.root.position.set(this.playerX, this.playerY, this.playerZ);
      activeRig.root.rotation.y = this.playerYaw;
      this.animateCharacterRig(activeRig, {
        dt,
        walkPhase: this.playerWalkPhase,
        moving,
        sprinting: wantSprint,
        crouching: isCrouching,
        pitch: this.playerPitch,
        mode: this.inPrison
          ? this.meleeSwingTimer > 0
            ? 'armed'
            : 'holstered'
          : this.tauntTimer > 0
          ? 'taunt'
          : this.holstered
          ? 'holstered'
          : this.reloading
          ? 'reloading'
          : 'armed',
        tauntTimer: this.tauntTimer,
        recoilKick: this.inPrison ? (this.meleeSwingTimer > 0 ? 0.45 : 0) : this.weaponKickRotX,
        breatheOffset: 0,
      });

      // Pronounced punch / shank lunge animation on TPS orange-jumpsuit player rig
      if (this.inPrison && this.meleeSwingTimer > 0) {
        const swingArc = Math.sin((this.meleeSwingTimer / 0.24) * Math.PI);
        if (this.prisonWeapon === 'shank' || !this.meleeSwingLeft) {
          activeRig.rightArm.rotation.x = 1.48 * swingArc;
          activeRig.rightElbow.rotation.x = 0.28;
          activeRig.torsoPivot.rotation.y = 0.35 * swingArc;
        } else {
          activeRig.leftArm.rotation.x = 1.48 * swingArc;
          activeRig.leftElbow.rotation.x = 0.28;
          activeRig.torsoPivot.rotation.y = -0.35 * swingArc;
        }
      }

      // Animate Upgraded 3D Roleplay Emotes & Per-Gang Signature Signs on third-person player rig
      if (this.activeEmote !== 'none') {
        this.applyEmoteRigPose(activeRig, this.playerGang, this.activeEmote, this.emoteElapsed, dt);
      } else {
        activeRig.applyHandPose?.(this.inPrison ? 'fist' : 'relaxed');
        if (activeRig.leftHand) {
          activeRig.leftHand.rotation.x = THREE.MathUtils.damp(activeRig.leftHand.rotation.x, 0, 14, dt);
          activeRig.leftHand.rotation.y = THREE.MathUtils.damp(activeRig.leftHand.rotation.y, 0, 14, dt);
          activeRig.leftHand.rotation.z = THREE.MathUtils.damp(activeRig.leftHand.rotation.z, 0, 14, dt);
        }
        if (activeRig.rightHand) {
          activeRig.rightHand.rotation.x = THREE.MathUtils.damp(activeRig.rightHand.rotation.x, 0, 14, dt);
          activeRig.rightHand.rotation.y = THREE.MathUtils.damp(activeRig.rightHand.rotation.y, 0, 14, dt);
          activeRig.rightHand.rotation.z = THREE.MathUtils.damp(activeRig.rightHand.rotation.z, 0, 14, dt);
        }
        activeRig.leftArm.rotation.y = THREE.MathUtils.damp(activeRig.leftArm.rotation.y, 0, 14, dt);
        activeRig.rightArm.rotation.y = THREE.MathUtils.damp(activeRig.rightArm.rotation.y, 0, 14, dt);
        activeRig.rightArm.rotation.z = THREE.MathUtils.damp(activeRig.rightArm.rotation.z, 0, 14, dt);
        activeRig.torsoPivot.rotation.z = THREE.MathUtils.damp(activeRig.torsoPivot.rotation.z, 0, 14, dt);
        activeRig.headGroup.rotation.y = THREE.MathUtils.damp(activeRig.headGroup.rotation.y, 0, 14, dt);
        activeRig.headGroup.rotation.z = THREE.MathUtils.damp(activeRig.headGroup.rotation.z, 0, 14, dt);
        activeRig.leftLeg.rotation.z = THREE.MathUtils.damp(activeRig.leftLeg.rotation.z, 0, 14, dt);
        activeRig.rightLeg.rotation.z = THREE.MathUtils.damp(activeRig.rightLeg.rotation.z, 0, 14, dt);
      }

      if (this.vaultTimer > 0 && !this.inPrison) {
        activeRig.bodyGroup.rotation.x = activeVaultAnim;
      } else if (this.activeEmote !== 'pushups') {
        activeRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
          activeRig.bodyGroup.rotation.x,
          0,
          14,
          dt
        );
      }
    }

    // Keep directional sun shadow frustum snapped to 1m texel grid & centered around player
    if (this.sunLight.castShadow) {
      const snapX = Math.round(this.playerX);
      const snapZ = Math.round(this.playerZ);
      if (snapX !== this.lastShadowSnapX || snapZ !== this.lastShadowSnapZ) {
        this.lastShadowSnapX = snapX;
        this.lastShadowSnapZ = snapZ;
        const sunOffX = this.timeOfDay === 'midnight' ? 45 : this.timeOfDay === 'dusk' ? -76 : -52;
        const sunOffY = this.timeOfDay === 'overcast' ? 88 : this.timeOfDay === 'dusk' ? 32 : 72;
        const sunOffZ = this.timeOfDay === 'midnight' ? -40 : this.timeOfDay === 'dusk' ? 48 : 56;
        this.sunLight.target.position.set(snapX, 0, snapZ);
        this.sunLight.position.set(snapX + sunOffX, sunOffY, snapZ + sunOffZ);
      }
      if (this.graphicsQuality === 'medium' && this.frameCounter % 2 === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
  }

  /**
   * Drives smooth, full-body 3D emote animations and distinct per-gang articulated hand signs
   * for both player rigs (street & prison) and friendly gang homies throwing signs back.
   */
  private applyEmoteRigPose(
    rig: CharacterRig,
    gang: GangId,
    emote: EmoteId,
    t: number,
    dt: number
  ): void {
    const d = (cur: number, target: number, speed = 13) =>
      THREE.MathUtils.damp(cur, target, speed, dt);

    if (emote === 'gang_sign') {
      rig.applyHandPose?.(this.getGangSignPose(gang));

      if (gang === 'westend') {
        // GRAPE STREET CRIPS: Grape C-Claw (Left) + Watts W (Right) w/ West-Coast bounce
        const b = Math.sin(t * 6.4);
        const cross = Math.max(0, Math.sin(t * 3.2));
        rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.85 - Math.abs(b) * 0.045, 14);
        rig.leftLeg.rotation.x = d(rig.leftLeg.rotation.x, 0.1 + Math.abs(b) * 0.08);
        rig.rightLeg.rotation.x = d(rig.rightLeg.rotation.x, -0.06 + Math.abs(b) * 0.06);
        rig.leftKnee.rotation.x = d(rig.leftKnee.rotation.x, -0.18 - Math.abs(b) * 0.14);
        rig.rightKnee.rotation.x = d(rig.rightKnee.rotation.x, -0.14 - Math.abs(b) * 0.12);

        rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.28 + b * 0.24, 16);
        rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.34 + cross * 0.2, 14);
        rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, -0.18 - cross * 0.18, 14);
        rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 1.15 - b * 0.22, 16);
        if (rig.leftHand) {
          rig.leftHand.rotation.set(0.24, 0.72 + b * 0.25, -0.32);
        }

        rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.48 - b * 0.24, 16);
        rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.26, 14);
        rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.14 + cross * 0.16, 14);
        rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.02 + b * 0.18, 16);
        if (rig.rightHand) {
          rig.rightHand.rotation.set(0.28, -0.52 - b * 0.2, 0.24);
        }

        rig.torsoPivot.rotation.x = d(rig.torsoPivot.rotation.x, 0.04);
        rig.torsoPivot.rotation.y = d(rig.torsoPivot.rotation.y, Math.sin(t * 3.2) * 0.18);
        rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, b * 0.085);
        rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, -0.05 + b * 0.08);
        rig.headGroup.rotation.z = d(rig.headGroup.rotation.z, -b * 0.06);
      } else if (gang === 'eastside') {
        // 4TH STREET PIRUS: Double chest thump into high 4-Up (Left) & Piru P-Stack (Right)
        const cycle = t % 1.4;
        const punch = cycle < 0.38 ? 0 : Math.sin(Math.min(1, (cycle - 0.38) / 0.5) * Math.PI * 0.5);
        const thump = cycle < 0.38 ? Math.sin((cycle / 0.38) * Math.PI * 2) * 0.18 : 0;

        rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.87 - (1 - punch) * 0.03, 14);
        rig.leftLeg.rotation.z = d(rig.leftLeg.rotation.z, 0.08);
        rig.rightLeg.rotation.z = d(rig.rightLeg.rotation.z, -0.08);

        rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.5 + punch * 0.44, 18);
        rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.22, 14);
        rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, 0.16, 14);
        rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 0.88 - punch * 0.32, 18);
        if (rig.leftHand) {
          rig.leftHand.rotation.set(0.2, 0.48, -0.22);
        }

        rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.15 + punch * 0.36 + thump, 18);
        rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.34, 14);
        rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.32 - punch * 0.2, 16);
        rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.52 - punch * 0.55 + thump, 18);
        if (rig.rightHand) {
          rig.rightHand.rotation.set(0.22, -0.68, 0.28);
        }

        rig.torsoPivot.rotation.x = d(rig.torsoPivot.rotation.x, 0.07);
        rig.torsoPivot.rotation.y = d(rig.torsoPivot.rotation.y, -0.14 + punch * 0.24);
        rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, -0.05);
        rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, 0.09);
        rig.headGroup.rotation.z = d(rig.headGroup.rotation.z, -0.09);
      } else if (gang === 'edgewood') {
        // ATL SLIME: Left Slatt Horns pumping + Right Wipe-Nose two-finger glide under nose/chin
        const sweep = Math.sin(t * 5.2);
        const pump = Math.sin(t * 7.2);

        rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.86 + Math.sin(t * 3.6) * 0.02, 14);
        rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.62 + pump * 0.22, 16);
        rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.22, 14);
        rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, 0.34, 14);
        rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 0.84 - pump * 0.2, 16);
        if (rig.leftHand) {
          rig.leftHand.rotation.set(0.16, 0.52, -0.2);
        }

        rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.56, 18);
        rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.42 + sweep * 0.36, 18);
        rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.44 - sweep * 0.22, 18);
        rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.68, 18);
        if (rig.rightHand) {
          rig.rightHand.rotation.set(0.14, -1.12, 0.36);
        }

        rig.torsoPivot.rotation.x = d(rig.torsoPivot.rotation.x, 0.11);
        rig.torsoPivot.rotation.y = d(rig.torsoPivot.rotation.y, sweep * 0.12);
        rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, -0.09);
        rig.headGroup.rotation.y = d(rig.headGroup.rotation.y, sweep * 0.16);
        rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, 0.05);
      } else {
        // HOOVER 30S: Chest H-Cross interlock snapping out to 3-Up (Left) & H-Fork (Right)
        const wave = Math.sin(t * 4.4);
        const snap = wave > -0.15 ? 1 : 0;

        rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.87 - snap * 0.055, 16);
        rig.leftKnee.rotation.x = d(rig.leftKnee.rotation.x, -0.14 - snap * 0.18, 16);
        rig.rightKnee.rotation.x = d(rig.rightKnee.rotation.x, -0.14 - snap * 0.18, 16);
        rig.leftLeg.rotation.x = d(rig.leftLeg.rotation.x, 0.08 + snap * 0.1, 16);
        rig.rightLeg.rotation.x = d(rig.rightLeg.rotation.x, 0.08 + snap * 0.1, 16);

        rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.42 + snap * 0.28, 18);
        rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.3 - snap * 0.12, 16);
        rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, -0.46 + snap * 0.68, 18);
        rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 1.44 - snap * 0.48, 18);
        if (rig.leftHand) {
          rig.leftHand.rotation.set(0.24, 0.48, -0.22);
        }

        rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.38 + snap * 0.24, 18);
        rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.3 + snap * 0.12, 16);
        rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.46 - snap * 0.62, 18);
        rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.38 - snap * 0.44, 18);
        if (rig.rightHand) {
          rig.rightHand.rotation.set(0.24, -0.48, 0.22);
        }

        rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, wave * 0.09);
        rig.torsoPivot.rotation.y = d(rig.torsoPivot.rotation.y, Math.cos(t * 4.4) * 0.14);
        rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, -0.07 * snap);
      }
      return;
    }

    if (emote === 'hands_up') {
      rig.applyHandPose?.('open_palm');
      const breathe = Math.sin(t * 3.4) * 0.04;
      rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.85, 12);
      rig.leftLeg.rotation.x = d(rig.leftLeg.rotation.x, 0.1);
      rig.rightLeg.rotation.x = d(rig.rightLeg.rotation.x, 0.1);
      rig.leftKnee.rotation.x = d(rig.leftKnee.rotation.x, -0.2);
      rig.rightKnee.rotation.x = d(rig.rightKnee.rotation.x, -0.2);

      rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 2.66 + breathe, 14);
      rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.12, 14);
      rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, 0.36, 14);
      rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 0.48, 14);

      rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 2.66 - breathe, 14);
      rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.12, 14);
      rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, -0.36, 14);
      rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 0.48, 14);

      if (rig.leftHand) rig.leftHand.rotation.set(0.2, 0.55, 0);
      if (rig.rightHand) rig.rightHand.rotation.set(0.2, -0.55, 0);
      rig.headGroup.rotation.y = d(rig.headGroup.rotation.y, Math.sin(t * 2.1) * 0.36, 10);
      return;
    }

    if (emote === 'flex_cash') {
      rig.applyHandPose?.('cash_hold');
      const fan = Math.sin(t * 6.8);
      rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.88, 12);
      rig.leftLeg.rotation.z = d(rig.leftLeg.rotation.z, 0.08);
      rig.rightLeg.rotation.z = d(rig.rightLeg.rotation.z, -0.06);

      // Left arm lifts across chest rotating Gold Watch outward
      rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.15, 14);
      rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.44, 14);
      rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, -0.26, 14);
      rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 1.42, 14);
      if (rig.leftHand) rig.leftHand.rotation.set(0.16, 0.92, -0.4);

      // Right arm fans the 3D $100 Cash Stack next to the watch
      rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.2 + fan * 0.14, 16);
      rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.32, 14);
      rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.18 + fan * 0.12, 16);
      rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.24 - fan * 0.16, 16);
      if (rig.rightHand) rig.rightHand.rotation.set(0.22 + fan * 0.24, -0.48, 0.26);

      rig.torsoPivot.rotation.x = d(rig.torsoPivot.rotation.x, 0.09);
      rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, -0.08);
      rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, 0.06 + Math.sin(t * 3.4) * 0.07);
      return;
    }

    if (emote === 'chill') {
      // Confident street block crossed-arms lean & rhythm head nod
      rig.applyHandPose?.('relaxed');
      const sway = Math.sin(t * 1.65);
      rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.87, 12);
      rig.leftLeg.rotation.x = d(rig.leftLeg.rotation.x, 0.07);
      rig.rightLeg.rotation.x = d(rig.rightLeg.rotation.x, -0.07);
      rig.leftLeg.rotation.z = d(rig.leftLeg.rotation.z, 0.09);
      rig.rightLeg.rotation.z = d(rig.rightLeg.rotation.z, -0.09);
      rig.leftKnee.rotation.x = d(rig.leftKnee.rotation.x, -0.09);
      rig.rightKnee.rotation.x = d(rig.rightKnee.rotation.x, -0.06);

      rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 0.82, 12);
      rig.leftArm.rotation.y = d(rig.leftArm.rotation.y, 0.42, 12);
      rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, -0.58, 12);
      rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, 1.52, 12);

      rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 0.76, 12);
      rig.rightArm.rotation.y = d(rig.rightArm.rotation.y, -0.42, 12);
      rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, 0.58, 12);
      rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, 1.55, 12);

      rig.torsoPivot.rotation.x = d(rig.torsoPivot.rotation.x, 0.09);
      rig.torsoPivot.rotation.z = d(rig.torsoPivot.rotation.z, sway * 0.065);
      rig.headGroup.rotation.y = d(rig.headGroup.rotation.y, Math.sin(t * 0.95) * 0.26, 8);
      rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, -0.03 + Math.sin(t * 3.3) * 0.055, 10);
      return;
    }

    if (emote === 'pushups') {
      rig.applyHandPose?.('open_palm');
      const rep = 0.5 - 0.5 * Math.cos(t * 1.05 * Math.PI * 2);
      rig.bodyGroup.position.y = d(rig.bodyGroup.position.y, 0.28 + rep * 0.24, 16);
      rig.bodyGroup.rotation.x = d(rig.bodyGroup.rotation.x, 1.46, 12);
      rig.leftLeg.rotation.x = d(rig.leftLeg.rotation.x, -0.05, 14);
      rig.rightLeg.rotation.x = d(rig.rightLeg.rotation.x, -0.05, 14);
      rig.leftKnee.rotation.x = d(rig.leftKnee.rotation.x, -0.04, 14);
      rig.rightKnee.rotation.x = d(rig.rightKnee.rotation.x, -0.04, 14);

      rig.leftArm.rotation.x = d(rig.leftArm.rotation.x, 1.42 + rep * 0.12, 16);
      rig.leftArm.rotation.z = d(rig.leftArm.rotation.z, 0.44 - rep * 0.28, 16);
      rig.leftElbow.rotation.x = d(rig.leftElbow.rotation.x, (1 - rep) * 1.38 + 0.14, 16);

      rig.rightArm.rotation.x = d(rig.rightArm.rotation.x, 1.42 + rep * 0.12, 16);
      rig.rightArm.rotation.z = d(rig.rightArm.rotation.z, -(0.44 - rep * 0.28), 16);
      rig.rightElbow.rotation.x = d(rig.rightElbow.rotation.x, (1 - rep) * 1.38 + 0.14, 16);

      if (rig.leftHand) rig.leftHand.rotation.set(-0.9, 0, 0);
      if (rig.rightHand) rig.rightHand.rotation.set(-0.9, 0, 0);
      rig.headGroup.rotation.x = d(rig.headGroup.rotation.x, -0.68, 12);
    }
  }

  private updatePlayerCombat(dt: number): void {
    const spec = WEAPONS[this.currentWeapon];

    // Decay bloom, recoil, kick, camera shake
    this.bloom = THREE.MathUtils.damp(this.bloom, 0, 9.5, dt);
    this.recoilPitchOffset = THREE.MathUtils.damp(this.recoilPitchOffset, 0, 12, dt);
    this.recoilYawOffset = THREE.MathUtils.damp(this.recoilYawOffset, 0, 12, dt);
    this.weaponKickZ = THREE.MathUtils.damp(this.weaponKickZ, 0, 16, dt);
    this.weaponKickRotX = THREE.MathUtils.damp(this.weaponKickRotX, 0, 15, dt);
    this.weaponKickRoll = THREE.MathUtils.damp(this.weaponKickRoll, 0, 14, dt);
    this.fovPunch = THREE.MathUtils.damp(this.fovPunch, 0, 16, dt);
    this.weaponSlideKick = THREE.MathUtils.damp(this.weaponSlideKick, 0, 24, dt);
    this.magFeedPulse = THREE.MathUtils.damp(this.magFeedPulse, 0, 26, dt);
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 18, dt);

    // Animate reciprocating slide / bolt carrier / shotgun pump + last-round bolt hold-open +
    // charging handle rack + live 30-round clear magazine depletion & detachable reload swap!
    const ammoSt = this.ammo[this.currentWeapon];
    const effectiveMaxMag = this.getEffectiveMagSize(this.currentWeapon);
    const reloadProgress = this.reloading ? 1 - this.reloadTimer / spec.reloadTime : 0;
    const reloadRackKick =
      this.reloading && reloadProgress > 0.78 && reloadProgress < 0.94
        ? Math.sin(((reloadProgress - 0.78) / 0.16) * Math.PI) * 0.058
        : 0;
    const boltHoldOpen =
      this.currentWeapon === 'arp' &&
      ammoSt.inMag <= 0 &&
      (!this.reloading || reloadProgress < 0.85)
        ? 0.044
        : 0;
    const activeSlideDisp = Math.max(this.weaponSlideKick, reloadRackKick, boltHoldOpen);

    // Compute live magazine visual state (detach spent mag -> swap to fresh full 30rd mag -> seat!)
    let magDropY = 0;
    let magTiltX = 0;
    let magDisplayAmmo = ammoSt.inMag;
    let magPulse = this.magFeedPulse;
    if (this.reloading) {
      magPulse = 0;
      if (reloadProgress >= 0.08 && reloadProgress < 0.44) {
        const outT = (reloadProgress - 0.08) / 0.36;
        const easeOut = Math.sin(outT * Math.PI * 0.5);
        magDropY = -0.24 * easeOut;
        magTiltX = 0.14 * easeOut;
      } else if (reloadProgress >= 0.44 && reloadProgress < 0.68) {
        const inT = (reloadProgress - 0.44) / 0.24;
        const remain = 1 - Math.sin(inT * Math.PI * 0.5);
        magDropY = -0.24 * remain;
        magTiltX = 0.1 * remain;
        magDisplayAmmo = Math.min(effectiveMaxMag, ammoSt.inMag + ammoSt.reserve);
      } else if (reloadProgress >= 0.68) {
        magDisplayAmmo = Math.min(effectiveMaxMag, ammoSt.inMag + ammoSt.reserve);
      }
    }

    const applyWeaponMechanics = (rig?: WeaponRig) => {
      if (!rig) return;
      if (rig.slideOrBolt) {
        rig.slideOrBolt.position.z = rig.slideRestZ + activeSlideDisp;
      }
      if (rig.chargingHandle && rig.chargingHandleRestZ !== undefined) {
        rig.chargingHandle.position.z = rig.chargingHandleRestZ + reloadRackKick * 0.95;
      }
      if (rig.magGroup) {
        rig.magGroup.position.set(0, magDropY, 0);
        rig.magGroup.rotation.set(magTiltX, 0, 0);
      }
      rig.setMagAmmo?.(magDisplayAmmo, effectiveMaxMag, magPulse);
    };

    applyWeaponMechanics(this.fpsWeapons[this.currentWeapon]);
    applyWeaponMechanics(this.playerRig?.weaponRig);

    this.adsBlend = THREE.MathUtils.damp(
      this.adsBlend,
      this.isAds && !this.reloading && !this.holstered ? 1 : 0,
      15,
      dt
    );

    // Muzzle flash fade
    if (this.playerMuzzleFlashTimer > 0) {
      this.playerMuzzleFlashTimer -= dt;
      if (this.playerMuzzleFlashTimer <= 0) {
        this.muzzleLight.intensity = 0;
        const fpsW = this.fpsWeapons[this.currentWeapon];
        if (fpsW) fpsW.muzzleFlash.visible = false;
        if (this.playerRig) this.playerRig.weaponRig.muzzleFlash.visible = false;
      }
    }

    // Reload progress
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const st = this.ammo[this.currentWeapon];
        const needed = this.getEffectiveMagSize(this.currentWeapon) - st.inMag;
        const load = Math.min(needed, st.reserve);
        st.inMag += load;
        st.reserve -= load;
        this.reloading = false;
        this.sound.playReload('end');
        this.emitHud();
      }
    }

    // Prison mode uses melee fist / shank combat instead of street firearms
    if (this.inPrison) {
      this.adsBlend = THREE.MathUtils.damp(this.adsBlend, 0, 15, dt);
      if (this.meleeCooldown > 0) this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
      if (this.meleeSwingTimer > 0) this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
      if (this.isFiring && this.meleeCooldown <= 0) {
        this.performPlayerPrisonMelee();
      }
      return;
    }

    // Fire rate & trigger (supports queued AR-P binary release shot!)
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.binaryReleasePending && this.fireCooldown <= 0) {
      this.binaryReleasePending = false;
      if (
        !this.reloading &&
        !this.holstered &&
        this.currentWeapon === 'arp' &&
        this.arpBinaryMode &&
        this.ammo.arp.inMag > 0
      ) {
        this.firePlayerWeapon();
        return;
      }
    }
    if (this.isFiring && this.fireCooldown <= 0 && !this.reloading && !this.semiAutoLock) {
      this.firePlayerWeapon();
    }
  }

  private updateCamera(dt: number): void {
    if (this.drivingVehicle) {
      const car = this.drivingVehicle;
      const rig = car.rig;
      const speedRatio = Math.min(1, Math.abs(car.curSpeed) / car.maxSpeed);

      // Dynamic speed FOV widening for tactile sensation of velocity
      const baseFov = this.perspective === 'fps' ? 74 : 70;
      const targetFov = baseFov + speedRatio * 13 + this.fovPunch;
      this.fovCurrent = THREE.MathUtils.damp(this.fovCurrent, targetFov, 9, dt);
      if (Math.abs(this.camera.fov - this.fovCurrent) > 0.04) {
        this.camera.fov = this.fovCurrent;
        this.camera.updateProjectionMatrix();
      }
      this.postPipeline?.setAdsFactor(0);

      const shakeX = (Math.random() - 0.5) * this.cameraShake;
      const shakeY = (Math.random() - 0.5) * this.cameraShake;

      // Gently auto-recenter mouse look orbit behind vehicle while driving forward
      this.vehicleCamLookIdle += dt;
      if (this.vehicleCamLookIdle > 1.25 && Math.abs(car.curSpeed) > 2.2) {
        this.vehicleCamYawOffset = THREE.MathUtils.damp(this.vehicleCamYawOffset, 0, 3.8, dt);
      }

      if (this.perspective === 'fps') {
        // First-person cockpit / driver seat view looking over the hood
        const localX = rig?.driverSeatX ?? -0.44;
        const localY = (rig?.driverSeatY ?? 0.9) + 0.62;
        const localZ = (rig?.driverSeatZ ?? 0) - 0.14;
        const cosY = Math.cos(car.yaw);
        const sinY = Math.sin(car.yaw);
        const wx = car.x + localX * cosY + localZ * sinY;
        const wz = car.z - localX * sinY + localZ * cosY;
        this.camera.position.set(wx + shakeX * 0.4, localY + shakeY * 0.4, wz);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = car.yaw + THREE.MathUtils.clamp(this.vehicleCamYawOffset, -1.25, 1.25);
        this.camera.rotation.x = THREE.MathUtils.clamp(-this.vehicleCamPitch, -0.35, 0.35);
        this.camera.rotation.z = car.rollTilt * 0.5;
        return;
      }

      // Smooth Rockstar-style Third-Person Chase Camera with wall raycast safety
      const isBox = car.style === 'box_truck';
      const isPickup = car.style === 'pickup';
      const camDist = (isBox ? 9.8 : isPickup ? 8.3 : 7.3) + speedRatio * 1.15;
      const camHeight = isBox ? 4.15 : isPickup ? 3.25 : 2.78;
      const lookYaw = car.yaw + this.vehicleCamYawOffset;
      const backX = Math.sin(lookYaw);
      const backZ = Math.cos(lookYaw);
      const pitchLift = Math.sin(this.vehicleCamPitch) * camDist * 0.65;
      const horizDist = camDist * Math.cos(this.vehicleCamPitch * 0.55);

      const pivotY = isBox ? 2.15 : 1.45;
      const desiredX = car.x + backX * horizDist;
      const desiredY = Math.max(1.25, camHeight + pitchLift);
      const desiredZ = car.z + backZ * horizDist;

      // Prevent buildings from occluding chase camera
      _v1.set(car.x, pivotY, car.z);
      _v2.set(desiredX - car.x, desiredY - pivotY, desiredZ - car.z);
      const distLen = _v2.length() || 1;
      _dir.copy(_v2).divideScalar(distLen);
      const hitDist = this.raycastSolidDistance(_v1, _dir, distLen);
      const safeDist = Math.max(2.6, Math.min(distLen, hitDist - 0.45));
      _v2.copy(_v1).addScaledVector(_dir, safeDist);

      if (!this.vehicleCamInit) {
        this.vehicleCamSmoothPos.copy(_v2);
        this.vehicleCamInit = true;
      } else {
        const lerpAlpha = 1 - Math.exp(-11 * dt);
        this.vehicleCamSmoothPos.lerp(_v2, lerpAlpha);
      }

      this.camera.position.set(
        this.vehicleCamSmoothPos.x + shakeX,
        this.vehicleCamSmoothPos.y + shakeY,
        this.vehicleCamSmoothPos.z
      );
      const lookAhead = 3.2 + speedRatio * 3.0;
      this.camera.lookAt(
        car.x - Math.sin(car.yaw) * lookAhead,
        isBox ? 1.85 : 1.18,
        car.z - Math.cos(car.yaw) * lookAhead
      );
      // Subtle dynamic chase-cam corner banking for AAA driving weight
      this.camera.rotateZ(car.rollTilt * 0.28);
      return;
    }

    const isCrouching = this.keys.has('KeyC') || this.keys.has('ControlLeft');
    const isSprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      this.keys.has('KeyW') &&
      !this.isAds &&
      !isCrouching;
    const spec = WEAPONS[this.currentWeapon];

    // Smooth exponential crouch height & dynamic per-weapon ADS FOV zoom + gunfire FOV micro-punch
    const targetEyeH = isCrouching ? 1.18 : 1.66;
    this.eyeHeightSmooth = THREE.MathUtils.damp(this.eyeHeightSmooth, targetEyeH, 13, dt);

    const targetFov = (this.isAds && !this.holstered ? spec.adsFov : isSprinting ? 76 : 69) + this.fovPunch;
    this.fovCurrent = THREE.MathUtils.damp(this.fovCurrent, targetFov, 13, dt);
    if (Math.abs(this.camera.fov - this.fovCurrent) > 0.04) {
      this.camera.fov = this.fovCurrent;
      this.camera.updateProjectionMatrix();
    }
    this.drawAnim = THREE.MathUtils.damp(this.drawAnim, 0, 14, dt);

    // Decay spring-damped look sway & tactical sprint pose blend
    this.fpsLookSwayX = THREE.MathUtils.damp(this.fpsLookSwayX, 0, 11, dt);
    this.fpsLookSwayY = THREE.MathUtils.damp(this.fpsLookSwayY, 0, 11, dt);
    const wantTacSprint = isSprinting && !this.reloading && !this.holstered && this.tauntTimer <= 0 && !this.isFiring;
    this.fpsSprintBlend = THREE.MathUtils.damp(
      this.fpsSprintBlend,
      wantTacSprint ? 1 : 0,
      wantTacSprint ? 9 : 16,
      dt
    );

    // Feed ADS focus blend to cinematic post-processing (subtle peripheral DoF on High/Ultra, tack-sharp center!)
    this.postPipeline?.setAdsFactor(this.adsBlend);

    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;
    const moving =
      this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD');
    const headBobAmp =
      this.perspective === 'fps' && moving && this.playerOnGround
        ? (isSprinting ? 0.036 : isCrouching ? 0.012 : 0.02) * (1 - this.adsBlend * 0.9)
        : 0;
    const headBobY = Math.abs(Math.sin(this.playerWalkPhase)) * headBobAmp;
    const headBobX = Math.cos(this.playerWalkPhase) * headBobAmp * 0.45;
    const fpsPushupDip =
      this.perspective === 'fps' && this.activeEmote === 'pushups'
        ? -0.92 + (0.5 - 0.5 * Math.cos(this.emoteElapsed * 1.05 * Math.PI * 2)) * 0.34
        : 0;
    const fpsChillBob =
      this.perspective === 'fps' && this.activeEmote === 'chill'
        ? Math.sin(this.emoteElapsed * 3.3) * 0.022
        : 0;
    const eyeY = this.playerY + this.eyeHeightSmooth + this.landingDip + headBobY + fpsPushupDip + fpsChillBob;

    if (this.perspective === 'fps') {
      // First-person tactical camera with synchronized head-bob, smooth crouch suspension & strafe roll
      const rightX = Math.cos(this.playerYaw);
      const rightZ = -Math.sin(this.playerYaw);
      this.camera.position.set(
        this.playerX + rightX * headBobX + shakeX,
        eyeY + shakeY,
        this.playerZ + rightZ * headBobX
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.playerYaw + this.recoilYawOffset * 0.4;
      this.camera.rotation.x = THREE.MathUtils.clamp(
        this.playerPitch + this.recoilPitchOffset * 0.5 + (this.activeEmote === 'pushups' ? -0.35 : 0),
        -1.22,
        1.22
      );
      this.camera.rotation.z = this.camRollSmooth + this.weaponKickRoll * 0.25;

      // Fast zero-allocation AABB close-wall barrel pullback
      let targetPullback = 0;
      if (!this.holstered && this.frameCounter % 2 === 0) {
        _v1.copy(this.camera.position);
        this.camera.getWorldDirection(_dir);
        const hitDist = this.raycastSolidDistance(_v1, _dir, 0.95);
        if (hitDist < 0.88) {
          targetPullback = (0.88 - hitDist) * 0.38;
        }
        this.fpsWallPullback = THREE.MathUtils.damp(this.fpsWallPullback, targetPullback, 16, dt * 2);
      } else if (this.holstered) {
        this.fpsWallPullback = THREE.MathUtils.damp(this.fpsWallPullback, 0, 14, dt);
      }

      // First-person weapon & arms choreography (breathing, figure-8 bob, look sway, tactical sprint, multi-stage reload, Rep Set!)
      const idleSwayX = Math.sin(this.breatheTime * 1.45) * 0.0028 * (1 - this.adsBlend * 0.82);
      const idleSwayY = Math.cos(this.breatheTime * 2.15) * 0.0022 * (1 - this.adsBlend * 0.82);
      const bobScale = (isSprinting ? 1.55 : isCrouching ? 0.55 : 1.0) * (1 - this.adsBlend * 0.88);
      const bobX = moving ? Math.cos(this.playerWalkPhase) * 0.0115 * bobScale : 0;
      const bobY = moving ? Math.abs(Math.sin(this.playerWalkPhase)) * 0.0135 * bobScale : 0;

      // Multi-stage tactical reload curve (tilt -> mag swap bump -> rack snap)
      const rProg = this.reloading ? 1 - this.reloadTimer / spec.reloadTime : 0;
      const reloadTilt = this.reloading ? Math.sin(Math.min(1, rProg) * Math.PI) : 0;
      const magSeatBump =
        this.reloading && rProg > 0.62 && rProg < 0.76
          ? Math.sin(((rProg - 0.62) / 0.14) * Math.PI) * 0.022
          : 0;
      const drawDip = this.drawAnim * 0.17;
      const tauntDip = this.tauntTimer > 0 ? Math.sin(Math.min(1, this.tauntTimer / 1.65) * Math.PI) * 0.09 : 0;

      const activeRig = this.fpsWeapons[this.currentWeapon];
      const hipX = activeRig ? activeRig.fpsHipPos.x : 0.21;
      const hipY = activeRig ? activeRig.fpsHipPos.y : -0.202;
      const hipZ = activeRig ? activeRig.fpsHipPos.z : -0.43;
      const hipRotX = activeRig ? activeRig.fpsHipRot.x : 0.01;
      const hipRotY = activeRig ? activeRig.fpsHipRot.y : 0.035;
      const hipRotZ = activeRig ? activeRig.fpsHipRot.z : -0.02;
      const adsX = 0.0;
      const adsY = activeRig ? -activeRig.sightY : -0.11;
      const adsZ = activeRig ? activeRig.adsZ : -0.35;
      const adsRecoilScale = THREE.MathUtils.lerp(0.74, 0.34, this.adsBlend);
      const hipRotWeight = 1 - this.adsBlend;

      // Tactical sprint diagonal carry offsets
      const spX = -0.065 * this.fpsSprintBlend;
      const spY = -0.042 * this.fpsSprintBlend;
      const spZ = 0.035 * this.fpsSprintBlend;
      const spRotX = -0.22 * this.fpsSprintBlend;
      const spRotY = 0.44 * this.fpsSprintBlend;
      const spRotZ = 0.28 * this.fpsSprintBlend;

      this.fpsViewHolder.position.set(
        THREE.MathUtils.lerp(hipX, adsX, this.adsBlend) +
          bobX +
          idleSwayX +
          this.fpsLookSwayX +
          spX -
          reloadTilt * 0.03,
        THREE.MathUtils.lerp(hipY, adsY, this.adsBlend) -
          bobY +
          idleSwayY +
          this.fpsLookSwayY +
          spY -
          reloadTilt * 0.09 +
          magSeatBump -
          drawDip -
          tauntDip +
          this.landingDip * 0.18,
        THREE.MathUtils.lerp(hipZ, adsZ, this.adsBlend) +
          spZ +
          this.fpsWallPullback +
          this.weaponKickZ * adsRecoilScale
      );
      this.fpsViewHolder.rotation.set(
        hipRotX * hipRotWeight +
          this.weaponKickRotX * adsRecoilScale +
          spRotX -
          reloadTilt * 0.24 -
          this.drawAnim * 0.44 -
          this.fpsLookSwayY * 1.4,
        hipRotY * hipRotWeight + spRotY + this.fpsLookSwayX * 1.8 - reloadTilt * 0.16,
        hipRotZ * hipRotWeight +
          spRotZ +
          reloadTilt * 0.52 +
          this.weaponKickRoll * adsRecoilScale +
          this.camRollSmooth * (1.7 - this.adsBlend * 1.15) -
          this.fpsLookSwayX * 2.2
      );

      // Animate Articulated First-Person Arms & Hands for weapons, per-gang signs, and all 5 RP emotes!
      if (this.fpsArms) {
        const rBasePos = activeRig ? activeRig.rightHandPos : this.fpsArms.rightRestPos;
        const rBaseRot = activeRig ? activeRig.rightHandRot : this.fpsArms.rightRestRot;

        if (this.activeEmote !== 'none') {
          const et = this.emoteElapsed;
          this.fpsArms.setTriggerPull(0);

          if (this.activeEmote === 'gang_sign') {
            this.fpsArms.applyGripPose(this.getGangSignPose(this.playerGang));
            if (this.playerGang === 'westend') {
              // Grape Street Crips: Left "C" Claw + Right Watts "W" West-Coast bounce
              const b = Math.sin(et * 6.4);
              this.fpsArms.leftArm.position.set(-0.27 + b * 0.018, 0.02 + b * 0.032, -0.11);
              this.fpsArms.leftArm.rotation.set(0.68 + b * 0.14, 0.18 + b * 0.16, -0.35);
              this.fpsArms.rightArm.position.set(-0.07 - b * 0.018, 0.04 - b * 0.03, -0.11);
              this.fpsArms.rightArm.rotation.set(0.76 - b * 0.14, -0.14 - b * 0.16, 0.25);
            } else if (this.playerGang === 'eastside') {
              // 4th Street Pirus: High 4-Up thrust + Piru P-Loop chest stack
              const punch = Math.sin(et * 4.5) * 0.5 + 0.5;
              this.fpsArms.leftArm.position.set(-0.26, 0.04 + punch * 0.055, -0.1 - punch * 0.04);
              this.fpsArms.leftArm.rotation.set(0.84 + punch * 0.16, 0.16, -0.18);
              this.fpsArms.rightArm.position.set(-0.08, -0.01 + punch * 0.035, -0.08 - punch * 0.04);
              this.fpsArms.rightArm.rotation.set(0.66, -0.38, 0.34);
            } else if (this.playerGang === 'edgewood') {
              // ATL Slime: Left Slatt Horns pumping + Right Wipe-Nose horizontal sweep
              const sweep = Math.sin(et * 5.2);
              const pump = Math.sin(et * 7.2);
              this.fpsArms.leftArm.position.set(-0.29, 0.03 + pump * 0.032, -0.11);
              this.fpsArms.leftArm.rotation.set(0.76 + pump * 0.16, 0.14, -0.22);
              this.fpsArms.rightArm.position.set(-0.15 + sweep * 0.09, 0.08, -0.05);
              this.fpsArms.rightArm.rotation.set(0.32, -0.95 + sweep * 0.22, 0.65);
            } else {
              // Hoover 30s: Chest H-Cross interlocking then snapping out to 3-Up & H-Fork
              const snap = Math.sin(et * 4.4) > -0.15 ? 1 : 0;
              this.fpsArms.leftArm.position.set(-0.18 - snap * 0.11, 0.01 + snap * 0.05, -0.12 - snap * 0.02);
              this.fpsArms.leftArm.rotation.set(0.78, 0.38 - snap * 0.28, -0.45 + snap * 0.28);
              this.fpsArms.rightArm.position.set(-0.15 + snap * 0.11, 0.01 + snap * 0.05, -0.11 - snap * 0.02);
              this.fpsArms.rightArm.rotation.set(0.78, -0.38 + snap * 0.28, 0.45 - snap * 0.28);
            }
          } else if (this.activeEmote === 'hands_up') {
            this.fpsArms.applyGripPose('open_palm');
            const tremble = Math.sin(et * 5.5) * 0.008;
            this.fpsArms.leftArm.position.set(-0.34, 0.12 + tremble, -0.14);
            this.fpsArms.leftArm.rotation.set(0.85, 0.12, -0.12);
            this.fpsArms.rightArm.position.set(0.02, 0.12 - tremble, -0.14);
            this.fpsArms.rightArm.rotation.set(0.85, -0.12, 0.12);
          } else if (this.activeEmote === 'flex_cash') {
            this.fpsArms.applyGripPose('cash_hold');
            const fan = Math.sin(et * 6.8);
            // Left wrist twisted cleanly to show gleaming Gold Presidential Watch
            this.fpsArms.leftArm.position.set(-0.24, -0.02, -0.12);
            this.fpsArms.leftArm.rotation.set(0.38, 0.88, -0.58 + Math.sin(et * 3.4) * 0.08);
            // Right hand fans the 3D $100 bills stack right next to it
            this.fpsArms.rightArm.position.set(-0.07 + fan * 0.025, 0.0 + fan * 0.018, -0.14);
            this.fpsArms.rightArm.rotation.set(0.54 + fan * 0.14, -0.28, 0.18 + fan * 0.16);
          } else if (this.activeEmote === 'chill') {
            this.fpsArms.applyGripPose('relaxed');
            const sway = Math.sin(et * 1.65) * 0.014;
            this.fpsArms.leftArm.position.set(-0.24 + sway, -0.13, -0.06);
            this.fpsArms.leftArm.rotation.set(0.18, 0.72, -0.32);
            this.fpsArms.rightArm.position.set(-0.1 + sway, -0.14, -0.04);
            this.fpsArms.rightArm.rotation.set(0.18, -0.72, 0.32);
          } else if (this.activeEmote === 'pushups') {
            this.fpsArms.applyGripPose('open_palm');
            const rep = 0.5 - 0.5 * Math.cos(et * 1.05 * Math.PI * 2);
            this.fpsArms.leftArm.position.set(-0.34, -0.14 - rep * 0.05, -0.18 + rep * 0.04);
            this.fpsArms.leftArm.rotation.set(-0.35, 0.08, 0.14);
            this.fpsArms.rightArm.position.set(0.02, -0.14 - rep * 0.05, -0.18 + rep * 0.04);
            this.fpsArms.rightArm.rotation.set(-0.35, -0.08, -0.14);
          }
        } else if (this.tauntTimer > 0) {
          // Live First-Person [T] Rep Set Gesture using this gang's signature sign!
          this.fpsArms.applyGripPose(this.getGangSignPose(this.playerGang));
          this.fpsArms.setTriggerPull(0);
          const tPhase = Math.sin(Math.min(1, this.tauntTimer / 1.65) * Math.PI);
          const wave = Math.sin(this.tauntTimer * 13) * 0.032 * tPhase;
          this.fpsArms.leftArm.position.set(
            -0.21 + wave,
            -0.06 + 0.14 * tPhase,
            -0.14 - 0.04 * tPhase
          );
          this.fpsArms.leftArm.rotation.set(
            0.35 + 0.42 * tPhase,
            0.25 - 0.28 * tPhase + wave * 3.2,
            0.12 - 0.35 * tPhase
          );
          this.fpsArms.rightArm.position.set(
            rBasePos.x,
            rBasePos.y - (this.holstered ? 0.11 : 0.025 * tPhase),
            rBasePos.z
          );
          this.fpsArms.rightArm.rotation.copy(rBaseRot);
        } else if (this.holstered) {
          // Relaxed Unarmed First-Person Street Stance (both sculpted hands visible cleanly at lower corners)
          this.fpsArms.applyGripPose('holstered');
          this.fpsArms.setTriggerPull(0);
          const walkSwing = moving ? Math.sin(this.playerWalkPhase) * 0.032 : 0;
          this.fpsArms.leftArm.position.set(-0.34, -0.09 + walkSwing, -0.09);
          this.fpsArms.leftArm.rotation.set(0.28, 0.24, 0.22);
          this.fpsArms.rightArm.position.set(0.02, -0.09 - walkSwing, -0.04);
          this.fpsArms.rightArm.rotation.set(0.28, -0.22, -0.22);
        } else if (activeRig) {
          this.fpsArms.applyGripPose(activeRig.gripStyle);
          this.fpsArms.setTriggerPull(
            this.isFiring && !this.semiAutoLock && !this.reloading ? 1 : Math.min(1, this.weaponSlideKick * 18)
          );

          const lPos = activeRig.leftHandPos;
          const lRot = activeRig.leftHandRot;
          const rackDisp =
            this.reloading && rProg > 0.78 && rProg < 0.94
              ? Math.sin(((rProg - 0.78) / 0.16) * Math.PI) * 0.058
              : 0;
          const pumpSlide = activeRig.leftHandTracksSlide
            ? Math.max(this.weaponSlideKick, rackDisp)
            : 0;

          // Weapon-tailored left-hand reload choreography (mag strip/seat vs shotgun shell load + rack!)
          let magDropX = 0;
          let magDropY = 0;
          let magDropZ = 0;
          let magRotX = 0;
          let magRotZ = 0;
          if (this.reloading) {
            if (rProg < 0.65) {
              const dropArc = Math.sin((rProg / 0.65) * Math.PI);
              if (activeRig.gripStyle === 'pump_forend') {
                // Shotgun: bring left hand back under loading port to thumb shells in
                magDropX = -0.035 * dropArc;
                magDropY = -0.065 * dropArc;
                magDropZ = 0.31 * dropArc;
                magRotX = -0.25 * dropArc;
                magRotZ = -0.35 * dropArc;
              } else if (activeRig.gripStyle === 'pistol_support') {
                // Glock: drop straight down to strip & slam extended 33rd stick mag
                magDropX = -0.025 * dropArc;
                magDropY = -0.2 * dropArc;
                magDropZ = 0.045 * dropArc;
                magRotX = -0.4 * dropArc;
              } else {
                // Draco / AR-P: reach back to magwell to rock out & seat fresh mag
                magDropX = -0.03 * dropArc;
                magDropY = -0.15 * dropArc;
                magDropZ = 0.2 * dropArc;
                magRotX = -0.38 * dropArc;
                magRotZ = -0.45 * dropArc;
              }
            } else if (rProg > 0.78 && rProg < 0.94 && !activeRig.leftHandTracksSlide) {
              // Reach up to rack slide / charging handle
              const rackArc = Math.sin(((rProg - 0.78) / 0.16) * Math.PI);
              magDropY = 0.05 * rackArc;
              magDropZ = (activeRig.gripStyle === 'pistol_support' ? 0.05 : 0.24) * rackArc;
            }
          }

          this.fpsArms.leftArm.position.set(
            lPos.x + magDropX,
            lPos.y + magDropY,
            lPos.z + pumpSlide + magDropZ
          );
          this.fpsArms.leftArm.rotation.set(
            lRot.x + magRotX,
            lRot.y,
            lRot.z + magRotZ
          );

          // Right shooting hand locks cleanly to this weapon's exact pistol grip!
          this.fpsArms.rightArm.position.copy(rBasePos);
          this.fpsArms.rightArm.rotation.copy(rBaseRot);
        }
      }

      // Animate First-Person Prison Fists / Shank & Prison RP Emotes inside Fulton County Jail
      if (this.inPrison && this.fpsPrisonRig) {
        if (this.activeEmote !== 'none') {
          const et = this.emoteElapsed;
          if (this.activeEmote === 'gang_sign') {
            this.fpsPrisonRig.applyHandPose(this.getGangSignPose(this.playerGang));
            const b = Math.sin(et * 6.0);
            if (this.playerGang === 'edgewood') {
              const sweep = Math.sin(et * 5.2);
              this.fpsPrisonRig.leftArm.position.set(-0.18, -0.1 + b * 0.03, -0.34);
              this.fpsPrisonRig.leftArm.rotation.set(0.65, 0.2, -0.18);
              this.fpsPrisonRig.rightArm.position.set(0.02 + sweep * 0.09, -0.05, -0.3);
              this.fpsPrisonRig.rightArm.rotation.set(0.35, -0.85 + sweep * 0.22, 0.55);
            } else if (this.playerGang === 'oldnatl') {
              const snap = Math.sin(et * 4.4) > -0.15 ? 1 : 0;
              this.fpsPrisonRig.leftArm.position.set(-0.08 - snap * 0.11, -0.1 + snap * 0.04, -0.34);
              this.fpsPrisonRig.leftArm.rotation.set(0.68, 0.35 - snap * 0.25, -0.4 + snap * 0.25);
              this.fpsPrisonRig.rightArm.position.set(0.08 + snap * 0.11, -0.1 + snap * 0.04, -0.34);
              this.fpsPrisonRig.rightArm.rotation.set(0.68, -0.35 + snap * 0.25, 0.4 - snap * 0.25);
            } else {
              this.fpsPrisonRig.leftArm.position.set(-0.17 + b * 0.02, -0.1 + b * 0.035, -0.34);
              this.fpsPrisonRig.leftArm.rotation.set(0.68 + b * 0.14, 0.22, -0.2);
              this.fpsPrisonRig.rightArm.position.set(0.17 - b * 0.02, -0.09 - b * 0.03, -0.34);
              this.fpsPrisonRig.rightArm.rotation.set(0.72 - b * 0.14, -0.22, 0.2);
            }
          } else if (this.activeEmote === 'hands_up') {
            this.fpsPrisonRig.applyHandPose('open_palm');
            this.fpsPrisonRig.leftArm.position.set(-0.24, -0.02, -0.34);
            this.fpsPrisonRig.leftArm.rotation.set(0.78, 0.1, -0.1);
            this.fpsPrisonRig.rightArm.position.set(0.24, -0.02, -0.34);
            this.fpsPrisonRig.rightArm.rotation.set(0.78, -0.1, 0.1);
          } else if (this.activeEmote === 'flex_cash') {
            this.fpsPrisonRig.applyHandPose('cash_hold');
            const fan = Math.sin(et * 6.8);
            this.fpsPrisonRig.leftArm.position.set(-0.14, -0.15, -0.34);
            this.fpsPrisonRig.leftArm.rotation.set(0.32, 0.72, -0.45);
            this.fpsPrisonRig.rightArm.position.set(0.12 + fan * 0.025, -0.12 + fan * 0.02, -0.34);
            this.fpsPrisonRig.rightArm.rotation.set(0.45 + fan * 0.12, -0.22, 0.18 + fan * 0.14);
          } else if (this.activeEmote === 'chill') {
            this.fpsPrisonRig.applyHandPose('relaxed');
            this.fpsPrisonRig.leftArm.position.set(-0.14, -0.28, -0.3);
            this.fpsPrisonRig.leftArm.rotation.set(0.15, 0.65, -0.28);
            this.fpsPrisonRig.rightArm.position.set(0.14, -0.28, -0.3);
            this.fpsPrisonRig.rightArm.rotation.set(0.15, -0.65, 0.28);
          } else if (this.activeEmote === 'pushups') {
            this.fpsPrisonRig.applyHandPose('open_palm');
            const rep = 0.5 - 0.5 * Math.cos(et * 1.05 * Math.PI * 2);
            this.fpsPrisonRig.leftArm.position.set(-0.24, -0.24 - rep * 0.05, -0.38);
            this.fpsPrisonRig.leftArm.rotation.set(-0.35, 0.08, 0.1);
            this.fpsPrisonRig.rightArm.position.set(0.24, -0.24 - rep * 0.05, -0.38);
            this.fpsPrisonRig.rightArm.rotation.set(-0.35, -0.08, -0.1);
          }
        } else {
          this.fpsPrisonRig.applyHandPose('fist');
          const swingArc = this.meleeSwingTimer > 0 ? Math.sin((this.meleeSwingTimer / 0.24) * Math.PI) : 0;
          const isShank = this.prisonWeapon === 'shank' && this.hasShank;
          const rPunch = isShank || !this.meleeSwingLeft ? swingArc : 0;
          const lPunch = !isShank && this.meleeSwingLeft ? swingArc : 0;
          const swayX = Math.sin(this.breatheTime * 1.9) * 0.008 + bobX * 0.9;
          const swayY = Math.cos(this.breatheTime * 2.5) * 0.006 - bobY * 0.8;

          this.fpsPrisonRig.leftArm.position.set(
            -0.23 + swayX + lPunch * 0.09,
            -0.25 + swayY + lPunch * 0.08,
            -0.34 - lPunch * 0.24
          );
          this.fpsPrisonRig.leftArm.rotation.set(lPunch * 0.35, -lPunch * 0.28, 0.08);

          this.fpsPrisonRig.rightArm.position.set(
            0.23 + swayX - rPunch * (isShank ? 0.1 : 0.09),
            -0.25 + swayY + rPunch * (isShank ? 0.06 : 0.08),
            -0.34 - rPunch * (isShank ? 0.3 : 0.24)
          );
          this.fpsPrisonRig.rightArm.rotation.set(
            rPunch * (isShank ? 0.16 : 0.35),
            rPunch * 0.28,
            isShank ? -0.18 + rPunch * 0.22 : -0.08
          );
        }
      }

      // Activate PEQ-15 tactical laser beam cleanly when aiming AR-P down sights
      if (activeRig?.laserBeam) {
        activeRig.laserBeam.visible =
          this.adsBlend > 0.35 && !this.reloading && !this.holstered && !this.inPrison && this.activeEmote === 'none';
      }
    } else {
      // Third-Person Camera: Over-The-Shoulder normally, smoothly swinging to Cinematic Front-3/4 during RP Emotes!
      this.emoteCamBlend = THREE.MathUtils.damp(
        this.emoteCamBlend,
        this.activeEmote !== 'none' ? 1 : 0,
        7.5,
        dt
      );

      const backDist = THREE.MathUtils.lerp(2.52, 1.54, this.adsBlend);
      const shoulderRight = THREE.MathUtils.lerp(0.62, 0.46, this.adsBlend) - this.camRollSmooth * 3.8;

      const sinY = Math.sin(this.playerYaw);
      const cosY = Math.cos(this.playerYaw);
      const pitch = this.playerPitch;

      const vaultCamDip = this.vaultTimer > 0 && !this.isFenceVault ? -0.32 : 0;
      const pivotX = this.playerX + cosY * shoulderRight;
      const pivotY = eyeY + 0.05 + vaultCamDip;
      const pivotZ = this.playerZ - sinY * shoulderRight;

      const otsX = pivotX + sinY * Math.cos(pitch) * backDist;
      const otsY = Math.max(0.45, pivotY - Math.sin(pitch) * backDist);
      const otsZ = pivotZ + cosY * Math.cos(pitch) * backDist;

      // Front-three-quarter showcase angle so player sees their face, articulated 5-finger gang signs, cash fan & push-ups!
      const isPushups = this.activeEmote === 'pushups';
      const frontDist = isPushups ? 2.25 : 1.92;
      const sideOff = isPushups ? 1.15 : 0.56;
      const frontX = this.playerX - sinY * frontDist + cosY * sideOff;
      const frontY = this.playerY + (isPushups ? 0.78 : 1.48);
      const frontZ = this.playerZ - cosY * frontDist - sinY * sideOff;

      const desiredX = THREE.MathUtils.lerp(otsX, frontX, this.emoteCamBlend);
      const desiredY = THREE.MathUtils.lerp(otsY, frontY, this.emoteCamBlend);
      const desiredZ = THREE.MathUtils.lerp(otsZ, frontZ, this.emoteCamBlend);

      const rayOriginX = THREE.MathUtils.lerp(pivotX, this.playerX, this.emoteCamBlend);
      const rayOriginY = THREE.MathUtils.lerp(pivotY, this.playerY + (isPushups ? 0.45 : 1.25), this.emoteCamBlend);
      const rayOriginZ = THREE.MathUtils.lerp(pivotZ, this.playerZ, this.emoteCamBlend);

      // Fast zero-allocation AABB slab camera collision pullback
      _v1.set(rayOriginX, rayOriginY, rayOriginZ);
      _v2.set(desiredX, desiredY, desiredZ);
      const camDist = _v1.distanceTo(_v2);
      _dir.subVectors(_v2, _v1).divideScalar(Math.max(0.001, camDist));
      const hitDist = this.raycastSolidDistance(_v1, _dir, camDist);
      if (hitDist < camDist) {
        _v2.copy(_v1).addScaledVector(_dir, Math.max(0.65, hitDist - 0.35));
      }

      this.camPosSmooth.lerp(_v2, 1 - Math.exp(-16 * dt));
      this.camera.position.set(
        this.camPosSmooth.x + shakeX,
        this.camPosSmooth.y + shakeY,
        this.camPosSmooth.z
      );

      // Look point blends from aim ray to player chest/hands during emotes
      const otsLookX = pivotX - sinY * Math.cos(pitch) * 35;
      const otsLookY = pivotY + Math.sin(pitch) * 35;
      const otsLookZ = pivotZ - cosY * Math.cos(pitch) * 35;

      const emoteLookX = this.playerX;
      const emoteLookY = this.playerY + (isPushups ? 0.46 : 1.32);
      const emoteLookZ = this.playerZ;

      this.camera.lookAt(
        THREE.MathUtils.lerp(otsLookX, emoteLookX, this.emoteCamBlend),
        THREE.MathUtils.lerp(otsLookY, emoteLookY, this.emoteCamBlend),
        THREE.MathUtils.lerp(otsLookZ, emoteLookZ, this.emoteCamBlend)
      );
    }
  }

  // --- NPC AI SIMULATION (GTA-STYLE TACTICAL COVER, FLANKING, RELOADS & APD TASK FORCE) ---

  private updateNpcs(dt: number): void {
    this.frameCounter++;
    const playerAlive = this.phase === 'playing';
    const wantedStars = this.getWantedLevel();

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];

      // Hit flash recovery
      if (npc.hitFlashTimer > 0) {
        npc.hitFlashTimer -= dt;
        if (npc.hitFlashTimer <= 0) {
          for (const mat of npc.rig.hitFlashMaterials) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }

      // Muzzle flash & timers
      if (npc.muzzleFlashTimer > 0) {
        npc.muzzleFlashTimer -= dt;
        if (npc.muzzleFlashTimer <= 0) {
          npc.rig.weaponRig.muzzleFlash.visible = false;
        }
      }
      if (npc.firingRecentlyTimer > 0) npc.firingRecentlyTimer -= dt;
      if (npc.flinchTimer > 0) npc.flinchTimer = Math.max(0, npc.flinchTimer - dt);
      if (npc.alertTimer > 0) npc.alertTimer = Math.max(0, npc.alertTimer - dt);
      if (npc.coverTimer > 0) npc.coverTimer = Math.max(0, npc.coverTimer - dt);
      if (npc.panicTimer > 0) npc.panicTimer = Math.max(0, npc.panicTimer - dt);
      if (npc.chatterCooldown > 0) npc.chatterCooldown = Math.max(0, npc.chatterCooldown - dt);

      // Downed / Respawning NPCs — dead bodies persist for exactly 3.0 seconds, then cleanly despawn!
      if (!npc.alive) {
        if (npc.deadBodyTimer > 0) {
          npc.deadBodyTimer = Math.max(0, npc.deadBodyTimer - dt);
          npc.deathTilt = THREE.MathUtils.damp(npc.deathTilt, npc.deathFallPitch, 8.5, dt);
          const fallProg = Math.min(1, Math.abs(npc.deathTilt) / (Math.PI / 2));
          if (npc.rig.bluntProp && npc.rig.bluntProp.visible) npc.rig.bluntProp.visible = false;
          if (npc.rig.leanCupProp && npc.rig.leanCupProp.visible) npc.rig.leanCupProp.visible = false;
          npc.rig.root.rotation.set(npc.deathTilt, npc.yaw, npc.deathFallRoll * fallProg);
          npc.rig.leftKnee.rotation.x = THREE.MathUtils.damp(npc.rig.leftKnee.rotation.x, -0.62, 8, dt);
          npc.rig.rightKnee.rotation.x = THREE.MathUtils.damp(npc.rig.rightKnee.rotation.x, -0.34, 8, dt);
          npc.rig.leftElbow.rotation.x = THREE.MathUtils.damp(npc.rig.leftElbow.rotation.x, 0.46, 8, dt);
          npc.rig.rightElbow.rotation.x = THREE.MathUtils.damp(npc.rig.rightElbow.rotation.x, 0.32, 8, dt);

          // Smooth sink/despawn ease during the final 0.45s of the 3-second dead body window
          if (npc.deadBodyTimer < 0.45) {
            const fadeT = npc.deadBodyTimer / 0.45;
            npc.rig.root.position.y = THREE.MathUtils.lerp(-0.24, 0.18, fadeT);
            const s = THREE.MathUtils.lerp(0.84, 1.0, fadeT);
            npc.rig.root.scale.setScalar(s);
          } else {
            npc.rig.root.position.y = THREE.MathUtils.damp(npc.rig.root.position.y, 0.18, 8, dt);
          }

          if (npc.deadBodyTimer <= 0) {
            npc.rig.root.visible = false;
            npc.rig.contactShadow.visible = false;
          }
        }

        if (npc.isApd) {
          // Downed cops stay hidden after 3s body despawn & only respawn far away once heat clears!
          npc.respawnTimer -= dt;
          if (npc.respawnTimer <= 0) {
            const distToHomeSq = (npc.homeX - this.playerX) ** 2 + (npc.homeZ - this.playerZ) ** 2;
            if (wantedStars === 0 && distToHomeSq > 65 * 65) {
              const safeApd = this.resolveHorizontalCollisions(npc.homeX, npc.homeZ, 0.55, 1.7);
              npc.x = safeApd.x;
              npc.z = safeApd.z;
              npc.targetX = safeApd.x;
              npc.targetZ = safeApd.z;
              npc.hp = npc.maxHp;
              npc.alive = true;
              npc.deathTilt = 0;
              npc.deadBodyTimer = 0;
              npc.flinchTimer = 0;
              npc.alertTimer = 0;
              npc.magAmmo = 16;
              npc.reloadingTimer = 0;
              npc.cachedTargetIsPlayer = false;
              npc.cachedTargetNpcId = null;
              npc.rig.clearWounds();
              npc.rig.root.scale.setScalar(1);
              npc.rig.root.rotation.set(0, 0, 0);
              npc.rig.root.position.set(npc.x, 0, npc.z);
              npc.rig.root.visible = true;
              npc.rig.contactShadow.visible = true;
            } else {
              npc.respawnTimer = 15;
            }
          }
          continue;
        }

        if (npc.isEventNpc) {
          continue;
        }

        npc.respawnTimer -= dt;
        if (npc.respawnTimer <= 0) {
          if (npc.isCivilian) {
            const civSpots = this.map.civilianWaypoints;
            const sp = civSpots[Math.floor(Math.random() * civSpots.length)] ?? { x: 0, z: 0 };
            npc.x = sp.x;
            npc.z = sp.z;
            npc.panicTimer = 0;
          } else if (npc.seat) {
            npc.x = npc.seat.x;
            npc.z = npc.seat.z;
            npc.yaw = npc.seat.yaw;
            npc.isSeated = npc.seat.kind !== 'studio_booth';
            npc.rig.weaponRig.group.visible = false;
          } else {
            const gang = npc.faction as GangId;
            const hangouts = this.map.blockHangouts[gang] ?? this.map.cutWaypoints;
            const sp = hangouts[Math.floor(Math.random() * hangouts.length)] ?? { x: 0, z: 0 };
            const safeSp = this.resolveHorizontalCollisions(
              sp.x + (Math.random() - 0.5) * 4,
              sp.z + (Math.random() - 0.5) * 4,
              0.55,
              1.7
            );
            npc.x = safeSp.x;
            npc.z = safeSp.z;
          }
          npc.hp = npc.maxHp;
          npc.alive = true;
          npc.deathTilt = 0;
          npc.deadBodyTimer = 0;
          npc.flinchTimer = 0;
          npc.alertTimer = 0;
          npc.crouching = false;
          npc.coverTimer = 0;
          npc.magAmmo = 14;
          npc.reloadingTimer = 0;
          npc.cachedTargetIsPlayer = false;
          npc.cachedTargetNpcId = null;
          npc.rig.clearWounds();
          npc.rig.root.scale.setScalar(1);
          npc.rig.root.rotation.set(0, npc.yaw, 0);
          npc.rig.root.position.set(npc.x, 0, npc.z);
          npc.rig.root.visible = true;
          npc.rig.contactShadow.visible = true;
        }
        continue;
      }

      // --- UNARMED ATLANTA STREET LOCAL / CIVILIAN AI ---
      if (npc.isCivilian) {
        let moveX = 0;
        let moveZ = 0;

        if (npc.panicTimer > 0) {
          // Flee away from gunfire / player in GTA panic sprint!
          const fx = npc.x - this.playerX;
          const fz = npc.z - this.playerZ;
          const flen = Math.hypot(fx, fz) || 1;
          moveX = fx / flen;
          moveZ = fz / flen;
          npc.yaw = this.dampAngle(npc.yaw, Math.atan2(-moveX, -moveZ), 10, dt);
        } else {
          npc.aiThinkTimer -= dt;
          if (npc.aiThinkTimer <= 0) {
            npc.aiThinkTimer = 4.5 + Math.random() * 5.0;
            const spots = this.map.civilianWaypoints;
            // Pick a nearby sidewalk waypoint so locals stroll naturally through the neighborhood
            const nextSpot = spots[Math.floor(Math.random() * spots.length)];
            npc.targetX = nextSpot.x + (Math.random() - 0.5) * 4;
            npc.targetZ = nextSpot.z + (Math.random() - 0.5) * 4;
          }
          const dx = npc.targetX - npc.x;
          const dz = npc.targetZ - npc.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 2.2) {
            moveX = dx / dist;
            moveZ = dz / dist;
            npc.yaw = this.dampAngle(npc.yaw, Math.atan2(-moveX, -moveZ), 6, dt);
          }
        }

        const moveLen = Math.hypot(moveX, moveZ);
        if (moveLen > 0.05) {
          const spd = npc.panicTimer > 0 ? 5.6 : 1.95;
          const resolved = this.resolveHorizontalCollisions(
            npc.x + (moveX / moveLen) * spd * dt,
            npc.z + (moveZ / moveLen) * spd * dt,
            0.46,
            1.7
          );
          npc.x = resolved.x;
          npc.z = resolved.z;
          npc.walkPhase += dt * (npc.panicTimer > 0 ? 12.5 : 5.2);
        }

        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        const civDistSq = (npc.x - this.playerX) ** 2 + (npc.z - this.playerZ) ** 2;
        const civChilling = npc.panicTimer <= 0 && npc.chillHabit && npc.chillHabit !== 'none';
        if (civChilling) {
          npc.chillPhase = ((npc.chillPhase ?? 0) + dt) % 9.0;
          if (civDistSq < 38 * 38 && (npc.chillHabit === 'smoke' || npc.chillHabit === 'both')) {
            npc.smokePuffCooldown = (npc.smokePuffCooldown ?? 0.8) - dt;
            if (npc.smokePuffCooldown <= 0) {
              const isExhale = npc.chillPhase > 2.95 && npc.chillPhase < 4.1;
              npc.smokePuffCooldown = isExhale ? 0.34 : 1.05 + Math.random() * 0.55;
              if (isExhale) {
                _smokeOrigin.set(
                  npc.x - Math.sin(npc.yaw) * 0.24,
                  1.58,
                  npc.z - Math.cos(npc.yaw) * 0.24
                );
                this.spawnSmokePuff(
                  _smokeOrigin,
                  0.11,
                  0.46,
                  1.25,
                  0xd9dee6,
                  -Math.sin(npc.yaw) * 0.28,
                  0.36,
                  -Math.cos(npc.yaw) * 0.28,
                  1.4,
                  0.34
                );
              } else if (npc.rig.bluntTip) {
                npc.rig.bluntTip.getWorldPosition(_smokeOrigin);
                this.spawnSmokePuff(_smokeOrigin, 0.05, 0.22, 0.95, 0xd4d8e0, 0, 0.24, 0, 1.3, 0.22);
              }
            }
          }
        }
        if (civDistSq < 7225 || (this.frameCounter + i) % 2 === 0) {
          this.animateCharacterRig(npc.rig, {
            dt: civDistSq < 7225 ? dt : dt * 2,
            walkPhase: npc.walkPhase,
            moving: moveLen > 0.05,
            sprinting: npc.panicTimer > 0,
            crouching: false,
            pitch: 0,
            mode: npc.panicTimer > 0 ? 'panic' : civChilling ? 'chill' : 'holstered',
            breatheOffset: i * 1.1,
            chillHabit: civChilling ? npc.chillHabit : 'none',
            chillPhase: npc.chillPhase,
          });
          if (npc.flinchTimer > 0) {
            this.applyHitZoneFlinch(npc.rig, npc.flinchZone, npc.flinchTimer);
          }
        }
        continue;
      }

      // --- ARMED CREW & APD TASK FORCE AI ---
      if (npc.reloadingTimer > 0) {
        npc.reloadingTimer -= dt;
        if (npc.reloadingTimer <= 0) {
          npc.magAmmo = npc.isApd ? 20 : 14;
          npc.rig.weaponRig.setMagAmmo?.(npc.magAmmo, npc.isApd ? 20 : 14, 0);
        }
      }

      // Find nearest visible hostile target (staggered 4-frame LOS scan with cached target to cut CPU AI cost by ~75%!)
      let bestTargetX = 0;
      let bestTargetZ = 0;
      let bestTargetY = 1.3;
      const maxSightSq = (npc.isApd ? 32 : 48) ** 2;
      let bestDistSq = maxSightSq;
      let targetNpc: NpcActor | null = null;
      let targetIsPlayer = false;

      const playerCrouching = this.keys.has('KeyC') || this.keys.has('ControlLeft');
      const playerTargetY = this.playerY + (playerCrouching ? 0.98 : 1.36);
      const npcEyeY = npc.y + (npc.crouching ? 1.12 : 1.46);
      const hostileToPlayer = npc.isApd ? wantedStars >= 1 : npc.faction !== this.playerGang;
      const runTargetScan = (this.frameCounter + i) % 4 === 0;

      if (runTargetScan) {
        const npcFwdX = -Math.sin(npc.yaw);
        const npcFwdZ = -Math.cos(npc.yaw);
        const playerSprinting =
          (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
          (this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD'));

        if (playerAlive && hostileToPlayer) {
          const dx = this.playerX - npc.x;
          const dz = this.playerZ - npc.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            const dist = Math.sqrt(dSq) || 1;
            const dot = (npcFwdX * dx + npcFwdZ * dz) / dist;

            const bushConcealed = this.playerInBush && playerCrouching && this.playerFiredRecently <= 0;
            const stealthCap = bushConcealed
              ? 8
              : this.holstered && npc.alertTimer <= 0
              ? 12
              : npc.isApd
              ? 30
              : 48;
            const hearRadius = bushConcealed ? 2.1 : playerCrouching ? 2.6 : playerSprinting ? 10.5 : 5.5;
            const canSpot =
              (npc.alertTimer > 0 && !bushConcealed) ||
              (dist < stealthCap && dot > 0.2) ||
              dist < hearRadius;

            if (
              canSpot &&
              this.hasLineOfSight(
                npc.x,
                npcEyeY,
                npc.z,
                this.playerX,
                playerTargetY,
                this.playerZ
              )
            ) {
              bestDistSq = dSq;
              bestTargetX = this.playerX;
              bestTargetZ = this.playerZ;
              bestTargetY = playerTargetY;
              targetIsPlayer = true;
              if (npc.isApd) {
                this.policeSightTimer = Math.max(this.policeSightTimer, 3.8);
                this.lastKnownPlayerX = this.playerX;
                this.lastKnownPlayerZ = this.playerZ;
                this.policeStatus = 'pursuit';
              }
              if (npc.alertTimer <= 0 && npc.chatterCooldown <= 0) {
                npc.chatterCooldown = npc.isApd ? 22 : 14;
                if (!npc.isApd) {
                  this.alertNearbyAllies(npc, 28);
                } else {
                  this.alertNearbyAllies(npc, 48);
                }
                this.pushChatter(
                  npc.name,
                  npc.faction,
                  npc.isApd
                    ? wantedStars <= 1
                      ? 'Atlanta PD! Drop the weapon and put your hands up!'
                      : 'APD Dispatch — visual on suspect, moving in!'
                    : 'Yo somebody sliding on our block! Light him up!'
                );
              }
              npc.alertTimer = Math.max(npc.alertTimer, npc.isApd ? 8 : 10);
            }
          }
        }

        // Check rival armed crew NPCs within local sightlines (ignore unarmed civilians!)
        for (let j = 0; j < this.npcs.length; j++) {
          const other = this.npcs[j];
          if (!other.alive || other.isCivilian || other.faction === npc.faction) continue;
          if (npc.isApd && !other.firingRecentlyTimer) continue;
          const dx = other.x - npc.x;
          const dz = other.z - npc.z;
          const dSq = dx * dx + dz * dz;
          const otherTargetY = other.y + (other.crouching ? 1.0 : 1.35);
          if (dSq < bestDistSq && this.hasLineOfSight(npc.x, npcEyeY, npc.z, other.x, otherTargetY, other.z)) {
            bestDistSq = dSq;
            bestTargetX = other.x;
            bestTargetZ = other.z;
            bestTargetY = otherTargetY;
            targetNpc = other;
            targetIsPlayer = false;
          }
        }

        npc.cachedTargetIsPlayer = targetIsPlayer;
        npc.cachedTargetNpcId = targetNpc ? targetNpc.id : null;
      } else {
        // Reuse cached locked target on in-between frames ONLY while live wall-free LOS holds!
        if (npc.cachedTargetIsPlayer && playerAlive && hostileToPlayer) {
          const dx = this.playerX - npc.x;
          const dz = this.playerZ - npc.z;
          const dSq = dx * dx + dz * dz;
          if (
            dSq < maxSightSq &&
            this.hasLineOfSight(npc.x, npcEyeY, npc.z, this.playerX, playerTargetY, this.playerZ)
          ) {
            bestDistSq = dSq;
            bestTargetX = this.playerX;
            bestTargetZ = this.playerZ;
            bestTargetY = playerTargetY;
            targetIsPlayer = true;
          } else {
            npc.cachedTargetIsPlayer = false;
          }
        } else if (npc.cachedTargetNpcId) {
          const cached = this.npcById.get(npc.cachedTargetNpcId);
          if (cached && cached.alive) {
            const dx = cached.x - npc.x;
            const dz = cached.z - npc.z;
            const dSq = dx * dx + dz * dz;
            const cachedTargetY = cached.y + (cached.crouching ? 1.0 : 1.35);
            if (
              dSq < maxSightSq &&
              this.hasLineOfSight(npc.x, npcEyeY, npc.z, cached.x, cachedTargetY, cached.z)
            ) {
              bestDistSq = dSq;
              bestTargetX = cached.x;
              bestTargetZ = cached.z;
              bestTargetY = cachedTargetY;
              targetNpc = cached;
            } else {
              npc.cachedTargetNpcId = null;
            }
          } else {
            npc.cachedTargetNpcId = null;
          }
        }
      }

      const hasEnemy = targetIsPlayer || targetNpc !== null;
      const wantsCover = npc.reloadingTimer > 0 || npc.coverTimer > 0 || (hasEnemy && npc.hp < 58);

      // Spread-out neighborhood waypoint thinking (crews stay posted in their districts & nearby cuts!)
      npc.aiThinkTimer -= dt;
      if (npc.aiThinkTimer <= 0) {
        npc.aiThinkTimer = hasEnemy ? 1.3 + Math.random() * 1.1 : 2.8 + Math.random() * 3.0;
        npc.strafeDir = Math.random() > 0.5 ? 1 : -1;

        if (wantsCover && this.map.coverSpots.length > 0) {
          let bestSpot = this.map.coverSpots[0];
          let bestCoverDist = Infinity;
          for (const cs of this.map.coverSpots) {
            const dSq = (cs.x - npc.x) ** 2 + (cs.z - npc.z) ** 2;
            if (dSq < bestCoverDist) {
              bestCoverDist = dSq;
              bestSpot = cs;
            }
          }
          npc.targetX = bestSpot.x;
          npc.targetZ = bestSpot.z;
        } else if (npc.isApd) {
          const distToLkpSq =
            (this.lastKnownPlayerX - npc.x) ** 2 + (this.lastKnownPlayerZ - npc.z) ** 2;
          if (wantedStars >= 1 && distToLkpSq < 95 * 95) {
            // Realistic LKP search sweep — cops converge on last known block without omniscient GPS!
            const sweepRad = this.policeStatus === 'pursuit' ? 8 : 16;
            npc.targetX = THREE.MathUtils.clamp(
              this.lastKnownPlayerX + THREE.MathUtils.randFloat(-sweepRad, sweepRad),
              -195,
              195
            );
            npc.targetZ = THREE.MathUtils.clamp(
              this.lastKnownPlayerZ + THREE.MathUtils.randFloat(-sweepRad, sweepRad),
              -155,
              155
            );
          } else {
            // Calmly patrol around their own fixed city beat
            npc.targetX = THREE.MathUtils.clamp(npc.homeX + THREE.MathUtils.randFloat(-18, 18), -195, 195);
            npc.targetZ = THREE.MathUtils.clamp(npc.homeZ + THREE.MathUtils.randFloat(-18, 18), -155, 155);
          }
        } else if (npc.followingPlayer && playerAlive && npc.faction === this.playerGang) {
          const angle = (i % 4) * 1.6;
          npc.targetX = this.playerX + Math.cos(angle) * 5.2;
          npc.targetZ = this.playerZ + Math.sin(angle) * 5.2;
        } else if (npc.role === 'event_creeper') {
          // Stalk stealthily toward player's flank from nearby alley/cuts!
          const flankOffset = (i % 3 - 1) * 6.5;
          const angle = Math.atan2(this.playerZ - npc.z, this.playerX - npc.x) + Math.PI / 2;
          npc.targetX = THREE.MathUtils.clamp(this.playerX + Math.cos(angle) * flankOffset, -206, 206);
          npc.targetZ = THREE.MathUtils.clamp(this.playerZ + Math.sin(angle) * flankOffset, -166, 166);
        } else if (npc.role === 'event_raider') {
          // Push aggressively into targeted neighborhood or player's block!
          const raiderBaseX = this.activeStreetEvent ? this.activeStreetEvent.x : this.playerX;
          const raiderBaseZ = this.activeStreetEvent ? this.activeStreetEvent.z : this.playerZ;
          const spreadAngle = (i % 4) * 1.55;
          npc.targetX = THREE.MathUtils.clamp(raiderBaseX + Math.cos(spreadAngle) * 8, -206, 206);
          npc.targetZ = THREE.MathUtils.clamp(raiderBaseZ + Math.sin(spreadAngle) * 8, -166, 166);
        } else if (npc.role === 'turf_chiller' && npc.seat) {
          npc.targetX = npc.seat.standX;
          npc.targetZ = npc.seat.standZ;
        } else if (npc.role === 'block_guard') {
          const hangouts = this.map.blockHangouts[npc.faction as GangId] ?? this.map.cutWaypoints;
          if (hangouts.length > 0) {
            if (Math.random() < 0.28) {
              npc.postSpotIndex = Math.floor(Math.random() * hangouts.length);
            }
            const spot = hangouts[npc.postSpotIndex % hangouts.length];
            npc.targetX = spot.x + (Math.random() - 0.5) * 8;
            npc.targetZ = spot.z + (Math.random() - 0.5) * 8;
          }
        } else if (npc.role === 'cut_runner') {
          if (this.map.cutWaypoints.length > 0) {
            const cut = this.map.cutWaypoints[Math.floor(Math.random() * this.map.cutWaypoints.length)];
            npc.targetX = cut.x + (Math.random() - 0.5) * 6;
            npc.targetZ = cut.z + (Math.random() - 0.5) * 6;
          }
        } else {
          // Patrol around home district & adjacent boulevards (not a central Red-vs-Blue brawl)
          const hangouts = this.map.blockHangouts[npc.faction as GangId] ?? this.map.cutWaypoints;
          if (hangouts.length > 0) {
            const base = hangouts[Math.floor(Math.random() * hangouts.length)];
            npc.targetX = THREE.MathUtils.clamp(base.x + THREE.MathUtils.randFloat(-28, 28), -204, 204);
            npc.targetZ = THREE.MathUtils.clamp(base.z + THREE.MathUtils.randFloat(-28, 28), -164, 164);
          }
        }
      }

      // Instant Combat Wake-Up & Hangout Seat Relaxation for Turf Chillers!
      const isEngaged =
        hasEnemy ||
        npc.alertTimer > 0 ||
        npc.reloadingTimer > 0 ||
        npc.followingPlayer ||
        npc.flinchTimer > 0;
      let isChillingAtSeat = false;

      if (npc.seat) {
        if (isEngaged) {
          if (npc.isSeated) {
            // Immediately stand clear of couch/bench collider and draw firearm!
            npc.isSeated = false;
            const standPos = this.resolveHorizontalCollisions(npc.seat.standX, npc.seat.standZ, 0.46, 1.7);
            npc.x = standPos.x;
            npc.z = standPos.z;
          }
          if (!npc.rig.weaponRig.group.visible && (!npc.signTimer || npc.signTimer <= 0)) {
            npc.rig.weaponRig.group.visible = true;
          }
        } else {
          const distToSeat = Math.hypot(npc.seat.x - npc.x, npc.seat.z - npc.z);
          const distToStand = Math.hypot(npc.seat.standX - npc.x, npc.seat.standZ - npc.z);
          if (npc.isSeated || distToSeat < 1.15 || distToStand < 0.72) {
            isChillingAtSeat = true;
            npc.isSeated = npc.seat.kind !== 'studio_booth';
            npc.x = npc.seat.x;
            npc.z = npc.seat.z;
            npc.yaw = this.dampAngle(npc.yaw, npc.seat.yaw, 9, dt);
            if (npc.rig.weaponRig.group.visible) {
              npc.rig.weaponRig.group.visible = false;
            }
          } else {
            npc.isSeated = false;
            npc.targetX = npc.seat.standX;
            npc.targetZ = npc.seat.standZ;
          }
        }
      }

      // Movement, Tactical Cover Crouch & Sharp Burst Fire
      let moveX = 0;
      let moveZ = 0;
      npc.crouching = false;

      // Creeping ambushers stay crouched and deliberate until they close within 18m or get spotted/hit
      const isStealthCreeping =
        npc.role === 'event_creeper' &&
        npc.hp >= npc.maxHp &&
        Math.hypot(this.playerX - npc.x, this.playerZ - npc.z) > 18.5;

      if (isStealthCreeping) {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        npc.crouching = true;
        if (dist > 1.5) {
          moveX = dx / dist;
          moveZ = dz / dist;
          npc.yaw = this.dampAngle(npc.yaw, Math.atan2(-moveX, -moveZ), 9, dt);
        }
      } else if (wantsCover) {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.35) {
          moveX = dx / dist;
          moveZ = dz / dist;
          const desiredYaw = hasEnemy
            ? Math.atan2(-(bestTargetX - npc.x), -(bestTargetZ - npc.z))
            : Math.atan2(-moveX, -moveZ);
          npc.yaw = this.dampAngle(npc.yaw, desiredYaw, 10, dt);
        } else {
          npc.crouching = true;
          if (hasEnemy) {
            const desiredYaw = Math.atan2(-(bestTargetX - npc.x), -(bestTargetZ - npc.z));
            npc.yaw = this.dampAngle(npc.yaw, desiredYaw, 11, dt);
          }
        }
      } else if (hasEnemy) {
        const dx = bestTargetX - npc.x;
        const dz = bestTargetZ - npc.z;
        const dist = Math.sqrt(bestDistSq);
        const desiredYaw = Math.atan2(-dx, -dz);
        npc.yaw = this.dampAngle(npc.yaw, desiredYaw, 12, dt);

        const nx = dx / Math.max(0.01, dist);
        const nz = dz / Math.max(0.01, dist);
        const perpX = -nz * npc.strafeDir;
        const perpZ = nx * npc.strafeDir;

        const apdClosingToArrest =
          npc.isApd && targetIsPlayer && (npc.id === 'apd_0' || npc.id === 'apd_1' || wantedStars <= 2);

        if (apdClosingToArrest) {
          // Sprint straight in to arrest range (2.0m) without backing away!
          if (dist > 1.95) {
            moveX = nx * 1.05 + perpX * 0.22;
            moveZ = nz * 1.05 + perpZ * 0.22;
          }
        } else {
          moveX = perpX * 0.85;
          moveZ = perpZ * 0.85;
          if (dist > 22) {
            moveX += nx * 0.72;
            moveZ += nz * 0.72;
          } else if (dist < 8.0) {
            moveX -= nx * 0.6;
            moveZ -= nz * 0.6;
          }
          if (dist > 14 && dist < 34 && npc.burstPause <= 0 && npc.burstRemaining >= 3) {
            npc.crouching = true;
          }
        }
      } else if (isChillingAtSeat) {
        moveX = 0;
        moveZ = 0;
      } else {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.8) {
          moveX = dx / dist;
          moveZ = dz / dist;
          const desiredYaw = Math.atan2(-moveX, -moveZ);
          npc.yaw = this.dampAngle(npc.yaw, desiredYaw, 8, dt);
        }
      }

      // Realistic APD Force Escalation:
      // 1★: verbal command & non-lethal arrest unless shot at or cop assaulted
      // 2★: holds fire if surrendering (Hands Up) or holstered; uses sidearm if armed & hostile
      // 3★+: full tactical lethal force
      if (npc.isApd && targetIsPlayer) {
        this.policeSightTimer = Math.max(this.policeSightTimer, 3.6);
        this.lastKnownPlayerX = this.playerX;
        this.lastKnownPlayerZ = this.playerZ;
        this.policeStatus = 'pursuit';
      }
      const apdHoldFireForArrest =
        npc.isApd &&
        targetIsPlayer &&
        (this.activeEmote === 'hands_up' ||
          (wantedStars <= 1 && this.playerFiredRecently <= 0 && this.crimesCopAssaults === 0) ||
          (wantedStars === 2 && this.playerFiredRecently <= 0 && this.holstered));

      if (hasEnemy && !isStealthCreeping && !apdHoldFireForArrest && npc.reloadingTimer <= 0) {
        if (npc.burstPause > 0) {
          npc.burstPause -= dt;
        } else {
          npc.fireCooldown -= dt;
          if (npc.fireCooldown <= 0) {
            // Live muzzle + eye LOS gate: never shoot if a wall or corner blocks the gun barrel!
            npc.rig.weaponRig.muzzle.getWorldPosition(_bulletOrigin);
            const clearShot =
              this.hasLineOfSight(npc.x, npcEyeY, npc.z, bestTargetX, bestTargetY, bestTargetZ) &&
              this.hasLineOfSight(npc.x, npcEyeY, npc.z, _bulletOrigin.x, _bulletOrigin.y, _bulletOrigin.z) &&
              this.hasLineOfSight(_bulletOrigin.x, _bulletOrigin.y, _bulletOrigin.z, bestTargetX, bestTargetY, bestTargetZ);

            if (!clearShot) {
              npc.fireCooldown = 0.18;
            } else {
              const wSpec = WEAPONS[npc.weaponId];
              const npcEffectiveRate = Math.min(11.5, wSpec.fireRate);
              npc.fireCooldown = 1 / (npcEffectiveRate * (npc.isApd ? 0.52 : 0.72));
              npc.burstRemaining--;
              npc.magAmmo--;
              npc.rig.weaponRig.setMagAmmo?.(npc.magAmmo, npc.isApd ? 20 : 14, 0.5);

              if (npc.magAmmo <= 0) {
                npc.reloadingTimer = npc.isApd ? 2.3 : 1.85;
                npc.coverTimer = Math.max(npc.coverTimer, 2.2);
                if (npc.chatterCooldown <= 0 && Math.random() < 0.35) {
                  npc.chatterCooldown = 14;
                  this.pushChatter(
                    npc.name,
                    npc.faction,
                    npc.isApd ? 'Reloading!' : 'Mag dry — ducking behind this whip!'
                  );
                }
              } else if (npc.burstRemaining <= 0) {
                npc.burstRemaining = (npc.isApd ? 2 : 3) + Math.floor(Math.random() * 3);
                npc.burstPause = (npc.isApd ? 0.95 : 0.55) + Math.random() * 0.6;
              }
              this.fireNpcWeapon(npc, bestTargetX, bestTargetY, bestTargetZ, targetIsPlayer, targetNpc);
            }
          }
        }
      }

      const moveLen = Math.hypot(moveX, moveZ);
      if (moveLen > 0.05) {
        const spd = isStealthCreeping
          ? 2.85
          : npc.isApd
          ? hasEnemy
            ? 3.45
            : 2.0
          : wantsCover
          ? 5.3
          : hasEnemy
          ? 3.85
          : npc.role === 'event_raider'
          ? 4.45
          : npc.role === 'block_guard'
          ? 2.5
          : 4.1;
        const stepX = (moveX / moveLen) * spd * dt;
        const stepZ = (moveZ / moveLen) * spd * dt;
        const resolved = this.resolveHorizontalCollisions(npc.x + stepX, npc.z + stepZ, 0.48, 1.7);
        npc.x = resolved.x;
        npc.z = resolved.z;
        npc.walkPhase += dt * (isStealthCreeping ? 5.6 : hasEnemy ? 8.8 : npc.role === 'block_guard' ? 6.0 : 9.2);
      }

      npc.rig.root.position.set(npc.x, 0, npc.z);
      npc.rig.root.rotation.y = npc.yaw;

      const isSeatedPose = Boolean(npc.isSeated && isChillingAtSeat);
      npc.rig.bodyHitbox.position.y = isSeatedPose ? 0.56 : npc.crouching ? 0.54 : 0.72;
      npc.rig.headHitbox.position.y = isSeatedPose ? 1.32 : npc.crouching ? 1.46 : 1.72;

      // Distance culling & animation LOD: hide NPCs beyond fog horizon & throttle distant 2-bone IK
      const npcDistSq = (npc.x - this.playerX) ** 2 + (npc.z - this.playerZ) ** 2;
      const maxNpcVisSq = this.timeOfDay === 'overcast' ? 168 * 168 : 245 * 245;
      const isNpcVisible = npcDistSq < maxNpcVisSq;
      if (npc.rig.root.visible !== isNpcVisible) {
        npc.rig.root.visible = isNpcVisible;
      }

      // Standing block guards also casually smoke & sip double cups when idle on their turf!
      const isStandingChill =
        !isChillingAtSeat &&
        !isEngaged &&
        !npc.isApd &&
        moveLen <= 0.05 &&
        Boolean(npc.chillHabit && npc.chillHabit !== 'none');
      const isActivelyChilling = isChillingAtSeat || isStandingChill;

      if (!npc.signTimer || npc.signTimer <= 0) {
        const shouldHideGun = isActivelyChilling;
        if (npc.rig.weaponRig.group.visible === shouldHideGun) {
          npc.rig.weaponRig.group.visible = !shouldHideGun;
        }
      }

      if (isActivelyChilling) {
        npc.chillPhase = ((npc.chillPhase ?? 0) + dt) % 9.0;
        const habit = npc.chillHabit ?? 'both';
        // Rising grey-white blunt smoke puffs & exhale clouds when player is nearby
        if (isNpcVisible && npcDistSq < 36 * 36 && (habit === 'smoke' || habit === 'both')) {
          npc.smokePuffCooldown = (npc.smokePuffCooldown ?? 0.6) - dt;
          if (npc.smokePuffCooldown <= 0) {
            const isExhale = npc.chillPhase > 2.95 && npc.chillPhase < 4.15;
            npc.smokePuffCooldown = isExhale ? 0.32 : 0.95 + Math.random() * 0.5;
            if (isExhale) {
              const mouthY = isSeatedPose ? (npc.seat?.seatY ?? 0.54) + 0.72 : 1.56;
              _smokeOrigin.set(
                npc.x - Math.sin(npc.yaw) * 0.24,
                mouthY,
                npc.z - Math.cos(npc.yaw) * 0.24
              );
              this.spawnSmokePuff(
                _smokeOrigin,
                0.12,
                0.52,
                1.35,
                0xdce1e8,
                -Math.sin(npc.yaw) * 0.32,
                0.38,
                -Math.cos(npc.yaw) * 0.32,
                1.35,
                0.38
              );
            } else if (npc.rig.bluntTip) {
              npc.rig.bluntTip.getWorldPosition(_smokeOrigin);
              this.spawnSmokePuff(_smokeOrigin, 0.045, 0.24, 1.0, 0xd4d8e0, 0, 0.26, 0, 1.3, 0.24);
            }
          }
        }
        // Ambient studio & turf hangout chatter when player is nearby
        if (isChillingAtSeat && npcDistSq < 13 * 13 && npc.chatterCooldown <= 0 && Math.random() < 0.025) {
          npc.chatterCooldown = 18 + Math.random() * 14;
          const lines =
            npc.seat?.kind === 'studio_booth'
              ? [
                  'Run that beat back, this verse going crazy!',
                  'Turn the headphones up in the booth, Metro!',
                  'Grape St. mixtape bout to go platinum!',
                ]
              : npc.seat?.kind === 'studio_chair'
              ? [
                  'Punch back in on bar 16, that 808 hitting hard.',
                  'Pouring up a four while I mix these vocals.',
                  'That hook hard bro, keep rolling the tape.',
                ]
              : [
                  'Pass that Backwood over here bro.',
                  'Sipping this muddy double-cup, chilling on the turf.',
                  'Posted on the couch, block quiet right now.',
                  'Roll another wood up before we slide.',
                ];
          this.pushChatter(npc.name, npc.faction, lines[Math.floor(Math.random() * lines.length)]);
        }
      }

      if (isNpcVisible && (npcDistSq < 5625 || (this.frameCounter + i) % 3 === 0)) {
        const animDt = npcDistSq < 5625 ? dt : dt * 3;
        if (npc.signTimer && npc.signTimer > 0 && !npc.isApd && !npc.isCivilian) {
          npc.signTimer = Math.max(0, npc.signTimer - animDt);
          npc.rig.weaponRig.group.visible = false;
          if (npc.rig.bluntProp && npc.rig.bluntProp.visible) npc.rig.bluntProp.visible = false;
          if (npc.rig.leanCupProp && npc.rig.leanCupProp.visible) npc.rig.leanCupProp.visible = false;
          this.applyEmoteRigPose(
            npc.rig,
            npc.faction as GangId,
            'gang_sign',
            this.breatheTime + i * 0.7,
            animDt
          );
          if (npc.signTimer <= 0) {
            npc.rig.weaponRig.group.visible = !isActivelyChilling;
            npc.rig.applyHandPose?.('relaxed');
          }
        } else {
          const animMode =
            npc.reloadingTimer > 0
              ? 'reloading'
              : isChillingAtSeat && npc.seat?.kind === 'studio_booth'
              ? 'studio_mic'
              : isActivelyChilling
              ? 'chill'
              : 'armed';
          this.animateCharacterRig(npc.rig, {
            dt: animDt,
            walkPhase: npc.walkPhase,
            moving: moveLen > 0.05,
            sprinting: wantsCover && moveLen > 0.05,
            crouching: npc.crouching,
            pitch: 0,
            mode: animMode,
            recoilKick: npc.muzzleFlashTimer > 0 ? 0.14 : 0,
            breatheOffset: i * 0.85,
            seated: isSeatedPose,
            seatY: npc.seat?.seatY,
            chillHabit: isActivelyChilling ? npc.chillHabit : 'none',
            chillPhase: npc.chillPhase,
          });
        }
        if (npc.flinchTimer > 0) {
          this.applyHitZoneFlinch(npc.rig, npc.flinchZone, npc.flinchTimer);
        }
      }
    }
  }

  private applyHitZoneFlinch(rig: CharacterRig, zone: HitZone, timer: number): void {
    const f = Math.sin(THREE.MathUtils.clamp(timer / 0.26, 0, 1) * Math.PI);
    if (zone === 'head') {
      rig.headGroup.rotation.x -= 0.56 * f;
      rig.torsoPivot.rotation.x -= 0.18 * f;
    } else if (zone === 'leftArm') {
      rig.leftArm.rotation.z -= 0.48 * f;
      rig.torsoPivot.rotation.y += 0.26 * f;
    } else if (zone === 'rightArm') {
      rig.rightArm.rotation.z += 0.48 * f;
      rig.torsoPivot.rotation.y -= 0.26 * f;
    } else if (zone === 'leftLeg' || zone === 'rightLeg') {
      rig.bodyGroup.position.y -= 0.14 * f;
      rig.torsoPivot.rotation.x += 0.24 * f;
    } else {
      rig.torsoPivot.rotation.x += 0.36 * f;
      rig.headGroup.rotation.x -= 0.24 * f;
    }
  }

  private fireNpcWeapon(
    npc: NpcActor,
    tx: number,
    ty: number,
    tz: number,
    targetIsPlayer: boolean,
    targetNpc: NpcActor | null
  ): void {
    const spec = WEAPONS[npc.weaponId];
    npc.muzzleFlashTimer = 0.055;
    npc.firingRecentlyTimer = 0.7;
    npc.rig.weaponRig.muzzle.getWorldPosition(_bulletOrigin);

    const npcEyeY = npc.y + (npc.crouching ? 1.12 : 1.46);
    // Final hard wall guard: if muzzle clipped behind a wall corner, abort without shooting through it
    if (!this.hasLineOfSight(npc.x, npcEyeY, npc.z, _bulletOrigin.x, _bulletOrigin.y, _bulletOrigin.z)) {
      return;
    }

    npc.rig.weaponRig.muzzleFlash.visible = true;
    npc.rig.weaponRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;

    const distToPlayer = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
    this.sound.playGunshot(npc.weaponId, distToPlayer);

    const dist = Math.hypot(tx - npc.x, tz - npc.z);
    const spread = (npc.isApd ? 0.34 : 0.42) + dist * 0.032;
    _bulletEnd.set(
      tx + (Math.random() - 0.5) * spread,
      ty + (Math.random() - 0.5) * (spread * 0.6),
      tz + (Math.random() - 0.5) * spread
    );

    // Raycast bullet path against ALL solid walls, buildings, cars, and cover!
    const shotDist = _bulletOrigin.distanceTo(_bulletEnd);
    if (shotDist > 0.05) {
      _bulletDir.subVectors(_bulletEnd, _bulletOrigin).divideScalar(shotDist);
      const wallHitDist = this.raycastBulletObstruction(_bulletOrigin, _bulletDir, shotDist);
      if (wallHitDist !== null) {
        _bulletEnd.copy(_bulletOrigin).addScaledVector(_bulletDir, wallHitDist);
        this.spawnTracer(_bulletOrigin, _bulletEnd, spec.tracerColor, 0.065);
        this.spawnSparks(_bulletEnd, 0xffd27a, 3);
        if (Math.random() < 0.45) {
          this.spawnSmokePuff(_bulletEnd, 0.22, 0.85, 0.35, 0xc7c3bc);
        }
        return;
      }
    }

    this.spawnTracer(_bulletOrigin, _bulletEnd, spec.tracerColor, 0.065);

    // Harder GTA-level gunfight lethality for rival crews; patrolling APD fires measured, less oppressive bursts
    const crouchBonus = npc.crouching ? 0.08 : 0;
    const baseAcc = npc.isApd ? 0.46 : 0.66;
    const hitChance = Math.max(npc.isApd ? 0.16 : 0.24, baseAcc + crouchBonus - dist * 0.0068);

    if (Math.random() < hitChance) {
      if (targetIsPlayer) {
        const playerCrouch = this.keys.has('KeyC') || this.keys.has('ControlLeft');
        const livePy = this.playerY + (playerCrouch ? 0.98 : 1.36);
        if (!this.hasLineOfSight(_bulletOrigin.x, _bulletOrigin.y, _bulletOrigin.z, this.playerX, livePy, this.playerZ)) {
          return;
        }
        const playerCrouchReduce = playerCrouch ? 0.82 : 1.0;
        const dmg = Math.round(spec.damage * (npc.isApd ? 0.4 : 0.56) * playerCrouchReduce);
        this.damagePlayer(dmg, npc.x, npc.z, npc.name, npc.faction, spec.shortName);
      } else if (targetNpc && targetNpc.alive) {
        const liveNy = targetNpc.y + (targetNpc.crouching ? 1.0 : 1.35);
        if (!this.hasLineOfSight(_bulletOrigin.x, _bulletOrigin.y, _bulletOrigin.z, targetNpc.x, liveNy, targetNpc.z)) {
          return;
        }
        const isHeadshot = Math.random() < (npc.isApd ? 0.12 : 0.16);
        const dmg = isHeadshot ? 999 : Math.round(spec.damage * 0.78);
        _v3.set(targetNpc.x, isHeadshot ? 1.58 : 1.12, targetNpc.z);
        this.spawnBloodBurst(
          _v3,
          targetNpc.x - npc.x,
          targetNpc.z - npc.z,
          isHeadshot ? 1.55 : 0.85,
          0
        );
        this.damageNpc(
          targetNpc,
          dmg,
          npc.name,
          npc.faction,
          spec.shortName,
          isHeadshot,
          false,
          _v3,
          npc.x,
          npc.z
        );
      }
    }
  }

  // --- DYNAMIC RANDOM STREET EVENTS (RIVAL DRIVE-BYS, OPPS CREEPING THRU, TURF RAIDS) ---

  private clearStreetEvent(): void {
    const ev = this.activeStreetEvent;
    if (!ev) return;

    if (ev.vehicle) {
      this.scene.remove(ev.vehicle.group);
      (ev.vehicle.leftFlash.material as THREE.SpriteMaterial).dispose();
      (ev.vehicle.rightFlash.material as THREE.SpriteMaterial).dispose();
    }
    this.driveByHitboxes.length = 0;

    if (ev.npcIds.length > 0) {
      const idSet = new Set(ev.npcIds);
      for (const id of ev.npcIds) {
        const npc = this.npcById.get(id);
        if (npc) {
          this.scene.remove(npc.rig.root);
          this.npcById.delete(id);
        }
      }
      this.npcs = this.npcs.filter((n) => !idSet.has(n.id));
      this.npcHitboxes = this.npcHitboxes.filter(
        (hb) => !idSet.has(hb.userData.npcId as string)
      );
    }

    this.activeStreetEvent = null;
  }

  private spawnEventNpc(
    faction: GangId,
    x: number,
    z: number,
    role: 'event_creeper' | 'event_raider',
    eventId: number,
    index: number
  ): NpcActor {
    const id = `ev_${eventId}_${index}`;
    const weapons: WeaponId[] = ['glock_switch', 'draco', 'arp'];
    const weaponId = weapons[(eventId + index) % weapons.length];
    const rig = buildCharacterModel(
      faction,
      weaponId,
      this.textures.contactShadow,
      index + 3,
      id,
      this.textures.woodGrain,
      this.textures.fabricNormal,
      this.textures.metalNormal,
      this.textures.glowHalo,
      this.pbrMaps
    );

    const safe = this.resolveHorizontalCollisions(
      THREE.MathUtils.clamp(x, -204, 204),
      THREE.MathUtils.clamp(z, -164, 164),
      0.55,
      1.7
    );
    rig.root.position.set(safe.x, 0, safe.z);
    this.scene.add(rig.root);
    this.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);

    const names = GANGS[faction].npcNames;
    const prefix = role === 'event_creeper' ? 'Creeper' : 'Raider';
    const baseName = names[(eventId + index) % names.length];

    const npc: NpcActor = {
      id,
      name: `${baseName} (${prefix})`,
      faction,
      isApd: false,
      isCivilian: false,
      weaponId,
      rig,
      x: safe.x,
      y: 0,
      z: safe.z,
      homeX: safe.x,
      homeZ: safe.z,
      yaw: Math.atan2(-(this.playerX - safe.x), -(this.playerZ - safe.z)),
      hp: 95,
      maxHp: 95,
      alive: true,
      respawnTimer: 0,
      targetX: this.playerX,
      targetZ: this.playerZ,
      aiThinkTimer: 0.25,
      fireCooldown: 0.4 + Math.random() * 0.35,
      burstRemaining: 4,
      burstPause: 0,
      magAmmo: 16,
      reloadingTimer: 0,
      crouching: role === 'event_creeper',
      coverTimer: 0,
      panicTimer: 0,
      chatterCooldown: 8,
      strafeDir: index % 2 === 0 ? 1 : -1,
      walkPhase: Math.random() * Math.PI * 2,
      muzzleFlashTimer: 0,
      hitFlashTimer: 0,
      firingRecentlyTimer: 0,
      followingPlayer: false,
      deathTilt: 0,
      deadBodyTimer: 0,
      flinchTimer: 0,
      flinchZone: 'torso',
      deathFallPitch: Math.PI / 2,
      deathFallRoll: 0,
      role,
      alertTimer: role === 'event_raider' ? 22 : 0,
      postSpotIndex: 0,
      isEventNpc: true,
      eventId,
    };

    this.npcs.push(npc);
    this.npcById.set(id, npc);
    return npc;
  }

  private triggerRandomStreetEvent(): void {
    const rivals = GANG_ORDER.filter((g) => g !== this.playerGang);
    const faction = rivals[Math.floor(Math.random() * rivals.length)];
    const pool: StreetEventType[] = ['driveby', 'creeping', 'turf_raid'];
    const filtered = this.lastStreetEventType
      ? pool.filter((t) => t !== this.lastStreetEventType)
      : pool;
    // Slightly weight drive-bys & creeping ambushes so players see them frequently
    const pick =
      filtered[Math.floor(Math.random() * filtered.length)] ?? 'driveby';
    this.lastStreetEventType = pick;

    if (pick === 'driveby') {
      this.spawnDriveByEvent(faction);
    } else if (pick === 'creeping') {
      this.spawnCreepingAmbushEvent(faction);
    } else {
      this.spawnTurfRaidEvent(faction);
    }
  }

  private spawnDriveByEvent(faction: GangId): void {
    const gang = GANGS[faction];
    const eventId = this.nextStreetEventId++;

    // Pick closest main road axis (vertical X avenue or horizontal Z avenue) to player
    const xRoads = [-152, -72, 0, 72, 152];
    const zRoads = [-112, 0, 112];

    let bestXRoad = xRoads[0];
    let bestXDist = Infinity;
    for (const rx of xRoads) {
      const d = Math.abs(this.playerX - rx);
      if (d < bestXDist) {
        bestXDist = d;
        bestXRoad = rx;
      }
    }

    let bestZRoad = zRoads[0];
    let bestZDist = Infinity;
    for (const rz of zRoads) {
      const d = Math.abs(this.playerZ - rz);
      if (d < bestZDist) {
        bestZDist = d;
        bestZRoad = rz;
      }
    }

    const useXAxis = bestZDist <= bestXDist; // driving along X (on a Z road) vs driving along Z (on an X road)
    const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    let startX = 0;
    let startZ = 0;
    let endCoord = 0;
    let yaw = 0;

    if (useXAxis) {
      // Driving East (+X) or West (-X) along bestZRoad in proper lane offset
      const laneOffset = dir === 1 ? 3.2 : -3.2;
      startZ = bestZRoad + laneOffset;
      startX = THREE.MathUtils.clamp(this.playerX - dir * 82, -214, 214);
      endCoord = dir === 1 ? 218 : -218;
      yaw = Math.atan2(-dir, 0);
    } else {
      // Driving South (+Z) or North (-Z) along bestXRoad in proper lane offset
      const laneOffset = dir === 1 ? -3.2 : 3.2;
      startX = bestXRoad + laneOffset;
      startZ = THREE.MathUtils.clamp(this.playerZ - dir * 78, -174, 174);
      endCoord = dir === 1 ? 178 : -178;
      yaw = Math.atan2(0, -dir);
    }

    const style = Math.random() > 0.45 ? 'charger' : 'suv';
    const isSuv = style === 'suv';
    const group = buildVehicleModel(
      gang.carColor,
      style,
      this.textures.contactShadow,
      this.textures.glowHalo,
      this.textures.tireNormal,
      {
        underglowColor: gang.underglowHex,
        goldTrim: faction === 'westend' || faction === 'oldnatl',
        openSideWindows: true,
      }
    );
    group.position.set(startX, 0, startZ);
    group.rotation.y = yaw;

    // Visible Gang Driver behind the steering wheel + 2 Articulated Drive-By Shooters hanging out the open windows!
    const driver = buildVehicleDriver(faction, eventId, isSuv);
    group.add(driver);

    const leftShooter = buildDriveByShooter(
      faction,
      -1,
      isSuv,
      'draco',
      eventId + 1,
      this.textures.woodGrain,
      this.textures.metalNormal,
      this.textures.glowHalo
    );
    const rightShooter = buildDriveByShooter(
      faction,
      1,
      isSuv,
      'glock_switch',
      eventId + 2,
      this.textures.woodGrain,
      this.textures.metalNormal,
      this.textures.glowHalo
    );
    group.add(leftShooter.root, rightShooter.root);

    // Shootable hitbox attached to vehicle
    const hitbox = new THREE.Mesh(this.driveByHitboxGeo, this.driveByHitboxMat);
    hitbox.position.set(0, 0.96, 0);
    hitbox.userData = { driveById: eventId };
    group.add(hitbox);

    // Side-window muzzle flash sprites positioned directly at each hanging-out shooter's weapon muzzle
    const makeFlash = (sx: number) => {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.glowHalo,
        color: 0xffc857,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.scale.set(0.75, 0.75, 1);
      spr.position.set(sx, isSuv ? 1.62 : 1.38, 0.25);
      spr.visible = false;
      group.add(spr);
      return spr;
    };

    const leftFlash = makeFlash(-1.35);
    const rightFlash = makeFlash(1.35);

    this.scene.add(group);
    this.driveByHitboxes = [hitbox];

    const vehicle: DriveByVehicle = {
      id: eventId,
      faction,
      group,
      hitbox,
      leftFlash,
      rightFlash,
      leftShooter,
      rightShooter,
      leftLean: 0,
      rightLean: 0,
      recoilKick: 0,
      x: startX,
      z: startZ,
      yaw,
      axis: useXAxis ? 'x' : 'z',
      dir,
      endCoord,
      hp: 260,
      maxHp: 260,
      speed: 19,
      fireCooldown: 0.25,
      burstLeft: 6,
      burstPause: 0,
      flashTimer: 0,
      firingRecently: 0,
      smokeAccum: 0,
      honkedNear: false,
      wrecked: false,
      wreckTimer: 0,
    };

    this.activeStreetEvent = {
      id: eventId,
      type: 'driveby',
      title: `${gang.shortName} DRIVE-BY`,
      subtitle: 'Light up their whip before they peel off the block',
      faction,
      x: startX,
      z: startZ,
      total: 1,
      rewardCash: 450,
      rewardRep: 75,
      timeLeft: 26,
      npcIds: [],
      vehicle,
    };

    this.sound.playDriveByAlert();
    this.pushChatter(
      GANGS[this.playerGang].npcNames[0],
      this.playerGang,
      `Heads down! ${gang.name} sliding down the ave in a ${style === 'suv' ? 'truck' : 'Charger'} — DRIVE-BY!`
    );
    this.showBanner(`INCOMING ${gang.shortName} DRIVE-BY · SHOOT THE WHIP FOR +$450`);
    this.emitHud();
  }

  private spawnCreepingAmbushEvent(faction: GangId): void {
    const gang = GANGS[faction];
    const eventId = this.nextStreetEventId++;
    const squadSize = 3;

    // Pick a nearby street corner/cut 34–44m away from player
    const baseAngle = Math.random() * Math.PI * 2;
    const dist = 36 + Math.random() * 8;
    const anchorX = THREE.MathUtils.clamp(this.playerX + Math.cos(baseAngle) * dist, -196, 196);
    const anchorZ = THREE.MathUtils.clamp(this.playerZ + Math.sin(baseAngle) * dist, -156, 156);

    const npcIds: string[] = [];
    for (let i = 0; i < squadSize; i++) {
      const spread = (i - 1) * 4.5;
      const sx = anchorX - Math.sin(baseAngle) * spread;
      const sz = anchorZ + Math.cos(baseAngle) * spread;
      const npc = this.spawnEventNpc(faction, sx, sz, 'event_creeper', eventId, i);
      npcIds.push(npc.id);
    }

    this.activeStreetEvent = {
      id: eventId,
      type: 'creeping',
      title: `${gang.shortName} CREEPING THRU`,
      subtitle: 'Rival hit squad sneaking through the cuts toward you',
      faction,
      x: anchorX,
      z: anchorZ,
      total: squadSize,
      rewardCash: 350,
      rewardRep: 60,
      timeLeft: 55,
      npcIds,
      vehicle: null,
    };

    this.sound.playEventWarning();
    this.pushChatter(
      GANGS[this.playerGang].npcNames[1],
      this.playerGang,
      `Watch your six — ${gang.name} shooters creeping thru the alley on foot!`
    );
    this.showBanner(`${gang.shortName} CREEPING THRU · DROP ALL ${squadSize} FOR +$350`);
    this.emitHud();
  }

  private spawnTurfRaidEvent(faction: GangId): void {
    const gang = GANGS[faction];
    const eventId = this.nextStreetEventId++;
    const squadSize = 3;

    // Prefer a player-owned hood or closest zone to player
    const playerZones = this.territories.filter((t) => t.owner === this.playerGang);
    const targetZone =
      playerZones.length > 0
        ? playerZones[Math.floor(Math.random() * playerZones.length)]
        : this.territories[Math.floor(Math.random() * this.territories.length)];

    const zx = (targetZone.minX + targetZone.maxX) * 0.5;
    const zz = (targetZone.minZ + targetZone.maxZ) * 0.5;

    const npcIds: string[] = [];
    for (let i = 0; i < squadSize; i++) {
      const ang = (i / squadSize) * Math.PI * 2;
      const npc = this.spawnEventNpc(
        faction,
        zx + Math.cos(ang) * 9,
        zz + Math.sin(ang) * 9,
        'event_raider',
        eventId,
        i
      );
      npcIds.push(npc.id);
    }

    this.activeStreetEvent = {
      id: eventId,
      type: 'turf_raid',
      title: `${gang.shortName} SPINNING ${targetZone.name.toUpperCase()}`,
      subtitle: 'Clear the rival raid crew before they flip the block',
      faction,
      x: zx,
      z: zz,
      total: squadSize,
      rewardCash: 400,
      rewardRep: 65,
      timeLeft: 60,
      npcIds,
      vehicle: null,
      targetZoneId: targetZone.id,
    };

    this.sound.playEventWarning();
    this.pushChatter(
      GANGS[this.playerGang].npcNames[2] ?? GANGS[this.playerGang].npcNames[0],
      this.playerGang,
      `${gang.name} just pulled up on ${targetZone.name}! Slide over and defend the turf!`
    );
    this.showBanner(`TURF RAID ON ${targetZone.name.toUpperCase()} · DEFEND FOR +$400`);
    this.emitHud();
  }

  private damageDriveByVehicle(amount: number, hitPoint: THREE.Vector3): boolean {
    const ev = this.activeStreetEvent;
    if (!ev || !ev.vehicle || ev.vehicle.wrecked) return false;
    const car = ev.vehicle;
    car.hp = Math.max(0, car.hp - amount);

    if (car.hp <= 0) {
      car.wrecked = true;
      car.wreckTimer = 2.6;
      car.leftFlash.visible = false;
      car.rightFlash.visible = false;
      this.driveByHitboxes.length = 0;

      const dist = Math.hypot(car.x - this.playerX, car.z - this.playerZ);
      this.sound.playVehicleExplosion(dist);
      this.cameraShake = Math.min(0.18, this.cameraShake + Math.max(0.04, 0.18 - dist * 0.002));

      // Fiery explosion spark + dark smoke burst
      const blastPos = _v1.set(car.x, 1.15, car.z);
      this.spawnSparks(blastPos, 0xff6b1a, 18);
      this.spawnSparks(hitPoint, 0xffd27a, 10);
      for (let s = 0; s < 5; s++) {
        this.spawnSmokePuff(
          _v2.set(car.x + (Math.random() - 0.5) * 2.5, 1.0 + Math.random() * 1.2, car.z + (Math.random() - 0.5) * 2.5),
          0.9,
          3.4,
          1.45,
          s < 2 ? 0xff7b22 : 0x26282e
        );
      }

      // Drop loot + payout
      this.spawnPickup(car.x, car.z, 'cash');
      this.spawnPickup(car.x + 1.2, car.z - 0.8, 'armor');

      this.playerKills++;
      this.playerStreak++;
      this.bodiesThisLife++;
      if (this.bodiesThisLife > this.bestBodiesInLife) {
        this.bestBodiesInLife = this.bodiesThisLife;
      }
      this.playerCash += ev.rewardCash;
      this.playerRep += ev.rewardRep;
      this.sound.playEventCleared();
      this.registerCombatKill({
        isHeadshot: false,
        isVehicle: true,
        cashReward: ev.rewardCash,
      });
      this.showBanner(`DRIVE-BY WRECKED · +$${ev.rewardCash} · +${ev.rewardRep} Rep`);
      this.emitHud();
      return true;
    }

    return false;
  }

  private checkStreetEventSquadCleared(): void {
    const ev = this.activeStreetEvent;
    if (!ev || ev.type === 'driveby') return;

    let aliveCount = 0;
    for (const id of ev.npcIds) {
      const npc = this.npcById.get(id);
      if (npc && npc.alive) aliveCount++;
    }

    if (aliveCount === 0) {
      this.playerCash += ev.rewardCash;
      this.playerRep += ev.rewardRep;
      this.sound.playEventCleared();
      const label =
        ev.type === 'creeping' ? 'AMBUSH SHUT DOWN' : 'BLOCK DEFENDED';
      this.showBanner(`${label} · +$${ev.rewardCash} · +${ev.rewardRep} Rep`);
      this.pushChatter(
        GANGS[this.playerGang].npcNames[0],
        this.playerGang,
        `Good work — ${GANGS[ev.faction].shortName} shooters handled. Block is clear.`
      );
      this.clearStreetEvent();
      this.nextStreetEventTimer = 24 + Math.random() * 12;
      this.emitHud();
    }
  }

  private updateStreetEvents(dt: number): void {
    if (this.phase !== 'playing') return;

    if (!this.activeStreetEvent) {
      this.nextStreetEventTimer -= dt;
      if (this.nextStreetEventTimer <= 0) {
        this.triggerRandomStreetEvent();
      }
      return;
    }

    const ev = this.activeStreetEvent;
    ev.timeLeft -= dt;

    // 1. Update Rival Drive-By Vehicle
    if (ev.vehicle) {
      const car = ev.vehicle;

      if (car.wrecked) {
        car.wreckTimer -= dt;
        car.smokeAccum += dt;
        // Collapse leaning shooters back inside wrecked cabin
        car.leftLean = THREE.MathUtils.damp(car.leftLean, 0, 8, dt);
        car.rightLean = THREE.MathUtils.damp(car.rightLean, 0, 8, dt);
        car.leftShooter.weaponRig.muzzleFlash.visible = false;
        car.rightShooter.weaponRig.muzzleFlash.visible = false;
        car.leftShooter.setPose(car.leftLean, Math.PI * 0.5, -0.3, 0);
        car.rightShooter.setPose(car.rightLean, -Math.PI * 0.5, -0.3, 0);
        // Tilt wrecked chassis slightly & billow dark smoke
        car.group.rotation.z = THREE.MathUtils.damp(car.group.rotation.z, 0.14, 5, dt);
        if (car.smokeAccum >= 0.18) {
          car.smokeAccum = 0;
          this.spawnSmokePuff(
            _v1.set(car.x + (Math.random() - 0.5) * 1.4, 1.35, car.z + (Math.random() - 0.5) * 1.4),
            0.55,
            2.3,
            1.1,
            0x2a2c32
          );
        }
        if (car.wreckTimer <= 0) {
          this.clearStreetEvent();
          this.nextStreetEventTimer = 24 + Math.random() * 12;
          this.emitHud();
        }
        return;
      }

      if (car.flashTimer > 0) {
        car.flashTimer -= dt;
        if (car.flashTimer <= 0) {
          car.leftFlash.visible = false;
          car.rightFlash.visible = false;
          car.leftShooter.weaponRig.muzzleFlash.visible = false;
          car.rightShooter.weaponRig.muzzleFlash.visible = false;
        }
      }
      car.recoilKick = THREE.MathUtils.damp(car.recoilKick, 0, 18, dt);
      if (car.firingRecently > 0) car.firingRecently -= dt;

      const distToPlayer = Math.hypot(this.playerX - car.x, this.playerZ - car.z);

      // Slow down to menacing cruise while passing player to unleash drive-by bursts, then peel out!
      const alongPlayer =
        car.axis === 'x'
          ? (this.playerX - car.x) * car.dir
          : (this.playerZ - car.z) * car.dir;
      const inPassZone = alongPlayer > -28 && alongPlayer < 40 && distToPlayer < 65;
      const targetSpeed = inPassZone ? 9.6 : alongPlayer < -28 ? 25.5 : 19.5;
      car.speed = THREE.MathUtils.damp(car.speed, targetSpeed, 3.2, dt);

      if (car.axis === 'x') {
        car.x += car.dir * car.speed * dt;
      } else {
        car.z += car.dir * car.speed * dt;
      }
      car.group.position.set(car.x, 0, car.z);
      ev.x = car.x;
      ev.z = car.z;

      // Animate shooters dynamically leaning OUT the open window on the player-facing side & aiming at player!
      const relX = this.playerX - car.x;
      const relZ = this.playerZ - car.z;
      const sideDot = Math.cos(car.yaw) * relX - Math.sin(car.yaw) * relZ;
      const wantLeanOut = distToPlayer < 62;
      const targetRightLean = wantLeanOut && sideDot >= 0 ? 1 : 0;
      const targetLeftLean = wantLeanOut && sideDot < 0 ? 1 : 0;
      car.rightLean = THREE.MathUtils.damp(car.rightLean, targetRightLean, 7.5, dt);
      car.leftLean = THREE.MathUtils.damp(car.leftLean, targetLeftLean, 7.5, dt);
      const worldAimYaw = Math.atan2(-relX, -relZ);
      let localAimYaw = worldAimYaw - car.yaw;
      while (localAimYaw > Math.PI) localAimYaw -= Math.PI * 2;
      while (localAimYaw < -Math.PI) localAimYaw += Math.PI * 2;
      const aimPitch = Math.atan2((this.playerY + 1.25) - 1.5, Math.max(2, distToPlayer));
      car.rightShooter.setPose(car.rightLean, localAimYaw, aimPitch, sideDot >= 0 ? car.recoilKick : 0);
      car.leftShooter.setPose(car.leftLean, localAimYaw, aimPitch, sideDot < 0 ? car.recoilKick : 0);

      if (!car.honkedNear && distToPlayer < 48) {
        car.honkedNear = true;
        this.sound.playDriveByAlert();
      }

      // Damaged car emits warning engine smoke
      car.smokeAccum += dt;
      if (car.hp < car.maxHp * 0.65 && car.smokeAccum >= 0.14) {
        car.smokeAccum = 0;
        this.spawnSmokePuff(
          _v1.set(car.x, 1.15, car.z),
          0.35,
          1.45,
          0.75,
          car.hp < car.maxHp * 0.3 ? 0x2c2e34 : 0x9ca3af
        );
      }

      // Window drive-by burst firing directly from the hanging-out shooter's 3D weapon muzzle!
      if (distToPlayer < 52) {
        if (car.burstPause > 0) {
          car.burstPause -= dt;
        } else {
          car.fireCooldown -= dt;
          if (car.fireCooldown <= 0) {
            car.fireCooldown = 0.135;
            car.burstLeft--;
            if (car.burstLeft <= 0) {
              car.burstLeft = 5 + Math.floor(Math.random() * 4);
              car.burstPause = 0.65 + Math.random() * 0.45;
            }

            // Pick target: verify clear LOS from actual hanging-out weapon muzzle to player!
            const playerCrouch = this.keys.has('KeyC') || this.keys.has('ControlLeft');
            const playerAimY = this.playerY + (playerCrouch ? 0.98 : 1.34);
            const activeShooter = sideDot >= 0 ? car.rightShooter : car.leftShooter;
            const flash = sideDot >= 0 ? car.rightFlash : car.leftFlash;
            activeShooter.weaponRig.muzzle.getWorldPosition(_bulletOrigin);

            const canHitPlayer =
              this.hasLineOfSight(car.x, 1.4, car.z, this.playerX, playerAimY, this.playerZ) &&
              this.hasLineOfSight(
                _bulletOrigin.x,
                _bulletOrigin.y,
                _bulletOrigin.z,
                this.playerX,
                playerAimY,
                this.playerZ
              );

            if (canHitPlayer) {
              activeShooter.weaponRig.muzzleFlash.visible = true;
              activeShooter.weaponRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
              flash.visible = false;
              car.recoilKick = 1.0;
              car.flashTimer = 0.055;
              car.firingRecently = 0.6;

              const spread = 0.55 + distToPlayer * 0.04;
              _bulletEnd.set(
                this.playerX + (Math.random() - 0.5) * spread,
                playerAimY + (Math.random() - 0.5) * 0.45,
                this.playerZ + (Math.random() - 0.5) * spread
              );

              const shotDist = _bulletOrigin.distanceTo(_bulletEnd);
              let blockedByWall = false;
              if (shotDist > 0.05) {
                _bulletDir.subVectors(_bulletEnd, _bulletOrigin).divideScalar(shotDist);
                const wallHitDist = this.raycastBulletObstruction(_bulletOrigin, _bulletDir, shotDist);
                if (wallHitDist !== null) {
                  _bulletEnd.copy(_bulletOrigin).addScaledVector(_bulletDir, wallHitDist);
                  this.spawnSparks(_bulletEnd, 0xffd27a, 3);
                  blockedByWall = true;
                }
              }

              this.spawnTracer(_bulletOrigin, _bulletEnd, WEAPONS.glock_switch.tracerColor, 0.07);
              this.sound.playGunshot('glock_switch', distToPlayer);

              if (!blockedByWall) {
                const hitChance = Math.max(0.14, 0.42 - distToPlayer * 0.0055) * (playerCrouch ? 0.72 : 1);
                if (Math.random() < hitChance) {
                  this.damagePlayer(
                    11,
                    car.x,
                    car.z,
                    `${GANGS[car.faction].shortName} Drive-By`,
                    car.faction,
                    'G19 Switch'
                  );
                }
              }
            }
          }
        }
      }

      // Check if drive-by vehicle exited city limits or timed out
      const exited =
        car.axis === 'x'
          ? (car.dir === 1 && car.x >= car.endCoord) || (car.dir === -1 && car.x <= car.endCoord)
          : (car.dir === 1 && car.z >= car.endCoord) || (car.dir === -1 && car.z <= car.endCoord);

      if (exited || ev.timeLeft <= 0) {
        this.showBanner(`${GANGS[car.faction].shortName} Drive-By Peeled Off the Ave`);
        this.clearStreetEvent();
        this.nextStreetEventTimer = 24 + Math.random() * 14;
        this.emitHud();
      }
      return;
    }

    // 2. Update Squad-Based Events (Creeping Thru / Turf Raid)
    let sumX = 0;
    let sumZ = 0;
    let aliveCount = 0;
    for (const id of ev.npcIds) {
      const npc = this.npcById.get(id);
      if (npc && npc.alive) {
        sumX += npc.x;
        sumZ += npc.z;
        aliveCount++;
      }
    }

    if (aliveCount === 0) {
      this.checkStreetEventSquadCleared();
      return;
    }

    ev.x = sumX / aliveCount;
    ev.z = sumZ / aliveCount;

    // During a Turf Raid, raiders slowly contest the target zone while alive
    if (ev.type === 'turf_raid' && ev.targetZoneId) {
      const z = this.territories.find((t) => t.id === ev.targetZoneId);
      if (z && z.owner !== ev.faction) {
        this.advanceTerritoryCapture(z, ev.faction, 2.2 * dt);
      }
    }

    if (ev.timeLeft <= 0) {
      this.showBanner(`${GANGS[ev.faction].shortName} Crew Slipped Back Into the Cuts`);
      this.clearStreetEvent();
      this.nextStreetEventTimer = 24 + Math.random() * 14;
      this.emitHud();
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.position.y = 0.34 + Math.sin(p.life * 4) * 0.08;

      const distSq = (p.x - this.playerX) ** 2 + (p.z - this.playerZ) ** 2;
      if (this.phase === 'playing' && distSq < 1.85 * 1.85) {
        if (p.kind === 'cash') {
          this.playerCash += 125;
          this.sound.playPickup('cash');
          this.showBanner('Picked up +$125 Street Cash');
        } else {
          this.playerArmor = Math.min(100, this.playerArmor + 30);
          this.playerHealth = Math.min(100, this.playerHealth + 25);
          this.sound.playPickup('armor');
          this.showBanner('Picked up Armor & Meds (+30 Armor · +25 HP)');
        }
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        this.emitHud();
        continue;
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateVfx(dt: number): void {
    // Tracers (shared geometry & material — zero GPU allocations/disposals!)
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        this.tracers.splice(i, 1);
      } else {
        const taper = Math.max(0.15, t.life / t.maxLife);
        t.mesh.scale.x = taper;
        t.mesh.scale.y = taper;
      }
    }

    // Sparks (shared geometry & material)
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      } else {
        s.mesh.scale.setScalar(Math.min(1, s.life * 4));
      }
    }

    // Brass shell casings
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.life -= dt;
      sh.vel.y -= 13 * dt;
      sh.mesh.position.addScaledVector(sh.vel, dt);
      if (sh.mesh.position.y < 0.04) {
        sh.mesh.position.y = 0.04;
        sh.vel.y *= -0.35;
        sh.vel.x *= 0.65;
        sh.vel.z *= 0.65;
      }
      sh.mesh.rotation.x += sh.rotVel.x * dt;
      sh.mesh.rotation.y += sh.rotVel.y * dt;
      if (sh.life <= 0) {
        this.scene.remove(sh.mesh);
        this.shells.splice(i, 1);
      }
    }

    // Pooled billowing gun smoke & bullet-impact concrete dust puffs (zero GC / zero shader rebinds!)
    for (let i = 0; i < this.smokePool.length; i++) {
      const sm = this.smokePool[i];
      if (!sm.active) continue;
      sm.life -= dt;
      if (sm.life <= 0) {
        sm.active = false;
        sm.sprite.visible = false;
        continue;
      }
      // Exponential air drag so Draco barrel blast decelerates into lingering clouds
      const dragFactor = Math.exp(-sm.drag * dt);
      sm.vel.x *= dragFactor;
      sm.vel.z *= dragFactor;
      sm.vel.y = THREE.MathUtils.lerp(sm.vel.y, 0.34, 1 - dragFactor);
      sm.sprite.position.addScaledVector(sm.vel, dt);

      const progress = 1 - sm.life / sm.maxLife;
      const easeOut = 1 - (1 - progress) * (1 - progress);
      const sc = THREE.MathUtils.lerp(sm.startScale, sm.endScale, easeOut);
      sm.sprite.scale.set(sc, sc, 1);
      const alphaCurve = progress < 0.12 ? progress / 0.12 : 1 - (progress - 0.12) / 0.88;
      sm.sprite.material.opacity = Math.max(0, alphaCurve * sm.baseOpacity);
      if (sm.warmFade) {
        const cool = Math.min(1, progress * 5.0);
        sm.sprite.material.color.setRGB(
          THREE.MathUtils.lerp(1.0, 0.88, cool),
          THREE.MathUtils.lerp(0.84, 0.90, cool),
          THREE.MathUtils.lerp(0.62, 0.93, cool)
        );
      }
    }

    // Pooled 3D blood droplets (ballistic arc + floor splatter on landing)
    for (let i = 0; i < this.bloodDropletPool.length; i++) {
      const b = this.bloodDropletPool[i];
      if (!b.active) continue;
      b.life -= dt;
      b.vel.y -= 16.5 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);

      if (b.mesh.position.y <= b.floorY + 0.025) {
        if (b.canSplatter) {
          this.spawnBloodPool(
            b.mesh.position.x,
            b.floorY,
            b.mesh.position.z,
            0.34 + Math.random() * 0.36,
            false
          );
        }
        b.active = false;
        b.mesh.visible = false;
        continue;
      }

      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
      } else {
        const t = Math.min(1, (b.life / b.maxLife) * 1.8);
        const sc = b.baseScale * t;
        b.mesh.scale.set(sc, sc * 1.3, sc);
      }
    }

    // Pooled crimson blood mist bursts
    for (let i = 0; i < this.bloodMistPool.length; i++) {
      const m = this.bloodMistPool[i];
      if (!m.active) continue;
      m.life -= dt;
      if (m.life <= 0) {
        m.active = false;
        m.sprite.visible = false;
        continue;
      }
      const drag = Math.exp(-3.4 * dt);
      m.vel.x *= drag;
      m.vel.z *= drag;
      m.vel.y -= 1.2 * dt;
      m.sprite.position.addScaledVector(m.vel, dt);
      const progress = 1 - m.life / m.maxLife;
      const easeOut = 1 - (1 - progress) * (1 - progress);
      const sc = THREE.MathUtils.lerp(m.startScale, m.endScale, easeOut);
      m.sprite.scale.set(sc, sc, 1);
      m.sprite.material.opacity = Math.max(0, (1 - progress) * m.baseOpacity);
    }

    // Pooled glossy floor blood decals & expanding puddles under downed bodies
    for (let i = 0; i < this.bloodDecalPool.length; i++) {
      const d = this.bloodDecalPool[i];
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      if (d.age <= d.growDuration) {
        const g = Math.min(1, d.age / Math.max(0.01, d.growDuration));
        const ease = 1 - (1 - g) * (1 - g);
        const sc = THREE.MathUtils.lerp(d.startScale, d.targetScale, ease);
        d.mesh.scale.set(sc, 1, sc);
      }
      const fadeWindow = 5.0;
      if (d.age > d.maxAge - fadeWindow) {
        const rem = Math.max(0, (d.maxAge - d.age) / fadeWindow);
        d.mat.opacity = rem * d.baseOpacity;
      }
    }
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  // --- POLICE ARREST & FULTON COUNTY PRISON SYSTEM ---

  private updatePoliceArrest(dt: number): void {
    const stars = this.getWantedLevel();
    const speedingAway = this.drivingVehicle !== null && Math.abs(this.drivingVehicle.curSpeed) > 3.6;
    if (stars < 1 || this.phase !== 'playing' || speedingAway) {
      this.arrestProgress = Math.max(0, this.arrestProgress - dt * 1.4);
      if (this.arrestProgress <= 0.05) this.arrestCuffSfxPlayed = false;
      return;
    }

    let arrestingOfficer: NpcActor | null = null;
    let closestSq = (this.drivingVehicle ? 3.8 : 2.5) ** 2;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.isApd || !n.alive) continue;
      const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
      if (dSq < closestSq && this.hasLineOfSight(n.x, 1.4, n.z, this.playerX, this.playerY + 1.3, this.playerZ)) {
        closestSq = dSq;
        arrestingOfficer = n;
      }
    }

    if (arrestingOfficer) {
      const rate = this.activeEmote === 'hands_up' ? 0.85 : this.holstered ? 0.52 : 0.36;
      this.arrestProgress = Math.min(1, this.arrestProgress + dt * rate);
      if (this.arrestProgress > 0.22 && !this.arrestCuffSfxPlayed) {
        this.arrestCuffSfxPlayed = true;
        this.sound.playHandcuffs();
        this.pushChatter(
          arrestingOfficer.name,
          'apd',
          this.drivingVehicle
            ? 'APD! Step out of the vehicle right now — hands where I can see them!'
            : 'APD! Get on the ground — you are under arrest!'
        );
      }
      if (this.arrestProgress >= 1) {
        this.sendPlayerToPrison('arrested');
      }
    } else {
      this.arrestProgress = Math.max(0, this.arrestProgress - dt * 1.1);
      if (this.arrestProgress <= 0.05) this.arrestCuffSfxPlayed = false;
    }
  }

  private sendPlayerToPrison(reason: 'arrested' | 'killed_by_police'): void {
    if (this.drivingVehicle) {
      this.exitCurrentVehicle(true);
    }
    const streetBodies = this.bodiesThisLife;
    const surrendered = this.activeEmote === 'hands_up';
    // Realistic booking charges, bail bond & pocket cash seizure (Stash Bank is ALWAYS safe!)
    const rawSentence = 30 + streetBodies * 20 + this.crimesCopAssaults * 12 + this.crimesCarjackings * 14;
    const sentenceSec = Math.max(
      15,
      Math.min(300, Math.round(rawSentence * (surrendered ? 0.65 : 1.0)))
    );

    let chargesLabel = 'Disorderly Conduct';
    if (this.crimesHomicides > 0 && this.crimesCopAssaults > 0) {
      chargesLabel = 'Homicide & Assault on APD';
    } else if (this.crimesHomicides > 0 || streetBodies > 0) {
      chargesLabel = 'Felony Homicide';
    } else if (this.crimesCopAssaults > 0) {
      chargesLabel = 'Assault on APD Officer';
    } else if (this.crimesCarjackings > 0) {
      chargesLabel = 'Grand Theft Auto / Carjacking';
    } else if (this.crimesAssaults > 0) {
      chargesLabel = 'Aggravated Assault';
    }
    this.prisonChargesLabel = chargesLabel;
    this.prisonBailCost = Math.round(
      150 +
        streetBodies * 95 +
        this.crimesCopAssaults * 120 +
        this.crimesCarjackings * 85 +
        Math.min(8, this.crimesAssaults) * 20
    );
    this.crimesCarjackings = 0;

    // Seize 35% of loose pocket cash as booking evidence/fine (0% if surrendered peacefully!)
    const seizedCash = surrendered ? 0 : Math.floor(this.playerCash * 0.35);
    if (seizedCash > 0) {
      this.playerCash = Math.max(0, this.playerCash - seizedCash);
    }

    this.inPrison = true;
    this.prisonInitialBodies = streetBodies;
    this.prisonBodies = 0;
    this.prisonTimeLeft = sentenceSec;
    this.prisonRegime = 'rec_time';
    this.prisonLockdownTimer = 0;
    this.prisonInfractions = 0;
    this.prisonWorkCooldown = 0;
    this.prisonMealClaimed = false;
    this.prisonGuardsAlert = false;
    this.hasShank = false;
    this.prisonWeapon = 'fists';
    this.nearShank = null;
    this.arrestProgress = 0;
    this.arrestCuffSfxPlayed = false;
    this.wantedHeat = 0;
    this.heatDecayDelay = 0;
    this.crimesAssaults = 0;
    this.crimesCopAssaults = 0;
    this.crimesHomicides = 0;
    this.binaryReleaseArmed = false;
    this.binaryReleasePending = false;
    this.withdrawApdUnits();
    this.clearStreetEvent();
    this.activeHustle = null;
    this.activeHustleTargetNpcId = null;
    if (this.hustleBeaconGroup) this.hustleBeaconGroup.visible = false;
    this.storeOpen = false;
    this.territoryMapOpen = false;
    this.phoneOpen = false;
    this.emoteWheelOpen = false;
    this.activeEmote = 'none';
    this.emoteTimer = 0;
    this.emoteCamBlend = 0;
    this.damageFlash = 0;
    this.damageIndicators.length = 0;
    this.nearStore = null;

    this.phase = 'playing';
    this.playerHealth = 100;
    this.playerArmor = 0;
    this.playerStamina = 100;
    this.holstered = false;
    this.pushNews(
      `SUSPECT "${this.streetAlias.toUpperCase()}" BOOKED INTO FULTON COUNTY JAIL ON FELONY CHARGES.`,
      'police',
      'apd'
    );
    this.isAds = false;
    this.isFiring = false;
    this.reloading = false;
    this.vaultTimer = 0;
    this.playerOnGround = true;
    this.playerVelY = 0;
    this.meleeCooldown = 0;
    this.meleeSwingTimer = 0;

    // Generate player's unique inmate ID & build orange jumpsuit + FPS fists/shank rig
    this.playerInmateNumber = generateInmateNumber();
    if (this.playerInmateRig) {
      this.scene.remove(this.playerInmateRig.root);
    }
    this.playerInmateRig = buildInmateModel(
      this.playerGang,
      this.playerInmateNumber,
      this.textures.contactShadow,
      0,
      undefined,
      this.pbrMaps
    );
    this.scene.add(this.playerInmateRig.root);

    if (this.fpsPrisonRig) {
      this.camera.remove(this.fpsPrisonRig.root);
    }
    this.fpsPrisonRig = buildFpsPrisonMeleeRig(this.playerGang);
    this.camera.add(this.fpsPrisonRig.root);

    // Switch lighting & visibility to institutional Fulton County Jail interior
    this.prison.root.visible = true;
    for (const pl of this.prison.lights) {
      if (!pl.parent) this.scene.add(pl);
    }
    this.skyDomeMesh.visible = false;
    this.scene.background = new THREE.Color(0x1b2028);
    this.scene.fog = new THREE.FogExp2(0x1b2028, 0.011);
    this.hemiLight.intensity = 1.05;
    this.sunLight.intensity = 0.25;
    this.rimLight.intensity = 0.2;

    // Reset all 6 hidden prison shanks in Block A & Block B cells
    for (const sh of this.prison.shankSpawns) {
      sh.collected = false;
      sh.respawnTimer = 0;
      sh.mesh.visible = true;
    }

    // Spawn 16 orange-jumpsuit prisoners + 4 live patrolling Fulton CO Guards!
    this.spawnPrisonInmates();
    this.spawnPrisonGuards();

    // Spawn player in a Block A Floor 1 cell
    const sp = this.prison.playerSpawns[Math.floor(Math.random() * this.prison.playerSpawns.length)];
    this.playerX = sp.x;
    this.playerY = sp.y;
    this.playerZ = sp.z;
    this.playerYaw = sp.yaw;
    this.playerPitch = 0;
    this.camPosSmooth.set(
      this.playerX + Math.sin(this.playerYaw) * 2.2,
      this.playerY + 1.9,
      this.playerZ + Math.cos(this.playerYaw) * 2.2
    );

    this.sound.playHandcuffs();
    this.sound.playCellDoorSlam();
    this.syncWeaponVisibility();

    const reasonText =
      surrendered && reason === 'arrested'
        ? 'SURRENDERED TO APD'
        : reason === 'arrested'
        ? 'ARRESTED BY APD'
        : 'TAKEN DOWN BY APD';
    const seizureTag = seizedCash > 0 ? ` · -$${seizedCash} SEIZED` : surrendered ? ' · -35% TIME' : '';
    this.bustedNotice = `${reasonText} · ${chargesLabel.toUpperCase()} (${sentenceSec}s${seizureTag})`;
    this.bustedNoticeTimer = 5.4;
    this.showBanner(`RICE STREET JAIL · BAIL $${this.prisonBailCost} AT PAYPHONE · LAUNDRY DETAIL CUTS TIME`);
    this.pushChatter(
      'Fulton CO Guard',
      'apd',
      `Inmate #${this.playerInmateNumber}, booked on ${chargesLabel}. Keep it clean for 1.25x good behavior, work laundry detail, or post $${this.prisonBailCost} bail from your bank.`
    );
    this.emitHud();
  }

  private exitPrisonVisuals(): void {
    this.prison.root.visible = false;
    for (const pl of this.prison.lights) {
      if (pl.parent) this.scene.remove(pl);
    }
    for (const inm of this.inmates) {
      this.scene.remove(inm.rig.root);
    }
    this.inmates = [];
    for (const guard of this.prisonGuards) {
      this.scene.remove(guard.rig.root);
    }
    this.prisonGuards = [];
    this.prisonRegime = 'rec_time';
    this.prisonLockdownTimer = 0;
    this.prisonGuardsAlert = false;
    if (this.playerInmateRig) {
      this.playerInmateRig.root.visible = false;
    }
    if (this.fpsPrisonRig) {
      this.fpsPrisonRig.root.visible = false;
    }
    this.skyDomeMesh.visible = true;
  }

  private spawnPrisonGuards(): void {
    for (const old of this.prisonGuards) {
      this.scene.remove(old.rig.root);
    }
    this.prisonGuards = [];
    const guardNames = ['CO Sgt. Brooks', 'CO Ofc. Vance', 'CO Ofc. Holloway', 'CO Cpl. Reyes'];
    for (let i = 0; i < this.prison.guardSpawns.length; i++) {
      const sp = this.prison.guardSpawns[i];
      const badge = String(410 + i * 17);
      const id = `co_guard_${i}`;
      const rig = buildPrisonGuardModel(badge, this.textures.contactShadow, i, id);
      rig.root.position.set(sp.x, sp.y, sp.z);
      rig.root.rotation.y = sp.yaw;
      this.scene.add(rig.root);
      this.prisonGuards.push({
        id,
        badgeNumber: badge,
        name: guardNames[i % guardNames.length],
        rig,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        yaw: sp.yaw,
        homeX: sp.x,
        homeY: sp.y,
        homeZ: sp.z,
        floor: sp.floor,
        targetX: sp.x,
        targetY: sp.y,
        targetZ: sp.z,
        aiThinkTimer: 1.5 + i * 0.7,
        attackCooldown: 0,
        swingTimer: 0,
        walkPhase: i * 1.3,
        chatterCooldown: 2 + i * 2,
        warnedContrabandTimer: 0,
        alertTimer: 0,
      });
    }
  }

  private triggerPrisonLockdown(duration: number, reason: string, extraSeconds = 0): void {
    const alreadyLockdown = this.prisonRegime === 'lockdown';
    this.prisonRegime = 'lockdown';
    this.prisonLockdownTimer = Math.max(this.prisonLockdownTimer, duration);
    this.prisonInfractions++;
    this.prisonGuardsAlert = true;
    if (extraSeconds > 0) {
      this.prisonTimeLeft += extraSeconds;
    }
    for (const g of this.prisonGuards) {
      g.alertTimer = Math.max(g.alertTimer, duration);
    }
    if (!alreadyLockdown) {
      this.sound.playCellDoorSlam();
      this.pushChatter(
        'Fulton PA System',
        'apd',
        `CELLBLOCK LOCKDOWN! ${reason}${extraSeconds > 0 ? ` (+${extraSeconds}s added)` : ''}`
      );
    }
  }

  private releaseFromPrison(): void {
    this.exitPrisonVisuals();
    this.inPrison = false;
    this.prisonTimeLeft = 0;
    this.hasShank = false;
    this.prisonWeapon = 'fists';
    this.nearShank = null;
    this.arrestProgress = 0;
    this.bustedNotice = null;
    this.bustedNoticeTimer = 0;
    this.phase = 'playing';

    this.applyTimeOfDay(this.timeOfDay);
    this.respawnPlayer(true);
    this.sound.playCellDoorSlam();
    this.showBanner(`RELEASED FROM FULTON COUNTY JAIL · BACK ON ${GANGS[this.playerGang].blockName.toUpperCase()}`);
    this.pushChatter(
      GANGS[this.playerGang].npcNames[0],
      this.playerGang,
      this.ownedWeapons.size > 0
        ? 'Fresh out the county! Your straps are back on you — stay dangerous.'
        : 'Fresh out the county! Open your phone [P] → Black Market when you ready to arm up.'
    );
    this.emitHud();
  }

  private spawnPrisonInmates(): void {
    for (const old of this.inmates) {
      this.scene.remove(old.rig.root);
    }
    this.inmates = [];

    const rivalGangs = GANG_ORDER.filter((g) => g !== this.playerGang);
    // 4 friendly gang members + 4 from each of the 3 rival gangs = 16 inmates across Block A & B, Floor 1 & 2
    const rosterPlan: GangId[] = [
      this.playerGang,
      this.playerGang,
      this.playerGang,
      this.playerGang,
      ...rivalGangs.flatMap((g) => [g, g, g, g]),
    ];

    const spawns = this.prison.inmateSpawns;
    for (let i = 0; i < rosterPlan.length; i++) {
      const gang = rosterPlan[i];
      const sp = spawns[(i + 2) % spawns.length];
      const num = generateInmateNumber(i * 19 + Math.floor(Math.random() * 500));
      const baseName = GANGS[gang].npcNames[i % GANGS[gang].npcNames.length];
      const id = `inmate_${i}`;

      const rig = buildInmateModel(
        gang,
        num,
        this.textures.contactShadow,
        i + 1,
        id,
        this.pbrMaps
      );
      const startsWithShank = gang !== this.playerGang && i % 3 === 0;
      rig.shankMesh.visible = startsWithShank;
      rig.root.position.set(sp.x, sp.y, sp.z);
      rig.root.rotation.y = sp.yaw;
      this.scene.add(rig.root);

      this.inmates.push({
        id,
        name: `${baseName} #${num}`,
        inmateNumber: num,
        gang,
        rig,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        yaw: sp.yaw,
        hp: 100,
        maxHp: 100,
        alive: true,
        respawnTimer: 0,
        homeBlock: sp.block,
        homeFloor: sp.floor,
        targetX: sp.x,
        targetY: sp.y,
        targetZ: sp.z,
        aiThinkTimer: 0.8 + Math.random() * 1.8,
        attackCooldown: 0.4,
        swingTimer: 0,
        swingLeft: false,
        walkPhase: Math.random() * Math.PI * 2,
        hitFlashTimer: 0,
        aggroTimer: 0,
        chatterCooldown: 3 + Math.random() * 6,
        hasShank: startsWithShank,
        deathTilt: 0,
        deadBodyTimer: 0,
      });
    }
  }

  private pickupNearShank(): void {
    if (!this.inPrison || !this.nearShank || this.nearShank.collected) return;
    const sh = this.nearShank;
    sh.collected = true;
    sh.respawnTimer = 45;
    sh.mesh.visible = false;
    this.hasShank = true;
    this.prisonWeapon = 'shank';
    this.nearShank = null;
    this.sound.playPickup('armor');
    this.syncWeaponVisibility();
    this.showBanner(`PRISON SHANK FOUND (${sh.locationLabel}) · LMB TO STAB`);
    this.emitHud();
  }

  private performPlayerPrisonMelee(): void {
    const isShank = this.prisonWeapon === 'shank' && this.hasShank;
    this.meleeCooldown = isShank ? 0.42 : 0.36;
    this.meleeSwingTimer = 0.24;
    this.meleeSwingLeft = !this.meleeSwingLeft;
    this.sound.playMeleeSwing(isShank);
    this.cameraShake = Math.min(0.06, this.cameraShake + (isShank ? 0.024 : 0.016));

    const reach = isShank ? 2.55 : 2.25;
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);

    let bestInmate: PrisonInmateActor | null = null;
    let bestDistSq = reach * reach;

    for (let i = 0; i < this.inmates.length; i++) {
      const inm = this.inmates[i];
      if (!inm.alive) continue;
      if (Math.abs(inm.y - this.playerY) > 1.45) continue;
      const dx = inm.x - this.playerX;
      const dz = inm.z - this.playerZ;
      const dSq = dx * dx + dz * dz;
      if (dSq > bestDistSq) continue;
      const d = Math.sqrt(dSq) || 1;
      const dot = (fwdX * dx + fwdZ * dz) / d;
      if (
        (dot > 0.32 || d < 0.95) &&
        this.hasLineOfSight(this.playerX, this.playerY + 1.25, this.playerZ, inm.x, inm.y + 1.25, inm.z)
      ) {
        bestDistSq = dSq;
        bestInmate = inm;
      }
    }

    if (!bestInmate) return;

    const headCrit = this.playerPitch > 0.06 && Math.random() < 0.45;
    const baseMeleeDmg = isShank ? (headCrit ? 82 : 52) : headCrit ? 36 : 24;
    const dmg = Math.round(baseMeleeDmg * (this.workoutBuffTimer > 0 ? 1.35 : 1.0));
    bestInmate.hp -= dmg;
    bestInmate.hitFlashTimer = 0.14;
    bestInmate.aggroTimer = 18;
    for (const mat of bestInmate.rig.hitFlashMaterials) {
      mat.emissive.setHex(isShank ? 0xff2222 : 0xffaa66);
      mat.emissiveIntensity = isShank ? 0.9 : 0.55;
    }

    const hitPos = _v1.set(bestInmate.x, bestInmate.y + (headCrit ? 1.55 : 1.15), bestInmate.z);
    this.spawnBloodBurst(
      hitPos,
      fwdX,
      fwdZ,
      isShank ? (headCrit ? 1.9 : 1.4) : headCrit ? 0.85 : 0.55,
      bestInmate.y
    );

    // Alert nearby rival inmates of the same gang & rally friendly gang inmates to jump in!
    for (const other of this.inmates) {
      if (!other.alive) continue;
      const dSq = (other.x - bestInmate.x) ** 2 + (other.z - bestInmate.z) ** 2;
      if (dSq < 15 * 15) {
        if (other.gang === bestInmate.gang || other.gang === this.playerGang) {
          other.aggroTimer = Math.max(other.aggroTimer, 16);
        }
      }
    }

    // If a patrolling CO Guard witnesses the assault, trigger Cellblock Lockdown!
    for (const g of this.prisonGuards) {
      if (Math.abs(g.y - this.playerY) > 1.5) continue;
      const gdSq = (g.x - this.playerX) ** 2 + (g.z - this.playerZ) ** 2;
      if (
        gdSq < 18 * 18 &&
        this.hasLineOfSight(g.x, g.y + 1.4, g.z, this.playerX, this.playerY + 1.3, this.playerZ)
      ) {
        this.triggerPrisonLockdown(16, `Inmate #${this.playerInmateNumber} fighting on the tier`, 10);
        break;
      }
    }

    const killed = bestInmate.hp <= 0;
    this.hitmarkerType = killed ? 'kill' : headCrit ? 'head' : 'body';
    this.hitmarkerTimer = killed ? 0.28 : 0.16;
    this.sound.playMeleeHit(isShank, killed);

    if (killed) {
      bestInmate.alive = false;
      bestInmate.deadBodyTimer = 3.0;
      bestInmate.respawnTimer = 14 + Math.random() * 5;
      bestInmate.aggroTimer = 0;
      this.spawnBloodPool(bestInmate.x, bestInmate.y, bestInmate.z, isShank ? 1.65 : 1.15, true);

      // Every in-prison body ADDS +25 seconds and triggers an 18s Cellblock Lockdown!
      this.prisonTimeLeft += 25;
      this.prisonBodies++;
      this.bodiesThisLife++;
      this.playerKills++;
      if (this.bodiesThisLife > this.bestBodiesInLife) {
        this.bestBodiesInLife = this.bodiesThisLife;
      }
      this.triggerPrisonLockdown(18, `Inmate #${this.playerInmateNumber} caught a body inside`, 0);
      this.registerCombatKill({
        isHeadshot: headCrit,
        customLabel: isShank ? 'SHANK TAKEDOWN' : 'KNOCKOUT',
        cashReward: 0,
      });

      // If the downed inmate had a shank and player doesn't, loot it automatically!
      if (bestInmate.hasShank && !this.hasShank) {
        this.hasShank = true;
        this.prisonWeapon = 'shank';
        bestInmate.hasShank = false;
        bestInmate.rig.shankMesh.visible = false;
        this.syncWeaponVisibility();
        this.showBanner(
          `PRISON BODY #${bestInmate.inmateNumber} · +25s ADDED · LOOTED SHANK!`
        );
      } else {
        this.showBanner(
          `IN-PRISON BODY #${bestInmate.inmateNumber} (${GANGS[bestInmate.gang].shortName}) · +25s ADDED TO SENTENCE!`
        );
      }
      this.emitHud();
    }
  }

  private updatePrisonMode(dt: number): void {
    // 1. Tick prison cooldowns, lockdown regime & strobe beacons
    if (this.prisonWorkCooldown > 0) {
      this.prisonWorkCooldown = Math.max(0, this.prisonWorkCooldown - dt);
    }
    if (this.prisonLockdownTimer > 0) {
      this.prisonLockdownTimer = Math.max(0, this.prisonLockdownTimer - dt);
      if (this.prisonLockdownTimer <= 0) {
        this.prisonRegime = 'rec_time';
        this.showBanner('CELLBLOCK LOCKDOWN LIFTED · REC TIME RESUMED');
      }
    }

    const lockdownHot =
      this.prisonRegime === 'lockdown' && Math.sin(this.breatheTime * 9.5) > 0;
    const beaconHex =
      this.prisonRegime === 'lockdown'
        ? lockdownHot
          ? 0xff2424
          : 0xff8c1a
        : 0x3b1014;
    for (let b = 0; b < this.prison.lockdownBeaconMats.length; b++) {
      this.prison.lockdownBeaconMats[b].color.setHex(beaconHex);
    }

    // Good Behavior accelerates sentence countdown by 1.25x when staying clean!
    const goodBehavior =
      this.prisonRegime === 'rec_time' && this.prisonInfractions === 0 && !this.prisonGuardsAlert;
    this.prisonTimeLeft = Math.max(0, this.prisonTimeLeft - dt * (goodBehavior ? 1.25 : 1.0));
    if (this.prisonTimeLeft <= 0) {
      this.releaseFromPrison();
      return;
    }

    // 2. Animate hidden shanks & detect proximity for [E] pickup
    let closestShank: PrisonShankSpawn | null = null;
    let closestSq = 2.35 * 2.35;
    for (let i = 0; i < this.prison.shankSpawns.length; i++) {
      const sh = this.prison.shankSpawns[i];
      if (sh.collected) {
        sh.respawnTimer -= dt;
        if (sh.respawnTimer <= 0) {
          sh.collected = false;
          sh.mesh.visible = true;
        }
        continue;
      }
      sh.mesh.rotation.y += dt * 1.9;
      sh.mesh.position.y = sh.y + 0.18 + Math.sin(this.breatheTime * 3 + i) * 0.04;
      if (Math.abs(sh.y - this.playerY) < 1.35) {
        const dSq = (sh.x - this.playerX) ** 2 + (sh.z - this.playerZ) ** 2;
        if (dSq < closestSq) {
          closestSq = dSq;
          closestShank = sh;
        }
      }
    }
    this.nearShank = closestShank;

    // 3. Simulate all 16 orange-jumpsuit friendly & rival gang inmates + 4 patrolling CO Guards
    this.updatePrisonInmates(dt);
    this.updatePrisonGuards(dt);
  }

  private updatePrisonGuards(dt: number): void {
    const playerAlive = this.phase === 'playing';
    let anyGuardAlert = false;

    for (let i = 0; i < this.prisonGuards.length; i++) {
      const g = this.prisonGuards[i];
      if (g.attackCooldown > 0) g.attackCooldown -= dt;
      if (g.swingTimer > 0) g.swingTimer = Math.max(0, g.swingTimer - dt);
      if (g.chatterCooldown > 0) g.chatterCooldown -= dt;
      if (g.warnedContrabandTimer > 0) g.warnedContrabandTimer = Math.max(0, g.warnedContrabandTimer - dt);
      if (g.alertTimer > 0) g.alertTimer = Math.max(0, g.alertTimer - dt);

      const sameFloorPlayer = playerAlive && Math.abs(g.y - this.playerY) < 1.45;
      const pdx = this.playerX - g.x;
      const pdz = this.playerZ - g.z;
      const pDistSq = pdx * pdx + pdz * pdz;
      const playerHoldingShank = this.hasShank && this.prisonWeapon === 'shank';
      const seesPlayer =
        sameFloorPlayer &&
        pDistSq < 15 * 15 &&
        this.hasLineOfSight(g.x, g.y + 1.4, g.z, this.playerX, this.playerY + 1.3, this.playerZ);

      let chasePlayer = false;
      let confiscateMode = false;
      let targetInmate: PrisonInmateActor | null = null;

      // Contraband Detection: CO spots player holding a shank!
      if (seesPlayer && playerHoldingShank) {
        chasePlayer = true;
        confiscateMode = true;
        g.alertTimer = Math.max(g.alertTimer, 10);
        if (g.warnedContrabandTimer <= 0) {
          g.warnedContrabandTimer = 8;
          this.pushChatter(
            g.name,
            'apd',
            'CONTRABAND! Put that shank away or drop it right now, inmate!'
          );
          this.showBanner('CO SPOTTED YOUR SHANK · SWITCH TO FISTS [1] OR RUN!');
        }
      } else if (seesPlayer && (this.prisonRegime === 'lockdown' || g.alertTimer > 0)) {
        chasePlayer = true;
      }

      // Also break up brawling inmates on the same floor
      if (!chasePlayer) {
        let bestInmSq = 13 * 13;
        for (const inm of this.inmates) {
          if (!inm.alive || inm.aggroTimer <= 0 || Math.abs(inm.y - g.y) > 1.45) continue;
          const dSq = (inm.x - g.x) ** 2 + (inm.z - g.z) ** 2;
          if (
            dSq < bestInmSq &&
            this.hasLineOfSight(g.x, g.y + 1.4, g.z, inm.x, inm.y + 1.3, inm.z)
          ) {
            bestInmSq = dSq;
            targetInmate = inm;
          }
        }
      }

      if (chasePlayer || targetInmate || g.alertTimer > 0) {
        anyGuardAlert = true;
      }

      let moveX = 0;
      let moveZ = 0;
      let speed = 2.4;

      if (chasePlayer) {
        const dist = Math.sqrt(pDistSq) || 1;
        g.yaw = this.dampAngle(g.yaw, Math.atan2(-pdx, -pdz), 11, dt);
        speed = 4.65;
        if (dist > 1.75) {
          moveX = pdx / dist;
          moveZ = pdz / dist;
        } else if (confiscateMode && playerHoldingShank) {
          // Confiscate contraband shank + add +15s infraction!
          this.hasShank = false;
          this.prisonWeapon = 'fists';
          this.prisonInfractions++;
          this.prisonTimeLeft += 15;
          g.alertTimer = 4;
          g.swingTimer = 0.25;
          this.sound.playHandcuffs();
          this.syncWeaponVisibility();
          this.showBanner('CONTRABAND CONFISCATED BY CO · +15s ADDED TO SENTENCE');
          this.pushChatter(
            g.name,
            'apd',
            `Shank confiscated from Inmate #${this.playerInmateNumber}. +15 seconds contraband violation.`
          );
          this.emitHud();
        } else if (g.attackCooldown <= 0 && this.prisonRegime === 'lockdown') {
          g.attackCooldown = 0.85;
          g.swingTimer = 0.24;
          this.sound.playMeleeHit(false, false);
          this.damagePlayer(14, g.x, g.z, g.name, 'apd', 'PR-24 Baton');
          if (g.chatterCooldown <= 0) {
            g.chatterCooldown = 8;
            this.pushChatter(g.name, 'apd', 'Back down! Cellblock is on lockdown!');
          }
        }
      } else if (targetInmate) {
        const dx = targetInmate.x - g.x;
        const dz = targetInmate.z - g.z;
        const dist = Math.hypot(dx, dz) || 1;
        g.yaw = this.dampAngle(g.yaw, Math.atan2(-dx, -dz), 10, dt);
        speed = 4.4;
        if (dist > 1.65) {
          moveX = dx / dist;
          moveZ = dz / dist;
        } else if (g.attackCooldown <= 0) {
          g.attackCooldown = 0.78;
          g.swingTimer = 0.24;
          targetInmate.hp -= 28;
          targetInmate.aggroTimer = Math.max(0, targetInmate.aggroTimer - 6);
          if (targetInmate.hp <= 0) {
            targetInmate.alive = false;
            targetInmate.deadBodyTimer = 3.0;
            targetInmate.respawnTimer = 14;
          }
        }
      } else {
        g.aiThinkTimer -= dt;
        if (g.aiThinkTimer <= 0) {
          g.aiThinkTimer = 3.0 + Math.random() * 2.8;
          const sameFloorWps = this.prison.patrolWaypoints.filter((w) => Math.abs(w.y - g.y) < 1.2);
          if (sameFloorWps.length > 0) {
            const wp = sameFloorWps[Math.floor(Math.random() * sameFloorWps.length)];
            g.targetX = wp.x + (Math.random() - 0.5) * 2.0;
            g.targetY = wp.y;
            g.targetZ = wp.z + (Math.random() - 0.5) * 2.0;
          }
        }
        const dx = g.targetX - g.x;
        const dz = g.targetZ - g.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          moveX = dx / dist;
          moveZ = dz / dist;
          g.yaw = this.dampAngle(g.yaw, Math.atan2(-moveX, -moveZ), 7, dt);
        }
      }

      const moving = Math.hypot(moveX, moveZ) > 0.05;
      if (moving) {
        const res = this.resolveHorizontalCollisions(
          g.x + moveX * speed * dt,
          g.z + moveZ * speed * dt,
          0.38,
          g.y + 1.68,
          false,
          g.y
        );
        g.x = res.x;
        g.z = res.z;
        const nextFloorY = getPrisonFloorHeight(this.prison.surfaces, g.x, g.z, g.y);
        if (Math.abs(nextFloorY - g.y) < 1.0) {
          g.y = THREE.MathUtils.damp(g.y, nextFloorY, 20, dt);
        }
        g.walkPhase += dt * (speed > 3.5 ? 11.2 : 7.2);
      }

      g.rig.root.position.set(g.x, g.y, g.z);
      g.rig.root.rotation.y = g.yaw;
      this.animateCharacterRig(g.rig, {
        dt,
        walkPhase: g.walkPhase,
        moving,
        sprinting: speed > 3.5,
        crouching: false,
        pitch: 0,
        mode: g.swingTimer > 0 ? 'armed' : 'holstered',
        breatheOffset: i * 1.1,
      });
      if (g.swingTimer > 0) {
        const arc = Math.sin((g.swingTimer / 0.24) * Math.PI);
        g.rig.rightArm.rotation.x = 1.45 * arc;
        g.rig.rightElbow.rotation.x = 0.25;
      }
    }

    this.prisonGuardsAlert = anyGuardAlert || this.prisonRegime === 'lockdown';
  }

  private updatePrisonInmates(dt: number): void {
    const playerAlive = this.phase === 'playing';
    for (let i = 0; i < this.inmates.length; i++) {
      const inm = this.inmates[i];
      if (inm.hitFlashTimer > 0) {
        inm.hitFlashTimer -= dt;
        if (inm.hitFlashTimer <= 0) {
          for (const mat of inm.rig.hitFlashMaterials) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }

      if (!inm.alive) {
        if (inm.deadBodyTimer > 0) {
          inm.deadBodyTimer = Math.max(0, inm.deadBodyTimer - dt);
          inm.deathTilt = THREE.MathUtils.damp(inm.deathTilt, Math.PI / 2, 10, dt);
          inm.rig.root.rotation.set(inm.deathTilt, inm.yaw, 0);
          if (inm.deadBodyTimer < 0.45) {
            const fadeT = inm.deadBodyTimer / 0.45;
            inm.rig.root.position.set(inm.x, inm.y + THREE.MathUtils.lerp(-0.22, 0.15, fadeT), inm.z);
            inm.rig.root.scale.setScalar(THREE.MathUtils.lerp(0.84, 1.0, fadeT));
          } else {
            inm.rig.root.position.set(inm.x, inm.y + 0.15, inm.z);
          }
          if (inm.deadBodyTimer <= 0) {
            inm.rig.root.visible = false;
            inm.rig.contactShadow.visible = false;
          }
        }
        inm.respawnTimer -= dt;
        if (inm.respawnTimer <= 0) {
          const sp = this.prison.inmateSpawns[Math.floor(Math.random() * this.prison.inmateSpawns.length)];
          inm.x = sp.x;
          inm.y = sp.y;
          inm.z = sp.z;
          inm.yaw = sp.yaw;
          inm.hp = inm.maxHp;
          inm.alive = true;
          inm.deathTilt = 0;
          inm.deadBodyTimer = 0;
          inm.aggroTimer = 0;
          inm.rig.root.scale.setScalar(1);
          inm.rig.root.rotation.set(0, inm.yaw, 0);
          inm.rig.root.position.set(inm.x, inm.y, inm.z);
          inm.rig.root.visible = true;
          inm.rig.contactShadow.visible = true;
        }
        continue;
      }

      if (inm.attackCooldown > 0) inm.attackCooldown -= dt;
      if (inm.swingTimer > 0) inm.swingTimer = Math.max(0, inm.swingTimer - dt);
      if (inm.aggroTimer > 0) inm.aggroTimer = Math.max(0, inm.aggroTimer - dt);
      if (inm.chatterCooldown > 0) inm.chatterCooldown -= dt;

      const isFriendly = inm.gang === this.playerGang;
      let targetIsPlayer = false;
      let targetInmate: PrisonInmateActor | null = null;
      let bestDistSq = 12 * 12;

      // Rival inmates aggro on player ONLY with clear line-of-sight (never through prison cell walls!)
      if (!isFriendly && playerAlive && Math.abs(inm.y - this.playerY) < 1.5) {
        const dx = this.playerX - inm.x;
        const dz = this.playerZ - inm.z;
        const dSq = dx * dx + dz * dz;
        const detectR = inm.aggroTimer > 0 ? 14 : this.prisonWeapon === 'shank' ? 8.5 : 5.2;
        if (
          dSq < detectR * detectR &&
          dSq < bestDistSq &&
          this.hasLineOfSight(inm.x, inm.y + 1.35, inm.z, this.playerX, this.playerY + 1.3, this.playerZ)
        ) {
          bestDistSq = dSq;
          targetIsPlayer = true;
          if (inm.chatterCooldown <= 0) {
            inm.chatterCooldown = 12;
            const taunts = [
              `Wrong block lil bro — ${GANGS[inm.gang].shortName} run this tier!`,
              `On sight in Fulton County! Square up!`,
              `Check in or run your fade right now!`,
            ];
            this.pushChatter(inm.name, inm.gang, taunts[i % taunts.length]);
          }
        }
      }

      // Friendly homies defend player against rival inmates; rivals also scrap with opposing gangs (requires LOS!)
      for (let j = 0; j < this.inmates.length; j++) {
        if (i === j) continue;
        const other = this.inmates[j];
        if (!other.alive || other.gang === inm.gang) continue;
        if (Math.abs(other.y - inm.y) > 1.5) continue;
        const dx = other.x - inm.x;
        const dz = other.z - inm.z;
        const dSq = dx * dx + dz * dz;
        const wantScrap =
          isFriendly
            ? other.aggroTimer > 0 || dSq < 6.5 * 6.5
            : inm.aggroTimer > 0 && dSq < 6.5 * 6.5;
        if (
          wantScrap &&
          dSq < bestDistSq &&
          this.hasLineOfSight(inm.x, inm.y + 1.35, inm.z, other.x, other.y + 1.35, other.z)
        ) {
          bestDistSq = dSq;
          targetInmate = other;
          targetIsPlayer = false;
        }
      }

      let moveX = 0;
      let moveZ = 0;
      let speed = 2.6;

      if (targetIsPlayer || targetInmate) {
        const tx = targetIsPlayer ? this.playerX : targetInmate!.x;
        const ty = targetIsPlayer ? this.playerY : targetInmate!.y;
        const tz = targetIsPlayer ? this.playerZ : targetInmate!.z;
        const dx = tx - inm.x;
        const dz = tz - inm.z;
        const dist = Math.hypot(dx, dz) || 1;
        const desiredYaw = Math.atan2(-dx, -dz);
        inm.yaw = this.dampAngle(inm.yaw, desiredYaw, 11, dt);
        speed = 4.55;

        if (dist > 1.55) {
          moveX = dx / dist;
          moveZ = dz / dist;
        } else if (
          inm.attackCooldown <= 0 &&
          this.hasLineOfSight(inm.x, inm.y + 1.2, inm.z, tx, ty + 1.2, tz)
        ) {
          inm.attackCooldown = inm.hasShank ? 0.72 : 0.65;
          inm.swingTimer = 0.24;
          inm.swingLeft = !inm.swingLeft;
          const meleeDmg = inm.hasShank ? 18 : 10;

          if (targetIsPlayer) {
            this.sound.playMeleeHit(inm.hasShank, false);
            this.damagePlayer(meleeDmg, inm.x, inm.z, inm.name, inm.gang, inm.hasShank ? 'Shank' : 'Fists');
          } else if (targetInmate) {
            targetInmate.hp -= meleeDmg;
            targetInmate.hitFlashTimer = 0.12;
            targetInmate.aggroTimer = 12;
            _v3.set(targetInmate.x, targetInmate.y + 1.18, targetInmate.z);
            this.spawnBloodBurst(
              _v3,
              targetInmate.x - inm.x,
              targetInmate.z - inm.z,
              inm.hasShank ? 1.1 : 0.45,
              targetInmate.y
            );
            if (targetInmate.hp <= 0) {
              targetInmate.alive = false;
              targetInmate.deadBodyTimer = 3.0;
              targetInmate.respawnTimer = 15;
              this.spawnBloodPool(
                targetInmate.x,
                targetInmate.y,
                targetInmate.z,
                inm.hasShank ? 1.45 : 1.0,
                true
              );
            }
          }
        }
      } else {
        // Patrol cells, dayroom tables, and catwalks on their tier
        inm.aiThinkTimer -= dt;
        if (inm.aiThinkTimer <= 0) {
          inm.aiThinkTimer = 2.6 + Math.random() * 3.2;
          const sameFloorWps = this.prison.patrolWaypoints.filter((w) =>
            Math.abs(w.y - inm.y) < 1.2
          );
          if (sameFloorWps.length > 0) {
            const wp = sameFloorWps[Math.floor(Math.random() * sameFloorWps.length)];
            inm.targetX = wp.x + (Math.random() - 0.5) * 2.2;
            inm.targetY = wp.y;
            inm.targetZ = wp.z + (Math.random() - 0.5) * 2.2;
          }
        }
        const dx = inm.targetX - inm.x;
        const dz = inm.targetZ - inm.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          moveX = dx / dist;
          moveZ = dz / dist;
          inm.yaw = this.dampAngle(inm.yaw, Math.atan2(-moveX, -moveZ), 7, dt);
        }
      }

      const moving = Math.hypot(moveX, moveZ) > 0.05;
      if (moving) {
        const res = this.resolveHorizontalCollisions(
          inm.x + moveX * speed * dt,
          inm.z + moveZ * speed * dt,
          0.38,
          inm.y + 1.68,
          false,
          inm.y
        );
        inm.x = res.x;
        inm.z = res.z;
        const nextFloorY = getPrisonFloorHeight(this.prison.surfaces, inm.x, inm.z, inm.y);
        if (Math.abs(nextFloorY - inm.y) < 1.0) {
          inm.y = THREE.MathUtils.damp(inm.y, nextFloorY, 20, dt);
        }
        inm.walkPhase += dt * (speed > 3.5 ? 11.5 : 7.5);
      }

      inm.rig.root.position.set(inm.x, inm.y, inm.z);
      inm.rig.root.rotation.y = inm.yaw;
      this.animateCharacterRig(inm.rig, {
        dt,
        walkPhase: inm.walkPhase,
        moving,
        sprinting: speed > 3.5,
        crouching: false,
        pitch: 0,
        mode: inm.swingTimer > 0 ? 'armed' : 'holstered',
        breatheOffset: i * 0.7,
      });

      if (inm.swingTimer > 0) {
        const arc = Math.sin((inm.swingTimer / 0.24) * Math.PI);
        if (inm.hasShank || !inm.swingLeft) {
          inm.rig.rightArm.rotation.x = 1.42 * arc;
          inm.rig.rightElbow.rotation.x = 0.25;
        } else {
          inm.rig.leftArm.rotation.x = 1.42 * arc;
          inm.rig.leftElbow.rotation.x = 0.25;
        }
      }
    }
  }

  private getCurrentZoneInfo(): { zoneName: string; districtOwner: string; activeTerritory: TerritoryZone | null } {
    if (this.inPrison) {
      const loc = getPrisonLocationInfo(this.playerX, this.playerY);
      return {
        zoneName: `Fulton County Jail · ${loc.block} · Floor ${loc.floor}`,
        districtOwner: 'Department of Corrections',
        activeTerritory: null,
      };
    }

    const x = this.playerX;
    const z = this.playerZ;
    const activeTerritory = this.getTerritoryAt(x, z);

    // Check Walk-In Gang Hideout Interiors first!
    for (const h of this.map.hideouts) {
      if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(z - h.z) <= h.d / 2) {
        return {
          zoneName: `${h.name} · Interior`,
          districtOwner: `${GANGS[h.gang].name} Crib`,
          activeTerritory,
        };
      }
    }

    if (activeTerritory) {
      const ownerLabel =
        activeTerritory.contested && activeTerritory.capturingGang
          ? `Contested · ${GANGS[activeTerritory.capturingGang].shortName} ${Math.round(activeTerritory.captureProgress)}%`
          : activeTerritory.owner === 'neutral'
          ? 'Neutral District · Claimable'
          : `${GANGS[activeTerritory.owner].name} Turf`;
      return {
        zoneName: activeTerritory.name,
        districtOwner: ownerLabel,
        activeTerritory,
      };
    }

    return {
      zoneName: 'Peachtree Crossroad · Downtown Strip',
      districtOwner: 'Neutral District',
      activeTerritory: null,
    };
  }

  private emitHud(): void {
    const spec = WEAPONS[this.currentWeapon];
    const st = this.ammo[this.currentWeapon];
    const isCrouching = this.keys.has('KeyC') || this.keys.has('ControlLeft');
    const isSprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      this.keys.has('KeyW') &&
      !this.isAds &&
      !isCrouching;

    const baseSpread = THREE.MathUtils.lerp(spec.spreadHip, spec.spreadAds, this.adsBlend);
    const spreadPx = this.inPrison
      ? 4
      : Math.round(((baseSpread + this.bloom) * (isCrouching ? 0.72 : 1)) * 220 + 3);

    const entities: MinimapEntity[] = [];
    const rosterCandidates: { distSq: number; entry: RosterEntry }[] = [];
    let rallyActiveCount = 0;

    if (this.inPrison) {
      for (const inm of this.inmates) {
        if (!inm.alive) continue;
        const dSq = (inm.x - this.playerX) ** 2 + (inm.z - this.playerZ) ** 2;
        const isAlly = inm.gang === this.playerGang;
        rosterCandidates.push({
          distSq: dSq,
          entry: {
            name: `#${inm.inmateNumber} (${GANGS[inm.gang].shortName})`,
            tag: isAlly ? 'ALLY' : 'RIVAL',
            color: GANGS[inm.gang].accentHex,
            isAlly,
          },
        });
      }
    } else {
      for (const n of this.npcs) {
        if (!n.alive) continue;
        if (n.followingPlayer) rallyActiveCount++;
        entities.push({
          x: n.x,
          z: n.z,
          yaw: n.yaw,
          faction: n.faction,
          firing: n.firingRecentlyTimer > 0,
          followingPlayer: n.followingPlayer,
        });
        if (!n.isCivilian) {
          const dSq = (n.x - this.playerX) ** 2 + (n.z - this.playerZ) ** 2;
          const tag = n.isApd ? 'APD' : GANGS[n.faction as GangId].shortName;
          rosterCandidates.push({
            distSq: dSq,
            entry: {
              name: n.name,
              tag,
              color: getFactionAccent(n.faction),
              isAlly: n.faction === this.playerGang,
            },
          });
        }
      }
    }
    rosterCandidates.sort((a, b) => a.distSq - b.distSq);
    const nearbyRoster: RosterEntry[] = [
      {
        name: this.inPrison
          ? `You (#${this.playerInmateNumber})`
          : `You (${GANGS[this.playerGang].shortName})`,
        tag: GANGS[this.playerGang].shortName,
        color: GANGS[this.playerGang].accentHex,
        isAlly: true,
        isPlayer: true,
      },
      ...rosterCandidates.slice(0, 7).map((r) => r.entry),
    ];

    const { zoneName, districtOwner, activeTerritory } = this.getCurrentZoneInfo();
    const ownedHoodCount = this.territories.filter((t) => t.owner === this.playerGang).length;
    const territorySnapshots = this.territories.map((t) => ({ ...t }));

    let activeEventSnapshot: ActiveStreetEvent | null = null;
    const vehicles: MinimapVehicleBlip[] = [];
    if (!this.inPrison && this.activeStreetEvent) {
      const ev = this.activeStreetEvent;
      let remaining = 0;
      if (ev.vehicle) {
        remaining = ev.vehicle.wrecked ? 0 : 1;
        if (!ev.vehicle.wrecked) {
          vehicles.push({
            x: ev.vehicle.x,
            z: ev.vehicle.z,
            yaw: ev.vehicle.yaw,
            faction: ev.vehicle.faction,
            firing: ev.vehicle.firingRecently > 0,
          });
        }
      } else {
        for (const id of ev.npcIds) {
          const npc = this.npcById.get(id);
          if (npc && npc.alive) remaining++;
        }
      }
      activeEventSnapshot = {
        id: ev.id,
        type: ev.type,
        title: ev.title,
        subtitle: ev.subtitle,
        faction: ev.faction,
        x: ev.x,
        z: ev.z,
        remaining,
        total: ev.total,
        vehicleHpPct: ev.vehicle
          ? Math.max(0, Math.round((ev.vehicle.hp / ev.vehicle.maxHp) * 100))
          : undefined,
        rewardCash: ev.rewardCash,
        rewardRep: ev.rewardRep,
        timeLeft: Math.max(0, Math.ceil(ev.timeLeft)),
      };
    }

    const prisonLoc = this.inPrison
      ? getPrisonLocationInfo(this.playerX, this.playerY)
      : { block: 'Block A' as const, floor: 1 as const };

    this.onHudUpdate({
      phase: this.phase,
      playerGang: this.playerGang,
      health: Math.ceil(this.playerHealth),
      maxHealth: 100,
      armor: Math.ceil(this.playerArmor),
      maxArmor: this.playerMaxArmor,
      stamina: Math.round(this.playerStamina),
      maxStamina: 100,
      hunger: Math.round(this.playerHunger),
      thirst: Math.round(this.playerThirst),
      inBush: this.playerInBush,
      isVaulting: this.vaultTimer > 0,
      nearFenceVault: this.nearFenceVault,
      nearbyRoster,
      cash: this.playerCash,
      bankCash: this.bankCash,
      rep: this.playerRep,
      rank: this.getStreetRank(),
      streetAlias: this.streetAlias,
      hustlesCompleted: this.hustlesCompleted,
      wantedLevel: this.getWantedLevel(),
      policeStatus: this.policeStatus,
      arpBinaryMode: this.arpBinaryMode,
      kills: this.playerKills,
      deaths: this.playerDeaths,
      streak: this.playerStreak,
      bodiesThisLife: this.bodiesThisLife,
      bestBodiesInLife: this.bestBodiesInLife,
      weaponId: this.currentWeapon,
      ownedWeapons: WEAPON_ORDER.filter((w) => this.ownedWeapons.has(w)),
      ammoInMag: this.hasWeapon(this.currentWeapon) ? st.inMag : 0,
      ammoReserve: this.hasWeapon(this.currentWeapon) ? st.reserve : 0,
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - this.reloadTimer / spec.reloadTime : 0,
      holstered: this.holstered || !this.hasWeapon(this.currentWeapon),
      isAds: this.isAds,
      isCrouching,
      isSprinting,
      crosshairSpread: spreadPx,
      zoneName,
      districtOwner,
      activeTerritory: activeTerritory ? { ...activeTerritory } : null,
      activeEvent: activeEventSnapshot,
      ownedHoodCount,
      totalHoodCount: this.territories.length,
      territoryMapOpen: this.territoryMapOpen,
      nearStore: this.nearStore,
      storeOpen: this.storeOpen,
      pointerLocked: this.pointerLocked,
      perspective: this.perspective,
      hitmarkerType: this.hitmarkerType,
      damageFlash: this.damageFlash,
      damageAngle:
        this.damageIndicators.length > 0
          ? this.computeRelativeAngle(
              this.damageIndicators[this.damageIndicators.length - 1].sourceX,
              this.damageIndicators[this.damageIndicators.length - 1].sourceZ
            )
          : this.damageAngle,
      damageIndicators: this.damageIndicators.map((ind) => ({
        id: ind.id,
        angle: this.computeRelativeAngle(ind.sourceX, ind.sourceZ),
        opacity: Math.min(1, (ind.life / ind.maxLife) * 1.35),
      })),
      chatter: [...this.chatter],
      combatPopups: this.combatPopups.map(
        (p): CombatPopup => ({
          id: p.id,
          label: p.label,
          sublabel: p.sublabel,
          accent: p.accent,
          opacity: Math.min(1, (p.life / p.maxLife) * 2.4),
        })
      ),
      rallyCooldown: Math.ceil(this.rallyCooldown),
      rallyActiveCount,
      respawnTimer: Math.max(0, Math.ceil(this.playerRespawnTimer)),
      bannerMessage: this.bannerMessage,
      graphicsQuality: this.graphicsQuality,
      arrestProgress: this.arrestProgress,
      inPrison: this.inPrison,
      prisonTimeLeft: Math.ceil(this.prisonTimeLeft),
      prisonBlock: prisonLoc.block,
      prisonFloor: prisonLoc.floor,
      prisonBodies: this.prisonBodies,
      prisonInitialBodies: this.prisonInitialBodies,
      prisonRegime: this.prisonRegime,
      prisonBailCost: this.prisonBailCost,
      prisonChargesLabel: this.prisonChargesLabel,
      prisonGoodBehavior:
        this.prisonRegime === 'rec_time' && this.prisonInfractions === 0 && !this.prisonGuardsAlert,
      prisonGuardsAlert: this.prisonGuardsAlert,
      playerInmateNumber: this.playerInmateNumber,
      hasShank: this.hasShank,
      prisonWeapon: this.prisonWeapon,
      nearShank: this.nearShank !== null,
      bustedNotice: this.bustedNotice,
      phoneOpen: this.phoneOpen,
      emoteWheelOpen: this.emoteWheelOpen,
      activeEmote: this.activeEmote,
      hasSkiMask: this.hasSkiMask,
      wearingMask: this.wearingMask,
      flashlightOn: this.flashlightOn,
      policeScannerOn: this.policeScannerOn,
      weather: this.weather,
      clockText: this.formatClockText(),
      unreadMessages: this.phoneMessages.filter((m) => m.unread).length,
      phoneMessages: [...this.phoneMessages],
      newsFeed: [...this.newsFeed],
      activeHustle: this.activeHustle ? { ...this.activeHustle } : null,
      nearbyRpPrompt: this.nearbyRpPrompt ? { ...this.nearbyRpPrompt } : null,
      workoutBuffTimer: Math.ceil(this.workoutBuffTimer),
      effectiveMagSize: this.getEffectiveMagSize(this.currentWeapon),
      upgrades: {
        extendedMags: this.hasExtendedMags,
        hollowPoints: this.hasHollowPoints,
        tacticalGrip: this.hasTacticalGrip,
        heavyArmor: this.hasHeavyArmor,
      },
      activeBuffs: [
        ...(this.gritBuffTimer > 0
          ? [{ id: 'grit', label: 'Grit -25% DMG', timeLeft: Math.ceil(this.gritBuffTimer), accent: '#d97706' }]
          : []),
        ...(this.steadyAimTimer > 0
          ? [{ id: 'steady', label: 'Steady Aim', timeLeft: Math.ceil(this.steadyAimTimer), accent: '#a3e635' }]
          : []),
        ...(this.adrenalineTimer > 0
          ? [{ id: 'adrenaline', label: 'Adrenaline +22%', timeLeft: Math.ceil(this.adrenalineTimer), accent: '#f43f5e' }]
          : []),
        ...(this.regenDripTimer > 0
          ? [{ id: 'drip', label: 'IV Regen', timeLeft: Math.ceil(this.regenDripTimer), accent: '#10b981' }]
          : []),
        ...(this.energyDrinkTimer > 0
          ? [{ id: 'energy', label: 'Rush Energy', timeLeft: Math.ceil(this.energyDrinkTimer), accent: '#22d3ee' }]
          : []),
        ...(this.repBoostTimer > 0
          ? [{ id: 'rep', label: 'Fresh Fade +25% Rep', timeLeft: Math.ceil(this.repBoostTimer), accent: '#c084fc' }]
          : []),
        ...(this.workoutBuffTimer > 0
          ? [{ id: 'workout', label: 'Pumped', timeLeft: Math.ceil(this.workoutBuffTimer), accent: '#fb923c' }]
          : []),
      ],
      drivingVehicle: this.drivingVehicle
        ? (() => {
            const c = this.drivingVehicle;
            const mph = Math.round(Math.abs(c.curSpeed) * 2.237);
            const gear =
              c.curSpeed < -0.6
                ? 'R'
                : mph < 2
                ? 'N'
                : mph < 16
                ? '1'
                : mph < 30
                ? '2'
                : mph < 44
                ? '3'
                : mph < 58
                ? '4'
                : '5';
            const speedNorm = Math.min(1, Math.abs(c.curSpeed) / Math.max(1, c.maxSpeed));
            const gearBand = (speedNorm * 4.2) % 1;
            const rpmPct =
              mph < 2
                ? 18
                : Math.round(Math.min(98, 28 + speedNorm * 36 + gearBand * 36));
            const hudCar: DrivingVehicleHud = {
              name: c.name,
              style: c.style,
              speedMph: mph,
              gear,
              rpmPct,
              radioStation: CAR_RADIO_STATIONS[this.carRadioStationIdx],
              hp: Math.round(c.hp),
              maxHp: c.maxHp,
              headlightsOn: c.headlightsOn,
              sirenOn: c.sirenOn,
              canSiren: c.style === 'apd_cruiser',
              isStolen: c.isStolen,
            };
            return hudCar;
          })()
        : null,
      deploySwoopActive: this.deploySwoopTimer > 0.04,
      slowMoActive: this.slowMoBlend > 0.12,
      districtReveal: this.districtReveal
        ? (() => {
            const r = this.districtReveal;
            const elapsed = r.maxTimer - r.timer;
            const fadeIn = Math.min(1, elapsed / 0.32);
            const fadeOut = Math.min(1, r.timer / 0.55);
            const dr: DistrictReveal = {
              name: r.name,
              subtitle: r.subtitle,
              accent: r.accent,
              opacity: Math.max(0, Math.min(fadeIn, fadeOut)),
            };
            return dr;
          })()
        : null,
      radioToast: this.radioToast,
      minimap: {
        playerX: this.playerX,
        playerZ: this.playerZ,
        playerYaw: this.playerYaw,
        playerGang: this.playerGang,
        wantedLevel: this.getWantedLevel(),
        isAds: this.isAds,
        zoneName,
        entities,
        vehicles,
        policeCruisers: this.inPrison
          ? []
          : this.policeCruisers.map(
              (car): MinimapCruiserBlip => ({
                x: car.group.position.x,
                z: car.group.position.z,
                yaw: car.group.rotation.y,
                code3: car.code3,
              })
            ),
        ambientVehicles: this.inPrison
          ? []
          : this.ambientTraffic
              .filter((car) => car.mode !== 'player')
              .map((car) => ({
                x: car.x,
                z: car.z,
                yaw: car.yaw,
                style: car.style,
                isPlayerCar: car.id === this.lastPlayerVehicleId,
                parked: car.mode === 'parked',
              })),
        elTrain:
          !this.inPrison && this.map.elTrainGroup
            ? {
                x: this.map.elTrainGroup.position.x,
                z: this.map.elTrainGroup.position.z,
                yaw: this.map.elTrainGroup.rotation.y,
              }
            : null,
        helicopter:
          !this.inPrison && this.helicopter && this.helicopter.group.visible
            ? {
                x: this.helicopter.group.position.x,
                z: this.helicopter.group.position.z,
                yaw: this.helicopter.group.rotation.y,
              }
            : null,
        activeEvent: activeEventSnapshot
          ? {
              type: activeEventSnapshot.type,
              faction: activeEventSnapshot.faction,
              x: activeEventSnapshot.x,
              z: activeEventSnapshot.z,
            }
          : null,
        hustleWaypoint:
          !this.inPrison && this.activeHustle
            ? {
                x: this.activeHustle.targetX,
                z: this.activeHustle.targetZ,
                label: this.activeHustle.targetName,
              }
            : null,
        buildings: this.map.minimapBuildings,
        stores: this.map.stores,
        hideouts: this.map.hideouts,
        trainStations: this.map.trainStations,
        territories: territorySnapshots,
      },
    });
  }

  // --- RENDER LOOP WITH SOFTWARE WEBGL PACING ---

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      this.update(dt);
      if (this.postPipeline && !this.isSoftwareGl) {
        this.postPipeline.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    document.removeEventListener('fullscreenchange', this.boundFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this.boundFullscreenChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.renderer.domElement.removeEventListener('mousedown', this.boundMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.boundContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);

    this.clearStreetEvent();
    this.driveByHitboxGeo.dispose();
    this.driveByHitboxMat.dispose();
    this.sound.dispose();
    this.textures.disposeAll();
    this.tracerGeo.dispose();
    this.tracerMats.forEach((m) => m.dispose());
    this.sparkGeo.dispose();
    this.sparkMats.forEach((m) => m.dispose());
    this.shellGeo.dispose();
    this.shellMat.dispose();
    this.cashStackGeo.dispose();
    this.cashBandGeo.dispose();
    this.armorPlateGeo.dispose();
    this.armorCrossGeo.dispose();
    this.cashMat.dispose();
    this.cashBandMat.dispose();
    this.armorMat.dispose();
    this.armorCrossMat.dispose();
    for (const sm of this.smokePool) {
      sm.sprite.material.dispose();
    }
    this.bloodDropGeo.dispose();
    this.bloodDropMatDark.dispose();
    this.bloodDropMatBright.dispose();
    this.bloodDecalGeo.dispose();
    for (const m of this.bloodMistPool) {
      m.sprite.material.dispose();
    }
    for (const d of this.bloodDecalPool) {
      d.mat.dispose();
    }
    this.bulletHoleGeo.dispose();
    this.bulletHoleMat.dispose();
    for (const st of this.manholeSteam) {
      st.sprite.material.dispose();
    }
    if (this.rainLines) {
      this.rainLines.geometry.dispose();
      (this.rainLines.material as THREE.Material).dispose();
    }
    if (this.snowPoints) {
      this.snowPoints.geometry.dispose();
      (this.snowPoints.material as THREE.Material).dispose();
    }
    if (this.ambientMotes) {
      this.ambientMotes.geometry.dispose();
      this.ambientMotesMat?.dispose();
    }
    this.skyDomeMesh.geometry.dispose();
    this.skyDomeMat.dispose();
    this.postPipeline?.dispose();
    Object.values(this.urbanEnvMaps).forEach((t) => t.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
