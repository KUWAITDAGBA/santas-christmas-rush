import { GRINCH, WORLD } from '../config';
import type { LevelConfig } from './levels';
import { getRockUpgrade, type RockUpgrade } from './upgrades';
import type { HouseTarget } from './village';

export type EnemyKind = 'grinch' | 'scrooge' | 'cookie' | 'boss';
export type GrinchStatus = 'active' | 'knocked_out' | 'defeated';

export type GrinchUnit = {
  id: number;
  kind: EnemyKind;
  isBoss: boolean;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  status: GrinchStatus;
  knockoutTimer: number;
  fireTimer: number;
  walkPhase: number;
  patrolAngle: number;
  patrolSpeed: number;
  strafeSign: 1 | -1;
  dodgeTimer: number;
  dodgeVx: number;
  dodgeVz: number;
  leapPhase: number;
  hitFlashTimer: number;
  recoilTimer: number;
  stunTimer: number;
};

export type GrinchShot = {
  id: number;
  shotKind: EnemyKind;
  isBossShot: boolean;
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
  damage: number;
  splashRadius: number;
  stunExtraSeconds: number;
  hitRadiusMult: number;
  color: string;
  emissive: string;
  scale: number;
};

export type GrinchManagerState = {
  units: GrinchUnit[];
  shots: GrinchShot[];
  rocks: PlayerRock[];
  nextId: number;
};

const SPAWN_SLOTS: Array<{ x: number; z: number; initialFire: number }> = [
  { x: 0, z: -18, initialFire: 2.1 },
  { x: -38, z: 18, initialFire: 2.8 },
  { x: 38, z: 18, initialFire: 3.4 },
  { x: 0, z: -48, initialFire: 2.5 },
  { x: -48, z: -36, initialFire: 3.2 },
  { x: 48, z: -36, initialFire: 2.9 },
  { x: -46, z: 46, initialFire: 3.5 },
  { x: 46, z: 46, initialFire: 2.4 },
];

function makeUnit(
  id: number,
  kind: EnemyKind,
  x: number,
  z: number,
  initialFire: number,
  maxHp: number,
): GrinchUnit {
  const isBoss = kind === 'boss';
  return {
    id,
    kind,
    isBoss,
    homeX: x,
    homeZ: z,
    x,
    y: 0,
    z,
    yaw: 0,
    hp: maxHp,
    maxHp,
    status: 'active',
    knockoutTimer: 0,
    fireTimer: initialFire,
    walkPhase: id * 1.1,
    patrolAngle: id * 1.37,
    patrolSpeed: isBoss ? 0.72 : kind === 'cookie' ? 1.05 : kind === 'scrooge' ? 0.92 : 0.78 + (id % 3) * 0.12,
    strafeSign: id % 2 === 0 ? 1 : -1,
    dodgeTimer: 0,
    dodgeVx: 0,
    dodgeVz: 0,
    leapPhase: 0,
    hitFlashTimer: 0,
    recoilTimer: 0,
    stunTimer: 0,
  };
}

export function createGrinch(level?: LevelConfig): GrinchManagerState {
  const roster = level?.villainRoster ?? { grinch: GRINCH.count, scrooge: 0, cookie: 0 };
  const kinds: EnemyKind[] = [
    ...Array.from({ length: roster.grinch }, (): EnemyKind => 'grinch'),
    ...Array.from({ length: roster.scrooge }, (): EnemyKind => 'scrooge'),
    ...Array.from({ length: roster.cookie }, (): EnemyKind => 'cookie'),
  ];

  const units = kinds.map((kind, idx) => {
    const slot = SPAWN_SLOTS[idx % SPAWN_SLOTS.length];
    const hp = kind === 'grinch' ? GRINCH.maxHp : 3;
    return makeUnit(idx + 1, kind, slot.x, slot.z, slot.initialFire, hp);
  });

  if (level?.isBossLevel) {
    units.push(makeUnit(99, 'boss', 0, -32, 2.0, level.bossHp));
  }

  return {
    units,
    shots: [],
    rocks: [],
    nextId: 100,
  };
}

export function resetGrinch(g: GrinchManagerState, level?: LevelConfig) {
  const fresh = createGrinch(level);
  g.units = fresh.units;
  g.shots.length = 0;
  g.rocks.length = 0;
  g.nextId = 100;
}

function insideHouseFootprint(x: number, z: number, houses: HouseTarget[]): boolean {
  for (const h of houses) {
    if (Math.abs(x - h.x) < h.width * 0.7 && Math.abs(z - h.z) < h.depth * 0.7) return true;
  }
  return false;
}

export function getAimTarget(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
): GrinchUnit | null {
  let bestDist = 54;
  let target: GrinchUnit | null = null;
  for (const u of g.units) {
    if (u.status !== 'active') continue;
    const d = Math.hypot(u.x - sleighPos.x, u.z - sleighPos.z);
    if (d <= bestDist) {
      bestDist = d;
      target = u;
    }
  }
  return target;
}

export function throwPlayerRock(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
  sleighYaw: number,
  sleighVel: { x: number; z: number },
  rockSpec?: RockUpgrade,
) {
  const spec = rockSpec ?? getRockUpgrade('cobble');
  const startY = sleighPos.y - 0.5;
  const fwdX = -Math.sin(sleighYaw);
  const fwdZ = -Math.cos(sleighYaw);

  const vy0 = -8;
  const dropH = Math.max(2, startY - 1.6);
  const tFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * GRINCH.rockGravity * dropH)) / GRINCH.rockGravity;

  let vx = sleighVel.x * 0.55 + fwdX * 15;
  let vz = sleighVel.z * 0.55 + fwdZ * 15;

  const targetUnit = getAimTarget(g, sleighPos);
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
    damage: spec.damage,
    splashRadius: spec.splashRadius,
    stunExtraSeconds: spec.stunExtraSeconds,
    hitRadiusMult: spec.hitRadiusMult,
    color: spec.color,
    emissive: spec.emissive,
    scale: spec.scale,
  });
}

export type GrinchStepResult = {
  fired: boolean;
  sleighHit: boolean;
  hitUnit: GrinchUnit | null;
  hitCount: number;
  knockedOut: boolean;
  bossDefeated: boolean;
  revivedCount: number;
};

function moveUnitWithCollisions(u: GrinchUnit, stepX: number, stepZ: number, houses: HouseTarget[]) {
  const limit = WORLD.playHalfExtent - 8;
  const nx = u.x + stepX;
  const nz = u.z + stepZ;
  if (!insideHouseFootprint(nx, nz, houses) && Math.abs(nx) < limit && Math.abs(nz) < limit) {
    u.x = nx;
    u.z = nz;
  } else if (!insideHouseFootprint(nx, u.z, houses) && Math.abs(nx) < limit) {
    u.x = nx;
    u.strafeSign = (u.strafeSign * -1) as 1 | -1;
  } else if (!insideHouseFootprint(u.x, nz, houses) && Math.abs(nz) < limit) {
    u.z = nz;
    u.strafeSign = (u.strafeSign * -1) as 1 | -1;
  } else {
    u.strafeSign = (u.strafeSign * -1) as 1 | -1;
  }
}

export function stepGrinch(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
  invulnTimer: number,
  dt: number,
  houses: HouseTarget[],
  level?: LevelConfig,
  rand: () => number = Math.random,
): GrinchStepResult {
  const clampedDt = Math.min(dt, 0.08);
  const baseSpeed = level?.grinchSpeed ?? GRINCH.moveSpeed;
  const fireInterval = level?.grinchFireInterval ?? GRINCH.fireInterval;
  const shotSpeed = level?.grinchShotSpeed ?? GRINCH.shotSpeed;
  const dodgeChance = level?.grinchDodgeChance ?? 0.25;
  const bossSpeed = level?.bossSpeed ?? 16;
  const bossFireInterval = level?.bossFireInterval ?? 2.1;

  const res: GrinchStepResult = {
    fired: false,
    sleighHit: false,
    hitUnit: null,
    hitCount: 0,
    knockedOut: false,
    bossDefeated: false,
    revivedCount: 0,
  };

  for (const u of g.units) {
    if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - clampedDt);
    if (u.recoilTimer > 0) u.recoilTimer = Math.max(0, u.recoilTimer - clampedDt);
    if (u.stunTimer > 0) u.stunTimer = Math.max(0, u.stunTimer - clampedDt);

    if (u.status === 'defeated') continue;

    if (u.status === 'knocked_out') {
      u.knockoutTimer = Math.max(0, u.knockoutTimer - clampedDt);
      if (u.knockoutTimer <= 0) {
        u.status = 'active';
        u.hp = u.maxHp;
        u.fireTimer = 1.4;
        res.revivedCount += 1;
      }
      continue;
    }

    if (u.dodgeTimer <= 0 && u.stunTimer <= 0) {
      for (const r of g.rocks) {
        if (r.y < 8 && Math.hypot(r.x - u.x, r.z - u.z) < 15) {
          if (rand() < dodgeChance) {
            const rx = u.x - r.x;
            const rz = u.z - r.z;
            const len = Math.hypot(rx, rz) || 1;
            u.dodgeVx = (-rz / len) * u.strafeSign * (u.isBoss ? 22 : u.kind === 'cookie' ? 19 : 16);
            u.dodgeVz = (rx / len) * u.strafeSign * (u.isBoss ? 22 : u.kind === 'cookie' ? 19 : 16);
            u.dodgeTimer = 0.42;
            u.leapPhase = Math.PI;
          }
          break;
        }
      }
    }

    const dx = sleighPos.x - u.x;
    const dz = sleighPos.z - u.z;
    const distToSanta = Math.hypot(dx, dz) || 1;
    u.yaw = Math.atan2(dx, dz);

    const speedMul = (u.stunTimer > 0 ? 0.38 : 1) * (u.kind === 'cookie' ? 1.2 : u.kind === 'scrooge' ? 1.1 : 1);

    if (u.dodgeTimer > 0) {
      u.dodgeTimer = Math.max(0, u.dodgeTimer - clampedDt);
      moveUnitWithCollisions(u, u.dodgeVx * clampedDt, u.dodgeVz * clampedDt, houses);
      u.y = Math.sin((u.dodgeTimer / 0.42) * Math.PI) * (u.isBoss ? 2.4 : u.kind === 'cookie' ? 2.1 : 1.5);
      u.walkPhase += clampedDt * 14;
    } else {
      // Cookie Monster bounces/hops continuously as he scurries!
      u.y = u.kind === 'cookie' ? Math.abs(Math.sin(u.walkPhase * 0.6)) * 0.55 : 0;
      u.patrolAngle += clampedDt * u.patrolSpeed * u.strafeSign * speedMul;

      if (u.isBoss) {
        const enraged = u.hp <= u.maxHp * 0.5;
        const moveSpd = bossSpeed * (enraged ? 1.25 : 1) * (u.stunTimer > 0 ? 0.4 : 1);
        const orbitR = distToSanta < 75 ? 26 : 36;
        const targetX = Math.cos(u.patrolAngle) * orbitR + sleighPos.x * 0.28;
        const targetZ = Math.sin(u.patrolAngle) * orbitR + sleighPos.z * 0.28;
        const gx = targetX - u.x;
        const gz = targetZ - u.z;
        const gd = Math.hypot(gx, gz) || 1;
        moveUnitWithCollisions(u, (gx / gd) * moveSpd * clampedDt, (gz / gd) * moveSpd * clampedDt, houses);
        u.walkPhase += clampedDt * 10.5;
      } else {
        const moveSpd = baseSpeed * speedMul;
        const orbitRadius = 16;
        const patrolX = u.homeX + Math.cos(u.patrolAngle) * orbitRadius;
        const patrolZ = u.homeZ + Math.sin(u.patrolAngle) * orbitRadius;

        let dirX = 0;
        let dirZ = 0;
        if (distToSanta < 72) {
          const nx = dx / distToSanta;
          const nz = dz / distToSanta;
          const perpX = -nz * u.strafeSign;
          const perpZ = nx * u.strafeSign;
          const chaseWeight = distToSanta > 22 ? 0.72 : -0.25;
          dirX = nx * chaseWeight + perpX * 0.78;
          dirZ = nz * chaseWeight + perpZ * 0.78;
        } else {
          dirX = patrolX - u.x;
          dirZ = patrolZ - u.z;
        }
        const dl = Math.hypot(dirX, dirZ) || 1;
        moveUnitWithCollisions(u, (dirX / dl) * moveSpd * clampedDt, (dirZ / dl) * moveSpd * clampedDt, houses);
        u.walkPhase += clampedDt * (9.5 * speedMul);
      }
    }

    // Shoot upward at Santa's sleigh
    u.fireTimer -= clampedDt * (u.stunTimer > 0 ? 0.35 : 1);
    if (u.fireTimer <= 0) {
      if (u.isBoss) {
        const enraged = u.hp <= u.maxHp * 0.5;
        u.fireTimer = bossFireInterval * (enraged ? 0.72 : 1);
        if (distToSanta < 98) {
          u.recoilTimer = 0.32;
          const sy = 4.4;
          const ty = sleighPos.y - sy;
          const baseYaw = Math.atan2(dx, dz);
          const spreadAngles = enraged ? [-0.26, -0.09, 0.09, 0.26] : [-0.2, 0, 0.2];
          const horiz = Math.hypot(dx, dz) || 1;
          for (const a of spreadAngles) {
            const sdx = Math.sin(baseYaw + a) * horiz;
            const sdz = Math.cos(baseYaw + a) * horiz;
            const d3 = Math.hypot(sdx, ty, sdz) || 1;
            const bSpd = shotSpeed * (enraged ? 1.16 : 1.05);
            g.shots.push({
              id: g.nextId++,
              shotKind: 'boss',
              isBossShot: true,
              x: u.x,
              y: sy,
              z: u.z,
              vx: (sdx / d3) * bSpd,
              vy: (ty / d3) * bSpd,
              vz: (sdz / d3) * bSpd,
              life: 4.5,
            });
          }
          res.fired = true;
        }
      } else {
        const kindInterval = u.kind === 'cookie' ? fireInterval * 0.78 : u.kind === 'scrooge' ? fireInterval * 0.85 : fireInterval;
        u.fireTimer = kindInterval;
        if (distToSanta < 86) {
          u.recoilTimer = 0.25;
          const sy = 2.4;
          const ty = sleighPos.y - sy;
          const d3 = Math.hypot(dx, ty, dz) || 1;
          const kSpd = shotSpeed * (u.kind === 'cookie' ? 1.14 : u.kind === 'scrooge' ? 1.08 : 1);
          g.shots.push({
            id: g.nextId++,
            shotKind: u.kind,
            isBossShot: false,
            x: u.x,
            y: sy,
            z: u.z,
            vx: (dx / d3) * kSpd,
            vy: (ty / d3) * kSpd,
            vz: (dz / d3) * kSpd,
            life: 4.0,
          });
          res.fired = true;
        }
      }
    }
  }

  // ---- Step Villain Shots ----
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i];
    s.life -= clampedDt;
    s.x += s.vx * clampedDt;
    s.y += s.vy * clampedDt;
    s.z += s.vz * clampedDt;

    if (s.life <= 0 || s.y < 0.2 || Math.abs(s.x) > WORLD.playHalfExtent + 45 || Math.abs(s.z) > WORLD.playHalfExtent + 45) {
      g.shots.splice(i, 1);
      continue;
    }

    if (invulnTimer <= 0 && !res.sleighHit) {
      const hitRad = s.isBossShot ? GRINCH.shotHitRadius * 1.25 : GRINCH.shotHitRadius;
      const dist = Math.hypot(s.x - sleighPos.x, s.y - sleighPos.y, s.z - sleighPos.z);
      if (dist <= hitRad) {
        g.shots.splice(i, 1);
        res.sleighHit = true;
      }
    }
  }

  // ---- Step Player Rocks ----
  const applyRockHit = (u: GrinchUnit, r: PlayerRock, direct: boolean) => {
    u.hp = Math.max(0, u.hp - (direct ? r.damage : Math.max(1, r.damage - 1)));
    u.hitFlashTimer = 0.55;
    if (r.stunExtraSeconds > 0) u.stunTimer = Math.max(u.stunTimer, r.stunExtraSeconds * 0.4);
    res.hitUnit = u;
    res.hitCount += 1;
    if (u.hp <= 0) {
      if (u.isBoss) {
        u.status = 'defeated';
        res.bossDefeated = true;
      } else {
        u.status = 'knocked_out';
        u.knockoutTimer = GRINCH.knockoutSeconds + r.stunExtraSeconds;
        res.knockedOut = true;
      }
    }
  };

  for (let i = g.rocks.length - 1; i >= 0; i--) {
    const r = g.rocks[i];
    r.life -= clampedDt;
    r.vy -= GRINCH.rockGravity * clampedDt;
    r.x += r.vx * clampedDt;
    r.y += r.vy * clampedDt;
    r.z += r.vz * clampedDt;
    r.rotX += clampedDt * 9;
    r.rotY += clampedDt * 6;

    if (r.y <= 5.5) {
      let struck: GrinchUnit | null = null;
      for (const u of g.units) {
        if (u.status !== 'active') continue;
        const unitRad = (u.isBoss ? GRINCH.rockHitRadius * 1.45 : GRINCH.rockHitRadius) * r.hitRadiusMult;
        if (Math.hypot(r.x - u.x, r.z - u.z) <= unitRad && r.y <= (u.isBoss ? 6.2 : 4.4)) {
          struck = u;
          break;
        }
      }
      if (struck) {
        g.rocks.splice(i, 1);
        applyRockHit(struck, r, true);
        if (r.splashRadius > 0) {
          for (const other of g.units) {
            if (other.id !== struck.id && other.status === 'active') {
              if (Math.hypot(r.x - other.x, r.z - other.z) <= r.splashRadius) {
                applyRockHit(other, r, false);
              }
            }
          }
        }
        continue;
      }
    }

    if (r.life <= 0 || r.y <= 0.25) {
      if (r.splashRadius > 0) {
        for (const u of g.units) {
          if (u.status === 'active' && Math.hypot(r.x - u.x, r.z - u.z) <= r.splashRadius * 0.85) {
            applyRockHit(u, r, false);
          }
        }
      }
      g.rocks.splice(i, 1);
    }
  }

  return res;
}
