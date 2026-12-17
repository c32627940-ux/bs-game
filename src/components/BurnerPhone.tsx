import { useEffect, useMemo, useState } from 'react';
import {
  ARP_BINARY_MOD_STATS,
  BLACK_MARKET_GEAR,
  BLACK_MARKET_WEAPONS,
  BlackMarketGearId,
  CapturedPhoto,
  GANGS,
  getFactionAccent,
  getFactionColorHex,
  GLOCK_SWITCH_MOD_STATS,
  HudSnapshot,
  HustleType,
  SHOP_TYPE_META,
  WEAPONS,
  WeaponId,
  WeatherMode,
} from '../game/types';

const STUDIO_BEAT_TRACKS: {
  id: number;
  title: string;
  producer: string;
  bpm: number;
  keySig: string;
  accent: string;
}[] = [
  {
    id: 0,
    title: 'Bankhead 4PF 808 (Studio Master)',
    producer: 'Prod. Bankhead Loc · Westside',
    bpm: 142,
    keySig: 'F#m',
    accent: '#3b82f6',
  },
  {
    id: 1,
    title: 'Bouldercrest 4L Drill (Raw Bounce)',
    producer: 'Prod. Eastside Tre · Zone 6',
    bpm: 136,
    keySig: 'Cm',
    accent: '#ef4444',
  },
  {
    id: 2,
    title: 'Zone 3 Midnight Slime',
    producer: 'Prod. Slimeball · Edgewood',
    bpm: 128,
    keySig: 'Am',
    accent: '#22c55e',
  },
];

const RING_SECTORS: {
  id: string;
  label: string;
  zoneTag: string;
  offsetX: number;
  offsetZ: number;
  range: number;
}[] = [
  { id: 'cam_driveway', label: 'Driveway & Hoop Cam 01', zoneTag: 'FRONT PERIMETER', offsetX: 0, offsetZ: 12, range: 65 },
  { id: 'cam_hallway', label: 'Entry Hallway Cam 02', zoneTag: 'MAIN CORRIDOR', offsetX: 0, offsetZ: 0, range: 45 },
  { id: 'cam_stash', label: 'Armory Stash Cam 03', zoneTag: 'VAULT SECTOR', offsetX: 10, offsetZ: -10, range: 52 },
  { id: 'cam_alley', label: 'Rear Alley Cam 04', zoneTag: 'BACK ENTRY', offsetX: -12, offsetZ: -14, range: 78 },
];

export type PhoneServiceId = 'backup' | 'lawyer' | 'plug' | 'commissary';

export type PhoneAppId =
  | 'home'
  | 'blackmarket'
  | 'payup'
  | 'hustles'
  | 'maps'
  | 'police'
  | 'news'
  | 'crew'
  | 'snippets'
  | 'camera'
  | 'photos'
  | 'ring'
  | 'settings'
  | 'calls'
  | 'messages';

interface BurnerPhoneProps {
  hud: HudSnapshot;
  initialApp?: PhoneAppId;
  capturedPhotos: CapturedPhoto[];
  onCapturePhoto: () => Promise<void>;
  onDeletePhoto: (id: string) => void;
  onToggleStudioBeat: () => void;
  onSelectStudioBeat: (idx: number) => void;
  onRallyFromRing: () => void;
  onClose: () => void;
  onStartHustle: (type: HustleType) => void;
  onCancelHustle: () => void;
  onDepositCash: (amount: number) => void;
  onWithdrawCash: (amount: number) => void;
  onCallService: (service: PhoneServiceId) => void;
  onBuyBlackMarketWeapon: (wid: WeaponId) => void;
  onBuyBlackMarketGear: (item: BlackMarketGearId) => void;
  onSelectWeapon: (wid: WeaponId) => void;
  onOpenTerritoryMap: () => void;
  onToggleScanner: () => void;
  onSetWeather: (mode: WeatherMode) => void;
  onSetAlias: (alias: string) => void;
  onToggleMask: () => void;
  onToggleFlashlight: () => void;
}

const HUSTLE_CONTRACTS: {
  type: HustleType;
  title: string;
  desc: string;
  payout: string;
  rep: string;
}[] = [
  {
    type: 'package_drop',
    title: 'Duffel Package Drop',
    desc: 'Deliver a sealed duffel bag to a drop beacon across Zone 6.',
    payout: '$260',
    rep: '+35 Rep',
  },
  {
    type: 'corner_flip',
    title: 'Corner Trap Flip',
    desc: 'Hold down a hot intersection until the street handoffs clear.',
    payout: '$320',
    rep: '+45 Rep',
  },
  {
    type: 'store_collect',
    title: 'Shop Protection Envelope',
    desc: 'Pick up the weekly cash envelope from a local corner store.',
    payout: '$225',
    rep: '+30 Rep',
  },
  {
    type: 'hit_contract',
    title: 'Rival Bounty Hit',
    desc: 'Track down and drop a marked rival gang member on their block.',
    payout: '$420',
    rep: '+60 Rep',
  },
];

function formatRelativeNewsTime(createdAt: number, fallbackTime: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSec < 30) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  return fallbackTime;
}

function MiniWeaponSvg({
  wid,
  hasSwitch = false,
  hasExtMag = false,
}: {
  wid: WeaponId;
  hasSwitch?: boolean;
  hasExtMag?: boolean;
}) {
  if (wid === 'glock_switch') {
    return (
      <svg viewBox="0 0 96 42" className="w-12 h-5 text-zinc-200" fill="currentColor" aria-hidden="true">
        <path d="M22 8h54v8H22z" />
        {hasSwitch && (
          <>
            <rect x="18.5" y="9" width="3.8" height="6" rx="0.7" fill="#52525b" />
            <circle cx="19" cy="12" r="1.15" fill="#e4e4e7" />
          </>
        )}
        <path d="M24 16h48v4H46l-3 5H33l-1-5h-8z" opacity="0.88" />
        <path d="M24 20h11l-4 14H20z" />
        <rect x="23" y="23.5" width="9.5" height="2" rx="0.6" fill="#c29a63" opacity="0.85" />
        <rect x="22" y="27.5" width="9.5" height="2" rx="0.6" fill="#c29a63" opacity="0.85" />
        {hasExtMag && <path d="M21 34h9l-2 7h-9z" opacity="0.82" />}
      </svg>
    );
  }
  if (wid === 'draco') {
    return (
      <svg viewBox="0 0 112 42" className="w-14 h-5 text-zinc-200" fill="currentColor" aria-hidden="true">
        <path d="M12 12h44l5-3h24v4H62v3h30v4H12z" />
        <rect x="57" y="13" width="20" height="8" rx="1" fill="#b45309" />
        <rect x="14" y="16" width="43" height="8" />
        <path d="M18 24h9l-4 13h-9z" />
        <path d="M44 24h11c0 7 4 12 8 15l-9 2c-6-4-10-10-10-17z" />
      </svg>
    );
  }
  if (wid === 'arp') {
    return (
      <svg viewBox="0 0 116 42" className="w-14 h-5 text-zinc-200" fill="currentColor" aria-hidden="true">
        <path d="M6 13h24v5H6z" opacity="0.82" />
        <path d="M30 11h68v9H30z" />
        <rect x="98" y="14" width="14" height="3.5" />
        <path d="M35 20h8l-4 13h-8z" />
        <path d="M55 20h11l3 16H57z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 42" className="w-14 h-5 text-zinc-200" fill="currentColor" aria-hidden="true">
      <path d="M4 21l24-7h10v9H25l-19 9z" />
      <path d="M38 12h78v4.5H38z" />
      <rect x="38" y="16.5" width="26" height="7" />
      <rect x="64" y="17.5" width="46" height="3.5" opacity="0.82" />
      <rect x="68" y="16.5" width="24" height="6.5" rx="1" fill="#a16207" />
    </svg>
  );
}

function AppIcon({
  app,
  size = 'grid',
  badgeCount = 0,
  alertDot = false,
}: {
  app: Exclude<PhoneAppId, 'home'>;
  size?: 'grid' | 'dock';
  badgeCount?: number;
  alertDot?: boolean;
}) {
  const dim = size === 'dock' ? 'w-[50px] h-[50px] rounded-[13px]' : 'w-[54px] h-[54px] rounded-[14px]';

  let bgStyle = '';
  let glyph: React.ReactNode = null;

  switch (app) {
    case 'payup':
      bgStyle = 'bg-gradient-to-b from-[#2bb662] to-[#116834] border border-emerald-300/25';
      glyph = (
        <span className="text-[28px] font-bold text-white leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
          $
        </span>
      );
      break;
    case 'blackmarket':
      bgStyle = 'bg-gradient-to-b from-[#25262b] to-[#0c0d10] border border-white/15';
      glyph = (
        <svg viewBox="0 0 28 28" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M10 8.5V6.8C10 5.8 10.8 5 11.8 5h4.4C17.2 5 18 5.8 18 6.8v1.7"
            stroke="#e5e5e0"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <rect x="4" y="8.5" width="20" height="13.5" rx="4.2" fill="#e5e5e0" />
          <path d="M4 13.8h20" stroke="#18191d" strokeWidth="1.5" />
          <rect x="12.2" y="12.3" width="3.6" height="3.2" rx="1" fill="#18191d" />
        </svg>
      );
      break;
    case 'hustles':
      bgStyle = 'bg-gradient-to-b from-[#d97706] to-[#7c2d12] border border-amber-300/25';
      glyph = (
        <svg viewBox="0 0 28 28" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M14 4.5l8 4.4v10.2l-8 4.4-8-4.4V8.9l8-4.4z"
            stroke="#fff7ed"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M6 8.9l8 4.4 8-4.4M14 13.3v10.2" stroke="#fff7ed" strokeWidth="2" />
        </svg>
      );
      break;
    case 'maps':
      bgStyle = 'bg-[#e6e1d5] border border-white/30 overflow-hidden';
      glyph = (
        <svg viewBox="0 0 54 54" className="w-full h-full" aria-hidden="true">
          <rect width="54" height="54" fill="#d8e3cb" />
          <path d="M0 16L54 6v14L0 30z" fill="#f3efe4" />
          <path d="M22 0h10v54H22z" fill="#f7f4ec" />
          <path d="M0 36L54 24v10L0 46z" fill="#fbbf24" opacity="0.85" />
          <path d="M26 54L30 22L44 10" stroke="#3b82f6" strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <path d="M35 8c-4.4 0-8 3.5-8 7.8 0 5.6 8 14.2 8 14.2s8-8.6 8-14.2C43 11.5 39.4 8 35 8z" fill="#ef4444" />
          <circle cx="35" cy="15.8" r="3" fill="#ffffff" />
        </svg>
      );
      break;
    case 'police':
      bgStyle = 'bg-gradient-to-b from-[#233963] to-[#0f1930] border border-sky-300/20';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
          <path
            d="M16 4l2.7 3.7 4.5-.6.7 4.5 4.1 2-2.2 4 2.2 4-4.1 2-.7 4.5-4.5-.6L16 28l-2.7-3.7-4.5.6-.7-4.5-4.1-2 2.2-4-2.2-4 4.1-2 .7-4.5 4.5.6L16 4z"
            fill="#d9bc73"
          />
          <polygon
            points="16,10.5 17.5,14 21.3,14.3 18.4,16.7 19.3,20.4 16,18.4 12.7,20.4 13.6,16.7 10.7,14.3 14.5,14"
            fill="#9e7f39"
          />
        </svg>
      );
      break;
    case 'news':
      bgStyle = 'bg-gradient-to-b from-[#4a1216] to-[#1a0709] border border-red-400/25';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
          <circle cx="16" cy="16" r="11" fill="none" stroke="#ef4444" strokeOpacity="0.3" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="8" fill="none" stroke="#ef4444" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="5.5" fill="#dc2626" />
          <rect x="15" y="12.5" width="2" height="4.4" rx="1" fill="#ffffff" />
          <circle cx="16" cy="19" r="1.1" fill="#ffffff" />
        </svg>
      );
      break;
    case 'crew':
      bgStyle = 'bg-gradient-to-b from-[#2f6fe4] to-[#173e91] border border-blue-300/25';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
          <path d="M9.5 13.5a7.5 7.5 0 0 1 13 0" stroke="#93c5fd" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 15.8a4.5 4.5 0 0 1 8 0" stroke="#dbeafe" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M16 11.2c-3 0-5.4 2.4-5.4 5.4 0 4 5.4 9.6 5.4 9.6s5.4-5.6 5.4-9.6c0-3-2.4-5.4-5.4-5.4z"
            fill="#ffffff"
          />
          <circle cx="16" cy="16.4" r="2" fill="#1d4ed8" />
        </svg>
      );
      break;
    case 'settings':
      bgStyle = 'bg-gradient-to-b from-[#8e9299] to-[#4e5158] border border-white/25';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="10.2" stroke="#f4f4f5" strokeWidth="2.4" strokeDasharray="3.3 2.5" />
          <circle cx="16" cy="16" r="6.8" stroke="#f4f4f5" strokeWidth="2.4" />
          <circle cx="16" cy="16" r="2.7" fill="#3f4248" stroke="#f4f4f5" strokeWidth="1.4" />
        </svg>
      );
      break;
    case 'calls':
      bgStyle = 'bg-gradient-to-b from-[#45d967] to-[#1fa842] border border-emerald-200/30';
      glyph = (
        <svg viewBox="0 0 28 28" className="w-7 h-7" fill="#ffffff" aria-hidden="true">
          <path d="M9.4 5.5c.6-.6 1.6-.6 2.2 0l2.1 2.2c.5.5.6 1.4.2 2l-1.1 1.7c.9 1.7 2.2 3 3.9 3.9l1.7-1.1c.6-.4 1.5-.3 2 .2l2.2 2.1c.6.6.6 1.6 0 2.2l-1.3 1.3c-1.1 1.1-2.8 1.5-4.3.9-4.7-1.9-8.5-5.7-10.4-10.4-.6-1.5-.2-3.2.9-4.3l1.9-1.7z" />
        </svg>
      );
      break;
    case 'snippets':
      bgStyle = 'bg-gradient-to-b from-[#9333ea] to-[#3b0764] border border-purple-300/25';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M12.5 22.5V10.5l12-2.5v11.5"
            stroke="#f5f3ff"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.8" cy="22.8" r="2.8" fill="#f5f3ff" />
          <circle cx="21.8" cy="19.8" r="2.8" fill="#f5f3ff" />
        </svg>
      );
      break;
    case 'camera':
      bgStyle = 'bg-gradient-to-b from-[#6b7280] to-[#27272a] border border-white/25';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M7 11.5h3.2l1.8-2.5h8l1.8 2.5H25a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9.5a2 2 0 0 1 2-2z"
            fill="#18181b"
            stroke="#e4e4e7"
            strokeWidth="1.6"
          />
          <circle cx="16" cy="18" r="4.2" fill="#3f3f46" stroke="#f4f4f5" strokeWidth="1.7" />
          <circle cx="22.5" cy="14" r="1.1" fill="#fbbf24" />
        </svg>
      );
      break;
    case 'photos':
      bgStyle = 'bg-gradient-to-b from-[#f8fafc] to-[#dbeafe] border border-white/40';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
          <ellipse cx="16" cy="9.5" rx="3.2" ry="5.5" fill="#f97316" opacity="0.88" />
          <ellipse cx="22.5" cy="16" rx="5.5" ry="3.2" fill="#eab308" opacity="0.88" />
          <ellipse cx="16" cy="22.5" rx="3.2" ry="5.5" fill="#22c55e" opacity="0.88" />
          <ellipse cx="9.5" cy="16" rx="5.5" ry="3.2" fill="#3b82f6" opacity="0.88" />
          <circle cx="16" cy="16" r="3" fill="#ffffff" />
        </svg>
      );
      break;
    case 'ring':
      bgStyle = 'bg-gradient-to-b from-[#2563eb] to-[#1e3a8a] border border-sky-300/30';
      glyph = (
        <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" stroke="#93c5fd" strokeWidth="2.4" />
          <circle cx="16" cy="16" r="4.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="17.3" cy="14.7" r="1.2" fill="#38bdf8" />
        </svg>
      );
      break;
    case 'messages':
      bgStyle = 'bg-gradient-to-b from-[#53e36c] to-[#23b545] border border-emerald-200/30';
      glyph = (
        <svg viewBox="0 0 28 28" className="w-7 h-7" fill="#ffffff" aria-hidden="true">
          <path d="M14 5.5c-5.2 0-9.4 3.4-9.4 7.7 0 2.4 1.3 4.5 3.4 5.9l-.9 3.3 3.5-1.6c1 .3 2.2.5 3.4.5 5.2 0 9.4-3.4 9.4-7.7S19.2 5.5 14 5.5z" />
        </svg>
      );
      break;
  }

  return (
    <div
      className={`relative ${dim} ${bgStyle} flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] transition-transform duration-150 group-hover:scale-[1.06] group-active:scale-95`}
    >
      {glyph}
      {badgeCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-md font-mono-num">
          {badgeCount > 9 ? '9+' : badgeCount}
        </span>
      )}
      {alertDot && badgeCount === 0 && (
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-[#0d0f14] shadow-md" />
      )}
    </div>
  );
}

export function BurnerPhone({
  hud,
  initialApp = 'home',
  capturedPhotos,
  onCapturePhoto,
  onDeletePhoto,
  onToggleStudioBeat,
  onSelectStudioBeat,
  onRallyFromRing,
  onClose,
  onStartHustle,
  onCancelHustle,
  onDepositCash,
  onWithdrawCash,
  onCallService,
  onBuyBlackMarketWeapon,
  onBuyBlackMarketGear,
  onSelectWeapon,
  onOpenTerritoryMap,
  onToggleScanner,
  onSetWeather,
  onSetAlias,
  onToggleMask,
  onToggleFlashlight,
}: BurnerPhoneProps) {
  const [app, setApp] = useState<PhoneAppId>(initialApp);
  const [bmTab, setBmTab] = useState<'weapons' | 'mods' | 'gear'>('weapons');
  const [aliasDraft, setAliasDraft] = useState<string>(hud.streetAlias);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [lightboxSnap, setLightboxSnap] = useState<CapturedPhoto | null>(null);
  const [cameraFlash, setCameraFlash] = useState<boolean>(false);
  const [capturing, setCapturing] = useState<boolean>(false);
  const [activeRingCam, setActiveRingCam] = useState<number>(0);

  useEffect(() => {
    setApp(initialApp);
  }, [initialApp]);

  useEffect(() => {
    setAliasDraft(hud.streetAlias);
  }, [hud.streetAlias]);

  const playerGang = GANGS[hud.playerGang];
  const totalFunds = hud.cash + hud.bankCash;
  const lawyerCost = hud.inPrison ? 350 : 280;
  const shortClock = hud.clockText.replace(/\s?(AM|PM)$/i, '');
  const latestNews = hud.newsFeed[0] ?? null;

  const hustleDist = hud.activeHustle
    ? Math.round(
        Math.hypot(
          hud.activeHustle.targetX - hud.minimap.playerX,
          hud.activeHustle.targetZ - hud.minimap.playerZ
        )
      )
    : 0;

  const nearestShops = useMemo(() => {
    return hud.minimap.stores
      .map((st) => ({
        ...st,
        dist: Math.round(
          Math.hypot(st.x - hud.minimap.playerX, st.z - hud.minimap.playerZ)
        ),
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);
  }, [hud.minimap.stores, hud.minimap.playerX, hud.minimap.playerZ]);

  const handleSaveAlias = () => {
    const cleaned = aliasDraft.trim();
    if (!cleaned) return;
    onSetAlias(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const handleCycleWeather = () => {
    const order: WeatherMode[] = ['clear', 'rain', 'snow'];
    const next = order[(order.indexOf(hud.weather) + 1) % order.length];
    onSetWeather(next);
  };

  const getGearStatus = (id: BlackMarketGearId): string | null => {
    if (id === 'glock_switch_mod') {
      if (!hud.ownedWeapons.includes('glock_switch')) return 'Need G19';
      if (hud.upgrades.glockSwitch) return 'Installed';
      return null;
    }
    if (id === 'arp_binary_mod') {
      if (!hud.ownedWeapons.includes('arp')) return 'Need AR-P';
      if (hud.upgrades.arpBinary) return 'Installed';
      return null;
    }
    if (id === 'ammo' && hud.ownedWeapons.length === 0) return 'No Gun';
    if (id === 'armor' && hud.armor >= hud.maxArmor) return 'Full';
    if (id === 'ski_mask' && hud.hasSkiMask) return 'Owned';
    if (id === 'extended_mags' && hud.upgrades.extendedMags) return 'Installed';
    if (id === 'hollow_points' && hud.upgrades.hollowPoints) return 'Loaded';
    if (id === 'tactical_grip' && hud.upgrades.tacticalGrip) return 'Installed';
    return null;
  };

  const appTitles: Record<Exclude<PhoneAppId, 'home'>, string> = {
    blackmarket: 'Black Market',
    payup: 'PayUp',
    hustles: 'Hustles',
    maps: 'ATL Maps',
    police: 'APD Police',
    news: 'ATL News',
    crew: 'Crew GPS',
    snippets: 'Snippets Studio',
    camera: 'Camera',
    photos: 'Photos',
    ring: 'Ring Turf Cam',
    settings: 'Settings',
    calls: 'Contacts',
    messages: 'Messages',
  };

  const handleSnapPhoto = async () => {
    if (capturing) return;
    setCapturing(true);
    setCameraFlash(true);
    window.setTimeout(() => setCameraFlash(false), 180);
    try {
      await onCapturePhoto();
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div className="pointer-events-auto fixed top-14 right-4 z-30 w-[346px] h-[672px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-76px)] rounded-[46px] p-[9px] bg-gradient-to-b from-[#2f3239] via-[#131418] to-[#23252b] ring-1 ring-white/18 shadow-[0_28px_80px_rgba(0,0,0,0.92)] animate-ui-pop select-none">
      {/* Side hardware buttons accent */}
      <div className="absolute -left-[2.5px] top-[120px] w-[2.5px] h-9 rounded-l bg-[#3a3d45]" />
      <div className="absolute -left-[2.5px] top-[170px] w-[2.5px] h-9 rounded-l bg-[#3a3d45]" />
      <div className="absolute -right-[2.5px] top-[148px] w-[2.5px] h-14 rounded-r bg-[#3a3d45]" />

      {/* Inner OLED Glass Display */}
      <div
        className="relative w-full h-full rounded-[38px] overflow-hidden flex flex-col text-white"
        style={{
          background:
            app === 'home'
              ? 'radial-gradient(120% 42% at 50% 44%, rgba(168,172,184,0.28) 0%, rgba(44,46,52,0.18) 38%, rgba(8,9,12,0.96) 72%), radial-gradient(95% 32% at 22% 72%, rgba(128,132,144,0.22) 0%, rgba(10,11,15,0.98) 68%), #07080a'
              : '#090b10',
        }}
      >
        {/* Top iOS Status Bar + Dynamic Island */}
        <div className="relative px-6 pt-3 pb-2 flex items-center justify-between shrink-0 z-20">
          <span className="font-mono-num text-[13px] font-semibold tracking-tight text-white">
            {shortClock}
          </span>

          {/* Dynamic Island */}
          <div className="absolute left-1/2 -translate-x-1/2 top-2.5 w-[92px] h-[25px] rounded-full bg-black border border-white/[0.07] flex items-center justify-end pr-2.5 shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
            <span className="w-3 h-3 rounded-full bg-[#0d1424] ring-1 ring-white/15 flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1e3a6e]/80" />
            </span>
          </div>

          {/* Right Status Cluster + Quick Close */}
          <div className="flex items-center gap-1.5">
            {/* Signal bars */}
            <svg viewBox="0 0 16 12" className="w-3.5 h-2.5 text-white" fill="currentColor" aria-hidden="true">
              <rect x="1" y="8" width="2.3" height="3.5" rx="0.6" />
              <rect x="4.5" y="6" width="2.3" height="5.5" rx="0.6" />
              <rect x="8" y="3.5" width="2.3" height="8" rx="0.6" />
              <rect x="11.5" y="1" width="2.3" height="10.5" rx="0.6" opacity="0.45" />
            </svg>
            {/* Battery */}
            <div className="w-5 h-2.5 rounded-[3px] border border-white/65 p-[1.5px] flex items-center">
              <div className="w-[78%] h-full rounded-[1px] bg-white" />
            </div>
            <button
              type="button"
              onClick={onClose}
              title="Put away phone (P)"
              className="ml-0.5 w-5 h-5 rounded-full bg-white/12 hover:bg-white/25 flex items-center justify-center text-[11px] font-bold text-zinc-200 hover:text-white cursor-pointer transition-colors"
            >
              ×
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* HOME SCREEN (iOS DARK MODE MATCHING REFERENCE)               */}
        {/* ============================================================ */}
        {app === 'home' ? (
          <div className="flex-1 flex flex-col justify-between px-4 pt-2 pb-2 overflow-hidden">
            <div>
              {/* Top 2-Column Glass Widgets */}
              <div className="grid grid-cols-2 gap-3">
                {/* Left Widget: Clock & Weather */}
                <button
                  type="button"
                  onClick={handleCycleWeather}
                  title="Tap to switch Atlanta weather"
                  className="text-left rounded-[22px] p-3.5 bg-white/[0.06] hover:bg-white/[0.09] backdrop-blur-md border border-white/14 flex flex-col justify-between min-h-[146px] cursor-pointer transition-colors"
                >
                  <div className="text-[36px] font-light tracking-tight text-white leading-none font-mono-num">
                    {shortClock}
                  </div>
                  <div className="mt-3">
                    <div className="text-[11px] font-bold tracking-wider uppercase text-zinc-100">
                      {hud.weather === 'snow'
                        ? 'SNOW'
                        : hud.weather === 'rain'
                        ? 'RAIN'
                        : 'CLEAR'}
                    </div>
                    <div className="text-[9.5px] font-semibold tracking-wide uppercase text-zinc-300 mt-1 leading-tight">
                      {hud.inPrison ? 'FULTON JAIL' : hud.zoneName}
                    </div>
                    <div className="text-[9.5px] text-zinc-400 mt-0.5">ATLANTA, GA</div>
                  </div>
                </button>

                {/* Right Widget: Live ATL NEWS */}
                <button
                  type="button"
                  onClick={() => setApp('news')}
                  className="text-left rounded-[22px] p-3.5 bg-gradient-to-b from-[#451116]/90 to-[#14090b]/95 hover:from-[#54151b]/95 border border-red-400/22 flex flex-col justify-between min-h-[146px] cursor-pointer transition-colors"
                >
                  <div>
                    <span className="inline-block bg-[#dc2626] text-white text-[9.5px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded-[5px]">
                      ATL NEWS
                    </span>
                    <p className="mt-2 text-[10.5px] font-bold uppercase leading-[1.28] text-white line-clamp-4">
                      {latestNews
                        ? latestNews.headline
                        : 'ZONE 6 STREETS ACTIVE — APD MONITORING BLOCKS.'}
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] font-semibold text-red-400 flex items-center gap-1.5">
                    <span>LIVE</span>
                    <span className="text-red-500/60" aria-hidden="true">·</span>
                    <span className="text-red-300/80 font-normal">
                      {latestNews
                        ? formatRelativeNewsTime(latestNews.createdAt, latestNews.timeLabel)
                        : 'now'}
                    </span>
                  </div>
                </button>
              </div>

              {/* Unarmed Quick Notice Banner when player owns 0 guns */}
              {!hud.inPrison && hud.ownedWeapons.length === 0 && (
                <button
                  type="button"
                  onClick={() => setApp('blackmarket')}
                  className="mt-3 w-full rounded-2xl px-3 py-2 bg-amber-500/16 hover:bg-amber-500/24 border border-amber-400/35 flex items-center justify-between text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-amber-200 truncate">
                      Unarmed · Tap Black Market to Buy a Gun
                    </div>
                    <div className="text-[10px] text-amber-100/75 font-mono-num">
                      Available Funds: ${totalFunds.toLocaleString()}
                    </div>
                  </div>
                  <span className="text-amber-300 text-xs font-bold pl-2 shrink-0">→</span>
                </button>
              )}

              {/* 4x3 Functional iOS App Grid matching image_38a34d90.png (100% real working apps!) */}
              <div className="grid grid-cols-4 gap-x-2 gap-y-3 mt-3.5">
                {(
                  [
                    { id: 'payup', label: 'PayUp' },
                    { id: 'snippets', label: 'Snippets', alertDot: hud.studioBeatPlaying },
                    { id: 'maps', label: 'ATL Maps', alertDot: Boolean(hud.minimap.customWaypoint) },
                    { id: 'crew', label: 'ShareGPS' },
                    {
                      id: 'blackmarket',
                      label: 'Black Market',
                      alertDot: !hud.inPrison && hud.ownedWeapons.length === 0,
                    },
                    { id: 'news', label: 'Siren' },
                    { id: 'police', label: 'Police', alertDot: hud.wantedLevel > 0 || hud.inPrison },
                    { id: 'hustles', label: 'Hustles', alertDot: Boolean(hud.activeHustle) },
                    { id: 'camera', label: 'Camera' },
                    { id: 'photos', label: 'Photos', badgeCount: capturedPhotos.length },
                    {
                      id: 'ring',
                      label: 'Ring',
                      alertDot: hud.ringSecurity.nearbyRivals > 0,
                    },
                    { id: 'settings', label: 'Settings' },
                  ] as {
                    id: Exclude<PhoneAppId, 'home'>;
                    label: string;
                    alertDot?: boolean;
                    badgeCount?: number;
                  }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setApp(item.id)}
                    className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                  >
                    <AppIcon
                      app={item.id}
                      alertDot={item.alertDot}
                      badgeCount={item.badgeCount ?? 0}
                    />
                    <span className="text-[10px] font-medium text-zinc-200 tracking-tight truncate max-w-[74px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Translucent iOS Dock (4 Core Functional Apps) */}
            <div className="flex flex-col items-center gap-2.5 pt-2">
              <div className="w-full px-3 py-2.5 rounded-[26px] bg-white/[0.08] backdrop-blur-xl border border-white/14 grid grid-cols-4 gap-2">
                {(
                  [
                    { id: 'calls', label: 'Calls' },
                    { id: 'messages', label: 'Messages', badge: hud.unreadMessages },
                    { id: 'payup', label: 'PayUp' },
                    { id: 'blackmarket', label: 'Black Market', alertDot: !hud.inPrison && hud.ownedWeapons.length === 0 },
                  ] as {
                    id: Exclude<PhoneAppId, 'home'>;
                    label: string;
                    badge?: number;
                    alertDot?: boolean;
                  }[]
                ).map((dockItem) => (
                  <button
                    key={dockItem.id}
                    type="button"
                    onClick={() => setApp(dockItem.id)}
                    title={dockItem.label}
                    className="group flex items-center justify-center cursor-pointer focus:outline-none"
                  >
                    <AppIcon
                      app={dockItem.id}
                      size="dock"
                      badgeCount={dockItem.badge ?? 0}
                      alertDot={dockItem.alertDot}
                    />
                  </button>
                ))}
              </div>

              {/* iOS Home Indicator */}
              <button
                type="button"
                onClick={onClose}
                title="Close Phone (P)"
                className="w-28 h-[4px] rounded-full bg-white/45 hover:bg-white/75 cursor-pointer transition-colors"
              />
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* INNER APP SHELL (iOS NAVIGATION HEADER + CONTENT + HOME BAR) */
          /* ============================================================ */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Native iOS App Nav Header */}
            <div className="px-4 py-2.5 border-b border-white/10 bg-[#10131a]/95 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setApp('home')}
                className="flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer transition-colors"
              >
                <span aria-hidden="true">‹</span>
                <span>Home</span>
              </button>
              <span className="text-[13px] font-bold text-white tracking-tight truncate">
                {appTitles[app]}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-emerald-400 shrink-0">
                ${totalFunds.toLocaleString()}
              </span>
            </div>

            {/* Scrollable App Body */}
            <div className="flex-1 overflow-y-auto ui-scroll px-3.5 py-3 flex flex-col gap-2.5">
              {/* ---------------- BLACK MARKET APP ---------------- */}
              {app === 'blackmarket' && (
                <>
                  <div className="rounded-2xl bg-[#12151e] border border-white/10 p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-zinc-400">Encrypted Drop</div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {hud.ownedWeapons.length === 0
                          ? 'Unarmed · 0 Guns Owned'
                          : `${hud.ownedWeapons.length}/4 Guns Owned`}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-xs font-bold text-emerald-400">
                        Cash ${hud.cash.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-sky-300">
                        PayUp ${hud.bankCash.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {hud.inPrison ? (
                    <div className="rounded-2xl bg-[#171214] border border-orange-500/35 p-3.5 text-xs text-zinc-300 leading-relaxed">
                      Black Market weapon drops are blocked inside Fulton County Jail. Use{' '}
                      <strong className="text-white">Contacts</strong> for Attorney Vance or
                      Commissary.
                    </div>
                  ) : (
                    <>
                      {/* Segmented Filter: Guns | Mods | Gear */}
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10">
                        <button
                          type="button"
                          onClick={() => setBmTab('weapons')}
                          className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            bmTab === 'weapons'
                              ? 'bg-white text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          Guns ({hud.ownedWeapons.length}/4)
                        </button>
                        <button
                          type="button"
                          onClick={() => setBmTab('mods')}
                          className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            bmTab === 'mods'
                              ? 'bg-amber-400 text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          Mods
                        </button>
                        <button
                          type="button"
                          onClick={() => setBmTab('gear')}
                          className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            bmTab === 'gear'
                              ? 'bg-white text-zinc-950'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          Gear
                        </button>
                      </div>

                      {bmTab === 'weapons' ? (
                        <div className="flex flex-col gap-2">
                          {BLACK_MARKET_WEAPONS.map((offer) => {
                            const spec = WEAPONS[offer.id];
                            const isSwitchedGlock =
                              offer.id === 'glock_switch' && hud.upgrades.glockSwitch;
                            const isExtGlock =
                              offer.id === 'glock_switch' && hud.upgrades.extendedMags;
                            const isBinaryArp =
                              offer.id === 'arp' && hud.upgrades.arpBinary;
                            const displayName = isSwitchedGlock
                              ? GLOCK_SWITCH_MOD_STATS.name
                              : isBinaryArp
                              ? ARP_BINARY_MOD_STATS.name
                              : spec.name;
                            const displayMag = isExtGlock
                              ? GLOCK_SWITCH_MOD_STATS.magSize
                              : hud.upgrades.extendedMags
                              ? Math.round(spec.magSize * 1.5)
                              : spec.magSize;
                            const displayRate = isSwitchedGlock
                              ? GLOCK_SWITCH_MOD_STATS.fireRate
                              : isBinaryArp
                              ? ARP_BINARY_MOD_STATS.fireRate
                              : spec.fireRate;
                            const displayTagline = isSwitchedGlock
                              ? isExtGlock
                                ? 'Modded full-auto 9mm switch · 33rd stick mag'
                                : 'Modded full-auto 9mm switch · 17rd stock mag'
                              : isExtGlock
                              ? 'Semi-auto 9mm · 33rd extended stick mag'
                              : isBinaryArp
                              ? 'Modded 5.56 AR pistol · pull + release binary trigger [N]'
                              : offer.tagline;
                            const owned = hud.ownedWeapons.includes(offer.id);
                            const equipped = owned && hud.weaponId === offer.id && !hud.holstered;
                            const canAfford = totalFunds >= offer.cost;
                            return (
                              <div
                                key={offer.id}
                                className={`rounded-2xl p-3 border flex flex-col gap-2 ${
                                  equipped
                                    ? 'bg-emerald-500/[0.1] border-emerald-400/45'
                                    : owned
                                    ? 'bg-[#131824] border-white/15'
                                    : 'bg-[#11141c] border-white/10'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white leading-tight">
                                      {displayName}
                                    </div>
                                    <div className="text-[10.5px] text-zinc-400 mt-0.5 leading-snug">
                                      {displayTagline}
                                    </div>
                                  </div>
                                  <div className="px-2 py-1.5 rounded-xl bg-black/50 border border-white/10 shrink-0">
                                    <MiniWeaponSvg
                                      wid={offer.id}
                                      hasSwitch={isSwitchedGlock}
                                      hasExtMag={isExtGlock}
                                    />
                                  </div>
                                </div>

                                {/* Crisp Tactical Spec Stat Bars */}
                                <div className="grid grid-cols-3 gap-2 pt-0.5 text-[9.5px] font-mono-num text-zinc-400">
                                  <div>
                                    <div className="flex justify-between mb-0.5">
                                      <span>DMG</span>
                                      <span className="text-zinc-200">{spec.damage}</span>
                                    </div>
                                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-amber-400"
                                        style={{ width: `${Math.min(100, Math.round((spec.damage / 62) * 100))}%` }}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="flex justify-between mb-0.5">
                                      <span>MAG</span>
                                      <span className="text-zinc-200">{displayMag}</span>
                                    </div>
                                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-sky-400"
                                        style={{ width: `${Math.min(100, Math.round((displayMag / 35) * 100))}%` }}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="flex justify-between mb-0.5">
                                      <span>ROF</span>
                                      <span className="text-zinc-200">{Math.round(displayRate)}/s</span>
                                    </div>
                                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-emerald-400"
                                        style={{ width: `${Math.min(100, Math.round((displayRate / 23) * 100))}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                                  <div className="text-[10.5px] text-zinc-400 font-mono-num">
                                    {spec.damage} DMG · {displayMag}rd · {offer.tier}
                                  </div>
                                  {equipped ? (
                                    <span className="text-[11px] font-bold text-emerald-400">
                                      Equipped
                                    </span>
                                  ) : owned ? (
                                    <button
                                      type="button"
                                      onClick={() => onSelectWeapon(offer.id)}
                                      className="px-3 py-1 rounded-lg bg-white/14 hover:bg-white/24 text-white text-[11px] font-bold cursor-pointer transition-colors"
                                    >
                                      Equip
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!canAfford}
                                      onClick={() => onBuyBlackMarketWeapon(offer.id)}
                                      className={`px-3 py-1 rounded-lg text-[11px] font-bold font-mono-num transition-colors ${
                                        canAfford
                                          ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer'
                                          : 'bg-white/[0.06] text-zinc-500 cursor-not-allowed'
                                      }`}
                                    >
                                      Buy ${offer.cost}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {BLACK_MARKET_GEAR.filter((g) =>
                            bmTab === 'mods' ? g.section === 'mod' : g.section === 'gear'
                          ).map((gear) => {
                            const status = getGearStatus(gear.id);
                            const canBuy = !status && totalFunds >= gear.cost;
                            const isSwitchOffer = gear.id === 'glock_switch_mod';
                            const isBinaryOffer = gear.id === 'arp_binary_mod';
                            const isWeaponModOffer = isSwitchOffer || isBinaryOffer;
                            return (
                              <div
                                key={gear.id}
                                className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 ${
                                  isSwitchOffer && !status
                                    ? 'bg-amber-500/[0.09] border-amber-400/35'
                                    : isBinaryOffer && !status
                                    ? 'bg-red-500/[0.09] border-red-400/35'
                                    : 'bg-[#11141c] border-white/10'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-white leading-tight flex items-center gap-1.5">
                                    <span>{gear.label}</span>
                                    {isSwitchOffer && (
                                      <span className="text-[9px] font-mono-num uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/35">
                                        G19 Mod
                                      </span>
                                    )}
                                    {isBinaryOffer && (
                                      <span className="text-[9px] font-mono-num uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-400/20 text-red-300 border border-red-400/35">
                                        AR-P Mod
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10.5px] text-zinc-400 mt-0.5 leading-snug">
                                    {gear.desc}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!canBuy}
                                  onClick={() => onBuyBlackMarketGear(gear.id)}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono-num shrink-0 transition-colors ${
                                    status
                                      ? 'bg-white/[0.06] text-zinc-400 cursor-not-allowed'
                                      : canBuy
                                      ? isSwitchOffer
                                        ? 'bg-amber-400 hover:bg-amber-300 text-zinc-950 cursor-pointer'
                                        : isWeaponModOffer
                                        ? 'bg-red-400 hover:bg-red-300 text-zinc-950 cursor-pointer'
                                        : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer'
                                      : 'bg-white/[0.06] text-zinc-500 cursor-not-allowed'
                                  }`}
                                >
                                  {status ?? `$${gear.cost}`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* ---------------- PAYUP BANK APP ---------------- */}
              {app === 'payup' && (
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl bg-gradient-to-b from-[#133322] to-[#0c1612] border border-emerald-400/25 p-4 text-center">
                    <div className="text-[11px] text-emerald-200/80">Total Street Balance</div>
                    <div className="font-mono-num text-3xl font-bold text-white mt-1">
                      ${totalFunds.toLocaleString()}
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-left">
                      <div>
                        <div className="text-[10px] text-zinc-400">Pocket Cash</div>
                        <div className="font-mono-num text-sm font-bold text-emerald-400">
                          ${hud.cash.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Stash Bank</div>
                        <div className="font-mono-num text-sm font-bold text-sky-300">
                          ${hud.bankCash.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-snug px-1">
                    Funds stored in PayUp Stash Bank stay safe if you get arrested by APD or dropped
                    in a shootout.
                  </p>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-2">
                    <div className="text-[11px] font-semibold text-zinc-300">
                      Deposit Cash to PayUp
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[100, 500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={hud.cash < amt}
                          onClick={() => onDepositCash(amt)}
                          className="py-2 rounded-xl text-xs font-mono-num font-bold bg-emerald-500/15 hover:bg-emerald-500/28 disabled:opacity-35 disabled:cursor-not-allowed border border-emerald-400/25 text-emerald-300 cursor-pointer transition-colors"
                        >
                          +${amt}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={hud.cash <= 0}
                        onClick={() => onDepositCash(hud.cash)}
                        className="py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-950 cursor-pointer transition-colors"
                      >
                        All
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-2">
                    <div className="text-[11px] font-semibold text-zinc-300">
                      Withdraw to Pocket Cash
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[100, 500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={hud.bankCash < amt}
                          onClick={() => onWithdrawCash(amt)}
                          className="py-2 rounded-xl text-xs font-mono-num font-bold bg-sky-500/15 hover:bg-sky-500/28 disabled:opacity-35 disabled:cursor-not-allowed border border-sky-400/25 text-sky-300 cursor-pointer transition-colors"
                        >
                          -${amt}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={hud.bankCash <= 0}
                        onClick={() => onWithdrawCash(hud.bankCash)}
                        className="py-2 rounded-xl text-xs font-bold bg-sky-400 hover:bg-sky-300 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-950 cursor-pointer transition-colors"
                      >
                        All
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- HUSTLES APP ---------------- */}
              {app === 'hustles' && (
                <>
                  {hud.inPrison ? (
                    <div className="rounded-2xl bg-[#161318] border border-orange-500/35 p-3.5 text-xs text-zinc-300 leading-relaxed">
                      Street hustles are paused while locked up in Fulton County Jail.
                    </div>
                  ) : hud.activeHustle ? (
                    <div className="rounded-2xl bg-[#151822] border border-amber-400/40 p-3.5 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-amber-300">Active Job</span>
                        <span className="font-mono-num text-zinc-300">
                          {Math.ceil(hud.activeHustle.timeLeft)}s · {hustleDist}m
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">
                          {hud.activeHustle.title}
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5 leading-snug">
                          {hud.activeHustle.subtitle}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                        <span className="text-zinc-400">{hud.activeHustle.targetName}</span>
                        <span className="font-mono-num font-bold text-emerald-400">
                          +${hud.activeHustle.rewardCash} · +{hud.activeHustle.rewardRep} Rep
                        </span>
                      </div>
                      {hud.activeHustle.type === 'corner_flip' && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[11px] text-zinc-400">
                            <span>Progress</span>
                            <span className="font-mono-num text-white font-bold">
                              {Math.round(hud.activeHustle.progress)}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 transition-all duration-100"
                              style={{
                                width: `${Math.min(100, Math.round(hud.activeHustle.progress))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={onCancelHustle}
                        className="w-full py-2 rounded-xl text-xs font-semibold text-red-300 hover:text-white bg-red-500/15 hover:bg-red-600/35 border border-red-500/30 cursor-pointer transition-colors"
                      >
                        Cancel Hustle
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <p className="text-[11px] text-zinc-400 px-0.5">
                        Accept a Zone 6 job to set a live gold GPS beacon and earn cash for Black
                        Market straps.
                      </p>
                      {HUSTLE_CONTRACTS.map((job) => (
                        <div
                          key={job.type}
                          className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-white">{job.title}</div>
                              <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                                {job.desc}
                              </div>
                            </div>
                            <div className="text-right shrink-0 font-mono-num">
                              <div className="text-xs font-bold text-emerald-400">{job.payout}</div>
                              <div className="text-[10px] text-amber-300">{job.rep}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartHustle(job.type)}
                            className="w-full py-1.5 rounded-xl text-xs font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 cursor-pointer transition-colors"
                          >
                            Start Job
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ---------------- ATL MAPS APP ---------------- */}
              {app === 'maps' && (
                <div className="flex flex-col gap-2.5">
                  <div className="rounded-2xl bg-[#111622] border border-white/10 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10.5px] text-zinc-400">Current Location</div>
                        <div className="text-sm font-bold text-white">
                          {hud.inPrison ? 'Fulton County Jail' : hud.zoneName}
                        </div>
                      </div>
                      <div className="text-right text-[11px]">
                        <div className="text-zinc-400">Turf Owned</div>
                        <div
                          className="font-mono-num font-bold"
                          style={{ color: playerGang.accentHex }}
                        >
                          {hud.ownedHoodCount}/{hud.totalHoodCount}
                        </div>
                      </div>
                    </div>
                    {!hud.inPrison && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenTerritoryMap();
                        }}
                        className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-bold cursor-pointer transition-colors"
                      >
                        Open Full City Map [M]
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-hidden">
                    <div className="px-3 py-2 border-b border-white/10 text-[11px] font-semibold text-zinc-300">
                      Zone 6 Neighborhoods
                    </div>
                    <div className="divide-y divide-white/[0.06]">
                      {hud.minimap.territories.map((t) => (
                        <div
                          key={t.id}
                          className="px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: getFactionColorHex(t.owner) }}
                            />
                            <span className="text-zinc-100 truncate">{t.name}</span>
                          </div>
                          <span className="font-mono-num text-[11px] text-zinc-400 shrink-0 pl-2">
                            {t.owner === 'neutral' ? 'Neutral' : GANGS[t.owner].shortName}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!hud.inPrison && (
                    <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-hidden">
                      <div className="px-3 py-2 border-b border-white/10 text-[11px] font-semibold text-zinc-300">
                        Nearest Shops &amp; Stashes
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {nearestShops.map((st) => (
                          <div
                            key={st.id}
                            className="px-3 py-2 flex items-center justify-between text-xs"
                          >
                            <div className="min-w-0">
                              <div className="text-zinc-100 font-medium truncate">{st.name}</div>
                              <div
                                className="text-[10px]"
                                style={{ color: SHOP_TYPE_META[st.shopType].accentHex }}
                              >
                                {SHOP_TYPE_META[st.shopType].categoryLabel}
                              </div>
                            </div>
                            <span className="font-mono-num text-[11px] font-semibold text-zinc-300 shrink-0 pl-2">
                              {st.dist}m
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- POLICE / APD APP ---------------- */}
              {app === 'police' && (
                <div className="flex flex-col gap-2.5">
                  <div className="rounded-2xl bg-gradient-to-b from-[#172644] to-[#0e1526] border border-sky-400/25 p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-300">
                        {hud.inPrison
                          ? 'Fulton County Custody'
                          : hud.wantedLevel === 0
                          ? 'No Active Warrants'
                          : hud.policeStatus === 'pursuit'
                          ? 'APD Active Pursuit'
                          : 'APD Searching Area'}
                      </span>
                      <span className="font-mono-num text-[11px] text-zinc-300">
                        #{hud.playerInmateNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill={star <= hud.wantedLevel ? '#facc15' : 'rgba(255,255,255,0.12)'}
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                      <span className="ml-auto font-mono-num text-xs text-zinc-300">
                        {hud.wantedLevel}/5 Stars
                      </span>
                    </div>
                    {hud.inPrison && (
                      <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-300 flex items-center justify-between">
                        <span>{hud.prisonChargesLabel}</span>
                        <span className="font-mono-num font-bold text-orange-300">
                          Bail ${hud.prisonBailCost}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* APD Scanner Toggle */}
                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">APD Police Scanner</div>
                      <div className="text-[11px] text-zinc-400">Live Zone 6 radio dispatches</div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleScanner}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                        hud.policeScannerOn
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-white/12 text-zinc-300'
                      }`}
                    >
                      {hud.policeScannerOn ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Direct Defense Attorney */}
                  <button
                    type="button"
                    onClick={() => onCallService('lawyer')}
                    disabled={
                      hud.inPrison ? hud.bankCash < lawyerCost : totalFunds < lawyerCost
                    }
                    className="rounded-2xl p-3 bg-[#111520] hover:bg-[#192033] disabled:opacity-40 disabled:cursor-not-allowed border border-white/12 flex items-center justify-between text-left cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">Call Defense Attorney</div>
                      <div className="text-[11px] text-zinc-400">
                        {hud.inPrison
                          ? 'File bail motion · -30s sentence (Stash Bank)'
                          : 'Drop ATL Heat & call off APD units'}
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-emerald-400 pl-2 shrink-0">
                      ${lawyerCost}
                    </span>
                  </button>
                </div>
              )}

              {/* ---------------- ATL NEWS APP ---------------- */}
              {app === 'news' && (
                <div className="flex flex-col gap-2">
                  <div className="rounded-2xl bg-gradient-to-r from-[#4b1116] to-[#1d0b0e] border border-red-400/25 px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <span className="inline-block bg-[#dc2626] text-white text-[10px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded-[4px]">
                        ATL NEWS
                      </span>
                      <div className="text-[11px] text-red-200/80 mt-1">
                        Live Zone 6 Street &amp; Police Desk
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-red-400">LIVE</span>
                  </div>

                  {hud.newsFeed.length === 0 ? (
                    <div className="py-10 text-center text-xs text-zinc-500">
                      Quiet night in Atlanta. Breaking alerts appear here live.
                    </div>
                  ) : (
                    hud.newsFeed.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span
                            className="font-bold uppercase tracking-wider"
                            style={{ color: getFactionAccent(item.faction) }}
                          >
                            {item.category === 'shooting'
                              ? 'Breaking Shooting'
                              : item.category === 'police'
                              ? 'APD Alert'
                              : item.category === 'turf'
                              ? 'Turf Update'
                              : 'Zone 6 Desk'}
                          </span>
                          <span className="font-mono-num text-zinc-400">
                            {formatRelativeNewsTime(item.createdAt, item.timeLabel)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-zinc-100 leading-snug">
                          {item.headline}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ---------------- CREW GPS APP ---------------- */}
              {app === 'crew' && (
                <div className="flex flex-col gap-2.5">
                  <div className="rounded-2xl bg-[#111622] border border-white/12 p-3 flex items-center justify-between">
                    <div>
                      <div
                        className="text-xs font-bold uppercase tracking-wide"
                        style={{ color: playerGang.accentHex }}
                      >
                        {playerGang.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {hud.rank} · {hud.ownedHoodCount}/{hud.totalHoodCount} Hoods
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-xs font-bold text-white">{hud.rep} Rep</div>
                      <div className="text-[10px] text-zinc-400">{hud.bodiesThisLife} Bodies</div>
                    </div>
                  </div>

                  {!hud.inPrison && (
                    <button
                      type="button"
                      onClick={() => onCallService('backup')}
                      disabled={totalFunds < 200}
                      className="rounded-2xl p-3 bg-blue-600/20 hover:bg-blue-600/32 disabled:opacity-40 disabled:cursor-not-allowed border border-blue-400/35 flex items-center justify-between text-left cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">Drop Pin · Call Backup</div>
                        <div className="text-[11px] text-blue-200/80">
                          Rally 4 {playerGang.shortName} shooters to your GPS
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-emerald-300 shrink-0 pl-2">
                        $200
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!hud.hasSkiMask}
                      onClick={onToggleMask}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                        !hud.hasSkiMask
                          ? 'bg-[#0e121a] border-white/8 text-zinc-500 cursor-not-allowed'
                          : hud.wearingMask
                          ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300 cursor-pointer'
                          : 'bg-[#131824] border-white/12 text-zinc-200 hover:bg-[#1c2434] cursor-pointer'
                      }`}
                    >
                      {!hud.hasSkiMask
                        ? 'No Ski Mask'
                        : hud.wearingMask
                        ? 'Mask On [H]'
                        : 'Mask Off [H]'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleFlashlight}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                        hud.flashlightOn
                          ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                          : 'bg-[#131824] border-white/12 text-zinc-200 hover:bg-[#1c2434]'
                      }`}
                    >
                      {hud.flashlightOn ? 'Light On [L]' : 'Light Off [L]'}
                    </button>
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-hidden">
                    <div className="px-3 py-2 border-b border-white/10 text-[11px] font-semibold text-zinc-300">
                      Nearby Street Radar
                    </div>
                    <div className="divide-y divide-white/[0.06]">
                      {hud.nearbyRoster.map((member, idx) => (
                        <div
                          key={`${member.name}-${idx}`}
                          className="px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className={member.isPlayer ? 'font-bold text-white' : 'text-zinc-300'}>
                            {member.name}
                          </span>
                          <span className="font-mono-num text-[11px] font-bold" style={{ color: member.color }}>
                            {member.tag}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- CONTACTS / CALLS APP ---------------- */}
              {app === 'calls' && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onCallService('lawyer')}
                    disabled={hud.inPrison ? hud.bankCash < lawyerCost : totalFunds < lawyerCost}
                    className="rounded-2xl flex items-center justify-between px-3.5 py-3 bg-[#111520] hover:bg-[#1a2234] disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-left cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">Attorney Vance</div>
                      <div className="text-[11px] text-zinc-400">
                        {hud.inPrison
                          ? 'File bail motion · -30s sentence'
                          : 'Clear ATL Heat & call off APD'}
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0 pl-2">
                      ${lawyerCost}
                    </span>
                  </button>

                  {hud.inPrison ? (
                    <button
                      type="button"
                      onClick={() => onCallService('commissary')}
                      disabled={hud.bankCash < 85}
                      className="rounded-2xl flex items-center justify-between px-3.5 py-3 bg-[#111520] hover:bg-[#1a2234] disabled:opacity-40 disabled:cursor-not-allowed border border-orange-400/35 text-left cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">Prison Commissary</div>
                        <div className="text-[11px] text-zinc-400">
                          Full Hunger, Thirst &amp; +35 HP
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0 pl-2">
                        $85
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onCallService('backup')}
                        disabled={totalFunds < 200}
                        className="rounded-2xl flex items-center justify-between px-3.5 py-3 bg-[#111520] hover:bg-[#1a2234] disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-left cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {playerGang.shortName} Backup
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            Rally 4 armed homies to your location
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0 pl-2">
                          $200
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCallService('plug')}
                        disabled={totalFunds < 180}
                        className="rounded-2xl flex items-center justify-between px-3.5 py-3 bg-[#111520] hover:bg-[#1a2234] disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-left cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">Zone 6 Supply Plug</div>
                          <div className="text-[11px] text-zinc-400">
                            Reserve ammo for owned guns, wings &amp; drink
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0 pl-2">
                          $180
                        </span>
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* ---------------- MESSAGES APP ---------------- */}
              {app === 'messages' && (
                <div className="flex flex-col gap-2">
                  {hud.phoneMessages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-zinc-500">
                      No messages yet.
                    </div>
                  ) : (
                    hud.phoneMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="font-bold truncate"
                              style={{ color: getFactionAccent(msg.faction) }}
                            >
                              {msg.sender}
                            </span>
                            <span className="text-zinc-600" aria-hidden="true">·</span>
                            <span className="text-[10px] text-zinc-400 truncate">{msg.role}</span>
                          </div>
                          <span className="font-mono-num text-[10px] text-zinc-500 shrink-0">
                            {msg.timeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 leading-snug">{msg.text}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ---------------- SETTINGS APP ---------------- */}
              {app === 'settings' && (
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-2">
                    <div className="text-[11px] font-semibold text-zinc-300">Street Alias</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={18}
                        value={aliasDraft}
                        onChange={(e) => setAliasDraft(e.target.value)}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') handleSaveAlias();
                        }}
                        placeholder="Enter street name"
                        className="flex-1 rounded-xl bg-[#090c12] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-white/45"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAlias}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-zinc-950 hover:bg-zinc-200 cursor-pointer transition-colors"
                      >
                        {savedNotice ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-3 flex flex-col gap-2">
                    <div className="text-[11px] font-semibold text-zinc-300">Atlanta Weather</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['clear', 'rain', 'snow'] as WeatherMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onSetWeather(mode)}
                          className={`py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                            hud.weather === mode
                              ? 'bg-white text-zinc-950'
                              : 'bg-white/8 text-zinc-300 hover:bg-white/16'
                          }`}
                        >
                          {mode === 'clear' ? 'Clear' : mode === 'rain' ? 'Rain' : 'Snow'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 divide-y divide-white/[0.06] text-xs">
                    <div className="px-3 py-2.5 flex items-center justify-between">
                      <span className="text-zinc-300">APD Police Scanner</span>
                      <button
                        type="button"
                        onClick={onToggleScanner}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                          hud.policeScannerOn
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-white/12 text-zinc-300'
                        }`}
                      >
                        {hud.policeScannerOn ? 'On' : 'Off'}
                      </button>
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between">
                      <span className="text-zinc-300">Flashlight [L]</span>
                      <button
                        type="button"
                        onClick={onToggleFlashlight}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                          hud.flashlightOn
                            ? 'bg-amber-400 text-zinc-950'
                            : 'bg-white/12 text-zinc-300'
                        }`}
                      >
                        {hud.flashlightOn ? 'On' : 'Off'}
                      </button>
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between">
                      <span className="text-zinc-300">Ski Mask [H]</span>
                      <button
                        type="button"
                        disabled={!hud.hasSkiMask}
                        onClick={onToggleMask}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          !hud.hasSkiMask
                            ? 'bg-white/6 text-zinc-500 cursor-not-allowed'
                            : hud.wearingMask
                            ? 'bg-emerald-500 text-zinc-950 cursor-pointer'
                            : 'bg-white/12 text-zinc-300 cursor-pointer'
                        }`}
                      >
                        {!hud.hasSkiMask ? 'Unowned' : hud.wearingMask ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#111520] border border-white/10 divide-y divide-white/[0.06] text-xs">
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-zinc-400">Crew</span>
                      <span className="font-bold" style={{ color: playerGang.accentHex }}>
                        {playerGang.name}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-zinc-400">Street Rank</span>
                      <span className="font-semibold text-white">{hud.rank}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-zinc-400">DOC Inmate #</span>
                      <span className="font-mono-num text-zinc-200">#{hud.playerInmateNumber}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-zinc-400">Hustles Cleared</span>
                      <span className="font-mono-num font-bold text-amber-300">
                        {hud.hustlesCompleted}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-zinc-400">Food · Water</span>
                      <span className="font-mono-num text-zinc-200">
                        {Math.round(hud.hunger)}% · {Math.round(hud.thirst)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- SNIPPETS (GRAPE STUDIO 808 BEAT DECK) ---------------- */}
              {app === 'snippets' && (
                <div className="flex flex-col gap-2.5">
                  {(() => {
                    const track =
                      STUDIO_BEAT_TRACKS[hud.studioBeatIndex] ?? STUDIO_BEAT_TRACKS[0];
                    return (
                      <div className="rounded-2xl overflow-hidden bg-[#100e18] border border-purple-400/25">
                        <div
                          className="p-3.5 relative"
                          style={{
                            background: `linear-gradient(135deg, ${track.accent}28 0%, rgba(12,14,22,0.95) 70%)`,
                          }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono-num text-zinc-300 mb-2">
                            <span style={{ color: track.accent }} className="font-bold">
                              GRAPE STUDIO · MPC-808
                            </span>
                            <span>
                              {track.bpm} BPM · {track.keySig}
                            </span>
                          </div>
                          <div className="flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {track.title}
                              </div>
                              <div className="text-[10.5px] text-zinc-300 truncate mt-0.5">
                                {track.producer}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={onToggleStudioBeat}
                              className="px-3.5 py-1.5 rounded-full text-white text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
                              style={{ backgroundColor: track.accent }}
                            >
                              {hud.studioBeatPlaying ? 'Pause' : 'Play'}
                            </button>
                          </div>
                        </div>

                        {/* Live Studio Spectrum Equalizer */}
                        <div className="px-3 py-3 flex items-end justify-between gap-1 h-14 bg-black/50 border-t border-white/[0.06]">
                          {Array.from({ length: 20 }).map((_, idx) => {
                            const barH = hud.studioBeatPlaying
                              ? 22 + ((idx * 37 + hud.studioBeatIndex * 23) % 76)
                              : 14 + (idx % 3) * 4;
                            return (
                              <div
                                key={idx}
                                className="flex-1 rounded-sm transition-all duration-150"
                                style={{
                                  height: `${barH}%`,
                                  backgroundColor: hud.studioBeatPlaying
                                    ? track.accent
                                    : 'rgba(255,255,255,0.14)',
                                  opacity: hud.studioBeatPlaying ? 0.85 : 0.45,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Studio Vault Tracklist */}
                  <div className="flex flex-col gap-1.5">
                    {STUDIO_BEAT_TRACKS.map((trk) => {
                      const active = hud.studioBeatIndex === trk.id;
                      return (
                        <button
                          key={trk.id}
                          type="button"
                          onClick={() => onSelectStudioBeat(trk.id)}
                          className={`w-full rounded-xl p-2.5 border flex items-center gap-2.5 text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-purple-500/18 border-purple-400/45'
                              : 'bg-[#111520] border-white/10 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div
                            className="w-9 h-9 rounded-lg shrink-0 border border-white/15 flex items-center justify-center font-mono-num text-[11px] font-bold text-white"
                            style={{ backgroundColor: `${trk.accent}33` }}
                          >
                            0{trk.id + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11.5px] font-bold text-white truncate">
                              {trk.title}
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              {trk.producer} · {trk.bpm} BPM · {trk.keySig}
                            </div>
                          </div>
                          <span
                            className="text-[10px] font-bold font-mono-num shrink-0"
                            style={{ color: active ? trk.accent : '#a1a1aa' }}
                          >
                            {active && hud.studioBeatPlaying ? 'LIVE' : 'PLAY'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------------- LIVE 3D CAMERA APP ---------------- */}
              {app === 'camera' && (
                <div className="flex flex-col gap-2.5">
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#07090e] h-[270px] flex flex-col justify-between p-3">
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-20">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className="border border-white/25" />
                      ))}
                    </div>
                    {cameraFlash && (
                      <div className="pointer-events-none absolute inset-0 bg-white/85 z-20" />
                    )}
                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono-num text-amber-300">
                      <span>HDR · 4K</span>
                      <span>{hud.inPrison ? 'FULTON JAIL' : hud.zoneName}</span>
                    </div>
                    <div className="relative z-10 text-center px-3">
                      <div className="text-xs font-semibold text-white">
                        Live 3D Lens Armed
                      </div>
                      <div className="text-[10.5px] text-zinc-400 mt-1">
                        Snaps your current 3D view straight into your Camera Roll.
                      </div>
                    </div>
                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono-num text-zinc-300">
                      <span>{hud.clockText}</span>
                      <span>{capturedPhotos.length} Snaps Saved</span>
                    </div>
                  </div>

                  {/* Shutter Controls */}
                  <div className="flex items-center justify-between px-4 py-2 rounded-2xl bg-[#111520] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setApp('photos')}
                      className="w-11 h-11 rounded-xl overflow-hidden border border-white/20 bg-[#181c28] cursor-pointer shrink-0 flex items-center justify-center"
                      title="Open Camera Roll"
                    >
                      {capturedPhotos[0] ? (
                        <img
                          src={capturedPhotos[0].dataUrl}
                          alt="Latest snap"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <circle cx="8.5" cy="10" r="1.5" />
                          <path d="M21 16l-5-5-6 6-2-2-5 4" />
                        </svg>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={capturing}
                      onClick={() => void handleSnapPhoto()}
                      title="Capture Live 3D Screenshot"
                      className="w-14 h-14 rounded-full border-[3px] border-white p-1 cursor-pointer active:scale-95 transition-transform"
                    >
                      <span className="block w-full h-full rounded-full bg-white hover:bg-zinc-200" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setApp('photos')}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Roll ({capturedPhotos.length})
                    </button>
                  </div>
                </div>
              )}

              {/* ---------------- CAMERA ROLL (PLAYER'S LIVE 3D SNAPS ONLY) ---------------- */}
              {app === 'photos' && (
                <div className="flex flex-col gap-2.5">
                  {lightboxSnap ? (
                    <div className="rounded-2xl overflow-hidden bg-[#0e1118] border border-white/15 flex flex-col">
                      <img
                        src={lightboxSnap.dataUrl}
                        alt={lightboxSnap.caption}
                        className="w-full max-h-[240px] object-cover bg-black"
                      />
                      <div className="p-3 flex flex-col gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">{lightboxSnap.caption}</div>
                          <div className="text-[10.5px] text-zinc-400 mt-0.5 leading-snug">
                            {lightboxSnap.zone} · Captured at {lightboxSnap.timestamp}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => setLightboxSnap(null)}
                            className="px-3 py-1 rounded-lg bg-white/12 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Back to Roll
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePhoto(lightboxSnap.id);
                              setLightboxSnap(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-[11px] font-semibold text-red-300 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : capturedPhotos.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {capturedPhotos.map((snap) => (
                        <button
                          key={snap.id}
                          type="button"
                          onClick={() => setLightboxSnap(snap)}
                          className="group relative rounded-xl overflow-hidden border border-sky-400/30 bg-black aspect-[4/3] cursor-pointer text-left"
                        >
                          <img
                            src={snap.dataUrl}
                            alt={snap.caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 py-1.5">
                            <div className="text-[10px] font-bold text-sky-200 truncate">
                              {snap.zone}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 text-center flex flex-col items-center gap-2">
                      <svg viewBox="0 0 24 24" className="w-8 h-8 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="1.6">
                        <path d="M4 7h3l2-2h6l2 2h3v12H4V7z" />
                        <circle cx="12" cy="13" r="3.5" />
                      </svg>
                      <div className="text-xs font-semibold text-zinc-200">
                        Camera Roll Empty
                      </div>
                      <div className="text-[10.5px] text-zinc-400 leading-snug">
                        Use the Camera app to capture live 3D photos of your crew, cars, and Atlanta streets.
                      </div>
                      <button
                        type="button"
                        onClick={() => setApp('camera')}
                        className="mt-1 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-[11px] font-bold cursor-pointer"
                      >
                        Open Camera
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- RING LIVE HQ PERIMETER RADAR & CCTV ---------------- */}
              {app === 'ring' && (
                <div className="flex flex-col gap-2.5">
                  {(() => {
                    const sector = RING_SECTORS[activeRingCam] ?? RING_SECTORS[0];
                    const hasThreat = hud.ringSecurity.nearbyRivals > 0;
                    const ownHq = hud.minimap.hideouts.find((h) => h.gang === hud.playerGang);
                    const centerX = (ownHq?.x ?? hud.minimap.playerX) + sector.offsetX;
                    const centerZ = (ownHq?.z ?? hud.minimap.playerZ) + sector.offsetZ;
                    const span = sector.range;
                    const toSvg = (wx: number, wz: number) => ({
                      x: 110 + ((wx - centerX) / span) * 95,
                      y: 80 + ((wz - centerZ) / span) * 68,
                    });
                    const playerPt = toSvg(hud.minimap.playerX, hud.minimap.playerZ);
                    const visibleNpcs = hud.minimap.entities
                      .map((n) => ({ ...n, pt: toSvg(n.x, n.z) }))
                      .filter((n) => n.pt.x >= 8 && n.pt.x <= 212 && n.pt.y >= 8 && n.pt.y <= 152)
                      .slice(0, 28);

                    return (
                      <>
                        {/* Real-Time Procedural Night-Vision HQ Perimeter Radar */}
                        <div className="relative rounded-2xl overflow-hidden border border-emerald-400/25 bg-[#060d0a]">
                          <svg viewBox="0 0 220 160" className="w-full h-44 block">
                            <defs>
                              <pattern id="ringGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                                <path d="M 22 0 L 0 0 0 22" fill="none" stroke="rgba(16,185,129,0.14)" strokeWidth="0.6" />
                              </pattern>
                            </defs>
                            <rect width="220" height="160" fill="url(#ringGrid)" />
                            {/* Concentric Perimeter Sensor Rings */}
                            <circle cx="110" cy="80" r="24" fill="none" stroke="rgba(16,185,129,0.28)" strokeWidth="0.8" />
                            <circle cx="110" cy="80" r="50" fill="none" stroke="rgba(16,185,129,0.22)" strokeWidth="0.8" strokeDasharray="3 3" />
                            <circle cx="110" cy="80" r="74" fill="none" stroke="rgba(16,185,129,0.16)" strokeWidth="0.8" />
                            <line x1="110" y1="6" x2="110" y2="154" stroke="rgba(16,185,129,0.2)" strokeWidth="0.6" />
                            <line x1="8" y1="80" x2="212" y2="80" stroke="rgba(16,185,129,0.2)" strokeWidth="0.6" />
                            {/* HQ Safe House Footprint */}
                            {ownHq && (() => {
                              const hqPt = toSvg(ownHq.x, ownHq.z);
                              return (
                                <g>
                                  <rect
                                    x={hqPt.x - 13}
                                    y={hqPt.y - 10}
                                    width="26"
                                    height="20"
                                    fill="rgba(56,189,248,0.18)"
                                    stroke="#38bdf8"
                                    strokeWidth="1.2"
                                  />
                                  <text
                                    x={hqPt.x}
                                    y={hqPt.y + 3}
                                    textAnchor="middle"
                                    fill="#bae6fd"
                                    fontSize="6.5"
                                    fontWeight="700"
                                  >
                                    HQ
                                  </text>
                                </g>
                              );
                            })()}
                            {/* Live NPC Blips (Rivals = Red, Homies = Sky, Police = Amber, Locals = Dim Green) */}
                            {visibleNpcs.map((n, i) => {
                              const isAlly = n.faction === hud.playerGang;
                              const isPolice = n.faction === 'apd';
                              const isCiv = n.faction === 'civilian';
                              const fill = isAlly
                                ? '#38bdf8'
                                : isPolice
                                ? '#facc15'
                                : isCiv
                                ? 'rgba(110,231,183,0.45)'
                                : '#ef4444';
                              return (
                                <circle
                                  key={i}
                                  cx={n.pt.x}
                                  cy={n.pt.y}
                                  r={isCiv ? 2.1 : 3.2}
                                  fill={fill}
                                  stroke="rgba(0,0,0,0.8)"
                                  strokeWidth="0.8"
                                />
                              );
                            })}
                            {/* Live Player Position Marker */}
                            {playerPt.x >= 6 && playerPt.x <= 214 && playerPt.y >= 6 && playerPt.y <= 154 && (
                              <circle
                                cx={playerPt.x}
                                cy={playerPt.y}
                                r="4"
                                fill="#ffffff"
                                stroke="#0ea5e9"
                                strokeWidth="1.5"
                              />
                            )}
                          </svg>

                          <div className="absolute top-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-mono-num">
                            <span className="px-2 py-0.5 rounded bg-black/75 text-emerald-300 font-bold">
                              {sector.zoneTag}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-black/75 text-zinc-200">
                              {hud.clockText}
                            </span>
                          </div>
                          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-white">{sector.label}</div>
                              <div className="text-[10px] text-zinc-300">
                                {hud.ringSecurity.hqName}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                hasThreat
                                  ? 'bg-red-600 text-white'
                                  : 'bg-emerald-600/90 text-white'
                              }`}
                            >
                              {hasThreat ? 'MOTION ALERT' : 'CLEAR'}
                            </span>
                          </div>
                        </div>

                        {/* Sector Switcher Strip */}
                        <div className="grid grid-cols-4 gap-1.5">
                          {RING_SECTORS.map((cam, idx) => (
                            <button
                              key={cam.id}
                              type="button"
                              onClick={() => setActiveRingCam(idx)}
                              className={`py-1.5 rounded-lg text-[10px] font-bold cursor-pointer border transition-colors ${
                                activeRingCam === idx
                                  ? 'bg-emerald-500 text-zinc-950 border-emerald-300'
                                  : 'bg-[#111520] text-zinc-300 border-white/10 hover:text-white'
                              }`}
                            >
                              Cam 0{idx + 1}
                            </button>
                          ))}
                        </div>

                        {/* Live Perimeter Telemetry from Game Engine */}
                        <div className="rounded-2xl bg-[#111520] border border-white/10 divide-y divide-white/[0.06] text-xs">
                          <div className="px-3 py-2 flex items-center justify-between">
                            <span className="text-zinc-400">Rivals Near HQ</span>
                            <span
                              className={`font-mono-num font-bold ${
                                hasThreat ? 'text-red-400' : 'text-emerald-400'
                              }`}
                            >
                              {hud.ringSecurity.nearbyRivals}
                            </span>
                          </div>
                          <div className="px-3 py-2 flex items-center justify-between">
                            <span className="text-zinc-400">Nearest Threat</span>
                            <span className="font-mono-num text-zinc-200">
                              {hud.ringSecurity.nearestThreatDist !== null
                                ? `${hud.ringSecurity.nearestThreatDist}m away`
                                : 'None in 85m'}
                            </span>
                          </div>
                          <div className="px-3 py-2 flex items-center justify-between">
                            <span className="text-zinc-400">Homies Guarding Block</span>
                            <span className="font-mono-num font-bold text-sky-300">
                              {hud.ringSecurity.homiesGuarding}
                            </span>
                          </div>
                        </div>

                        {hud.ringSecurity.activeAlert && (
                          <div className="rounded-xl bg-red-500/15 border border-red-400/35 px-3 py-2 text-[11px] font-semibold text-red-200">
                            {hud.ringSecurity.activeAlert}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={onRallyFromRing}
                          className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Alert &amp; Rally Homies to Perimeter
                        </button>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Bottom Home Bar (tap to return to Home Screen) */}
            <div className="py-2.5 flex items-center justify-center bg-[#090b10] border-t border-white/[0.06] shrink-0">
              <button
                type="button"
                onClick={() => setApp('home')}
                title="Back to Home Screen"
                className="w-28 h-[4px] rounded-full bg-white/45 hover:bg-white/80 cursor-pointer transition-colors"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
