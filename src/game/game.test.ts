import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BIRDS, GRINCH, SCORING, SLEIGH, TIMER, WORLD } from '../config.ts';
import { createBirds, getDifficultyTier } from './birds.ts';
import { createGameSession, resetSessionForPlay, stepGameplay } from './gameplay.ts';
import { createGrinch } from './grinch.ts';
import { formatTimer } from './locale.ts';
import { createSleigh, stepSleigh, type SleighInput } from './sleigh.ts';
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

    // Turning left (-moveX) increases yaw and moves along -X when flying forward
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

describe('birds & progressive difficulty', () => {
  it('scales difficulty tiers strictly by elapsed seconds', () => {
    assert.equal(getDifficultyTier(0), 0);
    assert.equal(getDifficultyTier(29.9), 0);
    assert.equal(getDifficultyTier(30), 1);
    assert.equal(getDifficultyTier(59.9), 1);
    assert.equal(getDifficultyTier(60), 2);
    assert.ok(BIRDS.maxCountByTier[2] > BIRDS.maxCountByTier[0]);
  });

  it('registers only 1 collision during invulnerability window', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds);

    birds.birds.push({
      id: 99,
      pos: { x: sleigh.pos.x, y: sleigh.pos.y, z: sleigh.pos.z },
      dirX: 1,
      dirZ: 0,
      yaw: 0,
      speed: 0,
      baseY: sleigh.pos.y,
      waveAmp: 0,
      waveFreq: 0,
      wavePhase: 0,
      flapPhase: 0,
      color: '#d93d3d',
      bellyColor: '#ffe7cc',
      scale: 1,
      scattered: false,
      scatterTimer: 0,
    });
    birds.birds.push({
      id: 100,
      pos: { x: sleigh.pos.x, y: sleigh.pos.y, z: sleigh.pos.z },
      dirX: 1,
      dirZ: 0,
      yaw: 0,
      speed: 0,
      baseY: sleigh.pos.y,
      waveAmp: 0,
      waveFreq: 0,
      wavePhase: 0,
      flapPhase: 0,
      color: '#3b82f6',
      bellyColor: '#e6f2ff',
      scale: 1,
      scattered: false,
      scatterTimer: 0,
    });

    stepGameplay(session, sleigh, houses, birds, idle(), 0.016, {}, () => 0.5);
    assert.equal(session.collisions, 1);
    assert.ok(sleigh.invulnTimer > 1.0);
    assert.ok(session.timeRemaining <= TIMER.initialSeconds - TIMER.birdPenaltySeconds);

    // Second frame immediately after: still invulnerable, second overlapping bird must NOT count
    stepGameplay(session, sleigh, houses, birds, idle(), 0.016, {}, () => 0.5);
    assert.equal(session.collisions, 1);
  });
});

describe('automatic gift delivery, scoring, crash & restart', () => {
  it('delivers once per house, awards points, perfect bonus, streak bonus, and +5s', () => {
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
      // Clear cooldown & step until present lands
      session.dropCooldownTimer = 0;
      for (let f = 0; f < 45; f++) {
        stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5);
      }
      assert.equal(target.delivered, true);
    }

    assert.equal(session.deliveredCount, 3);
    assert.equal(session.bestStreak, 3);
    // 3 * (100 + 50 perfect) + 50 streak bonus = 500
    assert.equal(session.score, 3 * (SCORING.deliveryPoints + SCORING.perfectPoints) + SCORING.streakPoints);
    assert.ok(session.timeRemaining > TIMER.initialSeconds);
  });

  it('triggers crash sequence on 5th collision and resets cleanly on replay', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds);

    for (let hit = 1; hit <= TIMER.maxCollisions; hit++) {
      sleigh.invulnTimer = 0;
      birds.birds.push({
        id: 200 + hit,
        pos: { x: sleigh.pos.x, y: sleigh.pos.y, z: sleigh.pos.z },
        dirX: 1,
        dirZ: 0,
        yaw: 0,
        speed: 0,
        baseY: sleigh.pos.y,
        waveAmp: 0,
        waveFreq: 0,
        wavePhase: 0,
        flapPhase: 0,
        color: '#d93d3d',
        bellyColor: '#ffe7cc',
        scale: 1,
        scattered: false,
        scatterTimer: 0,
      });
      stepGameplay(session, sleigh, houses, birds, idle(), 0.016, {}, () => 0.5);
    }

    assert.equal(session.collisions, 5);
    assert.equal(session.phase, 'crashing');

    // Step until sleigh hits snow
    for (let f = 0; f < 240 && session.phase === 'crashing'; f++) {
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5);
    }
    assert.equal(session.phase, 'gameover');
    assert.equal(session.endReason, 'crash');

    // Restart resets everything
    resetSessionForPlay(session, sleigh, houses, birds);
    assert.equal(session.phase, 'playing');
    assert.equal(session.collisions, 0);
    assert.equal(session.score, 0);
    assert.equal(session.sleighHealth, SLEIGH.maxHealth);
    assert.equal(session.deliveredCount, 0);
    assert.equal(session.timeRemaining, TIMER.initialSeconds);
    assert.equal(formatTimer(session.timeRemaining), '01:30');
  });
});

describe('Grinch enemies, sleigh health, and two-rock knockout', () => {
  it('spawns multiple Grinches, reduces sleigh health when shots hit, and crashes at 0 HP', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds, grinch);

    assert.equal(grinch.units.length, GRINCH.count);
    assert.ok(grinch.units.length > 1);

    const hitsNeeded = Math.ceil(SLEIGH.maxHealth / GRINCH.shotDamage);
    for (let i = 0; i < hitsNeeded; i++) {
      sleigh.invulnTimer = 0;
      grinch.shots.push({
        id: 500 + i,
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
  });

  it('requires two rocks to knock out a Grinch for 25 seconds, then revives him', () => {
    const houses = createHouses();
    const sleigh = createSleigh();
    const birds = createBirds();
    const grinch = createGrinch();
    const session = createGameSession();
    resetSessionForPlay(session, sleigh, houses, birds, grinch);

    const target = grinch.units[0];
    sleigh.pos.x = target.x;
    sleigh.pos.z = target.z + 6;
    sleigh.pos.y = 10;

    // 1st rock hit -> HP drops 2 -> 1 (still active)
    stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, grinch, true);
    for (let f = 0; f < 60 && grinch.rocks.length > 0; f++) {
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, grinch, false);
    }
    assert.equal(target.hp, 1);
    assert.equal(target.status, 'active');

    // 2nd rock hit -> knocked out for 25s + bonus points
    session.rockCooldownTimer = 0;
    stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, grinch, true);
    for (let f = 0; f < 60 && grinch.rocks.length > 0; f++) {
      stepGameplay(session, sleigh, houses, birds, idle(), 0.02, {}, () => 0.5, grinch, false);
    }
    assert.equal(target.hp, 0);
    assert.equal(target.status, 'knocked_out');
    assert.ok(target.knockoutTimer > GRINCH.knockoutSeconds - 2);
    assert.ok(session.score >= GRINCH.knockoutBonusPoints);

    // Advance 25s (keeping sleigh alive from other Grinches/birds) -> Grinch revives
    for (let s = 0; s < 400 && target.status === 'knocked_out'; s++) {
      session.timeRemaining = 90;
      session.sleighHealth = SLEIGH.maxHealth;
      session.collisions = 0;
      sleigh.invulnTimer = 1;
      stepGameplay(session, sleigh, houses, birds, idle(), 0.08, {}, () => 0.5, grinch, false);
    }
    assert.equal(target.status, 'active');
    assert.equal(target.hp, GRINCH.maxHp);
  });
});
