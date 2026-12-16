import { useEffect, useRef, useState } from 'react';
import { SLEIGH, TIMER } from '../../config';
import { sound } from '../../game/audio';
import { getAimTarget, lockClosestTarget, toggleAimTarget, type EnemyKind } from '../../game/grinch';
import { Text, formatTimer, t } from '../../game/locale';
import { game, getActiveLevel, grinch, houses, loadout, notifyUI, sleigh, subscribeUI } from '../../game/state';
import { getSleighUpgrade } from '../../game/upgrades';

const VILLAIN_NAMES: Record<EnemyKind, string> = {
  grinch: 'Grinch',
  scrooge: 'Scrooge',
  cookie: 'Cookie Monster',
  boss: 'Mega-Grinch King',
};

export function Hud({ touch }: { touch: boolean }) {
  const timerEl = useRef<HTMLDivElement>(null);
  const boostBarEl = useRef<HTMLDivElement>(null);
  const replenishBarEl = useRef<HTMLDivElement>(null);
  const grinchEl = useRef<HTMLDivElement>(null);
  const aimEl = useRef<HTMLButtonElement>(null);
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
        const sleighUp = getSleighUpgrade(loadout.equippedSleigh);
        const cap = SLEIGH.boostMax * sleighUp.boostMaxMult;
        const pct = Math.max(0, Math.min(100, (sleigh.boostEnergy / cap) * 100));
        boostBarEl.current.style.width = `${pct}%`;
      }
      if (replenishBarEl.current) {
        const pct =
          game.presentsCount >= game.maxPresents
            ? 100
            : Math.max(0, Math.min(100, (game.presentReplenishTimer / SLEIGH.replenishSeconds) * 100));
        replenishBarEl.current.style.width = `${pct}%`;
      }
      if (grinchEl.current) {
        const nonBoss = grinch.units.filter((u) => !u.isBoss);
        const activeCount = nonBoss.filter((u) => u.status === 'active').length;
        const totalCount = nonBoss.length;
        if (totalCount === 0) {
          grinchEl.current.textContent = '';
        } else if (activeCount === 0) {
          const minKo = Math.min(...nonBoss.map((u) => u.knockoutTimer));
          grinchEl.current.textContent = t(Text.hud.grinchAllKO, { time: formatTimer(minKo) });
          grinchEl.current.className =
            'mt-1 rounded-full border border-emerald-300/50 bg-emerald-950/80 px-2.5 py-0.5 font-festive text-[10px] font-bold text-emerald-200 sm:text-xs';
        } else {
          grinchEl.current.textContent = t(Text.hud.grinchActive, { active: activeCount, total: totalCount });
          grinchEl.current.className =
            'mt-1 rounded-full border border-lime-300/50 bg-lime-950/80 px-2.5 py-0.5 font-festive text-[10px] font-bold text-lime-200 sm:text-xs';
        }
      }
      if (aimEl.current) {
        const target = getAimTarget(grinch, sleigh.pos);
        if (!target) {
          aimEl.current.style.display = 'none';
        } else {
          aimEl.current.style.display = 'inline-flex';
          const dist = Math.round(Math.hypot(target.x - sleigh.pos.x, target.z - sleigh.pos.z));
          const label = VILLAIN_NAMES[target.kind];
          const manual = grinch.lockedTargetId !== null;
          aimEl.current.textContent = t(manual ? Text.hud.targetManual : Text.hud.targetClosest, {
            name: label,
            dist,
          });
          aimEl.current.className = manual
            ? 'pointer-events-auto mt-1 items-center gap-1 rounded-full border border-sky-300/70 bg-sky-900/85 px-2.5 py-0.5 font-festive text-[10px] font-bold text-sky-100 shadow transition hover:brightness-110 sm:text-xs'
            : 'pointer-events-auto mt-1 items-center gap-1 rounded-full border border-amber-300/70 bg-amber-900/80 px-2.5 py-0.5 font-festive text-[10px] font-bold text-amber-100 shadow transition hover:brightness-110 sm:text-xs';
        }
      }
    }, 100);
    return () => clearInterval(id);
  }, []);

  if (game.phase !== 'playing' && game.phase !== 'crashing') return null;

  const activeLevel = getActiveLevel();
  const hpPct = Math.max(0, Math.min(100, (game.sleighHealth / Math.max(1, game.sleighMaxHealth)) * 100));
  const bossPct = Math.max(0, Math.min(100, (game.bossHp / Math.max(1, game.bossMaxHp)) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        {/* TOP LEFT: Level, Gifts, Score, Coins & Health */}
        <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-amber-300/35 bg-slate-950/75 px-2.5 py-1.5 text-white shadow-xl backdrop-blur-md sm:gap-1.5 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1 text-[10px] font-bold sm:text-xs">
            <span className="text-sky-300">
              {activeLevel.badge} · {Text.levels[activeLevel.nameKey]}
            </span>
            <span className="text-amber-300">🪙 {loadout.coins}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span aria-hidden="true" className="text-sm sm:text-lg">🎁</span>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-amber-200/80 sm:text-[11px]">
                {Text.hud.giftsLabel}
              </div>
              <div className="font-festive text-sm font-bold leading-tight text-white sm:text-lg">
                {t(Text.hud.giftsValue, { delivered: game.deliveredCount, total: houses.length })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 border-t border-white/10 pt-1 sm:gap-2 sm:pt-1.5">
            <span aria-hidden="true" className="text-sm sm:text-base">⭐</span>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-200/80 sm:text-[11px]">
                {Text.hud.scoreLabel}
              </span>
              <span className="font-festive text-sm font-bold text-amber-300 sm:text-lg">
                {t(Text.hud.scoreValue, { score: game.score })}
              </span>
              {game.streak >= 2 && (
                <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 sm:px-2 sm:text-xs">
                  {t(Text.hud.streakBadge, { streak: game.streak })}
                </span>
              )}
            </div>
          </div>

          {/* Sleigh Health Bar */}
          <div className="border-t border-white/10 pt-1 sm:pt-1.5">
            <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-wider sm:text-[11px]">
              <span className="text-rose-200/90">{Text.hud.healthLabel}</span>
              <span
                className={`font-festive ${
                  hpPct <= 25 ? 'text-red-400' : hpPct <= 50 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {t(Text.hud.healthValue, { hp: game.sleighHealth, max: game.sleighMaxHealth })}
              </span>
            </div>
            <div className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPct <= 25 ? 'bg-red-500' : hpPct <= 50 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* TOP CENTER: Timer + Boss HP + Grinch Status + Drop Zone */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="rounded-2xl border-2 border-amber-300/45 bg-slate-950/80 px-3 py-1.5 shadow-2xl backdrop-blur-md sm:px-5 sm:py-2">
            <div
              ref={timerEl}
              className="font-festive text-2xl font-bold tracking-wider text-emerald-200 sm:text-4xl"
            >
              {formatTimer(game.timeRemaining)}
            </div>
          </div>

          {game.isBossLevel && (
            <div className="mt-1.5 w-44 rounded-xl border border-red-400/60 bg-red-950/85 px-2.5 py-1 shadow-xl backdrop-blur-md sm:w-56">
              <div className="flex items-center justify-between text-[10px] font-bold text-red-200">
                <span>👑 {Text.hud.bossLabel}</span>
                <span>
                  {game.bossDefeated
                    ? Text.hud.bossDefeatedBadge
                    : t(Text.hud.bossValue, { hp: game.bossHp, max: game.bossMaxHp })}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/50">
                <div className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-all duration-150" style={{ width: `${bossPct}%` }} />
              </div>
            </div>
          )}

          <div
            ref={grinchEl}
            className="mt-1 rounded-full border border-lime-300/50 bg-lime-950/80 px-2.5 py-0.5 font-festive text-[10px] font-bold text-lime-200 sm:text-xs"
          >
            {t(Text.hud.grinchActive, { active: activeLevel.grinchCount, total: activeLevel.grinchCount })}
          </div>

          <button
            ref={aimEl}
            type="button"
            onClick={() => {
              sound.playButtonClick();
              if (grinch.lockedTargetId !== null) {
                lockClosestTarget(grinch, sleigh.pos);
              } else {
                toggleAimTarget(grinch, sleigh.pos);
              }
              notifyUI();
            }}
            className="pointer-events-auto mt-1 inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-900/80 px-2.5 py-0.5 font-festive text-[10px] font-bold text-amber-100 shadow sm:text-xs"
          >
            🎯
          </button>

          {game.targetHouseId !== null && game.phase === 'playing' && (
            <div className="mt-1.5 rounded-full border border-emerald-300/60 bg-emerald-600/85 px-2.5 py-0.5 font-festive text-[10px] font-bold tracking-wider text-white shadow-lg sm:mt-2 sm:px-3.5 sm:py-1 sm:text-xs">
              {Text.hud.dropZoneReady}
            </div>
          )}
        </div>

        {/* TOP RIGHT: Bird Collision Counter (0/5) + Sound Button */}
        <div className="flex min-w-0 flex-col items-end gap-1.5 sm:gap-2">
          <div className="rounded-2xl border border-red-300/35 bg-slate-950/75 px-2.5 py-1.5 text-right text-white shadow-xl backdrop-blur-md sm:px-3.5 sm:py-2.5">
            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
              <span aria-hidden="true" className="text-sm sm:text-base">🐦</span>
              <span className="hidden text-[11px] font-bold uppercase tracking-wider text-red-200/85 sm:inline">
                {Text.hud.collisionsLabel}
              </span>
              <span
                className={`font-festive text-sm font-bold sm:text-lg ${
                  game.collisions >= 4 ? 'text-red-400' : game.collisions >= 2 ? 'text-amber-300' : 'text-white'
                }`}
              >
                {t(Text.hud.collisionsValue, { hits: game.collisions, max: TIMER.maxCollisions })}
              </span>
            </div>
            <div className="mt-1 flex justify-end gap-1 sm:mt-1.5 sm:gap-1.5">
              {Array.from({ length: TIMER.maxCollisions }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 w-2.5 rounded-full transition-colors sm:h-2.5 sm:w-4 ${
                    i < game.collisions ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => sound.toggleMute()}
            aria-label={muted ? Text.hud.soundOff : Text.hud.soundOn}
            className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/25 bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
          >
            <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
            <span className="hidden sm:inline">{muted ? Text.hud.soundOff : Text.hud.soundOn}</span>
          </button>
        </div>
      </div>

      {/* TOAST NOTIFICATIONS */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5">
        {game.toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-full border px-3.5 py-1 text-center font-festive text-xs font-bold shadow-xl backdrop-blur-md sm:px-4 sm:py-1.5 sm:text-sm ${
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

      {/* BOTTOM BAR */}
      <div className={`flex flex-col items-center gap-1.5 ${touch ? 'mb-36 sm:mb-32' : ''}`}>
        <div className="flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-2xl border border-amber-300/35 bg-slate-950/75 px-3 py-1.5 text-white shadow-xl backdrop-blur-md sm:px-4 sm:py-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/85 sm:text-xs">
              {Text.hud.presentsLabel}
            </span>
            <div className="flex items-center gap-0.5 sm:gap-1">
              {Array.from({ length: game.maxPresents }).map((_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`text-sm transition-transform sm:text-base ${
                    i < game.presentsCount ? 'scale-100 opacity-100' : 'scale-75 opacity-25 grayscale'
                  }`}
                >
                  🎁
                </span>
              ))}
            </div>
            <div className="h-1.5 w-8 overflow-hidden rounded-full bg-white/15 sm:w-12">
              <div ref={replenishBarEl} className="h-full bg-emerald-400 transition-all duration-100" style={{ width: '100%' }} />
            </div>
          </div>

          <div className="hidden h-4 w-px bg-white/15 sm:block" />

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/85 sm:text-xs">
              {Text.hud.boostReady}
            </span>
            <div className="h-2 w-14 overflow-hidden rounded-full bg-white/15 sm:w-20">
              <div ref={boostBarEl} className="h-full bg-amber-400 transition-all duration-100" style={{ width: '100%' }} />
            </div>
          </div>
        </div>

        <div className="max-w-[92vw] rounded-full bg-slate-950/60 px-3 py-1 text-center text-[10px] font-semibold text-slate-200/90 backdrop-blur-sm sm:px-3.5 sm:text-[11px]">
          {touch ? Text.hud.hintMobile : Text.hud.hintDesktop}
        </div>
      </div>
    </div>
  );
}
