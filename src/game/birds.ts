import { BIRDS, SLEIGH, WORLD } from '../config';

export type BirdEntity = {
  id: number;
  pos: { x: number; y: number; z: number };
  dirX: number;
  dirZ: number;
  yaw: number;
  speed: number;
  baseY: number;
  waveAmp: number;
  waveFreq: number;
  wavePhase: number;
  flapPhase: number;
  color: string;
  bellyColor: string;
  scale: number;
  scattered: boolean;
  scatterTimer: number;
};

export type BirdManagerState = {
  birds: BirdEntity[];
  spawnTimer: number;
  nextId: number;
};

const BIRD_COLORS = [
  { body: '#d93d3d', belly: '#ffe7cc' }, // Robin / Cardinal
  { body: '#3b82f6', belly: '#e6f2ff' }, // Bluejay
  { body: '#f59e0b', belly: '#fff7d6' }, // Goldfinch
  { body: '#8b5cf6', belly: '#ede9fe' }, // Purple Martin
];

export function createBirds(): BirdManagerState {
  return { birds: [], spawnTimer: 1.2, nextId: 1 };
}

export function resetBirds(b: BirdManagerState) {
  b.birds.length = 0;
  b.spawnTimer = 1.1;
  b.nextId = 1;
}

/** Difficulty tier (0: first 30s, 1: 30-60s, 2: final 30s+). Based strictly on elapsed seconds. */
export function getDifficultyTier(elapsedSeconds: number): 0 | 1 | 2 {
  if (elapsedSeconds < 30) return 0;
  if (elapsedSeconds < 60) return 1;
  return 2;
}

function spawnBird(
  state: BirdManagerState,
  tier: 0 | 1 | 2,
  sleighPos: { x: number; y: number; z: number },
  rand: () => number,
  offsetX = 0,
  offsetY = 0,
  offsetZ = 0,
  sharedAngle?: number,
  sharedSpeed?: number,
) {
  const edge = WORLD.playHalfExtent + 24;
  // Choose an incoming direction from any side of the village
  const angle = sharedAngle ?? rand() * Math.PI * 2;
  const dirX = Math.cos(angle);
  const dirZ = Math.sin(angle);

  // Aim vaguely through the village or near Santa's altitude band so obstacles stay engaging
  const lateral = (rand() - 0.5) * WORLD.playHalfExtent * 1.4;
  const perpX = -dirZ;
  const perpZ = dirX;
  const startX = -dirX * edge + perpX * lateral + offsetX;
  const startZ = -dirZ * edge + perpZ * lateral + offsetZ;

  // Height spans Santa's flight zone (some near Santa's current altitude, some higher/lower)
  const targetY =
    rand() < 0.45
      ? Math.max(8, Math.min(28, sleighPos.y + (rand() - 0.5) * 6))
      : 8 + rand() * 19;

  const [minSpd, maxSpd] = BIRDS.speedRangeByTier[tier];
  const speed = sharedSpeed ?? minSpd + rand() * (maxSpd - minSpd);
  const palette = BIRD_COLORS[Math.floor(rand() * BIRD_COLORS.length)];

  state.birds.push({
    id: state.nextId++,
    pos: { x: startX, y: targetY + offsetY, z: startZ },
    dirX,
    dirZ,
    yaw: Math.atan2(-dirX, -dirZ),
    speed,
    baseY: targetY + offsetY,
    waveAmp: tier === 0 ? 0.5 : tier === 1 ? 1.4 : 2.5,
    waveFreq: tier === 0 ? 1.5 : tier === 1 ? 2.4 : 3.4,
    wavePhase: rand() * Math.PI * 2,
    flapPhase: rand() * Math.PI * 2,
    color: palette.body,
    bellyColor: palette.belly,
    scale: 0.95 + rand() * 0.35,
    scattered: false,
    scatterTimer: 0,
  });
}

/**
 * Updates all bird positions, spawns single birds or flocks based on elapsed time,
 * and returns true if a new collision with Santa's sleigh occurred.
 */
export function stepBirds(
  state: BirdManagerState,
  sleighPos: { x: number; y: number; z: number },
  invulnTimer: number,
  elapsedSeconds: number,
  dt: number,
  rand: () => number = Math.random,
  levelScale: { speedMult?: number; spawnMult?: number; maxBonus?: number } = {},
): { collided: boolean; chirped: boolean } {
  const clampedDt = Math.min(dt, 0.08);
  const tier = getDifficultyTier(elapsedSeconds);
  const maxBirds = BIRDS.maxCountByTier[tier] + (levelScale.maxBonus ?? 0);
  const speedMult = levelScale.speedMult ?? 1;
  const spawnMult = levelScale.spawnMult ?? 1;
  let chirped = false;

  state.spawnTimer -= clampedDt;
  if (state.spawnTimer <= 0 && state.birds.length < maxBirds) {
    const baseInterval = BIRDS.spawnIntervalByTier[tier] * spawnMult;
    state.spawnTimer = baseInterval * (0.65 + rand() * 0.75);

    const isFlock = rand() < BIRDS.flockChanceByTier[tier];
    const count = isFlock ? Math.min(maxBirds - state.birds.length, tier === 2 ? 4 : 3) : 1;
    const flockAngle = rand() * Math.PI * 2;
    const [minSpd, maxSpd] = BIRDS.speedRangeByTier[tier];
    const flockSpeed = (minSpd + rand() * (maxSpd - minSpd)) * speedMult;

    for (let i = 0; i < count; i++) {
      const spread = i === 0 ? 0 : (i - 0.5) * 4.5;
      spawnBird(
        state,
        tier,
        sleighPos,
        rand,
        (rand() - 0.5) * spread,
        (rand() - 0.5) * 2.5,
        (rand() - 0.5) * spread,
        flockAngle + (rand() - 0.5) * 0.14,
        flockSpeed * (0.94 + rand() * 0.12),
      );
    }
    if (rand() < 0.45) chirped = true;
  }

  let collided = false;
  const bound = WORLD.playHalfExtent + 36;
  const hitDist = SLEIGH.hitRadius + BIRDS.hitRadius;

  for (let i = state.birds.length - 1; i >= 0; i--) {
    const b = state.birds[i];
    b.flapPhase += clampedDt * (b.scattered ? 26 : 12 + b.speed * 0.35);

    if (b.scattered) {
      b.scatterTimer += clampedDt;
      b.pos.x += b.dirX * b.speed * 1.4 * clampedDt;
      b.pos.z += b.dirZ * b.speed * 1.4 * clampedDt;
      b.pos.y += 14 * clampedDt;
      if (b.scatterTimer > 1.2) {
        state.birds.splice(i, 1);
      }
      continue;
    }

    b.wavePhase += clampedDt * b.waveFreq;
    b.pos.x += b.dirX * b.speed * clampedDt;
    b.pos.z += b.dirZ * b.speed * clampedDt;
    b.pos.y = b.baseY + Math.sin(b.wavePhase) * b.waveAmp;

    if (Math.abs(b.pos.x) > bound || Math.abs(b.pos.z) > bound) {
      state.birds.splice(i, 1);
      continue;
    }

    if (!collided && invulnTimer <= 0) {
      const dist = Math.hypot(b.pos.x - sleighPos.x, b.pos.y - sleighPos.y, b.pos.z - sleighPos.z);
      if (dist <= hitDist) {
        collided = true;
        b.scattered = true;
        b.dirX = -b.dirX;
        b.dirZ = -b.dirZ;
      }
    }
  }

  return { collided, chirped };
}
