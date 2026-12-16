import { WORLD } from '../config';
import type { SceneTheme } from './levels';

export type HouseStyle = 'cottage' | 'chalet' | 'gingerbread' | 'manor' | 'bakery';

export type HouseTarget = {
  id: number;
  style: HouseStyle;
  x: number;
  z: number;
  yaw: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  /** World Y height of the rooftop drop target. */
  roofY: number;
  /** Local chimney offset relative to house center. */
  chimneyLocal: [number, number, number];
  /** World chimney top position for smoke and target marker. */
  chimneyWorld: [number, number, number];
  deliveryRadius: number;
  wallColor: string;
  roofAccent: string;
  trimColor: string;
  delivered: boolean;
  /** Timestamp/animation progress (0..1) when delivered. */
  deliverPop: number;
};

export type TreeProp = {
  x: number;
  z: number;
  scale: number;
  yaw: number;
  variant: 0 | 1 | 2;
};

export type StreetLamp = {
  x: number;
  z: number;
  yaw: number;
};

export type VillageProp = {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  kind: 'snowman' | 'candyCane';
};

export type VillagePropsBundle = {
  trees: TreeProp[];
  lamps: StreetLamp[];
  props: VillageProp[];
};

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return (lo = 0, hi = 1) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return lo + (s / 4294967296) * (hi - lo);
  };
}

const THEME_PALETTES: Record<
  SceneTheme,
  Record<HouseStyle, { width: number; depth: number; wallH: number; roofH: number; wall: string; accent: string; trim: string }>
> = {
  village: {
    cottage: { width: 8.6, depth: 7.4, wallH: 4.4, roofH: 3.4, wall: '#d9483b', accent: '#2f6f4e', trim: '#fff7e8' },
    chalet: { width: 9.4, depth: 8.2, wallH: 5.0, roofH: 3.8, wall: '#e8cfa9', accent: '#6d4428', trim: '#c93b2b' },
    gingerbread: { width: 8.2, depth: 7.8, wallH: 4.5, roofH: 3.6, wall: '#55b89a', accent: '#e05776', trim: '#fff3d6' },
    manor: { width: 10.6, depth: 8.8, wallH: 6.2, roofH: 4.1, wall: '#4f6d9a', accent: '#a83434', trim: '#f4e6c8' },
    bakery: { width: 8.8, depth: 7.6, wallH: 4.8, roofH: 3.9, wall: '#e39e46', accent: '#2f6d4f', trim: '#fff5e0' },
  },
  alpine: {
    cottage: { width: 8.8, depth: 7.6, wallH: 4.8, roofH: 4.2, wall: '#7c5338', accent: '#0f766e', trim: '#e0f2fe' },
    chalet: { width: 9.8, depth: 8.4, wallH: 5.4, roofH: 4.5, wall: '#d6bfa3', accent: '#1e3a5f', trim: '#38bdf8' },
    gingerbread: { width: 8.4, depth: 7.8, wallH: 4.6, roofH: 3.9, wall: '#0284c7', accent: '#f8fafc', trim: '#bae6fd' },
    manor: { width: 10.8, depth: 8.8, wallH: 6.4, roofH: 4.6, wall: '#334155', accent: '#14b8a6', trim: '#f0fdfa' },
    bakery: { width: 8.8, depth: 7.6, wallH: 5.0, roofH: 4.1, wall: '#b47b48', accent: '#0369a1', trim: '#fef9c3' },
  },
  candy: {
    cottage: { width: 8.6, depth: 7.4, wallH: 4.6, roofH: 3.8, wall: '#f43f5e', accent: '#fde047', trim: '#ffffff' },
    chalet: { width: 9.4, depth: 8.2, wallH: 5.1, roofH: 4.0, wall: '#c084fc', accent: '#ec4899', trim: '#fff1f2' },
    gingerbread: { width: 8.8, depth: 8.0, wallH: 4.8, roofH: 3.9, wall: '#d97706', accent: '#f472b6', trim: '#ffffff' },
    manor: { width: 10.4, depth: 8.8, wallH: 6.0, roofH: 4.2, wall: '#2dd4bf', accent: '#f43f5e', trim: '#fef08a' },
    bakery: { width: 8.8, depth: 7.6, wallH: 4.9, roofH: 3.9, wall: '#fb7185', accent: '#38bdf8', trim: '#fffbeb' },
  },
  boss: {
    cottage: { width: 9.0, depth: 8.0, wallH: 5.2, roofH: 3.8, wall: '#334155', accent: '#dc2626', trim: '#fbbf24' },
    chalet: { width: 9.4, depth: 8.2, wallH: 5.4, roofH: 4.0, wall: '#475569', accent: '#ea580c', trim: '#fde047' },
    gingerbread: { width: 8.8, depth: 8.0, wallH: 5.0, roofH: 3.8, wall: '#1e293b', accent: '#f59e0b', trim: '#ef4444' },
    manor: { width: 10.2, depth: 8.6, wallH: 6.0, roofH: 4.2, wall: '#27272a', accent: '#b91c1c', trim: '#fde047' },
    bakery: { width: 9.0, depth: 7.8, wallH: 5.2, roofH: 3.9, wall: '#3f3f46', accent: '#f97316', trim: '#fef08a' },
  },
};

const STYLES: HouseStyle[] = ['cottage', 'chalet', 'gingerbread', 'manor', 'bakery'];

const HOUSE_SLOTS: Array<{ x: number; z: number; yaw: number }> = [
  { x: -24, z: -22, yaw: Math.PI * 0.25 },
  { x: 24, z: -22, yaw: -Math.PI * 0.25 },
  { x: -25, z: 22, yaw: Math.PI * 0.75 },
  { x: 25, z: 22, yaw: -Math.PI * 0.75 },
  { x: -19, z: -54, yaw: Math.PI * 0.5 },
  { x: 20, z: -56, yaw: -Math.PI * 0.5 },
  { x: -46, z: -68, yaw: Math.PI * 0.12 },
  { x: 46, z: -68, yaw: -Math.PI * 0.12 },
  { x: -58, z: -18, yaw: Math.PI * 0.1 },
  { x: -60, z: 20, yaw: Math.PI * 0.9 },
  { x: 58, z: -18, yaw: -Math.PI * 0.1 },
  { x: 60, z: 20, yaw: -Math.PI * 0.9 },
  { x: -24, z: 54, yaw: Math.PI * 0.45 },
  { x: 24, z: 54, yaw: -Math.PI * 0.45 },
  { x: -56, z: 62, yaw: Math.PI * 0.2 },
  { x: 56, z: 62, yaw: -Math.PI * 0.2 },
];

const BOSS_RING_SLOTS: Array<{ x: number; z: number; yaw: number }> = [
  { x: 0, z: -56, yaw: 0 },
  { x: 50, z: -28, yaw: -Math.PI * 0.33 },
  { x: 50, z: 28, yaw: -Math.PI * 0.67 },
  { x: 0, z: 56, yaw: Math.PI },
  { x: -50, z: 28, yaw: Math.PI * 0.67 },
  { x: -50, z: -28, yaw: Math.PI * 0.33 },
];

export function createHouses(count = WORLD.houseCount, theme: SceneTheme = 'village'): HouseTarget[] {
  const palette = THEME_PALETTES[theme];
  const slots = theme === 'boss' ? BOSS_RING_SLOTS.slice(0, count) : HOUSE_SLOTS.slice(0, count);
  const alpineShift = theme === 'alpine' ? 1.06 : 1;

  return slots.map((slot, idx) => {
    const style = STYLES[idx % STYLES.length];
    const spec = palette[style];
    const cx = spec.width * 0.24 * (idx % 2 === 0 ? 1 : -1);
    const cz = -spec.depth * 0.12;
    const x = slot.x * alpineShift;
    const z = slot.z * alpineShift;
    const chimneyTopY = spec.wallH + spec.roofH * 0.95 + 1.1;
    const cos = Math.cos(slot.yaw);
    const sin = Math.sin(slot.yaw);
    const wx = x + cx * cos + cz * sin;
    const wz = z - cx * sin + cz * cos;
    return {
      id: idx,
      style,
      x,
      z,
      yaw: slot.yaw,
      width: spec.width,
      depth: spec.depth,
      wallHeight: spec.wallH,
      roofHeight: spec.roofH,
      roofY: spec.wallH + spec.roofH * 0.65,
      chimneyLocal: [cx, chimneyTopY, cz],
      chimneyWorld: [wx, chimneyTopY, wz],
      deliveryRadius: theme === 'boss' ? 8.8 : 7.8,
      wallColor: spec.wall,
      roofAccent: spec.accent,
      trimColor: spec.trim,
      delivered: false,
      deliverPop: 0,
    };
  });
}

export function loadLevelHouses(target: HouseTarget[], count: number, theme: SceneTheme) {
  const next = createHouses(count, theme);
  target.length = 0;
  target.push(...next);
}

export function resetHouses(houses: HouseTarget[]) {
  for (const h of houses) {
    h.delivered = false;
    h.deliverPop = 0;
  }
}

export function createVillageProps(houses: HouseTarget[], theme: SceneTheme = 'village'): VillagePropsBundle {
  const seedShift = theme === 'alpine' ? 101 : theme === 'candy' ? 202 : theme === 'boss' ? 303 : 0;
  const rand = seededRandom(WORLD.seed + seedShift);
  const trees: TreeProp[] = [];
  const props: VillageProp[] = [];
  const lamps: StreetLamp[] = [];

  const nearRoadOrHouse = (x: number, z: number, minHouseDist: number) => {
    if (Math.hypot(x, z) < (theme === 'boss' ? 22 : 12)) return true;
    if (Math.abs(x) < 6.5 || Math.abs(z) < 6.5) return true;
    for (const h of houses) {
      if (Math.hypot(x - h.x, z - h.z) < minHouseDist) return true;
    }
    return false;
  };

  for (let i = 0; i < 150; i++) {
    const isRing = i < 95;
    let x: number;
    let z: number;
    if (isRing) {
      const angle = (i / 95) * Math.PI * 2 + rand(-0.04, 0.04);
      const radius = rand(88, 145);
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
    } else {
      x = rand(-84, 84);
      z = rand(-84, 84);
      if (nearRoadOrHouse(x, z, 10)) continue;
    }
    trees.push({
      x,
      z,
      scale: (theme === 'alpine' ? 1.15 : 1) * rand(0.85, 1.55),
      yaw: rand(0, Math.PI * 2),
      variant: (i % 3) as 0 | 1 | 2,
    });
  }

  const lampOffsets = [-76, -52, -32, -14, 14, 32, 52, 76];
  for (const d of lampOffsets) {
    lamps.push({ x: -6.2, z: d, yaw: Math.PI * 0.5 });
    lamps.push({ x: 6.2, z: d, yaw: -Math.PI * 0.5 });
    if (Math.abs(d) > 16) {
      lamps.push({ x: d, z: -6.2, yaw: 0 });
      lamps.push({ x: d, z: 6.2, yaw: Math.PI });
    }
  }

  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    const side = i % 2 === 0 ? 1 : -1;
    props.push({
      x: h.x + side * (h.width * 0.68),
      z: h.z + (i % 3 === 0 ? -4.5 : 4.5),
      yaw: h.yaw,
      scale: theme === 'candy' ? 1.25 : 1,
      kind: theme === 'candy' ? 'candyCane' : i % 2 === 0 ? 'snowman' : 'candyCane',
    });
  }

  for (const [sx, sz] of [
    [-9.5, -9.5],
    [9.5, -9.5],
    [-9.5, 9.5],
    [9.5, 9.5],
  ]) {
    props.push({
      x: sx,
      z: sz,
      yaw: Math.atan2(-sx, -sz),
      scale: 1.15,
      kind: theme === 'candy' ? 'candyCane' : 'snowman',
    });
  }

  return { trees, lamps, props };
}

export function regenerateVillageProps(target: VillagePropsBundle, houses: HouseTarget[], theme: SceneTheme) {
  const next = createVillageProps(houses, theme);
  target.trees = next.trees;
  target.lamps = next.lamps;
  target.props = next.props;
}

/** Returns the highest rooftop obstacle height directly beneath (x, z), or 0 if clear. */
export function rooftopClearanceAt(x: number, z: number, houses: HouseTarget[]): number {
  let maxY = 0;
  for (const h of houses) {
    const halfW = h.width * 0.62;
    const halfD = h.depth * 0.62;
    if (Math.abs(x - h.x) <= halfW && Math.abs(z - h.z) <= halfD) {
      const top = h.wallHeight + h.roofHeight + 1.0;
      if (top > maxY) maxY = top;
    }
  }
  return maxY;
}
