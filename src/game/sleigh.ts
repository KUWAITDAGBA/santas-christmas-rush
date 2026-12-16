import { SLEIGH, WORLD } from '../config';
import { rooftopClearanceAt, type HouseTarget } from './village';

export type SleighState = {
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  /** Facing yaw in radians (0 = -z forward, +pi/2 = -x left). */
  yaw: number;
  /** Pitch tilt in radians (nose down negative, up positive). */
  pitch: number;
  /** Roll bank angle in radians when turning. */
  bank: number;
  boosting: boolean;
  boostEnergy: number;
  invulnTimer: number;
  hitReactTimer: number;
  /** Crash animation state. */
  crashVelY: number;
  crashRoll: number;
  crashPitch: number;
  crashTimer: number;
  crashImpacted: boolean;
  gallopPhase: number;
  hoverPhase: number;
};

export type SleighInput = {
  /** -1 left (A/Left), +1 right (D/Right). */
  moveX: number;
  /** +1 forward (W/Up toward -Z), -1 backward (S/Down toward +Z). */
  moveZ: number;
  /** -1 down, +1 up. */
  climb: number;
  boost: boolean;
};

export function createSleigh(): SleighState {
  const [x, y, z] = SLEIGH.spawn;
  return {
    pos: { x, y, z },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    bank: 0,
    boosting: false,
    boostEnergy: SLEIGH.boostMax,
    invulnTimer: 0,
    hitReactTimer: 0,
    crashVelY: 0,
    crashRoll: 0,
    crashPitch: 0,
    crashTimer: 0,
    crashImpacted: false,
    gallopPhase: 0,
    hoverPhase: 0,
  };
}

export function resetSleigh(s: SleighState) {
  const [x, y, z] = SLEIGH.spawn;
  s.pos.x = x;
  s.pos.y = y;
  s.pos.z = z;
  s.vel.x = 0;
  s.vel.y = 0;
  s.vel.z = 0;
  s.yaw = 0;
  s.pitch = 0;
  s.bank = 0;
  s.boosting = false;
  s.boostEnergy = SLEIGH.boostMax;
  s.invulnTimer = 0;
  s.hitReactTimer = 0;
  s.crashVelY = 0;
  s.crashRoll = 0;
  s.crashPitch = 0;
  s.crashTimer = 0;
  s.crashImpacted = false;
  s.gallopPhase = 0;
  s.hoverPhase = 0;
}

function wrapAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Normal playable flight step: smooth 3D movement, steering tilt, boost, and rooftop/world bounds. */
export function stepSleigh(s: SleighState, input: SleighInput, dt: number, houses: HouseTarget[]) {
  const clampedDt = Math.min(dt, 0.08);

  if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - clampedDt);
  if (s.hitReactTimer > 0) s.hitReactTimer = Math.max(0, s.hitReactTimer - clampedDt);

  const hasMove = Math.hypot(input.moveX, input.moveZ) > 0.05;
  const wantsBoost = input.boost && s.boostEnergy > 0.05 && hasMove;
  s.boosting = wantsBoost;
  if (wantsBoost) {
    s.boostEnergy = Math.max(0, s.boostEnergy - clampedDt);
  } else {
    s.boostEnergy = Math.min(SLEIGH.boostMax, s.boostEnergy + SLEIGH.boostRechargeRate * clampedDt);
  }

  // Normalize diagonal input so diagonal flight isn't 1.41x faster
  let ix = input.moveX;
  let iz = input.moveZ;
  const mag = Math.hypot(ix, iz);
  if (mag > 1) {
    ix /= mag;
    iz /= mag;
  }

  // W / Up (+moveZ) flies toward -Z; D / Right (+moveX) flies toward +X
  const maxSpd = SLEIGH.maxSpeed * (wantsBoost ? SLEIGH.boostMultiplier : 1);
  const targetVx = ix * maxSpd;
  const targetVz = -iz * maxSpd;
  const rate = hasMove ? SLEIGH.accelRate : SLEIGH.dragRate;
  const blend = 1 - Math.exp(-rate * clampedDt);

  s.vel.x += (targetVx - s.vel.x) * blend;
  s.vel.z += (targetVz - s.vel.z) * blend;

  // Vertical movement (Q/E, Shift/Ctrl, or mobile ▲/▼)
  const targetVy = input.climb * SLEIGH.verticalSpeed;
  s.vel.y += (targetVy - s.vel.y) * (1 - Math.exp(-8 * clampedDt));

  s.pos.x += s.vel.x * clampedDt;
  s.pos.z += s.vel.z * clampedDt;
  s.pos.y += s.vel.y * clampedDt;

  // World boundaries
  const limit = WORLD.playHalfExtent;
  if (s.pos.x < -limit) {
    s.pos.x = -limit;
    if (s.vel.x < 0) s.vel.x = 0;
  } else if (s.pos.x > limit) {
    s.pos.x = limit;
    if (s.vel.x > 0) s.vel.x = 0;
  }
  if (s.pos.z < -limit) {
    s.pos.z = -limit;
    if (s.vel.z < 0) s.vel.z = 0;
  } else if (s.pos.z > limit) {
    s.pos.z = limit;
    if (s.vel.z > 0) s.vel.z = 0;
  }

  // Prevent clipping through rooftops while keeping vertical freedom
  const roofFloor = rooftopClearanceAt(s.pos.x, s.pos.z, houses);
  const minY = Math.max(SLEIGH.minY, roofFloor > 0 ? roofFloor + 2.2 : SLEIGH.minY);
  if (s.pos.y < minY) {
    // Gently ride up over tall roofs rather than snapping harshly
    s.pos.y += (minY - s.pos.y) * Math.min(1, clampedDt * 14);
    if (s.vel.y < 0) s.vel.y = 0;
  } else if (s.pos.y > SLEIGH.maxY) {
    s.pos.y = SLEIGH.maxY;
    if (s.vel.y > 0) s.vel.y = 0;
  }

  // Smooth yaw toward travel velocity; keep nose facing -Z when yaw=0 -> yaw = atan2(-vx, -vz)
  const horizSpeed = Math.hypot(s.vel.x, s.vel.z);
  let yawDiff = 0;
  if (horizSpeed > 1.2) {
    const desiredYaw = Math.atan2(-s.vel.x, -s.vel.z);
    yawDiff = wrapAngle(desiredYaw - s.yaw);
    s.yaw = wrapAngle(s.yaw + yawDiff * (1 - Math.exp(-8.5 * clampedDt)));
  }

  // Tilt / bank into turns and pitch with climb & acceleration
  const targetBank = clamp(-yawDiff * 0.55 - ix * 0.16, -0.45, 0.45);
  const targetPitch = clamp(s.vel.y * 0.028 - (wantsBoost ? 0.08 : 0), -0.35, 0.35);
  s.bank += (targetBank - s.bank) * (1 - Math.exp(-10 * clampedDt));
  s.pitch += (targetPitch - s.pitch) * (1 - Math.exp(-10 * clampedDt));

  s.hoverPhase += clampedDt * 3.2;
  s.gallopPhase += clampedDt * (6.5 + horizSpeed * 0.25);
}

/** Graceful scenic autopilot flight over the village for the Main Menu background. */
export function stepSleighMenuAutopilot(s: SleighState, elapsed: number, dt: number) {
  const clampedDt = Math.min(dt, 0.08);
  const angle = elapsed * 0.26;
  const rx = 44;
  const rz = 38;
  const nextX = Math.sin(angle) * rx;
  const nextZ = Math.sin(angle * 2) * (rz * 0.55);
  const nextY = 16.5 + Math.sin(elapsed * 0.9) * 2.2;

  const dx = nextX - s.pos.x;
  const dz = nextZ - s.pos.z;
  if (Math.hypot(dx, dz) > 0.001) {
    const desiredYaw = Math.atan2(-dx, -dz);
    const diff = wrapAngle(desiredYaw - s.yaw);
    s.yaw = wrapAngle(s.yaw + diff * Math.min(1, clampedDt * 5));
    s.bank += (clamp(-diff * 1.4, -0.35, 0.35) - s.bank) * Math.min(1, clampedDt * 6);
  }
  s.pos.x = nextX;
  s.pos.y = nextY;
  s.pos.z = nextZ;
  s.pitch = Math.cos(elapsed * 0.9) * 0.08;
  s.boosting = false;
  s.invulnTimer = 0;
  s.hitReactTimer = 0;
  s.hoverPhase += clampedDt * 3;
  s.gallopPhase += clampedDt * 10;
}

/** Dramatic 5th-collision crash fall sequence: shakes violently, tilts down, impacts snow. */
export function stepSleighCrash(s: SleighState, dt: number): boolean {
  const clampedDt = Math.min(dt, 0.08);
  s.crashTimer += clampedDt;
  if (s.crashImpacted) return true;

  s.crashVelY -= SLEIGH.crashGravity * clampedDt;
  s.vel.x *= Math.exp(-1.5 * clampedDt);
  s.vel.z *= Math.exp(-1.5 * clampedDt);
  s.pos.x += s.vel.x * clampedDt;
  s.pos.z += s.vel.z * clampedDt;
  s.pos.y += s.crashVelY * clampedDt;

  s.crashPitch = Math.max(-0.95, s.crashPitch - clampedDt * 1.15);
  s.crashRoll += clampedDt * 3.8;
  s.gallopPhase += clampedDt * 18;

  if (s.pos.y <= 1.1) {
    s.pos.y = 1.1;
    s.crashImpacted = true;
    return true;
  }
  return false;
}
