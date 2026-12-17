import { ECONOMY } from '../config';
import { createBirds } from './birds';
import { createGameSession, resetSessionForPlay, type GamePhase } from './gameplay';
import { createGrinch } from './grinch';
import { getLevelConfig, type LevelConfig } from './levels';
import { createPickups } from './pickups';
import { createSleigh } from './sleigh';
import {
  getOutfitUpgrade,
  getRockUpgrade,
  getSleighUpgrade,
  type OutfitId,
  type PlayerLoadout,
  type RockId,
  type SleighId,
} from './upgrades';
import { createHouses, createVillageProps, loadLevelHouses, regenerateVillageProps } from './village';

const BEST_KEY = 'santas_christmas_rush_best_v1';
const SAVE_KEY = 'santas_christmas_rush_save_v2';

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
    // Ignore storage quota
  }
}

function defaultLoadout(): PlayerLoadout {
  return {
    coins: ECONOMY.starterCoins,
    selectedLevel: 1,
    highestUnlockedLevel: 4,
    unlockedSleighs: ['classic'],
    unlockedOutfits: ['crimson'],
    unlockedRocks: ['cobble'],
    equippedSleigh: 'classic',
    equippedOutfit: 'crimson',
    equippedRock: 'cobble',
    completedLevels: [],
  };
}

function loadPlayerLoadout(): PlayerLoadout {
  const base = defaultLoadout();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PlayerLoadout>;
    return {
      ...base,
      ...parsed,
      coins: Number.isFinite(parsed.coins) && (parsed.coins ?? 0) >= 0 ? Number(parsed.coins) : base.coins,
      selectedLevel: parsed.selectedLevel && parsed.selectedLevel >= 1 && parsed.selectedLevel <= 4 ? parsed.selectedLevel : 1,
      unlockedSleighs: Array.isArray(parsed.unlockedSleighs) && parsed.unlockedSleighs.length ? parsed.unlockedSleighs : base.unlockedSleighs,
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length ? parsed.unlockedOutfits : base.unlockedOutfits,
      unlockedRocks: Array.isArray(parsed.unlockedRocks) && parsed.unlockedRocks.length ? parsed.unlockedRocks : base.unlockedRocks,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : base.completedLevels,
    };
  } catch {
    return base;
  }
}

export function saveLoadout() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(loadout));
  } catch {
    // Ignore storage quota
  }
}

export const loadout: PlayerLoadout = loadPlayerLoadout();
export function getActiveLevel(): LevelConfig {
  return getLevelConfig(loadout.selectedLevel);
}

const initLevel = getActiveLevel();
export const houses = createHouses(initLevel.houseCount, initLevel.theme);
export const villageProps = createVillageProps(houses, initLevel.theme);
export const sleigh = createSleigh();
export const birds = createBirds();
export const grinch = createGrinch(initLevel);
export const pickups = createPickups();
export const game = createGameSession(loadBestScore());

const listeners = new Set<() => void>();

export function subscribeUI(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyUI() {
  if (game.bestScore > loadBestScore()) saveBestScore(game.bestScore);
  saveLoadout();
  for (const fn of listeners) fn();
}

export function applyLevelWorld(levelId: number) {
  loadout.selectedLevel = Math.max(1, Math.min(4, levelId));
  const lvl = getActiveLevel();
  loadLevelHouses(houses, lvl.houseCount, lvl.theme);
  regenerateVillageProps(villageProps, houses, lvl.theme);
  game.levelId = lvl.id;
  game.isBossLevel = lvl.isBossLevel;
}

export function selectLevel(levelId: number) {
  applyLevelWorld(levelId);
  notifyUI();
}

export function startGame(levelId?: number) {
  if (levelId !== undefined) {
    loadout.selectedLevel = Math.max(1, Math.min(4, levelId));
  }
  const lvl = getActiveLevel();
  applyLevelWorld(lvl.id);
  resetSessionForPlay(game, sleigh, houses, birds, grinch, lvl, loadout, pickups);
  notifyUI();
}

export function startNextLevel() {
  const next = loadout.selectedLevel < 4 ? loadout.selectedLevel + 1 : 1;
  startGame(next);
}

export function setPhase(phase: GamePhase) {
  if (phase === 'menu') {
    const lvl = getActiveLevel();
    resetSessionForPlay(game, sleigh, houses, birds, grinch, lvl, loadout, pickups);
    game.phase = 'menu';
    game.returnPhase = 'menu';
    game.endReason = null;
  } else {
    game.phase = phase;
  }
  notifyUI();
}

export function pauseGame() {
  if (game.phase !== 'playing') return;
  game.returnPhase = 'paused';
  game.phase = 'paused';
  notifyUI();
}

export function resumeGame() {
  if (game.phase !== 'paused' && game.returnPhase !== 'paused') return;
  game.returnPhase = 'menu';
  game.phase = 'playing';
  notifyUI();
}

export function openSubscreen(phase: 'settings' | 'workshop' | 'howto' | 'levels', from?: 'menu' | 'paused') {
  game.returnPhase = from ?? (game.phase === 'paused' ? 'paused' : 'menu');
  game.phase = phase;
  notifyUI();
}

export function closeSubscreen() {
  if (game.returnPhase === 'paused') {
    game.phase = 'paused';
  } else {
    game.phase = 'menu';
  }
  notifyUI();
}

export function buyOrEquipSleigh(id: SleighId): boolean {
  if (loadout.unlockedSleighs.includes(id)) {
    loadout.equippedSleigh = id;
    notifyUI();
    return true;
  }
  const up = getSleighUpgrade(id);
  if (loadout.coins < up.cost) return false;
  loadout.coins -= up.cost;
  loadout.unlockedSleighs.push(id);
  loadout.equippedSleigh = id;
  notifyUI();
  return true;
}

export function buyOrEquipOutfit(id: OutfitId): boolean {
  if (loadout.unlockedOutfits.includes(id)) {
    loadout.equippedOutfit = id;
    notifyUI();
    return true;
  }
  const up = getOutfitUpgrade(id);
  if (loadout.coins < up.cost) return false;
  loadout.coins -= up.cost;
  loadout.unlockedOutfits.push(id);
  loadout.equippedOutfit = id;
  notifyUI();
  return true;
}

export function buyOrEquipRock(id: RockId): boolean {
  if (loadout.unlockedRocks.includes(id)) {
    loadout.equippedRock = id;
    notifyUI();
    return true;
  }
  const up = getRockUpgrade(id);
  if (loadout.coins < up.cost) return false;
  loadout.coins -= up.cost;
  loadout.unlockedRocks.push(id);
  loadout.equippedRock = id;
  notifyUI();
  return true;
}
