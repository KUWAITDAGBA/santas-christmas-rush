import { useEffect, useRef, useState } from 'react';
import { sound } from '../../game/audio';
import { LEVELS } from '../../game/levels';
import { Text, formatTimer, t } from '../../game/locale';
import {
  buyOrEquipOutfit,
  buyOrEquipRock,
  buyOrEquipSleigh,
  closeSubscreen,
  game,
  getActiveLevel,
  grinch,
  houses,
  loadout,
  openSubscreen,
  resumeGame,
  selectLevel,
  setPhase,
  startGame,
  startNextLevel,
  subscribeUI,
} from '../../game/state';
import {
  OUTFIT_UPGRADES,
  ROCK_UPGRADES,
  SLEIGH_UPGRADES,
  getOutfitUpgrade,
  getRockUpgrade,
  getSleighUpgrade,
} from '../../game/upgrades';
import {
  RealmIllustration,
  RockAmmoIllustration,
  SantaOutfitIllustration,
  SleighIllustration,
} from './GameArt';
import { SettingsPanel } from './SettingsPanel';

type ShopTab = 'sleigh' | 'outfit' | 'rock';

const FAIRY_COLORS = ['#ef4444', '#fbbf24', '#34d399', '#38bdf8', '#f472b6'];

function FairyLightsStrip() {
  return (
    <div className="pointer-events-none flex w-full items-center justify-around px-3 py-1" aria-hidden="true">
      {Array.from({ length: 14 }).map((_, i) => {
        const color = FAIRY_COLORS[i % FAIRY_COLORS.length];
        return (
          <span
            key={i}
            className="h-2 w-2 rounded-full opacity-90 sm:h-2.5 sm:w-2.5"
            style={{
              backgroundColor: color,
              boxShadow: `0 0 10px ${color}, 0 0 4px #ffffff`,
            }}
          />
        );
      })}
    </div>
  );
}

function AnimatedCoinPill({ coins }: { coins: number }) {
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
    <div
      className={`flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-b from-amber-400/25 to-amber-700/35 px-3 py-1 shadow-lg ${
        pop ? 'animate-coin-pop ring-2 ring-amber-300/80' : ''
      }`}
    >
      <span className="text-sm sm:text-base" aria-hidden="true">
        🪙
      </span>
      <span className="font-festive text-xs font-black tracking-wide text-amber-200 sm:text-sm">{coins}</span>
    </div>
  );
}

function StatBar({
  label,
  valueLabel,
  pct,
  barColor = 'from-sky-400 to-amber-300',
}: {
  label: string;
  valueLabel: string;
  pct: number;
  barColor?: string;
}) {
  const clamped = Math.max(8, Math.min(100, pct));
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[10px] font-bold">
        <span className="text-sky-100/80">{label}</span>
        <span className="font-festive text-amber-200">{valueLabel}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/75 ring-1 ring-white/10">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

function MenuBackdropSnow() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="animate-splash-snow absolute top-0 rounded-full bg-white/80 shadow-[0_0_6px_rgba(255,255,255,0.85)]"
          style={{
            left: `${(i * 19 + 5) % 98}%`,
            width: `${(i % 3) + 3}px`,
            height: `${(i % 3) + 3}px`,
            animationDuration: `${4.2 + (i % 5) * 1.1}s`,
            animationDelay: `${-(i * 0.65)}s`,
          }}
        />
      ))}
    </div>
  );
}

export function GameMenus() {
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [shopTab, setShopTab] = useState<ShopTab>('sleigh');
  const [quitNotice, setQuitNotice] = useState(false);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  useEffect(() => {
    const u1 = subscribeUI(() => setTick((n) => n + 1));
    const u2 = sound.subscribe(() => setMuted(sound.isMuted()));
    return () => {
      u1();
      u2();
    };
  }, []);

  if (game.phase === 'playing' || game.phase === 'crashing') return null;

  const activeLevel = getActiveLevel();
  const levelTitle = Text.levels[activeLevel.nameKey];

  const handleStart = (lvlId?: number) => {
    sound.unlock();
    sound.playButtonClick();
    startGame(lvlId);
  };

  const openWorkshop = (tab: ShopTab = 'sleigh', from?: 'menu' | 'paused') => {
    sound.unlock();
    sound.playButtonClick();
    setShopTab(tab);
    openSubscreen('workshop', from);
  };

  const triggerUnlockFlash = (id: string) => {
    setUnlockNotice(id);
    window.setTimeout(() => setUnlockNotice((prev) => (prev === id ? null : prev)), 1400);
  };

  // ---- SETTINGS SCREEN ----
  if (game.phase === 'settings') {
    return (
      <div className="fixed inset-0 z-40">
        <MenuBackdropSnow />
        <SettingsPanel />
      </div>
    );
  }

  // ---- PAUSE MENU ----
  if (game.phase === 'paused') {
    const defeatedVillains = grinch.units.filter((u) => u.status === 'defeated').length;
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5">
        <MenuBackdropSnow />
        <div className="np-panel animate-np-in relative w-full max-w-md overflow-hidden rounded-[28px] text-white">
          <FairyLightsStrip />
          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/40 bg-sky-500/20 px-3 py-0.5 font-festive text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  {activeLevel.badge} · {levelTitle}
                </span>
                <h2 className="text-arcade-stroke mt-1.5 font-festive text-2xl font-black tracking-wide text-amber-300 sm:text-3xl">
                  {Text.pause.title}
                </h2>
                <p className="mt-0.5 text-xs text-sky-100/80">{Text.pause.subtitle}</p>
              </div>
              <AnimatedCoinPill coins={loadout.coins} />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="np-card rounded-2xl p-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-sky-200/75">{Text.hud.giftsLabel}</div>
                <div className="font-festive text-base font-black text-emerald-300">
                  {game.deliveredCount}/{houses.length}
                </div>
              </div>
              <div className="np-card rounded-2xl p-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-sky-200/75">{Text.hud.villainsRemainingLabel}</div>
                <div className="font-festive text-base font-black text-amber-300">
                  {defeatedVillains}/{grinch.units.length}
                </div>
              </div>
              <div className="np-card rounded-2xl p-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-sky-200/75">{Text.hud.scoreLabel}</div>
                <div className="font-festive text-base font-black text-white">{game.score}</div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  resumeGame();
                }}
                className="np-btn-emerald w-full rounded-2xl py-3 font-festive text-base font-black tracking-wide text-white transition hover:brightness-110 active:translate-y-0.5"
              >
                ▶ {Text.pause.resume}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => openWorkshop('sleigh', 'paused')}
                  className="np-btn-gold rounded-2xl py-2.5 font-festive text-sm font-black text-slate-950 transition hover:brightness-110 active:translate-y-0.5"
                >
                  🛠️ {Text.pause.workshop}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    openSubscreen('settings', 'paused');
                  }}
                  className="np-btn-glass rounded-2xl py-2.5 font-festive text-sm font-bold text-white transition hover:bg-white/15 active:translate-y-0.5"
                >
                  ⚙️ {Text.pause.settings}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStart(activeLevel.id)}
                  className="np-btn-glass rounded-2xl py-2.5 font-festive text-sm font-bold text-amber-200 transition hover:bg-white/15 active:translate-y-0.5"
                >
                  🔄 {Text.pause.restart}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButtonClick();
                    setPhase('menu');
                  }}
                  className="np-btn-crimson rounded-2xl py-2.5 font-festive text-sm font-bold text-white transition hover:brightness-110 active:translate-y-0.5"
                >
                  🏠 {Text.pause.quitMenu}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- MAIN MENU (Reference Hub Layout over Open Live 3D Christmas Village) ----
  if (game.phase === 'menu') {
    const equippedSleigh = getSleighUpgrade(loadout.equippedSleigh);
    const equippedOutfit = getOutfitUpgrade(loadout.equippedOutfit);
    const equippedRock = getRockUpgrade(loadout.equippedRock);
    const clearedCount = loadout.completedLevels.length;
    const frontierLevel = getLevelConfigSafe(loadout.highestUnlockedLevel);
    const sleighTier = SLEIGH_UPGRADES.findIndex((s) => s.id === equippedSleigh.id) + 1;
    const seasonPct = Math.max(18, Math.round((Math.max(1, clearedCount) / LEVELS.length) * 100));

    return (
      <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
        <MenuBackdropSnow />

        {/* TOP HEADER + SEASON EXPEDITION CREST + SIDE FLOATING BADGES */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col gap-2 px-3 pt-2.5 sm:px-5 sm:pt-3.5">
          {/* Top Row: Profile Ribbon (Left) + Realm Progress, Coins, Settings & Sound (Right) */}
          <div className="flex items-center justify-between gap-2">
            {/* Profile Ribbon */}
            <div className="flex items-center gap-2 rounded-2xl border border-indigo-200/40 bg-gradient-to-r from-violet-700/90 via-indigo-700/90 to-purple-700/90 py-1 pl-1.5 pr-3.5 text-white shadow-[0_6px_18px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-200/70 bg-gradient-to-br from-rose-500 to-red-700 text-base shadow-inner sm:h-9 sm:w-9 sm:text-lg">
                🎅
              </div>
              <div className="leading-tight">
                <div className="font-festive text-xs font-black tracking-wide text-white sm:text-sm">
                  {Text.menu.profileName}
                </div>
                <div className="font-festive text-[11px] font-bold text-amber-300">⭐ {game.bestScore}</div>
              </div>
            </div>

            {/* Right Pills & Quick Gear */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('levels', 'menu');
                }}
                className="np-hud-glass flex items-center gap-1 rounded-full px-2.5 py-1 font-festive text-xs font-black text-sky-200 transition hover:brightness-125"
              >
                <span aria-hidden="true">🎄</span>
                <span>
                  {clearedCount}/{LEVELS.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openWorkshop('sleigh', 'menu')}
                className="transition hover:scale-105"
                title={Text.workshop.title}
              >
                <AnimatedCoinPill coins={loadout.coins} />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('settings', 'menu');
                }}
                aria-label={Text.menu.settings}
                className="np-btn-glass flex h-8 w-8 items-center justify-center rounded-full text-sm text-white transition hover:brightness-125 sm:h-9 sm:w-9"
              >
                ⚙️
              </button>

              <button
                type="button"
                onClick={() => sound.toggleMute()}
                aria-label={muted ? Text.menu.soundOff : Text.menu.soundOn}
                className="np-btn-glass flex h-8 w-8 items-center justify-center rounded-full text-sm text-white transition hover:brightness-125 sm:h-9 sm:w-9"
              >
                {muted ? '🔇' : '🔊'}
              </button>
            </div>
          </div>

          {quitNotice && (
            <div className="np-hud-glass animate-np-in mx-auto rounded-full border border-emerald-300/50 px-4 py-1 font-festive text-xs font-bold text-emerald-200">
              ✨ {Text.menu.quitToast}
            </div>
          )}

          {/* Wide Frosted Title & Expedition Banner (Matches Reference Season Card) */}
          <div className="np-panel animate-np-in relative overflow-hidden rounded-[22px] px-3.5 pb-2.5 pt-1 text-center sm:px-5 sm:pb-3">
            <FairyLightsStrip />
            <h1 className="text-arcade-stroke bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text font-festive text-xl font-black tracking-wide text-transparent sm:text-3xl">
              {Text.menu.title}
            </h1>
            <div className="mt-1.5 flex items-center justify-between gap-2.5 text-left">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-sky-200/90 sm:text-[11px]">
                  <span className="truncate">❄️ {Text.menu.seasonTitle}</span>
                  <span className="shrink-0 text-amber-300">
                    {activeLevel.badge} · {levelTitle}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-950/75 ring-1 ring-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-yellow-200 transition-all duration-300"
                    style={{ width: `${seasonPct}%` }}
                  />
                </div>
              </div>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-amber-300/60 bg-gradient-to-br from-sky-500/40 to-indigo-700/60 font-festive text-xs font-black text-amber-200 shadow-inner">
                {activeLevel.id}
              </span>
            </div>
          </div>

          {/* Floating Left & Right Side Action Emblems around Open Center Village */}
          <div className="pointer-events-none flex items-start justify-between px-0.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.playButtonClick();
                openSubscreen('levels', 'menu');
              }}
              className="pointer-events-auto group flex flex-col items-center gap-0.5"
            >
              <div className="np-hud-glass relative flex h-11 w-11 items-center justify-center rounded-full border-amber-300/55 text-lg transition group-hover:scale-105 sm:h-12 sm:w-12 sm:text-xl">
                <span>🗺️</span>
                <span className="absolute -right-1 -top-1 rounded-full bg-rose-500 px-1.5 py-0.2 font-festive text-[9px] font-black text-white shadow">
                  {activeLevel.badge}
                </span>
              </div>
              <span className="text-arcade-stroke font-festive text-[10px] font-black tracking-wide text-amber-200">
                {Text.menu.missionsChip}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleStart(frontierLevel.id)}
              className="pointer-events-auto group flex flex-col items-center gap-0.5"
            >
              <div className="np-btn-gold relative flex h-11 w-11 items-center justify-center rounded-full text-lg text-slate-950 transition group-hover:scale-105 sm:h-12 sm:w-12 sm:text-xl">
                <span>▶</span>
                <span className="absolute -right-1 -top-1 rounded-full bg-emerald-600 px-1.5 py-0.2 font-festive text-[9px] font-black text-white shadow">
                  {frontierLevel.badge}
                </span>
              </div>
              <span className="text-arcade-stroke font-festive text-[10px] font-black tracking-wide text-emerald-200">
                {Text.menu.continueCta}
              </span>
            </button>
          </div>
        </div>

        {/* CENTER OPEN SKY WINDOW: Live animated 3D Christmas Village, Falling Snow, Lit Tree & Flying Santa */}

        {/* BOTTOM DOCK: Mini Left Loadout Card + 5-Slot Reference Deck + Crisp Bottom Navigation Strip */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-2.5 sm:px-5">
            {/* Compact Corner Pills above Deck (matches bottom-left widget + Guide above dock) */}
            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => openWorkshop('rock', 'menu')}
                className="np-hud-glass flex items-center gap-2 rounded-2xl border-amber-300/45 px-2.5 py-1.5 text-left transition hover:brightness-115"
              >
                <RockAmmoIllustration id={equippedRock.id} className="h-8 w-8 shrink-0" />
                <div className="leading-tight">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-sky-300">Active Ammo</div>
                  <div className="font-festive text-[11px] font-black text-amber-200">
                    {Text.workshop[equippedRock.nameKey]} · {equippedRock.damage}x
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('howto', 'menu');
                }}
                className="np-hud-glass flex items-center gap-1.5 rounded-full px-3 py-1.5 font-festive text-[11px] font-bold text-amber-200 transition hover:brightness-125"
              >
                <span>📖</span>
                <span>{Text.menu.guideChip}</span>
              </button>
            </div>

            {/* Reference 5-Slot Deck: [Sleigh] [Outfit] [ HERO PLAY BUTTON ] [Ammo] [Realm] */}
            <div className="flex items-end justify-center gap-1.5 sm:gap-2.5">
              {/* Slot 1: Sleigh */}
              <button
                type="button"
                onClick={() => openWorkshop('sleigh', 'menu')}
                className="np-card relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl p-1 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-slate-900 bg-amber-300 px-1 font-festive text-[9px] font-black text-slate-950 shadow">
                  L{sleighTier}
                </span>
                <SleighIllustration id={equippedSleigh.id} className="h-10 w-12 sm:h-12 sm:w-16" />
                <span className="font-festive text-[9px] font-bold text-sky-100 sm:text-[11px]">
                  {Text.workshop.tabSleigh}
                </span>
              </button>

              {/* Slot 2: Santa Cloth */}
              <button
                type="button"
                onClick={() => openWorkshop('outfit', 'menu')}
                className="np-card relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl p-1 sm:h-20 sm:w-20"
              >
                <SantaOutfitIllustration id={equippedOutfit.id} className="h-10 w-10 sm:h-12 sm:w-12" />
                <span className="truncate font-festive text-[9px] font-bold text-sky-100 sm:text-[11px]">
                  Cloth
                </span>
              </button>

              {/* Center Hero Emerald PLAY MISSION CTA (Reference Green BATTLE Button) */}
              <button
                type="button"
                aria-label={t(Text.menu.startGame, { level: levelTitle })}
                onClick={() => handleStart(activeLevel.id)}
                className="np-btn-emerald animate-hub-cta flex h-20 min-w-[122px] flex-col items-center justify-center rounded-[26px] px-4 text-white transition hover:brightness-110 active:translate-y-1 sm:h-24 sm:min-w-[168px] sm:px-6"
              >
                <span className="text-xl drop-shadow sm:text-2xl" aria-hidden="true">
                  🛷✨
                </span>
                <span className="text-arcade-stroke font-festive text-sm font-black tracking-wider sm:text-lg">
                  {Text.menu.playCta}
                </span>
              </button>

              {/* Slot 3: Weapon / Rock */}
              <button
                type="button"
                onClick={() => openWorkshop('rock', 'menu')}
                className="np-card relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl p-1 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-slate-900 bg-sky-300 px-1 font-festive text-[9px] font-black text-slate-950 shadow">
                  {equippedRock.damage}x
                </span>
                <RockAmmoIllustration id={equippedRock.id} className="h-10 w-10 sm:h-12 sm:w-12" />
                <span className="font-festive text-[9px] font-bold text-sky-100 sm:text-[11px]">Ammo</span>
              </button>

              {/* Slot 4: Active Realm */}
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('levels', 'menu');
                }}
                className="np-card relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl p-1 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-slate-900 bg-rose-500 px-1 font-festive text-[9px] font-black text-white shadow">
                  {activeLevel.badge}
                </span>
                <RealmIllustration
                  theme={activeLevel.theme}
                  isBoss={activeLevel.isBossLevel}
                  className="h-9 w-12 sm:h-11 sm:w-16"
                />
                <span className="mt-0.5 font-festive text-[9px] font-bold text-sky-100 sm:text-[11px]">Realm</span>
              </button>
            </div>
          </div>

          {/* Full-Width Frosted Bottom Tab Bar (Matches Reference Bottom Dock) */}
          <div className="np-hud-glass w-full border-x-0 border-b-0 border-t border-sky-200/25 px-2 py-1.5">
            <div className="mx-auto grid max-w-2xl grid-cols-5 gap-1">
              <button
                type="button"
                onClick={() => openWorkshop('sleigh', 'menu')}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[10px] font-bold text-amber-200 transition hover:bg-white/10 sm:text-xs"
              >
                <span className="text-base sm:text-lg">🛠️</span>
                <span>{Text.menu.upgradeCta}</span>
              </button>
              <button
                type="button"
                onClick={() => handleStart(frontierLevel.id)}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[10px] font-bold text-emerald-300 transition hover:bg-white/10 sm:text-xs"
              >
                <span className="text-base sm:text-lg">▶</span>
                <span>{Text.menu.continueCta}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('levels', 'menu');
                }}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[10px] font-bold text-sky-200 transition hover:bg-white/10 sm:text-xs"
              >
                <span className="text-base sm:text-lg">🗺️</span>
                <span>{Text.menu.missionsChip}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  openSubscreen('settings', 'menu');
                }}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[10px] font-bold text-white transition hover:bg-white/10 sm:text-xs"
              >
                <span className="text-base sm:text-lg">⚙️</span>
                <span>{Text.menu.settingsChip}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  setPhase('menu');
                  setQuitNotice(true);
                  window.setTimeout(() => setQuitNotice(false), 2600);
                }}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[10px] font-bold text-rose-300 transition hover:bg-white/10 sm:text-xs"
              >
                <span className="text-base sm:text-lg">🚪</span>
                <span>{Text.menu.quitChip}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- MISSIONS & LEVEL SELECT ----
  if (game.phase === 'levels') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5">
        <MenuBackdropSnow />
        <div className="np-panel animate-np-in relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] text-white">
          <FairyLightsStrip />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/15 px-5 py-3.5 sm:px-6">
            <div>
              <h2 className="text-arcade-stroke font-festive text-2xl font-black text-amber-300 sm:text-3xl">
                🗺️ {Text.levels.title}
              </h2>
              <p className="text-xs text-sky-100/80 sm:text-sm">{Text.levels.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <AnimatedCoinPill coins={loadout.coins} />
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  closeSubscreen();
                }}
                className="np-btn-glass rounded-full px-4 py-1.5 font-festive text-xs font-bold text-white transition hover:brightness-125 sm:text-sm"
              >
                {Text.howToPlay.back}
              </button>
            </div>
          </div>

          <div className="grid gap-3.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6">
            {LEVELS.map((lvl) => {
              const isSelected = loadout.selectedLevel === lvl.id;
              const isDone = loadout.completedLevels.includes(lvl.id);
              const rosterParts = [`${lvl.villainRoster.grinch} Grinches`];
              if (lvl.villainRoster.scrooge > 0) rosterParts.push(`${lvl.villainRoster.scrooge} Scrooge`);
              if (lvl.villainRoster.cookie > 0) rosterParts.push(`${lvl.villainRoster.cookie} Cookie Monster`);
              const roster = rosterParts.join(' + ');

              return (
                <div
                  key={lvl.id}
                  className={`np-card flex flex-col justify-between rounded-3xl p-4 ${
                    isSelected ? 'np-glow-selected border-amber-300/90' : lvl.isBossLevel ? 'border-rose-400/50' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-festive text-[11px] font-black uppercase ${
                          lvl.isBossLevel
                            ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white'
                            : 'bg-sky-500/35 text-sky-100 ring-1 ring-sky-300/40'
                        }`}
                      >
                        {lvl.isBossLevel ? `👑 ${Text.levels.bossTag}` : `Realm ${lvl.id}`}
                      </span>
                      <div className="flex gap-1.5 font-festive text-[11px] font-bold">
                        {isDone && (
                          <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-emerald-300">
                            ✓ {Text.levels.completed}
                          </span>
                        )}
                        {isSelected && (
                          <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-amber-300">
                            ★ {Text.levels.selected}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <RealmIllustration
                        theme={lvl.theme}
                        isBoss={lvl.isBossLevel}
                        className="h-20 w-28 shrink-0 shadow-lg"
                      />
                      <div className="min-w-0">
                        <h3 className="font-festive text-lg font-black text-white">{Text.levels[lvl.nameKey]}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-sky-100/80">{Text.levels[lvl.descKey]}</p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-2xl border border-white/10 bg-slate-950/55 px-3 py-2 text-[11px] font-bold text-amber-200/95">
                      {lvl.isBossLevel
                        ? t(Text.levels.bossStatsRow, { houses: lvl.houseCount, roster, coins: lvl.clearCoinBonus })
                        : t(Text.levels.statsRow, { houses: lvl.houseCount, roster, coins: lvl.clearCoinBonus })}
                    </div>
                  </div>

                  <div className="mt-3.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.unlock();
                        sound.playButtonClick();
                        selectLevel(lvl.id);
                      }}
                      className="np-btn-glass flex-1 rounded-2xl py-2 font-festive text-xs font-bold text-white transition hover:brightness-125"
                    >
                      {isSelected ? `✓ ${Text.levels.selected}` : Text.levels.previewScene}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStart(lvl.id)}
                      className={`flex-1 rounded-2xl py-2 font-festive text-xs font-black text-white transition hover:brightness-110 active:translate-y-0.5 ${
                        lvl.isBossLevel ? 'np-btn-crimson' : 'np-btn-emerald'
                      }`}
                    >
                      ▶ {Text.levels.playLevel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---- NORTH POLE WORKSHOP ----
  if (game.phase === 'workshop') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5">
        <MenuBackdropSnow />
        <div className="np-panel animate-np-in relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] text-white">
          <FairyLightsStrip />

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/15 px-5 py-3.5 sm:px-6">
            <div>
              <h2 className="text-arcade-stroke font-festive text-2xl font-black text-amber-300 sm:text-3xl">
                🛠️ {Text.workshop.title}
              </h2>
              <p className="text-xs text-sky-100/80 sm:text-sm">{Text.workshop.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <AnimatedCoinPill coins={loadout.coins} />
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  closeSubscreen();
                }}
                className="np-btn-glass rounded-full px-4 py-1.5 font-festive text-xs font-bold text-white transition hover:brightness-125 sm:text-sm"
              >
                {Text.howToPlay.back}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-2 border-b border-sky-200/10 bg-slate-950/40 px-4 py-3 sm:px-6">
            {(
              [
                { id: 'sleigh', label: Text.workshop.tabSleigh, icon: '🛷' },
                { id: 'outfit', label: Text.workshop.tabOutfit, icon: '🧥' },
                { id: 'rock', label: Text.workshop.tabRock, icon: '🪨' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  setShopTab(tab.id);
                }}
                className={`rounded-2xl py-2 font-festive text-xs font-black tracking-wide transition sm:text-sm ${
                  shopTab === tab.id
                    ? 'np-btn-gold text-slate-950 shadow-lg'
                    : 'np-btn-glass text-sky-100 hover:brightness-125'
                }`}
              >
                <span className="mr-1.5" aria-hidden="true">
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Illustrated Upgrade Cards */}
          <div className="grid gap-3.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6">
            {shopTab === 'sleigh' &&
              SLEIGH_UPGRADES.map((item) => {
                const unlocked = loadout.unlockedSleighs.includes(item.id);
                const equipped = loadout.equippedSleigh === item.id;
                const canBuy = loadout.coins >= item.cost;
                const isNew = unlockNotice === item.id;
                return (
                  <div
                    key={item.id}
                    className={`np-card flex flex-col justify-between rounded-3xl p-4 ${
                      equipped ? 'np-glow-selected border-amber-300' : ''
                    } ${isNew ? 'ring-2 ring-emerald-400' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-festive text-lg font-black text-white">{Text.workshop[item.nameKey]}</div>
                          <div className="mt-0.5 text-[11px] text-sky-100/80">{Text.workshop[item.perkKey]}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-festive text-[11px] font-black ${
                            equipped
                              ? 'bg-emerald-500 text-white'
                              : unlocked
                                ? 'bg-sky-500/30 text-sky-200'
                                : 'bg-amber-400/20 text-amber-200'
                          }`}
                        >
                          {equipped ? `★ ${Text.workshop.equipped}` : unlocked ? 'Owned' : `🪙 ${item.cost}`}
                        </span>
                      </div>

                      <div className="my-3 flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/55 p-3">
                        <SleighIllustration id={item.id} className="h-20 w-28 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <StatBar
                            label={Text.workshop.statSpeed}
                            valueLabel={`${Math.round(item.speedMult * 100)}%`}
                            pct={(item.speedMult / 1.35) * 100}
                            barColor="from-sky-400 to-cyan-300"
                          />
                          <StatBar
                            label={Text.workshop.statArmor}
                            valueLabel={`${item.maxHealth} HP`}
                            pct={(item.maxHealth / 150) * 100}
                            barColor="from-emerald-400 to-lime-300"
                          />
                          <StatBar
                            label={Text.workshop.statCapacity}
                            valueLabel={`${item.maxPresents}`}
                            pct={(item.maxPresents / 8) * 100}
                            barColor="from-amber-400 to-yellow-300"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped || (!unlocked && !canBuy)}
                      onClick={() => {
                        sound.unlock();
                        if (buyOrEquipSleigh(item.id)) {
                          sound.playDeliverySuccess(true);
                          if (!unlocked) triggerUnlockFlash(item.id);
                        } else {
                          sound.playButtonClick();
                        }
                      }}
                      className={`w-full rounded-2xl py-2.5 font-festive text-xs font-black tracking-wide transition ${
                        equipped
                          ? 'cursor-default border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                          : unlocked
                            ? 'np-btn-emerald text-white hover:brightness-110'
                            : canBuy
                              ? 'np-btn-gold text-slate-950 hover:brightness-110'
                              : 'cursor-not-allowed border border-white/10 bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      {equipped
                        ? `✓ ${Text.workshop.equipped}`
                        : unlocked
                          ? Text.workshop.equip
                          : canBuy
                            ? t(Text.workshop.buy, { cost: item.cost })
                            : `🔒 ${t(Text.workshop.needCoins, { cost: item.cost })}`}
                    </button>
                  </div>
                );
              })}

            {shopTab === 'outfit' &&
              OUTFIT_UPGRADES.map((item) => {
                const unlocked = loadout.unlockedOutfits.includes(item.id);
                const equipped = loadout.equippedOutfit === item.id;
                const canBuy = loadout.coins >= item.cost;
                const isNew = unlockNotice === item.id;
                return (
                  <div
                    key={item.id}
                    className={`np-card flex flex-col justify-between rounded-3xl p-4 ${
                      equipped ? 'np-glow-selected border-amber-300' : ''
                    } ${isNew ? 'ring-2 ring-emerald-400' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-festive text-lg font-black text-white">{Text.workshop[item.nameKey]}</div>
                          <div className="mt-0.5 text-[11px] text-sky-100/80">{Text.workshop[item.perkKey]}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-festive text-[11px] font-black ${
                            equipped
                              ? 'bg-emerald-500 text-white'
                              : unlocked
                                ? 'bg-sky-500/30 text-sky-200'
                                : 'bg-amber-400/20 text-amber-200'
                          }`}
                        >
                          {equipped ? `★ ${Text.workshop.equipped}` : unlocked ? 'Owned' : `🪙 ${item.cost}`}
                        </span>
                      </div>

                      <div className="my-3 flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/55 p-3">
                        <SantaOutfitIllustration id={item.id} className="h-20 w-24 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <StatBar
                            label={Text.workshop.statScore}
                            valueLabel={`${Math.round(item.scoreMult * 100)}%`}
                            pct={(item.scoreMult / 1.45) * 100}
                            barColor="from-amber-400 to-yellow-300"
                          />
                          <StatBar
                            label={Text.workshop.statMagnet}
                            valueLabel={`+${Math.round((item.deliveryRadiusMult - 1) * 100)}%`}
                            pct={(item.deliveryRadiusMult / 1.3) * 100}
                            barColor="from-emerald-400 to-teal-300"
                          />
                          <StatBar
                            label={Text.workshop.statReplenish}
                            valueLabel={`${Math.round(item.replenishMult * 100)}%`}
                            pct={(item.replenishMult / 1.45) * 100}
                            barColor="from-sky-400 to-indigo-300"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped || (!unlocked && !canBuy)}
                      onClick={() => {
                        sound.unlock();
                        if (buyOrEquipOutfit(item.id)) {
                          sound.playDeliverySuccess(true);
                          if (!unlocked) triggerUnlockFlash(item.id);
                        } else {
                          sound.playButtonClick();
                        }
                      }}
                      className={`w-full rounded-2xl py-2.5 font-festive text-xs font-black tracking-wide transition ${
                        equipped
                          ? 'cursor-default border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                          : unlocked
                            ? 'np-btn-emerald text-white hover:brightness-110'
                            : canBuy
                              ? 'np-btn-gold text-slate-950 hover:brightness-110'
                              : 'cursor-not-allowed border border-white/10 bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      {equipped
                        ? `✓ ${Text.workshop.equipped}`
                        : unlocked
                          ? Text.workshop.equip
                          : canBuy
                            ? t(Text.workshop.buy, { cost: item.cost })
                            : `🔒 ${t(Text.workshop.needCoins, { cost: item.cost })}`}
                    </button>
                  </div>
                );
              })}

            {shopTab === 'rock' &&
              ROCK_UPGRADES.map((item) => {
                const unlocked = loadout.unlockedRocks.includes(item.id);
                const equipped = loadout.equippedRock === item.id;
                const canBuy = loadout.coins >= item.cost;
                const isNew = unlockNotice === item.id;
                const fireRatePct = ((1 / item.cooldownMult) / (1 / 0.56)) * 100;
                return (
                  <div
                    key={item.id}
                    className={`np-card flex flex-col justify-between rounded-3xl p-4 ${
                      equipped ? 'np-glow-selected border-amber-300' : ''
                    } ${isNew ? 'ring-2 ring-emerald-400' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-festive text-lg font-black text-white">{Text.workshop[item.nameKey]}</div>
                          <div className="mt-0.5 text-[11px] text-sky-100/80">{Text.workshop[item.perkKey]}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-festive text-[11px] font-black ${
                            equipped
                              ? 'bg-emerald-500 text-white'
                              : unlocked
                                ? 'bg-sky-500/30 text-sky-200'
                                : 'bg-amber-400/20 text-amber-200'
                          }`}
                        >
                          {equipped ? `★ ${Text.workshop.equipped}` : unlocked ? 'Owned' : `🪙 ${item.cost}`}
                        </span>
                      </div>

                      <div className="my-3 flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/55 p-3">
                        <RockAmmoIllustration id={item.id} className="h-20 w-24 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <StatBar
                            label={Text.workshop.statDamage}
                            valueLabel={`${item.damage} DMG`}
                            pct={(item.damage / 3) * 100}
                            barColor="from-rose-400 to-amber-300"
                          />
                          <StatBar
                            label={Text.workshop.statFireRate}
                            valueLabel={`${Math.round((1 / item.cooldownMult) * 100)}%`}
                            pct={fireRatePct}
                            barColor="from-sky-400 to-cyan-300"
                          />
                          <StatBar
                            label={Text.workshop.statBlast}
                            valueLabel={item.splashRadius > 0 ? `${item.splashRadius}m` : 'Single'}
                            pct={item.splashRadius > 0 ? (item.splashRadius / 12) * 100 : 12}
                            barColor="from-amber-400 to-orange-400"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped || (!unlocked && !canBuy)}
                      onClick={() => {
                        sound.unlock();
                        if (buyOrEquipRock(item.id)) {
                          sound.playDeliverySuccess(true);
                          if (!unlocked) triggerUnlockFlash(item.id);
                        } else {
                          sound.playButtonClick();
                        }
                      }}
                      className={`w-full rounded-2xl py-2.5 font-festive text-xs font-black tracking-wide transition ${
                        equipped
                          ? 'cursor-default border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                          : unlocked
                            ? 'np-btn-emerald text-white hover:brightness-110'
                            : canBuy
                              ? 'np-btn-gold text-slate-950 hover:brightness-110'
                              : 'cursor-not-allowed border border-white/10 bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      {equipped
                        ? `✓ ${Text.workshop.equipped}`
                        : unlocked
                          ? Text.workshop.equip
                          : canBuy
                            ? t(Text.workshop.buy, { cost: item.cost })
                            : `🔒 ${t(Text.workshop.needCoins, { cost: item.cost })}`}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    );
  }

  // ---- HOW TO PLAY ----
  if (game.phase === 'howto') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5">
        <MenuBackdropSnow />
        <div className="np-panel animate-np-in relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] text-white">
          <FairyLightsStrip />
          <div className="overflow-y-auto p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-arcade-stroke font-festive text-2xl font-black text-amber-300 sm:text-3xl">
                📖 {Text.howToPlay.title}
              </h2>
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  closeSubscreen();
                }}
                className="np-btn-glass rounded-full px-4 py-1.5 font-festive text-xs font-bold text-white transition hover:brightness-125"
              >
                {Text.howToPlay.back}
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="np-card rounded-2xl p-4">
                <h3 className="font-festive text-sm font-black uppercase tracking-wider text-sky-300">
                  🎮 {Text.howToPlay.controlsHeading}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-sky-50/90">{Text.howToPlay.controlsDesktop}</p>
                <p className="mt-2 border-t border-white/10 pt-2 text-xs leading-relaxed text-sky-100/75">
                  {Text.howToPlay.controlsMobile}
                </p>
              </div>

              <div className="np-card rounded-2xl p-4">
                <h3 className="font-festive text-sm font-black uppercase tracking-wider text-emerald-300">
                  🎁 {Text.howToPlay.rulesHeading}
                </h3>
                <ul className="mt-2 space-y-2 text-xs leading-relaxed text-sky-50/90">
                  <li>🎁 {Text.howToPlay.ruleDelivery}</li>
                  <li>🪙 {Text.howToPlay.ruleBonus}</li>
                  <li>👾 {Text.howToPlay.ruleGrinch}</li>
                  <li className="text-rose-300">⚠️ {Text.howToPlay.ruleCrash}</li>
                </ul>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  closeSubscreen();
                }}
                className="np-btn-glass rounded-2xl px-6 py-3 font-festive text-sm font-bold text-white transition hover:brightness-125"
              >
                {Text.howToPlay.back}
              </button>
              <button
                type="button"
                onClick={() => handleStart(activeLevel.id)}
                className="np-btn-emerald flex-1 rounded-2xl py-3 font-festive text-base font-black text-white transition hover:brightness-110"
              >
                🛷 {Text.howToPlay.startNow}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- VICTORY & DEFEAT (GAME OVER) ----
  const isComplete = game.endReason === 'complete';
  const isCrash = game.endReason === 'crash';
  const defeatedVillains = grinch.units.filter((u) => u.status === 'defeated').length;
  const heading = isComplete
    ? Text.gameOver.titleComplete
    : isCrash
      ? Text.gameOver.titleCrash
      : Text.gameOver.titleTimeout;
  const subtitle = isComplete
    ? Text.gameOver.subtitleComplete
    : isCrash
      ? Text.gameOver.subtitleCrash
      : Text.gameOver.subtitleTimeout;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5">
      <MenuBackdropSnow />
      <div className="np-panel animate-np-in relative w-full max-w-lg overflow-hidden rounded-[28px] text-white">
        <FairyLightsStrip />
        <div className="p-5 text-center sm:p-7">
          <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/55 px-3 py-2">
            <RealmIllustration theme={activeLevel.theme} isBoss={activeLevel.isBossLevel} className="h-14 w-20" />
            <div className="text-left">
              <div className="font-festive text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {activeLevel.badge} · {levelTitle}
              </div>
              <h2
                className={`text-arcade-stroke font-festive text-2xl font-black sm:text-3xl ${
                  isComplete ? 'text-emerald-300' : isCrash ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                {heading}
              </h2>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-sky-100/85 sm:text-sm">{subtitle}</p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-3">
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.finalScore}</div>
              <div className="font-festive text-xl font-black text-amber-300">{game.score}</div>
            </div>
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.giftsDelivered}</div>
              <div className="font-festive text-xl font-black text-emerald-300">
                {game.deliveredCount} / {houses.length}
              </div>
            </div>
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.villainsDefeated}</div>
              <div className="font-festive text-xl font-black text-lime-300">
                {defeatedVillains} / {grinch.units.length}
              </div>
            </div>
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.bestStreak}</div>
              <div className="font-festive text-xl font-black text-sky-300">x{game.bestStreak}</div>
            </div>
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.coinsEarned}</div>
              <div className="font-festive text-xl font-black text-amber-200">+{game.coinsEarned}</div>
            </div>
            <div className="np-card rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-sky-200/70">{Text.gameOver.timeRemaining}</div>
              <div className="font-festive text-xl font-black text-white">{formatTimer(game.timeRemaining)}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {isComplete && (
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playButtonClick();
                  startNextLevel();
                }}
                className="np-btn-emerald w-full rounded-2xl py-3 font-festive text-base font-black text-white transition hover:brightness-110"
              >
                {activeLevel.id < 4 ? `▶ ${Text.gameOver.nextLevel}` : '🔄 Play Campaign Again'}
              </button>
            )}
            <button
              type="button"
              onClick={() => openWorkshop('sleigh', 'menu')}
              className="np-btn-gold flex-1 rounded-2xl py-2.5 font-festive text-sm font-black text-slate-950 transition hover:brightness-110"
            >
              🛠️ {Text.gameOver.workshop} ({loadout.coins})
            </button>
            <button
              type="button"
              onClick={() => handleStart(activeLevel.id)}
              className="np-btn-crimson flex-1 rounded-2xl py-2.5 font-festive text-sm font-black text-white transition hover:brightness-110"
            >
              🔄 {Text.gameOver.playAgain}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playButtonClick();
                setPhase('menu');
              }}
              className="np-btn-glass flex-1 rounded-2xl py-2.5 font-festive text-sm font-bold text-white transition hover:brightness-125"
            >
              🏠 {Text.gameOver.mainMenu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function getLevelConfigSafe(levelId: number) {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}
