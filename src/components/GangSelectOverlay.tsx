import { useEffect, useState } from 'react';
import {
  BLACK_MARKET_WEAPONS,
  CameraPerspective,
  GANG_ORDER,
  GANG_SIGN_INFO,
  GANGS,
  GangId,
  GraphicsQuality,
  TimeOfDay,
  WEAPON_ORDER,
  WEAPONS,
  WeaponId,
  WeatherMode,
} from '../game/types';

interface GangSelectOverlayProps {
  selectedGang: GangId;
  onSelectGang: (gang: GangId) => void;
  timeOfDay: TimeOfDay;
  onSelectTimeOfDay: (tod: TimeOfDay) => void;
  weather: WeatherMode;
  onSelectWeather: (w: WeatherMode) => void;
  perspective: CameraPerspective;
  onSelectPerspective: (p: CameraPerspective) => void;
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (q: GraphicsQuality) => void;
  isDesktop: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onQuitDesktop: () => void;
  onDeploy: () => void;
}

const ARSENAL_MODE_LABEL: Record<WeaponId, string> = {
  draco: '7.62 Semi',
  glock_switch: 'Full-Auto',
  arp: 'Binary [N]',
  shotgun: '12G Pump',
};

function GangCrest({
  gangId,
  color,
  size = 26,
}: {
  gangId: GangId;
  color: string;
  size?: number;
}) {
  if (gangId === 'westend') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 17L5 8L9.5 12L12 5L14.5 12L19 8L21 17H3Z"
          fill={color}
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="4" y="18.5" width="16" height="2.2" fill={color} />
      </svg>
    );
  }
  if (gangId === 'eastside') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3L20 6.5V12.5C20 17 16.5 20.2 12 21.5C7.5 20.2 4 17 4 12.5V6.5L12 3Z"
          fill={color}
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <path d="M9 9.5L15 15.5M15 9.5L9 15.5" stroke="#ffffff" strokeWidth="1.8" />
      </svg>
    );
  }
  if (gangId === 'edgewood') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon
          points="12,2.5 21.5,12 12,21.5 2.5,12"
          fill={color}
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <path d="M12 7V17M7 12H17" stroke="#ffffff" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,2 20,7 18,19 12,22 6,19 4,7"
        fill={color}
        stroke="#ffffff"
        strokeWidth="1.2"
      />
      <path d="M8 16L16 8M12 6V18" stroke="#111318" strokeWidth="1.8" />
    </svg>
  );
}

function MiniWeaponIcon({ weaponId }: { weaponId: WeaponId }) {
  if (weaponId === 'glock_switch') {
    return (
      <svg viewBox="0 0 96 42" className="w-11 h-5 text-zinc-100 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M22 8h54v8H22z" />
        <rect x="17" y="7" width="6" height="8" rx="1" fill="#f59e0b" />
        <path d="M24 16h48v4H46l-3 5H33l-1-5h-8z" opacity="0.88" />
        <path d="M24 20h11l-4 14H20z" />
        <path d="M21 34h9l-2 7h-9z" opacity="0.78" />
      </svg>
    );
  }
  if (weaponId === 'draco') {
    return (
      <svg viewBox="0 0 112 42" className="w-11 h-5 text-zinc-200 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M12 12h44l5-3h26v4H62v3h38v4H12z" />
        <rect x="57" y="13" width="23" height="8" rx="1" opacity="0.85" />
        <rect x="14" y="16" width="43" height="8" />
        <path d="M18 24h9l-4 13h-9z" />
        <path d="M44 24h11c0 7 4 12 8 15l-9 2c-6-4-10-10-10-17z" />
      </svg>
    );
  }
  if (weaponId === 'arp') {
    return (
      <svg viewBox="0 0 116 42" className="w-11 h-5 text-zinc-200 shrink-0" fill="currentColor" aria-hidden="true">
        <rect x="44" y="6" width="12" height="5" rx="1" />
        <path d="M6 12h24v6H18v7h-8v-7H6z" opacity="0.82" />
        <path d="M30 11h68v9H30z" />
        <rect x="98" y="14" width="14" height="3.5" />
        <path d="M35 20h8l-4 13h-8z" />
        <path d="M55 20h11l3 16H57z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 42" className="w-11 h-5 text-zinc-200 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M4 21l24-7h10v9H25l-19 9z" />
      <path d="M38 12h78v4.5H38z" />
      <rect x="38" y="16.5" width="26" height="7" />
      <rect x="64" y="17.5" width="46" height="3.5" opacity="0.82" />
      <rect x="68" y="16.5" width="24" height="6.5" rx="1" />
    </svg>
  );
}

const CONTROL_ITEMS: [string, string][] = [
  ['WASD', 'Move, Drive & Sprint (Shift)'],
  ['LMB / RMB', 'Shoot & Aim Down Sights'],
  ['Space / Q', 'Vault, Dive & Handbrake Drift'],
  ['C / N', 'Crouch Stealth & AR-P Binary'],
  ['1 – 4', 'Switch Purchased Firearms'],
  ['R / X', 'Reload & Holster Gun'],
  ['P / B', 'Phone (Black Market) & Emotes'],
  ['M / V', 'Turf Map & Camera View'],
  ['F / E', 'Carjack · Enter Car · Stores'],
  ['T / G / H', 'Car Radio · Rally · Ski Mask'],
];

export function GangSelectOverlay({
  selectedGang,
  onSelectGang,
  timeOfDay,
  onSelectTimeOfDay,
  weather,
  onSelectWeather,
  perspective,
  onSelectPerspective,
  graphicsQuality,
  onSelectGraphicsQuality,
  isDesktop,
  isFullscreen,
  onToggleFullscreen,
  onQuitDesktop,
  onDeploy,
}: GangSelectOverlayProps) {
  const [showControls, setShowControls] = useState(false);
  const activeGang = GANGS[selectedGang];
  const activeSign = GANG_SIGN_INFO[selectedGang];

  // Keyboard navigation on start screen (Arrow keys / 1-4 to pick crew, Enter to spawn)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        const idx = GANG_ORDER.indexOf(selectedGang);
        onSelectGang(GANG_ORDER[(idx + 1) % GANG_ORDER.length]);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        const idx = GANG_ORDER.indexOf(selectedGang);
        onSelectGang(GANG_ORDER[(idx - 1 + GANG_ORDER.length) % GANG_ORDER.length]);
      } else if (e.code === 'Digit1') {
        onSelectGang(GANG_ORDER[0]);
      } else if (e.code === 'Digit2') {
        onSelectGang(GANG_ORDER[1]);
      } else if (e.code === 'Digit3') {
        onSelectGang(GANG_ORDER[2]);
      } else if (e.code === 'Digit4') {
        onSelectGang(GANG_ORDER[3]);
      } else if (e.code === 'Enter') {
        e.preventDefault();
        onDeploy();
      } else if (e.code === 'Escape' && showControls) {
        setShowControls(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGang, onSelectGang, onDeploy, showControls]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto ui-scroll">
      {/* Cinematic Directional Scrim — keeps the live 3D Atlanta skyline open on center-right */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(6, 8, 14, 0.90) 0%, rgba(6, 8, 14, 0.62) 34%, rgba(6, 8, 14, 0.14) 66%, rgba(6, 8, 14, 0.56) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 8, 14, 0.55) 0%, transparent 22%, transparent 68%, rgba(6, 8, 14, 0.88) 100%)',
        }}
      />
      {/* Subtle Ambient Crew Color Atmosphere Wash in Bottom-Left */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(640px circle at 12% 88%, ${activeGang.primaryHex}26 0%, transparent 72%)`,
        }}
      />

      {/* TOP BAR — Clean, minimal 3-zone spatial framing */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 md:px-10 pt-5 md:pt-7 max-w-[110rem] w-full mx-auto">
        <div className="flex items-center gap-3 text-xs font-medium text-zinc-300 whitespace-nowrap">
          <span className="font-semibold text-white">Atlanta, Georgia</span>
          <span className="text-zinc-500" aria-hidden="true">·</span>
          <span>Zone 6 Open World</span>
          <span className="hidden sm:inline text-zinc-500" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-zinc-400">8 Capturable Hoods</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setShowControls((prev) => !prev)}
            className={`cursor-pointer transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
              showControls
                ? 'text-white border-white'
                : 'text-zinc-300 hover:text-white border-transparent hover:border-white/40'
            }`}
          >
            {showControls ? 'Hide Controls' : 'Controls'}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="text-zinc-300 hover:text-white cursor-pointer transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-white/40"
          >
            {isFullscreen ? 'Windowed (F11)' : 'Fullscreen (F11)'}
          </button>
          {isDesktop && (
            <button
              type="button"
              onClick={onQuitDesktop}
              className="text-red-300 hover:text-red-200 cursor-pointer transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-red-400/50"
            >
              Quit
            </button>
          )}
        </div>
      </header>

      {/* MAIN ASYMMETRIC STAGE — Left Command Rail + Open 3D Skyline + Bottom-Right Dossier */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row lg:items-end justify-between gap-8 px-6 md:px-10 py-6 max-w-[110rem] w-full mx-auto">
        {/* LEFT COMMAND RAIL: Monumental Title, Crew Selector & Primary Spawn CTA */}
        <section className="w-full lg:w-[27.5rem] flex flex-col justify-between gap-5 animate-ui-enter">
          {/* Monumental Title Lockup */}
          <div>
            <div className="flex items-center gap-3 mb-2.5">
              <span
                className="h-[3px] w-10 transition-colors duration-200"
                style={{ backgroundColor: activeGang.accentHex }}
              />
              <span className="text-xs font-semibold tracking-[0.14em] text-zinc-300">
                Turf Wars · Live Drive-Bys · El-Train Network
              </span>
            </div>
            <h1 className="font-display text-5xl sm:text-6xl xl:text-[68px] font-bold tracking-tight text-white leading-[0.94] drop-shadow-[0_10px_30px_rgba(0,0,0,0.8)] [text-wrap:balance]">
              ZONE 6
              <span className="block text-zinc-200/95">ATL TRENCHES</span>
            </h1>
          </div>

          {/* 4-Crew Selector Stack */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-0.5">
              <span className="font-semibold text-zinc-200">Choose Your Crew</span>
              <span>Keys 1–4 or Click</span>
            </div>

            {GANG_ORDER.map((gid, index) => {
              const g = GANGS[gid];
              const active = selectedGang === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => onSelectGang(gid)}
                  className={`group relative w-full text-left px-4 py-3 hud-cut-sm cursor-pointer transition-all duration-150 flex items-center justify-between gap-3 ${
                    active
                      ? 'hud-glass-strong text-white translate-x-1'
                      : 'bg-[#090c13]/72 hover:bg-[#101521]/82 border border-white/10 hover:border-white/25 text-zinc-300'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: `${g.accentHex}aa`,
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 28px rgba(0,0,0,0.55), 0 0 24px ${g.primaryHex}24`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-10 h-10 shrink-0 flex items-center justify-center border transition-colors duration-150"
                      style={{
                        backgroundColor: active ? `${g.primaryHex}28` : 'rgba(255,255,255,0.04)',
                        borderColor: active ? `${g.accentHex}75` : 'rgba(255,255,255,0.1)',
                      }}
                    >
                      <GangCrest gangId={gid} color={g.primaryHex} size={22} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-lg font-bold tracking-wide text-white uppercase leading-tight truncate">
                          {g.name}
                        </span>
                        <span className="font-mono-num text-[11px] text-zinc-500 shrink-0">
                          0{index + 1}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400 truncate mt-0.5">
                        <span style={{ color: active ? g.accentHex : '#a1a1aa' }} className="font-medium">
                          {g.blockName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{g.districtTag}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`font-mono-num text-[11px] font-bold shrink-0 transition-transform duration-150 ${
                      active ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-45 group-hover:opacity-80'
                    }`}
                    style={{ color: active ? g.accentHex : '#a1a1aa' }}
                  >
                    {g.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dominant Primary Action Button */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={onDeploy}
              className="group relative w-full hud-cut px-6 py-3.5 text-white cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.99] flex items-center justify-between gap-3 shadow-[0_14px_34px_rgba(0,0,0,0.62)]"
              style={{
                background: `linear-gradient(135deg, ${activeGang.primaryHex} 0%, ${activeGang.primaryHex}dd 100%)`,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 14px 36px ${activeGang.primaryHex}44`,
              }}
            >
              <div className="flex flex-col text-left">
                <span className="font-display text-xl font-bold uppercase tracking-wider leading-none">
                  Start Game
                </span>
                <span className="text-xs text-white/85 font-medium mt-1">
                  Spawn on {activeGang.blockName} · {activeGang.streetName}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 bg-black/30 border border-white/25 text-white">
                  Enter
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  className="transition-transform duration-150 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>
          </div>
        </section>

        {/* RIGHT BOTTOM DOSSIER — Selected Crew Brief & Full Starting Loadout (leaves upper 3D skyline open!) */}
        <aside className="w-full lg:w-[25.5rem] flex flex-col gap-3 animate-ui-enter">
          <div
            key={selectedGang}
            className="hud-glass-strong hud-cut overflow-hidden animate-ui-pop"
            style={{ borderColor: `${activeGang.accentHex}55` }}
          >
            {/* Top Faction Light Strip */}
            <div
              className="h-[3px] w-full"
              style={{
                background: `linear-gradient(90deg, ${activeGang.primaryHex} 0%, ${activeGang.accentHex} 60%, transparent 100%)`,
              }}
            />

            <div className="p-5 flex flex-col gap-4">
              {/* Crew Identity Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-12 h-12 shrink-0 flex items-center justify-center border"
                    style={{
                      backgroundColor: `${activeGang.primaryHex}24`,
                      borderColor: `${activeGang.accentHex}66`,
                    }}
                  >
                    <GangCrest gangId={selectedGang} color={activeGang.primaryHex} size={28} />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-wide text-white uppercase leading-none">
                      {activeGang.name}
                    </h2>
                    <div className="text-xs font-medium mt-1" style={{ color: activeGang.accentHex }}>
                      {activeGang.blockName} · {activeGang.streetName}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-zinc-400 shrink-0">
                  {activeGang.districtTag}
                </span>
              </div>

              <p className="text-[13px] text-zinc-300 leading-relaxed">
                {activeGang.tagline}
              </p>

              {/* Crew Intel Row */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10 text-xs">
                <div>
                  <div className="text-zinc-400 mb-0.5">Block Crew</div>
                  <div className="text-zinc-100 font-semibold leading-snug">
                    {activeGang.npcNames.slice(0, 3).join(', ')}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-400 mb-0.5">Crew Sign</div>
                  <div className="font-semibold leading-snug" style={{ color: activeGang.accentHex }}>
                    {activeSign.name}
                  </div>
                </div>
              </div>

              {/* Black Market Arsenal Preview (Spawn Unarmed with $500 Cash) */}
              <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">Black Market Arsenal</span>
                  <span className="text-amber-300 font-medium">Spawn Unarmed · $500 · Phone [P]</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {WEAPON_ORDER.map((wid) => {
                    const w = WEAPONS[wid];
                    const offer = BLACK_MARKET_WEAPONS.find((o) => o.id === wid);
                    const isFeatured = wid === 'glock_switch' || wid === 'arp';
                    return (
                      <div
                        key={wid}
                        className="px-2.5 py-2 bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MiniWeaponIcon weaponId={wid} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate leading-tight">
                              {w.shortName}
                            </div>
                            <div
                              className={`text-[11px] font-medium leading-tight mt-0.5 ${
                                isFeatured ? 'text-amber-300' : 'text-zinc-400'
                              }`}
                            >
                              {ARSENAL_MODE_LABEL[wid]}
                            </div>
                          </div>
                        </div>
                        {offer && (
                          <span className="font-mono-num text-[11px] font-bold text-emerald-400 shrink-0">
                            ${offer.cost}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* EXPANDABLE CONTROLS REFERENCE SHEET */}
      {showControls && (
        <div className="relative z-20 px-6 md:px-10 pb-3 max-w-[110rem] w-full mx-auto animate-ui-enter">
          <div className="hud-glass-strong hud-cut-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-sm font-bold tracking-wider uppercase text-white">
                Controls &amp; Street Actions
              </span>
              <button
                type="button"
                onClick={() => setShowControls(false)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-2 text-xs">
              {CONTROL_ITEMS.map(([key, action]) => (
                <div key={key} className="flex items-center gap-2 min-w-0">
                  <span className="ui-keycap shrink-0">{key}</span>
                  <span className="text-zinc-300 truncate">{action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM WORLD SETTINGS DOCK */}
      <footer className="relative z-10 px-6 md:px-10 pb-5 md:pb-7 max-w-[110rem] w-full mx-auto">
        <div className="hud-glass hud-cut-sm px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            {/* Lighting / Time of Day */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">Lighting</span>
              <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                {(
                  [
                    ['overcast', 'ATL Daylight'],
                    ['dusk', 'Golden Dusk'],
                    ['midnight', 'Midnight'],
                  ] as [TimeOfDay, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectTimeOfDay(id)}
                    className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      timeOfDay === id
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Weather */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">Weather</span>
              <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                {(
                  [
                    ['clear', 'Clear'],
                    ['rain', 'Rain'],
                    ['snow', 'Snow'],
                  ] as [WeatherMode, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectWeather(id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      weather === id
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera View */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">Camera</span>
              <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                {(
                  [
                    ['tps', 'Third-Person'],
                    ['fps', 'First-Person'],
                  ] as [CameraPerspective, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectPerspective(id)}
                    className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      perspective === id
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Graphics Quality */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">Graphics</span>
              <div className="flex items-center gap-1 p-0.5 bg-black/35 border border-white/10">
                {(
                  [
                    ['low', 'Low'],
                    ['medium', 'Med'],
                    ['high', 'High'],
                    ['ultra', 'Ultra'],
                  ] as [GraphicsQuality, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectGraphicsQuality(id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      graphicsQuality === id
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-3 text-xs text-zinc-400 whitespace-nowrap">
            <span><strong className="text-zinc-200">WASD</strong> Move</span>
            <span aria-hidden="true">·</span>
            <span><strong className="text-zinc-200">LMB / RMB</strong> Shoot &amp; Aim</span>
            <span aria-hidden="true">·</span>
            <span><strong className="text-zinc-200">P</strong> Burner Phone</span>
            <span aria-hidden="true">·</span>
            <span><strong className="text-zinc-200">M</strong> Turf Map</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
