import { useEffect, useRef, useState } from 'react';
import { SLEIGH, TIMER } from '../../config';
import { sound } from '../../game/audio';
import { getAimTarget, lockClosestTarget, toggleAimTarget, type EnemyKind } from '../../game/grinch';
import { Text, formatTimer, t } from '../../game/locale';
import { settings, subscribeSettings } from '../../game/settings';
import {
  game,
  getActiveLevel,
  grinch,
  houses,
  loadout,
  notifyUI,
  openSubscreen,
  pauseGame,
  sleigh,
  subscribeUI,
} from '../../game/state';
import { getRockUpgrade, getSleighUpgrade } from '../../game/upgrades';
import { RockAmmoIllustration } from './GameArt';
import { Minimap } from './Minimap';

const VILLAIN_NAMES: Record<EnemyKind, string> = {
  grinch: 'Grinch',
  scrooge: 'Scrooge',
  cookie: 'Cookie Monster',
  boss: 'Cookie King Boss',
};

function HudCoinBadge({ coins }: { coins: number }) {
  const prevRef = useRef(coins);
  const [pop, setPop] = useState(false);

  useEffect(() => {
    if (prevRef.current !== coins) {
      prevRef.current = coins;
      setPop(true);
      const id = window.setTimeout(() => setPop(false), 500);
      return () => clearTimeout(id);
    }
  }, [coins]);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-amber-400/20 px-2 py-0.5 font-festive text-[11px] font-black text-amber-200 ${
        pop ? 'animate-coin-pop ring-2 ring-amber-300/70' : ''
      }`}
    >
      <span aria-hidden="true">🪙</span>
      <span>{coins}</span>
    </span>
  );
}

export function Hud({ touch }: { touch: boolean }) {
  const timerEl = useRef<HTMLDivElement>(null);
  const boostBarEl = useRef<HTMLDivElement>(null);
  const replenishBarEl = useRef<HTMLDivElement>(null);
  const rockReadyEl = useRef<HTMLDivElement>(null);
  const grinchEl = useRef<HTMLDivElement>(null);
  const aimEl = useRef<HTMLButtonElement>(null);
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());

  useEffect(() => {
    const unsubUI = subscribeUI(() => setTick((n) => n + 1));
    const unsubAudio = sound.subscribe(() => setMuted(sound.isMuted()));
    const unsubSettings = subscribeSettings(() => setTick((n) => n + 1));
    return () => {
      unsubUI();
      unsubAudio();
      unsubSettings();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const el = timerEl.current;
      if (el) {
        const rem = game.timeRemaining;
        el.textContent = formatTimer(rem);
        el.classList.remove('text-white', 'text-emerald-200', 'text-amber-300', 'text-red-400', 'animate-timer-pulse');
        if (rem <= TIMER.redThreshold) {
          el.classList.add('text-red-400', 'animate-timer-pulse');
        } else if (rem <= TIMER.orangeThreshold) {
          el.classList.add('text-amber-300');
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
      if (rockReadyEl.current) {
        const cd = Math.max(0, game.rockCooldownTimer);
        rockReadyEl.current.textContent = cd > 0.05 ? `${cd.toFixed(1)}s` : 'READY';
        rockReadyEl.current.className =
          cd > 0.05
            ? 'font-festive text-[10px] font-bold text-amber-300'
            : 'font-festive text-[10px] font-black text-emerald-300';
      }
      if (grinchEl.current) {
        const nonBoss = grinch.units.filter((u) => !u.isBoss);
        const activeCount = nonBoss.filter((u) => u.status === 'active').length;
        const totalCount = nonBoss.length;
        if (totalCount === 0) {
          grinchEl.current.textContent = '';
        } else if (activeCount === 0) {
          grinchEl.current.textContent = Text.hud.grinchAllKO;
          grinchEl.current.className =
            'np-hud-glass mt-1 rounded-full border-emerald-300/60 px-2.5 py-0.5 font-festive text-[10px] font-bold text-emerald-200 sm:text-xs';
        } else {
          grinchEl.current.textContent = t(Text.hud.grinchActive, { active: activeCount, total: totalCount });
          grinchEl.current.className =
            'np-hud-glass mt-1 rounded-full border-lime-300/50 px-2.5 py-0.5 font-festive text-[10px] font-bold text-lime-200 sm:text-xs';
        }
      }
      if (aimEl.current) {
        const target = getAimTarget(grinch, sleigh.pos);
        const anyActive = grinch.units.some((u) => u.status === 'active');
        if (!anyActive) {
          aimEl.current.style.display = 'none';
        } else if (!target) {
          aimEl.current.style.display = 'inline-flex';
          aimEl.current.textContent = `🎯 ${Text.hud.targetOutOfRange}`;
          aimEl.current.className =
            'np-hud-glass pointer-events-auto mt-1 items-center gap-1 rounded-full px-2.5 py-0.5 font-festive text-[10px] font-bold text-sky-200/80 sm:text-xs';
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
            ? 'pointer-events-auto mt-1 items-center gap-1 rounded-full border border-sky-300/75 bg-sky-900/85 px-2.5 py-0.5 font-festive text-[10px] font-bold text-sky-100 shadow-lg transition hover:brightness-110 sm:text-xs'
            : 'pointer-events-auto mt-1 items-center gap-1 rounded-full border border-amber-300/75 bg-amber-900/85 px-2.5 py-0.5 font-festive text-[10px] font-bold text-amber-100 shadow-lg transition hover:brightness-110 sm:text-xs';
        }
      }
    }, 100);
    return () => clearInterval(id);
  }, []);

  if (game.phase !== 'playing' && game.phase !== 'crashing') return null;

  const activeLevel = getActiveLevel();
  const equippedRock = getRockUpgrade(loadout.equippedRock);
  const hpPct = Math.max(0, Math.min(100, (game.sleighHealth / Math.max(1, game.sleighMaxHealth)) * 100));
  const bossPct = Math.max(0, Math.min(100, (game.bossHp / Math.max(1, game.bossMaxHp)) * 100));
  const bossEnraged = game.isBossLevel && !game.bossDefeated && game.bossHp > 0 && game.bossHp <= game.bossMaxHp * 0.5;
  const defeatedVillains = grinch.units.filter((u) => u.status === 'defeated').length;
  const giftsDone = game.deliveredCount >= houses.length;
  const villainsDone = defeatedVillains >= grinch.units.length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
      {/* TOP HUD ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP LEFT: Mission Objectives, Score, Coins & Sleigh Hull */}
        <div className="np-hud-glass flex min-w-0 max-w-[168px] flex-col gap-1.5 rounded-2xl px-2.5 py-2 text-white sm:max-w-[235px] sm:px-3.5 sm:py-2.5">
          <div className="flex items-center justify-between gap-1.5 border-b border-sky-200/15 pb-1">
            <span className="truncate font-festive text-[10px] font-extrabold text-sky-200 sm:text-xs">
              {activeLevel.badge} · {Text.levels[activeLevel.nameKey]}
            </span>
            <HudCoinBadge coins={loadout.coins} />
          </div>

          {/* Objectives Checklist */}
          <div className="space-y-1 text-[10px] sm:text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-sky-100/85">🎁 {Text.hud.giftsLabel}</span>
              <span className={`font-festive font-black ${giftsDone ? 'text-emerald-300' : 'text-white'}`}>
                {giftsDone ? '✓ ' : ''}
                {t(Text.hud.giftsValue, { delivered: game.deliveredCount, total: houses.length })}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-sky-100/85">👾 {Text.hud.villainsRemainingLabel}</span>
              <span className={`font-festive font-black ${villainsDone ? 'text-emerald-300' : 'text-amber-200'}`}>
                {villainsDone ? '✓ ' : ''}
                {defeatedVillains} / {grinch.units.length}
              </span>
            </div>
          </div>

          {/* Score + Streak */}
          <div className="flex items-center justify-between gap-1.5 border-t border-sky-200/15 pt-1">
            <span className="text-[10px] font-bold text-sky-100/80 sm:text-[11px]">⭐ {Text.hud.scoreLabel}</span>
            <div className="flex items-center gap-1">
              <span className="font-festive text-sm font-black text-amber-300 sm:text-base">
                {t(Text.hud.scoreValue, { score: game.score })}
              </span>
              {game.streak >= 2 && (
                <span className="rounded-full bg-emerald-500/30 px-1.5 py-0.5 font-festive text-[9px] font-black text-emerald-200">
                  x{game.streak}
                </span>
              )}
            </div>
          </div>

          {/* Sleigh Health Gauge */}
          <div className="border-t border-sky-200/15 pt-1">
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider sm:text-[10px]">
              <span className="text-rose-200">🛡️ {Text.hud.healthLabel}</span>
              <span
                className={`font-festive font-black ${
                  hpPct <= 25 ? 'text-red-400' : hpPct <= 50 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {t(Text.hud.healthValue, { hp: game.sleighHealth, max: game.sleighMaxHealth })}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-950/75 ring-1 ring-white/10">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  hpPct <= 25
                    ? 'bg-gradient-to-r from-red-600 to-rose-400'
                    : hpPct <= 50
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      : 'bg-gradient-to-r from-emerald-500 to-lime-300'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* TOP CENTER: Timer, Boss Battle Health Bar, Target Lock Pill & Drop Zone Beacon */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="np-hud-glass rounded-2xl border-amber-300/45 px-3.5 py-1 sm:px-6 sm:py-1.5">
            <div
              ref={timerEl}
              className="text-arcade-stroke font-festive text-2xl font-black tracking-wider text-emerald-200 sm:text-4xl"
            >
              {formatTimer(game.timeRemaining)}
            </div>
          </div>

          {game.isBossLevel && (
            <div
              className={`mt-1.5 w-48 rounded-2xl border px-3 py-1.5 shadow-2xl backdrop-blur-md sm:w-64 ${
                bossEnraged
                  ? 'border-red-400/90 bg-gradient-to-r from-red-950/90 via-rose-900/85 to-red-950/90 ring-1 ring-amber-300/50'
                  : 'border-rose-400/60 bg-slate-950/85'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-black text-rose-100 sm:text-[11px]">
                <span className="flex items-center gap-1">
                  <span>👑</span>
                  <span>{Text.hud.bossLabel}</span>
                </span>
                {bossEnraged && (
                  <span className="animate-pulse rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] text-white">
                    {Text.hud.bossEnraged}
                  </span>
                )}
                <span className="font-festive text-amber-300">
                  {game.bossDefeated
                    ? Text.hud.bossDefeatedBadge
                    : t(Text.hud.bossValue, { hp: game.bossHp, max: game.bossMaxHp })}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-black/65 ring-1 ring-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-300 transition-all duration-150"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}

          <div
            ref={grinchEl}
            className="np-hud-glass mt-1 rounded-full border-lime-300/50 px-2.5 py-0.5 font-festive text-[10px] font-bold text-lime-200 sm:text-xs"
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
            className="np-hud-glass pointer-events-auto mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-festive text-[10px] font-bold text-amber-100 sm:text-xs"
          >
            🎯
          </button>

          {game.targetHouseId !== null && game.phase === 'playing' && (
            <div className="np-btn-emerald animate-np-in mt-1.5 rounded-full px-3 py-0.5 font-festive text-[10px] font-black tracking-wider text-white sm:px-4 sm:py-1 sm:text-xs">
              ✨ {Text.hud.dropZoneReady}
            </div>
          )}
        </div>

        {/* TOP RIGHT: Quick Buttons + Radar Minimap + Corner Notifications */}
        <div className="flex min-w-0 flex-col items-end gap-1.5 sm:gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                pauseGame();
              }}
              aria-label={Text.hud.pauseBtn}
              className="np-hud-glass flex h-8 items-center gap-1 rounded-full px-2.5 font-festive text-xs font-bold text-white transition hover:brightness-125 sm:h-9 sm:px-3"
            >
              <span>⏸</span>
              <span className="hidden sm:inline">{Text.hud.pauseBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                openSubscreen('settings', 'paused');
              }}
              aria-label={Text.menu.settings}
              className="np-hud-glass flex h-8 w-8 items-center justify-center rounded-full text-sm text-white transition hover:brightness-125 sm:h-9 sm:w-9"
            >
              ⚙️
            </button>

            <button
              type="button"
              onClick={() => sound.toggleMute()}
              aria-label={muted ? Text.hud.soundOff : Text.hud.soundOn}
              className="np-hud-glass flex h-8 w-8 items-center justify-center rounded-full text-sm text-white transition hover:brightness-125 sm:h-9 sm:w-9"
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>

          {settings.showMinimap && <Minimap />}

          {/* Animated Top-Right Event Notifications */}
          {game.toasts.length > 0 && (
            <div className="pointer-events-none flex max-w-[180px] flex-col items-end gap-1 sm:max-w-[260px] sm:gap-1.5">
              {game.toasts.map((toast) => (
                <div
                  key={toast.id}
                  className={`animate-np-in rounded-2xl border px-3 py-1.5 text-right font-festive text-[10px] font-bold leading-snug shadow-xl backdrop-blur-md sm:text-xs ${
                    toast.kind === 'success'
                      ? 'border-emerald-300/65 bg-emerald-950/85 text-emerald-100'
                      : toast.kind === 'crash'
                        ? 'border-red-300/85 bg-red-700/90 text-white'
                        : 'border-rose-300/65 bg-rose-950/85 text-rose-100'
                  }`}
                >
                  {toast.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM BAR: Gift Bag, Illustrated Equipped Weapon & Boost Meter */}
      <div className={`flex flex-col items-center gap-1.5 ${touch ? 'mb-36 sm:mb-32' : ''}`}>
        <div className="np-hud-glass flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-2xl px-3 py-1.5 text-white sm:px-4 sm:py-2">
          {/* Gift Bag */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200 sm:text-xs">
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
            <div className="h-1.5 w-8 overflow-hidden rounded-full bg-slate-950/75 ring-1 ring-white/10 sm:w-12">
              <div ref={replenishBarEl} className="h-full bg-emerald-400 transition-all duration-100" style={{ width: '100%' }} />
            </div>
          </div>

          <div className="hidden h-5 w-px bg-sky-200/20 sm:block" />

          {/* Illustrated Equipped Rock Ammo Indicator */}
          <div className="flex items-center gap-2 rounded-xl border border-sky-200/20 bg-slate-950/55 px-2 py-0.5">
            <RockAmmoIllustration id={equippedRock.id} className="h-6 w-7 shrink-0" />
            <div className="leading-tight">
              <div className="font-festive text-[10px] font-black text-white">
                {Text.workshop[equippedRock.nameKey]} ({equippedRock.damage}x)
              </div>
              <div ref={rockReadyEl} className="font-festive text-[10px] font-black text-emerald-300">
                READY
              </div>
            </div>
          </div>

          <div className="hidden h-5 w-px bg-sky-200/20 sm:block" />

          {/* Boost Energy */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200 sm:text-xs">
              ⚡ {Text.hud.boostReady}
            </span>
            <div className="h-2 w-14 overflow-hidden rounded-full bg-slate-950/75 ring-1 ring-white/10 sm:w-20">
              <div
                ref={boostBarEl}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-100"
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </div>

        <div className="np-hud-glass max-w-[94vw] rounded-full px-3.5 py-1 text-center text-[10px] font-semibold text-sky-100/90 sm:text-[11px]">
          {touch ? Text.hud.hintMobile : Text.hud.hintDesktop}
        </div>
      </div>
    </div>
  );
}
