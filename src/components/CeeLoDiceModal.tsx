import React, { useEffect } from 'react';
import { Dices, RotateCcw, X } from 'lucide-react';
import { CeeLoDiceState, getFactionAccent } from '../game/types';

interface CeeLoDiceModalProps {
  dice: CeeLoDiceState;
  cash: number;
  onSetStake: (stake: number) => void;
  onRoll: () => void;
  onClose: () => void;
}

const DIE_PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const DieFace: React.FC<{ value: number | null; highlight?: string }> = ({ value, highlight }) => {
  const pips = value ? DIE_PIPS[value] ?? [] : [];
  return (
    <div
      className="w-14 h-14 rounded-xl bg-[#f4f1ea] border-2 flex items-center justify-center shadow-md"
      style={{ borderColor: highlight ?? '#d4d0c5' }}
    >
      {value ? (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {pips.map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={8.5} fill="#141418" />
          ))}
        </svg>
      ) : (
        <span className="text-lg font-black text-zinc-400">?</span>
      )}
    </div>
  );
};

const STAKES = [25, 50, 100, 250, 500, 1000];

export const CeeLoDiceModal: React.FC<CeeLoDiceModalProps> = ({
  dice,
  cash,
  onSetStake,
  onRoll,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onRoll();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onRoll, onClose]);

  const oppAccent = getFactionAccent(dice.opponentFaction);
  const outcomeTone =
    dice.outcome === 'win'
      ? 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10'
      : dice.outcome === 'loss'
      ? 'text-rose-400 border-rose-500/35 bg-rose-500/10'
      : 'text-amber-300 border-amber-500/25 bg-amber-500/8';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#0b0f18] border border-white/15 rounded-xl overflow-hidden shadow-2xl text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#0e1422]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Atlanta Street Cee-Lo · 4-5-6 Rules
            </div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Dices className="w-4 h-4 text-amber-400" />
              Rolling vs. <span style={{ color: oppAccent }}>{dice.opponentName}</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right font-mono-num tabular-nums">
              <div className="text-[10px] uppercase text-zinc-500">Your Cash</div>
              <div className="text-sm font-bold text-emerald-400">${cash.toLocaleString()}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white"
              aria-label="Close Dice Game"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Dice Felt Table */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#0c1a14] border border-emerald-500/20">
            <div className="flex flex-col items-center gap-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Your Roll
              </div>
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((i) => (
                  <DieFace
                    key={i}
                    value={dice.playerDice ? dice.playerDice[i] : null}
                    highlight={dice.outcome === 'win' ? '#34d399' : undefined}
                  />
                ))}
              </div>
              <div className="text-xs font-bold text-white min-h-[1rem] text-center">
                {dice.playerLabel || 'Ready to shoot'}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2.5 border-l border-white/10 pl-4">
              <div
                className="text-[11px] font-bold uppercase tracking-wider truncate max-w-full"
                style={{ color: oppAccent }}
              >
                {dice.opponentName}
              </div>
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((i) => (
                  <DieFace
                    key={i}
                    value={dice.opponentDice ? dice.opponentDice[i] : null}
                    highlight={dice.outcome === 'loss' ? '#f87171' : undefined}
                  />
                ))}
              </div>
              <div className="text-xs font-bold text-zinc-300 min-h-[1rem] text-center">
                {dice.opponentLabel || 'Waiting on pot'}
              </div>
            </div>
          </div>

          {/* Outcome / Rules Callout */}
          <div className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${outcomeTone}`}>
            <span>{dice.statusLine}</span>
            {dice.streak > 1 && (
              <span className="font-mono-num font-black uppercase text-[11px] whitespace-nowrap">
                {dice.streak}× Hot Hand
              </span>
            )}
          </div>

          {/* Stakes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Pot Stake
              </span>
              <span className="text-[11px] text-zinc-500">
                4-5-6 Instant Win · 1-2-3 Instant Loss · Trips Beat Points
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5 font-mono-num tabular-nums">
              {STAKES.map((amt) => {
                const active = dice.stake === amt;
                const affordable = cash >= amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onSetStake(amt)}
                    className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : affordable
                        ? 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/10'
                        : 'bg-white/[0.01] border-white/5 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    ${amt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roll CTA */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 whitespace-nowrap"
            >
              Walk Away
            </button>
            <button
              type="button"
              onClick={onRoll}
              disabled={cash < dice.stake}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-black text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Shoot Dice for ${dice.stake.toLocaleString()} [Space]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
