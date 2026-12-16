import { WORLD } from '../config';
import type { SceneTheme } from './levels';

export type HouseStyle = 'cottage' | 'chalet' | 'gingerbread' | 'manor' | 'bakery';
export type RoofShape = 'pitched' | 'steep' | 'dome' | 'fortress';

export type HouseTarget = {
  id: number;
  style: HouseStyle;
  roofShape: RoofShape;
  x: number;
  z: number;
  yaw: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  roofY: number;
  chimneyLocal: [number, number, number];
  chimneyWorld: [number, number, number];
  deliveryRadius: number;
  wallColor: string;
  roofAccent: string;
  trimColor: string;
  delivered: boolean;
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
    cottage: { width: 8.6, depth: 7.4, wallH: 4.4, roofH: 3.4, wall: '#ad534b', accent: '#3d6952', trim: '#e6dfd1' },
    chalet: { width: 9.4, depth: 8.2, wallH: 5.0, roofH: 3.8, wall: '#c7b59b', accent: '#6d4d37', trim: '#a64d42' },
    gingerbread: { width: 8.2, depth: 7.8, wallH: 4.5, roofH: 3.6, wall: '#5b8f80', accent: '#ad5d6f', trim: '#e8dfd0' },
    manor: { width: 10.6, depth: 8.8, wallH: 6.2, roofH: 4.1, wall: '#556a87', accent: '#8c4141', trim: '#ded3bd' },
    bakery: { width: 8.8, depth: 7.6, wallH: 4.8, roofH: 3.9, wall: '#ba894e', accent: '#3b6650', trim: '#ebe3d5' },
  },
  alpine: {
    cottage: { width: 8.8, depth: 7.6, wallH: 5.4, roofH: 5.8, wall: '#6e503b', accent: '#356b6e', trim: '#d2e2eb' },
    chalet: { width: 9.6, depth: 8.6, wallH: 6.0, roofH: 6.2, wall: '#a89279', accent: '#3a5d7a', trim: '#92bdd4' },
    gingerbread: { width: 8.2, depth: 8.2, wallH: 5.2, roofH: 5.5, wall: '#3c526b', accent: '#4d829c', trim: '#dfe7ed' },
    manor: { width: 10.4, depth: 9.0, wallH: 6.8, roofH: 6.4, wall: '#425061', accent: '#3c7a78', trim: '#dbe6e4' },
    bakery: { width: 8.8, depth: 8.0, wallH: 5.5, roofH: 5.6, wall: '#825d40', accent: '#396b85', trim: '#d5e4eb' },
  },
  candy: {
    cottage: { width: 8.8, depth: 8.8, wallH: 4.8, roofH: 4.2, wall: '#a85d68', accent: '#b89b56', trim: '#ebe4e6' },
    chalet: { width: 9.2, depth: 9.2, wallH: 5.2, roofH: 4.5, wall: '#7c5d8a', accent: '#a86581', trim: '#e6dce0' },
    gingerbread: { width: 8.8, depth: 8.8, wallH: 5.0, roofH: 4.4, wall: '#a8744c', accent: '#a85978', trim: '#ebe4e6' },
    manor: { width: 10.0, depth: 10.0, wallH: 5.8, roofH: 4.8, wall: '#4d8580', accent: '#a65664', trim: '#e6dec5' },
    bakery: { width: 8.8, depth: 8.8, wallH: 5.0, roofH: 4.3, wall: '#9e5c78', accent: '#588299', trim: '#ebe5dc' },
  },
  boss: {
    cottage: { width: 9.2, depth: 9.2, wallH: 7.4, roofH: 2.2, wall: '#424c5c', accent: '#993d3d', trim: '#c79a48' },
    chalet: { width: 9.6, depth: 9.6, wallH: 7.8, roofH: 2.2, wall: '#4c4c54', accent: '#a35b36', trim: '#c9ad59' },
    gingerbread: { width: 9.0, depth: 9.0, wallH: 7.2, roofH: 2.2, wall: '#343e4f', accent: '#9e3b3b', trim: '#ba7e3a' },
    manor: { width: 10.2, depth: 10.2, wallH: 8.4, roofH: 2.4, wall: '#3c3c42', accent: '#873636', trim: '#c9ad59' },
    bakery: { width: 9.2, depth: 9.2, wallH: 7.6, roofH: 2.2, wall: '#505a69', accent: '#a66037', trim: '#cfc38c' },
  },
};

const STYLES: HouseStyle[] = ['cottage', 'chalet', 'gingerbread', 'manor', 'bakery'];

// Level 1: Classic Town Square + Cross Avenues
const VILLAGE_SLOTS: Array<{ x: number; z: number; yaw: number }> = [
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

// Level 2: Twin River Gorge West & East Alpine Banks
const ALPINE_SLOTS: Array<{ x: number; z: number; yaw: number }> = [
  { x: -32, z: -58, yaw: Math.PI * 0.5 },
  { x: -34, z: -28, yaw: Math.PI * 0.5 },
  { x: -32, z: 4, yaw: Math.PI * 0.5 },
  { x: -34, z: 36, yaw: Math.PI * 0.5 },
  { x: -66, z: -42, yaw: Math.PI * 0.35 },
  { x: -66, z: 18, yaw: Math.PI * 0.65 },
  { x: 32, z: -58, yaw: -Math.PI * 0.5 },
  { x: 34, z: -28, yaw: -Math.PI * 0.5 },
  { x: 32, z: 4, yaw: -Math.PI * 0.5 },
  { x: 34, z: 36, yaw: -Math.PI * 0.5 },
  { x: 66, z: -42, yaw: -Math.PI * 0.35 },
  { x: 66, z: 18, yaw: -Math.PI * 0.65 },
];

// Level 3: Twin Concentric Peppermint Rings & Diagonal Star Spokes
const CANDY_SLOTS: Array<{ x: number; z: number; yaw: number }> = Array.from({ length: 14 }, (_, i) => {
  const isInner = i < 6;
  const ringIdx = isInner ? i : i - 6;
  const ringCount = isInner ? 6 : 8;
  const r = isInner ? 30 : 62;
  const angle = (ringIdx / ringCount) * Math.PI * 2 + (isInner ? 0 : Math.PI / 8);
  const x = Math.cos(angle) * r;
  const z = Math.sin(angle) * r;
  return { x, z, yaw: Math.atan2(-x, -z) };
});

// Level 4: 8 Octagonal Fortress Watchtowers around Mount Crumpit Caldera
const BOSS_SLOTS: Array<{ x: number; z: number; yaw: number }> = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  const r = 58;
  const x = Math.cos(angle) * r;
  const z = Math.sin(angle) * r;
  return { x, z, yaw: Math.atan2(-x, -z) };
});

const ROOF_SHAPE_BY_THEME: Record<SceneTheme, RoofShape> = {
  village: 'pitched',
  alpine: 'steep',
  candy: 'dome',
  boss: 'fortress',
};

export function createHouses(count = WORLD.houseCount, theme: SceneTheme = 'village'): HouseTarget[] {
  const palette = THEME_PALETTES[theme];
  const pool =
    theme === 'alpine'
      ? ALPINE_SLOTS
      : theme === 'candy'
        ? CANDY_SLOTS
        : theme === 'boss'
          ? BOSS_SLOTS
          : VILLAGE_SLOTS;
  const slots = pool.slice(0, count);
  const roofShape = ROOF_SHAPE_BY_THEME[theme];

  return slots.map((slot, idx) => {
    const style = STYLES[idx % STYLES.length];
    const spec = palette[style];
    const cx = spec.width * 0.24 * (idx % 2 === 0 ? 1 : -1);
    const cz = -spec.depth * 0.12;
    const chimneyTopY = spec.wallH + spec.roofH * 0.95 + 1.1;
    const cos = Math.cos(slot.yaw);
    const sin = Math.sin(slot.yaw);
    const wx = slot.x + cx * cos + cz * sin;
    const wz = slot.z - cx * sin + cz * cos;
    return {
      id: idx,
      style,
      roofShape,
      x: slot.x,
      z: slot.z,
      yaw: slot.yaw,
      width: spec.width,
      depth: spec.depth,
      wallHeight: spec.wallH,
      roofHeight: spec.roofH,
      roofY: spec.wallH + (roofShape === 'fortress' ? 0.6 : spec.roofH * 0.65),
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
    if (Math.hypot(x, z) < (theme === 'boss' ? 26 : 15)) return true;
    if (theme === 'alpine' && Math.abs(x) < 16) return true; // Keep river gorge clear of trees
    if (theme === 'village' && (Math.abs(x) < 7 || Math.abs(z) < 7)) return true;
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
      if (nearRoadOrHouse(x, z, 11)) continue;
    }
    trees.push({
      x,
      z,
      scale: (theme === 'alpine' ? 1.25 : theme === 'boss' ? 0.9 : 1) * rand(0.85, 1.55),
      yaw: rand(0, Math.PI * 2),
      variant: (i % 3) as 0 | 1 | 2,
    });
  }

  if (theme === 'village') {
    for (const d of [-76, -52, -32, -14, 14, 32, 52, 76]) {
      lamps.push({ x: -6.2, z: d, yaw: Math.PI * 0.5 });
      lamps.push({ x: 6.2, z: d, yaw: -Math.PI * 0.5 });
      if (Math.abs(d) > 16) {
        lamps.push({ x: d, z: -6.2, yaw: 0 });
        lamps.push({ x: d, z: 6.2, yaw: Math.PI });
      }
    }
  } else if (theme === 'alpine') {
    for (const d of [-66, -42, -18, 18, 42, 66]) {
      lamps.push({ x: -15.5, z: d, yaw: Math.PI * 0.5 });
      lamps.push({ x: 15.5, z: d, yaw: -Math.PI * 0.5 });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      lamps.push({ x: Math.cos(a) * 44, z: Math.sin(a) * 44, yaw: -a });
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

  return { trees, lamps, props };
}

export function regenerateVillageProps(target: VillagePropsBundle, houses: HouseTarget[], theme: SceneTheme) {
  const next = createVillageProps(houses, theme);
  target.trees = next.trees;
  target.lamps = next.lamps;
  target.props = next.props;
}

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
