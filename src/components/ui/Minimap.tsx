import { useEffect, useRef } from 'react';
import { WORLD } from '../../config';
import { Text, t } from '../../game/locale';
import { settings } from '../../game/settings';
import { game, grinch, houses, sleigh } from '../../game/state';

export function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nearestEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!settings.showMinimap || (game.phase !== 'playing' && game.phase !== 'paused')) return;
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;

      const size = cv.width;
      const r = size / 2;
      const radarRange = WORLD.playHalfExtent * 1.05;

      ctx.clearRect(0, 0, size, size);

      // Frosted circular dark midnight background
      ctx.save();
      ctx.beginPath();
      ctx.arc(r, r, r - 2, 0, Math.PI * 2);
      ctx.clip();

      const grad = ctx.createRadialGradient(r, r, 4, r, r, r);
      grad.addColorStop(0, 'rgba(18, 44, 84, 0.92)');
      grad.addColorStop(1, 'rgba(7, 17, 36, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Radar rings & crosshairs
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
      ctx.lineWidth = 1.5;
      for (const frac of [0.38, 0.72]) {
        ctx.beginPath();
        ctx.arc(r, r, (r - 6) * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(r, 6);
      ctx.lineTo(r, size - 6);
      ctx.moveTo(6, r);
      ctx.lineTo(size - 6, r);
      ctx.stroke();

      // Rotate relative to Santa heading so UP on minimap is always Santa's forward direction!
      const cos = Math.cos(sleigh.yaw);
      const sin = Math.sin(sleigh.yaw);
      const toRadar = (wx: number, wz: number): [number, number] => {
        const dx = wx - sleigh.pos.x;
        const dz = wz - sleigh.pos.z;
        // Sleigh forward vector is (-sinY, -cosY), right vector is (cosY, -sinY)
        const localRight = dx * cos - dz * sin;
        const localFwd = -(dx * sin + dz * cos);
        const scale = (r - 12) / radarRange;
        return [r + localRight * scale, r - localFwd * scale];
      };

      // Houses + find nearest undelivered house
      let nearestDist = Infinity;
      let nearestPoint: [number, number] | null = null;
      for (const h of houses) {
        const [px, py] = toRadar(h.x, h.z);
        ctx.fillStyle = h.delivered ? '#34d399' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, py, h.delivered ? 3.2 : 4.6, 0, Math.PI * 2);
        ctx.fill();
        if (!h.delivered) {
          const d = Math.hypot(h.x - sleigh.pos.x, h.z - sleigh.pos.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestPoint = [px, py];
          }
        }
      }

      // Direction indicator chevron on radar rim pointing to nearest undelivered house
      if (nearestPoint) {
        const vx = nearestPoint[0] - r;
        const vy = nearestPoint[1] - r;
        const ang = Math.atan2(vy, vx);
        const rimR = r - 7;
        const cx = r + Math.cos(ang) * rimR;
        const cy = r + Math.sin(ang) * rimR;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active Villains & Giant Cookie King Boss
      for (const u of grinch.units) {
        if (u.status !== 'active') continue;
        const [px, py] = toRadar(u.x, u.z);
        if (u.isBoss) {
          ctx.fillStyle = '#f97316';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = u.kind === 'cookie' ? '#60a5fa' : u.kind === 'scrooge' ? '#f59e0b' : '#ef4444';
          ctx.beginPath();
          ctx.arc(px, py, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Santa Sleigh Center Marker (facing UP)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r, r - 8);
      ctx.lineTo(r + 6, r + 6);
      ctx.lineTo(r, r + 3);
      ctx.lineTo(r - 6, r + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Compass N indicator along outer ring
      const northAng = sleigh.yaw - Math.PI / 2;
      const nx = r + Math.cos(northAng) * (r - 10);
      const ny = r + Math.sin(northAng) * (r - 10);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', nx, ny);

      if (nearestEl.current) {
        nearestEl.current.textContent =
          nearestDist < Infinity ? t(Text.hud.minimapNearest, { dist: Math.round(nearestDist) }) : 'All Done!';
      }
    }, 65);
    return () => clearInterval(id);
  }, []);

  if (!settings.showMinimap) return null;

  return (
    <div className="np-hud-glass flex flex-col items-center rounded-2xl p-1.5 shadow-xl">
      <div className="relative h-[86px] w-[86px] rounded-full border-2 border-amber-300/60 shadow-inner sm:h-[108px] sm:w-[108px]">
        <canvas ref={canvasRef} width={216} height={216} className="h-full w-full" />
      </div>
      <div ref={nearestEl} className="mt-1 font-festive text-[10px] font-bold text-amber-200 sm:text-[11px]">
        {t(Text.hud.minimapNearest, { dist: 0 })}
      </div>
    </div>
  );
}
