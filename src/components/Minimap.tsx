import { useEffect, useRef } from 'react';
import {
  GANGS,
  getFactionAccent,
  getFactionColorHex,
  MinimapData,
  SHOP_TYPE_META,
} from '../game/types';

export type MinimapMode = 'compact' | 'wide' | 'expanded';

interface MinimapProps {
  data: MinimapData;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  mode: MinimapMode;
  onCycleMode?: () => void;
  onOpenMap?: () => void;
}

const ROAD_XS = [-228, -148, -72, 0, 72, 148, 228];
const ROAD_ZS = [-188, -112, -62, 0, 62, 112, 188];

const MODE_CONFIG: Record<
  MinimapMode,
  { width: number; height: number; viewRadius: number; label: string }
> = {
  compact: { width: 248, height: 148, viewRadius: 94, label: '1x' },
  wide: { width: 248, height: 148, viewRadius: 158, label: 'Wide' },
  expanded: { width: 340, height: 204, viewRadius: 138, label: 'Large' },
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 120;
  const g = parseInt(clean.slice(2, 4), 16) || 120;
  const b = parseInt(clean.slice(4, 6), 16) || 130;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function nearestVal(v: number, arr: number[]): number {
  let best = arr[0];
  let bestDist = Math.abs(v - best);
  for (let i = 1; i < arr.length; i++) {
    const d = Math.abs(v - arr[i]);
    if (d < bestDist) {
      bestDist = d;
      best = arr[i];
    }
  }
  return best;
}

/**
 * Computes a clean Manhattan street-grid GPS route between two world coordinates
 * following the city's actual avenues (ROAD_XS & ROAD_ZS).
 */
function computeStreetRoute(
  sx: number,
  sz: number,
  tx: number,
  tz: number
): { x: number; z: number }[] {
  const directDist = Math.hypot(tx - sx, tz - sz);
  if (directDist < 22) {
    return [
      { x: sx, z: sz },
      { x: tx, z: tz },
    ];
  }

  const sRoadX = nearestVal(sx, ROAD_XS);
  const sRoadZ = nearestVal(sz, ROAD_ZS);
  const tRoadX = nearestVal(tx, ROAD_XS);
  const tRoadZ = nearestVal(tz, ROAD_ZS);

  // Candidate A: enter nearest X avenue -> cross on target Z -> target
  const candA = [
    { x: sx, z: sz },
    { x: sRoadX, z: sz },
    { x: sRoadX, z: tRoadZ },
    { x: tx, z: tRoadZ },
    { x: tx, z: tz },
  ];

  // Candidate B: enter nearest Z street -> travel to target X avenue -> target
  const candB = [
    { x: sx, z: sz },
    { x: sx, z: sRoadZ },
    { x: tRoadX, z: sRoadZ },
    { x: tRoadX, z: tz },
    { x: tx, z: tz },
  ];

  const pathLen = (pts: { x: number; z: number }[]) => {
    let sum = 0;
    for (let i = 1; i < pts.length; i++) {
      sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    }
    return sum;
  };

  const chosen = pathLen(candA) <= pathLen(candB) ? candA : candB;

  // Deduplicate near-identical consecutive points
  const clean: { x: number; z: number }[] = [chosen[0]];
  for (let i = 1; i < chosen.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(chosen[i].x - prev.x, chosen[i].z - prev.z) > 2.5) {
      clean.push(chosen[i]);
    }
  }
  return clean;
}

/**
 * Projects a screen-space direction vector (dx, dy) from (cx, cy) onto an inset rectangle
 * so off-radar objectives and the North compass badge smoothly hug the radar rim.
 */
function clampToRadarEdge(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  mapW: number,
  mapH: number,
  padX: number,
  padY: number
): { x: number; y: number; clamped: boolean } {
  const minX = padX;
  const maxX = mapW - padX;
  const minY = padY;
  const maxY = mapH - padY;

  const px = cx + dx;
  const py = cy + dy;
  if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
    return { x: px, y: py, clamped: false };
  }

  let t = 1;
  if (dx > 0.0001) t = Math.min(t, (maxX - cx) / dx);
  else if (dx < -0.0001) t = Math.min(t, (minX - cx) / dx);

  if (dy > 0.0001) t = Math.min(t, (maxY - cy) / dy);
  else if (dy < -0.0001) t = Math.min(t, (minY - cy) / dy);

  t = Math.max(0, t);
  return { x: cx + dx * t, y: cy + dy * t, clamped: true };
}

function drawHouseGlyph(
  ctx: CanvasRenderingContext2D,
  fill: string,
  stroke: string,
  size: number
) {
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, -size * 0.12);
  ctx.lineTo(size * 0.72, -size * 0.12);
  ctx.lineTo(size * 0.72, size * 0.85);
  ctx.lineTo(-size * 0.72, size * 0.85);
  ctx.lineTo(-size * 0.72, -size * 0.12);
  ctx.lineTo(-size, -size * 0.12);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

export function Minimap({
  data,
  health,
  maxHealth,
  armor,
  maxArmor,
  stamina,
  maxStamina,
  hunger,
  thirst,
  mode,
  onCycleMode,
  onOpenMap,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<MinimapData>(data);
  const modeRef = useRef<MinimapMode>(mode);
  dataRef.current = data;
  modeRef.current = mode;

  const cfg = MODE_CONFIG[mode];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const renderRadar = (now: number) => {
      rafId = window.requestAnimationFrame(renderRadar);
      // Smooth ~30fps radar refresh (crisp animations without burning CPU)
      if (now - lastDraw < 32) return;
      lastDraw = now;

      const d = dataRef.current;
      const curCfg = MODE_CONFIG[modeRef.current];
      const mapW = curCfg.width;
      const mapH = curCfg.height;
      const dpr = Math.min(window.devicePixelRatio || 2, 2);

      const targetPixelW = Math.round(mapW * dpr);
      const targetPixelH = Math.round(mapH * dpr);
      if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
        canvas.width = targetPixelW;
        canvas.height = targetPixelH;
      }

      const t = now * 0.001;
      const cx = mapW * 0.5;
      const cy = mapH * 0.58;
      const scale = (mapW * 0.5) / curCfg.viewRadius;
      const cullPad = Math.max(mapW, mapH) * 0.95;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, mapW, mapH);
      ctx.save();

      // 1. Tactical Satellite Obsidian Base
      ctx.fillStyle = '#0c1018';
      ctx.fillRect(0, 0, mapW, mapH);

      // Transform into player-centered, heading-up world space
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(d.playerYaw);

      const toLocal = (wx: number, wz: number) => ({
        x: (wx - d.playerX) * scale,
        y: (wz - d.playerZ) * scale,
      });

      // 2. City Landmass Footprint & Subtle Architectural Parcel Grid (1.6x Expanded City)
      const landTL = toLocal(-294, -240);
      ctx.fillStyle = '#131924';
      ctx.fillRect(landTL.x, landTL.y, 588 * scale, 480 * scale);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let gx = -276; gx <= 276; gx += 24) {
        const a = toLocal(gx, -240);
        const b = toLocal(gx, 240);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      for (let gz = -224; gz <= 224; gz += 24) {
        const a = toLocal(-294, gz);
        const b = toLocal(294, gz);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();

      // 3. Gang Territory Zones (with Contested Diagonal Hatching)
      for (const zone of d.territories) {
        const tl = toLocal(zone.minX, zone.minZ);
        const w = (zone.maxX - zone.minX) * scale;
        const h = (zone.maxZ - zone.minZ) * scale;
        const colorHex = getFactionColorHex(zone.owner);

        ctx.fillStyle =
          zone.owner === 'neutral'
            ? 'rgba(113, 113, 122, 0.09)'
            : hexToRgba(colorHex, 0.18);
        ctx.fillRect(tl.x, tl.y, w, h);

        // Animated diagonal stripes when territory is contested
        if (zone.contested && zone.capturingGang) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(tl.x, tl.y, w, h);
          ctx.clip();
          ctx.strokeStyle = hexToRgba(
            GANGS[zone.capturingGang].primaryHex,
            0.34 + 0.14 * Math.sin(t * 5)
          );
          ctx.lineWidth = 3.2;
          const step = 10;
          const drift = ((t * 10) % step);
          for (let diag = -h - step; diag < w + h + step; diag += step) {
            ctx.beginPath();
            ctx.moveTo(tl.x + diag + drift, tl.y);
            ctx.lineTo(tl.x + diag - h + drift, tl.y + h);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.strokeStyle =
          zone.owner === 'neutral'
            ? 'rgba(161, 161, 170, 0.24)'
            : hexToRgba(colorHex, 0.72);
        ctx.lineWidth = 1.15;
        ctx.strokeRect(tl.x + 0.5, tl.y + 0.5, w - 1, h - 1);
      }

      // 4. Sidewalks / Concrete Curbs Framing Every Street
      ctx.fillStyle = '#1d2534';
      for (const rx of ROAD_XS) {
        const sw = (rx === 0 ? 20 : Math.abs(rx) === 72 ? 11 : 14) + 5.5;
        const top = toLocal(rx - sw / 2, -240);
        ctx.fillRect(top.x, top.y, sw * scale, 480 * scale);
      }
      for (const rz of ROAD_ZS) {
        const sh = (rz === 0 ? 16 : Math.abs(rz) === 62 ? 11.6 : 14) + 5.5;
        const left = toLocal(-294, rz - sh / 2);
        ctx.fillRect(left.x, left.y, 588 * scale, sh * scale);
      }

      // 5. Asphalt Roadbeds & Boulevards
      ctx.fillStyle = '#283142';
      for (const rx of ROAD_XS) {
        const rw = rx === 0 ? 20 : Math.abs(rx) === 72 ? 11 : 14;
        const top = toLocal(rx - rw / 2, -240);
        ctx.fillRect(top.x, top.y, rw * scale, 480 * scale);
      }
      for (const rz of ROAD_ZS) {
        const rh = rz === 0 ? 16 : Math.abs(rz) === 62 ? 11.6 : 14;
        const left = toLocal(-294, rz - rh / 2);
        ctx.fillRect(left.x, left.y, 588 * scale, rh * scale);
      }

      // Subtle dashed lane dividers on secondary & outer ring streets
      ctx.save();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.18)';
      ctx.lineWidth = 0.75;
      ctx.setLineDash([3.5, 4]);
      for (const rx of [-228, -148, -72, 72, 148, 228]) {
        const a = toLocal(rx, -240);
        const b = toLocal(rx, 240);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (const rz of [-188, -112, -62, 62, 112, 188]) {
        const a = toLocal(-294, rz);
        const b = toLocal(294, rz);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // Double yellow centerlines on main boulevards (Peachtree X=0 & MLK Z=0)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
      ctx.lineWidth = 0.75;
      const dblOff = Math.max(0.65, 0.7 * scale);
      ctx.beginPath();
      const n0 = toLocal(0, -240);
      const s0 = toLocal(0, 240);
      ctx.moveTo(n0.x - dblOff, n0.y);
      ctx.lineTo(s0.x - dblOff, s0.y);
      ctx.moveTo(n0.x + dblOff, n0.y);
      ctx.lineTo(s0.x + dblOff, s0.y);
      const w0 = toLocal(-294, 0);
      const e0 = toLocal(294, 0);
      ctx.moveTo(w0.x, w0.y - dblOff);
      ctx.lineTo(e0.x, e0.y - dblOff);
      ctx.moveTo(w0.x, w0.y + dblOff);
      ctx.lineTo(e0.x, e0.y + dblOff);
      ctx.stroke();

      // Crisp intersection crosswalk bars (visible at compact/expanded scales)
      if (scale >= 0.85) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
        for (const ix of ROAD_XS) {
          for (const iz of ROAD_ZS) {
            const p = toLocal(ix, iz);
            if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
            const halfW = ((ix === 0 ? 18 : 14) * 0.5) * scale;
            const halfH = ((iz === 0 ? 18 : 14) * 0.5) * scale;
            const stripeThick = Math.max(1.1, 1.3 * scale);
            const stripeLen = Math.max(2.2, 2.8 * scale);
            // North & South crosswalks
            for (let s = -2; s <= 2; s++) {
              const ox = s * (halfW * 0.36);
              ctx.fillRect(p.x + ox - stripeThick * 0.5, p.y - halfH - stripeLen, stripeThick, stripeLen);
              ctx.fillRect(p.x + ox - stripeThick * 0.5, p.y + halfH, stripeThick, stripeLen);
            }
            // West & East crosswalks
            for (let s = -2; s <= 2; s++) {
              const oy = s * (halfH * 0.36);
              ctx.fillRect(p.x - halfW - stripeLen, p.y + oy - stripeThick * 0.5, stripeLen, stripeThick);
              ctx.fillRect(p.x + halfW, p.y + oy - stripeThick * 0.5, stripeLen, stripeThick);
            }
          }
        }
      }

      // 6. 3D-Extruded Building Footprints with Depth Drop Shadows & Rooftop Bevel
      const shadowOff = Math.max(1.4, 1.7 * scale);
      for (const b of d.buildings) {
        const p = toLocal(b.x - b.w / 2, b.z - b.d / 2);
        const bw = b.w * scale;
        const bd = b.d * scale;
        if (
          p.x + bw < -cullPad ||
          p.x > cullPad ||
          p.y + bd < -cullPad ||
          p.y > cullPad
        ) {
          continue;
        }
        // Grounded building shadow
        ctx.fillStyle = 'rgba(3, 6, 12, 0.55)';
        ctx.fillRect(p.x + shadowOff, p.y + shadowOff, bw, bd);

        // Rooftop footprint
        ctx.fillStyle = b.gang
          ? hexToRgba(GANGS[b.gang].primaryHex, 0.44)
          : '#313b4f';
        ctx.fillRect(p.x, p.y, bw, bd);

        // Inner roof inset highlight for AAA architectural depth
        if (bw > 7 && bd > 7) {
          ctx.fillStyle = b.gang
            ? hexToRgba(GANGS[b.gang].accentHex, 0.16)
            : 'rgba(148, 163, 184, 0.09)';
          ctx.fillRect(p.x + 1.5, p.y + 1.5, bw - 3, bd - 3);
        }

        ctx.strokeStyle = b.gang
          ? hexToRgba(GANGS[b.gang].accentHex, 0.52)
          : 'rgba(203, 213, 225, 0.14)';
        ctx.lineWidth = 0.65;
        ctx.strokeRect(p.x, p.y, bw, bd);
      }

      // 7. Elevated MARTA / El-Train Steel Viaduct & Live Train
      const elTL = toLocal(-72, -112);
      const elW = 144 * scale;
      const elH = 224 * scale;
      ctx.save();
      // Viaduct deck bed
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = Math.max(3.2, 3.8 * scale);
      ctx.strokeRect(elTL.x, elTL.y, elW, elH);
      // Metallic rail ties
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3.5, 3]);
      ctx.strokeRect(elTL.x, elTL.y, elW, elH);
      ctx.restore();

      // Green El-Train Stations
      for (const st of d.trainStations) {
        const p = toLocal(st.x, st.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-d.playerYaw);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M', 0, 0.4);
        ctx.restore();
      }

      // Live Moving Elevated Train
      if (d.elTrain) {
        const tp = toLocal(d.elTrain.x, d.elTrain.z);
        if (Math.abs(tp.x) <= cullPad && Math.abs(tp.y) <= cullPad) {
          ctx.save();
          ctx.translate(tp.x, tp.y);
          ctx.rotate(-d.elTrain.yaw);
          const carLen = Math.max(12, 16 * scale);
          const carW = Math.max(3, 3.2 * scale);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-carW / 2, -carLen / 2, carW, carLen);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-carW / 2 + 0.6, -carLen / 2 + 1, carW - 1.2, 2.4);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 0.85;
          ctx.strokeRect(-carW / 2, -carLen / 2, carW, carLen);
          ctx.restore();
        }
      }

      // 8. Road-Snapped GPS Route Line (Custom Pin Cyan, Hustle Gold, or Street Event Amber)
      const gpsTarget = d.customWaypoint
        ? {
            x: d.customWaypoint.x,
            z: d.customWaypoint.z,
            color: '#22d3ee',
            glow: 'rgba(34, 211, 238, 0.28)',
          }
        : d.hustleWaypoint
          ? {
              x: d.hustleWaypoint.x,
              z: d.hustleWaypoint.z,
              color: '#facc15',
              glow: 'rgba(250, 204, 21, 0.28)',
            }
          : d.activeEvent
            ? {
                x: d.activeEvent.x,
                z: d.activeEvent.z,
                color: '#fb923c',
                glow: 'rgba(251, 146, 60, 0.28)',
              }
            : null;

      if (gpsTarget) {
        const route = computeStreetRoute(d.playerX, d.playerZ, gpsTarget.x, gpsTarget.z);
        if (route.length >= 2) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';

          // Soft outer glow halo
          ctx.beginPath();
          route.forEach((pt, idx) => {
            const lp = toLocal(pt.x, pt.z);
            if (idx === 0) ctx.moveTo(lp.x, lp.y);
            else ctx.lineTo(lp.x, lp.y);
          });
          ctx.strokeStyle = gpsTarget.glow;
          ctx.lineWidth = 5.2;
          ctx.stroke();

          // Dark crisp road-route casing
          ctx.strokeStyle = 'rgba(9, 11, 16, 0.85)';
          ctx.lineWidth = 3.2;
          ctx.stroke();

          // Primary glowing GPS path
          ctx.strokeStyle = gpsTarget.color;
          ctx.lineWidth = 1.9;
          ctx.stroke();

          // Animated marching direction ticks along GPS path
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([2.5, 7.5]);
          ctx.lineDashOffset = -(t * 18);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 9. Enterable Gang Hideouts (House Icons)
      for (const h of d.hideouts) {
        const p = toLocal(h.x, h.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        const isOwn = h.gang === d.playerGang;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-d.playerYaw);
        drawHouseGlyph(
          ctx,
          GANGS[h.gang].primaryHex,
          isOwn ? '#ffffff' : '#090b10',
          isOwn ? 6.2 : 5.4
        );
        ctx.restore();
      }

      // 10. Specialized Commercial Shops (Rounded Tactical Badges)
      for (const s of d.stores) {
        if (s.isHideout) continue;
        const p = toLocal(s.x, s.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        const meta = SHOP_TYPE_META[s.shopType];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-d.playerYaw);

        // Dark outer backing for contrast on any turf color
        ctx.fillStyle = '#090c12';
        ctx.beginPath();
        ctx.roundRect(-6, -6, 12, 12, 2.5);
        ctx.fill();

        ctx.fillStyle = meta.accentHex;
        ctx.beginPath();
        ctx.roundRect(-4.8, -4.8, 9.6, 9.6, 1.8);
        ctx.fill();

        ctx.fillStyle = '#090b10';
        ctx.font = '800 7.8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.mapGlyph, 0, 0.5);
        ctx.restore();
      }

      // 11. Active Street Event Pulsing Tactical Zone
      if (d.activeEvent) {
        const ev = d.activeEvent;
        const p = toLocal(ev.x, ev.z);
        const evColor = GANGS[ev.faction].accentHex;
        const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
        const baseR = ev.type === 'driveby' ? 11 : 15;
        ctx.save();
        ctx.fillStyle = hexToRgba(GANGS[ev.faction].primaryHex, 0.14 + pulse * 0.1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, baseR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = evColor;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, baseR + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 12. Active Hustle Waypoint Beacon
      if (d.hustleWaypoint) {
        const wp = d.hustleWaypoint;
        const p = toLocal(wp.x, wp.z);
        if (Math.abs(p.x) <= cullPad && Math.abs(p.y) <= cullPad) {
          const pulseR = 6 + ((t * 14) % 10);
          const pulseAlpha = Math.max(0, 1 - (pulseR - 6) / 10);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulseAlpha * 0.7})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-d.playerYaw);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(5.5, 0);
          ctx.lineTo(0, 6);
          ctx.lineTo(-5.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 12b. Player-Placed Custom Cyan GPS Waypoint Pin
      if (d.customWaypoint) {
        const cwp = d.customWaypoint;
        const p = toLocal(cwp.x, cwp.z);
        if (Math.abs(p.x) <= cullPad && Math.abs(p.y) <= cullPad) {
          const pulseR = 5.5 + ((t * 14) % 9);
          const pulseAlpha = Math.max(0, 1 - (pulseR - 5.5) / 9);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.strokeStyle = `rgba(34, 211, 238, ${pulseAlpha * 0.78})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-d.playerYaw);
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(5.5, 0);
          ctx.lineTo(0, 6);
          ctx.lineTo(-5.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 13. Driveable Urban Cars, Pickups & Box Trucks (Distinct Proportions + Highlighted Player Ride!)
      for (const av of d.ambientVehicles) {
        const p = toLocal(av.x, av.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        const isBox = av.style === 'box_truck';
        const isPickup = av.style === 'pickup';
        const isApd = av.style === 'apd_cruiser';
        const w = isBox ? 4.8 : isPickup ? 4.2 : 3.6;
        const h = isBox ? 9.4 : isPickup ? 8.2 : 6.8;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-av.yaw);
        ctx.fillStyle = av.isPlayerCar
          ? 'rgba(250, 204, 21, 0.85)'
          : isApd
          ? 'rgba(59, 130, 246, 0.65)'
          : isBox
          ? 'rgba(226, 232, 240, 0.62)'
          : av.parked
          ? 'rgba(148, 163, 184, 0.56)'
          : 'rgba(148, 163, 184, 0.38)';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        if (isPickup) {
          // Dark open truck bed detail on rear half
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(-w * 0.36, 0.4, w * 0.72, h * 0.42);
        }
        ctx.strokeStyle = av.isPlayerCar ? '#ffffff' : 'rgba(9, 11, 16, 0.75)';
        ctx.lineWidth = av.isPlayerCar ? 1.15 : 0.7;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }

      // 13b. Live APD Patrol Cruisers (Black/White Body + Code 3 Flashing Red/Blue Lightbar!)
      const cruiserFlashBlue = Math.floor(t * 7.5) % 2 === 0;
      for (const pc of d.policeCruisers) {
        const p = toLocal(pc.x, pc.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        if (pc.code3) {
          const ringPhase = (t * 2.4) % 1;
          ctx.strokeStyle = cruiserFlashBlue
            ? `rgba(59, 130, 246, ${(1 - ringPhase) * 0.78})`
            : `rgba(239, 68, 68, ${(1 - ringPhase) * 0.78})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(0, 0, 4.5 + ringPhase * 7.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(-pc.yaw);
        // Dark patrol body with white roof cab
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2.4, -4.6, 4.8, 9.2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-2.0, -1.6, 4.0, 3.6);
        // Roof lightbar (red left, blue right)
        ctx.fillStyle = pc.code3 ? (cruiserFlashBlue ? '#ef4444' : '#ffffff') : '#ef4444';
        ctx.fillRect(-2.1, -0.8, 2.1, 1.3);
        ctx.fillStyle = pc.code3 ? (cruiserFlashBlue ? '#ffffff' : '#3b82f6') : '#3b82f6';
        ctx.fillRect(0, -0.8, 2.1, 1.3);
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-2.4, -4.6, 4.8, 9.2);
        ctx.restore();
      }

      // 14. APD Police Officer Vision Cones (Tactical Stealth Awareness!)
      const copFlashBlue = Math.floor(t * 5) % 2 === 0;
      for (const e of d.entities) {
        if (e.faction !== 'apd' || e.yaw === undefined) continue;
        const p = toLocal(e.x, e.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        const coneLen = (d.wantedLevel > 0 ? 30 : 20) * scale;
        const coneHalfAngle = d.wantedLevel > 0 ? 0.44 : 0.36;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-e.yaw);
        const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coneLen);
        if (d.wantedLevel > 0) {
          coneGrad.addColorStop(
            0,
            copFlashBlue ? 'rgba(59, 130, 246, 0.36)' : 'rgba(239, 68, 68, 0.34)'
          );
          coneGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
        } else {
          coneGrad.addColorStop(0, 'rgba(96, 165, 250, 0.2)');
          coneGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
        }
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, coneLen, -Math.PI / 2 - coneHalfAngle, -Math.PI / 2 + coneHalfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 15. NPC, Civilian, Crew & APD Blips + Live Gunfire Acoustic Pings
      for (const e of d.entities) {
        const p = toLocal(e.x, e.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;

        if (e.faction === 'civilian') {
          ctx.fillStyle = 'rgba(203, 213, 225, 0.36)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const isAlly = e.faction === d.playerGang;
        const isApd = e.faction === 'apd';
        const color = getFactionAccent(e.faction);

        // Animated gunfire acoustic shockwave ring
        if (e.firing) {
          const pingPhase = (t * 2.6 + (e.x + e.z) * 0.05) % 1;
          const pingR = 3.5 + pingPhase * 9;
          ctx.strokeStyle = isAlly
            ? `rgba(255, 255, 255, ${(1 - pingPhase) * 0.75})`
            : `rgba(250, 204, 21, ${(1 - pingPhase) * 0.92})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pingR, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (isApd) {
          // Iconic flashing blue/red split police blip when wanted
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle =
            d.wantedLevel > 0
              ? copFlashBlue
                ? '#3b82f6'
                : '#ef4444'
              : '#60a5fa';
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          // Crisp white center dot for instant recognition
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.0, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.followingPlayer) {
          // Rallied crew member: crisp white halo ring + gang core
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = GANGS[d.playerGang].primaryHex;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, isAlly ? 2.9 : 3.1, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = isAlly ? 'rgba(255,255,255,0.75)' : '#090b10';
          ctx.lineWidth = isAlly ? 0.9 : 1.05;
          ctx.stroke();
        }
      }

      // 16. Hostile Drive-By Vehicles
      for (const v of d.vehicles) {
        const p = toLocal(v.x, v.z);
        if (Math.abs(p.x) > cullPad || Math.abs(p.y) > cullPad) continue;
        ctx.save();
        ctx.translate(p.x, p.y);

        // Pulsing threat alert ring around drive-by car
        const carPulse = (t * 2.2) % 1;
        ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - carPulse) * 0.85})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + carPulse * 8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-v.yaw);
        ctx.fillStyle = GANGS[v.faction].primaryHex;
        ctx.beginPath();
        ctx.roundRect(-3.6, -6.4, 7.2, 12.8, 1.6);
        ctx.fill();
        // Windshield highlight
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(-2.3, -3.6, 4.6, 2.1);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // 17. Overhead APD Patrol Chopper
      if (d.helicopter) {
        const hp = toLocal(d.helicopter.x, d.helicopter.z);
        if (Math.abs(hp.x) <= cullPad && Math.abs(hp.y) <= cullPad) {
          ctx.save();
          ctx.translate(hp.x, hp.y);
          ctx.rotate(-d.helicopter.yaw + Math.PI);
          // Fuselage
          ctx.fillStyle = d.wantedLevel > 0 ? '#f8fafc' : 'rgba(226, 232, 240, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, -1, 2.5, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-0.8, 2.5, 1.6, 4.5);
          ctx.fillRect(-2.6, 6.2, 5.2, 1.1);
          // Spinning main rotor cross
          ctx.rotate(t * 14);
          ctx.strokeStyle =
            d.wantedLevel > 0
              ? copFlashBlue
                ? 'rgba(96, 165, 250, 0.92)'
                : 'rgba(248, 113, 113, 0.92)'
              : 'rgba(248, 250, 252, 0.65)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(-6.5, 0);
          ctx.lineTo(6.5, 0);
          ctx.moveTo(0, -6.5);
          ctx.lineTo(0, 6.5);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore(); // exit world-rotated space

      // 18. Player FOV Sightline Cone (Narrows cleanly when ADS)
      ctx.save();
      ctx.translate(cx, cy);
      const fovLen = d.isAds ? 46 : 36;
      const fovHalf = d.isAds ? 0.24 : 0.48;
      const fovGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, fovLen);
      fovGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      fovGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
      fovGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fovGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, fovLen, -Math.PI / 2 - fovHalf, -Math.PI / 2 + fovHalf);
      ctx.closePath();
      ctx.fill();

      // Player Center Directional Chevron (Always pointing UP)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -7.2);
      ctx.lineTo(5.2, 5.4);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-5.2, 5.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.restore();

      // 19. Edge-Clamped Perimeter Indicators (Off-Radar Objectives + Own HQ)
      const worldToScreenDelta = (wx: number, wz: number) => {
        const dx = (wx - d.playerX) * scale;
        const dz = (wz - d.playerZ) * scale;
        const cos = Math.cos(d.playerYaw);
        const sin = Math.sin(d.playerYaw);
        return {
          sx: dx * cos - dz * sin,
          sy: dx * sin + dz * cos,
        };
      };

      // Edge-clamped Player Gang HQ indicator when far away
      const ownHq = d.hideouts.find((h) => h.gang === d.playerGang);
      if (ownHq) {
        const delta = worldToScreenDelta(ownHq.x, ownHq.z);
        const edge = clampToRadarEdge(cx, cy, delta.sx, delta.sy, mapW, mapH, 10, 10);
        if (edge.clamped) {
          ctx.save();
          ctx.translate(edge.x, edge.y);
          drawHouseGlyph(ctx, GANGS[d.playerGang].primaryHex, '#ffffff', 4.6);
          ctx.restore();
        }
      }

      // Edge-clamped Active Street Event indicator
      if (d.activeEvent) {
        const delta = worldToScreenDelta(d.activeEvent.x, d.activeEvent.z);
        const edge = clampToRadarEdge(cx, cy, delta.sx, delta.sy, mapW, mapH, 10, 10);
        if (edge.clamped) {
          const ang = Math.atan2(delta.sy, delta.sx);
          ctx.save();
          ctx.translate(edge.x, edge.y);
          ctx.rotate(ang);
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-3.5, -4);
          ctx.lineTo(-1.8, 0);
          ctx.lineTo(-3.5, 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Edge-clamped Hustle Waypoint indicator
      if (d.hustleWaypoint) {
        const delta = worldToScreenDelta(d.hustleWaypoint.x, d.hustleWaypoint.z);
        const edge = clampToRadarEdge(cx, cy, delta.sx, delta.sy, mapW, mapH, 10, 10);
        if (edge.clamped) {
          const ang = Math.atan2(delta.sy, delta.sx);
          ctx.save();
          ctx.translate(edge.x, edge.y);
          ctx.rotate(ang);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-3.8, -4.3);
          ctx.lineTo(-1.8, 0);
          ctx.lineTo(-3.8, 4.3);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.15;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Edge-clamped Custom Cyan GPS Waypoint indicator
      if (d.customWaypoint) {
        const delta = worldToScreenDelta(d.customWaypoint.x, d.customWaypoint.z);
        const edge = clampToRadarEdge(cx, cy, delta.sx, delta.sy, mapW, mapH, 10, 10);
        if (edge.clamped) {
          const ang = Math.atan2(delta.sy, delta.sx);
          ctx.save();
          ctx.translate(edge.x, edge.y);
          ctx.rotate(ang);
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-3.8, -4.3);
          ctx.lineTo(-1.8, 0);
          ctx.lineTo(-3.8, 4.3);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.15;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 20. Classic GTA-V Rotating True-North Rim Badge ("N")
      const northDirX = Math.sin(d.playerYaw) * 999;
      const northDirY = -Math.cos(d.playerYaw) * 999;
      const northPos = clampToRadarEdge(cx, cy, northDirX, northDirY, mapW, mapH, 9.5, 9.5);
      ctx.save();
      ctx.translate(northPos.x, northPos.y);
      ctx.fillStyle = '#090c12';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, 0.4);
      ctx.restore();

      // 21. Subtle Vignette & Wanted Red/Blue Tactical Rim Flash
      const edgeGrad = ctx.createLinearGradient(0, 0, 0, mapH);
      edgeGrad.addColorStop(0, 'rgba(5, 7, 11, 0.34)');
      edgeGrad.addColorStop(0.16, 'rgba(0, 0, 0, 0)');
      edgeGrad.addColorStop(0.84, 'rgba(0, 0, 0, 0)');
      edgeGrad.addColorStop(1, 'rgba(5, 7, 11, 0.44)');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, mapW, mapH);

      if (d.wantedLevel > 0) {
        const flashIntensity = 0.16 + 0.14 * Math.abs(Math.sin(t * 5.2));
        const topColor = copFlashBlue
          ? `rgba(59, 130, 246, ${flashIntensity})`
          : `rgba(239, 68, 68, ${flashIntensity})`;
        const botColor = copFlashBlue
          ? `rgba(239, 68, 68, ${flashIntensity})`
          : `rgba(59, 130, 246, ${flashIntensity})`;

        const topFlash = ctx.createLinearGradient(0, 0, 0, 22);
        topFlash.addColorStop(0, topColor);
        topFlash.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topFlash;
        ctx.fillRect(0, 0, mapW, 22);

        const botFlash = ctx.createLinearGradient(0, mapH - 22, 0, mapH);
        botFlash.addColorStop(0, 'rgba(0, 0, 0, 0)');
        botFlash.addColorStop(1, botColor);
        ctx.fillStyle = botFlash;
        ctx.fillRect(0, mapH - 22, mapW, 22);
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(renderRadar);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const hpPct = Math.max(0, Math.min(100, (health / Math.max(1, maxHealth)) * 100));
  const armorPct = Math.max(0, Math.min(100, (armor / Math.max(1, maxArmor)) * 100));
  const staminaPct = Math.max(0, Math.min(100, (stamina / Math.max(1, maxStamina)) * 100));
  const hungerPct = Math.max(0, Math.min(100, hunger));
  const thirstPct = Math.max(0, Math.min(100, thirst));

  const hpColor = hpPct <= 28 ? '#ef4444' : hpPct <= 55 ? '#f59e0b' : '#22c55e';
  const armorColor = maxArmor > 100 ? '#60a5fa' : '#38bdf8';

  // Compass cardinal heading + live distance to active GPS objective
  const headingDeg = (((-data.playerYaw * 180) / Math.PI) % 360 + 360) % 360;
  const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const headingLabel = cardinals[Math.round(headingDeg / 45) % 8];

  const activeGpsDist = data.customWaypoint
    ? Math.round(
        Math.hypot(data.customWaypoint.x - data.playerX, data.customWaypoint.z - data.playerZ)
      )
    : data.hustleWaypoint
      ? Math.round(
          Math.hypot(data.hustleWaypoint.x - data.playerX, data.hustleWaypoint.z - data.playerZ)
        )
      : data.activeEvent
        ? Math.round(
            Math.hypot(data.activeEvent.x - data.playerX, data.activeEvent.z - data.playerZ)
          )
        : null;

  return (
    <div className="pointer-events-auto flex flex-col gap-1 w-full select-none">
      {/* AAA GTA-V Tactical GPS Radar */}
      <div
        onClick={onOpenMap}
        title="Click to open Full City Map [M] · Press [Z] to toggle radar zoom"
        style={{ aspectRatio: `${cfg.width} / ${cfg.height}` }}
        className={`relative w-full cursor-pointer group bg-[#090c12] shadow-[0_10px_32px_rgba(0,0,0,0.72)] overflow-hidden transition-[border-color] duration-150 border ${
          data.wantedLevel > 0
            ? 'border-blue-400/45 hover:border-blue-300/70'
            : 'border-white/18 hover:border-white/40'
        }`}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* Top-Left Live GPS Distance (Custom Pin, Hustle, or Street Event) */}
        {activeGpsDist !== null && (
          <div
            className="absolute top-1.5 left-2 font-mono-num text-[10px] font-bold tracking-wider drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]"
            style={{
              color: data.customWaypoint
                ? '#22d3ee'
                : data.hustleWaypoint
                ? '#facc15'
                : '#fb923c',
            }}
          >
            {activeGpsDist}m
          </div>
        )}

        {/* Top-Right Crisp Compass Heading */}
        <div className="absolute top-1.5 right-2 font-mono-num text-[10px] font-bold tracking-wider text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
          {headingLabel}
        </div>

        {/* Bottom-Left Interactive Radar Zoom Toggle [Z] */}
        {onCycleMode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleMode();
            }}
            title="Cycle Radar Zoom & Size [Z]"
            className="absolute bottom-1 left-2 font-mono-num text-[9px] font-semibold tracking-wider text-zinc-300/80 hover:text-white cursor-pointer transition-colors drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]"
          >
            Z · {cfg.label}
          </button>
        )}

        {/* Bottom-Right Map Shortcut */}
        <div className="absolute bottom-1 right-2 text-[9px] font-medium tracking-wider text-zinc-300/80 group-hover:text-white transition-colors drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
          M · Map
        </div>
      </div>

      {/* Flush Integrated Rockstar-Style Horizontal Vitals Bars (HP · Armor · Stamina) */}
      <div
        className={`grid grid-cols-12 gap-1 bg-black/62 backdrop-blur-sm p-1 border ${
          hpPct <= 25 ? 'border-red-500/45' : 'border-white/12'
        }`}
      >
        <div
          className="col-span-6 h-1.5 bg-white/12 overflow-hidden"
          title={`Health ${health}/${maxHealth}`}
        >
          <div
            className={`h-full transition-all duration-100 ${hpPct <= 25 ? 'animate-pulse' : ''}`}
            style={{ width: `${hpPct}%`, backgroundColor: hpColor }}
          />
        </div>
        <div
          className="col-span-4 h-1.5 bg-white/12 overflow-hidden"
          title={`Armor ${armor}/${maxArmor}`}
        >
          <div
            className="h-full transition-all duration-100"
            style={{ width: `${armorPct}%`, backgroundColor: armorColor }}
          />
        </div>
        <div
          className="col-span-2 h-1.5 bg-white/12 overflow-hidden"
          title={`Stamina ${stamina}`}
        >
          <div
            className="h-full bg-amber-300 transition-all duration-75"
            style={{ width: `${staminaPct}%` }}
          />
        </div>
      </div>

      {/* Discreet Hunger & Thirst Micro-Strip (only shown when below 80%) */}
      {(hungerPct < 80 || thirstPct < 80) && (
        <div className="grid grid-cols-2 gap-1.5 px-0.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-medium tracking-wider text-zinc-400">Food</span>
            <div className="flex-1 h-[3px] bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${hungerPct}%`,
                  backgroundColor: hungerPct <= 25 ? '#ef4444' : '#fb923c',
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-medium tracking-wider text-zinc-400">Drink</span>
            <div className="flex-1 h-[3px] bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${thirstPct}%`,
                  backgroundColor: thirstPct <= 25 ? '#ef4444' : '#38bdf8',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
