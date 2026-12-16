import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game } from '../../game/state';

const MAX_PRESENTS = 8;
const MAX_PARTICLES = 96;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export function PresentsAndEffects() {
  const boxRef = useRef<THREE.InstancedMesh>(null);
  const ribbonRef = useRef<THREE.InstancedMesh>(null);
  const sparkRef = useRef<THREE.InstancedMesh>(null);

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

  useFrame(() => {
    const box = boxRef.current;
    const ribbon = ribbonRef.current;
    if (box && ribbon) {
      for (let i = 0; i < MAX_PRESENTS; i++) {
        const fp = game.fallingPresents[i];
        if (!fp) {
          box.setMatrixAt(i, HIDDEN);
          ribbon.setMatrixAt(i, HIDDEN);
          continue;
        }
        tmp.euler.set(fp.rotX, fp.rotY, 0);
        tmp.q.setFromEuler(tmp.euler);
        tmp.p.set(fp.pos.x, fp.pos.y, fp.pos.z);
        tmp.s.setScalar(1);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        box.setMatrixAt(i, tmp.m);
        box.setColorAt(i, tmp.col.set(fp.boxColor));

        tmp.s.set(1.06, 0.24, 1.06);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        ribbon.setMatrixAt(i, tmp.m);
        ribbon.setColorAt(i, tmp.col.set(fp.ribbonColor));
      }
      box.instanceMatrix.needsUpdate = true;
      ribbon.instanceMatrix.needsUpdate = true;
      if (box.instanceColor) box.instanceColor.needsUpdate = true;
      if (ribbon.instanceColor) ribbon.instanceColor.needsUpdate = true;
    }

    const spark = sparkRef.current;
    if (spark) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const pt = game.particles[i];
        if (!pt) {
          spark.setMatrixAt(i, HIDDEN);
          continue;
        }
        const scale = pt.size * Math.max(0.1, pt.life / pt.maxLife);
        tmp.q.identity();
        tmp.p.set(pt.x, pt.y, pt.z);
        tmp.s.setScalar(scale);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        spark.setMatrixAt(i, tmp.m);
        spark.setColorAt(i, tmp.col.set(pt.color));
      }
      spark.instanceMatrix.needsUpdate = true;
      if (spark.instanceColor) spark.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={boxRef} args={[undefined, undefined, MAX_PRESENTS]} frustumCulled={false} castShadow>
        <boxGeometry args={[1.05, 0.95, 1.05]} />
        <meshStandardMaterial roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={ribbonRef} args={[undefined, undefined, MAX_PRESENTS]} frustumCulled={false}>
        <boxGeometry args={[1.05, 0.95, 1.05]} />
        <meshStandardMaterial emissive="#ffd700" emissiveIntensity={0.25} roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={sparkRef} args={[undefined, undefined, MAX_PARTICLES]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}
