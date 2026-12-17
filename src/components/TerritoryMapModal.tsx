import { useEffect, useRef } from 'react';
import {
  GANG_ORDER,
  GANGS,
  getFactionAccent,
  getFactionColorHex,
  HudSnapshot,
  SHOP_TYPE_META,
} from '../game/types';

interface TerritoryMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetCustomWaypoint: (x: number, z: number, label: string) => void;
  onClearCustomWaypoint: () => void;
}

const MAP_W = 720;
const MAP_H = 560;
const WORLD_MIN_X = -296;
const WORLD_MAX_X = 296;
const WORLD_MIN_Z = -242;
const WORLD_MAX_Z = 242;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 120;
  const g = parseInt(clean.slice(2, 4), 16) || 120;
  const b = parseInt(clean.slice(4, 6), 16) || 130;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function TerritoryMapModal({
  hud,
  onClose,
  onSetCustomWaypoint,
  onClearCustomWaypoint,
}: TerritoryMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { minimap } = hud;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pad = 22;
    const drawW = MAP_W - pad * 2;
    const drawH = MAP_H - pad * 2;
    const worldW = WORLD_MAX_X - WORLD_MIN_X;
    const worldH = WORLD_MAX_Z - WORLD_MIN_Z;

    const sx = (wx: number) => pad + ((wx - WORLD_MIN_X) / worldW) * drawW;
    const sz = (wz: number) => pad + ((wz - WORLD_MIN_Z) / worldH) * drawH;
    const sw = (w: number) => (w / worldW) * drawW;
    const sh = (h: number) => (h / worldH) * drawH;

    // 1. Deep perimeter background
    ctx.fillStyle = '#0a101b';
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Subtle map grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x += 40) {
      ctx.beginPath();
      ctx.moveTo(sx(x), pad);
      ctx.lineTo(sx(x), MAP_H - pad);
      ctx.stroke();
    }
    for (let z = WORLD_MIN_Z; z <= WORLD_MAX_Z; z += 40) {
      ctx.beginPath();
      ctx.moveTo(pad, sz(z));
      ctx.lineTo(MAP_W - pad, sz(z));
      ctx.stroke();
    }

    // City landmass base
    ctx.fillStyle = '#131722';
    ctx.fillRect(pad, pad, drawW, drawH);

    // 2. Gang Territory Neighborhoods
    for (const zone of minimap.territories) {
      const x = sx(zone.minX);
      const y = sz(zone.minZ);
      const w = sw(zone.maxX - zone.minX);
      const h = sh(zone.maxZ - zone.minZ);
      const colorHex = getFactionColorHex(zone.owner);

      ctx.fillStyle =
        zone.owner === 'neutral'
          ? 'rgba(148, 163, 184, 0.13)'
          : hexToRgba(colorHex, 0.27);
      ctx.fillRect(x, y, w, h);

      if (zone.contested && zone.capturingGang) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.strokeStyle = hexToRgba(GANGS[zone.capturingGang].primaryHex, 0.48);
        ctx.lineWidth = 5;
        for (let d = -h; d < w + h; d += 18) {
          ctx.beginPath();
          ctx.moveTo(x + d, y);
          ctx.lineTo(x + d - h, y + h);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.strokeStyle =
        zone.owner === 'neutral'
          ? 'rgba(203, 213, 225, 0.45)'
          : hexToRgba(colorHex, 0.92);
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    }

    // 3. Sidewalks & Major Road Grid (7x7 expanded grid including outer ring boulevards)
    const mapRoadXs = [-228, -148, -72, 0, 72, 148, 228];
    const mapRoadZs = [-188, -112, -62, 0, 62, 112, 188];
    ctx.fillStyle = '#1b2231';
    for (const rx of mapRoadXs) {
      const rw = (rx === 0 ? 20 : Math.abs(rx) === 72 ? 11 : 14) + 5;
      ctx.fillRect(sx(rx - rw / 2), pad, sw(rw), drawH);
    }
    for (const rz of mapRoadZs) {
      const rh = (rz === 0 ? 16 : Math.abs(rz) === 62 ? 11.6 : 14) + 5;
      ctx.fillRect(pad, sz(rz - rh / 2), drawW, sh(rh));
    }

    ctx.fillStyle = '#252e3f';
    for (const rx of mapRoadXs) {
      const rw = rx === 0 ? 20 : Math.abs(rx) === 72 ? 11 : 14;
      ctx.fillRect(sx(rx - rw / 2), pad, sw(rw), drawH);
    }
    for (const rz of mapRoadZs) {
      const rh = rz === 0 ? 16 : Math.abs(rz) === 62 ? 11.6 : 14;
      ctx.fillRect(pad, sz(rz - rh / 2), drawW, sh(rh));
    }

    // Avenue Centerlines
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx(0), pad);
    ctx.lineTo(sx(0), MAP_H - pad);
    ctx.moveTo(pad, sz(0));
    ctx.lineTo(MAP_W - pad, sz(0));
    ctx.stroke();

    // 4. Buildings with grounded shadows
    for (const b of minimap.buildings) {
      const x = sx(b.x - b.w / 2);
      const y = sz(b.z - b.d / 2);
      const w = sw(b.w);
      const h = sh(b.d);
      ctx.fillStyle = 'rgba(3, 6, 12, 0.48)';
      ctx.fillRect(x + 2, y + 2, w, h);
      ctx.fillStyle = b.gang
        ? hexToRgba(GANGS[b.gang].primaryHex, 0.48)
        : '#353e52';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x, y, w, h);
    }

    // 5. Elevated El-Train Rail Loop & Live Train
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.strokeRect(sx(-72), sz(-112), sw(144), sh(224));
    ctx.restore();

    if (minimap.elTrain) {
      const tx = sx(minimap.elTrain.x);
      const ty = sz(minimap.elTrain.z);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(-minimap.elTrain.yaw);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-3.5, -12, 7, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2.4, -10.5, 4.8, 3.5);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-3.5, -12, 7, 24);
      ctx.restore();
    }

    // 6. Green Train Stations
    for (const st of minimap.trainStations) {
      const px = sx(st.x);
      const py = sz(st.z);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 7. Specialized Commercial Shops (Armory A, Clinic +, Wings W, Liquor L, Bodega $)
    for (const s of minimap.stores) {
      if (s.isHideout) continue;
      const px = sx(s.x);
      const py = sz(s.z);
      const meta = SHOP_TYPE_META[s.shopType];
      ctx.fillStyle = meta.accentHex;
      ctx.beginPath();
      ctx.arc(px, py, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.mapGlyph, px, py + 0.5);
    }

    // 8. Enterable Gang Hideouts
    for (const h of minimap.hideouts) {
      const px = sx(h.x);
      const py = sz(h.z);
      ctx.fillStyle = GANGS[h.gang].primaryHex;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = h.gang === minimap.playerGang ? '#ffffff' : '#090b10';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 9. Active Street Event Zone & Active Hustle Waypoint
    if (minimap.activeEvent) {
      const ev = minimap.activeEvent;
      const ex = sx(ev.x);
      const ey = sz(ev.z);
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(ex, ey, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.fill();
      ctx.restore();
    }

    if (minimap.hustleWaypoint) {
      const wx = sx(minimap.hustleWaypoint.x);
      const wy = sz(minimap.hustleWaypoint.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sx(minimap.playerX), sz(minimap.playerZ));
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(wx, wy);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 9b. Player-Placed Custom Cyan GPS Waypoint Pin
    if (minimap.customWaypoint) {
      const cxp = sx(minimap.customWaypoint.x);
      const czp = sz(minimap.customWaypoint.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.58)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sx(minimap.playerX), sz(minimap.playerZ));
      ctx.lineTo(cxp, czp);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(cxp, czp);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 10. Live Entities
    for (const e of minimap.entities) {
      if (e.faction === 'civilian') continue;
      const px = sx(e.x);
      const py = sz(e.z);
      ctx.fillStyle = getFactionAccent(e.faction);
      ctx.beginPath();
      ctx.arc(px, py, e.faction === 'apd' ? 3.5 : 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 10a. Driveable Urban Cars, Pickups & Box Trucks (with player's parked ride highlighted!)
    for (const av of minimap.ambientVehicles) {
      const ax = sx(av.x);
      const ay = sz(av.z);
      const isBox = av.style === 'box_truck';
      const isPickup = av.style === 'pickup';
      const w = isBox ? 6.6 : isPickup ? 5.6 : 4.8;
      const h = isBox ? 13 : isPickup ? 11.2 : 9.4;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(-av.yaw);
      ctx.fillStyle = av.isPlayerCar
        ? '#facc15'
        : isBox
        ? 'rgba(226, 232, 240, 0.72)'
        : av.parked
        ? 'rgba(148, 163, 184, 0.65)'
        : 'rgba(148, 163, 184, 0.44)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = av.isPlayerCar ? '#ffffff' : '#090b10';
      ctx.lineWidth = av.isPlayerCar ? 1.5 : 0.9;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }

    // 10b. Live Drive-By Vehicles
    for (const v of minimap.vehicles) {
      const vx = sx(v.x);
      const vy = sz(v.z);
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(-v.yaw);
      ctx.fillStyle = GANGS[v.faction].primaryHex;
      ctx.fillRect(-5, -8.5, 10, 17);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-5, -8.5, 10, 17);
      ctx.restore();
    }

    // 10c. Live APD Patrol Cruisers
    for (const pc of minimap.policeCruisers) {
      const px = sx(pc.x);
      const py = sz(pc.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-pc.yaw);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3.8, -6.8, 7.6, 13.6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-3.0, -2.2, 6.0, 4.8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3.2, -1.0, 3.2, 1.8);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, -1.0, 3.2, 1.8);
      ctx.strokeStyle = pc.code3 ? '#60a5fa' : '#090b10';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-3.8, -6.8, 7.6, 13.6);
      ctx.restore();
    }

    // 11. Neighborhood Labels & Takeover Status
    for (const zone of minimap.territories) {
      const cx = sx((zone.minX + zone.maxX) / 2);
      const cy = sz((zone.minZ + zone.maxZ) / 2);
      const ownerLabel =
        zone.owner === 'neutral' ? 'NEUTRAL' : GANGS[zone.owner].shortName;
      const title = zone.name.toUpperCase();

      ctx.font = 'bold 11px sans-serif';
      const titleW = ctx.measureText(title).width;
      const badgeW = Math.max(titleW + 16, 82);
      const badgeH = zone.contested ? 34 : 25;

      ctx.fillStyle = 'rgba(9, 11, 17, 0.88)';
      ctx.fillRect(cx - badgeW / 2, cy - badgeH / 2, badgeW, badgeH);
      ctx.strokeStyle =
        zone.owner === 'neutral'
          ? 'rgba(161, 161, 170, 0.5)'
          : getFactionColorHex(zone.owner);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - badgeW / 2, cy - badgeH / 2, badgeW, badgeH);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, cx, cy - (zone.contested ? 8 : 3.5));

      ctx.font = '600 9px monospace';
      ctx.fillStyle =
        zone.owner === 'neutral'
          ? '#a1a1aa'
          : getFactionAccent(zone.owner);
      ctx.fillText(
        zone.contested && zone.capturingGang
          ? `CONTESTED · ${Math.round(zone.captureProgress)}%`
          : `${ownerLabel} · $${zone.incomePerTick}`,
        cx,
        cy + (zone.contested ? 6 : 6.5)
      );
    }

    // 12. Player Position Arrow
    const plx = sx(minimap.playerX);
    const plz = sz(minimap.playerZ);
    ctx.save();
    ctx.translate(plx, plz);
    ctx.rotate(-minimap.playerYaw);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(6.8, 7.2);
    ctx.lineTo(0, 3.6);
    ctx.lineTo(-6.8, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }, [minimap]);

  const territories = minimap.territories;
  const playerOwnedZones = territories.filter((t) => t.owner === hud.playerGang);
  const playerIncome = playerOwnedZones.reduce((sum, z) => sum + z.incomePerTick, 0);
  const neutralCount = territories.filter((t) => t.owner === 'neutral').length;

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * MAP_W;
    const clickY = ((e.clientY - rect.top) / rect.height) * MAP_H;
    const pad = 22;
    const drawW = MAP_W - pad * 2;
    const drawH = MAP_H - pad * 2;
    const wx = WORLD_MIN_X + ((clickX - pad) / drawW) * (WORLD_MAX_X - WORLD_MIN_X);
    const wz = WORLD_MIN_Z + ((clickY - pad) / drawH) * (WORLD_MAX_Z - WORLD_MIN_Z);
    if (wx < WORLD_MIN_X || wx > WORLD_MAX_X || wz < WORLD_MIN_Z || wz > WORLD_MAX_Z) return;

    // Snap cleanly to nearby Hideout, Shop, or MARTA Station if within 14m
    let label = 'GPS Pin';
    let bestDist = 14;
    let snapX = wx;
    let snapZ = wz;
    for (const h of minimap.hideouts) {
      const d = Math.hypot(h.x - wx, h.z - wz);
      if (d < bestDist) {
        bestDist = d;
        snapX = h.x;
        snapZ = h.z;
        label = h.name;
      }
    }
    for (const s of minimap.stores) {
      const d = Math.hypot(s.x - wx, s.z - wz);
      if (d < bestDist) {
        bestDist = d;
        snapX = s.x;
        snapZ = s.z;
        label = s.name;
      }
    }
    for (const st of minimap.trainStations) {
      const d = Math.hypot(st.x - wx, st.z - wz);
      if (d < bestDist) {
        bestDist = d;
        snapX = st.x;
        snapZ = st.z;
        label = st.name;
      }
    }
    if (label === 'GPS Pin') {
      const zone = territories.find(
        (z) => wx >= z.minX && wx <= z.maxX && wz >= z.minZ && wz <= z.maxZ
      );
      if (zone) label = `${zone.name} Pin`;
    }
    onSetCustomWaypoint(snapX, snapZ, label);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#05070c]/82 backdrop-blur-sm p-4">
      <div className="w-full max-w-6xl hud-glass-strong hud-cut flex flex-col max-h-[92vh] overflow-hidden animate-ui-pop">
        {/* Top Gang Light Hairline */}
        <div
          className="h-[3px] w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${GANGS[hud.playerGang].primaryHex} 0%, ${GANGS[hud.playerGang].accentHex} 55%, transparent 100%)`,
          }}
        />
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 px-6 py-4 bg-[#090c14]/90">
          <div>
            <div className="text-xs font-medium text-zinc-400">
              Atlanta, Georgia · Click anywhere on the map to set a live GPS Waypoint
            </div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white uppercase leading-tight mt-0.5">
              City Territory Map
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {minimap.customWaypoint && (
              <button
                type="button"
                onClick={onClearCustomWaypoint}
                className="px-3 py-2 text-xs font-semibold bg-cyan-500/18 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40 cursor-pointer transition-colors"
              >
                Clear Pin ({minimap.customWaypoint.label})
              </button>
            )}
            <div className="text-right">
              <div className="text-[11px] text-zinc-400">Your Hood Control</div>
              <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                {hud.ownedHoodCount} / {hud.totalHoodCount} Hoods{' '}
                <span className="text-emerald-400">(+${playerIncome} / cycle)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.16] text-white border border-white/16 cursor-pointer transition-colors"
            >
              <span>Close Map</span>
              <span className="ui-keycap">M</span>
            </button>
          </div>
        </div>

        {/* Map Canvas + Right Intel Sidebar */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto ui-scroll">
          <div className="flex-1 flex items-center justify-center bg-[#070a12]/90 p-5">
            <canvas
              ref={canvasRef}
              width={MAP_W}
              height={MAP_H}
              onClick={handleCanvasClick}
              title="Click anywhere to place a live Cyan GPS Waypoint"
              className="w-full max-w-[720px] h-auto border border-white/14 shadow-[0_12px_36px_rgba(0,0,0,0.65)] cursor-crosshair"
            />
          </div>

          <div className="w-full lg:w-[320px] border-t lg:border-t-0 lg:border-l border-white/12 bg-[#0a0e17]/90 p-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-5">
              {/* Active Street Event Callout */}
              {hud.activeEvent && (
                <div className="bg-[#141824] border border-amber-400/45 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase text-amber-300">
                    <span>Active Street Event</span>
                    <span className="font-mono-num">{hud.activeEvent.timeLeft}s</span>
                  </div>
                  <div className="font-display text-base font-bold text-white tracking-wide mt-1">
                    {hud.activeEvent.title}
                  </div>
                  <div className="text-[11px] text-zinc-300 mt-0.5">
                    {hud.activeEvent.subtitle}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono-num">
                    <span className="text-emerald-400 font-semibold">
                      Bounty +${hud.activeEvent.rewardCash}
                    </span>
                    <span style={{ color: GANGS[hud.activeEvent.faction].accentHex }}>
                      {hud.activeEvent.type === 'driveby'
                        ? `Whip ${hud.activeEvent.vehicleHpPct ?? 0}%`
                        : `${hud.activeEvent.remaining}/${hud.activeEvent.total} Left`}
                    </span>
                  </div>
                </div>
              )}

              {/* Map Legend */}
              <div>
                <div className="text-[11px] font-semibold tracking-widest text-zinc-400 uppercase mb-2.5">
                  Map Legend
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 text-xs text-zinc-200">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-pink-500 border-2 border-white shrink-0" />
                    <span>Enterable Hideout (4)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 border border-zinc-900 text-[9px] font-bold text-zinc-950 flex items-center justify-center shrink-0">
                      $
                    </span>
                    <span>Corner Store / Stash (5)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-emerald-950 shrink-0" />
                    <span>El-Train Station (4)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-dashed border-amber-400 shrink-0" />
                    <span>Active Street Event</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 border-t-2 border-dashed border-slate-300 shrink-0" />
                    <span>Elevated Rail Loop</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 h-2.5 bg-slate-900 border border-blue-400 flex overflow-hidden shrink-0">
                      <span className="w-1/2 h-full bg-red-500" />
                      <span className="w-1/2 h-full bg-blue-500" />
                    </span>
                    <span>APD Patrol Cruiser</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-yellow-400 shrink-0" />
                    <span>Your Live Position</span>
                  </div>
                </div>
              </div>

              {/* Gang Turf Control Standings */}
              <div className="border-t border-white/10 pt-4">
                <div className="text-[11px] font-semibold tracking-widest text-zinc-400 uppercase mb-2.5">
                  Neighborhood Control
                </div>
                <div className="flex flex-col gap-2.5">
                  {GANG_ORDER.map((gid) => {
                    const g = GANGS[gid];
                    const owned = territories.filter((t) => t.owner === gid);
                    const pct = (owned.length / Math.max(1, territories.length)) * 100;
                    const isPlayer = gid === hud.playerGang;
                    return (
                      <div key={gid} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-white">
                            <span
                              className="w-2.5 h-2.5 shrink-0"
                              style={{ backgroundColor: g.primaryHex }}
                            />
                            <span>{g.name}</span>
                            {isPlayer && (
                              <span className="text-[10px] text-amber-300 font-semibold">
                                YOU
                              </span>
                            )}
                          </span>
                          <span className="font-mono-num text-zinc-300">
                            {owned.length}/{territories.length}
                          </span>
                        </div>
                        <div className="h-1.5 bg-zinc-800/90 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: g.primaryHex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                    <span>Neutral Districts</span>
                    <span className="font-mono-num text-zinc-300">{neutralCount}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Takeover Mechanics Intel */}
            <div className="border-t border-white/10 pt-3.5 text-[11px] text-zinc-400 leading-relaxed space-y-1">
              <div className="font-semibold text-zinc-200 uppercase tracking-wider text-[10px]">
                Turf Takeover &amp; Street Bounties
              </div>
              <p>
                Drop rivals inside their hood (<strong className="text-zinc-200">+34%</strong> /{' '}
                <strong className="text-amber-300">+46% HS</strong>), press{' '}
                <strong className="text-zinc-200">[T]</strong> to Rep Set, or shut down rival
                Drive-Bys and Creeping Ambushes for up to{' '}
                <strong className="text-emerald-400">+$450</strong> cash bounties.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
