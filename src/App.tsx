import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { CAMERA, PHYSICS_DEMO } from './config';
import { bindKeyboard } from './game/input';
import { settings, subscribeSettings } from './game/settings';
import { ChaseCamera } from './components/r3f/ChaseCamera';
import { Grinch } from './components/r3f/Grinch';
import { Pickups } from './components/r3f/Pickups';
import { PresentsAndEffects } from './components/r3f/Presents';
import { SantaSleigh } from './components/r3f/SantaSleigh';
import { World } from './components/r3f/World';
import { Hud } from './components/ui/Hud';
import { LoadingSplash } from './components/ui/LoadingSplash';
import { GameMenus } from './components/ui/Menus';
import { MobileControls, useIsTouch } from './components/ui/MobileControls';
import { LazyPhysics } from './physics/LazyPhysics';

export default function App() {
  const physics = PHYSICS_DEMO || new URLSearchParams(window.location.search).get('physics') === '1';
  const touch = useIsTouch();
  const [, setSettingsTick] = useState(0);

  useEffect(bindKeyboard, []);
  useEffect(() => subscribeSettings(() => setSettingsTick((n) => n + 1)), []);

  const maxDpr =
    (settings.graphicsQuality === 'low' ? 1 : settings.graphicsQuality === 'medium' ? 1.5 : 2) *
    settings.resolutionScale;
  const clampedDpr = Math.max(0.75, Math.min(2.25, maxDpr));

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a162e]">
      <Canvas
        shadows={settings.graphicsQuality !== 'low'}
        dpr={[Math.min(1, clampedDpr), clampedDpr]}
        camera={{ fov: CAMERA.fov, near: 0.5, far: CAMERA.far, position: [0, 26, 60] }}
      >
        <World />
        <SantaSleigh />
        <Grinch />
        <Pickups />
        <PresentsAndEffects />
        <ChaseCamera />
        {physics && <LazyPhysics />}
      </Canvas>
      <Hud touch={touch} />
      <MobileControls touch={touch} />
      <GameMenus />
      <LoadingSplash />
    </div>
  );
}
