import { ECONOMY, GRINCH, SCORING, SLEIGH, TIMER } from '../config';
import { stepBirds, resetBirds, type BirdManagerState } from './birds';
import { resetGrinch, stepGrinch, throwPlayerRock, type GrinchManagerState } from './grinch';
import { getLevelConfig, type LevelConfig } from './levels';
import { Text, formatTimer, t } from './locale';
import { resetPickups, stepPickups, type SkyPickup } from './pickups';
import { resetSleigh, stepSleigh, stepSleighCrash, stepSleighMenuAutopilot, type SleighInput, type SleighState } from './sleigh';
import {
  getOutfitUpgrade,
  getRockUpgrade,
  getSleighUpgrade,
  type PlayerLoadout,
} from './upgrades';
import { loadLevelHouses, resetHouses, type HouseTarget } from './village';

export type GamePhase = 'menu' | 'howto' | 'workshop' | 'levels' | 'playing' | 'crashing' | 'gameover';
export type EndReason = 'timeout' | 'crash' | 'complete' | null;

export type FallingPresent = {
  id: number;
  houseId: number;
  start: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  pos: { x: number; y: number; z: number };
  rotY: number;
  rotX: number;
  progress: number;
  duration: number;
  isPerfect: boolean;
  boxColor: string;
  ribbonColor: string;
};

export type SparkParticle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

export type GameToast = {
  id: number;
  kind: 'success' | 'danger' | 'crash';
  text: string;
  ttl: number;
};

export type AudioEvents = {
  onPresentDrop?: () => void;
  onPresentLand?: () => void;
  onDeliverySuccess?: (isSpecial: boolean) => void;
  onBirdChirp?: () => void;
  onBirdHit?: () => void;
  onRockThrow?: () => void;
  onGrinchHit?: (knockedOut: boolean) => void;
  onGrinchShoot?: () => void;
  onTimerTick?: () => void;
  onCrashStart?: () => void;
  onCrashImpact?: () => void;
  onGameOver?: () => void;
};

export type GameSession = {
  phase: GamePhase;
  endReason: EndReason;
  levelId: number;
  isBossLevel: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossDefeated: boolean;
  timeRemaining: number;
  elapsedTime: number;
  score: number;
  bestScore: number;
  coinsEarned: number;
  sleighHealth: number;
  sleighMaxHealth: number;
  maxPresents: number;
  deliveredCount: number;
  streak: number;
  bestStreak: number;
  collisions: number;
  presentsCount: number;
  presentReplenishTimer: number;
  dropCooldownTimer: number;
  rockCooldownTimer: number;
  shakeTimer: number;
  targetHouseId: number | null;
  lastWarnSecond: number;
  menuTime: number;
  regenAccum: number;
  nextPresentId: number;
  nextToastId: number;
  pendingHouses: Set<number>;
  fallingPresents: FallingPresent[];
  particles: SparkParticle[];
  toasts: GameToast[];
};

const PRESENT_COLORS = [
  { box: '#d9383a', ribbon: '#ffd24c' },
  { box: '#2a8f5c', ribbon: '#ffeded' },
  { box: '#3876d9', ribbon: '#ffd24c' },
  { box: '#d97b29', ribbon: '#ffffff' },
];

const SPARK_COLORS = ['#ffd700', '#ff4d4f', '#34d399', '#60a5fa', '#ffffff'];

export function createGameSession(bestScore = 0): GameSession {
  return {
    phase: 'menu',
    endReason: null,
    levelId: 1,
    isBossLevel: false,
    bossHp: 0,
    bossMaxHp: 0,
    bossDefeated: false,
    timeRemaining: TIMER.initialSeconds,
    elapsedTime: 0,
    score: 0,
    bestScore,
    coinsEarned: 0,
    sleighHealth: SLEIGH.maxHealth,
    sleighMaxHealth: SLEIGH.maxHealth,
    maxPresents: SLEIGH.maxPresents,
    deliveredCount: 0,
    streak: 0,
    bestStreak: 0,
    collisions: 0,
    presentsCount: SLEIGH.maxPresents,
    presentReplenishTimer: 0,
    dropCooldownTimer: 0,
    rockCooldownTimer: 0,
    shakeTimer: 0,
    targetHouseId: null,
    lastWarnSecond: -1,
    menuTime: 0,
    regenAccum: 0,
    nextPresentId: 1,
    nextToastId: 1,
    pendingHouses: new Set<number>(),
    fallingPresents: [],
    particles: [],
    toasts: [],
  };
}

export function resetSessionForPlay(
  session: GameSession,
  sleigh: SleighState,
  houses: HouseTarget[],
  birds: BirdManagerState,
  grinch?: GrinchManagerState,
  level?: LevelConfig,
  loadout?: PlayerLoadout,
  pickups?: SkyPickup[],
) {
  const sleighUp = getSleighUpgrade(loadout?.equippedSleigh ?? 'classic');
  if (level) {
    loadLevelHouses(houses, level.houseCount, level.theme);
  } else {
    resetHouses(houses);
  }
  resetSleigh(sleigh, SLEIGH.boostMax * sleighUp.boostMaxMult);
  resetBirds(birds);
  if (grinch) resetGrinch(grinch, level);
  if (pickups) resetPickups(pickups);

  const initTime = level ? level.initialSeconds : TIMER.initialSeconds;
  const maxHp = loadout ? sleighUp.maxHealth : SLEIGH.maxHealth;
  const maxPres = loadout ? sleighUp.maxPresents : SLEIGH.maxPresents;

  session.phase = 'playing';
  session.endReason = null;
  session.levelId = level ? level.id : 1;
  session.isBossLevel = Boolean(level?.isBossLevel);
  session.bossHp = level?.isBossLevel ? level.bossHp : 0;
  session.bossMaxHp = level?.isBossLevel ? level.bossHp : 0;
  session.bossDefeated = !level?.isBossLevel;
  session.timeRemaining = initTime;
  session.elapsedTime = 0;
  session.score = 0;
  session.coinsEarned = 0;
  session.sleighHealth = maxHp;
  session.sleighMaxHealth = maxHp;
  session.maxPresents = maxPres;
  session.deliveredCount = 0;
  session.streak = 0;
  session.bestStreak = 0;
  session.collisions = 0;
  session.presentsCount = maxPres;
  session.presentReplenishTimer = 0;
  session.dropCooldownTimer = 0;
  session.rockCooldownTimer = 0;
  session.shakeTimer = 0;
  session.targetHouseId = null;
  session.lastWarnSecond = -1;
  session.regenAccum = 0;
  session.pendingHouses.clear();
  session.fallingPresents.length = 0;
  session.particles.length = 0;
  session.toasts.length = 0;
}

function pushToast(session: GameSession, kind: GameToast['kind'], text: string) {
  session.toasts.unshift({ id: session.nextToastId++, kind, text, ttl: 2.6 });
  if (session.toasts.length > 4) session.toasts.length = 4;
}

function spawnBurst(
  session: GameSession,
  x: number,
  y: number,
  z: number,
  count: number,
  snowBurst: boolean,
  rand: () => number,
) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const spd = snowBurst ? 4 + rand() * 14 : 2.5 + rand() * 6.5;
    session.particles.push({
      x,
      y,
      z,
      vx: Math.cos(a) * spd,
      vy: (snowBurst ? 5 : 3) + rand() * (snowBurst ? 11 : 6.5),
      vz: Math.sin(a) * spd,
      life: snowBurst ? 1.05 + rand() * 0.5 : 0.65 + rand() * 0.35,
      maxLife: snowBurst ? 1.5 : 1.0,
      color: snowBurst ? '#f8fafc' : SPARK_COLORS[Math.floor(rand() * SPARK_COLORS.length)],
      size: snowBurst ? 0.35 + rand() * 0.45 : 0.16 + rand() * 0.16,
    });
  }
}

function stepParticles(session: GameSession, dt: number) {
  for (let i = session.particles.length - 1; i >= 0; i--) {
    const p = session.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      session.particles.splice(i, 1);
      continue;
    }
    p.vy -= 12 * dt;
    p.x += p.vx * dt;
    p.y = Math.max(0.15, p.y + p.vy * dt);
    p.z += p.vz * dt;
  }
}

function stepToasts(session: GameSession, dt: number) {
  for (let i = session.toasts.length - 1; i >= 0; i--) {
    session.toasts[i].ttl -= dt;
    if (session.toasts[i].ttl <= 0) session.toasts.splice(i, 1);
  }
}

function checkLevelVictory(
  session: GameSession,
  houses: HouseTarget[],
  level: LevelConfig | undefined,
  loadout: PlayerLoadout | undefined,
  audio: AudioEvents,
): boolean {
  const allHousesDone = session.deliveredCount >= houses.length;
  const bossDone = !session.isBossLevel || session.bossDefeated;
  if (!allHousesDone || !bossDone) return false;

  const clearBonus = SCORING.allDeliveredBonus + (level ? (level.id - 1) * 150 : 0);
  session.score += clearBonus;
  if (session.score > session.bestScore) session.bestScore = session.score;

  const clearCoins = level?.clearCoinBonus ?? 80;
  session.coinsEarned += clearCoins;
  if (loadout) {
    loadout.coins += clearCoins;
    if (!loadout.completedLevels.includes(session.levelId)) {
      loadout.completedLevels.push(session.levelId);
    }
    if (session.levelId + 1 > loadout.highestUnlockedLevel && session.levelId < 4) {
      loadout.highestUnlockedLevel = session.levelId + 1;
    }
  }

  pushToast(session, 'success', t(Text.events.allDelivered, { bonus: clearBonus }));
  session.phase = 'gameover';
  session.endReason = 'complete';
  audio.onGameOver?.();
  return true;
}

export function stepGameplay(
  session: GameSession,
  sleigh: SleighState,
  houses: HouseTarget[],
  birds: BirdManagerState,
  input: SleighInput,
  dt: number,
  audio: AudioEvents = {},
  rand: () => number = Math.random,
  grinch?: GrinchManagerState,
  throwRock = false,
  level?: LevelConfig,
  loadout?: PlayerLoadout,
  pickups?: SkyPickup[],
): boolean {
  const clampedDt = Math.min(dt, 0.08);
  let uiDirty = false;

  const activeLevel = level ?? getLevelConfig(session.levelId);
  const sleighUp = getSleighUpgrade(loadout?.equippedSleigh ?? 'classic');
  const outfitUp = getOutfitUpgrade(loadout?.equippedOutfit ?? 'crimson');
  const rockUp = getRockUpgrade(loadout?.equippedRock ?? 'cobble');

  for (const h of houses) {
    if (h.delivered && h.deliverPop < 1) {
      h.deliverPop = Math.min(1, h.deliverPop + clampedDt * 2.5);
    }
  }

  stepParticles(session, clampedDt);
  if (session.toasts.length > 0) {
    const before = session.toasts.length;
    stepToasts(session, clampedDt);
    if (session.toasts.length !== before) uiDirty = true;
  }

  if (session.shakeTimer > 0) session.shakeTimer = Math.max(0, session.shakeTimer - clampedDt);

  if (session.phase === 'menu' || session.phase === 'howto' || session.phase === 'workshop' || session.phase === 'levels') {
    session.menuTime += clampedDt;
    stepSleighMenuAutopilot(sleigh, session.menuTime, clampedDt);
    return uiDirty;
  }

  if (session.phase === 'crashing') {
    const impacted = stepSleighCrash(sleigh, clampedDt);
    if (impacted) {
      spawnBurst(session, sleigh.pos.x, 1.2, sleigh.pos.z, 46, true, rand);
      session.shakeTimer = 0.45;
      session.phase = 'gameover';
      session.endReason = 'crash';
      if (session.score > session.bestScore) session.bestScore = session.score;
      audio.onCrashImpact?.();
      audio.onGameOver?.();
      uiDirty = true;
    }
    return uiDirty;
  }

  if (session.phase !== 'playing') {
    return uiDirty;
  }

  // ---- Active Gameplay ----
  session.elapsedTime += clampedDt;
  const prevTimer = session.timeRemaining;
  session.timeRemaining = Math.max(0, session.timeRemaining - clampedDt);

  // Passive Golden Claus outfit HP regeneration
  if (outfitUp.hpRegenPerSec > 0 && session.sleighHealth < session.sleighMaxHealth) {
    session.regenAccum += outfitUp.hpRegenPerSec * clampedDt;
    if (session.regenAccum >= 1) {
      const heal = Math.floor(session.regenAccum);
      session.regenAccum -= heal;
      session.sleighHealth = Math.min(session.sleighMaxHealth, session.sleighHealth + heal);
      uiDirty = true;
    }
  }

  if (session.timeRemaining > 0 && session.timeRemaining <= TIMER.redThreshold) {
    const wholeSec = Math.ceil(session.timeRemaining);
    if (wholeSec !== session.lastWarnSecond) {
      session.lastWarnSecond = wholeSec;
      audio.onTimerTick?.();
    }
  } else {
    session.lastWarnSecond = -1;
  }

  if (session.timeRemaining <= 0 && prevTimer > 0) {
    session.phase = 'gameover';
    session.endReason = 'timeout';
    if (session.score > session.bestScore) session.bestScore = session.score;
    audio.onGameOver?.();
    return true;
  }

  // Move Santa's sleigh with equipped Sleigh Upgrade stats
  stepSleigh(
    sleigh,
    input,
    clampedDt,
    houses,
    loadout ? sleighUp.speedMult : 1,
    loadout ? sleighUp.boostMaxMult : 1,
    loadout ? sleighUp.turnMult : 1,
  );

  // Replenish presents in Santa's bag
  const repInterval = SLEIGH.replenishSeconds / outfitUp.replenishMult;
  if (session.presentsCount < session.maxPresents) {
    session.presentReplenishTimer += clampedDt;
    if (session.presentReplenishTimer >= repInterval) {
      session.presentReplenishTimer -= repInterval;
      session.presentsCount += 1;
      uiDirty = true;
    }
  } else {
    session.presentReplenishTimer = 0;
  }

  if (session.dropCooldownTimer > 0) {
    session.dropCooldownTimer = Math.max(0, session.dropCooldownTimer - clampedDt);
  }
  if (session.rockCooldownTimer > 0) {
    session.rockCooldownTimer = Math.max(0, session.rockCooldownTimer - clampedDt);
  }

  // Sky Pickups
  if (pickups) {
    const gotPickup = stepPickups(pickups, sleigh.pos, clampedDt);
    if (gotPickup) {
      spawnBurst(session, sleigh.pos.x, sleigh.pos.y, sleigh.pos.z, 18, false, rand);
      audio.onDeliverySuccess?.(true);
      if (gotPickup === 'coin') {
        session.score += 75;
        session.coinsEarned += ECONOMY.coinPerPickup;
        if (loadout) loadout.coins += ECONOMY.coinPerPickup;
        pushToast(session, 'success', t(Text.events.pickupCoin, { coins: ECONOMY.coinPerPickup }));
      } else if (gotPickup === 'repair') {
        const healAmt = 25;
        session.sleighHealth = Math.min(session.sleighMaxHealth, session.sleighHealth + healAmt);
        session.score += 40;
        pushToast(session, 'success', t(Text.events.pickupRepair, { hp: healAmt }));
      } else {
        sleigh.boostEnergy = SLEIGH.boostMax * sleighUp.boostMaxMult;
        session.timeRemaining += 3;
        pushToast(session, 'success', Text.events.pickupBoost);
      }
      if (session.score > session.bestScore) session.bestScore = session.score;
      uiDirty = true;
    }
  }

  // Rock throw at the Grinch / Boss
  if (grinch && throwRock && session.rockCooldownTimer <= 0) {
    session.rockCooldownTimer = GRINCH.rockCooldown * (loadout ? rockUp.cooldownMult : 1);
    throwPlayerRock(grinch, sleigh.pos, sleigh.yaw, sleigh.vel, loadout ? rockUp : undefined);
    audio.onRockThrow?.();
  }

  // Detect valid rooftop drop zone under Santa
  let activeTarget: HouseTarget | null = null;
  let activeDist = Infinity;
  for (const h of houses) {
    if (h.delivered || session.pendingHouses.has(h.id)) continue;
    const d = Math.hypot(sleigh.pos.x - h.x, sleigh.pos.z - h.z);
    const effRadius = h.deliveryRadius * outfitUp.deliveryRadiusMult;
    if (d <= effRadius && sleigh.pos.y >= h.roofY - 0.5 && sleigh.pos.y <= h.roofY + 25 && d < activeDist) {
      activeDist = d;
      activeTarget = h;
    }
  }

  const nextTargetId = activeTarget ? activeTarget.id : null;
  if (nextTargetId !== session.targetHouseId) {
    session.targetHouseId = nextTargetId;
    uiDirty = true;
  }

  // Automatic gift drop when directly above a valid house rooftop
  if (activeTarget && session.presentsCount > 0 && session.dropCooldownTimer <= 0) {
    session.presentsCount -= 1;
    session.dropCooldownTimer = SLEIGH.dropCooldown;
    session.pendingHouses.add(activeTarget.id);
    sleigh.elfThrowTimer = 0.55;
    const palette = PRESENT_COLORS[activeTarget.id % PRESENT_COLORS.length];
    const isPerfect = activeDist <= activeTarget.deliveryRadius * SCORING.perfectRatio;
    const backX = sleigh.pos.x + Math.sin(sleigh.yaw) * 1.75;
    const backZ = sleigh.pos.z + Math.cos(sleigh.yaw) * 1.75;
    const startY = sleigh.pos.y + 1.15;
    const targetY = activeTarget.roofY + 0.45;
    session.fallingPresents.push({
      id: session.nextPresentId++,
      houseId: activeTarget.id,
      start: { x: backX, y: startY, z: backZ },
      target: { x: activeTarget.x, y: targetY, z: activeTarget.z },
      pos: { x: backX, y: startY, z: backZ },
      rotY: rand() * Math.PI * 2,
      rotX: 0,
      progress: 0,
      duration: 0.54,
      isPerfect,
      boxColor: palette.box,
      ribbonColor: palette.ribbon,
    });
    audio.onPresentDrop?.();
    uiDirty = true;
  }

  // Animate falling presents & resolve landing
  for (let i = session.fallingPresents.length - 1; i >= 0; i--) {
    const fp = session.fallingPresents[i];
    fp.progress = Math.min(1, fp.progress + clampedDt / fp.duration);
    const p = fp.progress;
    const easeGravity = p * p;
    const tossArc = Math.sin(p * Math.PI) * 1.4;
    fp.pos.x = fp.start.x + (fp.target.x - fp.start.x) * p;
    fp.pos.z = fp.start.z + (fp.target.z - fp.start.z) * p;
    fp.pos.y = fp.start.y + (fp.target.y - fp.start.y) * easeGravity + tossArc;
    fp.rotY += clampedDt * 5.2;
    fp.rotX = Math.sin(p * Math.PI) * 0.45;

    if (fp.progress >= 1) {
      session.fallingPresents.splice(i, 1);
      session.pendingHouses.delete(fp.houseId);
      const house = houses[fp.houseId];
      if (house && !house.delivered) {
        house.delivered = true;
        house.deliverPop = 0;
        session.deliveredCount += 1;
        session.streak += 1;
        if (session.streak > session.bestStreak) session.bestStreak = session.streak;

        const streakHit = session.streak % SCORING.streakEvery === 0;
        const basePoints =
          SCORING.deliveryPoints +
          (fp.isPerfect ? SCORING.perfectPoints : 0) +
          (streakHit ? SCORING.streakPoints : 0);
        const gained = Math.round(basePoints * outfitUp.scoreMult);

        const bonusSec = (level ? activeLevel.deliveryBonusSeconds : TIMER.deliveryBonusSeconds) + outfitUp.bonusSecondsExtra;
        const gainedCoins = ECONOMY.coinPerDelivery + (fp.isPerfect ? ECONOMY.coinPerPerfect : 0);

        session.score += gained;
        session.coinsEarned += gainedCoins;
        if (loadout) loadout.coins += gainedCoins;
        if (session.score > session.bestScore) session.bestScore = session.score;
        session.timeRemaining += bonusSec;

        spawnBurst(session, fp.target.x, fp.target.y + 0.5, fp.target.z, 24, false, rand);
        audio.onPresentLand?.();
        audio.onDeliverySuccess?.(fp.isPerfect || streakHit);

        if (streakHit) {
          pushToast(
            session,
            'success',
            t(Text.events.deliveryStreak, {
              streak: session.streak,
              points: gained,
              seconds: bonusSec,
            }),
          );
        } else if (fp.isPerfect) {
          pushToast(
            session,
            'success',
            t(Text.events.deliveryPerfect, { points: gained, seconds: bonusSec }),
          );
        } else {
          pushToast(
            session,
            'success',
            t(Text.events.deliveryStandard, { points: gained, seconds: bonusSec }),
          );
        }

        if (session.deliveredCount >= houses.length) {
          if (!checkLevelVictory(session, houses, level, loadout, audio) && session.isBossLevel && !session.bossDefeated) {
            pushToast(session, 'danger', Text.events.finishBossNow);
          }
        }
        uiDirty = true;
      }
    }
  }

  // Birds & collisions
  const birdStep = stepBirds(
    birds,
    sleigh.pos,
    sleigh.invulnTimer,
    session.elapsedTime,
    clampedDt,
    rand,
    level
      ? { speedMult: level.birdSpeedMult, spawnMult: level.birdSpawnMult, maxBonus: level.maxBirdsBonus }
      : {},
  );
  if (birdStep.chirped) audio.onBirdChirp?.();

  if (birdStep.collided) {
    session.collisions += 1;
    session.streak = 0;
    session.timeRemaining = Math.max(0, session.timeRemaining - TIMER.birdPenaltySeconds);
    sleigh.invulnTimer = SLEIGH.invulnSeconds + outfitUp.invulnBonus;
    sleigh.hitReactTimer = 0.9;
    session.shakeTimer = 0.35;
    audio.onBirdHit?.();
    spawnBurst(session, sleigh.pos.x, sleigh.pos.y, sleigh.pos.z, 14, false, rand);

    if (session.collisions >= TIMER.maxCollisions) {
      session.phase = 'crashing';
      sleigh.crashVelY = -2;
      sleigh.crashRoll = 0;
      sleigh.crashPitch = 0;
      sleigh.crashTimer = 0;
      sleigh.crashImpacted = false;
      pushToast(session, 'crash', Text.events.crashIncoming);
      audio.onCrashStart?.();
      uiDirty = true;
    } else {
      pushToast(
        session,
        'danger',
        t(Text.events.birdHit, {
          seconds: TIMER.birdPenaltySeconds,
          hits: session.collisions,
          max: TIMER.maxCollisions,
        }),
      );
      if (session.timeRemaining <= 0) {
        session.phase = 'gameover';
        session.endReason = 'timeout';
        if (session.score > session.bestScore) session.bestScore = session.score;
        audio.onGameOver?.();
      }
      uiDirty = true;
    }
  }

  // Grinch ground enemies, Boss, shots & player rock hits
  if (grinch && session.phase === 'playing') {
    const gr = stepGrinch(grinch, sleigh.pos, sleigh.invulnTimer, clampedDt, houses, level, rand);
    if (gr.fired) audio.onGrinchShoot?.();
    if (gr.revivedCount > 0) {
      pushToast(session, 'danger', Text.events.grinchRevived);
      uiDirty = true;
    }

    const bossUnit = grinch.units.find((u) => u.isBoss);
    if (bossUnit && bossUnit.hp !== session.bossHp) {
      session.bossHp = bossUnit.hp;
      uiDirty = true;
    }

    if (gr.bossDefeated && !session.bossDefeated) {
      session.bossDefeated = true;
      session.bossHp = 0;
      session.score += 500;
      session.coinsEarned += ECONOMY.coinPerBossDefeat;
      if (loadout) loadout.coins += ECONOMY.coinPerBossDefeat;
      if (session.score > session.bestScore) session.bestScore = session.score;
      if (bossUnit) {
        spawnBurst(session, bossUnit.x, 3.5, bossUnit.z, 46, false, rand);
      }
      audio.onGrinchHit?.(true);
      session.shakeTimer = 0.45;
      if (!checkLevelVictory(session, houses, level, loadout, audio)) {
        pushToast(session, 'success', Text.events.bossDefeated);
      }
      uiDirty = true;
    } else if (gr.hitUnit && session.phase === 'playing') {
      spawnBurst(session, gr.hitUnit.x, 2.2, gr.hitUnit.z, gr.knockedOut ? 28 : 14, false, rand);
      audio.onGrinchHit?.(gr.knockedOut);
      if (gr.hitUnit.isBoss) {
        session.coinsEarned += ECONOMY.coinPerBossHit;
        if (loadout) loadout.coins += ECONOMY.coinPerBossHit;
        pushToast(
          session,
          'success',
          t(Text.events.bossHit, { hp: gr.hitUnit.hp, max: gr.hitUnit.maxHp }),
        );
      } else if (gr.knockedOut) {
        session.score += GRINCH.knockoutBonusPoints;
        session.coinsEarned += ECONOMY.coinPerGrinchKO;
        if (loadout) loadout.coins += ECONOMY.coinPerGrinchKO;
        if (session.score > session.bestScore) session.bestScore = session.score;
        pushToast(
          session,
          'success',
          t(Text.events.grinchKnockedOut, {
            seconds: Math.round(gr.hitUnit.knockoutTimer),
            points: GRINCH.knockoutBonusPoints,
          }),
        );
      } else {
        pushToast(
          session,
          'success',
          t(Text.events.grinchRockHit, { hp: gr.hitUnit.hp, max: gr.hitUnit.maxHp }),
        );
      }
      uiDirty = true;
    }

    if (gr.sleighHit && session.phase === 'playing') {
      session.sleighHealth = Math.max(0, session.sleighHealth - GRINCH.shotDamage);
      sleigh.invulnTimer = SLEIGH.grinchHitInvuln + outfitUp.invulnBonus * 0.5;
      sleigh.hitReactTimer = 0.7;
      session.shakeTimer = 0.35;
      spawnBurst(session, sleigh.pos.x, sleigh.pos.y, sleigh.pos.z, 16, false, rand);
      audio.onBirdHit?.();
      if (session.sleighHealth <= 0) {
        session.phase = 'crashing';
        sleigh.crashVelY = -2;
        sleigh.crashRoll = 0;
        sleigh.crashPitch = 0;
        sleigh.crashTimer = 0;
        sleigh.crashImpacted = false;
        pushToast(session, 'crash', Text.events.crashIncoming);
        audio.onCrashStart?.();
      } else {
        pushToast(session, 'danger', t(Text.events.grinchShotHit, { damage: GRINCH.shotDamage }));
      }
      uiDirty = true;
    }
  }

  void formatTimer;
  return uiDirty;
}
