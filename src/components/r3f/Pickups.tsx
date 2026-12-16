import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { pickups } from '../../game/state';

export function Pickups() {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);

  const colors = useMemo(
    () => ({
      coin: { main: '#fbbf24', emissive: '#f59e0b' },
      repair: { main: '#f43f5e', emissive: '#e11d48' },
      boost: { main: '#38bdf8', emissive: '#0284c7' },
    }),
    [],
  );

  useFrame(() => {
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      const g = groupRefs.current[i];
      if (!g) continue;
      g.visible = !p.collected;
      if (!p.collected) {
        g.position.set(p.x, p.y + Math.sin(p.bobPhase) * 0.65, p.z);
        g.rotation.y = p.spin;
        const m = meshRefs.current[i];
        if (m) m.rotation.x = Math.sin(p.spin * 0.7) * 0.25;
      }
    }
  });

  return (
    <group>
      {pickups.map((p, idx) => {
        const c = colors[p.kind];
        return (
          <group
            key={p.id}
            ref={(el) => {
              groupRefs.current[idx] = el;
            }}
            position={[p.x, p.y, p.z]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.45, 0.14, 8, 20]} />
              <meshStandardMaterial color={c.main} emissive={c.emissive} emissiveIntensity={1.2} />
            </mesh>
            <mesh
              ref={(el) => {
                meshRefs.current[idx] = el;
              }}
            >
              {p.kind === 'coin' ? (
                <octahedronGeometry args={[0.85, 0]} />
              ) : p.kind === 'repair' ? (
                <boxGeometry args={[1.1, 1.1, 1.1]} />
              ) : (
                <coneGeometry args={[0.75, 1.6, 6]} />
              )}
              <meshStandardMaterial color={c.main} emissive={c.emissive} emissiveIntensity={1.6} metalness={0.3} roughness={0.25} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
