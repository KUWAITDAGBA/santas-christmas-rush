import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SLEIGH } from '../../config';
import { sound } from '../../game/audio';
import { stepGameplay, type AudioEvents } from '../../game/gameplay';
import { lockClosestTarget, toggleAimTarget } from '../../game/grinch';
import { input, readSleighInput } from '../../game/input';
import { settings } from '../../game/settings';
import type { SleighInput } from '../../game/sleigh';
import {
  birds,
  game,
  getActiveLevel,
  grinch,
  houses,
  loadout,
  notifyUI,
  pauseGame,
  pickups,
  resumeGame,
  sleigh,
  subscribeUI,
} from '../../game/state';
import { getOutfitUpgrade, getSleighUpgrade } from '../../game/upgrades';

const sleighInput: SleighInput = { moveX: 0, moveZ: 0, climb: 0, boost: false };

function ReindeerModel({
  index,
  rudolph,
  legsRef,
  headRef,
}: {
  index: number;
  rudolph: boolean;
  legsRef: React.MutableRefObject<(THREE.Group | null)[]>;
  headRef: React.MutableRefObject<(THREE.Group | null)[]>;
}) {
  const baseIdx = index * 4;
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.58, 0.62, 1.28]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
      </mesh>
      {/* Cream belly */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[0.46, 0.3, 1.05]} />
        <meshStandardMaterial color="#e6ccb2" roughness={0.85} />
      </mesh>
      {/* Festive collar with gold bell */}
      <mesh position={[0, 0.85, -0.52]} rotation={[Math.PI * 0.2, 0, 0]}>
        <torusGeometry args={[0.3, 0.07, 6, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.62, -0.68]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#ffd700" emissive="#fbbf24" emissiveIntensity={0.7} metalness={0.5} />
      </mesh>
      {/* Tail */}
      <mesh position={[0, 0.96, 0.66]} rotation={[0.4, 0, 0]}>
        <coneGeometry args={[0.12, 0.3, 6]} />
        <meshStandardMaterial color="#f5ebe0" roughness={0.9} />
      </mesh>

      {/* Neck & Head */}
      <group
        ref={(el) => {
          headRef.current[index] = el;
        }}
        position={[0, 1.02, -0.52]}
      >
        <mesh position={[0, 0.24, -0.1]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.56, 0.34]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.52, -0.25]} castShadow>
          <boxGeometry args={[0.38, 0.38, 0.52]} />
          <meshStandardMaterial color="#9c6644" roughness={0.78} />
        </mesh>
        {/* Snout / Rudolph glowing nose */}
        <mesh position={[0, 0.48, -0.54]}>
          <sphereGeometry args={[rudolph ? 0.13 : 0.1, 10, 10]} />
          <meshStandardMaterial
            color={rudolph ? '#ef4444' : '#3b2416'}
            emissive={rudolph ? '#ff1e1e' : '#000000'}
            emissiveIntensity={rudolph ? 2.6 : 0}
          />
        </mesh>
        {/* Antlers */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.15, 0.72, -0.12]} rotation={[0, 0, -side * 0.25]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.55, 6]} />
              <meshStandardMaterial color="#d4a373" roughness={0.7} />
            </mesh>
            <mesh position={[side * 0.12, 0.34, -0.08]} rotation={[0.3, 0, -side * 0.5]}>
              <cylinderGeometry args={[0.025, 0.03, 0.3, 6]} />
              <meshStandardMaterial color="#d4a373" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4 Animated Legs */}
      {(
        [
          [-0.2, 0.42, -0.42],
          [0.2, 0.42, -0.42],
          [-0.2, 0.42, 0.44],
          [0.2, 0.42, 0.44],
        ] as [number, number, number][]
      ).map(([lx, ly, lz], li) => (
        <group
          key={li}
          ref={(el) => {
            legsRef.current[baseIdx + li] = el;
          }}
          position={[lx, ly, lz]}
        >
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.14, 0.48, 0.14]} />
            <meshStandardMaterial color="#7f4f24" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <boxGeometry args={[0.15, 0.1, 0.16]} />
            <meshStandardMaterial color="#2b1b12" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const REINDEER_OFFSETS: [number, number, number][] = [
  [-0.85, 0, -5.6],
  [0.85, 0, -5.6],
  [-0.78, 0, -3.4],
  [0.78, 0, -3.4],
];

export function SantaSleigh() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeUI(() => setTick((n) => n + 1)), []);

  const sleighSpec = getSleighUpgrade(loadout.equippedSleigh);
  const outfitSpec = getOutfitUpgrade(loadout.equippedOutfit);

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const santaArmsRef = useRef<THREE.Group>(null);
  const santaHeadRef = useRef<THREE.Group>(null);
  const elfGroupRef = useRef<THREE.Group>(null);
  const elfThrowArmRef = useRef<THREE.Group>(null);
  const elfHeldGiftRef = useRef<THREE.Mesh>(null);
  const reindeerRefs = useRef<(THREE.Group | null)[]>([]);
  const legRefs = useRef<(THREE.Group | null)[]>([]);
  const headRefs = useRef<(THREE.Group | null)[]>([]);
  const boostTrailRef = useRef<THREE.Mesh>(null);

  const audioEvents = useMemo<AudioEvents>(
    () => ({
      onPresentDrop: () => sound.playPresentDrop(),
      onPresentLand: () => sound.playPresentLand(),
      onDeliverySuccess: (special) => sound.playDeliverySuccess(special),
      onBirdChirp: () => sound.playBirdChirp(),
      onBirdHit: () => sound.playBirdCollision(),
      onRockThrow: () => sound.playRockThrow(),
      onGrinchShoot: () => sound.playGrinchShoot(),
      onGrinchHit: (ko) => sound.playGrinchHit(ko),
      onTimerTick: () => sound.playTimerWarning(),
      onCrashStart: () => sound.playCrashStart(),
      onCrashImpact: () => sound.playCrashImpact(),
      onGameOver: () => sound.playGameOver(),
    }),
    [],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    if (input.pauseRequested) {
      input.pauseRequested = false;
      if (game.phase === 'playing') {
        pauseGame();
        sound.playButtonClick();
      } else if (game.phase === 'paused') {
        resumeGame();
        sound.playButtonClick();
      }
    }

    const throwRock = input.rockRequested;
    input.rockRequested = false;

    if (input.toggleTargetRequested) {
      input.toggleTargetRequested = false;
      if (game.phase === 'playing') {
        toggleAimTarget(grinch, sleigh.pos);
        sound.playButtonClick();
        notifyUI();
      }
    }
    if (input.closestTargetRequested) {
      input.closestTargetRequested = false;
      if (game.phase === 'playing') {
        lockClosestTarget(grinch, sleigh.pos);
        sound.playButtonClick();
        notifyUI();
      }
    }

    const uiDirty = stepGameplay(
      game,
      sleigh,
      houses,
      birds,
      readSleighInput(sleighInput),
      dt,
      audioEvents,
      Math.random,
      grinch,
      throwRock,
      getActiveLevel(),
      loadout,
      pickups,
      settings.turnSensitivity,
    );
    if (uiDirty) notifyUI();

    const flyingActive = game.phase === 'playing';
    const spdRatio = Math.hypot(sleigh.vel.x, sleigh.vel.z) / (SLEIGH.maxSpeed * sleighSpec.speedMult);
    sound.setFlyingAmbience(flyingActive, spdRatio);

    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    const hoverY = game.phase === 'crashing' ? 0 : Math.sin(sleigh.hoverPhase) * 0.22;
    const shakeAmp = game.phase === 'crashing' ? 0.35 : sleigh.hitReactTimer > 0 ? 0.14 : 0;
    const sx = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    const sy = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;

    root.position.set(sleigh.pos.x + sx, sleigh.pos.y + hoverY + sy, sleigh.pos.z);
    root.rotation.set(0, sleigh.yaw, 0);

    // Damage invulnerability flash
    if (game.phase === 'playing' && sleigh.invulnTimer > 0) {
      root.visible = Math.floor(sleigh.invulnTimer * 14) % 2 === 0;
    } else {
      root.visible = true;
    }

    if (game.phase === 'crashing') {
      body.rotation.set(sleigh.crashPitch, 0, sleigh.crashRoll);
    } else {
      body.rotation.set(sleigh.pitch, 0, sleigh.bank);
    }

    // Santa animations (steering vs surprised reaction)
    const surprised = game.phase === 'crashing' || sleigh.hitReactTimer > 0;
    if (santaArmsRef.current) {
      santaArmsRef.current.rotation.x = surprised ? -1.4 + Math.sin(sleigh.gallopPhase * 2.5) * 0.45 : -0.35 + sleigh.bank * 0.5;
    }
    if (santaHeadRef.current) {
      santaHeadRef.current.rotation.y = surprised ? Math.sin(sleigh.gallopPhase * 2) * 0.35 : -sleigh.bank * 0.45;
      santaHeadRef.current.rotation.x = surprised ? -0.22 : 0;
    }

    // Elf at the back of the sleigh throwing gifts
    if (elfGroupRef.current && elfThrowArmRef.current) {
      if (sleigh.elfThrowTimer > 0) {
        const p = 1 - sleigh.elfThrowTimer / 0.55;
        const armAngle = p < 0.3 ? -0.6 - (p / 0.3) * 1.6 : -2.2 + ((p - 0.3) / 0.7) * 3.1;
        elfThrowArmRef.current.rotation.x = armAngle;
        elfGroupRef.current.position.y = 0.64 + Math.sin(p * Math.PI) * 0.24;
        elfGroupRef.current.rotation.x = Math.sin(p * Math.PI) * 0.22;
        if (elfHeldGiftRef.current) elfHeldGiftRef.current.visible = p < 0.38;
      } else {
        elfThrowArmRef.current.rotation.x = -0.35 + Math.sin(sleigh.hoverPhase * 1.4) * 0.15;
        elfGroupRef.current.position.y = 0.64 + Math.sin(sleigh.hoverPhase * 1.5) * 0.04;
        elfGroupRef.current.rotation.x = surprised ? -0.25 : 0;
        if (elfHeldGiftRef.current) elfHeldGiftRef.current.visible = game.presentsCount > 0;
      }
    }

    // Boost flame/sparkle trail
    if (boostTrailRef.current) {
      boostTrailRef.current.visible = sleigh.boosting && game.phase === 'playing';
      if (boostTrailRef.current.visible) {
        const pulse = 0.85 + Math.sin(sleigh.hoverPhase * 8) * 0.25;
        boostTrailRef.current.scale.set(pulse, pulse, 1 + pulse * 0.6);
      }
    }

    // Reindeer gallop & crash scatter animation
    for (let r = 0; r < REINDEER_OFFSETS.length; r++) {
      const rg = reindeerRefs.current[r];
      const [ox, oy, oz] = REINDEER_OFFSETS[r];
      if (rg) {
        if (game.phase === 'crashing') {
          const scatter = Math.min(1.5, sleigh.crashTimer * 1.4);
          const side = r % 2 === 0 ? -1 : 1;
          rg.position.set(ox + side * scatter * 1.9, oy + Math.sin(sleigh.crashTimer * 9 + r) * 0.8, oz + scatter * 0.6);
          rg.rotation.set(Math.sin(sleigh.crashTimer * 10 + r) * 0.6, side * 0.6, side * sleigh.crashTimer * 3.5);
        } else {
          rg.position.set(ox, oy + Math.sin(sleigh.gallopPhase + r * 0.8) * 0.16, oz);
          rg.rotation.set(Math.cos(sleigh.gallopPhase + r * 0.8) * 0.08, 0, sleigh.bank * 0.6);
        }
      }

      const head = headRefs.current[r];
      if (head) {
        head.rotation.x = Math.sin(sleigh.gallopPhase + r) * 0.12;
      }

      for (let l = 0; l < 4; l++) {
        const leg = legRefs.current[r * 4 + l];
        if (!leg) continue;
        const phaseOffset = l < 2 ? 0 : Math.PI;
        leg.rotation.x = Math.sin(sleigh.gallopPhase + r * 0.7 + phaseOffset) * 0.7;
      }
    }
  }, -2);

  return (
    <group ref={rootRef}>
      <group ref={bodyRef}>
        {/* ---- Cartoon Sleigh (Upgradable) ---- */}
        <group position={[0, 0, 0.2]}>
          {/* Runners */}
          {[-0.95, 0.95].map((rx, idx) => (
            <group key={idx} position={[rx, -0.45, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.12, 0.12, 3.3]} />
                <meshStandardMaterial color={sleighSpec.runnerColor} metalness={0.55} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.3, -1.6]} rotation={[0.45, 0, 0]}>
                <torusGeometry args={[0.3, 0.06, 6, 12, Math.PI]} />
                <meshStandardMaterial color={sleighSpec.runnerColor} metalness={0.55} roughness={0.28} />
              </mesh>
            </group>
          ))}
          {/* Sleigh Hull */}
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.05, 0.85, 2.75]} />
            <meshStandardMaterial color={sleighSpec.hullColor} roughness={0.32} metalness={sleighSpec.id === 'golden' ? 0.45 : 0.1} />
          </mesh>
          {/* Trim Rim */}
          <mesh position={[0, 0.64, 0]}>
            <boxGeometry args={[2.16, 0.14, 2.86]} />
            <meshStandardMaterial color={sleighSpec.trimColor} metalness={0.5} roughness={0.3} />
          </mesh>
          {/* High Curved Backrest */}
          <mesh position={[0, 0.9, 1.2]} rotation={[-0.25, 0, 0]} castShadow>
            <boxGeometry args={[2.0, 0.85, 0.26]} />
            <meshStandardMaterial color={sleighSpec.backColor} roughness={0.38} />
          </mesh>
          {/* Front Glowing Lantern */}
          <mesh position={[0, 0.55, -1.48]}>
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshStandardMaterial color="#fff3b0" emissive={sleighSpec.lanternColor} emissiveIntensity={2.4} />
          </mesh>
          {/* Twin Rocket Thrusters (North Pole Jet-Sleigh) */}
          {sleighSpec.hasTwinThrusters &&
            [-0.75, 0.75].map((tx, idx) => (
              <group key={idx} position={[tx, 0.22, 1.68]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.18, 0.25, 0.85, 10]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.48, 0]}>
                  <coneGeometry args={[0.22, 0.55, 8]} />
                  <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
                </mesh>
              </group>
            ))}
          {/* Overflowing Gift Sack */}
          <mesh position={[0, 0.85, 0.72]} castShadow>
            <sphereGeometry args={[0.72, 12, 10]} />
            <meshStandardMaterial color="#8b4c24" roughness={0.9} />
          </mesh>
          <mesh position={[-0.35, 1.32, 0.68]} rotation={[0.2, 0.4, 0]}>
            <boxGeometry args={[0.42, 0.42, 0.42]} />
            <meshStandardMaterial color="#22c55e" roughness={0.4} />
          </mesh>
          <mesh position={[0.32, 1.36, 0.74]} rotation={[-0.2, -0.3, 0.1]}>
            <boxGeometry args={[0.4, 0.4, 0.4]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.4} />
          </mesh>

          {/* Boost Magical Trail */}
          <mesh ref={boostTrailRef} position={[0, 0.2, 2.4]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
            <coneGeometry args={[0.7, 2.8, 10]} />
            <meshBasicMaterial color={sleighSpec.trailColor} transparent opacity={0.68} depthWrite={false} />
          </mesh>

          {/* Rear Elf Platform */}
          <mesh position={[0, 0.42, 1.58]} castShadow>
            <boxGeometry args={[1.35, 0.16, 0.72]} />
            <meshStandardMaterial color="#8d151b" roughness={0.45} />
          </mesh>

          {/* ---- Gift-Throwing Elf on the Back of the Sleigh ---- */}
          <group ref={elfGroupRef} position={[0, 0.64, 1.56]}>
            {/* Boots & Striped Legs */}
            {[-0.16, 0.16].map((lx, i) => (
              <group key={i} position={[lx, 0.06, 0]}>
                <mesh position={[0, -0.02, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, 0.24, 8]} />
                  <meshStandardMaterial color={i === 0 ? '#dc2626' : '#ffffff'} roughness={0.6} />
                </mesh>
                <mesh position={[0, -0.15, -0.04]}>
                  <boxGeometry args={[0.14, 0.1, 0.22]} />
                  <meshStandardMaterial color="#1f2937" roughness={0.7} />
                </mesh>
              </group>
            ))}
            {/* Green Elf Tunic + Gold-Buckle Belt */}
            <mesh position={[0, 0.34, 0]} castShadow>
              <capsuleGeometry args={[0.24, 0.26, 6, 10]} />
              <meshStandardMaterial color="#16a34a" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.255, 0.255, 0.09, 10]} />
              <meshStandardMaterial color="#1e1b18" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.26, -0.25]}>
              <boxGeometry args={[0.12, 0.1, 0.04]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
            </mesh>
            {/* Red Collar */}
            <mesh position={[0, 0.54, 0]}>
              <cylinderGeometry args={[0.22, 0.29, 0.1, 8]} />
              <meshStandardMaterial color="#dc2626" roughness={0.55} />
            </mesh>
            {/* Left Stabilizing Arm */}
            <mesh position={[-0.3, 0.42, -0.08]} rotation={[0.5, 0, 0.25]}>
              <capsuleGeometry args={[0.075, 0.22, 5, 8]} />
              <meshStandardMaterial color="#16a34a" roughness={0.6} />
            </mesh>
            {/* Right Throwing Arm + Held Gift */}
            <group ref={elfThrowArmRef} position={[0.3, 0.52, 0]}>
              <mesh position={[0, 0.16, -0.04]} rotation={[0.15, 0, -0.18]}>
                <capsuleGeometry args={[0.075, 0.24, 5, 8]} />
                <meshStandardMaterial color="#16a34a" roughness={0.6} />
              </mesh>
              <mesh position={[0.04, 0.31, -0.06]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshStandardMaterial color="#ffd5b8" roughness={0.65} />
              </mesh>
              <mesh ref={elfHeldGiftRef} position={[0.05, 0.43, -0.1]}>
                <boxGeometry args={[0.3, 0.28, 0.3]} />
                <meshStandardMaterial color="#ef4444" roughness={0.35} />
              </mesh>
            </group>
            {/* Elf Head, Pointy Ears, Pointy Hat & Bell */}
            <group position={[0, 0.72, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.21, 12, 10]} />
                <meshStandardMaterial color="#ffd5b8" roughness={0.65} />
              </mesh>
              {[-0.07, 0.07].map((ex, i) => (
                <mesh key={i} position={[ex, 0.03, -0.19]}>
                  <sphereGeometry args={[0.028, 6, 6]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
              ))}
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * 0.23, 0.02, 0]} rotation={[0, 0, -side * 1.15]}>
                  <coneGeometry args={[0.05, 0.16, 6]} />
                  <meshStandardMaterial color="#ffd5b8" roughness={0.65} />
                </mesh>
              ))}
              <mesh position={[0, 0.14, 0]}>
                <torusGeometry args={[0.19, 0.05, 6, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.34, 0.06]} rotation={[-0.3, 0, 0]}>
                <coneGeometry args={[0.19, 0.44, 10]} />
                <meshStandardMaterial color="#16a34a" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.54, 0.14]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.6} />
              </mesh>
            </group>
          </group>
        </group>

        {/* ---- Cartoon Santa Claus (Customizable Outfit) ---- */}
        <group position={[0, 0.65, -0.15]}>
          {/* Coat Torso */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <capsuleGeometry args={[0.48, 0.42, 8, 12]} />
            <meshStandardMaterial color={outfitSpec.coatColor} roughness={0.55} />
          </mesh>
          {/* Fur Hem */}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.51, 0.53, 0.22, 12]} />
            <meshStandardMaterial color={outfitSpec.trimColor} roughness={0.85} />
          </mesh>
          {/* Belt & Buckle */}
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.14, 12]} />
            <meshStandardMaterial color={outfitSpec.beltColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.45, -0.49]}>
            <boxGeometry args={[0.22, 0.18, 0.08]} />
            <meshStandardMaterial color={outfitSpec.buckleColor} metalness={0.6} roughness={0.25} />
          </mesh>

          {/* Animated Arms */}
          <group ref={santaArmsRef} position={[0, 0.72, -0.15]}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.52, 0, 0]}>
                <mesh position={[0, -0.18, -0.18]} rotation={[0.5, 0, 0]}>
                  <capsuleGeometry args={[0.14, 0.36, 6, 8]} />
                  <meshStandardMaterial color={outfitSpec.coatColor} roughness={0.6} />
                </mesh>
                <mesh position={[0, -0.34, -0.36]}>
                  <sphereGeometry args={[0.14, 8, 8]} />
                  <meshStandardMaterial color={outfitSpec.trimColor} roughness={0.9} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Head, Beard & Hat */}
          <group ref={santaHeadRef} position={[0, 1.15, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.34, 14, 12]} />
              <meshStandardMaterial color="#ffd5b8" roughness={0.65} />
            </mesh>
            {/* Rosy Nose & Eyes */}
            <mesh position={[0, -0.02, -0.34]}>
              <sphereGeometry args={[0.075, 8, 8]} />
              <meshStandardMaterial color="#ef6f6c" roughness={0.5} />
            </mesh>
            {[-0.11, 0.11].map((ex, i) => (
              <mesh key={i} position={[ex, 0.07, -0.31]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            ))}
            {/* Fluffy White Beard */}
            <mesh position={[0, -0.22, -0.22]}>
              <sphereGeometry args={[0.29, 12, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.92} />
            </mesh>
            {/* Hat Fur Cuff + Hat Cone + Pom-Pom */}
            <mesh position={[0, 0.24, 0]} rotation={[0.1, 0, 0]}>
              <torusGeometry args={[0.3, 0.09, 8, 16]} />
              <meshStandardMaterial color={outfitSpec.trimColor} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.52, 0.08]} rotation={[-0.28, 0, 0]}>
              <coneGeometry args={[0.3, 0.62, 12]} />
              <meshStandardMaterial color={outfitSpec.hatColor} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.82, 0.2]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshStandardMaterial color={outfitSpec.trimColor} roughness={0.9} />
            </mesh>
          </group>
        </group>

        {/* ---- Golden Reins ---- */}
        {[-0.65, 0.65].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0.9, -3.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 4.6, 5]} />
            <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.35} />
          </mesh>
        ))}

        {/* ---- Animated Reindeer Team ---- */}
        {REINDEER_OFFSETS.map((pos, idx) => (
          <group
            key={idx}
            ref={(el) => {
              reindeerRefs.current[idx] = el;
            }}
            position={pos}
          >
            <ReindeerModel index={idx} rudolph={idx === 0} legsRef={legRefs} headRef={headRefs} />
          </group>
        ))}
      </group>
    </group>
  );
}
