import { useEffect, useState } from 'react';
import { sound } from '../../game/audio';
import { Text, formatTimer, t } from '../../game/locale';
import { game, houses, setPhase, startGame, subscribeUI } from '../../game/state';

export function GameMenus() {
  const [, setTick] = useState(0);
  const [muted, setMuted] = useState(() => sound.isMuted());

  useEffect(() => {
    const u1 = subscribeUI(() => setTick((n) => n + 1));
    const u2 = sound.subscribe(() => setMuted(sound.isMuted()));
    return () => {
      u1();
      u2();
    };
  }, []);

  if (game.phase === 'playing' || game.phase === 'crashing') return null;

  const handleStart = () => {
    sound.unlock();
    sound.playButtonClick();
    startGame();
  };

  const handleHowTo = () => {
    sound.unlock();
    sound.playButtonClick();
    setPhase('howto');
  };

  const handleMenu = () => {
    sound.unlock();
    sound.playButtonClick();
    setPhase('menu');
  };

  const handleToggleSound = () => {
    sound.toggleMute();
  };

  // ---- MAIN MENU ----
  if (game.phase === 'menu') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/65 p-4">
        <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-300/50 bg-slate-950/75 p-7 text-center text-white shadow-2xl backdrop-blur-md">
          <div className="mb-2 text-3xl" aria-hidden="true">
            🎅 🛷 🎄
          </div>
          <h1 className="font-festive text-3xl font-bold tracking-wide text-amber-300 drop-shadow sm:text-4xl">
            {Text.menu.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">{Text.menu.subtitle}</p>

          {game.bestScore > 0 && (
            <div className="mt-4 rounded-full border border-amber-300/40 bg-amber-500/20 px-4 py-1 font-festive text-sm font-bold text-amber-200">
              {t(Text.menu.bestScore, { score: game.bestScore })}
            </div>
          )}

          <div className="mt-6 flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={handleStart}
              className="w-full rounded-2xl border-2 border-amber-200/70 bg-gradient-to-r from-red-600 to-rose-500 py-3.5 font-festive text-xl font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
            >
              {Text.menu.startGame}
            </button>
            <button
              type="button"
              onClick={handleHowTo}
              className="w-full rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-base font-bold text-white transition hover:bg-white/20 active:scale-[0.98]"
            >
              {Text.menu.howToPlay}
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              className="w-full rounded-2xl border border-emerald-300/35 bg-emerald-900/50 py-2.5 font-festive text-sm font-bold text-emerald-100 transition hover:bg-emerald-800/60"
            >
              {muted ? Text.menu.soundOff : Text.menu.soundOn}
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
                <li>⏱️ {Text.howToPlay.ruleBonus}</li>
                <li>🐦 {Text.howToPlay.ruleBirds}</li>
                <li>👹 {Text.howToPlay.ruleGrinch}</li>
                <li>💥 {Text.howToPlay.ruleCrash}</li>
              </ul>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={handleMenu}
              className="flex-1 rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-base font-bold text-white transition hover:bg-white/20"
            >
              {Text.howToPlay.back}
            </button>
            <button
              type="button"
              onClick={handleStart}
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

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-300/55 bg-slate-950/90 p-6 text-center text-white shadow-2xl">
        <div className="text-4xl" aria-hidden="true">
          {isCrash ? '💥🛷' : isComplete ? '🌟🎁' : '⏰🎄'}
        </div>
        <h2
          className={`mt-2 font-festive text-3xl font-bold ${
            isCrash ? 'text-red-400' : isComplete ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">{subtitle}</p>

        <div className="mt-5 grid w-full grid-cols-2 gap-2.5 text-left">
          <StatBox label={Text.gameOver.finalScore} value={String(game.score)} highlight />
          <StatBox
            label={Text.gameOver.giftsDelivered}
            value={t(Text.hud.giftsValue, { delivered: game.deliveredCount, total: houses.length })}
          />
          <StatBox label={Text.gameOver.bestStreak} value={String(game.bestStreak)} />
          <StatBox
            label={Text.gameOver.totalCollisions}
            value={t(Text.hud.collisionsValue, { hits: game.collisions, max: 5 })}
          />
          <StatBox label={Text.gameOver.timeRemaining} value={formatTimer(game.timeRemaining)} full />
        </div>

        <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleStart}
            className="flex-1 rounded-2xl border-2 border-amber-200/70 bg-gradient-to-r from-red-600 to-rose-500 py-3 font-festive text-lg font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          >
            {Text.gameOver.playAgain}
          </button>
          <button
            type="button"
            onClick={handleMenu}
            className="flex-1 rounded-2xl border border-white/25 bg-white/10 py-3 font-festive text-base font-bold text-white transition hover:bg-white/20 active:scale-[0.98]"
          >
            {Text.gameOver.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, highlight, full }: { label: string; value: string; highlight?: boolean; full?: boolean }) {
  return (
    <div className={`rounded-2xl border border-white/15 bg-white/5 px-3.5 py-2.5 ${full ? 'col-span-2 flex items-center justify-between' : ''}`}>
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">{label}</div>
      <div className={`font-festive text-xl font-bold ${highlight ? 'text-amber-300' : 'text-white'}`}>{value}</div>
    </div>
  );
}
