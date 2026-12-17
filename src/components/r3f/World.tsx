import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import assets from '../../assets.json';
import { WORLD } from '../../config';
import type { LevelConfig } from '../../game/levels';
import { game, getActiveLevel, houses, sleigh, subscribeUI, villageProps } from '../../game/state';
import { settings } from '../../game/settings';
import type { HouseTarget, TreeProp } from '../../game/village';

// ---- GPU Continuous Falling Snow (adapted from r3f-weather) ----
const SNOW_COUNT = 4500;
const SNOW_R = 42;

const snowVertex = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCenter;
  attribute float seed;
  varying float vAlpha;
  void main() {
    vec3 p = position + vec3(
      sin(uTime * 0.75 + seed * 40.0) * 1.6,
      -uTime * (3.2 + 2.0 * seed),
      cos(uTime * 0.55 + seed * 25.0) * 1.1
    );
    p = mod(p - uCenter + ${SNOW_R.toFixed(1)}, ${(2 * SNOW_R).toFixed(1)}) - ${SNOW_R.toFixed(1)} + uCenter;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (26.0 + seed * 18.0) * (18.0 / max(4.0, -mv.z));
    vAlpha = smoothstep(${SNOW_R.toFixed(1)}, 6.0, -mv.z);
  }
`;

const snowFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.01) discard;
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.18, 0.5, d);
    gl_FragColor = vec4(0.95, 0.98, 1.0, a * 0.85 * vAlpha);
  }
`;

function Snowfall() {
  const snow = useMemo(() => {
    const pos = new Float32Array(SNOW_COUNT * 3);
    const seed = new Float32Array(SNOW_COUNT);
    for (let i = 0; i < SNOW_COUNT; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * SNOW_R;
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * SNOW_R;
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * SNOW_R;
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: snowVertex,
      fragmentShader: snowFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
      },
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }, []);

  useFrame(({ camera }, dt) => {
    const drawCount = settings.graphicsQuality === 'low' ? 1500 : settings.graphicsQuality === 'medium' ? 3000 : SNOW_COUNT;
    snow.geometry.setDrawRange(0, drawCount);
    const u = (snow.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = (u.uTime.value + Math.min(dt, 0.08)) % 600;
    u.uCenter.value.copy(camera.position);
  });

  return <primitive object={snow} />;
}

// ---- Moonlight & Night Atmosphere ----
function NightLighting({ level }: { level: LevelConfig }) {
  const moonLight = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();

  useEffect(() => {
    const l = moonLight.current;
    if (!l) return;
    scene.add(l.target);
    return () => {
      scene.remove(l.target);
    };
  }, [scene]);

  useFrame(() => {
    const l = moonLight.current;
    if (!l) return;
    l.position.set(sleigh.pos.x - 45, sleigh.pos.y + 75, sleigh.pos.z - 55);
    l.target.position.set(sleigh.pos.x, 0, sleigh.pos.z);
  });

  return (
    <>
      <hemisphereLight args={[level.ambientColor, '#1b2b4a', 1.0]} />
      <ambientLight intensity={0.38} color={level.ambientColor} />
      <directionalLight
        ref={moonLight}
        castShadow
        intensity={1.65}
        color="#d9e8ff"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-camera-near={5}
        shadow-camera-far={220}
        shadow-bias={-0.0005}
      />
    </>
  );
}

function MoonAndSky({ level }: { level: LevelConfig }) {
  const auroraRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (auroraRef.current) {
      auroraRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.25) * 0.08;
    }
  });

  return (
    <group>
      <Stars radius={210} depth={60} count={3200} factor={3.2} saturation={0.25} fade speed={0.4} />
      {/* Glowing Moon */}
      <group position={[-85, 86, -135]}>
        <mesh>
          <sphereGeometry args={[12, 24, 24]} />
          <meshBasicMaterial color={level.moonColor} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[16.5, 24, 24]} />
          <meshBasicMaterial color={level.moonGlowColor} transparent opacity={0.22} depthWrite={false} fog={false} />
        </mesh>
      </group>
      {/* Aurora / Storm Ribbon for Alpine, Candy, and Boss Levels */}
      {level.theme !== 'village' && (
        <mesh ref={auroraRef} position={[0, 74, -120]} rotation={[0.32, 0, 0]}>
          <torusGeometry args={[95, 5.5, 8, 48, Math.PI]} />
          <meshBasicMaterial
            color={level.theme === 'alpine' ? '#5ea8a2' : level.theme === 'candy' ? '#ad7ba3' : '#b55b5b'}
            transparent
            opacity={0.14}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      )}
    </group>
  );
}

// ---- Chimney Smoke & Twinkling Eave Lights ----
function ChimneySmoke({ position }: { position: [number, number, number] }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < 4; i++) {
      const m = puffs.current[i];
      if (!m) continue;
      const cycle = ((t * 0.45 + i * 0.25) % 1);
      m.position.set(Math.sin(t * 1.4 + i) * 0.35 + cycle * 0.6, cycle * 4.2, Math.cos(t * 1.1 + i) * 0.25);
      const scale = 0.35 + cycle * 0.85;
      m.scale.setScalar(scale);
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - cycle) * 0.55;
    }
  });
  return (
    <group position={position}>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            puffs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.45, 8, 8]} />
          <meshStandardMaterial color="#e5edf8" transparent opacity={0.5} depthWrite={false} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

const LIGHT_COLORS = ['#fde68a', '#fef3c7'];

function House({ h }: { h: HouseTarget }) {
  const beaconRef = useRef<THREE.Group>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const deliveredGiftRef = useRef<THREE.Group>(null);
  const bulbRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const isTarget = game.targetHouseId === h.id;

    // Twinkle eaves lights
    for (let i = 0; i < bulbRefs.current.length; i++) {
      const mat = bulbRefs.current[i];
      if (!mat) continue;
      const pulse = 0.9 + 0.8 * Math.sin(t * 4.2 + i * 1.1 + h.id);
      mat.emissiveIntensity = pulse;
    }

    if (beaconRef.current) {
      beaconRef.current.visible = !h.delivered;
      if (!h.delivered) {
        beaconRef.current.position.y = h.roofY + 2.4 + Math.sin(t * 3 + h.id) * 0.45;
        beaconRef.current.rotation.y = t * 1.6;
        const s = isTarget ? 1.28 : 1.0;
        beaconRef.current.scale.setScalar(s);
      }
    }

    if (ringMatRef.current) {
      ringMatRef.current.color.set(isTarget ? '#22c55e' : '#fbbf24');
      ringMatRef.current.opacity = h.delivered ? 0 : isTarget ? 0.9 : 0.48 + Math.sin(t * 3.5 + h.id) * 0.14;
    }

    if (beamMatRef.current) {
      beamMatRef.current.color.set(isTarget ? '#4ade80' : '#fde047');
      beamMatRef.current.opacity = h.delivered ? 0 : isTarget ? 0.26 : 0.1;
    }

    if (deliveredGiftRef.current) {
      deliveredGiftRef.current.visible = h.delivered;
      if (h.delivered) {
        const pop = Math.min(1, h.deliverPop);
        const bounce = pop < 1 ? Math.sin(pop * Math.PI) * 0.35 + pop : 1;
        deliveredGiftRef.current.scale.setScalar(bounce);
      }
    }
  });

  const roofOverhang = 0.7;
  const roofW = h.width + roofOverhang * 2;
  const roofD = h.depth + roofOverhang * 2;
  const eaveBulbs = 7;

  return (
    <group position={[h.x, 0, h.z]} rotation={[0, h.yaw, 0]}>
      {/* Foundation snow skirt */}
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[h.width + 1.2, 0.4, h.depth + 1.2]} />
        <meshStandardMaterial color="#e8f2ff" roughness={0.95} />
      </mesh>

      {/* Main Walls */}
      <mesh position={[0, h.wallHeight / 2 + 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[h.width, h.wallHeight, h.depth]} />
        <meshStandardMaterial color={h.wallColor} roughness={0.85} />
      </mesh>

      {/* Corner Timber / Trim Accents for architectural variety */}
      {(h.style === 'chalet' || h.style === 'manor' || h.style === 'gingerbread') &&
        [-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh
              key={`${sx}-${sz}`}
              position={[sx * (h.width / 2 - 0.08), h.wallHeight / 2 + 0.2, sz * (h.depth / 2 - 0.08)]}
              castShadow
            >
              <boxGeometry args={[0.38, h.wallHeight + 0.05, 0.38]} />
              <meshStandardMaterial color={h.trimColor} roughness={0.75} />
            </mesh>
          )),
        )}

      {/* Second-story balcony for Chalet / Manor */}
      {(h.style === 'chalet' || h.style === 'manor') && (
        <group position={[0, h.wallHeight * 0.56, h.depth / 2 + 0.55]}>
          <mesh castShadow>
            <boxGeometry args={[h.width * 0.65, 0.24, 1.1]} />
            <meshStandardMaterial color="#6d4428" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.45, 0.48]}>
            <boxGeometry args={[h.width * 0.65, 0.16, 0.12]} />
            <meshStandardMaterial color="#f5f7fb" roughness={0.9} />
          </mesh>
        </group>
      )}

      {/* Distinct Roof Architecture per Level Theme */}
      <group position={[0, h.wallHeight + 0.2, 0]}>
        {h.roofShape === 'fortress' ? (
          /* Mount Crumpit Fortress Battlement Watchtower Roof */
          <>
            <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[roofW, 0.55, roofD]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sz], bi) => (
              <mesh key={bi} position={[sx * (roofW * 0.42), 1.0, sz * (roofD * 0.42)]} castShadow>
                <boxGeometry args={[1.4, 1.4, 1.4]} />
                <meshStandardMaterial color={h.roofAccent} roughness={0.65} />
              </mesh>
            ))}
          </>
        ) : h.roofShape === 'dome' ? (
          /* Peppermint Citadel Frosted Candy Cupcake Dome Roof */
          <>
            <mesh position={[0, 0.2, 0]} scale={[1, 0.85, 1]} castShadow receiveShadow>
              <sphereGeometry args={[Math.max(roofW, roofD) * 0.52, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
              <meshStandardMaterial color={h.roofAccent} roughness={0.45} />
            </mesh>
            <mesh position={[0, h.roofHeight * 0.92, 0]}>
              <sphereGeometry args={[0.75, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[roofW * 0.56, roofW * 0.58, 0.34, 16]} />
              <meshStandardMaterial color="#fff1f2" roughness={0.5} />
            </mesh>
          </>
        ) : h.roofShape === 'steep' ? (
          /* Alpine Gorge Steep Snow-Laden A-Frame Chalet Roof */
          <>
            <mesh position={[0, h.roofHeight * 0.52, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
              <coneGeometry args={[Math.max(roofW, roofD) * 0.68, h.roofHeight * 1.15, 4]} />
              <meshStandardMaterial color="#e0f2fe" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[roofW * 1.05, 0.3, roofD * 1.05]} />
              <meshStandardMaterial color={h.roofAccent} roughness={0.65} />
            </mesh>
          </>
        ) : (
          /* Classic Cozy Pitched Snow Roof */
          <>
            <mesh position={[0, h.roofHeight / 2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
              <coneGeometry args={[Math.max(roofW, roofD) * 0.72, h.roofHeight, 4]} />
              <meshStandardMaterial color="#f7fbff" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[roofW, 0.26, roofD]} />
              <meshStandardMaterial color={h.roofAccent} roughness={0.75} />
            </mesh>
          </>
        )}
      </group>

      {/* Chimney & Animated Smoke */}
      <group position={[h.chimneyLocal[0], h.wallHeight + h.roofHeight * 0.45, h.chimneyLocal[2]]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, h.roofHeight * 0.85 + 1.2, 1.15]} />
          <meshStandardMaterial color="#8d493a" roughness={0.9} />
        </mesh>
        <mesh position={[0, (h.roofHeight * 0.85 + 1.2) / 2 + 0.08, 0]}>
          <boxGeometry args={[1.38, 0.22, 1.38]} />
          <meshStandardMaterial color="#f8fbff" roughness={0.9} />
        </mesh>
        <ChimneySmoke position={[0, (h.roofHeight * 0.85 + 1.2) / 2 + 0.35, 0]} />
      </group>

      {/* Cozy Front Door & Holiday Wreath */}
      <mesh position={[0, 1.35, h.depth / 2 + 0.06]}>
        <boxGeometry args={[1.35, 2.3, 0.14]} />
        <meshStandardMaterial color="#5c351e" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.75, h.depth / 2 + 0.16]}>
        <torusGeometry args={[0.32, 0.09, 8, 16]} />
        <meshStandardMaterial color="#1f7a44" roughness={0.7} />
      </mesh>

      {/* Warm Glowing Yellow Windows */}
      {[-h.width * 0.28, h.width * 0.28].map((wx, idx) => (
        <mesh key={`fw-${idx}`} position={[wx, h.wallHeight * 0.56, h.depth / 2 + 0.06]}>
          <boxGeometry args={[1.3, 1.2, 0.12]} />
          <meshStandardMaterial color="#f5d57a" emissive="#d99a26" emissiveIntensity={0.85} roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`sw-${side}`} position={[side * (h.width / 2 + 0.06), h.wallHeight * 0.56, 0]}>
          <boxGeometry args={[0.12, 1.2, 1.4]} />
          <meshStandardMaterial color="#f5d57a" emissive="#d99a26" emissiveIntensity={0.8} roughness={0.4} />
        </mesh>
      ))}
      {(h.style === 'manor' || h.style === 'bakery') && (
        <mesh position={[0, h.wallHeight * 0.82, h.depth / 2 + 0.06]}>
          <circleGeometry args={[0.62, 16]} />
          <meshStandardMaterial color="#f5d57a" emissive="#d99a26" emissiveIntensity={0.9} />
        </mesh>
      )}

      {/* Colorful Twinkling Christmas String Lights along front & back eaves */}
      {Array.from({ length: eaveBulbs }).map((_, i) => {
        const bx = ((i / (eaveBulbs - 1)) - 0.5) * (roofW - 0.8);
        const col = LIGHT_COLORS[(i + h.id) % LIGHT_COLORS.length];
        return (
          <mesh key={`bulb-${i}`} position={[bx, h.wallHeight + 0.06, roofD / 2 + 0.04]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                bulbRefs.current[i] = el;
              }}
              color={col}
              emissive={col}
              emissiveIntensity={1.2}
            />
          </mesh>
        );
      })}

      {/* Rooftop Delivery Zone Ring + Light Pillar + Floating Present Beacon */}
      <mesh position={[0, h.roofY + 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[h.deliveryRadius - 0.55, h.deliveryRadius, 36]} />
        <meshBasicMaterial ref={ringMatRef} color="#fbbf24" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h.roofY + 4.5, 0]}>
        <cylinderGeometry args={[2.2, 3.6, 9, 18, 1, true]} />
        <meshBasicMaterial ref={beamMatRef} color="#fde047" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group ref={beaconRef} position={[0, h.roofY + 2.4, 0]}>
        <mesh>
          <boxGeometry args={[1.35, 1.35, 1.35]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.45} roughness={0.35} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.42, 0.28, 1.42]} />
          <meshStandardMaterial color="#ffd700" emissive="#fbbf24" emissiveIntensity={0.6} roughness={0.25} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.28, 1.42, 1.42]} />
          <meshStandardMaterial color="#ffd700" emissive="#fbbf24" emissiveIntensity={0.6} roughness={0.25} />
        </mesh>
      </group>

      {/* Delivered Resting Gift + Golden Star */}
      <group ref={deliveredGiftRef} position={[0, h.roofY + 0.55, 0]} visible={false}>
        <mesh castShadow>
          <boxGeometry args={[1.25, 1.15, 1.25]} />
          <meshStandardMaterial color="#22c55e" roughness={0.45} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.3, 0.25, 1.3]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <octahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={1.6} />
        </mesh>
      </group>
    </group>
  );
}

// ---- Instanced Snowy Pine Trees (fast 60 FPS rendering) ----
function ProceduralForest({
  trees,
  treeColor1,
  treeColor2,
}: {
  trees: TreeProp[];
  treeColor1: string;
  treeColor2: string;
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const lowerRef = useRef<THREE.InstancedMesh>(null);
  const upperRef = useRef<THREE.InstancedMesh>(null);
  const snowCapRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const o = new THREE.Object3D();
    trees.forEach((tr, i) => {
      const s = tr.scale;
      o.rotation.set(0, tr.yaw, 0);

      o.position.set(tr.x, 0.9 * s, tr.z);
      o.scale.set(s, s, s);
      o.updateMatrix();
      trunkRef.current?.setMatrixAt(i, o.matrix);

      o.position.set(tr.x, 2.7 * s, tr.z);
      o.scale.set(s, s, s);
      o.updateMatrix();
      lowerRef.current?.setMatrixAt(i, o.matrix);

      o.position.set(tr.x, 4.4 * s, tr.z);
      o.scale.set(s * 0.78, s * 0.85, s * 0.78);
      o.updateMatrix();
      upperRef.current?.setMatrixAt(i, o.matrix);

      o.position.set(tr.x, 5.2 * s, tr.z);
      o.scale.set(s * 0.52, s * 0.52, s * 0.52);
      o.updateMatrix();
      snowCapRef.current?.setMatrixAt(i, o.matrix);
    });
    for (const ref of [trunkRef, lowerRef, upperRef, snowCapRef]) {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    }
  }, [trees]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.35, 0.45, 1.8, 7]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={lowerRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[2.1, 3.2, 8]} />
        <meshStandardMaterial color={treeColor1} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={upperRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[1.7, 2.9, 8]} />
        <meshStandardMaterial color={treeColor2} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={snowCapRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1.45, 1.5, 8]} />
        <meshStandardMaterial color="#f1f7ff" roughness={0.92} />
      </instancedMesh>
    </group>
  );
}

// ---- Optional Verse8 GLB Hero Props (loaded lazily in Suspense) ----
function GltfProp({ url, position, rotationY = 0, scale = 1 }: { url: string; position: [number, number, number]; rotationY?: number; scale?: number }) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(), [scene]);
  return <primitive object={cloned} position={position} rotation={[0, rotationY, 0]} scale={scale} />;
}

function HeroVillageGlbProps() {
  return (
    <group>
      {/* Decorated Christmas trees & snowmen framing the Town Square */}
      <GltfProp url={assets.models.christmasTree1.url} position={[-11, 0, 0]} scale={2.4} />
      <GltfProp url={assets.models.christmasTree2.url} position={[11, 0, 0]} scale={2.4} />
      <GltfProp url={assets.models.snowman.url} position={[-9.5, 0, -9.5]} rotationY={0.7} scale={1.4} />
      <GltfProp url={assets.models.snowman.url} position={[9.5, 0, -9.5]} rotationY={-0.7} scale={1.4} />
      <GltfProp url={assets.models.snowman.url} position={[-9.5, 0, 9.5]} rotationY={2.3} scale={1.4} />
      <GltfProp url={assets.models.snowman.url} position={[9.5, 0, 9.5]} rotationY={-2.3} scale={1.4} />
      <GltfProp url={assets.models.giftRedWhite.url} position={[-2.2, 0, 2.2]} scale={2.2} />
      <GltfProp url={assets.models.giftWhiteRed.url} position={[2.2, 0, 2.1]} scale={2.2} />
      <GltfProp url={assets.models.giftRedGold.url} position={[0, 0, -2.5]} scale={2.4} />
    </group>
  );
}

// ---- Grand Town Square & Distinct Level Map Geography ----
function TownSquare({ level }: { level: LevelConfig }) {
  const starRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (starRef.current) starRef.current.rotation.y = clock.elapsedTime * 1.4;
  });

  return (
    <group>
      {level.theme === 'alpine' ? (
        /* LEVEL 2 MAP: Frozen Ice River Gorge + Wooden Bridges + Perimeter Mountain Peaks */
        <>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[18, 220]} />
            <meshStandardMaterial color="#3c7d9e" emissive="#1c4c66" emissiveIntensity={0.25} roughness={0.25} metalness={0.2} />
          </mesh>
          {[-42, 42].map((bz, idx) => (
            <group key={idx} position={[0, 0.25, bz]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[24, 0.5, 9]} />
                <meshStandardMaterial color="#78350f" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.35, -4.2]}>
                <boxGeometry args={[24, 0.6, 0.5]} />
                <meshStandardMaterial color="#92400e" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.35, 4.2]}>
                <boxGeometry args={[24, 0.6, 0.5]} />
                <meshStandardMaterial color="#92400e" roughness={0.8} />
              </mesh>
            </group>
          ))}
          {Array.from({ length: 8 }).map((_, mi) => {
            const a = (mi / 8) * Math.PI * 2 + 0.2;
            const mx = Math.cos(a) * 118;
            const mz = Math.sin(a) * 118;
            return (
              <group key={mi} position={[mx, 0, mz]}>
                <mesh position={[0, 14, 0]}>
                  <coneGeometry args={[22, 28, 6]} />
                  <meshStandardMaterial color="#1e3a5f" roughness={0.9} flatShading />
                </mesh>
                <mesh position={[0, 22, 0]}>
                  <coneGeometry args={[9.5, 12, 6]} />
                  <meshStandardMaterial color="#f0f9ff" roughness={0.85} />
                </mesh>
              </group>
            );
          })}
          {/* Center Glacial Obelisk */}
          <group position={[0, 0, 0]}>
            <mesh position={[0, 5.8, 0]} castShadow>
              <coneGeometry args={[3.8, 11.8, 6]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.75} roughness={0.2} metalness={0.3} />
            </mesh>
            <mesh ref={starRef} position={[0, 12.8, 0]}>
              <octahedronGeometry args={[1.2, 0]} />
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={2.4} />
            </mesh>
            <pointLight position={[0, 11, 0]} color="#67e8f9" intensity={22} distance={34} />
          </group>
        </>
      ) : level.theme === 'candy' ? (
        /* LEVEL 3 MAP: Concentric Peppermint Ring Boulevards & Giant Lollipop Columns */
        <>
          {[30, 62].map((rad, ri) => (
            <mesh key={ri} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[rad - 4.5, rad + 4.5, 48]} />
              <meshStandardMaterial color={ri === 0 ? '#784862' : '#8a5571'} roughness={0.85} />
            </mesh>
          ))}
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[16, 36]} />
            <meshStandardMaterial color="#ccb3c2" roughness={0.75} />
          </mesh>
          {Array.from({ length: 6 }).map((_, ci) => {
            const a = (ci / 6) * Math.PI * 2;
            return (
              <group key={ci} position={[Math.cos(a) * 19, 0, Math.sin(a) * 19]}>
                <mesh position={[0, 3.5, 0]} castShadow>
                  <cylinderGeometry args={[0.45, 0.45, 7, 10]} />
                  <meshStandardMaterial color="#ebe4e8" roughness={0.5} />
                </mesh>
                <mesh position={[0, 7.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[2.1, 2.1, 0.65, 16]} />
                  <meshStandardMaterial color={ci % 2 === 0 ? '#a85464' : '#588299'} roughness={0.55} />
                </mesh>
              </group>
            );
          })}
          {/* Candy Plaza Soft Plum Star Tree */}
          <group position={[0, 0, 0]}>
            <mesh position={[0, 4.4, 0]} castShadow>
              <coneGeometry args={[4.4, 7.2, 10]} />
              <meshStandardMaterial color="#8c4b6a" roughness={0.75} />
            </mesh>
            <mesh position={[0, 8.2, 0]} castShadow>
              <coneGeometry args={[2.8, 5.2, 10]} />
              <meshStandardMaterial color="#a36281" roughness={0.75} />
            </mesh>
            <mesh ref={starRef} position={[0, 11.8, 0]}>
              <octahedronGeometry args={[1.15, 0]} />
              <meshStandardMaterial color="#e6c45c" emissive="#ba8c27" emissiveIntensity={1.1} />
            </mesh>
            <pointLight position={[0, 11, 0]} color="#c99bb3" intensity={14} distance={28} />
          </group>
        </>
      ) : level.theme === 'boss' ? (
        /* LEVEL 4 BOSS MAP: Volcanic Caldera, Soft Magma Moat Ring & Crumpit Spire */
        <>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[24, 30, 48]} />
            <meshBasicMaterial color="#b3653e" />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[54, 62, 48]} />
            <meshStandardMaterial color="#3f222c" roughness={0.9} />
          </mesh>
          {Array.from({ length: 10 }).map((_, si) => {
            const a = (si / 10) * Math.PI * 2;
            return (
              <mesh key={si} position={[Math.cos(a) * 86, 8, Math.sin(a) * 86]} rotation={[0, -a, 0]} castShadow>
                <coneGeometry args={[6.5, 18, 5]} />
                <meshStandardMaterial color="#18181b" roughness={0.85} flatShading />
              </mesh>
            );
          })}
          {/* Mount Crumpit Boss Spire */}
          <group position={[0, 0, 0]}>
            <mesh position={[0, 7.2, 0]} castShadow>
              <coneGeometry args={[10, 14.5, 7]} />
              <meshStandardMaterial color="#1e1b26" roughness={0.85} flatShading />
            </mesh>
            <mesh ref={starRef} position={[0, 15.6, 0]}>
              <octahedronGeometry args={[1.8, 0]} />
              <meshStandardMaterial color="#a3e635" emissive="#84cc16" emissiveIntensity={2.3} />
            </mesh>
            <pointLight position={[0, 13, 0]} color="#ef4444" intensity={26} distance={42} />
          </group>
        </>
      ) : (
        /* LEVEL 1 MAP: Classic Cross Streets, Circular Plaza & Grand Christmas Tree */
        <>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[10, 196]} />
            <meshStandardMaterial color={level.roadColor} roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[196, 10]} />
            <meshStandardMaterial color={level.roadColor} roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[14.5, 32]} />
            <meshStandardMaterial color={level.roadColor} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[14.1, 14.9, 32]} />
            <meshStandardMaterial color={level.accentColor} emissive={level.accentColor} emissiveIntensity={0.4} roughness={0.6} />
          </mesh>
          <group position={[0, 0, 0]}>
            <mesh position={[0, 1.3, 0]} castShadow>
              <cylinderGeometry args={[0.75, 1.0, 2.6, 10]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.9} />
            </mesh>
            <mesh position={[0, 4.2, 0]} castShadow>
              <coneGeometry args={[4.4, 5.2, 10]} />
              <meshStandardMaterial color={level.treeColor1} roughness={0.8} />
            </mesh>
            <mesh position={[0, 7.2, 0]} castShadow>
              <coneGeometry args={[3.3, 4.4, 10]} />
              <meshStandardMaterial color={level.treeColor2} roughness={0.8} />
            </mesh>
            <mesh position={[0, 9.8, 0]} castShadow>
              <coneGeometry args={[2.1, 3.6, 10]} />
              <meshStandardMaterial color="#258a54" roughness={0.8} />
            </mesh>
            <mesh ref={starRef} position={[0, 12.1, 0]}>
              <octahedronGeometry args={[0.95, 0]} />
              <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={2.2} />
            </mesh>
            <pointLight position={[0, 11.5, 0]} color={level.accentColor} intensity={18} distance={28} />
          </group>
        </>
      )}
    </group>
  );
}

function StreetLamps() {
  return (
    <group>
      {villageProps.lamps.map((lamp, idx) => (
        <group key={idx} position={[lamp.x, 0, lamp.z]} rotation={[0, lamp.yaw, 0]}>
          <mesh position={[0, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.18, 4.2, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 4.35, 0]}>
            <sphereGeometry args={[0.36, 10, 10]} />
            <meshStandardMaterial color="#fff3b0" emissive="#ffbe3b" emissiveIntensity={2.4} />
          </mesh>
          {/* Festive red ribbon bow on post */}
          <mesh position={[0, 3.3, 0]}>
            <torusGeometry args={[0.22, 0.06, 6, 12]} />
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CandyCaneDecor() {
  return (
    <group>
      {villageProps.props
        .filter((p) => p.kind === 'candyCane')
        .map((p, i) => (
          <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.yaw, 0]}>
            <mesh position={[0, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.16, 2.7, 8]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </mesh>
            {[0.4, 1.1, 1.8, 2.4].map((ry, j) => (
              <mesh key={j} position={[0, ry, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.28, 8]} />
                <meshStandardMaterial color="#ef4444" roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0.32, 2.65, 0]} rotation={[0, 0, Math.PI * 0.25]}>
              <torusGeometry args={[0.35, 0.15, 8, 12, Math.PI]} />
              <meshStandardMaterial color="#ef4444" roughness={0.5} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

export function World() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeUI(() => setTick((n) => n + 1)), []);
  const level = getActiveLevel();

  return (
    <>
      <color attach="background" args={[level.skyColor]} />
      <fog attach="fog" args={[level.fogColor, 95, 290]} />
      <NightLighting level={level} />
      <MoonAndSky level={level} />
      <Snowfall />

      {/* Snowy Village Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[WORLD.groundSize, WORLD.groundSize]} />
        <meshStandardMaterial color={level.groundColor} roughness={0.95} />
      </mesh>

      <TownSquare level={level} />
      <StreetLamps />
      <CandyCaneDecor />
      <ProceduralForest key={`forest-${level.id}`} trees={villageProps.trees} treeColor1={level.treeColor1} treeColor2={level.treeColor2} />

      {houses.map((h) => (
        <House key={`${level.id}-${h.id}`} h={h} />
      ))}

      <Suspense fallback={null}>
        <HeroVillageGlbProps />
      </Suspense>
    </>
  );
}
