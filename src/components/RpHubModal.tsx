import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Dices,
  FileWarning,
  Fuel,
  Package,
  Shield,
  Shirt,
  Sparkles,
  SprayCan,
  Users,
  X,
} from 'lucide-react';
import {
  CrewOrderMode,
  GANGS,
  HudSnapshot,
  RpChainId,
  RpHatId,
  RpInventory,
  RpOutfitId,
  RpWalkStyle,
} from '../game/types';
import { RP_CHAINS, RP_HATS, RP_OUTFITS, RP_WALK_STYLES } from '../game/rpSystem';

interface RpHubModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipOrBuyOutfit: (id: RpOutfitId) => void;
  onEquipOrBuyChain: (id: RpChainId) => void;
  onEquipOrBuyHat: (id: RpHatId) => void;
  onSetWalkStyle: (style: RpWalkStyle) => void;
  onSetStreetBio: (bio: string) => void;
  onSetCrewOrderMode: (mode: CrewOrderMode) => void;
  onUseRpItem: (item: keyof RpInventory) => void;
  onSprayGraffiti: () => void;
  onOpenCeeLoDice: () => void;
  onLaunderDirtyCash: () => void;
}

type RpTab = 'drip' | 'pockets' | 'crew' | 'rapsheet';

export const RpHubModal: React.FC<RpHubModalProps> = ({
  hud,
  onClose,
  onEquipOrBuyOutfit,
  onEquipOrBuyChain,
  onEquipOrBuyHat,
  onSetWalkStyle,
  onSetStreetBio,
  onSetCrewOrderMode,
  onUseRpItem,
  onSprayGraffiti,
  onOpenCeeLoDice,
  onLaunderDirtyCash,
}) => {
  const [tab, setTab] = useState<RpTab>('drip');
  const [bioDraft, setBioDraft] = useState(hud.playerDrip.streetBio);

  useEffect(() => {
    setBioDraft(hud.playerDrip.streetBio);
  }, [hud.playerDrip.streetBio]);

  const gang = GANGS[hud.playerGang];

  const pocketItems: {
    key: keyof RpInventory;
    label: string;
    desc: string;
    actionLabel: string;
    accent: string;
    canUseDirectly: boolean;
  }[] = [
    {
      key: 'streetPacks',
      label: 'Street Packs',
      desc: 'Bagged at Trap Houses or HQ · Press [F] on locals to flip for Dirty Cash',
      actionLabel: 'Flip on Street [F]',
      accent: '#f59e0b',
      canUseDirectly: false,
    },
    {
      key: 'sprayCans',
      label: 'Graffiti Spray Cans',
      desc: 'Tag walls in rival or neutral hoods (+25 Rep, +18% Turf Takeover)',
      actionLabel: 'Spray Tag [K]',
      accent: '#f43f5e',
      canUseDirectly: true,
    },
    {
      key: 'backwoods',
      label: 'Zone 6 Backwoods',
      desc: 'Spark up for Steady Aim (-30% recoil) or pass to homies [F]',
      actionLabel: 'Spark Up',
      accent: '#a3e635',
      canUseDirectly: true,
    },
    {
      key: 'doubleCups',
      label: 'Double Cups / Flask',
      desc: 'Sip for Grit buff (-25% incoming damage) & +35 Thirst',
      actionLabel: 'Take Sip',
      accent: '#c084fc',
      canUseDirectly: true,
    },
    {
      key: 'wingBoxes',
      label: 'Lemon Pepper Wing Boxes',
      desc: 'Eat on the block for +60 Hunger & +25 HP',
      actionLabel: 'Eat Wings',
      accent: '#fb923c',
      canUseDirectly: true,
    },
    {
      key: 'jerryCans',
      label: '5-Gallon Fuel Jerry Cans',
      desc: 'Refuels your current or nearest vehicle +65% anywhere on the map',
      actionLabel: 'Refuel Ride',
      accent: '#38bdf8',
      canUseDirectly: true,
    },
  ];

  const crewModes: { id: CrewOrderMode; label: string; desc: string }[] = [
    {
      id: 'follow',
      label: 'Slide With Me',
      desc: 'Homies stay tight on your hip and move with you across districts',
    },
    {
      id: 'guard',
      label: 'Hold The Block',
      desc: 'Crew posts up around corners and defends controlled turf perimeter',
    },
    {
      id: 'aggressive',
      label: 'On Sight Patrol',
      desc: 'Homies push rivals aggressively and contest nearby enemy hoods',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col bg-[#0a0e17] border border-white/15 rounded-xl overflow-hidden shadow-2xl text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#0d1320]">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: gang.accentHex }}
              >
                {gang.name}
              </span>
              <span className="text-zinc-600">/</span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                Street RP Hub [U]
              </span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight text-white truncate">
              {hud.streetAlias} · {hud.zoneName}
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-4 text-right font-mono-num tabular-nums">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Clean Cash</div>
                <div className="text-sm font-bold text-emerald-400">${hud.cash.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Dirty Cash</div>
                <div className="text-sm font-bold text-amber-400">${hud.dirtyCash.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Bank Stash</div>
                <div className="text-sm font-bold text-sky-400">${hud.bankCash.toLocaleString()}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
              aria-label="Close Street RP Hub"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-5 py-2 border-b border-white/10 bg-[#0b101b] overflow-x-auto">
          {(
            [
              { id: 'drip', label: 'Drip & Identity', icon: Shirt },
              { id: 'pockets', label: 'Pockets & Stash', icon: Briefcase },
              { id: 'crew', label: 'Crew & Street Life', icon: Users },
              { id: 'rapsheet', label: 'ATL Rap Sheet', icon: FileWarning },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'drip' && (
            <>
              {/* Street Fit / Hoodie Colorway */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300">
                    3D Streetwear Outfit
                  </h3>
                  <span className="text-[11px] text-zinc-500">Applies live on your 3D character</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {RP_OUTFITS.map((outfit) => {
                    const owned = hud.ownedDrip.outfits.includes(outfit.id);
                    const equipped = hud.playerDrip.outfit === outfit.id;
                    const canAfford = hud.cash >= outfit.cost;
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => onEquipOrBuyOutfit(outfit.id)}
                        disabled={!owned && !canAfford}
                        className={`text-left p-3 rounded-lg border transition-colors ${
                          equipped
                            ? 'bg-white/10 border-white/35'
                            : owned
                            ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                            : canAfford
                            ? 'bg-white/[0.02] border-white/10 hover:border-emerald-400/50 hover:bg-white/[0.06]'
                            : 'bg-white/[0.01] border-white/5 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0"
                              style={{ backgroundColor: outfit.swatchHex }}
                            />
                            <span className="text-xs font-bold text-white truncate">{outfit.label}</span>
                          </div>
                          <span
                            className={`text-[11px] font-bold font-mono-num whitespace-nowrap ${
                              equipped
                                ? 'text-emerald-400'
                                : owned
                                ? 'text-zinc-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {equipped ? 'EQUIPPED' : owned ? 'OWNED' : `$${outfit.cost}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">{outfit.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Chains & Headwear side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                    3D Neck Chains & Ice
                  </h3>
                  <div className="space-y-2">
                    {RP_CHAINS.map((chain) => {
                      const owned = hud.ownedDrip.chains.includes(chain.id);
                      const equipped = hud.playerDrip.chain === chain.id;
                      const canAfford = hud.cash >= chain.cost;
                      return (
                        <button
                          key={chain.id}
                          type="button"
                          onClick={() => onEquipOrBuyChain(chain.id)}
                          disabled={!owned && !canAfford}
                          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                            equipped
                              ? 'bg-white/10 border-amber-400/50'
                              : owned
                              ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                              : canAfford
                              ? 'bg-white/[0.02] border-white/10 hover:border-amber-400/40'
                              : 'bg-white/[0.01] border-white/5 opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">{chain.label}</div>
                            <div className="text-[11px] text-zinc-400 truncate">{chain.desc}</div>
                          </div>
                          <span
                            className={`text-[11px] font-bold font-mono-num whitespace-nowrap ${
                              equipped ? 'text-emerald-400' : owned ? 'text-zinc-400' : 'text-amber-400'
                            }`}
                          >
                            {equipped ? 'WORN' : owned ? 'EQUIP' : `$${chain.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                    3D Headwear & Shades
                  </h3>
                  <div className="space-y-2">
                    {RP_HATS.map((hat) => {
                      const owned = hud.ownedDrip.hats.includes(hat.id);
                      const equipped = hud.playerDrip.hat === hat.id;
                      const canAfford = hud.cash >= hat.cost;
                      return (
                        <button
                          key={hat.id}
                          type="button"
                          onClick={() => onEquipOrBuyHat(hat.id)}
                          disabled={!owned && !canAfford}
                          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                            equipped
                              ? 'bg-white/10 border-sky-400/50'
                              : owned
                              ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                              : canAfford
                              ? 'bg-white/[0.02] border-white/10 hover:border-sky-400/40'
                              : 'bg-white/[0.01] border-white/5 opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">{hat.label}</div>
                            <div className="text-[11px] text-zinc-400 truncate">{hat.desc}</div>
                          </div>
                          <span
                            className={`text-[11px] font-bold font-mono-num whitespace-nowrap ${
                              equipped ? 'text-emerald-400' : owned ? 'text-zinc-400' : 'text-amber-400'
                            }`}
                          >
                            {equipped ? 'WORN' : owned ? 'EQUIP' : `$${hat.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Walk Style & Street Bio */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                    Walk Style & Stance
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {RP_WALK_STYLES.map((ws) => {
                      const active = hud.playerDrip.walkStyle === ws.id;
                      return (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => onSetWalkStyle(ws.id)}
                          className={`p-2.5 rounded-lg border text-left transition-colors ${
                            active
                              ? 'bg-white/10 border-white/35 text-white'
                              : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="text-xs font-bold flex items-center justify-between gap-1">
                            <span className="truncate">{ws.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-1 leading-snug">{ws.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                    Street Identity Bio
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onSetStreetBio(bioDraft);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      maxLength={96}
                      value={bioDraft}
                      onChange={(e) => setBioDraft(e.target.value)}
                      placeholder="Write your Atlanta street rep bio..."
                      className="flex-1 bg-[#060910] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-white whitespace-nowrap transition-colors"
                    >
                      Save Bio
                    </button>
                  </form>
                </section>
              </div>
            </>
          )}

          {tab === 'pockets' && (
            <div className="space-y-4">
              {/* Dirty Cash Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-[#101624] border border-amber-500/25">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400">
                    Unwashed Street Bills
                  </div>
                  <div className="text-xl font-black font-mono-num tabular-nums text-white">
                    ${hud.dirtyCash.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Earned from flipping Street Packs & stick-ups. Wash at Zone 6 Suds Car Wash (15% fee → Clean Bank).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunderDirtyCash();
                  }}
                  disabled={hud.dirtyCash <= 0}
                  className="px-4 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed border border-amber-400/40 text-xs font-bold uppercase tracking-wider text-amber-200 whitespace-nowrap transition-colors"
                >
                  Wash Bills Now (Near Car Wash)
                </button>
              </div>

              {/* Pocket Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pocketItems.map((item) => {
                  const qty = hud.rpInventory[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex flex-col justify-between gap-3 p-3.5 rounded-lg bg-white/[0.03] border border-white/10"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Package className="w-3.5 h-3.5 shrink-0" style={{ color: item.accent }} />
                            <span className="text-xs font-bold text-white">{item.label}</span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{item.desc}</p>
                        </div>
                        <span className="text-base font-black font-mono-num tabular-nums text-white shrink-0">
                          ×{qty}
                        </span>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={!item.canUseDirectly || qty <= 0}
                          onClick={() => {
                            if (item.key === 'sprayCans') {
                              onClose();
                              onSprayGraffiti();
                            } else {
                              onUseRpItem(item.key);
                            }
                          }}
                          className="px-3 py-1.5 rounded-md border border-white/15 bg-white/8 hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed text-[11px] font-bold uppercase tracking-wider text-white whitespace-nowrap transition-colors"
                        >
                          {item.actionLabel}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'crew' && (
            <div className="space-y-5">
              {/* Crew Orders */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                  Squad Orders ({gang.shortName} Homies)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {crewModes.map((mode) => {
                    const active = hud.crewOrderMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onSetCrewOrderMode(mode.id)}
                        className={`p-3.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-white/10 border-white/35 text-white'
                            : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold">{mode.label}</span>
                          {active && <Shield className="w-3.5 h-3.5 text-emerald-400" />}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">{mode.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Quick Street Activities */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                  Instant Street Roleplay Actions
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCeeLoDice();
                    }}
                    className="flex items-center justify-between gap-3 p-4 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/12 text-left transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <Dices className="w-4 h-4 text-amber-400" />
                        Shoot Atlanta Cee-Lo Dice [J]
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Play authentic 4-5-6 street dice for $25–$1,000 stakes anywhere on the block.
                      </p>
                    </div>
                    <span className="text-[11px] font-bold uppercase text-amber-400 whitespace-nowrap">
                      Play
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSprayGraffiti();
                    }}
                    disabled={hud.rpInventory.sprayCans <= 0}
                    className="flex items-center justify-between gap-3 p-4 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-40 border border-white/12 text-left transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <SprayCan className="w-4 h-4 text-rose-400" />
                        Tag Nearest Wall [K] ({hud.rpInventory.sprayCans} cans)
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Leave a persistent 3D wildstyle crew tag to boost turf takeover & hood rep.
                      </p>
                    </div>
                    <span className="text-[11px] font-bold uppercase text-rose-400 whitespace-nowrap">
                      Spray
                    </span>
                  </button>
                </div>
              </section>

              {/* ATL District RP Directory */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                  Atlanta Roleplay Hotspots
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/10">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                      Zone 6 Suds Car Wash
                    </div>
                    <div className="text-zinc-400 mt-1">East Strip · Drive through for foam wash & clean Dirty Cash</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/10">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <Fuel className="w-3.5 h-3.5 text-amber-400" />
                      ATL Gas Pumps & Mechanicsville
                    </div>
                    <div className="text-zinc-400 mt-1">Refuel rides, repaint matte bodies, add underglow, turbo & armor</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/10">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-emerald-400" />
                      Kirkwood Trap & Grant Courts
                    </div>
                    <div className="text-zinc-400 mt-1">Bag Street Packs at Trap Tables · Shoot 3D Hoops for side-bets</div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'rapsheet' && (
            <div className="space-y-5">
              {/* Lifetime Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num tabular-nums">
                {[
                  { label: 'Cee-Lo W / L', val: `${hud.rpStats.diceWon} / ${hud.rpStats.diceLost}` },
                  { label: 'Walls Tagged', val: String(hud.rpStats.tagsSprayed) },
                  { label: 'Packs Flipped', val: String(hud.rpStats.packsFlipped) },
                  { label: 'Hoops (Best)', val: `${hud.rpStats.hoopsMade} (${hud.rpStats.hoopsBestStreak})` },
                  { label: 'Dirty Washed', val: `$${hud.rpStats.dirtyLaundered.toLocaleString()}` },
                  { label: 'Dice Net Cash', val: `${hud.rpStats.diceNetCash >= 0 ? '+' : ''}$${hud.rpStats.diceNetCash.toLocaleString()}` },
                  { label: 'Rides Washed', val: String(hud.rpStats.carsWashed) },
                  { label: 'Custom Builds', val: String(hud.rpStats.carsCustomized) },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-lg bg-white/[0.03] border border-white/10"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">{stat.label}</div>
                    <div className="text-sm font-black text-white mt-0.5">{stat.val}</div>
                  </div>
                ))}
              </div>

              {/* Criminal Record */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300">
                    Fulton County / APD Street File
                  </h3>
                  <span className="text-[11px] font-mono-num text-zinc-400">
                    Bio: {hud.playerDrip.streetBio}
                  </span>
                </div>
                {hud.rapSheet.length === 0 ? (
                  <div className="p-5 rounded-lg bg-white/[0.02] border border-white/10 text-center text-xs text-zinc-400">
                    Clean street file — no recorded charges yet.
                  </div>
                ) : (
                  <div className="divide-y divide-white/8 border border-white/10 rounded-lg overflow-hidden bg-white/[0.02]">
                    {hud.rapSheet.map((rec) => (
                      <div
                        key={rec.charge}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-bold text-rose-300">{rec.charge}</div>
                          <div className="text-[11px] text-zinc-500">Last cited in {rec.lastZone}</div>
                        </div>
                        <span className="font-mono-num font-bold text-white">
                          ×{rec.count} {rec.count === 1 ? 'count' : 'counts'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
