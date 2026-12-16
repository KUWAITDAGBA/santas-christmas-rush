import { useEffect, useRef, useState } from 'react';
import { SLEIGH, TIMER } from '../../config';
import { sound } from '../../game/audio';
import { Text, formatTimer, t } from '../../game/locale';
import { game, houses, sleigh, subscribeUI } from '../../game/state';

export function Hud({ touch }: { touch: boolean }) {
  const timerEl = useRef<HTMLDivElement>(null);
  const boostBarEl = useRef<HTMLDivElement>(null);
  const replenishBarEl = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());

  useEffect(() => {
    const unsubUI = subscribeUI(() => setTick((n) => n + 1));
    const unsubAudio = sound.subscribe(() => setMuted(sound.isMuted()));
    return () => {
      unsubUI();
      unsubAudio();
    };
  }, []);

  // Update smooth timer color/pulse + bars directly in DOM at 10 Hz without React re-renders
  useEffect(() => {
    const id = window.setInterval(() => {
      const el = timerEl.current;
      if (el) {
        const rem = game.timeRemaining;
        el.textContent = formatTimer(rem);
        el.classList.remove('text-white', 'text-emerald-200', 'text-amber-400', 'text-red-400', 'animate-timer-pulse');
        if (rem <= TIMER.redThreshold) {
          el.classList.add('text-red-400', 'animate-timer-pulse');
        } else if (rem <= TIMER.orangeThreshold) {
          el.classList.add('text-amber-400');
        } else {
          el.classList.add('text-emerald-200');
        }
      }
      if (boostBarEl.current) {
        const pct = Math.max(0, Math.min(100, (sleigh.boostEnergy / SLEIGH.boostMax) * 100));
        boostBarEl.current.style.width = `${pct}%`;
      }
      if (replenishBarEl.current) {
        const pct =
          game.presentsCount >= SLEIGH.maxPresents
            ? 100
            : Math.max(0, Math.min(100, (game.presentReplenishTimer / SLEIGH.replenishSeconds) * 100));
        replenishBarEl.current.style.width = `${pct}%`;
      }
    }, 100);
    return () => clearInterval(id);
  }, []);

  if (game.phase !== 'playing' && game.phase !== 'crashing') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP LEFT: Gifts Delivered + Score */}
        <div className="flex flex-col gap-1.5 rounded-2xl border border-amber-300/35 bg-slate-950/75 px-3.5 py-2.5 text-white shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="text-lg">🎁</span>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200/80">
                {Text.hud.giftsLabel}
              </div>
              <div className="font-festive text-lg font-bold leading-tight text-white">
                {t(Text.hud.giftsValue, { delivered: game.deliveredCount, total: houses.length })}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-white/10 pt-1.5">
            <span aria-hidden="true" className="text-base">⭐</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200/80">
                {Text.hud.scoreLabel}
              </span>
              <span className="font-festive text-lg font-bold text-amber-300">
                {t(Text.hud.scoreValue, { score: game.score })}
              </span>
              {game.streak >= 2 && (
                <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  {t(Text.hud.streakBadge, { streak: game.streak })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* TOP CENTER: Large Countdown Timer + Drop Zone indicator */}
        <div className="flex flex-col items-center">
          <div className="rounded-2xl border-2 border-amber-300/45 bg-slate-950/80 px-5 py-2 shadow-2xl backdrop-blur-md">
            <div
              ref={timerEl}
              className="font-festive text-3xl font-bold tracking-wider text-emerald-200 sm:text-4xl"
            >
              {formatTimer(game.timeRemaining)}
            </div>
          </div>
          {game.targetHouseId !== null && game.phase === 'playing' && (
            <div className="mt-2 rounded-full border border-emerald-300/60 bg-emerald-600/85 px-3.5 py-1 font-festive text-xs font-bold tracking-wider text-white shadow-lg">
              {Text.hud.dropZoneReady}
            </div>
          )}
        </div>

        {/* TOP RIGHT: Bird Collision Counter (0/5) + Sound Button */}
        <div className="flex flex-col items-end gap-2">
          <div className="rounded-2xl border border-red-300/35 bg-slate-950/75 px-3.5 py-2.5 text-right text-white shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-end gap-2">
              <span aria-hidden="true" className="text-base">🐦</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-200/85">
                {Text.hud.collisionsLabel}
              </span>
              <span
                className={`font-festive text-lg font-bold ${
                  game.collisions >= 4 ? 'text-red-400' : game.collisions >= 2 ? 'text-amber-300' : 'text-white'
                }`}
              >
                {t(Text.hud.collisionsValue, { hits: game.collisions, max: TIMER.maxCollisions })}
              </span>
            </div>
            <div className="mt-1.5 flex justify-end gap-1.5">
              {Array.from({ length: TIMER.maxCollisions }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-4 rounded-full transition-colors ${
                    i < game.collisions ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => sound.toggleMute()}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900"
          >
            <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
            <span>{muted ? Text.hud.soundOff : Text.hud.soundOn}</span>
          </button>
        </div>
      </div>

      {/* TOAST NOTIFICATIONS */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5">
        {game.toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-full border px-4 py-1.5 font-festive text-sm font-bold shadow-xl backdrop-blur-md ${
              toast.kind === 'success'
                ? 'border-emerald-300/60 bg-emerald-900/80 text-emerald-100'
                : toast.kind === 'crash'
                  ? 'border-red-300/80 bg-red-700/90 text-white'
                  : 'border-red-300/60 bg-red-950/85 text-red-200'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>

      {/* BOTTOM BAR: Sleigh Presents Indicator + Boost Gauge + Hints */}
      <div className={`flex flex-col items-center gap-1.5 ${touch ? 'mb-28 sm:mb-32' : ''}`}>
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-amber-300/35 bg-slate-950/75 px-4 py-2 text-white shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-200/85">
              {Text.hud.presentsLabel}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: SLEIGH.maxPresents }).map((_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`text-base transition-transform ${
                    i < game.presentsCount ? 'scale-100 opacity-100' : 'scale-75 opacity-25 grayscale'
                  }`}
                >
                  🎁
                </span>
              ))}
            </div>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/15">
              <div ref={replenishBarEl} className="h-full bg-emerald-400 transition-all duration-100" style={{ width: '100%' }} />
            </div>
          </div>

          <div className="h-4 w-px bg-white/15" />

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-200/85">
              {Text.hud.boostReady}
            </span>
            <div className="h-2 w-20 overflow-hidden rounded-full bg-white/15">
              <div ref={boostBarEl} className="h-full bg-amber-400 transition-all duration-100" style={{ width: '100%' }} />
            </div>
          </div>
        </div>

        <div className="rounded-full bg-slate-950/60 px-3.5 py-1 text-[11px] font-semibold text-slate-200/90 backdrop-blur-sm">
          {touch ? Text.hud.hintMobile : Text.hud.hintDesktop}
        </div>
      </div>
    </div>
  );
}
