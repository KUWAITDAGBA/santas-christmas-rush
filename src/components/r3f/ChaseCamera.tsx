import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA } from '../../config';
import { game, sleigh } from '../../game/state';

export function ChaseCamera() {
  const { camera } = useThree();
  const initialized = useRef(false);
  const v = useMemo(
    () => ({
      targetPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
      smoothLook: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);

    if (game.phase === 'menu' || game.phase === 'howto') {
      // Scenic cinematic view sweeping gently around the glowing village and flying Santa
      const t = game.menuTime * 0.16;
      const radius = 58;
      v.targetPos.set(Math.sin(t) * radius, 28 + Math.sin(t * 1.4) * 3, Math.cos(t) * radius);
      v.lookAt.set(sleigh.pos.x * 0.45, 7.5, sleigh.pos.z * 0.45);
    } else if (game.phase === 'crashing') {
      // Follow Santa's falling sleigh closely during crash
      v.targetPos.set(sleigh.pos.x + 14, Math.max(5.5, sleigh.pos.y + 8), sleigh.pos.z + 18);
      v.lookAt.set(sleigh.pos.x, sleigh.pos.y, sleigh.pos.z);
    } else {
      // Smooth arcade chase camera behind Santa's heading, pitched slightly down to see rooftops clearly
      const sinY = Math.sin(sleigh.yaw);
      const cosY = Math.cos(sleigh.yaw);
      const behindX = sinY * CAMERA.followDistance;
      const behindZ = cosY * CAMERA.followDistance;
      const aheadX = -sinY * CAMERA.lookAhead;
      const aheadZ = -cosY * CAMERA.lookAhead;

      v.targetPos.set(sleigh.pos.x + behindX, sleigh.pos.y + CAMERA.followHeight, sleigh.pos.z + behindZ);
      v.lookAt.set(sleigh.pos.x + aheadX, Math.max(2.5, sleigh.pos.y - 2.6), sleigh.pos.z + aheadZ);
    }

    if (game.shakeTimer > 0) {
      const mag = game.shakeTimer * 1.9;
      v.targetPos.x += (Math.random() - 0.5) * mag;
      v.targetPos.y += (Math.random() - 0.5) * mag;
      v.targetPos.z += (Math.random() - 0.5) * mag;
    }

    if (!initialized.current) {
      camera.position.copy(v.targetPos);
      v.smoothLook.copy(v.lookAt);
      initialized.current = true;
    } else {
      const alpha = 1 - Math.exp(-CAMERA.followRate * dt);
      camera.position.lerp(v.targetPos, alpha);
      v.smoothLook.lerp(v.lookAt, 1 - Math.exp(-7.5 * dt));
    }

    camera.up.set(0, 1, 0);
    camera.lookAt(v.smoothLook);

    const persp = camera as THREE.PerspectiveCamera;
    const desiredFov = persp.aspect < 1 ? CAMERA.portraitFov : CAMERA.fov;
    if (persp.fov !== desiredFov) {
      persp.fov = desiredFov;
      persp.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
