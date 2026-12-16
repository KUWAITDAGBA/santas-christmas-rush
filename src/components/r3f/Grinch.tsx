import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getAimTarget, type GrinchUnit } from '../../game/grinch';
import { game, grinch, sleigh } from '../../game/state';

const MAX_SHOTS = 36;
const MAX_ROCKS = 14;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

function GrinchModel({ unit }: { unit: GrinchUnit }) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const launcherRef = useRef<THREE.Group>(null);
  const chargeGlowRef = useRef<THREE.Mesh>(null);
  const dizzyStarsRef = useRef<THREE.Group>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);

  const unitScale = unit.isBoss ? 2.35 : 1;

  useFrame(({ clock }) => {
    const visibleInScene = game.phase !== 'menu' && game.phase !== 'howto' && game.phase !== 'workshop' && game.phase !== 'levels';
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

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
      const lean = unit.dodgeTimer > 0 ? 0.28 * unit.strafeSign : 0;
      body.rotation.set(unit.recoilTimer > 0 ? -0.22 : 0.08, 0, lean);
      body.position.set(0, Math.abs(Math.sin(unit.walkPhase)) * 0.2, 0);
      if (dizzyStarsRef.current) dizzyStarsRef.current.visible = false;
      if (beaconRingRef.current) {
        beaconRingRef.current.visible = true;
        const pulse = 1 + Math.sin(clock.elapsedTime * 5 + unit.id) * 0.1;
        beaconRingRef.current.scale.setScalar(pulse);
      }

      root.visible = visibleInScene && (unit.hitFlashTimer <= 0 || Math.floor(unit.hitFlashTimer * 16) % 2 === 0);

      const swing = Math.sin(unit.walkPhase) * 0.62;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

      if (chargeGlowRef.current) {
        const charging = unit.fireTimer < 0.6;
        chargeGlowRef.current.visible = charging;
        if (charging) {
          const s = 0.65 + (1 - unit.fireTimer / 0.6) * 0.9;
          chargeGlowRef.current.scale.setScalar(s);
        }
      }
      if (launcherRef.current) {
        launcherRef.current.rotation.x = unit.recoilTimer > 0 ? -0.75 : -0.45;
      }
    }
  });

  return (
    <group ref={rootRef}>
      <mesh ref={beaconRingRef} position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.75, 28]} />
        <meshBasicMaterial
          color={unit.isBoss ? '#ef4444' : '#84cc16'}
          transparent
          opacity={unit.isBoss ? 0.85 : 0.7}
          side={THREE.DoubleSide}
        />
      </mesh>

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
        <mesh ref={leftLegRef} position={[-0.36, 0.55, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.55, 6, 8]} />
          <meshStandardMaterial color={unit.isBoss ? '#3b7d1e' : '#4d9e2a'} roughness={0.8} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.36, 0.55, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.55, 6, 8]} />
          <meshStandardMaterial color={unit.isBoss ? '#3b7d1e' : '#4d9e2a'} roughness={0.8} />
        </mesh>

        <mesh position={[0, 1.55, 0]} castShadow>
          <capsuleGeometry args={[0.62, 0.85, 8, 12]} />
          <meshStandardMaterial color={unit.isBoss ? '#449922' : '#58b331'} roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.32, 0]}>
          <cylinderGeometry args={[0.64, 0.68, 0.65, 12]} />
          <meshStandardMaterial color={unit.isBoss ? '#7f1d1d' : '#dc2626'} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.65, 0]}>
          <torusGeometry args={[0.56, 0.14, 8, 14]} />
          <meshStandardMaterial color={unit.isBoss ? '#fde047' : '#f8fafc'} roughness={0.6} />
        </mesh>

        {/* Boss Armored Shoulders & Jetpack */}
        {unit.isBoss && (
          <>
            <mesh position={[-0.72, 1.95, 0]} castShadow>
              <sphereGeometry args={[0.32, 8, 8]} />
              <meshStandardMaterial color="#b91c1c" metalness={0.4} roughness={0.35} />
            </mesh>
            <mesh position={[0.72, 1.95, 0]} castShadow>
              <sphereGeometry args={[0.32, 8, 8]} />
              <meshStandardMaterial color="#b91c1c" metalness={0.4} roughness={0.35} />
            </mesh>
          </>
        )}

        <group position={[0, 2.55, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.52, 14, 12]} />
            <meshStandardMaterial color="#5ec234" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.56, 0]}>
            <coneGeometry args={[0.2, 0.4, 8]} />
            <meshStandardMaterial color="#4d9e2a" roughness={0.8} />
          </mesh>
          {/* Boss King Crown */}
          {unit.isBoss && (
            <mesh position={[0, 0.52, 0]}>
              <cylinderGeometry args={[0.45, 0.34, 0.28, 6]} />
              <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.45} metalness={0.65} roughness={0.25} />
            </mesh>
          )}
          {[-0.18, 0.18].map((ex, i) => (
            <group key={i} position={[ex, 0.08, 0.44]}>
              <mesh>
                <sphereGeometry args={[0.095, 8, 8]} />
                <meshStandardMaterial color={unit.isBoss ? '#fca5a5' : '#fef08a'} emissive={unit.isBoss ? '#ef4444' : '#facc15'} emissiveIntensity={0.85} />
              </mesh>
              <mesh position={[0, 0, 0.07]}>
                <sphereGeometry args={[0.045, 6, 6]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0, 0.14, 0.02]} rotation={[0, 0, i === 0 ? -0.38 : 0.38]}>
                <boxGeometry args={[0.24, 0.06, 0.06]} />
                <meshStandardMaterial color="#1f4e13" />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={launcherRef} position={[0.62, 1.75, 0.35]} rotation={[-0.45, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.18, 0.24, 1.25, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <torusGeometry args={[0.2, 0.05, 6, 12]} />
            <meshStandardMaterial color={unit.isBoss ? '#ef4444' : '#84cc16'} emissive={unit.isBoss ? '#dc2626' : '#65a30d'} emissiveIntensity={0.8} />
          </mesh>
          <mesh ref={chargeGlowRef} position={[0, 0.72, 0]} visible={false}>
            <sphereGeometry args={[0.32, 10, 10]} />
            <meshBasicMaterial color={unit.isBoss ? '#f87171' : '#bef264'} transparent opacity={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function Grinch() {
  const shotsRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const aimRingRef = useRef<THREE.Mesh>(null);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(1, 1, 1),
      col: new THREE.Color(),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const aim = aimRingRef.current;
    if (aim) {
      const target = game.phase === 'playing' ? getAimTarget(grinch, sleigh.pos) : null;
      aim.visible = Boolean(target);
      if (target) {
        aim.position.set(target.x, 0.22, target.z);
        aim.rotation.z = clock.elapsedTime * 2.5;
        const rad = target.isBoss ? 1.9 : 1;
        const pulse = (1 + Math.sin(clock.elapsedTime * 8) * 0.12) * rad;
        aim.scale.setScalar(pulse);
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
        const sc = (s.isBossShot ? 1.45 : 1) * (1 + Math.sin(clock.elapsedTime * 16 + i) * 0.12);
        tmp.s.setScalar(sc);
        shotsIm.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
        shotsIm.setColorAt(i, tmp.col.set(s.isBossShot ? '#f43f5e' : '#a3e635'));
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
        <GrinchModel key={`${game.levelId}-${u.id}`} unit={u} />
      ))}

      {/* Smart Lock-On Reticle on ground under targeted Grinch / Boss */}
      <mesh ref={aimRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[3.1, 3.6, 4]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>

      <instancedMesh ref={shotsRef} args={[undefined, undefined, MAX_SHOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.58, 10, 10]} />
        <meshStandardMaterial emissive="#84cc16" emissiveIntensity={1.5} roughness={0.2} />
      </instancedMesh>

      <instancedMesh ref={rocksRef} args={[undefined, undefined, MAX_ROCKS]} frustumCulled={false} castShadow>
        <dodecahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.22} roughness={0.5} flatShading />
      </instancedMesh>
    </>
  );
}
