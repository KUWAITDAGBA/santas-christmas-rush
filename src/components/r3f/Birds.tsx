import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { birds } from '../../game/state';

const MAX_BIRDS = 24;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export function Birds() {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const bellyRef = useRef<THREE.InstancedMesh>(null);
  const beakRef = useRef<THREE.InstancedMesh>(null);
  const leftWingRef = useRef<THREE.InstancedMesh>(null);
  const rightWingRef = useRef<THREE.InstancedMesh>(null);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      wingM: new THREE.Matrix4(),
      localM: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      wingQ: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(),
      col: new THREE.Color(),
    }),
    [],
  );

  useFrame(() => {
    const body = bodyRef.current;
    const belly = bellyRef.current;
    const beak = beakRef.current;
    const lw = leftWingRef.current;
    const rw = rightWingRef.current;
    if (!body || !belly || !beak || !lw || !rw) return;

    for (let i = 0; i < MAX_BIRDS; i++) {
      const b = birds.birds[i];
      if (!b) {
        body.setMatrixAt(i, HIDDEN);
        belly.setMatrixAt(i, HIDDEN);
        beak.setMatrixAt(i, HIDDEN);
        lw.setMatrixAt(i, HIDDEN);
        rw.setMatrixAt(i, HIDDEN);
        continue;
      }

      const pitch = b.scattered ? -0.45 : Math.cos(b.wavePhase) * 0.12;
      tmp.euler.set(pitch, b.yaw, b.scattered ? b.scatterTimer * 8 : 0, 'YXZ');
      tmp.q.setFromEuler(tmp.euler);
      tmp.p.set(b.pos.x, b.pos.y, b.pos.z);
      tmp.s.setScalar(b.scale);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);

      body.setMatrixAt(i, tmp.m);
      body.setColorAt(i, tmp.col.set(b.color));

      // Belly slightly lower & forward
      tmp.localM.makeTranslation(0, -0.14, -0.08);
      belly.setMatrixAt(i, tmp.wingM.multiplyMatrices(tmp.m, tmp.localM));
      belly.setColorAt(i, tmp.col.set(b.bellyColor));

      // Beak forward (-z)
      tmp.wingQ.setFromEuler(tmp.euler.set(-Math.PI / 2, 0, 0));
      tmp.localM.compose(tmp.p.set(0, 0.06, -0.78), tmp.wingQ, tmp.s.set(1, 1, 1));
      beak.setMatrixAt(i, tmp.wingM.multiplyMatrices(tmp.m, tmp.localM));

      // Flapping wings
      const flap = Math.sin(b.flapPhase) * 0.72;
      tmp.wingQ.setFromEuler(tmp.euler.set(0, 0, flap));
      tmp.localM.compose(tmp.p.set(-0.55, 0.1, 0), tmp.wingQ, tmp.s.set(1, 1, 1));
      lw.setMatrixAt(i, tmp.wingM.multiplyMatrices(tmp.m, tmp.localM));
      lw.setColorAt(i, tmp.col.set(b.color));

      tmp.wingQ.setFromEuler(tmp.euler.set(0, 0, -flap));
      tmp.localM.compose(tmp.p.set(0.55, 0.1, 0), tmp.wingQ, tmp.s.set(1, 1, 1));
      rw.setMatrixAt(i, tmp.wingM.multiplyMatrices(tmp.m, tmp.localM));
      rw.setColorAt(i, tmp.col.set(b.color));
    }

    body.instanceMatrix.needsUpdate = true;
    belly.instanceMatrix.needsUpdate = true;
    beak.instanceMatrix.needsUpdate = true;
    lw.instanceMatrix.needsUpdate = true;
    rw.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (belly.instanceColor) belly.instanceColor.needsUpdate = true;
    if (lw.instanceColor) lw.instanceColor.needsUpdate = true;
    if (rw.instanceColor) rw.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, MAX_BIRDS]} frustumCulled={false} castShadow>
        <sphereGeometry args={[0.52, 10, 8]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={bellyRef} args={[undefined, undefined, MAX_BIRDS]} frustumCulled={false}>
        <sphereGeometry args={[0.38, 8, 8]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={beakRef} args={[undefined, undefined, MAX_BIRDS]} frustumCulled={false}>
        <coneGeometry args={[0.14, 0.42, 6]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={leftWingRef} args={[undefined, undefined, MAX_BIRDS]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.92, 0.09, 0.5]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={rightWingRef} args={[undefined, undefined, MAX_BIRDS]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.92, 0.09, 0.5]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>
    </group>
  );
}
