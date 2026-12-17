import { EmoteId, GANG_SIGN_INFO, GANGS, HudSnapshot } from '../game/types';

interface EmoteWheelProps {
  hud: HudSnapshot;
  onSelectEmote: (emote: EmoteId) => void;
  onToggleMask: () => void;
  onToggleFlashlight: () => void;
  onClose: () => void;
}

export function EmoteWheel({
  hud,
  onSelectEmote,
  onToggleMask,
  onToggleFlashlight,
  onClose,
}: EmoteWheelProps) {
  const playerGang = GANGS[hud.playerGang];
  const signInfo = GANG_SIGN_INFO[hud.playerGang];

  const emoteList: {
    id: EmoteId;
    keyNum: string;
    label: string;
    desc: string;
  }[] = [
    {
      id: 'gang_sign',
      keyNum: '1',
      label: `Throw Up ${signInfo.name}`,
      desc: `${signInfo.shortLabel} · homies throw back`,
    },
    {
      id: 'sit',
      keyNum: '2',
      label: 'Sit Down',
      desc: 'Take a seat on nearby bench/couch or curb',
    },
    {
      id: 'smoke',
      keyNum: '3',
      label: 'Smoke Blunt',
      desc: 'Light a Backwood · puff & exhale smoke',
    },
    {
      id: 'drink',
      keyNum: '4',
      label: 'Sip Double-Cup',
      desc: 'Sip purple lean · restores thirst & stamina',
    },
    {
      id: 'lay',
      keyNum: '5',
      label: 'Lay Down',
      desc: 'Kick back flat on the block & chill',
    },
    {
      id: 'hands_up',
      keyNum: '6',
      label: 'Hands Up / Surrender',
      desc: 'Raise open palms · -15s APD sentence cut',
    },
    {
      id: 'flex_cash',
      keyNum: '7',
      label: 'Flex Cash & Watch',
      desc: 'Fan $100 bills & flash the gold watch',
    },
    {
      id: 'chill',
      keyNum: '8',
      label: 'Chill Cross-Arms',
      desc: 'Posted stance · faster stamina & heat drop',
    },
    {
      id: 'pushups',
      keyNum: '9',
      label: 'Push-Ups Workout',
      desc: 'Floor reps · 60s buff & -8s jail time',
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#05070c]/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl hud-glass-strong hud-cut overflow-hidden flex flex-col animate-ui-pop">
        <div
          className="h-[3px] w-full"
          style={{
            background: `linear-gradient(90deg, ${playerGang.primaryHex} 0%, ${playerGang.accentHex} 70%, transparent 100%)`,
          }}
        />
        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-wide text-white uppercase leading-none">
                Emotes &amp; Gear
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                {playerGang.name} · Press 1–9 or click · Move to cancel
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer transition-colors"
            >
              <span>Close</span>
              <span className="ui-keycap">B</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {emoteList.map((item) => {
              const active = hud.activeEmote === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectEmote(item.id)}
                  className={`flex items-center justify-between px-3 py-2.5 border text-left cursor-pointer transition-all ${
                    active
                      ? 'bg-white/[0.11] border-amber-400/60'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="ui-keycap shrink-0"
                      style={{
                        color: playerGang.accentHex,
                        borderColor: `${playerGang.accentHex}66`,
                      }}
                    >
                      {item.keyNum}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{item.label}</div>
                      <div className="text-[11px] text-zinc-400 leading-snug mt-0.5 truncate">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                  {active && (
                    <span className="text-[11px] font-semibold text-amber-300 shrink-0 pl-2">
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Gear Toggles */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              disabled={!hud.hasSkiMask}
              onClick={onToggleMask}
              className={`py-2 px-3 text-xs font-semibold border transition-colors ${
                !hud.hasSkiMask
                  ? 'bg-black/25 border-white/8 text-zinc-500 cursor-not-allowed'
                  : hud.wearingMask
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 cursor-pointer'
                  : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/14 text-zinc-200 cursor-pointer'
              }`}
            >
              {!hud.hasSkiMask
                ? 'Buy Mask at Store'
                : hud.wearingMask
                ? 'Remove Mask [H]'
                : 'Put On Mask [H]'}
            </button>
            <button
              type="button"
              onClick={onToggleFlashlight}
              className={`py-2 px-3 text-xs font-semibold border cursor-pointer transition-colors ${
                hud.flashlightOn
                  ? 'bg-amber-400/20 border-amber-400/55 text-amber-200'
                  : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/14 text-zinc-200'
              }`}
            >
              {hud.flashlightOn ? 'Flashlight On [L]' : 'Flashlight Off [L]'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={hud.activeEmote === 'none'}
              onClick={() => onSelectEmote('none')}
              className="py-2 text-xs font-semibold text-zinc-200 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 cursor-pointer transition-colors"
            >
              Stop Emote
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2 text-xs font-semibold text-zinc-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 cursor-pointer transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
