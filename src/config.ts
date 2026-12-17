// Game-wide settings for Santa's Christmas Rush.
// Must stay a leaf module (no imports from game logic or packages).

export const PHYSICS_DEMO = false;

export const WORLD = {
  /** Half-extent of the playable village area (m). */
  playHalfExtent: 98,
  /** Full ground snow plane size (m). */
  groundSize: 420,
  /** Number of houses in the Christmas community (12-18 required). */
  houseCount: 16,
  /** Seed for deterministic tree/prop placement. */
  seed: 20261225,
};

export const SLEIGH = {
  /** Base cruising max speed (m/s). */
  maxSpeed: 28,
  /** Multiplier applied while Space / Boost is active. */
  boostMultiplier: 1.68,
  /** Vertical climb / dive speed (m/s). */
  verticalSpeed: 14,
  /** Horizontal acceleration rate (1/s). */
  accelRate: 6.5,
  /** Horizontal deceleration / drag rate (1/s). */
  dragRate: 4.5,
  /** Sleigh flight altitude range (m). */
  minY: 5.5,
  maxY: 32,
  /** Ideal starting cruise height (m). */
  startY: 13.5,
  /** Starting spawn position. */
  spawn: [0, 13.5, 62] as [number, number, number],
  /** Sleigh collision radius for bird impacts (m). */
  hitRadius: 2.35,
  /** Invulnerability window after hitting a bird (s). */
  invulnSeconds: 1.5,
  /** Boost energy pool (seconds of continuous boost) and scarce recharge rate. */
  boostMax: 1.5,
  boostRechargeRate: 0.12,
  /** Presents capacity on sleigh & auto-replenish interval (s). */
  maxPresents: 6,
  replenishSeconds: 1.5,
  /** Minimum delay between automatic drops (s). */
  dropCooldown: 0.32,
  /** Gravity during crash sequence (m/s^2). */
  crashGravity: 18,
  /** Sleigh structural health points. */
  maxHealth: 100,
  /** Invulnerability after Grinch projectile hit (s). */
  grinchHitInvuln: 0.9,
};

export const GRINCH = {
  count: 3,
  maxHp: 3,
  /** Knockout / defeat reward duration display (legacy fallback). */
  knockoutSeconds: 25,
  /** Ground patrol / chase speed (m/s). */
  moveSpeed: 7.2,
  /** Seconds between Grinch shots. */
  fireInterval: 3.1,
  /** Speed of Grinch shot toward Santa (m/s). */
  shotSpeed: 24,
  shotDamage: 20,
  shotHitRadius: 2.35,
  /** Rock throw cooldown (s), gravity, aim lock range, and hit radius against a Grinch. */
  rockCooldown: 0.35,
  rockGravity: 34,
  aimRange: 42,
  bossAimRange: 50,
  rockHitRadius: 4.0,
  knockoutBonusPoints: 250,
};

export const TIMER = {
  initialSeconds: 90,
  deliveryBonusSeconds: 4,
  birdPenaltySeconds: 8,
  maxCollisions: 5,
  orangeThreshold: 25,
  redThreshold: 10,
};

export const SCORING = {
  deliveryPoints: 100,
  perfectPoints: 50,
  streakPoints: 50,
  streakEvery: 3,
  /** Fraction of house delivery radius that counts as a "perfect" center drop. */
  perfectRatio: 0.45,
  /** Bonus awarded if all houses are delivered before time runs out. */
  allDeliveredBonus: 500,
};

export const ECONOMY = {
  starterCoins: 25,
  coinPerDelivery: 2,
  coinPerPerfect: 1,
  coinPerGrinchKO: 6,
  coinPerBossHit: 2,
  coinPerBossDefeat: 30,
  coinPerPickup: 4,
};

export const BIRDS = {
  /** Maximum active birds per 30s difficulty tier (0-30s, 30-60s, 60s+). */
  maxCountByTier: [6, 12, 18] as [number, number, number],
  /** Spawn interval (s) per tier. */
  spawnIntervalByTier: [2.2, 1.35, 0.85] as [number, number, number],
  /** Speed range (m/s) per tier. */
  speedRangeByTier: [
    [9, 13.5],
    [13, 18.5],
    [17, 24],
  ] as [[number, number], [number, number], [number, number]],
  /** Flock probability per tier. */
  flockChanceByTier: [0.15, 0.42, 0.65] as [number, number, number],
  hitRadius: 1.05,
};

export const CAMERA = {
  /** Offset behind and above Santa during normal flight (local/world follow). */
  followDistance: 21,
  followHeight: 10.5,
  lookAhead: 6.5,
  followRate: 5.5,
  fov: 48,
  portraitFov: 64,
  far: 800,
};
