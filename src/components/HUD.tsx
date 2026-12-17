import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BlackMarketGearId,
  CapturedPhoto,
  CrewOrderMode,
  EmoteId,
  GANG_SIGN_INFO,
  GANGS,
  getFactionAccent,
  getFactionColorHex,
  HudSnapshot,
  HustleType,
  PrisonWeaponId,
  RpChainId,
  RpChatMode,
  RpHatId,
  RpInventory,
  RpOutfitId,
  RpWalkStyle,
  SHOP_INVENTORIES,
  SHOP_TYPE_META,
  STORE_CATALOG,
  StoreItemId,
  WEAPON_ORDER,
  WEAPONS,
  WeaponId,
  WeatherMode,
} from '../game/types';
import { RP_QUICK_ACTIONS } from '../game/rpSystem';
import { AutoCustomsModal } from './AutoCustomsModal';
import { BurnerPhone, PhoneAppId, PhoneServiceId } from './BurnerPhone';
import { CeeLoDiceModal } from './CeeLoDiceModal';
import { EmoteWheel } from './EmoteWheel';
import { Minimap, MinimapMode } from './Minimap';
import { RpHubModal } from './RpHubModal';
import { TerritoryMapModal } from './TerritoryMapModal';

interface HUDProps {
  hud: HudSnapshot;
  onLockPointer: () => void;
  onOpenPause: () => void;
  onToggleTerritoryMap: () => void;
  onSelectWeapon: (wid: WeaponId) => void;
  onSelectPrisonWeapon: (wid: PrisonWeaponId) => void;
  onBuyStoreItem: (item: StoreItemId) => void;
  onCloseStore: () => void;
  onTogglePhone: () => void;
  onClosePhone: () => void;
  onToggleEmoteWheel: () => void;
  onCloseEmoteWheel: () => void;
  onPlayEmote: (emote: EmoteId) => void;
  onToggleMask: () => void;
  onToggleFlashlight: () => void;
  onToggleScanner: () => void;
  onSetWeather: (mode: WeatherMode) => void;
  onSetAlias: (alias: string) => void;
  onDepositCash: (amount: number) => void;
  onWithdrawCash: (amount: number) => void;
  onStartHustle: (type: HustleType) => void;
  onCancelHustle: () => void;
  onCallService: (service: PhoneServiceId) => void;
  onBuyBlackMarketWeapon: (wid: WeaponId) => void;
  onBuyBlackMarketGear: (item: BlackMarketGearId) => void;
  capturedPhotos: CapturedPhoto[];
  onCapturePhoto: () => Promise<void>;
  onDeletePhoto: (id: string) => void;
  onToggleStudioBeat: () => void;
  onSelectStudioBeat: (idx: number) => void;
  onRallyFromRing: () => void;
  onSetCustomWaypoint: (x: number, z: number, label: string) => void;
  onClearCustomWaypoint: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  // Expanded Immersive RP callbacks
  onToggleRpHub: () => void;
  onCloseRpHub: () => void;
  onCloseRpChat: () => void;
  onSubmitRpChat: (mode: RpChatMode, text: string) => void;
  onEquipOrBuyOutfit: (id: RpOutfitId) => void;
  onEquipOrBuyChain: (id: RpChainId) => void;
  onEquipOrBuyHat: (id: RpHatId) => void;
  onSetWalkStyle: (style: RpWalkStyle) => void;
  onSetStreetBio: (bio: string) => void;
  onSetCrewOrderMode: (mode: CrewOrderMode) => void;
  onUseRpItem: (item: keyof RpInventory) => void;
  onSprayGraffiti: () => void;
  onOpenCeeLoDice: () => void;
  onCloseCeeLoDice: () => void;
  onSetCeeLoStake: (stake: number) => void;
  onRollCeeLoDice: () => void;
  onSelectNpcOption: (optionId: string) => void;
  onCloseNpcMenu: () => void;
  onCloseAutoCustoms: () => void;
  onApplyAutoPaint: (hex: string, num: number, cost: number) => void;
  onApplyAutoUnderglow: (hex: string | null, num: number | null, cost: number) => void;
  onUpgradeAutoArmor: () => void;
  onUpgradeAutoTurbo: () => void;
  onRepairAndSwapPlates: () => void;
  onRefuelActiveVehicle: () => void;
  onLaunderDirtyCash: () => void;
}

function formatSentence(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const COMPASS_MARKS: { deg: number; label: string; major: boolean }[] = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE', major: false },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE', major: false },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SW', major: false },
  { deg: 270, label: 'W', major: true },
  { deg: 315, label: 'NW', major: false },
];

function shortestDegDelta(targetDeg: number, headingDeg: number): number {
  let d = ((targetDeg - headingDeg + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

function TacticalCompass({ hud }: { hud: HudSnapshot }) {
  const headingDeg = (((-hud.minimap.playerYaw * 180) / Math.PI) % 360 + 360) % 360;
  const displayDeg = Math.round(headingDeg) % 360;
  const fovSpan = 136; // degrees visible across the compass tape

  const markers: { id: string; deg: number; color: string; label: string }[] = [];
  if (hud.activeHustle) {
    const dx = hud.activeHustle.targetX - hud.minimap.playerX;
    const dz = hud.activeHustle.targetZ - hud.minimap.playerZ;
    const bDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    markers.push({ id: 'hustle', deg: bDeg, color: '#f59e0b', label: 'H' });
  }
  if (hud.activeEvent) {
    const dx = hud.activeEvent.x - hud.minimap.playerX;
    const dz = hud.activeEvent.z - hud.minimap.playerZ;
    const bDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    markers.push({ id: 'event', deg: bDeg, color: '#ef4444', label: '!' });
  }

  return (
    <div className="fixed top-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
      <div className="relative w-[22rem] h-7 overflow-hidden">
        {/* Soft horizontal edge fade via mask */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(7,9,14,0.68) 18%, rgba(7,9,14,0.74) 50%, rgba(7,9,14,0.68) 82%, transparent 100%)',
          }}
        />
        <div className="absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

        {/* Degree Ticks every 15 degrees */}
        {Array.from({ length: 24 }, (_, i) => i * 15).map((deg) => {
          const delta = shortestDegDelta(deg, headingDeg);
          if (Math.abs(delta) > fovSpan * 0.54) return null;
          const pct = 50 + (delta / fovSpan) * 100;
          const isCardinal = deg % 90 === 0;
          const isInter = deg % 45 === 0;
          return (
            <div
              key={deg}
              className="absolute bottom-0 -translate-x-1/2"
              style={{ left: `${pct}%` }}
            >
              <div
                className={
                  isCardinal
                    ? 'w-[1.5px] h-2 bg-white/80'
                    : isInter
                    ? 'w-px h-1.5 bg-white/45'
                    : 'w-px h-1 bg-white/22'
                }
              />
            </div>
          );
        })}

        {/* Cardinal & Intercardinal Labels */}
        {COMPASS_MARKS.map((m) => {
          const delta = shortestDegDelta(m.deg, headingDeg);
          if (Math.abs(delta) > fovSpan * 0.52) return null;
          const pct = 50 + (delta / fovSpan) * 100;
          const fade = Math.max(0, 1 - Math.abs(delta) / (fovSpan * 0.52));
          return (
            <span
              key={m.label}
              className={`absolute top-1 -translate-x-1/2 font-display leading-none tracking-wider ${
                m.deg === 0
                  ? 'text-xs font-bold text-amber-300'
                  : m.major
                  ? 'text-xs font-bold text-white'
                  : 'text-[10px] font-semibold text-zinc-400'
              }`}
              style={{ left: `${pct}%`, opacity: Math.min(1, fade * 1.45) }}
            >
              {m.label}
            </span>
          );
        })}

        {/* Active Hustle / Street Event Directional Blips */}
        {markers.map((mk) => {
          const delta = shortestDegDelta(mk.deg, headingDeg);
          const clamped = Math.max(-fovSpan * 0.46, Math.min(fovSpan * 0.46, delta));
          const pct = 50 + (clamped / fovSpan) * 100;
          return (
            <div
              key={mk.id}
              className="absolute top-1.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border border-black/80 shadow-[0_0_8px_rgba(0,0,0,0.9)]"
              style={{ left: `${pct}%`, backgroundColor: mk.color }}
            />
          );
        })}
      </div>

      {/* Center Caret + Digital Heading Readout */}
      <div className="flex flex-col items-center -mt-0.5">
        <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[5px] border-l-transparent border-r-transparent border-b-amber-400" />
        <span className="font-mono-num text-[10px] font-bold tracking-widest text-zinc-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] mt-0.5">
          {String(displayDeg).padStart(3, '0')}°
        </span>
      </div>
    </div>
  );
}

function PrisonMeleeSilhouette({
  weaponId,
  className = 'w-16 h-6',
}: {
  weaponId: PrisonWeaponId;
  className?: string;
}) {
  if (weaponId === 'shank') {
    return (
      <svg viewBox="0 0 112 36" className={className} aria-hidden="true">
        <rect x="8" y="14" width="34" height="9" rx="1.5" fill="#d4d4d8" />
        <path d="M14 14l4 9M22 14l4 9M30 14l4 9" stroke="#52525b" strokeWidth="1.6" />
        <rect x="40" y="12" width="6" height="13" fill="#f97316" />
        <path d="M46 14.5h42l16 4-16 4H46z" fill="#e4e4e7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 36" className={className} aria-hidden="true">
      <path
        d="M22 15h8v-3h7v3h2v-4h8v4h2v-3h7v4h2v-2h7v10c0 5-4 8-10 8H33c-7 0-11-3-11-9v-8z"
        fill="#e4e4e7"
      />
    </svg>
  );
}

const WEAPON_MODE_LABEL: Record<WeaponId, string> = {
  draco: '7.62 · Semi',
  glock_switch: '9mm · Semi-Auto',
  arp: '5.56 · Semi-Auto',
  shotgun: '12G · Pump',
};

function WeaponSilhouette({
  weaponId,
  className = 'w-16 h-6',
  color = 'currentColor',
  hasSwitch = false,
}: {
  weaponId: WeaponId;
  className?: string;
  color?: string;
  hasSwitch?: boolean;
}) {
  if (weaponId === 'glock_switch') {
    return (
      <svg viewBox="0 0 96 42" className={className} fill={color} aria-hidden="true">
        <path d="M22 8h54v8H22z" />
        {hasSwitch && <rect x="17" y="7" width="6" height="8" rx="1" fill="#f59e0b" />}
        <path d="M24 16h48v4H46l-3 5H33l-1-5h-8z" opacity="0.88" />
        <path d="M24 20h11l-4 14H20z" />
        {hasSwitch && <path d="M21 34h9l-2 7h-9z" opacity="0.78" />}
      </svg>
    );
  }
  if (weaponId === 'draco') {
    return (
      <svg viewBox="0 0 112 42" className={className} fill={color} aria-hidden="true">
        <path d="M12 12h44l5-3h24v4H62v3h30v4H12z" />
        <rect x="57" y="13" width="20" height="8" rx="1" opacity="0.85" />
        <rect x="14" y="16" width="43" height="8" />
        <path d="M18 24h9l-4 13h-9z" />
        <path d="M44 24h11c0 7 4 12 8 15l-9 2c-6-4-10-10-10-17z" />
      </svg>
    );
  }
  if (weaponId === 'arp') {
    return (
      <svg viewBox="0 0 116 42" className={className} fill={color} aria-hidden="true">
        <path d="M6 13h24v5H6z" opacity="0.82" />
        <path d="M30 11h68v9H30z" />
        <rect x="98" y="14" width="14" height="3.5" />
        <path d="M35 20h8l-4 13h-8z" />
        <path d="M55 20h11l3 16H57z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 42" className={className} fill={color} aria-hidden="true">
      <path d="M4 21l24-7h10v9H25l-19 9z" />
      <path d="M38 12h78v4.5H38z" />
      <rect x="38" y="16.5" width="26" height="7" />
      <rect x="64" y="17.5" width="46" height="3.5" opacity="0.82" />
      <rect x="68" y="16.5" width="24" height="6.5" rx="1" />
    </svg>
  );
}

export function HUD({
  hud,
  onLockPointer,
  onOpenPause,
  onToggleTerritoryMap,
  onSelectWeapon,
  onSelectPrisonWeapon,
  onBuyStoreItem,
  onCloseStore,
  onTogglePhone,
  onClosePhone,
  onToggleEmoteWheel,
  onCloseEmoteWheel,
  onPlayEmote,
  onToggleMask,
  onToggleFlashlight,
  onToggleScanner,
  onSetWeather,
  onSetAlias,
  onDepositCash,
  onWithdrawCash,
  onStartHustle,
  onCancelHustle,
  onCallService,
  onBuyBlackMarketWeapon,
  onBuyBlackMarketGear,
  capturedPhotos,
  onCapturePhoto,
  onDeletePhoto,
  onToggleStudioBeat,
  onSelectStudioBeat,
  onRallyFromRing,
  onSetCustomWaypoint,
  onClearCustomWaypoint,
  isFullscreen,
  onToggleFullscreen,
  onToggleRpHub,
  onCloseRpHub,
  onCloseRpChat,
  onSubmitRpChat,
  onEquipOrBuyOutfit,
  onEquipOrBuyChain,
  onEquipOrBuyHat,
  onSetWalkStyle,
  onSetStreetBio,
  onSetCrewOrderMode,
  onUseRpItem,
  onSprayGraffiti,
  onOpenCeeLoDice,
  onCloseCeeLoDice,
  onSetCeeLoStake,
  onRollCeeLoDice,
  onSelectNpcOption,
  onCloseNpcMenu,
  onCloseAutoCustoms,
  onApplyAutoPaint,
  onApplyAutoUnderglow,
  onUpgradeAutoArmor,
  onUpgradeAutoTurbo,
  onRepairAndSwapPlates,
  onRefuelActiveVehicle,
  onLaunderDirtyCash,
}: HUDProps) {
  // Both Controls & Street Roster default CLOSED so the 3D world is clean & unobstructed!
  const [keysExpanded, setKeysExpanded] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [minimapMode, setMinimapMode] = useState<MinimapMode>('compact');
  const [phoneStartApp, setPhoneStartApp] = useState<PhoneAppId>('home');
  const [rpChatMode, setRpChatMode] = useState<RpChatMode>('me');
  const [rpChatText, setRpChatText] = useState('');
  const rpChatInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (hud.rpChatOpen) {
      requestAnimationFrame(() => rpChatInputRef.current?.focus());
    }
  }, [hud.rpChatOpen]);

  useEffect(() => {
    if (!hud.phoneOpen) {
      setPhoneStartApp('home');
    }
  }, [hud.phoneOpen]);

  const openBlackMarketOnPhone = () => {
    setPhoneStartApp('blackmarket');
    if (!hud.phoneOpen) {
      onTogglePhone();
    }
  };

  const cycleMinimapMode = useCallback(() => {
    setMinimapMode((prev) =>
      prev === 'compact' ? 'wide' : prev === 'wide' ? 'expanded' : 'compact'
    );
  }, []);

  const weapon = WEAPONS[hud.weaponId];
  const playerGang = GANGS[hud.playerGang];
  const spread = Math.min(20, Math.max(3, hud.crosshairSpread));
  const effectiveMag = Math.max(1, hud.effectiveMagSize || weapon.magSize);
  const magPct = Math.max(0, Math.min(100, (hud.ammoInMag / effectiveMag) * 100));
  const lowAmmo = hud.ammoInMag <= Math.ceil(effectiveMag * 0.25);

  const activeEvent = hud.activeEvent;
  const eventDistMeters = activeEvent
    ? Math.round(
        Math.hypot(
          activeEvent.x - hud.minimap.playerX,
          activeEvent.z - hud.minimap.playerZ
        )
      )
    : 0;

  const activeHustle = hud.activeHustle;
  const hustleDistMeters = activeHustle
    ? Math.round(
        Math.hypot(
          activeHustle.targetX - hud.minimap.playerX,
          activeHustle.targetZ - hud.minimap.playerZ
        )
      )
    : 0;

  const rpModalOpen =
    hud.storeOpen ||
    hud.territoryMapOpen ||
    hud.phoneOpen ||
    hud.emoteWheelOpen ||
    hud.rpHubOpen ||
    hud.rpChatOpen ||
    hud.diceGame.open ||
    Boolean(hud.autoCustoms?.open);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyZ' || e.repeat) return;
      if (hud.inPrison || rpModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      cycleMinimapMode();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.inPrison, rpModalOpen, cycleMinimapMode]);

  const emoteLabel: Record<EmoteId, string> = {
    none: '',
    gang_sign: GANG_SIGN_INFO[hud.playerGang].shortLabel,
    sit: 'Sitting',
    smoke: 'Smoking',
    drink: 'Sipping Lean',
    lay: 'Laying Down',
    hands_up: 'Hands Up',
    flex_cash: 'Flexing Cash',
    chill: 'Chilling',
    pushups: 'Push-Ups',
  };

  const activeShopType = hud.nearStore?.shopType ?? 'bodega';
  const activeShopMeta = SHOP_TYPE_META[activeShopType];
  const activeShopItems = SHOP_INVENTORIES[activeShopType];

  const isItemOwnedOrMaxed = (id: StoreItemId): string | null => {
    if (id === 'ammo' && hud.ownedWeapons.length === 0) return 'No Gun';
    if (id === 'ski_mask' && hud.hasSkiMask) return 'Owned';
    if (id === 'extended_mags' && hud.upgrades.extendedMags) return 'Installed';
    if (id === 'hollow_points' && hud.upgrades.hollowPoints) return 'Loaded';
    if (id === 'tactical_grip' && hud.upgrades.tacticalGrip) return 'Installed';
    if (id === 'heavy_armor' && hud.upgrades.heavyArmor && hud.armor >= 150) return 'Full';
    if (id === 'armor' && hud.armor >= hud.maxArmor) return 'Full';
    if ((id === 'meds' || id === 'bandage') && hud.health >= hud.maxHealth) return 'Full HP';
    if (id === 'clear_heat' && hud.wantedLevel === 0) return '0 Stars';
    return null;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {/* Subtle Peripheral Optical Vignette during First-Person ADS */}
      {hud.phase === 'playing' &&
        !hud.inPrison &&
        hud.perspective === 'fps' &&
        hud.isAds &&
        !hud.holstered && (
          <div
            className="fixed inset-0 transition-opacity duration-150"
            style={{
              background:
                'radial-gradient(circle at center, transparent 58%, rgba(5, 7, 12, 0.42) 100%)',
            }}
          />
        )}

      {/* Damage & Low-Health Screen Edge Vignette */}
      {(hud.damageFlash > 0.02 || (hud.phase === 'playing' && hud.health < 34)) && (
        <div
          className="fixed inset-0 transition-opacity duration-100 pointer-events-none"
          style={{
            opacity: Math.min(
              1,
              Math.max(
                hud.damageFlash * 0.85,
                hud.health < 34 ? ((34 - hud.health) / 34) * 0.58 : 0
              )
            ),
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, transparent 50%, rgba(136, 8, 12, 0.72) 100%)',
            }}
          />
        </div>
      )}

      {/* DIEGETIC IN-WORLD 3D NPC SPEECH BUBBLES (Floating Over Talking Locals, Homies & Studio Artists) */}
      {hud.phase === 'playing' &&
        !hud.inPrison &&
        !hud.phoneOpen &&
        !hud.territoryMapOpen &&
        !hud.storeOpen &&
        !hud.rpHubOpen &&
        !hud.diceGame.open &&
        !hud.autoCustoms?.open &&
        hud.worldBubbles &&
        hud.worldBubbles.length > 0 && (
          <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
            {hud.worldBubbles.map((b) => (
              <div
                key={b.id}
                className="absolute will-change-transform"
                style={{
                  left: `${b.screenX}%`,
                  top: `${b.screenY}%`,
                  transform: `translate(-50%, -100%) scale(${b.scale})`,
                  opacity: b.opacity,
                }}
              >
                <div
                  className="relative max-w-[235px] rounded-md bg-zinc-950/82 px-2.5 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.55)] backdrop-blur-sm border border-white/10"
                  style={{ borderLeftWidth: '3px', borderLeftColor: b.accent }}
                >
                  <div
                    className="text-[9px] font-bold uppercase tracking-[0.12em] leading-none mb-0.5 truncate"
                    style={{ color: b.accent }}
                  >
                    {b.speaker}
                  </div>
                  <div className="text-[11px] font-medium leading-snug text-zinc-100">
                    “{b.text}”
                  </div>
                  <div className="absolute left-1/2 -bottom-[5px] -translate-x-1/2 w-2 h-2 rotate-45 bg-zinc-950/85 border-r border-b border-white/10" />
                </div>
              </div>
            ))}
          </div>
        )}

      {/* CINEMATIC LETTERBOX BARS (Deploy Swoop & Wasted/Downed) */}
      <div
        className={`fixed top-0 inset-x-0 z-30 bg-black pointer-events-none transition-all duration-500 ease-out ${
          hud.deploySwoopActive || hud.phase === 'dead' ? 'h-[7.5vh]' : 'h-0'
        }`}
      />
      <div
        className={`fixed bottom-0 inset-x-0 z-30 bg-black pointer-events-none transition-all duration-500 ease-out ${
          hud.deploySwoopActive || hud.phase === 'dead' ? 'h-[7.5vh]' : 'h-0'
        }`}
      />

      {/* TOP-CENTER AAA TACTICAL COMPASS BAR (Street Free-Roam) */}
      {hud.phase === 'playing' && !hud.inPrison && !hud.deploySwoopActive && (
        <TacticalCompass hud={hud} />
      )}

      {/* GTA-STYLE CAR RADIO FREQUENCY TOAST */}
      {hud.phase === 'playing' && hud.drivingVehicle && hud.radioToast && (
        <div className="fixed top-[4.4rem] left-1/2 -translate-x-1/2 hud-panel border border-amber-400/40 px-4 py-1.5 flex items-center gap-2.5 animate-ui-pop">
          <span className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-amber-300">
            FM
          </span>
          <span className="w-px h-3 bg-white/15" />
          <span className="font-display text-sm font-bold tracking-[0.12em] uppercase text-white">
            {hud.radioToast}
          </span>
        </div>
      )}

      {/* GTA-STYLE DISTRICT ENTRY REVEAL (Bottom-Right Typography) */}
      {hud.phase === 'playing' && !hud.inPrison && hud.districtReveal && (
        <div
          className="fixed bottom-[9.8rem] right-5 text-right pointer-events-none transition-opacity duration-150"
          style={{ opacity: hud.districtReveal.opacity }}
        >
          <div
            className="font-display text-3xl font-bold tracking-[0.08em] uppercase text-white leading-none"
            style={{ textShadow: '0 3px 16px rgba(0,0,0,0.92)' }}
          >
            {hud.districtReveal.name}
          </div>
          <div className="flex items-center justify-end gap-2 mt-1">
            <span
              className="text-[11px] font-semibold tracking-wider uppercase"
              style={{
                color: hud.districtReveal.accent,
                textShadow: '0 2px 10px rgba(0,0,0,0.95)',
              }}
            >
              {hud.districtReveal.subtitle}
            </span>
            <span
              className="w-6 h-[2px]"
              style={{ backgroundColor: hud.districtReveal.accent }}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP-LEFT: ULTRA-CLEAN MINIMAL LOCATION BAR & ACTIVE TRACKERS ONLY */}
      {/* ================================================================= */}
      <div className="fixed top-4 left-4 flex flex-col gap-2">
        <div className="pointer-events-auto hud-panel border border-white/10 px-3.5 py-1.5 flex items-center gap-3 text-xs">
          {hud.inPrison ? (
            <>
              <span className="font-display text-sm font-bold tracking-[0.12em] text-orange-400 uppercase">
                Fulton County Jail
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-zinc-200 font-medium">
                {hud.prisonBlock} F{hud.prisonFloor}
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 whitespace-nowrap">
                {hud.activeTerritory && (
                  <span
                    className="w-1.5 h-1.5 shrink-0"
                    style={{
                      backgroundColor: getFactionColorHex(hud.activeTerritory.owner),
                    }}
                  />
                )}
                <span className="font-display text-sm font-bold tracking-[0.1em] text-white uppercase">
                  {hud.zoneName}
                </span>
              </div>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="font-mono-num text-zinc-300">{hud.clockText}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="font-mono-num text-zinc-400">
                Turf{' '}
                <strong style={{ color: playerGang.accentHex }}>
                  {hud.ownedHoodCount}/{hud.totalHoodCount}
                </strong>
              </span>
            </>
          )}

          <span className="w-px h-3 bg-white/15" />

          <div className="flex items-center gap-3 text-[11px] font-medium">
            <button
              type="button"
              onClick={onTogglePhone}
              className={`cursor-pointer transition-colors ${
                hud.unreadMessages > 0
                  ? 'text-amber-300 hover:text-amber-200'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Phone{hud.unreadMessages > 0 ? ` (${hud.unreadMessages})` : ''}{' '}
              <span className="text-zinc-500">P</span>
            </button>
            <button
              type="button"
              onClick={onToggleEmoteWheel}
              className="text-zinc-400 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
            >
              Emotes <span className="text-zinc-500">B</span>
            </button>
            {!hud.inPrison && (
              <button
                type="button"
                onClick={onToggleRpHub}
                className="text-zinc-400 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
              >
                RP <span className="text-zinc-500">U</span>
              </button>
            )}
            {!hud.inPrison && (
              <button
                type="button"
                onClick={onToggleTerritoryMap}
                className="text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                Map <span className="text-zinc-500">M</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="text-zinc-400 hover:text-white cursor-pointer transition-colors"
              title="Toggle Fullscreen (F11)"
            >
              {isFullscreen ? 'Window' : 'Full'} <span className="text-zinc-500">F11</span>
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              className="text-zinc-400 hover:text-white cursor-pointer transition-colors"
            >
              Menu <span className="text-zinc-500">Esc</span>
            </button>
          </div>
        </div>

        {/* Live Territory Takeover Bar (only when actively contested/capturing) */}
        {!hud.inPrison &&
          hud.activeTerritory &&
          (hud.activeTerritory.contested || hud.activeTerritory.captureProgress > 0) && (
            <div className="w-[16.5rem] hud-panel border border-white/10 px-3 py-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span
                  style={{
                    color: hud.activeTerritory.capturingGang
                      ? GANGS[hud.activeTerritory.capturingGang].accentHex
                      : '#e4e4e7',
                  }}
                >
                  Claiming {hud.activeTerritory.name}
                </span>
                <span className="font-mono-num text-white font-semibold">
                  {Math.round(hud.activeTerritory.captureProgress)}%
                </span>
              </div>
              <div className="h-1 bg-white/12 overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.round(hud.activeTerritory.captureProgress))}%`,
                    backgroundColor: hud.activeTerritory.capturingGang
                      ? GANGS[hud.activeTerritory.capturingGang].primaryHex
                      : playerGang.primaryHex,
                  }}
                />
              </div>
            </div>
          )}

        {/* Active Drive-By / Ambush / Turf Raid Tracker (only when active) */}
        {!hud.inPrison && hud.phase === 'playing' && activeEvent && (
          <div className="w-[16.5rem] hud-panel border border-white/12 px-3 py-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span
                className="font-semibold uppercase tracking-wider"
                style={{ color: GANGS[activeEvent.faction].accentHex }}
              >
                {activeEvent.type === 'driveby'
                  ? 'Drive-By'
                  : activeEvent.type === 'creeping'
                  ? 'Ambush'
                  : 'Turf Raid'}{' '}
                · <span className="font-mono-num text-amber-300">{eventDistMeters}m</span>
              </span>
              <span className="font-mono-num text-zinc-400">{activeEvent.timeLeft}s</span>
            </div>
            <div className="font-display text-sm font-bold tracking-wide text-white uppercase leading-tight">
              {activeEvent.title}
            </div>
            {activeEvent.type === 'driveby' ? (
              <div className="h-1 bg-white/12 overflow-hidden mt-0.5">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${activeEvent.vehicleHpPct ?? 0}%`,
                    backgroundColor:
                      (activeEvent.vehicleHpPct ?? 0) < 35
                        ? '#ef4444'
                        : GANGS[activeEvent.faction].primaryHex,
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Hostiles</span>
                <span className="font-mono-num font-semibold text-white">
                  {activeEvent.remaining}/{activeEvent.total}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Active Street Hustle Tracker (only when active) */}
        {!hud.inPrison && hud.phase === 'playing' && activeHustle && (
          <div className="w-[16.5rem] hud-panel border border-amber-400/30 px-3 py-2 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-amber-300 font-semibold">
                Hustle · <span className="font-mono-num">{hustleDistMeters}m</span>
              </span>
              <span className="font-mono-num text-zinc-300">
                {Math.ceil(activeHustle.timeLeft)}s · +${activeHustle.rewardCash}
              </span>
            </div>
            <div className="font-display text-sm font-bold tracking-wide text-white uppercase leading-tight">
              {activeHustle.title}
            </div>
            {activeHustle.type === 'corner_flip' && (
              <div className="h-1 bg-white/12 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, Math.round(activeHustle.progress))}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* TOP-CENTER: PRISON SENTENCE, REGIME, CHARGES & BAIL BAR (ONLY IN PRISON) */}
      {hud.inPrison && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 hud-panel border px-5 py-2 flex items-center gap-4 text-xs whitespace-nowrap ${
            hud.prisonRegime === 'lockdown' ? 'border-red-500/65' : 'border-orange-500/40'
          }`}
        >
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-orange-300">
              {hud.prisonGoodBehavior ? 'Sentence · 1.25x' : 'Sentence'}
            </span>
            <span className="font-mono-num text-lg font-bold text-white leading-tight">
              {formatSentence(hud.prisonTimeLeft)}
            </span>
          </div>
          <span className="w-px h-6 bg-white/15" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-zinc-400">Status</span>
            <span
              className={`font-display text-xs font-bold tracking-wider uppercase ${
                hud.prisonRegime === 'lockdown'
                  ? 'text-red-400'
                  : hud.prisonGoodBehavior
                  ? 'text-emerald-400'
                  : 'text-zinc-200'
              }`}
            >
              {hud.prisonRegime === 'lockdown'
                ? 'LOCKDOWN'
                : hud.prisonGoodBehavior
                ? 'Good Behavior'
                : 'Rec Time'}
            </span>
          </div>
          <span className="w-px h-6 bg-white/15" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-zinc-400">Charges</span>
            <span className="text-xs font-semibold text-zinc-100">
              {hud.prisonChargesLabel}
            </span>
          </div>
          <span className="w-px h-6 bg-white/15" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-zinc-400">Bail</span>
            <span
              className={`font-mono-num text-xs font-bold ${
                hud.bankCash >= hud.prisonBailCost ? 'text-emerald-400' : 'text-zinc-300'
              }`}
            >
              ${hud.prisonBailCost}
            </span>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP-RIGHT: SAINTS ROW RADIAL STATUS RING, CASH, STATS & WANTED    */}
      {/* ================================================================= */}
      <div className="fixed top-4 right-5 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-3">
          {/* Clean Floating Cash Balance */}
          <div className="flex flex-col items-end drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            <span className="font-mono-num text-2xl font-bold tracking-tight text-emerald-400 leading-none">
              ${hud.cash.toLocaleString()}
            </span>
            {hud.dirtyCash > 0 && (
              <span className="font-mono-num text-[11px] font-bold text-amber-400 mt-0.5">
                Dirty ${hud.dirtyCash.toLocaleString()}
              </span>
            )}
            {hud.bankCash > 0 && (
              <span className="font-mono-num text-[11px] font-medium text-sky-300/90 mt-0.5">
                Bank ${hud.bankCash.toLocaleString()}
              </span>
            )}
          </div>

          {/* Saints Row 2 Inspired Circular Weapon / Health / Armor / Rep Radial Ring */}
          {(() => {
            const hpRatio = Math.max(0, Math.min(1, hud.health / Math.max(1, hud.maxHealth)));
            const armRatio = Math.max(0, Math.min(1, hud.armor / Math.max(1, hud.maxArmor)));
            const repRatio = Math.max(0.08, Math.min(1, (hud.rep % 250) / 250));
            const outerR = 26;
            const midR = 21.5;
            const innerR = 17.5;
            const outerC = 2 * Math.PI * outerR;
            const midC = 2 * Math.PI * midR;
            const innerC = 2 * Math.PI * innerR;
            const hasGunEquipped = !hud.inPrison && hud.ownedWeapons.length > 0 && !hud.holstered;
            const rimCount = hasGunEquipped
              ? `${hud.ammoInMag}`
              : hud.inPrison
              ? hud.prisonWeapon === 'shank'
                ? '1'
                : '×'
              : `x${hud.ownedHoodCount}`;
            return (
              <div
                className="relative w-[62px] h-[62px] shrink-0 rounded-full bg-[#090c14]/84 border border-white/16 shadow-[0_6px_22px_rgba(0,0,0,0.82)] flex items-center justify-center"
                title={`HP ${hud.health}/${hud.maxHealth} · Armor ${hud.armor}/${hud.maxArmor} · Rep ${hud.rep}`}
              >
                <svg viewBox="0 0 62 62" className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="31" cy="31" r={outerR} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.0" />
                  <circle cx="31" cy="31" r={midR} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="2.4" />
                  <circle cx="31" cy="31" r={innerR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.8" />
                  <circle
                    cx="31"
                    cy="31"
                    r={outerR}
                    fill="none"
                    stroke={hpRatio <= 0.28 ? '#ef4444' : '#f97316'}
                    strokeWidth="3.0"
                    strokeLinecap="round"
                    strokeDasharray={outerC}
                    strokeDashoffset={outerC * (1 - hpRatio)}
                  />
                  <circle
                    cx="31"
                    cy="31"
                    r={midR}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeDasharray={midC}
                    strokeDashoffset={midC * (1 - armRatio)}
                  />
                  <circle
                    cx="31"
                    cy="31"
                    r={innerR}
                    fill="none"
                    stroke={playerGang.accentHex}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeDasharray={innerC}
                    strokeDashoffset={innerC * (1 - repRatio)}
                  />
                </svg>
                <div className="relative z-10 flex items-center justify-center">
                  {hud.inPrison ? (
                    <PrisonMeleeSilhouette weaponId={hud.prisonWeapon} className="w-7 h-4 text-zinc-100" />
                  ) : hasGunEquipped ? (
                    <WeaponSilhouette weaponId={hud.weaponId} className="w-8 h-4 text-zinc-100" />
                  ) : (
                    <span
                      className="font-display text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: playerGang.accentHex }}
                    >
                      {playerGang.shortName.slice(0, 3)}
                    </span>
                  )}
                </div>
                <span
                  className="absolute -bottom-0.5 -right-1 z-20 px-1.5 py-[1px] rounded bg-[#090c14] border border-white/20 font-mono-num text-[10px] font-bold leading-tight text-white shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                >
                  {rimCount}
                </span>
              </div>
            );
          })()}
        </div>

        {/* Quiet 1-Line Street Identity & Bodies Readout */}
        <div className="pointer-events-auto flex items-center gap-2 text-[11px] font-medium text-zinc-200 drop-shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
          <span style={{ color: hud.inPrison ? '#fb923c' : playerGang.accentHex }}>
            {hud.inPrison ? `Inmate #${hud.playerInmateNumber}` : hud.rank}
          </span>
          <span className="text-white/30" aria-hidden="true">·</span>
          <span className="font-mono-num">
            {hud.bodiesThisLife} {hud.bodiesThisLife === 1 ? 'Body' : 'Bodies'}
            {hud.streak >= 2 ? ` (${hud.streak}x)` : ''}
          </span>
          <span className="text-white/30" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setRosterOpen((v) => !v)}
            className="text-zinc-400 hover:text-white cursor-pointer transition-colors"
          >
            {rosterOpen ? 'Hide Roster' : 'Roster'}
          </button>
        </div>

        {/* Classic Crisp 5 Wanted Stars + Live APD Pursuit/Search Status (ONLY visible when Wanted > 0) */}
        {!hud.inPrison && hud.wantedLevel > 0 && (
          <div className="flex items-center gap-2 pt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            {hud.policeStatus !== 'clear' && (
              <span
                className={`font-display text-[11px] font-bold tracking-[0.14em] uppercase ${
                  hud.policeStatus === 'pursuit' ? 'text-red-400' : 'text-sky-300'
                }`}
              >
                {hud.policeStatus === 'pursuit' ? 'APD Pursuit' : 'APD Searching'}
              </span>
            )}
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg
                  key={star}
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill={star <= hud.wantedLevel ? '#facc15' : 'rgba(15, 18, 26, 0.55)'}
                  stroke={star <= hud.wantedLevel ? '#b45309' : 'rgba(255,255,255,0.22)'}
                  strokeWidth="1.5"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              ))}
            </div>
          </div>
        )}

        {/* On-Demand Collapsible Street Roster (hidden by default!) */}
        {rosterOpen && (
          <div className="pointer-events-auto mt-1 w-[13.5rem] hud-panel border border-white/12 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10 text-[11px] text-zinc-400">
              <span>{hud.inPrison ? 'Cellblock' : 'Nearby'}</span>
              <span className="font-mono-num">Total {hud.kills}</span>
            </div>
            <div className="flex flex-col divide-y divide-white/[0.06]">
              {hud.nearbyRoster.map((member, idx) => (
                <div
                  key={`${member.name}-${idx}`}
                  className={`flex items-center justify-between px-3 py-1 text-[11px] ${
                    member.isPlayer ? 'bg-white/[0.08] text-white font-semibold' : 'text-zinc-300'
                  }`}
                >
                  <span className="truncate pr-2">{member.name}</span>
                  <span className="font-mono-num font-bold shrink-0" style={{ color: member.color }}>
                    {member.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BUSTED / EVENT NOTICE BANNER */}
      {hud.bustedNotice && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 hud-panel border border-red-500/50 px-5 py-2 font-display text-sm font-bold tracking-[0.14em] uppercase text-white whitespace-nowrap ${
            hud.inPrison ? 'top-[74px]' : 'top-16'
          }`}
        >
          {hud.bustedNotice}
        </div>
      )}

      {hud.bannerMessage && !hud.bustedNotice && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 hud-panel border border-white/15 px-4 py-1.5 text-xs font-medium text-amber-200 whitespace-nowrap ${
            hud.inPrison ? 'top-[74px]' : 'top-16'
          }`}
        >
          {hud.bannerMessage}
        </div>
      )}

      {/* ================================================================= */}
      {/* CENTER: PRECISION RETICLE, DIRECTIONAL HIT ARC & HITMARKER        */}
      {/* ================================================================= */}
      {hud.phase === 'playing' && !rpModalOpen && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {hud.damageIndicators.map((ind) => (
            <div
              key={ind.id}
              className="absolute top-1/2 left-1/2 -ml-[96px] -mt-[96px] w-[192px] h-[192px] pointer-events-none"
              style={{
                opacity: ind.opacity,
                transform: `rotate(${(ind.angle * 180) / Math.PI}deg)`,
              }}
            >
              <svg viewBox="0 0 196 196" className="w-full h-full">
                <path d="M 98 6 L 107 17 L 98 13.5 L 89 17 Z" fill="#ef4444" />
                <path
                  d="M 62 22 A 84 84 0 0 1 134 22"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          ))}

          {hud.drivingVehicle ? null : hud.inPrison ? (
            <div className="w-[3px] h-[3px] rounded-full bg-orange-400 shadow-[0_0_2px_rgba(0,0,0,1)]" />
          ) : !hud.holstered ? (
            hud.perspective === 'fps' && hud.isAds ? (
              <div className="w-[2px] h-[2px] rounded-full bg-white/85 shadow-[0_0_2px_rgba(0,0,0,1)]" />
            ) : (
              <>
                <div
                  className="absolute left-1/2 -translate-x-1/2 w-[1.5px] h-[4.5px] bg-white/92 shadow-[0_0_1.5px_rgba(0,0,0,0.95)]"
                  style={{ bottom: `${spread}px` }}
                />
                <div
                  className="absolute left-1/2 -translate-x-1/2 w-[1.5px] h-[4.5px] bg-white/92 shadow-[0_0_1.5px_rgba(0,0,0,0.95)]"
                  style={{ top: `${spread}px` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-[1.5px] w-[4.5px] bg-white/92 shadow-[0_0_1.5px_rgba(0,0,0,0.95)]"
                  style={{ right: `${spread}px` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-[1.5px] w-[4.5px] bg-white/92 shadow-[0_0_1.5px_rgba(0,0,0,0.95)]"
                  style={{ left: `${spread}px` }}
                />
                <div className="w-[2px] h-[2px] rounded-full bg-white shadow-[0_0_2px_rgba(0,0,0,1)]" />
              </>
            )
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-[2.5px] h-[2.5px] rounded-full bg-white/55" />
              <span className="mt-3 text-[11px] font-medium text-zinc-200 bg-[#080b11]/86 px-2.5 py-1 whitespace-nowrap">
                {hud.ownedWeapons.length === 0 ? (
                  <>
                    Unarmed · Press <strong className="text-amber-300">P</strong> → Black Market
                  </>
                ) : (
                  <>
                    Holstered · Press <strong className="text-white">X</strong> to Draw
                  </>
                )}
              </span>
            </div>
          )}

          {/* Crisp Tactical Hitmarker */}
          {hud.hitmarkerType !== 'none' && (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_0_3px_rgba(0,0,0,0.95)]"
            >
              <g
                stroke="rgba(0,0,0,0.85)"
                strokeWidth={hud.hitmarkerType === 'body' ? '2.6' : '3.2'}
                strokeLinecap="square"
              >
                <line x1="4" y1="4" x2="9.5" y2="9.5" />
                <line x1="20" y1="4" x2="14.5" y2="9.5" />
                <line x1="4" y1="20" x2="9.5" y2="14.5" />
                <line x1="20" y1="20" x2="14.5" y2="14.5" />
              </g>
              <g
                stroke={
                  hud.hitmarkerType === 'kill'
                    ? '#ef4444'
                    : hud.hitmarkerType === 'head'
                    ? '#f59e0b'
                    : '#ffffff'
                }
                strokeWidth={hud.hitmarkerType === 'body' ? '1.4' : '1.9'}
                strokeLinecap="square"
              >
                <line x1="4" y1="4" x2="9.5" y2="9.5" />
                <line x1="20" y1="4" x2="14.5" y2="9.5" />
                <line x1="4" y1="20" x2="9.5" y2="14.5" />
                <line x1="20" y1="20" x2="14.5" y2="14.5" />
              </g>
            </svg>
          )}

          {/* Floating Combat Kill Callouts */}
          {hud.combatPopups.length > 0 && (
            <div className="absolute left-8 top-4 flex flex-col items-start gap-1 pointer-events-none">
              {hud.combatPopups.map((pop, idx) => (
                <div
                  key={pop.id}
                  className="flex items-baseline gap-2 whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                  style={{ opacity: pop.opacity * (idx === 0 ? 1 : 0.78) }}
                >
                  <span
                    className="font-display text-xs font-bold tracking-[0.12em] uppercase"
                    style={{ color: pop.accent }}
                  >
                    {pop.label}
                  </span>
                  {pop.sublabel && (
                    <span className="font-mono-num text-[11px] font-bold text-white">
                      {pop.sublabel}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Reload Bar beneath Reticle */}
          {!hud.inPrison && hud.reloading && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
              <div className="w-24 h-1 bg-black/75 overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold tracking-wider text-amber-300 uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                Reloading
              </span>
            </div>
          )}

          {/* APD Arrest Progress */}
          {!hud.inPrison && hud.arrestProgress > 0.02 && (
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[260px] hud-panel border border-red-500/50 px-3.5 py-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-red-400">APD Cuffing · Move or Fight</span>
                <span className="font-mono-num text-white">
                  {Math.round(hud.arrestProgress * 100)}%
                </span>
              </div>
              <div className="h-1.5 bg-white/15 overflow-hidden">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.min(100, Math.round(hud.arrestProgress * 100))}%`,
                    background: 'linear-gradient(90deg, #ef4444 0%, #3b82f6 100%)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* CENTER-BOTTOM: CLEAN CONTEXTUAL ACTION PROMPT ONLY WHEN RELEVANT  */}
      {/* ================================================================= */}
      {hud.phase === 'playing' && !rpModalOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          {/* Live 4-Choice NPC Street Roleplay Interaction Menu */}
          {hud.npcInteractionMenu && (
            <div className="pointer-events-auto w-[21rem] bg-[#0a0e17]/95 border border-white/18 rounded-xl shadow-2xl overflow-hidden text-zinc-100">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-[#0d1320]">
                <div className="min-w-0">
                  <div
                    className="text-xs font-extrabold truncate"
                    style={{ color: getFactionAccent(hud.npcInteractionMenu.faction) }}
                  >
                    {hud.npcInteractionMenu.targetName}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    {hud.npcInteractionMenu.targetRole}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCloseNpcMenu}
                  className="text-[10px] font-mono-num uppercase text-zinc-400 hover:text-white px-1.5 py-0.5 border border-white/10 rounded"
                >
                  Esc
                </button>
              </div>
              <div className="p-1.5 flex flex-col gap-1">
                {hud.npcInteractionMenu.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => onSelectNpcOption(opt.id)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.09] disabled:opacity-40 disabled:cursor-not-allowed border border-white/8 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className="w-5 h-5 rounded flex items-center justify-center font-mono-num text-[11px] font-black shrink-0 bg-black/50 border border-white/15"
                      style={{ color: opt.accent }}
                    >
                      {opt.keyNum}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white leading-tight truncate">
                        {opt.label}
                      </div>
                      <div className="text-[10px] text-zinc-400 truncate">{opt.sublabel}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hud.nearbyRpPrompt && !hud.npcInteractionMenu && (
            <div
              className={`hud-panel border px-3.5 py-1.5 text-xs text-white flex items-center gap-2 whitespace-nowrap ${
                hud.nearbyRpPrompt.kind === 'vehicle_carjack'
                  ? 'border-red-400/45'
                  : hud.nearbyRpPrompt.kind === 'vehicle_enter'
                  ? 'border-sky-400/40'
                  : 'border-white/15'
              }`}
            >
              <span
                className={`font-mono-num font-bold ${
                  hud.nearbyRpPrompt.kind === 'vehicle_carjack'
                    ? 'text-red-400'
                    : hud.nearbyRpPrompt.kind === 'vehicle_enter'
                    ? 'text-sky-300'
                    : 'text-amber-300'
                }`}
              >
                [F]
              </span>
              <span className="font-semibold">{hud.nearbyRpPrompt.label}</span>
              <span className="text-zinc-400">· {hud.nearbyRpPrompt.sublabel}</span>
            </div>
          )}
          {hud.inPrison && hud.nearShank && (
            <div className="hud-panel border border-orange-400/40 px-3.5 py-1.5 text-xs text-white flex items-center gap-2 whitespace-nowrap">
              <span className="font-mono-num font-bold text-orange-300">[E]</span>
              <span className="font-semibold">Grab Hidden Prison Shank</span>
            </div>
          )}
          {!hud.inPrison && hud.nearFenceVault && !hud.isVaulting && (
            <div className="hud-panel border border-white/15 px-3.5 py-1.5 text-xs text-white flex items-center gap-2 whitespace-nowrap">
              <span className="font-mono-num font-bold text-amber-300">[Space]</span>
              <span className="font-semibold">Vault Fence</span>
            </div>
          )}
          {!hud.inPrison && hud.nearStore && (
            <div className="hud-panel border border-white/18 px-4 py-2 text-xs text-white flex items-center gap-2.5 whitespace-nowrap">
              <span
                className="font-mono-num font-bold"
                style={{ color: SHOP_TYPE_META[hud.nearStore.shopType].accentHex }}
              >
                [E]
              </span>
              <span className="font-semibold">{hud.nearStore.name}</span>
              <span className="text-zinc-400">
                · {SHOP_TYPE_META[hud.nearStore.shopType].categoryLabel}
              </span>
            </div>
          )}
          {!hud.pointerLocked && (
            <button
              type="button"
              onClick={onLockPointer}
              className="pointer-events-auto hud-panel hover:bg-black/90 border border-white/25 px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap"
            >
              {hud.inPrison ? 'Click to Resume Cellblock Control' : 'Click Anywhere to Lock Aim'}
            </button>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* AAA STUDIO SPECIALIZED VENDOR / SHOP MODAL                        */}
      {/* ================================================================= */}
      {hud.phase === 'playing' && hud.storeOpen && hud.nearStore && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-black/75 p-6">
          <div className="w-full max-w-2xl bg-[#0a0d13]/96 border border-white/12 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col">
            {/* Crisp Top Accent Hairline */}
            <div
              className="h-[2px] w-full"
              style={{
                backgroundColor:
                  hud.nearStore.isHideout && hud.nearStore.gang === hud.playerGang
                    ? playerGang.primaryHex
                    : activeShopMeta.accentHex,
              }}
            />

            {/* Header */}
            <div className="px-6 pt-5 pb-4 border-b border-white/10 flex items-end justify-between gap-4">
              <div>
                <div
                  className="text-[11px] font-semibold tracking-[0.14em] uppercase"
                  style={{
                    color:
                      hud.nearStore.isHideout && hud.nearStore.gang === hud.playerGang
                        ? playerGang.accentHex
                        : activeShopMeta.accentHex,
                  }}
                >
                  {activeShopMeta.categoryLabel}
                  {hud.nearStore.isHideout && hud.nearStore.gang === hud.playerGang
                    ? ' · 25% Crew Discount'
                    : ''}
                </div>
                <h3 className="font-display text-3xl font-bold tracking-wide text-white uppercase leading-none mt-1">
                  {hud.nearStore.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-1">{hud.nearStore.subtitle}</p>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                  Street Cash
                </div>
                <div className="font-mono-num text-2xl font-bold text-emerald-400 leading-tight">
                  ${hud.cash.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Curated 2-Column Shop Inventory Grid (ONLY items stocked at this vendor!) */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[58vh] overflow-y-auto ui-scroll">
              {activeShopItems.map((itemId, index) => {
                const def = STORE_CATALOG[itemId];
                const isOwnHideout = Boolean(
                  hud.nearStore?.isHideout && hud.nearStore.gang === hud.playerGang
                );
                const statusLabel = isItemOwnedOrMaxed(itemId);
                const effectiveCost = isOwnHideout ? Math.round(def.cost * 0.75) : def.cost;
                const canBuy = !statusLabel && hud.cash >= effectiveCost;

                return (
                  <button
                    key={itemId}
                    type="button"
                    onClick={() => onBuyStoreItem(itemId)}
                    disabled={!canBuy}
                    className={`group flex flex-col justify-between gap-2.5 p-3.5 border text-left transition-colors ${
                      canBuy
                        ? 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 hover:border-white/28 cursor-pointer'
                        : 'bg-black/25 border-white/[0.06] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono-num text-[11px] font-bold"
                            style={{ color: def.accent }}
                          >
                            {index + 1}
                          </span>
                          <span className="text-sm font-semibold text-white truncate">
                            {def.label}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 leading-snug mt-1">
                          {def.effect}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                        {def.category}
                      </span>
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          statusLabel
                            ? 'text-zinc-400'
                            : canBuy
                            ? 'text-emerald-400'
                            : 'text-red-400/80'
                        }`}
                      >
                        {statusLabel ?? `$${effectiveCost}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean Footer: Installed Gear Readout + Close */}
            <div className="px-6 py-3.5 border-t border-white/10 bg-black/35 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span className="font-mono-num">
                  HP <strong className="text-zinc-200">{hud.health}</strong>
                </span>
                <span className="font-mono-num">
                  Armor <strong className="text-sky-300">{hud.armor}/{hud.maxArmor}</strong>
                </span>
                {hud.upgrades.extendedMags && (
                  <span className="text-amber-300 font-medium">Drum Mags</span>
                )}
                {hud.upgrades.hollowPoints && (
                  <span className="text-red-400 font-medium">+P Rounds</span>
                )}
                {hud.upgrades.tacticalGrip && (
                  <span className="text-violet-300 font-medium">Compensator</span>
                )}
              </div>

              <button
                type="button"
                onClick={onCloseStore}
                className="px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 cursor-pointer transition-colors"
              >
                Leave [E]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* BOTTOM-LEFT: ACTIVE BUFFS, STREET CHATTER & GTA-V RADAR + VITALS  */}
      {/* ================================================================= */}
      <div
        className={`fixed bottom-4 left-4 flex flex-col gap-2 transition-[width] duration-150 ${
          !hud.inPrison && minimapMode === 'expanded' ? 'w-[21.25rem]' : 'w-[15.5rem]'
        }`}
      >
        {/* Quiet Street Chatter (max 2 recent lines) */}
        {hud.chatter.length > 0 && (
          <div className="flex flex-col gap-1">
            {hud.chatter.slice(0, 2).map((line) => (
              <div
                key={line.id}
                className="bg-[#080b11]/82 border border-white/[0.07] px-2.5 py-1 text-[11px] leading-snug text-zinc-200"
              >
                <span
                  className="font-semibold mr-1.5"
                  style={{ color: getFactionAccent(line.faction) }}
                >
                  {line.speaker}:
                </span>
                <span>{line.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* Active Timed Shop Buffs & Statuses (ONLY visible when active!) */}
        {(hud.activeBuffs.length > 0 ||
          hud.wearingMask ||
          hud.flashlightOn ||
          hud.activeEmote !== 'none' ||
          (!hud.inPrison && hud.inBush)) && (
          <div className="flex flex-col gap-1">
            {hud.activeBuffs.map((buff) => (
              <div
                key={buff.id}
                className="bg-[#080b11]/86 border border-white/10 px-2.5 py-1 flex items-center justify-between text-[11px]"
              >
                <span className="font-medium" style={{ color: buff.accent }}>
                  {buff.label}
                </span>
                <span className="font-mono-num font-bold text-white">{buff.timeLeft}s</span>
              </div>
            ))}
            {(hud.wearingMask ||
              hud.flashlightOn ||
              hud.activeEmote !== 'none' ||
              (!hud.inPrison && hud.inBush)) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 px-1 text-[11px] font-medium text-zinc-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                {!hud.inPrison && hud.inBush && (
                  <span className="text-emerald-300">
                    {hud.isCrouching ? 'Hidden in Bush' : 'In Bush [C]'}
                  </span>
                )}
                {hud.wearingMask && <span className="text-zinc-200">Mask On</span>}
                {hud.flashlightOn && <span className="text-amber-300">Light On</span>}
                {hud.activeEmote !== 'none' && (
                  <span style={{ color: playerGang.accentHex }}>
                    {emoteLabel[hud.activeEmote]}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Prison-only simple vitals bar; Street mode uses Minimap with integrated Vitals! */}
        {hud.inPrison ? (
          <div className="hud-panel border border-white/12 p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">Health</span>
              <span className="font-mono-num font-bold text-white">{hud.health}</span>
            </div>
            <div className="h-1.5 bg-white/12 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
              />
            </div>
          </div>
        ) : (
          <Minimap
            data={hud.minimap}
            health={hud.health}
            maxHealth={hud.maxHealth}
            armor={hud.armor}
            maxArmor={hud.maxArmor}
            stamina={hud.stamina}
            maxStamina={hud.maxStamina}
            hunger={hud.hunger}
            thirst={hud.thirst}
            mode={minimapMode}
            onCycleMode={cycleMinimapMode}
            onOpenMap={onToggleTerritoryMap}
          />
        )}
      </div>

      {/* ================================================================= */}
      {/* BOTTOM-RIGHT: SLEEK AAA WEAPON READOUT + INTEGRATED SLOT STRIP    */}
      {/* ================================================================= */}
      <div className="fixed bottom-4 right-5 flex flex-col items-end gap-1.5">
        {/* Optional On-Demand Controls Overlay (collapsed by default!) */}
        <div className="pointer-events-auto hidden md:flex flex-col items-end">
          {keysExpanded && (
            <div className="mb-1.5 hud-panel border border-white/12 px-3 py-2 flex flex-col items-end gap-1 text-[11px] text-zinc-300">
              {hud.inPrison ? (
                <>
                  <div>Strike <strong className="text-white ml-1.5">LMB</strong></div>
                  <div>Grab Shank <strong className="text-orange-300 ml-1.5">E</strong></div>
                  <div>Fists / Shank <strong className="text-white ml-1.5">1 / 2</strong></div>
                  <div>Bail / Work / Chow <strong className="text-white ml-1.5">F</strong></div>
                  <div>Camera <strong className="text-white ml-1.5">V</strong></div>
                </>
              ) : (
                <>
                  <div>Reload / Roll <strong className="text-white ml-1.5">R / Q</strong></div>
                  <div>AR-P Binary Toggle <strong className="text-red-400 ml-1.5">N</strong></div>
                  <div>Vault / Crouch <strong className="text-white ml-1.5">Space / C</strong></div>
                  <div>Interact / Shop <strong className="text-white ml-1.5">F / E</strong></div>
                  <div>Light / Mask <strong className="text-white ml-1.5">L / H</strong></div>
                  <div>Holster / Cam <strong className="text-white ml-1.5">X / V</strong></div>
                  <div>Radar / Map <strong className="text-white ml-1.5">Z / M</strong></div>
                  <div>RP Hub / Chat <strong className="text-sky-300 ml-1.5">U / Y</strong></div>
                  <div>Dice / Spray Tag <strong className="text-amber-300 ml-1.5">J / K</strong></div>
                  <div>
                    {hud.rallyCooldown > 0 ? `Rally (${hud.rallyCooldown}s)` : 'Rally Crew'}
                    <strong className="text-amber-300 ml-1.5">G</strong>
                  </div>
                </>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setKeysExpanded((v) => !v)}
            className="text-[10px] font-medium tracking-wider uppercase text-zinc-400 hover:text-white cursor-pointer transition-colors drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
          >
            {keysExpanded ? 'Hide Controls' : 'Controls'}
          </button>
        </div>

        {/* Sleek Weapon Readout Plate */}
        {hud.inPrison ? (
          <div className="hud-panel border border-orange-500/35 px-4 py-2.5 min-w-[15rem] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-lg font-bold tracking-wide text-white uppercase leading-none">
                  {hud.prisonWeapon === 'shank' ? 'Prison Shank' : 'Bare Fists'}
                </div>
                <div className="text-[11px] text-orange-300 mt-0.5">
                  {hud.prisonWeapon === 'shank' ? 'Shiv · 52 DMG' : 'Melee · 24 DMG'}
                </div>
              </div>
              <PrisonMeleeSilhouette weaponId={hud.prisonWeapon} className="w-16 h-6" />
            </div>
            <div className="pointer-events-auto grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onSelectPrisonWeapon('fists')}
                className={`py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                  hud.prisonWeapon === 'fists'
                    ? 'bg-orange-500/20 border-orange-400/60 text-white'
                    : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                1 · Fists
              </button>
              <button
                type="button"
                disabled={!hud.hasShank}
                onClick={() => hud.hasShank && onSelectPrisonWeapon('shank')}
                className={`py-1 text-[11px] font-medium border transition-colors ${
                  !hud.hasShank
                    ? 'bg-black/25 border-white/[0.06] text-zinc-600 cursor-not-allowed'
                    : hud.prisonWeapon === 'shank'
                    ? 'bg-orange-500/20 border-orange-400/60 text-white cursor-pointer'
                    : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:text-white cursor-pointer'
                }`}
              >
                2 · {hud.hasShank ? 'Shank' : 'Locked'}
              </button>
            </div>
          </div>
        ) : hud.drivingVehicle ? (
          <div className="w-[18.5rem] flex flex-col gap-1">
            <div className="hud-panel border border-white/14 overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <span className="font-display text-lg font-bold tracking-wide text-white uppercase leading-none truncate">
                    {hud.drivingVehicle.name}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] font-medium">
                    <span className="text-zinc-400">
                      {hud.drivingVehicle.style === 'box_truck'
                        ? 'Freight Truck'
                        : hud.drivingVehicle.style === 'pickup'
                        ? 'Urban Pickup'
                        : hud.drivingVehicle.style === 'suv'
                        ? 'Full-Size SUV'
                        : hud.drivingVehicle.style === 'apd_cruiser'
                        ? 'APD Interceptor'
                        : 'Muscle Sedan'}
                    </span>
                    {hud.drivingVehicle.isStolen && (
                      <>
                        <span className="text-white/25">·</span>
                        <span className="text-red-400 font-semibold uppercase tracking-wider">
                          Stolen
                        </span>
                      </>
                    )}
                    {hud.drivingVehicle.sirenOn && (
                      <>
                        <span className="text-white/25">·</span>
                        <span className="text-sky-400 font-semibold uppercase tracking-wider">
                          Code 3
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline gap-2 shrink-0">
                  <span
                    className={`font-mono-num text-xs font-bold px-1.5 py-0.5 border ${
                      hud.drivingVehicle.gear === 'R'
                        ? 'border-red-400/50 text-red-300 bg-red-500/15'
                        : 'border-white/15 text-amber-300 bg-white/[0.06]'
                    }`}
                  >
                    {hud.drivingVehicle.gear}
                  </span>
                  <div className="flex items-baseline gap-1 font-mono-num leading-none">
                    <span className="text-3xl font-bold tracking-tight text-white">
                      {hud.drivingVehicle.speedMph}
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-400 uppercase">MPH</span>
                  </div>
                </div>
              </div>

              {/* Segmented Live RPM Tachometer + FM Radio Readout */}
              <div className="px-3.5 pb-2 flex flex-col gap-1.5">
                <div className="grid grid-cols-16 gap-[2px] h-1.5">
                  {Array.from({ length: 16 }, (_, idx) => {
                    const segThreshold = ((idx + 1) / 16) * 100;
                    const lit = hud.drivingVehicle!.rpmPct >= segThreshold - 4;
                    const isRedline = idx >= 13;
                    const isHigh = idx >= 10;
                    return (
                      <div
                        key={idx}
                        className="h-full transition-colors duration-75"
                        style={{
                          backgroundColor: lit
                            ? isRedline
                              ? '#ef4444'
                              : isHigh
                              ? '#f59e0b'
                              : '#e4e4e7'
                            : 'rgba(255,255,255,0.1)',
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-mono-num uppercase tracking-wider text-amber-300/90 truncate">
                    FM · {hud.drivingVehicle.radioStation}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono-num tabular-nums">
                    <span
                      className={
                        hud.drivingVehicle.fuel < 20 ? 'text-amber-400 font-bold' : 'text-zinc-400'
                      }
                    >
                      FUEL{' '}
                      <strong
                        className={hud.drivingVehicle.fuel < 20 ? 'text-amber-300' : 'text-sky-300'}
                      >
                        {Math.round(hud.drivingVehicle.fuel)}%
                      </strong>
                    </span>
                    <span className="text-zinc-400">
                      HP{' '}
                      <strong className="text-zinc-200">
                        {Math.round(
                          (hud.drivingVehicle.hp / Math.max(1, hud.drivingVehicle.maxHp)) * 100
                        )}
                        %
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Ultra-thin Fuel & Chassis Integrity Bars */}
              <div className="h-[2px] bg-white/10 w-full">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.max(2, Math.round(hud.drivingVehicle.fuel))}%`,
                    backgroundColor: hud.drivingVehicle.fuel < 20 ? '#f59e0b' : '#38bdf8',
                  }}
                />
              </div>
              <div className="h-[2px] bg-white/10 w-full">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.max(
                      4,
                      Math.round((hud.drivingVehicle.hp / Math.max(1, hud.drivingVehicle.maxHp)) * 100)
                    )}%`,
                    backgroundColor:
                      hud.drivingVehicle.hp / Math.max(1, hud.drivingVehicle.maxHp) < 0.35
                        ? '#ef4444'
                        : hud.drivingVehicle.hp / Math.max(1, hud.drivingVehicle.maxHp) < 0.65
                        ? '#f59e0b'
                        : '#22c55e',
                  }}
                />
              </div>
            </div>

            {/* Compact Driving Controls Strip */}
            <div className="bg-[#080b11]/86 border border-white/10 px-2.5 py-1 flex items-center justify-between text-[10px] text-zinc-300">
              <span><strong className="text-white">F</strong> Exit</span>
              <span><strong className="text-white">Space</strong> Drift</span>
              <span><strong className="text-amber-300">T</strong> Radio</span>
              <span><strong className="text-white">E</strong> Horn</span>
              <span><strong className="text-white">V</strong> {hud.perspective === 'fps' ? 'Chase' : 'Cab'}</span>
              {hud.drivingVehicle.canSiren ? (
                <span><strong className="text-sky-300">Q</strong> Siren</span>
              ) : (
                <span><strong className="text-white">L</strong> Lights</span>
              )}
            </div>
          </div>
        ) : hud.ownedWeapons.length === 0 ? (
          <div className="w-[16rem] flex flex-col gap-1">
            <div className="hud-panel border border-amber-400/35 overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="font-display text-lg font-bold tracking-wide text-white uppercase leading-none">
                    Unarmed
                  </span>
                  <span className="text-[10.5px] text-amber-300 mt-1">
                    No Guns · Open Black Market [P]
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openBlackMarketOnPhone}
                  className="pointer-events-auto px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-zinc-950 cursor-pointer transition-colors shrink-0"
                >
                  Shop
                </button>
              </div>
              <div className="h-[2px] bg-white/10 w-full">
                <div className="h-full w-0 bg-amber-400" />
              </div>
            </div>

            <div className="pointer-events-auto grid grid-cols-4 gap-1">
              {WEAPON_ORDER.map((wid) => {
                const w = WEAPONS[wid];
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={openBlackMarketOnPhone}
                    title={`Buy ${w.name} on Black Market [P]`}
                    className="py-1 px-1 text-[10px] font-medium border truncate cursor-pointer transition-colors bg-black/40 text-zinc-600 border-white/[0.07] hover:text-amber-300 hover:border-amber-400/35"
                  >
                    <span className="font-mono-num text-zinc-600 mr-1">{w.slot}</span>
                    {w.shortName.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="w-[16rem] flex flex-col gap-1">
            <div className="hud-panel border border-white/12 overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <span className="font-display text-lg font-bold tracking-wide text-white uppercase leading-none truncate">
                    {hud.weaponId === 'glock_switch' && hud.upgrades.glockSwitch
                      ? 'G19 Switch'
                      : hud.weaponId === 'arp' && hud.upgrades.arpBinary
                      ? 'AR-P Binary'
                      : weapon.shortName}
                  </span>
                  <span
                    className={`text-[10px] font-medium mt-1 ${
                      hud.reloading
                        ? 'text-amber-300'
                        : hud.weaponId === 'arp' && hud.upgrades.arpBinary && hud.arpBinaryMode && !hud.holstered
                        ? 'text-red-400'
                        : (hud.weaponId === 'glock_switch' && hud.upgrades.glockSwitch) || weapon.automatic
                        ? 'text-amber-300'
                        : 'text-zinc-400'
                    }`}
                  >
                    {hud.reloading
                      ? 'Reloading...'
                      : hud.holstered
                      ? 'Holstered'
                      : hud.weaponId === 'arp'
                      ? hud.upgrades.arpBinary
                        ? hud.arpBinaryMode
                          ? '5.56 · Binary [N]'
                          : '5.56 · Semi [N]'
                        : '5.56 · Semi (Stock)'
                      : hud.weaponId === 'glock_switch' && hud.upgrades.glockSwitch
                      ? '9mm · Full Auto'
                      : WEAPON_MODE_LABEL[hud.weaponId]}
                  </span>
                  <WeaponSilhouette
                    weaponId={hud.weaponId}
                    hasSwitch={hud.upgrades.glockSwitch}
                    className="w-16 h-6 text-zinc-200 mt-1"
                  />
                </div>

                <div className="flex flex-col items-end self-end">
                  <div className="font-mono-num leading-none flex items-baseline gap-1">
                    <span
                      className={`text-3xl font-bold tracking-tight ${
                        lowAmmo ? 'text-red-400' : 'text-white'
                      }`}
                    >
                      {hud.ammoInMag}
                    </span>
                    <span className="text-xs text-zinc-400 font-semibold">
                      /{hud.ammoReserve}
                    </span>
                  </div>
                  {(hud.upgrades.glockSwitch ||
                    hud.upgrades.arpBinary ||
                    hud.upgrades.extendedMags ||
                    hud.upgrades.hollowPoints ||
                    hud.upgrades.tacticalGrip) && (
                    <div className="flex items-center gap-1.5 mt-1 text-[9px] font-mono-num font-bold tracking-wider uppercase">
                      {hud.upgrades.glockSwitch && <span className="text-amber-400">SWITCH</span>}
                      {hud.upgrades.arpBinary && <span className="text-red-400">BINARY</span>}
                      {hud.upgrades.extendedMags && <span className="text-amber-300">EXT</span>}
                      {hud.upgrades.hollowPoints && <span className="text-red-400">+P</span>}
                      {hud.upgrades.tacticalGrip && <span className="text-violet-300">GRIP</span>}
                    </div>
                  )}
                </div>
              </div>

              {/* Ultra-thin Magazine Depletion Bar */}
              <div className="h-[2px] bg-white/10 w-full">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${magPct}%`,
                    backgroundColor: lowAmmo ? '#ef4444' : playerGang.primaryHex,
                  }}
                />
              </div>
            </div>

            {/* Integrated Compact 4-Slot Weapon Strip */}
            <div className="pointer-events-auto grid grid-cols-4 gap-1">
              {WEAPON_ORDER.map((wid) => {
                const w = WEAPONS[wid];
                const owned = hud.ownedWeapons.includes(wid);
                const active = owned && wid === hud.weaponId;
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => (owned ? onSelectWeapon(wid) : openBlackMarketOnPhone())}
                    title={owned ? w.name : `Buy ${w.name} on Black Market [P]`}
                    className={`py-1 px-1 text-[10px] font-medium border truncate cursor-pointer transition-colors ${
                      active
                        ? 'bg-white/[0.14] text-white border-white/35 font-semibold'
                        : owned
                        ? 'bg-black/48 text-zinc-300 border-white/12 hover:text-white hover:border-white/28'
                        : 'bg-black/35 text-zinc-600 border-white/[0.06] hover:text-amber-300 hover:border-amber-400/30'
                    }`}
                  >
                    <span className="font-mono-num text-zinc-500 mr-1">{w.slot}</span>
                    {w.shortName.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FULL-CITY TERRITORY MAP MODAL */}
      {!hud.inPrison && hud.phase === 'playing' && hud.territoryMapOpen && (
        <TerritoryMapModal
          hud={hud}
          onClose={onToggleTerritoryMap}
          onSetCustomWaypoint={onSetCustomWaypoint}
          onClearCustomWaypoint={onClearCustomWaypoint}
        />
      )}

      {/* ATL SMARTPHONE OVERLAY */}
      {hud.phase === 'playing' && hud.phoneOpen && (
        <BurnerPhone
          hud={hud}
          initialApp={phoneStartApp}
          capturedPhotos={capturedPhotos}
          onCapturePhoto={onCapturePhoto}
          onDeletePhoto={onDeletePhoto}
          onToggleStudioBeat={onToggleStudioBeat}
          onSelectStudioBeat={onSelectStudioBeat}
          onRallyFromRing={onRallyFromRing}
          onClose={onClosePhone}
          onStartHustle={onStartHustle}
          onCancelHustle={onCancelHustle}
          onDepositCash={onDepositCash}
          onWithdrawCash={onWithdrawCash}
          onCallService={onCallService}
          onBuyBlackMarketWeapon={onBuyBlackMarketWeapon}
          onBuyBlackMarketGear={onBuyBlackMarketGear}
          onSelectWeapon={onSelectWeapon}
          onOpenTerritoryMap={onToggleTerritoryMap}
          onToggleScanner={onToggleScanner}
          onSetWeather={onSetWeather}
          onSetAlias={onSetAlias}
          onToggleMask={onToggleMask}
          onToggleFlashlight={onToggleFlashlight}
        />
      )}

      {/* RP ACTIONS & EMOTE WHEEL MODAL */}
      {hud.phase === 'playing' && hud.emoteWheelOpen && (
        <EmoteWheel
          hud={hud}
          onSelectEmote={onPlayEmote}
          onToggleMask={onToggleMask}
          onToggleFlashlight={onToggleFlashlight}
          onClose={onCloseEmoteWheel}
        />
      )}

      {/* STREET RP HUB MODAL [U] */}
      {hud.phase === 'playing' && hud.rpHubOpen && (
        <div className="pointer-events-auto">
          <RpHubModal
            hud={hud}
            onClose={onCloseRpHub}
            onEquipOrBuyOutfit={onEquipOrBuyOutfit}
            onEquipOrBuyChain={onEquipOrBuyChain}
            onEquipOrBuyHat={onEquipOrBuyHat}
            onSetWalkStyle={onSetWalkStyle}
            onSetStreetBio={onSetStreetBio}
            onSetCrewOrderMode={onSetCrewOrderMode}
            onUseRpItem={onUseRpItem}
            onSprayGraffiti={onSprayGraffiti}
            onOpenCeeLoDice={onOpenCeeLoDice}
            onLaunderDirtyCash={onLaunderDirtyCash}
          />
        </div>
      )}

      {/* ATLANTA CEE-LO 4-5-6 DICE MODAL [J] */}
      {hud.phase === 'playing' && hud.diceGame.open && (
        <div className="pointer-events-auto">
          <CeeLoDiceModal
            dice={hud.diceGame}
            cash={hud.cash}
            onSetStake={onSetCeeLoStake}
            onRoll={onRollCeeLoDice}
            onClose={onCloseCeeLoDice}
          />
        </div>
      )}

      {/* MECHANICSVILLE AUTO CUSTOMS & ZONE 6 SUDS CAR WASH MODAL */}
      {hud.phase === 'playing' && hud.autoCustoms?.open && (
        <div className="pointer-events-auto">
          <AutoCustomsModal
            customs={hud.autoCustoms}
            cash={hud.cash}
            dirtyCash={hud.dirtyCash}
            onApplyPaint={onApplyAutoPaint}
            onApplyUnderglow={onApplyAutoUnderglow}
            onUpgradeArmor={onUpgradeAutoArmor}
            onUpgradeTurbo={onUpgradeAutoTurbo}
            onRepairAndSwapPlates={onRepairAndSwapPlates}
            onRefuel={onRefuelActiveVehicle}
            onLaunderDirtyCash={onLaunderDirtyCash}
            onClose={onCloseAutoCustoms}
          />
        </div>
      )}

      {/* ROLEPLAY CHAT & /ME ACTION BAR [Y] */}
      {hud.phase === 'playing' && hud.rpChatOpen && (
        <div className="pointer-events-auto fixed bottom-6 left-5 z-40 w-[26rem] max-w-[calc(100vw-2.5rem)] bg-[#0a0e17]/95 border border-white/18 rounded-xl shadow-2xl p-3 space-y-2.5 text-zinc-100">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'say', label: 'Say' },
                  { id: 'me', label: '/me' },
                  { id: 'do', label: '/do' },
                  { id: 'shout', label: 'Shout' },
                ] as { id: RpChatMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRpChatMode(m.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    rpChatMode === m.id
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCloseRpChat}
              className="text-[10px] font-mono-num uppercase text-zinc-400 hover:text-white px-2 py-0.5 border border-white/10 rounded cursor-pointer"
            >
              Esc
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {RP_QUICK_ACTIONS.map((qa) => (
              <button
                key={qa.label}
                type="button"
                onClick={() => {
                  onSubmitRpChat(qa.mode, qa.text);
                  setRpChatText('');
                }}
                className="px-2 py-1 rounded bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[10px] font-semibold text-zinc-300 hover:text-white truncate cursor-pointer transition-colors"
                title={qa.text}
              >
                {qa.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rpChatText.trim()) {
                onCloseRpChat();
                return;
              }
              onSubmitRpChat(rpChatMode, rpChatText);
              setRpChatText('');
            }}
            className="flex gap-1.5"
          >
            <input
              ref={rpChatInputRef}
              type="text"
              maxLength={120}
              value={rpChatText}
              onChange={(e) => setRpChatText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  onCloseRpChat();
                }
              }}
              placeholder={
                rpChatMode === 'me'
                  ? 'Describe an action (e.g. leans on the Charger)...'
                  : rpChatMode === 'do'
                  ? 'Describe the scene around you...'
                  : rpChatMode === 'shout'
                  ? 'Shout across the block...'
                  : 'Speak in-character on the block...'
              }
              className="flex-1 bg-[#060910] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* CINEMATIC AAA DOWNED / KNOCKED OUT OVERLAY (Live Slow-Mo Orbital Camera Behind) */}
      {hud.phase === 'dead' && (
        <div
          className="fixed inset-0 z-20 flex flex-col items-center justify-center p-4 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(12, 6, 8, 0.22) 0%, rgba(6, 3, 6, 0.72) 100%)',
          }}
        >
          <div className="w-full max-w-2xl border-y border-red-500/45 bg-gradient-to-r from-transparent via-[#090b10]/88 to-transparent py-7 px-8 flex flex-col items-center text-center gap-3 animate-ui-pop">
            <div
              className="font-display text-6xl md:text-7xl font-bold tracking-[0.18em] text-red-500 leading-none uppercase"
              style={{ textShadow: '0 4px 28px rgba(239, 68, 68, 0.45)' }}
            >
              {hud.inPrison ? 'Knocked Out' : 'Downed'}
            </div>

            {hud.inPrison ? (
              <>
                <div className="flex items-center gap-6 text-xs text-zinc-300 mt-1">
                  <span>
                    Time Left{' '}
                    <strong className="font-mono-num text-base text-orange-400 ml-1">
                      {formatSentence(hud.prisonTimeLeft)}
                    </strong>
                  </span>
                  <span className="w-px h-4 bg-white/15" />
                  <span>
                    Prison Bodies{' '}
                    <strong className="font-mono-num text-base text-white ml-1">
                      {hud.prisonBodies}
                    </strong>
                  </span>
                </div>
                <div className="text-sm text-zinc-200 mt-0.5">
                  Waking up in <strong className="text-white">{hud.prisonBlock}</strong> cell in{' '}
                  <span className="font-mono-num font-bold text-amber-300">
                    {hud.respawnTimer}s
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-6 text-xs text-zinc-300 mt-1">
                  <span>
                    Bodies This Life{' '}
                    <strong
                      className="font-mono-num text-base ml-1"
                      style={{ color: playerGang.accentHex }}
                    >
                      {hud.bodiesThisLife}
                    </strong>
                  </span>
                  <span className="w-px h-4 bg-white/15" />
                  <span>
                    Personal Best{' '}
                    <strong className="font-mono-num text-base text-white ml-1">
                      {hud.bestBodiesInLife}
                    </strong>
                  </span>
                </div>
                <div className="text-xs font-semibold text-zinc-300">
                  <span className="text-rose-400">Guns Lost</span> ·{' '}
                  <span className="text-emerald-400 font-mono-num">
                    Cash Kept (${hud.cash.toLocaleString()})
                  </span>{' '}
                  · Re-up on Black Market [P]
                </div>
                <div className="text-sm text-zinc-200 mt-0.5">
                  Respawning on <strong className="text-white">{playerGang.blockName}</strong> in{' '}
                  <span className="font-mono-num font-bold text-amber-300">
                    {hud.respawnTimer}s
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
