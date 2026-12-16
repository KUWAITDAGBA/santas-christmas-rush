import { GRINCH, SLEIGH, WORLD } from '../config';
import type { HouseTarget } from './village';

export type GrinchStatus = 'active' | 'knocked_out';

export type GrinchShot = {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
};

export type PlayerRock = {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  life: number;
};

export type GrinchState = {
  x: number;
  z: number;
  yaw: number;
  hp: number;
  status: GrinchStatus;
  knockoutTimer: number;
  fireTimer: number;
  walkPhase: number;
  hitFlashTimer: number;
  recoilTimer: number;
  shots: GrinchShot[];
  rocks: PlayerRock[];
  nextId: number;
};

export function createGrinch(): GrinchState {
  return {
    x: 0,
    z: -18,
    yaw: 0,
    hp: GRINCH.maxHp,
    status: 'active',
    knockoutTimer: 0,
    fireTimer: 2.4,
    walkPhase: 0,
    hitFlashTimer: 0,
    recoilTimer: 0,
    shots: [],
    rocks: [],
    nextId: 1,
  };
}

export function resetGrinch(g: GrinchState) {
  g.x = 0;
  g.z = -18;
  g.yaw = 0;
  g.hp = GRINCH.maxHp;
  g.status = 'active';
  g.knockoutTimer = 0;
  g.fireTimer = 2.4;
  g.walkPhase = 0;
  g.hitFlashTimer = 0;
  g.recoilTimer = 0;
  g.shots.length = 0;
  g.rocks.length = 0;
  g.nextId = 1;
}

function insideHouseFootprint(x: number, z: number, houses: HouseTarget[]): boolean {
  for (const h of houses) {
    if (Math.abs(x - h.x) < h.width * 0.68 && Math.abs(z - h.z) < h.depth * 0.68) return true;
  }
  return false;
}

export function throwPlayerRock(
  g: GrinchState,
  sleighPos: { x: number; y: number; z: number },
  sleighYaw: number,
  sleighVel: { x: number; z: number },
) {
  const startY = sleighPos.y - 0.5;
  const fwdX = -Math.sin(sleighYaw);
  const fwdZ = -Math.cos(sleighYaw);

  // Estimate fall time to ground y=1.4 with initial downward velocity -6 m/s
  const vy0 = -6;
  const dropH = Math.max(2, startY - 1.4);
  const tFlight = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * GRINCH.rockGravity * dropH)) / GRINCH.rockGravity;

  let vx = sleighVel.x * 0.55 + fwdX * 14;
  let vz = sleighVel.z * 0.55 + fwdZ * 14;

  // Smart arcade aim assist when Grinch is active and within range so aerial rock drops feel crisp
  if (g.status === 'active') {
    const dx = g.x - sleighPos.x;
    const dz = g.z - sleighPos.z;
    const horizDist = Math.hypot(dx, dz);
    if (horizDist <= 34) {
      vx = dx / tFlight;
      vz = dz / tFlight;
    }
  }

  g.rocks.push({
    id: g.nextId++,
    x: sleighPos.x,
    y: startY,
    z: sleighPos.z,
    vx,
    vy: vy0,
    vz,
    rotX: 0,
    rotY: 0,
    life: 2.5,
  });
}

export type GrinchStepResult = {
  fired: boolean;
  sleighHit: boolean;
  rockHitGrinch: boolean;
  knockedOut: boolean;
  revived: boolean;
};

export function stepGrinch(
  g: GrinchState,
  sleighPos: { x: number; y: number; z: number },
  invulnTimer: number,
  dt: number,
  houses: HouseTarget[],
): GrinchStepResult {
  const clampedDt = Math.min(dt, 0.08);
  const res: GrinchStepResult = {
    fired: false,
    sleighHit: false,
    rockHitGrinch: false,
    knockedOut: false,
    revived: false,
  };

  if (g.hitFlashTimer > 0) g.hitFlashTimer = Math.max(0, g.hitFlashTimer - clampedDt);
  if (g.recoilTimer > 0) g.recoilTimer = Math.max(0, g.recoilTimer - clampedDt);

  // ---- Grinch State Machine ----
  if (g.status === 'knocked_out') {
    g.knockoutTimer = Math.max(0, g.knockoutTimer - clampedDt);
    if (g.knockoutTimer <= 0) {
      g.status = 'active';
      g.hp = GRINCH.maxHp;
      g.fireTimer = 1.8;
      res.revived = true;
    }
  } else {
    const dx = sleighPos.x - g.x;
    const dz = sleighPos.z - g.z;
    const dist = Math.hypot(dx, dz) || 1;
    g.yaw = Math.atan2(dx, dz);

    // Move closer if far, hold position around ~16m so he stays easy to spot & target
    if (dist > 16) {
      const step = GRINCH.moveSpeed * clampedDt;
      const nx = g.x + (dx / dist) * step;
      const nz = g.z + (dz / dist) * step;
      const limit = WORLD.playHalfExtent - 10;
      if (!insideHouseFootprint(nx, nz, houses) && Math.abs(nx) < limit && Math.abs(nz) < limit) {
        g.x = nx;
        g.z = nz;
      } else if (!insideHouseFootprint(nx, g.z, houses) && Math.abs(nx) < limit) {
        g.x = nx;
      } else if (!insideHouseFootprint(g.x, nz, houses) && Math.abs(nz) < limit) {
        g.z = nz;
      }
      g.walkPhase += clampedDt * 8.5;
    }

    // Shoot upward at Santa's sleigh
    g.fireTimer -= clampedDt;
    if (g.fireTimer <= 0) {
      g.fireTimer = GRINCH.fireInterval;
      g.recoilTimer = 0.25;
      const sy = 2.4;
      const tx = sleighPos.x - g.x;
      const ty = sleighPos.y - sy;
      const tz = sleighPos.z - g.z;
      const d3 = Math.hypot(tx, ty, tz) || 1;
      if (d3 < 130) {
        g.shots.push({
          id: g.nextId++,
          x: g.x,
          y: sy,
          z: g.z,
          vx: (tx / d3) * GRINCH.shotSpeed,
          vy: (ty / d3) * GRINCH.shotSpeed,
          vz: (tz / d3) * GRINCH.shotSpeed,
          life: 4.5,
        });
        res.fired = true;
      }
    }
  }

  // ---- Step Grinch Shots ----
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    s.life -= clampedDt;
    s.x += s.vx * clampedDt;
    s.y += s.vy * clampedDt;
    s.z += s.vz * clampedDt;

    if (s.life <= 0 || s.y < 0.2 || Math.abs(s.x) > WORLD.playHalfExtent + 40 || Math.abs(s.z) > WORLD.playHalfExtent + 40) {
      g.shots.splice(i, 1);
      continue;
    }

    if (invulnTimer <= 0 && !res.sleighHit) {
      const dist = Math.hypot(s.x - sleighPos.x, s.y - sleighPos.y, s.z - sleighPos.z);
      if (dist <= GRINCH.shotHitRadius) {
        g.shots.splice(i, 1);
        res.sleighHit = true;
      }
    }
  }

  // ---- Step Player Rocks ----
  for (let i = g.rocks.length - 1; i >= 0; i--) {
    const r = g.rocks[i];
    r.life -= clampedDt;
    r.vy -= GRINCH.rockGravity * clampedDt;
    r.x += r.vx * clampedDt;
    r.y += r.vy * clampedDt;
    r.z += r.vz * clampedDt;
    r.rotX += clampedDt * 9;
    r.rotY += clampedDt * 6;

    if (g.status === 'active' && r.y <= 4.0) {
      const distToGrinch = Math.hypot(r.x - g.x, r.z - g.z);
      if (distToGrinch <= GRINCH.rockHitRadius) {
        g.rocks.splice(i, 1);
        g.hp = Math.max(0, g.hp - 1);
        g.hitFlashTimer = 0.55;
        res.rockHitGrinch = true;
        if (g.hp <= 0) {
          g.status = 'knocked_out';
          g.knockoutTimer = GRINCH.knockoutSeconds;
          g.shots.length = 0;
          res.knockedOut = true;
        }
        continue;
      }
    }

    if (r.life <= 0 || r.y <= 0.25) {
      g.rocks.splice(i, 1);
    }
  }

  return res;
}
