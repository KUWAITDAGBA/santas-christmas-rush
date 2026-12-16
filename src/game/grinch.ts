import { GRINCH, WORLD } from '../config';
import type { HouseTarget } from './village';

export type GrinchStatus = 'active' | 'knocked_out';

export type GrinchUnit = {
  id: number;
  homeX: number;
  homeZ: number;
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
};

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

export type GrinchManagerState = {
  units: GrinchUnit[];
  shots: GrinchShot[];
  rocks: PlayerRock[];
  nextId: number;
};

const GRINCH_SPAWNS: Array<{ x: number; z: number; initialFire: number }> = [
  { x: 0, z: -18, initialFire: 2.2 },
  { x: -38, z: 18, initialFire: 3.1 },
  { x: 38, z: 18, initialFire: 3.8 },
];

function makeUnit(id: number, x: number, z: number, initialFire: number): GrinchUnit {
  return {
    id,
    homeX: x,
    homeZ: z,
    x,
    z,
    yaw: 0,
    hp: GRINCH.maxHp,
    status: 'active',
    knockoutTimer: 0,
    fireTimer: initialFire,
    walkPhase: id * 1.1,
    hitFlashTimer: 0,
    recoilTimer: 0,
  };
}

export function createGrinch(): GrinchManagerState {
  return {
    units: GRINCH_SPAWNS.slice(0, GRINCH.count).map((s, idx) => makeUnit(idx + 1, s.x, s.z, s.initialFire)),
    shots: [],
    rocks: [],
    nextId: 10,
  };
}

export function resetGrinch(g: GrinchManagerState) {
  g.units = GRINCH_SPAWNS.slice(0, GRINCH.count).map((s, idx) => makeUnit(idx + 1, s.x, s.z, s.initialFire));
  g.shots.length = 0;
  g.rocks.length = 0;
  g.nextId = 10;
}

function insideHouseFootprint(x: number, z: number, houses: HouseTarget[]): boolean {
  for (const h of houses) {
    if (Math.abs(x - h.x) < h.width * 0.68 && Math.abs(z - h.z) < h.depth * 0.68) return true;
  }
  return false;
}

export function throwPlayerRock(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
  sleighYaw: number,
  sleighVel: { x: number; z: number },
) {
  const startY = sleighPos.y - 0.5;
  const fwdX = -Math.sin(sleighYaw);
  const fwdZ = -Math.cos(sleighYaw);

  const vy0 = -6;
  const dropH = Math.max(2, startY - 1.4);
  const tFlight = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * GRINCH.rockGravity * dropH)) / GRINCH.rockGravity;

  let vx = sleighVel.x * 0.55 + fwdX * 14;
  let vz = sleighVel.z * 0.55 + fwdZ * 14;

  // Smart arcade aim assist toward nearest active Grinch within range
  let bestDist = 36;
  let targetUnit: GrinchUnit | null = null;
  for (const u of g.units) {
    if (u.status !== 'active') continue;
    const d = Math.hypot(u.x - sleighPos.x, u.z - sleighPos.z);
    if (d <= bestDist) {
      bestDist = d;
      targetUnit = u;
    }
  }
  if (targetUnit) {
    vx = (targetUnit.x - sleighPos.x) / tFlight;
    vz = (targetUnit.z - sleighPos.z) / tFlight;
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
  hitUnit: GrinchUnit | null;
  knockedOut: boolean;
  revivedCount: number;
};

export function stepGrinch(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
  invulnTimer: number,
  dt: number,
  houses: HouseTarget[],
): GrinchStepResult {
  const clampedDt = Math.min(dt, 0.08);
  const res: GrinchStepResult = {
    fired: false,
    sleighHit: false,
    hitUnit: null,
    knockedOut: false,
    revivedCount: 0,
  };

  for (const u of g.units) {
    if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - clampedDt);
    if (u.recoilTimer > 0) u.recoilTimer = Math.max(0, u.recoilTimer - clampedDt);

    if (u.status === 'knocked_out') {
      u.knockoutTimer = Math.max(0, u.knockoutTimer - clampedDt);
      if (u.knockoutTimer <= 0) {
        u.status = 'active';
        u.hp = GRINCH.maxHp;
        u.fireTimer = 1.6;
        res.revivedCount += 1;
      }
      continue;
    }

    // Patrol near home sector & track toward Santa when in range
    const dx = sleighPos.x - u.x;
    const dz = sleighPos.z - u.z;
    const distToSanta = Math.hypot(dx, dz) || 1;
    u.yaw = Math.atan2(dx, dz);

    // Pull toward Santa if within 68m, otherwise orbit around home sector
    const goalX = distToSanta < 68 ? sleighPos.x : u.homeX;
    const goalZ = distToSanta < 68 ? sleighPos.z : u.homeZ;
    const gdx = goalX - u.x;
    const gdz = goalZ - u.z;
    const gDist = Math.hypot(gdx, gdz);
    const stopRadius = distToSanta < 68 ? 16 : 4;

    if (gDist > stopRadius) {
      const step = GRINCH.moveSpeed * clampedDt;
      const nx = u.x + (gdx / gDist) * step;
      const nz = u.z + (gdz / gDist) * step;
      const limit = WORLD.playHalfExtent - 10;
      if (!insideHouseFootprint(nx, nz, houses) && Math.abs(nx) < limit && Math.abs(nz) < limit) {
        u.x = nx;
        u.z = nz;
      } else if (!insideHouseFootprint(nx, u.z, houses) && Math.abs(nx) < limit) {
        u.x = nx;
      } else if (!insideHouseFootprint(u.x, nz, houses) && Math.abs(nz) < limit) {
        u.z = nz;
      }
      u.walkPhase += clampedDt * 8.5;
    }

    // Shoot upward at Santa's sleigh when within range
    u.fireTimer -= clampedDt;
    if (u.fireTimer <= 0) {
      u.fireTimer = GRINCH.fireInterval;
      if (distToSanta < 82) {
        u.recoilTimer = 0.25;
        const sy = 2.4;
        const ty = sleighPos.y - sy;
        const d3 = Math.hypot(dx, ty, dz) || 1;
        g.shots.push({
          id: g.nextId++,
          x: u.x,
          y: sy,
          z: u.z,
          vx: (dx / d3) * GRINCH.shotSpeed,
          vy: (ty / d3) * GRINCH.shotSpeed,
          vz: (dz / d3) * GRINCH.shotSpeed,
          life: 4.0,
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

    if (r.y <= 4.0) {
      let struck: GrinchUnit | null = null;
      for (const u of g.units) {
        if (u.status !== 'active') continue;
        if (Math.hypot(r.x - u.x, r.z - u.z) <= GRINCH.rockHitRadius) {
          struck = u;
          break;
        }
      }
      if (struck) {
        g.rocks.splice(i, 1);
        struck.hp = Math.max(0, struck.hp - 1);
        struck.hitFlashTimer = 0.55;
        res.hitUnit = struck;
        if (struck.hp <= 0) {
          struck.status = 'knocked_out';
          struck.knockoutTimer = GRINCH.knockoutSeconds;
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
