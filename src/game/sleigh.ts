import { SLEIGH, WORLD } from '../config';
import { rooftopClearanceAt, type HouseTarget } from './village';

export type SleighState = {
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  /** Forward speed along sleigh heading (+ forward, - reverse). */
  forwardSpeed: number;
  /** Facing yaw in radians (0 = -z forward, +pi/2 = -x left). */
  yaw: number;
  /** Pitch tilt in radians. */
  pitch: number;
  /** Roll bank angle in radians when turning. */
  bank: number;
  boosting: boolean;
  boostEnergy: number;
  invulnTimer: number;
  hitReactTimer: number;
  /** Elf gift-throwing animation timer (s). */
  elfThrowTimer: number;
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
  /** -1 turn left (A/Left), +1 turn right (D/Right). */
  moveX: number;
  /** +1 forward (W/Up), -1 backward (S/Down). */
  moveZ: number;
  /** -1 down, +1 up. */
  climb: number;
  boost: boolean;
};

const TURN_SPEED = 2.35; // rad/s

export function createSleigh(): SleighState {
  const [x, y, z] = SLEIGH.spawn;
  return {
    pos: { x, y, z },
    vel: { x: 0, y: 0, z: 0 },
    forwardSpeed: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    boosting: false,
    boostEnergy: SLEIGH.boostMax,
    invulnTimer: 0,
    hitReactTimer: 0,
    elfThrowTimer: 0,
    crashVelY: 0,
    crashRoll: 0,
    crashPitch: 0,
    crashTimer: 0,
    crashImpacted: false,
    gallopPhase: 0,
    hoverPhase: 0,
  };
}

export function resetSleigh(s: SleighState, boostMax = SLEIGH.boostMax) {
  const [x, y, z] = SLEIGH.spawn;
  s.pos.x = x;
  s.pos.y = y;
  s.pos.z = z;
  s.vel.x = 0;
  s.vel.y = 0;
  s.vel.z = 0;
  s.forwardSpeed = 0;
  s.yaw = 0;
  s.pitch = 0;
  s.bank = 0;
  s.boosting = false;
  s.boostEnergy = boostMax;
  s.invulnTimer = 0;
  s.hitReactTimer = 0;
  s.elfThrowTimer = 0;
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

/**
 * Sleigh-relative arcade flight step:
 * - A / Left (-moveX) always turns left
 * - D / Right (+moveX) always turns right
 * - W / Up (+moveZ) always moves forward along the sleigh heading
 * - S / Down (-moveZ) moves backward
 */
export function stepSleigh(
  s: SleighState,
  input: SleighInput,
  dt: number,
  houses: HouseTarget[],
  speedMult = 1,
  boostMaxMult = 1,
  turnMult = 1,
) {
  const clampedDt = Math.min(dt, 0.08);
  const boostCap = SLEIGH.boostMax * boostMaxMult;

  if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - clampedDt);
  if (s.hitReactTimer > 0) s.hitReactTimer = Math.max(0, s.hitReactTimer - clampedDt);
  if (s.elfThrowTimer > 0) s.elfThrowTimer = Math.max(0, s.elfThrowTimer - clampedDt);

  const hasForward = Math.abs(input.moveZ) > 0.05;
  const wantsBoost = input.boost && s.boostEnergy > 0.05;
  s.boosting = wantsBoost;
  if (wantsBoost) {
    s.boostEnergy = Math.max(0, s.boostEnergy - clampedDt);
  } else {
    s.boostEnergy = Math.min(boostCap, s.boostEnergy + SLEIGH.boostRechargeRate * clampedDt);
  }

  // Turn left (A: moveX < 0 -> +yaw) and right (D: moveX > 0 -> -yaw)
  const turnInput = clamp(input.moveX, -1, 1);
  if (Math.abs(turnInput) > 0.02) {
    s.yaw = wrapAngle(s.yaw - turnInput * TURN_SPEED * turnMult * clampedDt);
  }

  // Forward / backward acceleration relative to sleigh heading
  const maxSpd = SLEIGH.maxSpeed * speedMult * (wantsBoost ? SLEIGH.boostMultiplier : 1);
  let targetSpeed = 0;
  if (input.moveZ > 0.05) {
    targetSpeed = input.moveZ * maxSpd;
  } else if (input.moveZ < -0.05) {
    targetSpeed = input.moveZ * (SLEIGH.maxSpeed * 0.55);
  } else if (wantsBoost) {
    targetSpeed = maxSpd;
  }

  const rate = hasForward || wantsBoost ? SLEIGH.accelRate : SLEIGH.dragRate;
  s.forwardSpeed += (targetSpeed - s.forwardSpeed) * (1 - Math.exp(-rate * clampedDt));

  const fwdX = -Math.sin(s.yaw);
  const fwdZ = -Math.cos(s.yaw);
  s.vel.x = fwdX * s.forwardSpeed;
  s.vel.z = fwdZ * s.forwardSpeed;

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
    s.vel.x = Math.max(0, s.vel.x);
  } else if (s.pos.x > limit) {
    s.pos.x = limit;
    s.vel.x = Math.min(0, s.vel.x);
  }
  if (s.pos.z < -limit) {
    s.pos.z = -limit;
    s.vel.z = Math.max(0, s.vel.z);
  } else if (s.pos.z > limit) {
    s.pos.z = limit;
    s.vel.z = Math.min(0, s.vel.z);
  }

  // Prevent clipping through rooftops while keeping vertical freedom
  const roofFloor = rooftopClearanceAt(s.pos.x, s.pos.z, houses);
  const minY = Math.max(SLEIGH.minY, roofFloor > 0 ? roofFloor + 2.2 : SLEIGH.minY);
  if (s.pos.y < minY) {
    s.pos.y += (minY - s.pos.y) * Math.min(1, clampedDt * 14);
    if (s.vel.y < 0) s.vel.y = 0;
  } else if (s.pos.y > SLEIGH.maxY) {
    s.pos.y = SLEIGH.maxY;
    if (s.vel.y > 0) s.vel.y = 0;
  }

  // Bank left (+roll around +z) on A, bank right (-roll) on D
  const targetBank = clamp(-turnInput * 0.34, -0.42, 0.42);
  const targetPitch = clamp(s.vel.y * 0.028 - (wantsBoost ? 0.08 : 0), -0.35, 0.35);
  s.bank += (targetBank - s.bank) * (1 - Math.exp(-10 * clampedDt));
  s.pitch += (targetPitch - s.pitch) * (1 - Math.exp(-10 * clampedDt));

  const horizSpeed = Math.hypot(s.vel.x, s.vel.z);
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
    s.bank += (clamp(diff * 1.4, -0.35, 0.35) - s.bank) * Math.min(1, clampedDt * 6);
  }
  s.pos.x = nextX;
  s.pos.y = nextY;
  s.pos.z = nextZ;
  s.pitch = Math.cos(elapsed * 0.9) * 0.08;
  s.boosting = false;
  s.invulnTimer = 0;
  s.hitReactTimer = 0;
  s.elfThrowTimer = 0;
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
