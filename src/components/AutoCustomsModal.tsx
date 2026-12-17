import React from 'react';
import { Banknote, Droplets, Fuel, Gauge, Shield, Wrench, X } from 'lucide-react';
import { AutoCustomsState } from '../game/types';
import { CAR_PAINT_PRESETS, CAR_UNDERGLOW_PRESETS } from '../game/rpSystem';

interface AutoCustomsModalProps {
  customs: AutoCustomsState;
  cash: number;
  dirtyCash: number;
  onApplyPaint: (hex: string, num: number, cost: number) => void;
  onApplyUnderglow: (hex: string | null, num: number | null, cost: number) => void;
  onUpgradeArmor: () => void;
  onUpgradeTurbo: () => void;
  onRepairAndSwapPlates: () => void;
  onRefuel: () => void;
  onLaunderDirtyCash: () => void;
  onClose: () => void;
}

export const AutoCustomsModal: React.FC<AutoCustomsModalProps> = ({
  customs,
  cash,
  dirtyCash,
  onApplyPaint,
  onApplyUnderglow,
  onUpgradeArmor,
  onUpgradeTurbo,
  onRepairAndSwapPlates,
  onRefuel,
  onLaunderDirtyCash,
  onClose,
}) => {
  const isWash = customs.mode === 'car_wash';
  const armorCost = customs.armorLevel === 0 ? 220 : 340;
  const turboCost = customs.turboLevel === 0 ? 260 : 380;
  const cleanAfterWash = Math.floor(dirtyCash * 0.85);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col bg-[#0a0e17] border border-white/15 rounded-xl overflow-hidden shadow-2xl text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#0d1320]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
              {isWash ? 'Zone 6 Suds Car Wash & Front Office' : 'Mechanicsville Auto Customs'}
            </div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              {isWash ? (
                <Droplets className="w-4 h-4 text-sky-400" />
              ) : (
                <Wrench className="w-4 h-4 text-amber-400" />
              )}
              {customs.vehicleName}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right font-mono-num tabular-nums">
              <div className="text-[10px] uppercase text-zinc-500">Clean Cash</div>
              <div className="text-sm font-bold text-emerald-400">${cash.toLocaleString()}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white"
              aria-label="Close Auto Shop"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Vehicle Telemetry Strip */}
        <div className="grid grid-cols-4 gap-2 px-5 py-3 border-b border-white/10 bg-[#0c111d] font-mono-num tabular-nums text-xs">
          <div>
            <div className="text-[10px] uppercase text-zinc-500">Chassis HP</div>
            <div className="font-bold text-white">
              {customs.hp} / {customs.maxHp}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-zinc-500">Fuel Tank</div>
            <div className={`font-bold ${customs.fuel < 25 ? 'text-amber-400' : 'text-sky-400'}`}>
              {customs.fuel}%
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-zinc-500">Armor / Turbo</div>
            <div className="font-bold text-zinc-200">
              Stg {customs.armorLevel} / Stg {customs.turboLevel}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-zinc-500">GA Tag Status</div>
            <div className={`font-bold ${customs.isStolen ? 'text-rose-400' : 'text-emerald-400'}`}>
              {customs.isStolen ? 'HOT / STOLEN' : 'CLEAN PLATE'}
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Car Wash Dirty Cash Laundry */}
          {isWash && (
            <section className="p-4 rounded-xl bg-[#111827] border border-amber-500/30 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Banknote className="w-4 h-4" />
                    Back-Office Cash Laundry
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Run dirty street cash through Car Wash receipts. 15% wash fee — deposits clean money straight into your Bank Stash.
                  </p>
                </div>
                <div className="text-right font-mono-num tabular-nums shrink-0">
                  <div className="text-[10px] uppercase text-zinc-500">Dirty Bills</div>
                  <div className="text-base font-black text-amber-400">${dirtyCash.toLocaleString()}</div>
                </div>
              </div>
              <button
                type="button"
                disabled={dirtyCash <= 0}
                onClick={onLaunderDirtyCash}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-950 font-black text-xs uppercase tracking-wider transition-colors"
              >
                {dirtyCash > 0
                  ? `Wash $${dirtyCash.toLocaleString()} → Deposit $${cleanAfterWash.toLocaleString()} Clean`
                  : 'No Dirty Cash to Wash'}
              </button>
            </section>
          )}

          {/* Quick Service Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onRepairAndSwapPlates}
              disabled={cash < 90}
              className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 border border-white/12 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-bold text-white">
                  {isWash ? 'Full Foam Detail & Plate Swap' : 'Full Repair & Fresh GA Plates'}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  100% HP, clears Hot/Stolen status & cools APD heat
                </div>
              </div>
              <span className="text-xs font-black font-mono-num text-emerald-400 whitespace-nowrap">
                $90
              </span>
            </button>

            <button
              type="button"
              onClick={onRefuel}
              disabled={customs.fuel >= 99 || cash < 30}
              className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 border border-white/12 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Fuel className="w-3.5 h-3.5 text-sky-400" />
                  Fill Premium Fuel Tank
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  Tops tank back to 100% fuel
                </div>
              </div>
              <span className="text-xs font-black font-mono-num text-sky-400 whitespace-nowrap">
                $30
              </span>
            </button>
          </div>

          {/* Performance Upgrades (Available in Garage) */}
          {!isWash && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                Performance & Armor Builds
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onUpgradeArmor}
                  disabled={customs.armorLevel >= 2 || cash < armorCost}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-40 border border-white/12 text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-sky-400" />
                      Armored Chassis ({customs.armorLevel}/2)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      +120 Max Vehicle HP & reinforced quarter panels
                    </div>
                  </div>
                  <span className="text-xs font-black font-mono-num text-amber-400 whitespace-nowrap">
                    {customs.armorLevel >= 2 ? 'MAX' : `$${armorCost}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onUpgradeTurbo}
                  disabled={customs.turboLevel >= 2 || cash < turboCost}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-40 border border-white/12 text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-rose-400" />
                      Twin-Turbo Tune ({customs.turboLevel}/2)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Higher top speed & faster street acceleration
                    </div>
                  </div>
                  <span className="text-xs font-black font-mono-num text-amber-400 whitespace-nowrap">
                    {customs.turboLevel >= 2 ? 'MAX' : `$${turboCost}`}
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* Live 3D Matte Paint */}
          {!isWash && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                Live 3D Body Paint
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CAR_PAINT_PRESETS.map((p) => {
                  const active = customs.paintHex.toLowerCase() === p.hex.toLowerCase();
                  return (
                    <button
                      key={p.name}
                      type="button"
                      disabled={active || cash < p.cost}
                      onClick={() => onApplyPaint(p.hex, p.num, p.cost)}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-white/12 border-white/40'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] disabled:opacity-40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span className="text-[11px] font-bold text-white truncate">{p.name}</span>
                      </div>
                      <div className="text-[10px] font-mono-num text-amber-400">
                        {active ? 'APPLIED' : `$${p.cost}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Live 3D Underglow */}
          {!isWash && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-300 mb-2.5">
                Live 3D Underglow Kit
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CAR_UNDERGLOW_PRESETS.map((u) => {
                  const active = (customs.underglowHex ?? null) === u.hex;
                  return (
                    <button
                      key={u.name}
                      type="button"
                      disabled={active || cash < u.cost}
                      onClick={() => onApplyUnderglow(u.hex, u.num, u.cost)}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-white/12 border-white/40'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] disabled:opacity-40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: u.hex ?? '#18181b' }}
                        />
                        <span className="text-[11px] font-bold text-white truncate">{u.name}</span>
                      </div>
                      <div className="text-[10px] font-mono-num text-sky-400">
                        {active ? 'ACTIVE' : u.cost === 0 ? 'FREE' : `$${u.cost}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
