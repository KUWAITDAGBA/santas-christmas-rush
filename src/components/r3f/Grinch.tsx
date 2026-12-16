import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game, grinch } from '../../game/state';

const MAX_SHOTS = 12;
const MAX_ROCKS = 10;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export function Grinch() {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const launcherRef = useRef<THREE.Group>(null);
  const chargeGlowRef = useRef<THREE.Mesh>(null);
  const dizzyStarsRef = useRef<THREE.Group>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);

  const shotsRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(1, 1, 1),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const visibleInScene = game.phase !== 'menu' && game.phase !== 'howto';
    const root = rootRef.current;
    const body = bodyRef.current;
    if (root && body) {
      root.visible = visibleInScene;
      root.position.set(grinch.x, 0, grinch.z);
      root.rotation.set(0, grinch.yaw, 0);

      if (grinch.status === 'knocked_out') {
        body.rotation.set(-Math.PI / 2, 0, 0);
        body.position.set(0, 0.55, 0);
        if (dizzyStarsRef.current) {
          dizzyStarsRef.current.visible = true;
          dizzyStarsRef.current.rotation.y = clock.elapsedTime * 4.5;
        }
        if (beaconRingRef.current) beaconRingRef.current.visible = false;
      } else {
        body.rotation.set(grinch.recoilTimer > 0 ? -0.22 : 0, 0, 0);
        body.position.set(0, Math.abs(Math.sin(grinch.walkPhase)) * 0.14, 0);
        if (dizzyStarsRef.current) dizzyStarsRef.current.visible = false;
        if (beaconRingRef.current) {
          beaconRingRef.current.visible = true;
          const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.08;
          beaconRingRef.current.scale.setScalar(pulse);
        }

        // Flash on rock hit
        root.visible = visibleInScene && (grinch.hitFlashTimer <= 0 || Math.floor(grinch.hitFlashTimer * 16) % 2 === 0);

        const swing = Math.sin(grinch.walkPhase) * 0.45;
        if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
        if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

        if (chargeGlowRef.current) {
          const charging = grinch.fireTimer < 0.55;
          chargeGlowRef.current.visible = charging;
          if (charging) {
            const s = 0.6 + (1 - grinch.fireTimer / 0.55) * 0.8;
            chargeGlowRef.current.scale.setScalar(s);
          }
        }
        if (launcherRef.current) {
          launcherRef.current.rotation.x = grinch.recoilTimer > 0 ? -0.75 : -0.45;
        }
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
        tmp.q.identity();
        tmp.p.set(s.x, s.y, s.z);
        tmp.s.setScalar(1 + Math.sin(clock.elapsedTime * 16 + i) * 0.12);
        shotsIm.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      }
      shotsIm.instanceMatrix.needsUpdate = true;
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
        tmp.s.setScalar(1);
        rocksIm.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      }
      rocksIm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={rootRef}>
        {/* Floor Target Ring under active Grinch so player can spot & rock-drop him easily */}
        <mesh ref={beaconRingRef} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.75, 28]} />
          <meshBasicMaterial color="#84cc16" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>

        {/* Dizzy Knockout Stars */}
        <group ref={dizzyStarsRef} position={[0, 1.85, 0]} visible={false}>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={1.6} />
              </mesh>
            );
          })}
        </group>

        <group ref={bodyRef}>
          {/* Legs */}
          <mesh ref={leftLegRef} position={[-0.36, 0.55, 0]} castShadow>
            <capsuleGeometry args={[0.18, 0.55, 6, 8]} />
            <meshStandardMaterial color="#4d9e2a" roughness={0.8} />
          </mesh>
          <mesh ref={rightLegRef} position={[0.36, 0.55, 0]} castShadow>
            <capsuleGeometry args={[0.18, 0.55, 6, 8]} />
            <meshStandardMaterial color="#4d9e2a" roughness={0.8} />
          </mesh>

          {/* Torso + Stolen Red Santa Coat Trim */}
          <mesh position={[0, 1.55, 0]} castShadow>
            <capsuleGeometry args={[0.62, 0.85, 8, 12]} />
            <meshStandardMaterial color="#58b331" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <cylinderGeometry args={[0.64, 0.68, 0.65, 12]} />
            <meshStandardMaterial color="#dc2626" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.65, 0]}>
            <torusGeometry args={[0.56, 0.14, 8, 14]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.9} />
          </mesh>

          {/* Grumpy Head, Yellow Eyes, Furrowed Brows & Mischievous Grin */}
          <group position={[0, 2.55, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.52, 14, 12]} />
              <meshStandardMaterial color="#5ec234" roughness={0.7} />
            </mesh>
            {/* Fluffy green tuft on top */}
            <mesh position={[0, 0.56, 0]}>
              <coneGeometry args={[0.2, 0.4, 8]} />
              <meshStandardMaterial color="#4d9e2a" roughness={0.8} />
            </mesh>
            {/* Yellow eyes */}
            {[-0.18, 0.18].map((ex, i) => (
              <group key={i} position={[ex, 0.08, 0.44]}>
                <mesh>
                  <sphereGeometry args={[0.095, 8, 8]} />
                  <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.6} />
                </mesh>
                <mesh position={[0, 0, 0.07]}>
                  <sphereGeometry args={[0.045, 6, 6]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
                {/* Furrowed brow */}
                <mesh position={[0, 0.14, 0.02]} rotation={[0, 0, i === 0 ? -0.38 : 0.38]}>
                  <boxGeometry args={[0.24, 0.06, 0.06]} />
                  <meshStandardMaterial color="#1f4e13" />
                </mesh>
              </group>
            ))}
          </group>

          {/* Snow-Cannon / Launcher aimed upward */}
          <group ref={launcherRef} position={[0.62, 1.75, 0.35]} rotation={[-0.45, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.18, 0.24, 1.25, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <torusGeometry args={[0.2, 0.05, 6, 12]} />
              <meshStandardMaterial color="#84cc16" emissive="#65a30d" emissiveIntensity={0.8} />
            </mesh>
            <mesh ref={chargeGlowRef} position={[0, 0.72, 0]} visible={false}>
              <sphereGeometry args={[0.32, 10, 10]} />
              <meshBasicMaterial color="#bef264" transparent opacity={0.85} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Grinch Green Energy Shots */}
      <instancedMesh ref={shotsRef} args={[undefined, undefined, MAX_SHOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.58, 10, 10]} />
        <meshStandardMaterial color="#a3e635" emissive="#65a30d" emissiveIntensity={2.1} roughness={0.2} />
      </instancedMesh>

      {/* Player Thrown Granite Rocks */}
      <instancedMesh ref={rocksRef} args={[undefined, undefined, MAX_ROCKS]} frustumCulled={false} castShadow>
        <dodecahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} flatShading />
      </instancedMesh>
    </>
  );
}
