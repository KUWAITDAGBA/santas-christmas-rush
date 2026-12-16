import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getAimTarget, type EnemyKind } from '../../game/grinch';
import { game, grinch, sleigh, subscribeUI } from '../../game/state';

const MAX_SHOTS = 44;
const MAX_ROCKS = 14;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

const SHOT_COLORS: Record<EnemyKind, string> = {
  grinch: '#84a955',
  scrooge: '#e0b354',
  cookie: '#b7793c',
  boss: '#a89f91',
};

function GrinchModel({ unitId, kind, isBoss }: { unitId: number; kind: EnemyKind; isBoss: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const launcherRef = useRef<THREE.Group>(null);
  const chargeGlowRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const dizzyStarsRef = useRef<THREE.Group>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);

  const unitScale = isBoss ? 2.65 : kind === 'cookie' ? 1.2 : 1.12;
  const isScrooge = kind === 'scrooge';
  const isCookie = kind === 'cookie';
  const isCookieBoss = isBoss;

  useFrame(({ clock }) => {
    const visibleInScene = game.phase !== 'menu' && game.phase !== 'howto' && game.phase !== 'workshop' && game.phase !== 'levels';
    const root = rootRef.current;
    const body = bodyRef.current;
    const unit = grinch.units.find((x) => x.id === unitId);
    if (!root || !body || !unit) {
      if (root) root.visible = false;
      return;
    }

    root.position.set(unit.x, unit.y, unit.z);
    root.rotation.set(0, unit.yaw, 0);
    root.scale.setScalar(unitScale);

    if (unit.status === 'defeated') {
      root.visible = false;
      return;
    }

    if (unit.status === 'knocked_out') {
      root.visible = visibleInScene;
      body.rotation.set(-Math.PI / 2, 0, 0);
      body.position.set(0, 0.55, 0);
      if (dizzyStarsRef.current) {
        dizzyStarsRef.current.visible = true;
        dizzyStarsRef.current.rotation.y = clock.elapsedTime * 4.5;
      }
      if (beaconRingRef.current) beaconRingRef.current.visible = false;
    } else {
      const lean = unit.dodgeTimer > 0 ? 0.25 * unit.strafeSign : 0;
      body.rotation.set(unit.recoilTimer > 0 ? -0.2 : 0.08, 0, lean);
      body.position.set(0, Math.abs(Math.sin(unit.walkPhase)) * (isCookie || isCookieBoss ? 0.26 : 0.18), 0);
      if (dizzyStarsRef.current) dizzyStarsRef.current.visible = false;
      if (beaconRingRef.current) {
        beaconRingRef.current.visible = true;
        const pulse = 1 + Math.sin(clock.elapsedTime * 4 + unit.id) * 0.08;
        beaconRingRef.current.scale.setScalar(pulse);
      }

      root.visible = visibleInScene && (unit.hitFlashTimer <= 0 || Math.floor(unit.hitFlashTimer * 16) % 2 === 0);

      const swing = Math.sin(unit.walkPhase) * 0.62;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

      if (chargeGlowRef.current) {
        const charging = unit.fireTimer < 0.65;
        chargeGlowRef.current.visible = charging;
        if (charging) {
          const s = 0.65 + (1 - unit.fireTimer / 0.65) * 0.9;
          chargeGlowRef.current.scale.setScalar(s);
        }
      }
      if (mouthRef.current) {
        const openScale = unit.recoilTimer > 0 ? 1.55 : unit.fireTimer < 0.65 ? 1.3 : 1;
        mouthRef.current.scale.set(1, openScale, 1);
      }
      if (launcherRef.current) {
        launcherRef.current.rotation.x = unit.recoilTimer > 0 ? -0.75 : -0.45;
      }
    }
  });

  const ringColor = isCookieBoss ? '#d97706' : isScrooge ? '#d4a359' : isCookie ? '#60a5fa' : '#84a955';
  const furColor = isCookieBoss ? '#b8763e' : isCookie ? '#3b73b9' : isScrooge ? '#293241' : '#5e8c45';
  const legColor = isCookieBoss ? '#9c5f2e' : isCookie ? '#2f5d99' : isScrooge ? '#1f2937' : '#4b7335';

  return (
    <group ref={rootRef}>
      <mesh ref={beaconRingRef} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.7, 28]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.62} side={THREE.DoubleSide} />
      </mesh>

      <group ref={dizzyStarsRef} position={[0, 1.85, 0]} visible={false}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
              <octahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial color="#facc15" emissive="#d97706" emissiveIntensity={1.1} />
            </mesh>
          );
        })}
      </group>

      <group ref={bodyRef}>
        <mesh ref={leftLegRef} position={[-0.36, 0.55, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.55, 6, 8]} />
          <meshStandardMaterial color={legColor} roughness={0.85} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.36, 0.55, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.55, 6, 8]} />
          <meshStandardMaterial color={legColor} roughness={0.85} />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 1.55, 0]} castShadow>
          <capsuleGeometry args={[isCookie || isCookieBoss ? 0.72 : 0.62, 0.85, 8, 12]} />
          <meshStandardMaterial color={furColor} roughness={0.82} />
        </mesh>

        {isCookieBoss ? (
          /* Giant Cookie Man: White Frosting Piping + Gumdrop Buttons + Chunky Arms */
          <>
            <mesh position={[0, 1.72, 0.68]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color="#e11d48" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.32, 0.68]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color="#16a34a" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.98, 0]}>
              <torusGeometry args={[0.58, 0.11, 8, 14]} />
              <meshStandardMaterial color="#f5f5f4" roughness={0.8} />
            </mesh>
            {[-0.86, 0.86].map((ax, ai) => (
              <mesh key={ai} position={[ax, 1.72, 0.1]} rotation={[0.3, 0, ai === 0 ? 0.45 : -0.45]} castShadow>
                <capsuleGeometry args={[0.22, 0.65, 6, 8]} />
                <meshStandardMaterial color="#b8763e" roughness={0.85} />
              </mesh>
            ))}
          </>
        ) : isScrooge ? (
          <>
            <mesh position={[0, 2.02, 0]}>
              <torusGeometry args={[0.52, 0.14, 8, 14]} />
              <meshStandardMaterial color="#9f3232" roughness={0.65} />
            </mesh>
            <mesh position={[0.22, 1.65, 0.56]}>
              <boxGeometry args={[0.22, 0.65, 0.1]} />
              <meshStandardMaterial color="#9f3232" roughness={0.65} />
            </mesh>
            <mesh position={[0, 1.5, 0.6]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#d4a359" metalness={0.5} roughness={0.35} />
            </mesh>
          </>
        ) : isCookie ? (
          <mesh position={[-0.35, 1.65, 0.58]} rotation={[0.4, 0.2, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.14, 12]} />
            <meshStandardMaterial color="#c48a47" roughness={0.85} />
          </mesh>
        ) : (
          <>
            <mesh position={[0, 1.32, 0]}>
              <cylinderGeometry args={[0.64, 0.68, 0.65, 12]} />
              <meshStandardMaterial color="#a93a3a" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.65, 0]}>
              <torusGeometry args={[0.56, 0.14, 8, 14]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
            </mesh>
          </>
        )}

        {/* Head */}
        <group position={[0, 2.55, 0]}>
          <mesh castShadow scale={isCookieBoss ? [1.15, 0.96, 0.65] : [1, 1, 1]}>
            <sphereGeometry args={[0.54, 14, 12]} />
            <meshStandardMaterial
              color={isCookieBoss ? '#c68347' : isCookie ? '#3b73b9' : isScrooge ? '#f2caa8' : '#659948'}
              roughness={0.78}
            />
          </mesh>

          {isCookieBoss ? (
            /* Giant Cookie Man Head: Icing Brow, Crown, Eyes, & Rock-Shooting Gaping Mouth */
            <>
              <mesh position={[0, 0.52, 0]}>
                <cylinderGeometry args={[0.42, 0.32, 0.28, 6]} />
                <meshStandardMaterial color="#eab308" metalness={0.5} roughness={0.3} />
              </mesh>
              {[-0.22, 0.22].map((ex, idx) => (
                <group key={idx} position={[ex, 0.18, 0.34]}>
                  <mesh>
                    <sphereGeometry args={[0.13, 8, 8]} />
                    <meshStandardMaterial color="#f8fafc" />
                  </mesh>
                  <mesh position={[0, 0, 0.09]}>
                    <sphereGeometry args={[0.06, 6, 6]} />
                    <meshStandardMaterial color="#0f172a" />
                  </mesh>
                </group>
              ))}
              {/* Rock-launcher wide open mouth with subtle glow when loading a boulder */}
              <mesh ref={mouthRef} position={[0, -0.15, 0.33]}>
                <boxGeometry args={[0.58, 0.28, 0.16]} />
                <meshStandardMaterial color="#181210" roughness={0.95} />
              </mesh>
              <mesh ref={chargeGlowRef} position={[0, -0.15, 0.44]} visible={false}>
                <dodecahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial color="#a8a29e" emissive="#f59e0b" emissiveIntensity={0.85} />
              </mesh>
            </>
          ) : isScrooge ? (
            <>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.68, 0.68, 0.08, 14]} />
                <meshStandardMaterial color="#18181b" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.82, 0]}>
                <cylinderGeometry args={[0.42, 0.4, 0.7, 14]} />
                <meshStandardMaterial color="#18181b" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.56, 0]}>
                <cylinderGeometry args={[0.43, 0.43, 0.12, 14]} />
                <meshStandardMaterial color="#d4a359" metalness={0.45} roughness={0.35} />
              </mesh>
              {[-0.45, 0.45].map((sx, idx) => (
                <mesh key={idx} position={[sx, -0.08, 0.18]}>
                  <sphereGeometry args={[0.2, 8, 8]} />
                  <meshStandardMaterial color="#d6dce5" roughness={0.9} />
                </mesh>
              ))}
            </>
          ) : isCookie ? (
            <>
              {[-0.2, 0.2].map((ex, idx) => (
                <group key={idx} position={[ex, 0.45, 0.34]}>
                  <mesh>
                    <sphereGeometry args={[0.19, 10, 10]} />
                    <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
                  </mesh>
                  <mesh position={[idx === 0 ? 0.05 : -0.05, idx === 0 ? 0.04 : -0.03, 0.15]}>
                    <sphereGeometry args={[0.075, 8, 8]} />
                    <meshStandardMaterial color="#0f172a" />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, -0.1, 0.44]}>
                <boxGeometry args={[0.62, 0.26, 0.2]} />
                <meshStandardMaterial color="#0f172a" roughness={0.9} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 0.56, 0]}>
              <coneGeometry args={[0.2, 0.4, 8]} />
              <meshStandardMaterial color="#4b7335" roughness={0.85} />
            </mesh>
          )}

          {!isCookie &&
            !isCookieBoss &&
            [-0.18, 0.18].map((ex, i) => (
              <group key={i} position={[ex, 0.08, 0.44]}>
                <mesh>
                  <sphereGeometry args={[0.095, 8, 8]} />
                  <meshStandardMaterial
                    color={isScrooge ? '#f8fafc' : '#facc15'}
                    emissive="#ca8a04"
                    emissiveIntensity={isScrooge ? 0.15 : 0.45}
                  />
                </mesh>
                <mesh position={[0, 0, 0.07]}>
                  <sphereGeometry args={[0.045, 6, 6]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
                <mesh position={[0, 0.14, 0.02]} rotation={[0, 0, i === 0 ? -0.38 : 0.38]}>
                  <boxGeometry args={[0.24, 0.06, 0.06]} />
                  <meshStandardMaterial color={isScrooge ? '#d6dce5' : '#2a4d1a'} />
                </mesh>
              </group>
            ))}
        </group>

        {/* Blaster / Cane / Cookie Launcher for non-Boss units (Boss shoots rocks out of his mouth!) */}
        {!isCookieBoss && (
          <group ref={launcherRef} position={[0.62, 1.75, 0.35]} rotation={[-0.45, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.18, 0.24, 1.25, 10]} />
              <meshStandardMaterial color={isScrooge ? '#92602a' : isCookie ? '#274c8a' : '#334155'} metalness={0.35} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <torusGeometry args={[0.2, 0.05, 6, 12]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={0.45} />
            </mesh>
            <mesh ref={chargeGlowRef} position={[0, 0.72, 0]} visible={false}>
              <sphereGeometry args={[0.32, 10, 10]} />
              <meshBasicMaterial color={ringColor} transparent opacity={0.75} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

export function Grinch() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeUI(() => setTick((n) => n + 1)), []);

  const shotsRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const aimRingRef = useRef<THREE.Mesh>(null);
  const aimBeaconRef = useRef<THREE.Mesh>(null);
  const aimBeamRef = useRef<THREE.Mesh>(null);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(1, 1, 1),
      col: new THREE.Color(),
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const target = game.phase === 'playing' ? getAimTarget(grinch, sleigh.pos) : null;
    const isManual = grinch.lockedTargetId !== null;
    const lockColor = isManual ? '#7dd3fc' : '#facc15';

    const aim = aimRingRef.current;
    if (aim) {
      aim.visible = Boolean(target);
      if (target) {
        aim.position.set(target.x, 0.25, target.z);
        aim.rotation.z = clock.elapsedTime * 2.5;
        const rad = target.isBoss ? 2.1 : 1.15;
        const pulse = (1 + Math.sin(clock.elapsedTime * 7) * 0.12) * rad;
        aim.scale.setScalar(pulse);
        (aim.material as THREE.MeshBasicMaterial).color.set(lockColor);
      }
    }

    const beacon = aimBeaconRef.current;
    if (beacon) {
      beacon.visible = Boolean(target);
      if (target) {
        const hover = (target.isBoss ? 9.5 : 5.4) + Math.sin(clock.elapsedTime * 6) * 0.4;
        beacon.position.set(target.x, hover + target.y, target.z);
        beacon.rotation.y = clock.elapsedTime * 3.5;
        (beacon.material as THREE.MeshBasicMaterial).color.set(lockColor);
      }
    }

    const beam = aimBeamRef.current;
    if (beam) {
      beam.visible = Boolean(target);
      if (target) {
        tmp.from.set(sleigh.pos.x, sleigh.pos.y - 0.5, sleigh.pos.z);
        tmp.to.set(target.x, target.y + (target.isBoss ? 3.5 : 1.8), target.z);
        const dist = tmp.from.distanceTo(tmp.to);
        beam.position.copy(tmp.from).lerp(tmp.to, 0.5);
        beam.scale.set(1, dist, 1);
        tmp.p.copy(tmp.to).sub(tmp.from).normalize();
        beam.quaternion.setFromUnitVectors(tmp.up, tmp.p);
        (beam.material as THREE.MeshBasicMaterial).color.set(lockColor);
      }
    }

    const shotsIm = shotsRef.current;
    if (shotsIm) {
      for (let i = 0; i < MAX_SHOTS; i++) {
        const s = grinch.shots[i];
        if (!s) {
          shotsIm.setMatrixAt(i, HIDDEN);
          continue;
        }
        tmp.euler.set(clock.elapsedTime * 6 + i, clock.elapsedTime * 4, 0);
        tmp.q.setFromEuler(tmp.euler);
        tmp.p.set(s.x, s.y, s.z);
        const sc = s.isBossShot ? 1.85 : s.shotKind === 'cookie' ? 1.15 : 0.95;
        tmp.s.setScalar(sc);
        shotsIm.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
        shotsIm.setColorAt(i, tmp.col.set(SHOT_COLORS[s.shotKind]));
      }
      shotsIm.instanceMatrix.needsUpdate = true;
      if (shotsIm.instanceColor) shotsIm.instanceColor.needsUpdate = true;
    }

    const rocksIm = rocksRef.current;
    if (rocksIm) {
      for (let i = 0; i < MAX_ROCKS; i++) {
        const r = grinch.rocks[i];
        if (!r) {
          rocksIm.setMatrixAt(i, HIDDEN);
          continue;
        }
        tmp.euler.set(r.rotX, r.rotY, 0);
        tmp.q.setFromEuler(tmp.euler);
        tmp.p.set(r.x, r.y, r.z);
        tmp.s.setScalar(r.scale);
        rocksIm.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
        rocksIm.setColorAt(i, tmp.col.set(r.color));
      }
      rocksIm.instanceMatrix.needsUpdate = true;
      if (rocksIm.instanceColor) rocksIm.instanceColor.needsUpdate = true;
    }
  });

  return (
    <>
      {grinch.units.map((u) => (
        <GrinchModel key={`${grinch.generation}-${u.id}`} unitId={u.id} kind={u.kind} isBoss={u.isBoss} />
      ))}

      <mesh ref={aimRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={20}>
        <ringGeometry args={[2.8, 3.6, 4]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.92} depthTest={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={aimBeaconRef} visible={false} renderOrder={20}>
        <octahedronGeometry args={[1.0, 0]} />
        <meshBasicMaterial color="#facc15" depthTest={false} />
      </mesh>
      <mesh ref={aimBeamRef} visible={false} renderOrder={15}>
        <cylinderGeometry args={[0.11, 0.11, 1, 6]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      <instancedMesh ref={shotsRef} args={[undefined, undefined, MAX_SHOTS]} frustumCulled={false} castShadow>
        <dodecahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial emissive="#d97706" emissiveIntensity={0.35} roughness={0.65} flatShading />
      </instancedMesh>

      <instancedMesh ref={rocksRef} args={[undefined, undefined, MAX_ROCKS]} frustumCulled={false} castShadow>
        <dodecahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.18} roughness={0.55} flatShading />
      </instancedMesh>
    </>
  );
}
