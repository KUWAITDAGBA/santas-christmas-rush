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
  roamIndex: number;
  goalX: number;
  goalZ: number;
  roamTimer: number;
  strafeSign: 1 | -1;
  dodgeTimer: number;
  dodgeVx: number;
  dodgeVz: number;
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
  targetId: number | null;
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
  generation: number;
  /** Manually pinned villain id when toggled away from closest, or null for auto-closest. */
  lockedTargetId: number | null;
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

/** Wide map-spanning waypoints keeping villains continuously patrolling around avenues, perimeter, and squares. */
const ROAM_WAYPOINTS: Array<{ x: number; z: number }> = [
  { x: 0, z: -74 },
  { x: 52, z: -52 },
  { x: 76, z: 0 },
  { x: 52, z: 52 },
  { x: 0, z: 74 },
  { x: -52, z: 52 },
  { x: -76, z: 0 },
  { x: -52, z: -52 },
  { x: -14, z: -36 },
  { x: 36, z: -14 },
  { x: 14, z: 36 },
  { x: -36, z: 14 },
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
  const roamIndex = (id * 3) % ROAM_WAYPOINTS.length;
  const wp = ROAM_WAYPOINTS[roamIndex];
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
    roamIndex,
    goalX: wp.x,
    goalZ: wp.z,
    roamTimer: 5.5,
    strafeSign: id % 2 === 0 ? 1 : -1,
    dodgeTimer: 0,
    dodgeVx: 0,
    dodgeVz: 0,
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
    return makeUnit(idx + 1, kind, slot.x, slot.z, slot.initialFire, GRINCH.maxHp);
  });

  if (level?.isBossLevel) {
    units.push(makeUnit(99, 'boss', 0, -32, 2.0, level.bossHp));
  }

  return {
    units,
    shots: [],
    rocks: [],
    nextId: 100,
    generation: 1,
    lockedTargetId: null,
  };
}

export function areAllVillainsDefeated(g: GrinchManagerState): boolean {
  return g.units.every((u) => u.status === 'defeated');
}

export function resetGrinch(g: GrinchManagerState, level?: LevelConfig) {
  const fresh = createGrinch(level);
  g.units = fresh.units;
  g.shots.length = 0;
  g.rocks.length = 0;
  g.nextId = 100;
  g.generation += 1;
  g.lockedTargetId = null;
}

function insideHouseFootprint(x: number, z: number, houses: HouseTarget[]): boolean {
  for (const h of houses) {
    if (Math.abs(x - h.x) < h.width * 0.68 && Math.abs(z - h.z) < h.depth * 0.68) return true;
  }
  return false;
}

function getUnitAimRange(u: GrinchUnit): number {
  return u.isBoss ? GRINCH.bossAimRange : GRINCH.aimRange;
}

/** Returns all active villains within realistic throwing range, sorted closest-first to Santa's sleigh. */
export function getSortedActiveTargets(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
): GrinchUnit[] {
  return g.units
    .filter((u) => {
      if (u.status !== 'active') return false;
      const dist = Math.hypot(u.x - sleighPos.x, u.z - sleighPos.z);
      return dist <= getUnitAimRange(u);
    })
    .sort(
      (a, b) =>
        Math.hypot(a.x - sleighPos.x, a.z - sleighPos.z) -
        Math.hypot(b.x - sleighPos.x, b.z - sleighPos.z),
    );
}

/** Resolves the currently aimed villain: manual lock if active and in range, otherwise closest in-range villain. */
export function getAimTarget(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
): GrinchUnit | null {
  if (g.lockedTargetId !== null) {
    const pinned = g.units.find((u) => u.id === g.lockedTargetId && u.status === 'active');
    if (pinned && Math.hypot(pinned.x - sleighPos.x, pinned.z - sleighPos.z) <= getUnitAimRange(pinned) + 4) {
      return pinned;
    }
    g.lockedTargetId = null;
  }
  const sorted = getSortedActiveTargets(g, sleighPos);
  return sorted[0] ?? null;
}

/** Immediately locks onto the closest in-range active villain (clears any manual pin). */
export function lockClosestTarget(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
): GrinchUnit | null {
  g.lockedTargetId = null;
  return getAimTarget(g, sleighPos);
}

/**
 * Toggles between active in-range villains ordered by distance to Santa:
 * If locked on a non-closest villain, cycling past the in-range list returns cleanly to Closest (`lockedTargetId = null`).
 */
export function toggleAimTarget(
  g: GrinchManagerState,
  sleighPos: { x: number; y: number; z: number },
): { unit: GrinchUnit | null; isClosest: boolean } {
  const sorted = getSortedActiveTargets(g, sleighPos);
  if (sorted.length === 0) {
    g.lockedTargetId = null;
    return { unit: null, isClosest: true };
  }
  if (sorted.length === 1) {
    g.lockedTargetId = null;
    return { unit: sorted[0], isClosest: true };
  }
  const current = getAimTarget(g, sleighPos);
  const idx = current ? sorted.findIndex((u) => u.id === current.id) : 0;
  const nextIdx = (idx + 1) % sorted.length;
  g.lockedTargetId = nextIdx === 0 ? null : sorted[nextIdx].id;
  return { unit: sorted[nextIdx], isClosest: nextIdx === 0 };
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

  const targetUnit = getAimTarget(g, sleighPos);

  let vx = sleighVel.x * 0.55 + fwdX * 22;
  let vy = -10;
  let vz = sleighVel.z * 0.55 + fwdZ * 22;

  if (targetUnit) {
    const dx = targetUnit.x - sleighPos.x;
    const dy = 1.8 + targetUnit.y - startY;
    const dz = targetUnit.z - sleighPos.z;
    const d3 = Math.hypot(dx, dy, dz) || 1;
    const launchSpd = 62;
    vx = (dx / d3) * launchSpd;
    vy = (dy / d3) * launchSpd;
    vz = (dz / d3) * launchSpd;
  }

  g.rocks.push({
    id: g.nextId++,
    targetId: targetUnit ? targetUnit.id : null,
    x: sleighPos.x,
    y: startY,
    z: sleighPos.z,
    vx,
    vy,
    vz,
    rotX: 0,
    rotY: 0,
    life: 3.0,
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

function advanceWaypoint(u: GrinchUnit, houses: HouseTarget[]) {
  for (let tries = 1; tries <= ROAM_WAYPOINTS.length; tries++) {
    const idx = (u.roamIndex + (u.strafeSign > 0 ? tries : ROAM_WAYPOINTS.length - tries)) % ROAM_WAYPOINTS.length;
    const cand = ROAM_WAYPOINTS[idx];
    if (!insideHouseFootprint(cand.x, cand.z, houses)) {
      u.roamIndex = idx;
      u.goalX = cand.x;
      u.goalZ = cand.z;
      u.roamTimer = 6.5;
      return;
    }
  }
}

function moveUnitWithCollisions(u: GrinchUnit, stepX: number, stepZ: number, houses: HouseTarget[]): boolean {
  const limit = WORLD.playHalfExtent - 8;
  const nx = u.x + stepX;
  const nz = u.z + stepZ;
  if (!insideHouseFootprint(nx, nz, houses) && Math.abs(nx) < limit && Math.abs(nz) < limit) {
    u.x = nx;
    u.z = nz;
    return true;
  }
  if (!insideHouseFootprint(nx, u.z, houses) && Math.abs(nx) < limit) {
    u.x = nx;
    return true;
  }
  if (!insideHouseFootprint(u.x, nz, houses) && Math.abs(nz) < limit) {
    u.z = nz;
    return true;
  }
  return false;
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
  const baseSpeed = Math.max(12.5, level?.grinchSpeed ?? GRINCH.moveSpeed + 5);
  const fireInterval = level?.grinchFireInterval ?? GRINCH.fireInterval;
  const shotSpeed = level?.grinchShotSpeed ?? GRINCH.shotSpeed;
  const dodgeChance = level?.grinchDodgeChance ?? 0.25;
  const bossSpeed = Math.max(17, level?.bossSpeed ?? 17);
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
        advanceWaypoint(u, houses);
        res.revivedCount += 1;
      }
      continue;
    }

    if (u.dodgeTimer <= 0 && u.stunTimer <= 0) {
      for (const r of g.rocks) {
        if (r.targetId !== u.id && r.y < 8 && Math.hypot(r.x - u.x, r.z - u.z) < 14) {
          if (rand() < dodgeChance) {
            const rx = u.x - r.x;
            const rz = u.z - r.z;
            const len = Math.hypot(rx, rz) || 1;
            u.dodgeVx = (-rz / len) * u.strafeSign * (u.isBoss ? 22 : u.kind === 'cookie' ? 19 : 16);
            u.dodgeVz = (rx / len) * u.strafeSign * (u.isBoss ? 22 : u.kind === 'cookie' ? 19 : 16);
            u.dodgeTimer = 0.36;
          }
          break;
        }
      }
    }

    const dx = sleighPos.x - u.x;
    const dz = sleighPos.z - u.z;
    const distToSanta = Math.hypot(dx, dz) || 1;
    const speedMul = (u.stunTimer > 0 ? 0.42 : 1) * (u.kind === 'cookie' ? 1.24 : u.kind === 'scrooge' ? 1.12 : 1);

    if (u.dodgeTimer > 0) {
      u.dodgeTimer = Math.max(0, u.dodgeTimer - clampedDt);
      moveUnitWithCollisions(u, u.dodgeVx * clampedDt, u.dodgeVz * clampedDt, houses);
      u.y = Math.sin((u.dodgeTimer / 0.36) * Math.PI) * (u.isBoss ? 2.4 : u.kind === 'cookie' ? 2.1 : 1.5);
      u.walkPhase += clampedDt * 15;
    } else {
      u.y = u.kind === 'cookie' ? Math.abs(Math.sin(u.walkPhase * 0.6)) * 0.65 : 0;
      u.roamTimer -= clampedDt;

      // Pick next map-wide waypoint when reaching current goal or timer expires
      const gx = u.goalX - u.x;
      const gz = u.goalZ - u.z;
      const goalDist = Math.hypot(gx, gz);
      if (goalDist < 7 || u.roamTimer <= 0) {
        advanceWaypoint(u, houses);
      }

      // Combine continuous cross-map roaming with light flanking toward Santa so villains always travel boldly around the map!
      const nx = (u.goalX - u.x) / (Math.hypot(u.goalX - u.x, u.goalZ - u.z) || 1);
      const nz = (u.goalZ - u.z) / (Math.hypot(u.goalX - u.x, u.goalZ - u.z) || 1);
      const sx = dx / distToSanta;
      const sz = dz / distToSanta;

      const moveSpd = (u.isBoss ? bossSpeed : baseSpeed) * speedMul;
      const mixX = nx * 0.78 + sx * 0.22;
      const mixZ = nz * 0.78 + sz * 0.22;
      const mLen = Math.hypot(mixX, mixZ) || 1;
      const stepX = (mixX / mLen) * moveSpd * clampedDt;
      const stepZ = (mixZ / mLen) * moveSpd * clampedDt;

      const moved = moveUnitWithCollisions(u, stepX, stepZ, houses);
      if (!moved) {
        u.strafeSign = (u.strafeSign * -1) as 1 | -1;
        advanceWaypoint(u, houses);
      }

      u.yaw = u.recoilTimer > 0 ? Math.atan2(dx, dz) : Math.atan2(mixX, mixZ);
      u.walkPhase += clampedDt * (11.5 * speedMul);
    }

    // Shoot upward at Santa's sleigh while running
    u.fireTimer -= clampedDt * (u.stunTimer > 0 ? 0.35 : 1);
    if (u.fireTimer <= 0) {
      if (u.isBoss) {
        const enraged = u.hp <= u.maxHp * 0.5;
        u.fireTimer = bossFireInterval * (enraged ? 0.78 : 1);
        if (distToSanta < 115) {
          u.recoilTimer = 0.36;
          // Giant Cookie Man shoots dodgeable boulders straight out of his giant mouth!
          const fwdX = Math.sin(u.yaw);
          const fwdZ = Math.cos(u.yaw);
          const mx = u.x + fwdX * 1.65;
          const mz = u.z + fwdZ * 1.65;
          const sy = 6.1;
          const mDx = sleighPos.x - mx;
          const mDz = sleighPos.z - mz;
          const ty = sleighPos.y - sy;
          const baseYaw = Math.atan2(mDx, mDz);
          const spreadAngles = enraged ? [-0.18, 0, 0.18] : [-0.12, 0.12];
          const horiz = Math.hypot(mDx, mDz) || 1;
          for (const a of spreadAngles) {
            const sdx = Math.sin(baseYaw + a) * horiz;
            const sdz = Math.cos(baseYaw + a) * horiz;
            const d3 = Math.hypot(sdx, ty, sdz) || 1;
            const bSpd = 26 * (enraged ? 1.1 : 1.0);
            g.shots.push({
              id: g.nextId++,
              shotKind: 'boss',
              isBossShot: true,
              x: mx,
              y: sy,
              z: mz,
              vx: (sdx / d3) * bSpd,
              vy: (ty / d3) * bSpd,
              vz: (sdz / d3) * bSpd,
              life: 5.0,
            });
          }
          res.fired = true;
        }
      } else {
        const kindInterval = u.kind === 'cookie' ? fireInterval * 0.85 : u.kind === 'scrooge' ? fireInterval * 0.9 : fireInterval;
        u.fireTimer = kindInterval;
        if (distToSanta < 96) {
          u.recoilTimer = 0.25;
          const sy = 2.4;
          const ty = sleighPos.y - sy;
          const d3 = Math.hypot(dx, ty, dz) || 1;
          const kSpd = shotSpeed * (u.kind === 'cookie' ? 1.08 : u.kind === 'scrooge' ? 1.04 : 1);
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

  // ---- Step Guided Player Rocks ----
  const applyRockHit = (u: GrinchUnit, r: PlayerRock, direct: boolean) => {
    u.hp = Math.max(0, u.hp - (direct ? r.damage : Math.max(1, r.damage - 1)));
    u.hitFlashTimer = 0.55;
    if (r.stunExtraSeconds > 0) u.stunTimer = Math.max(u.stunTimer, r.stunExtraSeconds * 0.4);
    res.hitUnit = u;
    res.hitCount += 1;
    if (u.hp <= 0) {
      u.status = 'defeated';
      if (u.isBoss) {
        res.bossDefeated = true;
      } else {
        res.knockedOut = true;
      }
      if (g.lockedTargetId === u.id) g.lockedTargetId = null;
    }
  };

  for (let i = g.rocks.length - 1; i >= 0; i--) {
    const r = g.rocks[i];
    r.life -= clampedDt;

    // Direct guided lock-on flight straight into the targeted villain's center
    const locked = r.targetId !== null ? g.units.find((u) => u.id === r.targetId && u.status === 'active') : null;
    if (locked) {
      const targetY = locked.y + (locked.isBoss ? 3.5 : 1.8);
      const tdx = locked.x - r.x;
      const tdy = targetY - r.y;
      const tdz = locked.z - r.z;
      const tDist = Math.hypot(tdx, tdy, tdz) || 1;
      const spd = 64;
      const hitThreshold = (locked.isBoss ? 5.2 : 3.4) * r.hitRadiusMult;
      const stepDist = spd * clampedDt;

      if (tDist <= stepDist + hitThreshold) {
        r.x = locked.x;
        r.y = targetY;
        r.z = locked.z;
      } else {
        r.vx = (tdx / tDist) * spd;
        r.vy = (tdy / tDist) * spd;
        r.vz = (tdz / tDist) * spd;
        r.x += r.vx * clampedDt;
        r.y = Math.max(1.2, r.y + r.vy * clampedDt);
        r.z += r.vz * clampedDt;
      }
    } else {
      r.vy -= GRINCH.rockGravity * clampedDt;
      r.x += r.vx * clampedDt;
      r.y += r.vy * clampedDt;
      r.z += r.vz * clampedDt;
    }

    r.rotX += clampedDt * 9;
    r.rotY += clampedDt * 6;

    let struck: GrinchUnit | null = null;
    for (const u of g.units) {
      if (u.status !== 'active') continue;
      const centerY = u.y + (u.isBoss ? 3.5 : 1.8);
      const hitDist3D = (u.isBoss ? 5.4 : 3.6) * r.hitRadiusMult;
      if (Math.hypot(r.x - u.x, r.y - centerY, r.z - u.z) <= hitDist3D) {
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
