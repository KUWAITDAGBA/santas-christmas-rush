import { createBirds } from './birds';
import { createGameSession, resetSessionForPlay, type GamePhase } from './gameplay';
import { createGrinch } from './grinch';
import { createSleigh } from './sleigh';
import { createHouses, createVillageProps } from './village';

const BEST_KEY = 'santas_christmas_rush_best_v1';

function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

export const houses = createHouses();
export const villageProps = createVillageProps(houses);
export const sleigh = createSleigh();
export const birds = createBirds();
export const grinch = createGrinch();
export const game = createGameSession(loadBestScore());

const listeners = new Set<() => void>();

export function subscribeUI(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyUI() {
  if (game.bestScore > loadBestScore()) saveBestScore(game.bestScore);
  for (const fn of listeners) fn();
}

export function startGame() {
  resetSessionForPlay(game, sleigh, houses, birds, grinch);
  notifyUI();
}

export function setPhase(phase: GamePhase) {
  if (phase === 'menu') {
    resetSessionForPlay(game, sleigh, houses, birds, grinch);
    game.phase = 'menu';
    game.endReason = null;
  } else {
    game.phase = phase;
  }
  notifyUI();
}
