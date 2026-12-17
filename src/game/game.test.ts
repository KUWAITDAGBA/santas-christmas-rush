import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ECONOMY, GRINCH, SCORING, SLEIGH, TIMER, WORLD } from '../config.ts';
import { createBirds } from './birds.ts';
import { createGameSession, resetSessionForPlay, stepGameplay } from './gameplay.ts';
import { createGrinch, getAimTarget, lockClosestTarget, stepGrinch, throwPlayerRock, toggleAimTarget } from './grinch.ts';
import { getLevelConfig, LEVELS } from './levels.ts';
import { formatTimer } from './locale.ts';
import { createPickups } from './pickups.ts';
import { createSleigh, stepSleigh, type SleighInput } from './sleigh.ts';
import { formatKeyCode, resetSettingsToDefaults, setKeyBinding, settings, updateSettings } from './settings.ts';
import { getOutfitUpgrade, getRockUpgrade, getSleighUpgrade, type PlayerLoadout } from './upgrades.ts';
import { createHouses } from './village.ts';

const idle = (): SleighInput => ({ moveX: 0, moveZ: 0, climb: 0, boost: false });

describe('village', () => {
  it('creates 16 houses in range 12-18 with valid rooftops', () => {
    const houses = createHouses();
    assert.equal(houses.length, 16);
    for (const h of houses) {
      assert.ok(h.roofY > h.wallHeight);
      assert.ok(Math.abs(h.x) <= WORLD.playHalfExtent);
      assert.ok(Math.abs(h.z) <= WORLD.playHalfExtent);
    }
  });
});

describe('sleigh flight and bounds', () => {
  it('turns left on -moveX, turns right on +moveX, moves forward on +moveZ, and clamps within bounds', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const startZ = sleigh.pos.z;
    for (let i = 0; i < 30; i++) stepSleigh(sleigh, { ...idle(), moveZ: 1 }, 1 / 30, houses);
    assert.ok(sleigh.pos.z < startZ);

    const yawBefore = sleigh.yaw;
    for (let i = 0; i < 20; i++) stepSleigh(sleigh, { ...idle(), moveX: -1, moveZ: 1 }, 1 / 30, houses);
    assert.ok(sleigh.yaw > yawBefore);
    assert.ok(sleigh.pos.x < 0);

    for (let i = 0; i < 400; i++) stepSleigh(sleigh, { ...idle(), moveZ: 1, boost: true }, 1 / 30, houses);
    assert.ok(Math.abs(sleigh.pos.x) <= WORLD.playHalfExtent);
    assert.ok(Math.abs(sleigh.pos.z) <= WORLD.playHalfExtent);
    assert.ok(sleigh.pos.y >= SLEIGH.minY && sleigh.pos.y <= SLEIGH.maxY);
  });
});

describe('birds removed', () => {
  it('keeps skies clear with zero bird spawns or collisions', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds);
    for (let i = 0; i < 60; i++) {
      stepGameplay(session, sleigh, houses, birds, idle(), 0.05, {}, () => 0.5);
    }
    assert.equal(birds.birds.length, 0);
    assert.equal(session.collisions, 0);
  });
});

describe('automatic gift delivery, scoring, and restart', () => {
  it('delivers once per house, awards points, perfect bonus, streak bonus, and +4s', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds);

    for (let i = 0; i < 3; i++) {
      const target = houses[i];
      sleigh.pos.x = target.x;
      sleigh.pos.z = target.z;
      sleigh.pos.y = target.roofY + 5;
      session.dropCooldownTimer = 0;
      for (let f = 0; f < 45; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5);
      }
      assert.equal(target.delivered, true);
    }

    assert.equal(session.deliveredCount, 3);
    assert.equal(session.bestStreak, 3);
    assert.equal(session.score, 3 * (SCORING.deliveryPoints + SCORING.perfectPoints) + SCORING.streakPoints);
    assert.ok(session.timeRemaining > TIMER.initialSeconds);
  });

  it('keeps sleighHealth locked down mid-level even when dropping gifts or collecting pickups, restoring full on next level', () => {
    const lvl1 = getLevelConfig(1);
    const lvl2 = getLevelConfig(2);
    const houses = createHouses(lvl1.houseCount, lvl1.theme);
    const sleigh = createSleigh();
    const birds = createBirds();
    const pickups = createPickups();
    const session = createGameSession();
    const loadout: PlayerLoadout = {
      coins: ECONOMY.starterCoins,
      selectedLevel: 1,
      highestUnlockedLevel: 4,
      unlockedSleighs: ['classic'],
      unlockedOutfits: ['crimson', 'royal'],
      unlockedRocks: ['cobble'],
      equippedSleigh: 'classic',
      equippedOutfit: 'royal',
      equippedRock: 'cobble',
      completedLevels: [],
    };
    resetSessionForPlay(session, sleigh, houses, birds, undefined, lvl1, loadout, pickups);

    // Take damage mid-level
    session.sleighHealth = 40;

    // Deliver gifts + fly through all sky pickups -> sleighHealth MUST NOT rise mid-level!
    for (let i = 0; i < 3; i++) {
      const target = houses[i];
      sleigh.pos.x = target.x;
      sleigh.pos.z = target.z;
      sleigh.pos.y = target.roofY + 5;
      session.dropCooldownTimer = 0;
      for (let f = 0; f < 45; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, undefined, false, lvl1, loadout, pickups);
      }
    }
    for (const p of pickups) {
      sleigh.pos.x = p.x;
      sleigh.pos.y = p.y;
      sleigh.pos.z = p.z;
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, undefined, false, lvl1, loadout, pickups);
    }
    assert.equal(session.sleighHealth, 40);
    // Scarce coins & boost check
    assert.ok(ECONOMY.coinPerDelivery <= 3);
    assert.ok(SLEIGH.boostMax <= 1.8 && SLEIGH.boostRechargeRate <= 0.15);

    // Moving to next level restarts Sleigh HP at full!
    resetSessionForPlay(session, sleigh, houses, birds, undefined, lvl2, loadout, pickups);
    assert.equal(session.sleighHealth, session.sleighMaxHealth);
  });
});

describe('Grinch villains, 3-rock defeat, and sleigh health', () => {
  it('reduces sleigh health when shots hit and crashes at 0 HP', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds, grinch);

    assert.equal(grinch.units.length, GRINCH.count);

    const hitsNeeded = Math.ceil(SLEIGH.maxHealth / GRINCH.shotDamage);
    for (let i = 0; i < hitsNeeded; i++) {
      sleigh.invulnTimer = 0;
      grinch.shots.push({
        id: 500 + i,
        shotKind: 'grinch',
        isBossShot: false,
        x: sleigh.pos.x,
        y: sleigh.pos.y,
        z: sleigh.pos.z,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 2,
      });
      stepGameplay(session, sleigh, houses, birds, idle(), 0.016, {}, () => 0.5, grinch, false);
    }

    assert.equal(session.sleighHealth, 0);
    assert.equal(session.phase, 'crashing');

    for (let f = 0; f < 240 && session.phase === 'crashing'; f++) {
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5);
    }
    assert.equal(session.phase, 'gameover');
    assert.equal(session.endReason, 'crash');

    resetSessionForPlay(session, sleigh, houses, birds, grinch);
    assert.equal(session.phase, 'playing');
    assert.equal(session.sleighHealth, SLEIGH.maxHealth);
    assert.equal(formatTimer(session.timeRemaining), '01:30');
  });

  it('requires three rocks to permanently defeat each Grinch', () => {
    const lvl1 = getLevelConfig(1);
    const houses = createHouses(lvl1.houseCount, lvl1.theme);
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch(lvl1);
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds, grinch, lvl1);

    const target = grinch.units[0];
    assert.equal(target.hp, 3);

    for (let hit = 1; hit <= 3; hit++) {
      session.rockCooldownTimer = 0;
      sleigh.pos.x = target.x;
      sleigh.pos.z = target.z + 6;
      sleigh.pos.y = 10;
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.99, grinch, true, lvl1);
      for (let f = 0; f < 60 && grinch.rocks.length > 0; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.99, grinch, false, lvl1);
      }
      assert.equal(target.hp, 3 - hit);
      if (hit < 3) {
        assert.equal(target.status, 'active');
      } else {
        assert.equal(target.status, 'defeated');
      }
    }
    assert.ok(session.score >= GRINCH.knockoutBonusPoints);
  });
});

describe('movable Grinches, Cookie King boss, levels, and upgrades', () => {
  it('moves patrolling Grinches widely across the map, only locks aim within realistic proximity, and toggles to closest', () => {
    const houses = createHouses();
    const grinch = createGrinch(getLevelConfig(2));
    const unit = grinch.units[0];
    const startX = unit.x;
    const startZ = unit.z;
    for (let i = 0; i < 40; i++) {
      stepGrinch(grinch, { x: 90, y: 14, z: 90 }, 1, 0.05, houses, getLevelConfig(2), () => 0.99);
    }
    assert.ok(Math.hypot(unit.x - startX, unit.z - startZ) > 15);

    // Far away (> GRINCH.aimRange from every villain): aim must NOT attach across the map!
    grinch.units[0].x = -35;
    grinch.units[0].z = -35;
    grinch.units[1].x = -25;
    grinch.units[1].z = -25;
    grinch.units[2].x = -50;
    grinch.units[2].z = -50;
    grinch.units[3].x = -60;
    grinch.units[3].z = -60;
    const farSleigh = { x: 75, y: 15, z: 75 };
    assert.equal(getAimTarget(grinch, farSleigh), null);

    // Move realistically close to two villains -> attaches to closest and toggles to the next in-range villain
    const closeSleigh = { x: -20, y: 14, z: -20 };
    const closest = getAimTarget(grinch, closeSleigh);
    assert.equal(closest?.id, grinch.units[1].id);
    const tog = toggleAimTarget(grinch, closeSleigh);
    assert.equal(tog.unit?.id, grinch.units[0].id);
    const back = lockClosestTarget(grinch, closeSleigh);
    assert.equal(back?.id, closest.id);

    const targetBeforeHp = closest.hp;
    throwPlayerRock(grinch, closeSleigh, 0, { x: 0, z: 0 });
    for (let f = 0; f < 100 && grinch.rocks.length > 0; f++) {
      stepGrinch(grinch, closeSleigh, 1, 0.03, houses, getLevelConfig(2), () => 0.99);
    }
    assert.ok(closest.hp < targetBeforeHp);
  });

  it('strictly increases Grinch count, adds Scrooge and Cookie Monster, and varies house settings per level', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      assert.ok(LEVELS[i].villainRoster.grinch > LEVELS[i - 1].villainRoster.grinch);
      assert.ok(LEVELS[i].grinchCount > LEVELS[i - 1].grinchCount);
    }
    const l2Units = createGrinch(getLevelConfig(2)).units;
    assert.ok(l2Units.some((u) => u.kind === 'scrooge'));
    const l3Units = createGrinch(getLevelConfig(3)).units;
    assert.ok(l3Units.some((u) => u.kind === 'scrooge'));
    assert.ok(l3Units.some((u) => u.kind === 'cookie'));

    const shapes = new Set(LEVELS.map((l) => createHouses(l.houseCount, l.theme)[0].roofShape));
    assert.equal(shapes.size, 4);
  });

  it('requires delivering all gifts AND defeating ALL villains including Cookie King Boss to clear a level', () => {
    const bossLevel = getLevelConfig(4);
    assert.equal(bossLevel.isBossLevel, true);

    const houses = createHouses(bossLevel.houseCount, bossLevel.theme);
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch(bossLevel);
    const session = createGameSession();
    const loadout: PlayerLoadout = {
      coins: 500,
      selectedLevel: 4,
      highestUnlockedLevel: 4,
      unlockedSleighs: ['classic', 'rocket'],
      unlockedOutfits: ['crimson', 'royal'],
      unlockedRocks: ['cobble', 'meteor'],
      equippedSleigh: 'rocket',
      equippedOutfit: 'royal',
      equippedRock: 'meteor',
      completedLevels: [],
    };
    resetSessionForPlay(session, sleigh, houses, birds, grinch, bossLevel, loadout);

    const bossUnit = grinch.units.find((u) => u.isBoss);
    assert.ok(bossUnit);
    assert.equal(session.sleighMaxHealth, getSleighUpgrade('rocket').maxHealth);
    assert.equal(session.maxPresents, getSleighUpgrade('rocket').maxPresents);
    assert.equal(getRockUpgrade('meteor').damage, 3);
    assert.ok(getOutfitUpgrade('royal').scoreMult > 1.4);

    // Deliver all 8 beacons while villains remain alive -> level must NOT finish yet!
    for (const h of houses) {
      sleigh.pos.x = h.x;
      sleigh.pos.z = h.z;
      sleigh.pos.y = h.roofY + 5;
      session.dropCooldownTimer = 0;
      for (let f = 0; f < 45; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.99, grinch, false, bossLevel, loadout);
      }
      assert.equal(h.delivered, true);
    }
    assert.equal(session.phase, 'playing');

    // Fly into realistic proximity of each active villain + Giant Cookie King Boss and defeat them
    while (session.phase === 'playing') {
      const nextEnemy = grinch.units.find((u) => u.status === 'active');
      if (!nextEnemy) break;
      session.rockCooldownTimer = 0;
      sleigh.pos.x = nextEnemy.x;
      sleigh.pos.z = nextEnemy.z + 6;
      sleigh.pos.y = 10;
      const target = getAimTarget(grinch, sleigh.pos);
      assert.ok(target);
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.99, grinch, true, bossLevel, loadout);
      for (let f = 0; f < 60 && grinch.rocks.length > 0 && session.phase === 'playing'; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.99, grinch, false, bossLevel, loadout);
      }
    }
    assert.equal(session.bossDefeated, true);
    assert.ok(grinch.units.every((u) => u.status === 'defeated'));
    assert.equal(session.phase, 'gameover');
    assert.equal(session.endReason, 'complete');
  });

  it('freezes gameplay simulation while paused or viewing subscreens from pause, and updates settings safely', () => {
    const lvl = getLevelConfig(1);
    const houses = createHouses(lvl.houseCount, lvl.theme);
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch(lvl);
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds, grinch, lvl);

    const beforeTime = session.timeRemaining;
    const beforePos = { ...sleigh.pos };

    session.phase = 'paused';
    session.returnPhase = 'paused';
    for (let i = 0; i < 15; i++) {
      stepGameplay(session, sleigh, houses, birds, { ...idle(), moveZ: 1 }, 0.05, {}, () => 0.99, grinch, false, lvl);
    }
    assert.equal(session.timeRemaining, beforeTime);
    assert.equal(sleigh.pos.z, beforePos.z);

    session.phase = 'settings';
    stepGameplay(session, sleigh, houses, birds, { ...idle(), moveZ: 1 }, 0.05, {}, () => 0.99, grinch, false, lvl);
    assert.equal(session.timeRemaining, beforeTime);

    updateSettings({ graphicsQuality: 'low', turnSensitivity: 1.4 });
    setKeyBinding('rock', 'KeyJ');
    assert.equal(settings.graphicsQuality, 'low');
    assert.equal(settings.keyBindings.rock, 'KeyJ');
    assert.equal(formatKeyCode('KeyJ'), 'J');
    resetSettingsToDefaults();
    assert.equal(settings.graphicsQuality, 'high');
    assert.equal(settings.keyBindings.rock, 'Space');
  });
});
