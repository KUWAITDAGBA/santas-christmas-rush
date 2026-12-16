import { GRINCH, SCORING, SLEIGH, TIMER } from '../config';
import { stepBirds, resetBirds, type BirdManagerState } from './birds';
import { resetGrinch, stepGrinch, throwPlayerRock, type GrinchManagerState } from './grinch';
import { Text, formatTimer, t } from './locale';
import { resetSleigh, stepSleigh, stepSleighCrash, stepSleighMenuAutopilot, type SleighInput, type SleighState } from './sleigh';
import { resetHouses, type HouseTarget } from './village';

export type GamePhase = 'menu' | 'howto' | 'playing' | 'crashing' | 'gameover';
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
  timeRemaining: number;
  elapsedTime: number;
  score: number;
  bestScore: number;
  sleighHealth: number;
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
    timeRemaining: TIMER.initialSeconds,
    elapsedTime: 0,
    score: 0,
    bestScore,
    sleighHealth: SLEIGH.maxHealth,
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
) {
  resetSleigh(sleigh);
  resetHouses(houses);
  resetBirds(birds);
  if (grinch) resetGrinch(grinch);
  session.phase = 'playing';
  session.endReason = null;
  session.timeRemaining = TIMER.initialSeconds;
  session.elapsedTime = 0;
  session.score = 0;
  session.sleighHealth = SLEIGH.maxHealth;
  session.deliveredCount = 0;
  session.streak = 0;
  session.bestStreak = 0;
  session.collisions = 0;
  session.presentsCount = SLEIGH.maxPresents;
  session.presentReplenishTimer = 0;
  session.dropCooldownTimer = 0;
  session.rockCooldownTimer = 0;
  session.shakeTimer = 0;
  session.targetHouseId = null;
  session.lastWarnSecond = -1;
  session.pendingHouses.clear();
  session.fallingPresents.length = 0;
  session.particles.length = 0;
  session.toasts.length = 0;
}

function pushToast(session: GameSession, kind: GameToast['kind'], text: string) {
  session.toasts.unshift({ id: session.nextToastId++, kind, text, ttl: 2.5 });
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

/**
 * Advances one simulation frame of Santa's Christmas Rush.
 * Returns true if discrete UI state (phase, score, counts, toasts) changed.
 */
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
): boolean {
  const clampedDt = Math.min(dt, 0.08);
  let uiDirty = false;

  // House delivered pop animation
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

  if (session.phase === 'menu' || session.phase === 'howto') {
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

  // Subtle warning tick at <= 10s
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

  // Move Santa's sleigh
  stepSleigh(sleigh, input, clampedDt, houses);

  // Replenish presents in Santa's bag
  if (session.presentsCount < SLEIGH.maxPresents) {
    session.presentReplenishTimer += clampedDt;
    if (session.presentReplenishTimer >= SLEIGH.replenishSeconds) {
      session.presentReplenishTimer -= SLEIGH.replenishSeconds;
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

  // Rock throw at the Grinch (Space / mobile ROCK button)
  if (grinch && throwRock && session.rockCooldownTimer <= 0) {
    session.rockCooldownTimer = GRINCH.rockCooldown;
    throwPlayerRock(grinch, sleigh.pos, sleigh.yaw, sleigh.vel);
    audio.onRockThrow?.();
  }

  // Detect valid rooftop drop zone under Santa
  let activeTarget: HouseTarget | null = null;
  let activeDist = Infinity;
  for (const h of houses) {
    if (h.delivered || session.pendingHouses.has(h.id)) continue;
    const d = Math.hypot(sleigh.pos.x - h.x, sleigh.pos.z - h.z);
    if (d <= h.deliveryRadius && sleigh.pos.y >= h.roofY - 0.5 && sleigh.pos.y <= h.roofY + 24 && d < activeDist) {
      activeDist = d;
      activeTarget = h;
    }
  }

  const nextTargetId = activeTarget ? activeTarget.id : null;
  if (nextTargetId !== session.targetHouseId) {
    session.targetHouseId = nextTargetId;
    uiDirty = true;
  }

  // Automatic gift drop when directly above a valid house rooftop (elf throws from back of sleigh!)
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

  // Animate falling presents & resolve landing (arc from elf's throw, then gravity drop)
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
        const gained =
          SCORING.deliveryPoints +
          (fp.isPerfect ? SCORING.perfectPoints : 0) +
          (streakHit ? SCORING.streakPoints : 0);

        session.score += gained;
        if (session.score > session.bestScore) session.bestScore = session.score;
        session.timeRemaining += TIMER.deliveryBonusSeconds;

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
              seconds: TIMER.deliveryBonusSeconds,
            }),
          );
        } else if (fp.isPerfect) {
          pushToast(
            session,
            'success',
            t(Text.events.deliveryPerfect, { points: gained, seconds: TIMER.deliveryBonusSeconds }),
          );
        } else {
          pushToast(
            session,
            'success',
            t(Text.events.deliveryStandard, { points: gained, seconds: TIMER.deliveryBonusSeconds }),
          );
        }

        if (session.deliveredCount >= houses.length) {
          session.score += SCORING.allDeliveredBonus;
          if (session.score > session.bestScore) session.bestScore = session.score;
          pushToast(session, 'success', t(Text.events.allDelivered, { bonus: SCORING.allDeliveredBonus }));
          session.phase = 'gameover';
          session.endReason = 'complete';
          audio.onGameOver?.();
        }
        uiDirty = true;
      }
    }
  }

  // Birds & collisions
  const birdStep = stepBirds(birds, sleigh.pos, sleigh.invulnTimer, session.elapsedTime, clampedDt, rand);
  if (birdStep.chirped) audio.onBirdChirp?.();

  if (birdStep.collided) {
    session.collisions += 1;
    session.streak = 0;
    session.timeRemaining = Math.max(0, session.timeRemaining - TIMER.birdPenaltySeconds);
    sleigh.invulnTimer = SLEIGH.invulnSeconds;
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

  // Grinch ground enemies, shots & player rock hits
  if (grinch && session.phase === 'playing') {
    const gr = stepGrinch(grinch, sleigh.pos, sleigh.invulnTimer, clampedDt, houses);
    if (gr.fired) audio.onGrinchShoot?.();
    if (gr.revivedCount > 0) {
      pushToast(session, 'danger', Text.events.grinchRevived);
      uiDirty = true;
    }
    if (gr.hitUnit) {
      spawnBurst(session, gr.hitUnit.x, 2.2, gr.hitUnit.z, gr.knockedOut ? 28 : 14, false, rand);
      audio.onGrinchHit?.(gr.knockedOut);
      if (gr.knockedOut) {
        session.score += GRINCH.knockoutBonusPoints;
        if (session.score > session.bestScore) session.bestScore = session.score;
        pushToast(
          session,
          'success',
          t(Text.events.grinchKnockedOut, {
            seconds: GRINCH.knockoutSeconds,
            points: GRINCH.knockoutBonusPoints,
          }),
        );
      } else {
        pushToast(
          session,
          'success',
          t(Text.events.grinchRockHit, { hp: gr.hitUnit.hp, max: GRINCH.maxHp }),
        );
      }
      uiDirty = true;
    }
    if (gr.sleighHit) {
      session.sleighHealth = Math.max(0, session.sleighHealth - GRINCH.shotDamage);
      sleigh.invulnTimer = SLEIGH.grinchHitInvuln;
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

  // Keep formatTimer import used even if called in UI/HUD
  void formatTimer;
  return uiDirty;
}
