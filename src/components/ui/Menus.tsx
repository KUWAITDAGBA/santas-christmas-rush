import { useEffect, useState } from 'react';
import { sound } from '../../game/audio';
import { LEVELS, getLevelConfig } from '../../game/levels';
import { Text, formatTimer, t } from '../../game/locale';
import {
  buyOrEquipOutfit,
  buyOrEquipRock,
  buyOrEquipSleigh,
  game,
  getActiveLevel,
  grinch,
  houses,
  loadout,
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

type ShopTab = 'sleigh' | 'outfit' | 'rock';

export function GameMenus() {
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [shopTab, setShopTab] = useState<ShopTab>('sleigh');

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

  const handlePhase = (phase: 'menu' | 'howto' | 'workshop' | 'levels') => {
    sound.unlock();
    sound.playButtonClick();
    setPhase(phase);
  };

  const openWorkshop = (tab: ShopTab = 'sleigh') => {
    setShopTab(tab);
    handlePhase('workshop');
  };

  // ---- MAIN MENU (Reference Hub Layout over Open Live 3D Village) ----
  if (game.phase === 'menu') {
    const equippedSleigh = getSleighUpgrade(loadout.equippedSleigh);
    const equippedOutfit = getOutfitUpgrade(loadout.equippedOutfit);
    const equippedRock = getRockUpgrade(loadout.equippedRock);
    const clearedCount = loadout.completedLevels.length;
    const seasonPct = Math.max(12, Math.round((Math.max(1, clearedCount) / LEVELS.length) * 100));
    const sleighTier = SLEIGH_UPGRADES.findIndex((s) => s.id === equippedSleigh.id) + 1;
    const rockTier = ROCK_UPGRADES.findIndex((r) => r.id === equippedRock.id) + 1;

    return (
      <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
        {/* TOP HUD HEADER + SEASON BANNER */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col gap-2.5 px-3 pt-3 sm:px-5 sm:pt-4">
          {/* Top Row: Profile Ribbon (Left) + Realms/Coins/Sound (Right) */}
          <div className="flex items-center justify-between gap-2">
            {/* Profile Pill */}
            <div className="flex items-center gap-2 rounded-2xl border-[2.5px] border-indigo-950 bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 py-1 pl-1.5 pr-3.5 text-white shadow-[0_4px_0_#1e1b4b]">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-indigo-950 bg-rose-500 text-lg shadow-inner">
                🎅
              </div>
              <div className="leading-tight">
                <div className="font-festive text-xs font-bold tracking-wide text-white sm:text-sm">
                  {Text.menu.profileName}
                </div>
                <div className="flex items-center gap-1 font-festive text-[11px] font-bold text-amber-300">
                  <span>⭐</span>
                  <span>{game.bestScore}</span>
                </div>
              </div>
            </div>

            {/* Resource Pills + Sound Gear */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => handlePhase('levels')}
                className="flex items-center gap-1 rounded-xl border-[2.5px] border-indigo-950 bg-slate-900/90 px-2.5 py-1.5 font-festive text-xs font-bold text-sky-200 shadow-[0_3px_0_#0f172a] transition hover:brightness-110"
              >
                <span>🗺️</span>
                <span>{clearedCount}/{LEVELS.length}</span>
              </button>

              <button
                type="button"
                onClick={() => openWorkshop('sleigh')}
                className="flex items-center gap-1.5 rounded-xl border-[2.5px] border-indigo-950 bg-slate-900/90 py-1 pl-2 pr-1 text-xs font-bold text-white shadow-[0_3px_0_#0f172a] transition hover:brightness-110"
              >
                <span className="text-amber-300">🪙</span>
                <span className="font-festive">{loadout.coins}</span>
                <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-lime-500 text-xs font-black text-indigo-950">
                  +
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.toggleMute();
                }}
                aria-label={muted ? Text.menu.soundOff : Text.menu.soundOn}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-[2.5px] border-indigo-950 bg-gradient-to-b from-violet-400 to-purple-600 text-base text-white shadow-[0_3px_0_#1e1b4b] transition hover:brightness-110 active:translate-y-0.5"
              >
                {muted ? '🔇' : '🔊'}
              </button>
            </div>
          </div>

          {/* Season / Level Progress Banner */}
          <button
            type="button"
            onClick={() => handlePhase('levels')}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border-[3px] border-white bg-gradient-to-r from-indigo-900/92 via-slate-900/92 to-emerald-950/92 px-3.5 py-2 text-left shadow-[0_5px_0_#1e1b4b,0_10px_24px_rgba(0,0,0,0.4)] transition hover:brightness-110 sm:px-5 sm:py-2.5"
          >
            <div className="min-w-0">
              <div className="text-arcade-stroke font-festive text-base font-black tracking-wide text-amber-300 sm:text-xl">
                {Text.menu.seasonTitle}
              </div>
              <div className="truncate font-festive text-[11px] font-bold text-sky-100 sm:text-xs">
                {Text.menu.title} · {levelTitle}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="relative h-5 w-24 overflow-hidden rounded-full border-2 border-indigo-950 bg-slate-950/90 p-0.5 sm:w-32">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"
                  style={{ width: `${seasonPct}%` }}
                />
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-indigo-950 bg-gradient-to-b from-sky-400 to-blue-600 font-festive text-xs font-black text-white shadow">
                {activeLevel.badge}
              </span>
            </div>
          </button>

          {/* Compact Side Action Chips below Banner */}
          <div className="flex items-start justify-between">
            <button
              type="button"
              onClick={() => handlePhase('levels')}
              className="flex flex-col items-center gap-0.5 transition hover:scale-105"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] border-indigo-950 bg-gradient-to-b from-sky-400 to-indigo-700 text-xl shadow-[0_4px_0_#1e1b4b]">
                🗺️
              </span>
              <span className="text-arcade-stroke font-festive text-[10px] font-black tracking-wide text-white">
                {Text.menu.missionsChip}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePhase('howto')}
              className="flex flex-col items-center gap-0.5 transition hover:scale-105"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] border-indigo-950 bg-gradient-to-b from-amber-300 to-orange-600 text-xl shadow-[0_4px_0_#1e1b4b]">
                📖
              </span>
              <span className="text-arcade-stroke font-festive text-[10px] font-black tracking-wide text-white">
                {Text.menu.guideChip}
              </span>
            </button>
          </div>
        </div>

        {/* CENTER 3D VILLAGE REMAINS COMPLETELY OPEN & ANIMATED */}

        {/* LOWER FLOATING TOWN ACTIONS + LOADOUT DECK + WHITE NAV BAR */}
        <div className="pointer-events-auto flex w-full flex-col items-center">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-2.5 px-3 pb-2.5 sm:px-5">
            {/* Side Rock Power Badge + Floating Center Upgrade/Level Pills */}
            <div className="flex items-end justify-between gap-2">
              <button
                type="button"
                onClick={() => openWorkshop('rock')}
                className="flex flex-col items-center rounded-2xl border-[2.5px] border-indigo-950 bg-amber-50/95 px-2.5 py-1.5 text-indigo-950 shadow-[0_4px_0_#1e1b4b] transition hover:scale-105"
              >
                <span className="font-festive text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                  {Text.workshop.tabRock}
                </span>
                <div className="flex items-center gap-1 font-festive text-xs font-black">
                  <span
                    className="inline-block h-3.5 w-3.5 rounded-full border border-indigo-950"
                    style={{ backgroundColor: equippedRock.color }}
                  />
                  <span>LVL {rockTier}</span>
                </div>
                <span className="mt-0.5 rounded-md bg-lime-500 px-1.5 py-0.5 font-festive text-[10px] font-black text-indigo-950">
                  {equippedRock.damage} DMG
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openWorkshop('sleigh')}
                  className="rounded-xl border-[2.5px] border-indigo-950 bg-gradient-to-b from-lime-400 to-green-600 px-3.5 py-1.5 font-festive text-xs font-black tracking-wide text-white shadow-[0_4px_0_#14532d] transition hover:brightness-110 active:translate-y-0.5 sm:text-sm"
                >
                  🔧 {Text.menu.upgradeCta}
                </button>
                <button
                  type="button"
                  onClick={() => handlePhase('levels')}
                  className="rounded-xl border-[2.5px] border-indigo-950 bg-white/95 px-3 py-1.5 font-festive text-xs font-black text-indigo-950 shadow-[0_4px_0_#1e1b4b] transition hover:bg-sky-50 active:translate-y-0.5 sm:text-sm"
                >
                  {activeLevel.badge} · {levelTitle}
                </button>
              </div>
            </div>

            {/* Bottom Loadout Deck + Centered PLAY / FLY Button (Reference Match!) */}
            <div className="flex items-end justify-center gap-1.5 sm:gap-2.5">
              {/* Slot 1: Sleigh */}
              <button
                type="button"
                onClick={() => openWorkshop('sleigh')}
                className="relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl border-[2.5px] border-indigo-950 bg-white/95 p-1 shadow-[0_4px_0_#1e1b4b] transition hover:-translate-y-0.5 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-indigo-950 bg-amber-300 px-1 font-festive text-[10px] font-black text-indigo-950">
                  L{sleighTier}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-indigo-950 text-lg shadow-inner sm:h-10 sm:w-10"
                  style={{ backgroundColor: equippedSleigh.hullColor }}
                >
                  🛷
                </span>
                <span className="mt-0.5 font-festive text-[10px] font-bold text-indigo-950 sm:text-xs">
                  {Text.workshop.tabSleigh}
                </span>
              </button>

              {/* Slot 2: Santa Cloth */}
              <button
                type="button"
                onClick={() => openWorkshop('outfit')}
                className="relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl border-[2.5px] border-indigo-950 bg-white/95 p-1 shadow-[0_4px_0_#1e1b4b] transition hover:-translate-y-0.5 sm:h-20 sm:w-20"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-indigo-950 text-lg shadow-inner sm:h-10 sm:w-10"
                  style={{ backgroundColor: equippedOutfit.coatColor }}
                >
                  🎅
                </span>
                <span className="mt-0.5 font-festive text-[10px] font-bold text-indigo-950 sm:text-xs">
                  {Text.workshop.tabOutfit}
                </span>
              </button>

              {/* Center Hero Launch CTA Button (BATTLE / FLY NOW match) */}
              <button
                type="button"
                aria-label={t(Text.menu.startGame, { level: levelTitle })}
                onClick={() => handleStart(activeLevel.id)}
                className="animate-hub-cta flex h-20 min-w-[126px] flex-col items-center justify-center rounded-[26px] border-[3px] border-indigo-950 bg-gradient-to-b from-lime-400 via-green-500 to-emerald-600 px-5 text-white shadow-[0_6px_0_#14532d,0_14px_26px_rgba(0,0,0,0.45)] transition hover:brightness-110 active:translate-y-1 sm:h-24 sm:min-w-[164px] sm:px-7"
              >
                <span className="text-2xl drop-shadow sm:text-3xl" aria-hidden="true">
                  🛷✨
                </span>
                <span className="text-arcade-stroke font-festive text-base font-black tracking-wider sm:text-xl">
                  {Text.menu.playCta}
                </span>
              </button>

              {/* Slot 3: Rock */}
              <button
                type="button"
                onClick={() => openWorkshop('rock')}
                className="relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl border-[2.5px] border-indigo-950 bg-white/95 p-1 shadow-[0_4px_0_#1e1b4b] transition hover:-translate-y-0.5 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-indigo-950 bg-sky-300 px-1 font-festive text-[10px] font-black text-indigo-950">
                  {equippedRock.damage}x
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-indigo-950 text-lg shadow-inner sm:h-10 sm:w-10"
                  style={{ backgroundColor: equippedRock.color }}
                >
                  🪨
                </span>
                <span className="mt-0.5 font-festive text-[10px] font-bold text-indigo-950 sm:text-xs">
                  {Text.workshop.tabRock}
                </span>
              </button>

              {/* Slot 4: Level / Boss Realm */}
              <button
                type="button"
                onClick={() => handlePhase('levels')}
                className="relative flex h-16 w-14 flex-col items-center justify-center rounded-2xl border-[2.5px] border-indigo-950 bg-white/95 p-1 shadow-[0_4px_0_#1e1b4b] transition hover:-translate-y-0.5 sm:h-20 sm:w-20"
              >
                <span className="absolute -top-2 right-1 rounded-md border border-indigo-950 bg-rose-500 px-1 font-festive text-[10px] font-black text-white">
                  {activeLevel.badge}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-indigo-950 bg-indigo-900 text-lg sm:h-10 sm:w-10">
                  {activeLevel.isBossLevel ? '👑' : '🎄'}
                </span>
                <span className="mt-0.5 font-festive text-[10px] font-bold text-indigo-950 sm:text-xs">
                  Levels
                </span>
              </button>
            </div>
          </div>

          {/* Crisp Light Bottom Nav Strip (matching Reference Bottom Dock) */}
          <div className="w-full border-t-[3px] border-indigo-950/20 bg-slate-100/95 px-2 py-1.5 backdrop-blur-md">
            <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => openWorkshop('sleigh')}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[11px] font-bold text-indigo-950 transition hover:bg-indigo-100"
              >
                <span className="text-lg">🏪</span>
                <span>{Text.menu.workshop}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePhase('levels')}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[11px] font-bold text-indigo-950 transition hover:bg-indigo-100"
              >
                <span className="text-lg">🗺️</span>
                <span>{t(Text.menu.selectLevel, { count: LEVELS.length })}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePhase('howto')}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[11px] font-bold text-indigo-950 transition hover:bg-indigo-100"
              >
                <span className="text-lg">📖</span>
                <span>{Text.menu.howToPlay}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.toggleMute();
                }}
                className="flex flex-col items-center rounded-xl py-1 font-festive text-[11px] font-bold text-indigo-950 transition hover:bg-indigo-100"
              >
                <span className="text-lg">{muted ? '🔇' : '🔊'}</span>
                <span>{muted ? Text.menu.soundOff : Text.menu.soundOn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- LEVEL SELECT ----
  if (game.phase === 'levels') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-y-auto rounded-3xl border-2 border-amber-300/50 bg-slate-950/92 p-6 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-festive text-2xl font-bold text-amber-300 sm:text-3xl">{Text.levels.title}</h2>
              <p className="text-xs text-slate-300 sm:text-sm">{Text.levels.subtitle}</p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-300/45 bg-amber-500/20 px-3 py-1 font-festive text-sm font-bold text-amber-200">
              🪙 {loadout.coins}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LEVELS.map((lvl) => {
              const isSelected = loadout.selectedLevel === lvl.id;
              const isDone = loadout.completedLevels.includes(lvl.id);
              return (
                <div
                  key={lvl.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-amber-300 bg-amber-500/15 shadow-lg'
                      : lvl.isBossLevel
                        ? 'border-red-400/45 bg-red-950/35 hover:bg-red-950/55'
                        : 'border-white/15 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          lvl.isBossLevel ? 'bg-red-600 text-white' : 'bg-sky-600/80 text-white'
                        }`}
                      >
                        {lvl.isBossLevel ? Text.levels.bossTag : `Level ${lvl.id}`}
                      </span>
                      <div className="flex gap-1.5 text-[11px] font-bold">
                        {isDone && <span className="text-emerald-300">✓ {Text.levels.completed}</span>}
                        {isSelected && <span className="text-amber-300">★ {Text.levels.selected}</span>}
                      </div>
                    </div>
                    <h3 className="mt-2 font-festive text-lg font-bold text-white">{Text.levels[lvl.nameKey]}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{Text.levels[lvl.descKey]}</p>
                    <div className="mt-2 text-[11px] font-semibold text-amber-200/90">
                      {(() => {
                        const parts = [`${lvl.villainRoster.grinch} Grinches`];
                        if (lvl.villainRoster.scrooge > 0) parts.push(`${lvl.villainRoster.scrooge} Scrooge`);
                        if (lvl.villainRoster.cookie > 0) parts.push(`${lvl.villainRoster.cookie} Cookie Monster`);
                        const roster = parts.join(' + ');
                        return lvl.isBossLevel
                          ? t(Text.levels.bossStatsRow, {
                              houses: lvl.houseCount,
                              roster,
                              coins: lvl.clearCoinBonus,
                            })
                          : t(Text.levels.statsRow, {
                              houses: lvl.houseCount,
                              roster,
                              coins: lvl.clearCoinBonus,
                            });
                      })()}
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.unlock();
                        sound.playButtonClick();
                        selectLevel(lvl.id);
                      }}
                      className="flex-1 rounded-xl border border-white/20 bg-white/10 py-2 font-festive text-xs font-bold text-white transition hover:bg-white/20"
                    >
                      {isSelected ? Text.levels.selected : 'Preview Scene'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStart(lvl.id)}
                      className={`flex-1 rounded-xl py-2 font-festive text-xs font-bold text-white shadow transition hover:brightness-110 ${
                        lvl.isBossLevel ? 'bg-gradient-to-r from-red-600 to-orange-500' : 'bg-gradient-to-r from-emerald-600 to-teal-500'
                      }`}
                    >
                      {Text.levels.playLevel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => handlePhase('menu')}
              className="flex-1 rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-base font-bold text-white hover:bg-white/20"
            >
              {Text.howToPlay.back}
            </button>
            <button
              type="button"
              onClick={() => handlePhase('workshop')}
              className="flex-1 rounded-2xl border border-amber-300/45 bg-amber-700/70 py-3 font-festive text-base font-bold text-white hover:bg-amber-600/80"
            >
              🔧 {Text.menu.workshop}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- WORKSHOP (SLEIGH, SANTA OUTFIT & ROCK UPGRADES) ----
  if (game.phase === 'workshop') {
    const items =
      shopTab === 'sleigh'
        ? SLEIGH_UPGRADES.map((s) => ({
            id: s.id,
            name: Text.workshop[s.nameKey],
            perk: Text.workshop[s.perkKey],
            cost: s.cost,
            swatch: s.hullColor,
            accent: s.trimColor,
            unlocked: loadout.unlockedSleighs.includes(s.id),
            equipped: loadout.equippedSleigh === s.id,
            onAction: () => {
              sound.unlock();
              if (buyOrEquipSleigh(s.id)) sound.playDeliverySuccess(true);
            },
          }))
        : shopTab === 'outfit'
          ? OUTFIT_UPGRADES.map((o) => ({
              id: o.id,
              name: Text.workshop[o.nameKey],
              perk: Text.workshop[o.perkKey],
              cost: o.cost,
              swatch: o.coatColor,
              accent: o.trimColor,
              unlocked: loadout.unlockedOutfits.includes(o.id),
              equipped: loadout.equippedOutfit === o.id,
              onAction: () => {
                sound.unlock();
                if (buyOrEquipOutfit(o.id)) sound.playDeliverySuccess(true);
              },
            }))
          : ROCK_UPGRADES.map((r) => ({
              id: r.id,
              name: Text.workshop[r.nameKey],
              perk: Text.workshop[r.perkKey],
              cost: r.cost,
              swatch: r.color,
              accent: r.emissive === '#000000' ? '#cbd5e1' : r.emissive,
              unlocked: loadout.unlockedRocks.includes(r.id),
              equipped: loadout.equippedRock === r.id,
              onAction: () => {
                sound.unlock();
                if (buyOrEquipRock(r.id)) sound.playDeliverySuccess(true);
              },
            }));

    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-3 sm:items-center sm:p-4">
        <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-y-auto rounded-3xl border-2 border-amber-300/55 bg-slate-950/90 p-5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-festive text-2xl font-bold text-amber-300">{Text.workshop.title}</h2>
              <p className="text-xs text-slate-300">{Text.workshop.subtitle}</p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-300/50 bg-amber-500/20 px-3.5 py-1 font-festive text-sm font-bold text-amber-200">
              🪙 {t(Text.menu.coinsLabel, { coins: loadout.coins })}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                ['sleigh', `🛷 ${Text.workshop.tabSleigh}`],
                ['outfit', `🎅 ${Text.workshop.tabOutfit}`],
                ['rock', `🪨 ${Text.workshop.tabRock}`],
              ] as [ShopTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  sound.playButtonClick();
                  setShopTab(key);
                }}
                className={`rounded-xl py-2.5 font-festive text-sm font-bold transition ${
                  shopTab === key
                    ? 'border border-amber-300 bg-amber-500/30 text-amber-100'
                    : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {items.map((item) => {
              const canAfford = loadout.coins >= item.cost;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                    item.equipped
                      ? 'border-emerald-400/75 bg-emerald-950/45'
                      : 'border-white/15 bg-white/5'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-block h-6 w-6 shrink-0 rounded-full border-2 shadow"
                        style={{ backgroundColor: item.swatch, borderColor: item.accent }}
                      />
                      <div className="font-festive text-base font-bold text-white">{item.name}</div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.perk}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!item.unlocked && !canAfford}
                    onClick={item.onAction}
                    className={`mt-3 w-full rounded-xl py-2 font-festive text-xs font-bold transition ${
                      item.equipped
                        ? 'bg-emerald-600/80 text-white'
                        : item.unlocked
                          ? 'border border-white/25 bg-white/15 text-white hover:bg-white/25'
                          : canAfford
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:brightness-110'
                            : 'cursor-not-allowed bg-white/5 text-slate-500'
                    }`}
                  >
                    {item.equipped
                      ? `✓ ${Text.workshop.equipped}`
                      : item.unlocked
                        ? Text.workshop.equip
                        : canAfford
                          ? `🪙 ${t(Text.workshop.buy, { cost: item.cost })}`
                          : t(Text.workshop.needCoins, { cost: item.cost })}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => handlePhase('menu')}
              className="flex-1 rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-sm font-bold text-white hover:bg-white/20"
            >
              {Text.howToPlay.back}
            </button>
            <button
              type="button"
              onClick={() => handleStart(activeLevel.id)}
              className="flex-1 rounded-2xl border-2 border-amber-200/70 bg-gradient-to-r from-red-600 to-rose-500 py-3 font-festive text-sm font-bold text-white shadow-lg hover:brightness-110"
            >
              {t(Text.menu.startGame, { level: levelTitle })}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- HOW TO PLAY ----
  if (game.phase === 'howto') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
        <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-3xl border-2 border-amber-300/50 bg-slate-950/90 p-6 text-white shadow-2xl">
          <h2 className="font-festive text-center text-2xl font-bold text-amber-300 sm:text-3xl">
            {Text.howToPlay.title}
          </h2>

          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-200">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="font-festive text-base font-bold text-emerald-300">{Text.howToPlay.controlsHeading}</div>
              <p className="mt-1">{Text.howToPlay.controlsDesktop}</p>
              <p className="mt-1.5 text-slate-300">{Text.howToPlay.controlsMobile}</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="font-festive text-base font-bold text-amber-300">{Text.howToPlay.rulesHeading}</div>
              <ul className="mt-1.5 space-y-1.5">
                <li>🎁 {Text.howToPlay.ruleDelivery}</li>
                <li>🪙 {Text.howToPlay.ruleBonus}</li>
                <li>👹 {Text.howToPlay.ruleGrinch}</li>
                <li>💥 {Text.howToPlay.ruleCrash}</li>
              </ul>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => handlePhase('menu')}
              className="flex-1 rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-base font-bold text-white transition hover:bg-white/20"
            >
              {Text.howToPlay.back}
            </button>
            <button
              type="button"
              onClick={() => handleStart(activeLevel.id)}
              className="flex-1 rounded-2xl border-2 border-amber-200/70 bg-gradient-to-r from-red-600 to-rose-500 py-3 font-festive text-base font-bold text-white shadow-lg transition hover:brightness-110"
            >
              {Text.howToPlay.startNow}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- GAME OVER ----
  const isCrash = game.endReason === 'crash';
  const isComplete = game.endReason === 'complete';
  const title = isCrash
    ? Text.gameOver.titleCrash
    : isComplete
      ? Text.gameOver.titleComplete
      : Text.gameOver.titleTimeout;
  const subtitle = isCrash
    ? Text.gameOver.subtitleCrash
    : isComplete
      ? Text.gameOver.subtitleComplete
      : Text.gameOver.subtitleTimeout;
  const nextLvl = getLevelConfig(loadout.selectedLevel + 1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-300/55 bg-slate-950/90 p-6 text-center text-white shadow-2xl">
        <div className="rounded-full border border-sky-300/35 bg-sky-500/20 px-3 py-0.5 text-xs font-bold text-sky-200">
          {activeLevel.badge} · {levelTitle}
        </div>
        <div className="mt-2 text-4xl" aria-hidden="true">
          {isCrash ? '💥🛷' : isComplete ? '🌟🎁' : '⏰🎄'}
        </div>
        <h2
          className={`mt-1 font-festive text-3xl font-bold ${
            isCrash ? 'text-red-400' : isComplete ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">{subtitle}</p>

        <div className="mt-4 grid w-full grid-cols-2 gap-2.5 text-left">
          <StatBox label={Text.gameOver.finalScore} value={String(game.score)} highlight />
          <StatBox label={Text.gameOver.coinsEarned} value={`+${game.coinsEarned} 🪙`} highlight />
          <StatBox
            label={Text.gameOver.giftsDelivered}
            value={t(Text.hud.giftsValue, { delivered: game.deliveredCount, total: houses.length })}
          />
          <StatBox label={Text.gameOver.bestStreak} value={String(game.bestStreak)} />
          <StatBox
            label={Text.gameOver.villainsDefeated}
            value={`${grinch.units.filter((u) => u.status === 'defeated').length} / ${grinch.units.length}`}
          />
          <StatBox label={Text.gameOver.timeRemaining} value={formatTimer(game.timeRemaining)} />
        </div>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          {isComplete && loadout.selectedLevel < 4 && (
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.playButtonClick();
                startNextLevel();
              }}
              className="w-full rounded-2xl border-2 border-emerald-200/75 bg-gradient-to-r from-emerald-600 to-teal-500 py-3 font-festive text-lg font-bold text-white shadow-lg transition hover:brightness-110"
            >
              {Text.gameOver.nextLevel}: {Text.levels[nextLvl.nameKey]} →
            </button>
          )}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleStart(activeLevel.id)}
              className="rounded-2xl border border-amber-200/60 bg-gradient-to-r from-red-600 to-rose-500 py-2.5 font-festive text-sm font-bold text-white shadow transition hover:brightness-110"
            >
              {Text.gameOver.playAgain}
            </button>
            <button
              type="button"
              onClick={() => handlePhase('workshop')}
              className="rounded-2xl border border-amber-300/45 bg-amber-700/70 py-2.5 font-festive text-sm font-bold text-white transition hover:bg-amber-600/80"
            >
              🔧 {Text.gameOver.workshop}
            </button>
            <button
              type="button"
              onClick={() => handlePhase('menu')}
              className="rounded-2xl border border-white/25 bg-white/10 py-2.5 font-festive text-sm font-bold text-white transition hover:bg-white/20"
            >
              {Text.gameOver.mainMenu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/5 px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">{label}</div>
      <div className={`font-festive text-lg font-bold ${highlight ? 'text-amber-300' : 'text-white'}`}>{value}</div>
    </div>
  );
}
