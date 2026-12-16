export type SceneTheme = 'village' | 'alpine' | 'candy' | 'boss';

export type LevelConfig = {
  id: number;
  theme: SceneTheme;
  nameKey: 'level1Name' | 'level2Name' | 'level3Name' | 'level4Name';
  descKey: 'level1Desc' | 'level2Desc' | 'level3Desc' | 'level4Desc';
  badge: string;
  houseCount: number;
  initialSeconds: number;
  deliveryBonusSeconds: number;
  grinchCount: number;
  grinchSpeed: number;
  grinchFireInterval: number;
  grinchShotSpeed: number;
  grinchDodgeChance: number;
  birdSpeedMult: number;
  birdSpawnMult: number;
  maxBirdsBonus: number;
  isBossLevel: boolean;
  bossHp: number;
  bossSpeed: number;
  bossFireInterval: number;
  clearCoinBonus: number;
  skyColor: string;
  fogColor: string;
  groundColor: string;
  roadColor: string;
  ambientColor: string;
  moonColor: string;
  moonGlowColor: string;
  treeColor1: string;
  treeColor2: string;
  accentColor: string;
};

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    theme: 'village',
    nameKey: 'level1Name',
    descKey: 'level1Desc',
    badge: 'L1',
    houseCount: 10,
    initialSeconds: 80,
    deliveryBonusSeconds: 4,
    grinchCount: 2,
    grinchSpeed: 9.8,
    grinchFireInterval: 3.1,
    grinchShotSpeed: 24,
    grinchDodgeChance: 0.15,
    birdSpeedMult: 0.9,
    birdSpawnMult: 1.0,
    maxBirdsBonus: 0,
    isBossLevel: false,
    bossHp: 0,
    bossSpeed: 0,
    bossFireInterval: 0,
    clearCoinBonus: 80,
    skyColor: '#08142b',
    fogColor: '#0a1833',
    groundColor: '#dce9f7',
    roadColor: '#3b475e',
    ambientColor: '#7ea8e8',
    moonColor: '#fff8de',
    moonGlowColor: '#b8d4ff',
    treeColor1: '#1f5c3a',
    treeColor2: '#276e47',
    accentColor: '#fbbf24',
  },
  {
    id: 2,
    theme: 'alpine',
    nameKey: 'level2Name',
    descKey: 'level2Desc',
    badge: 'L2',
    houseCount: 12,
    initialSeconds: 85,
    deliveryBonusSeconds: 4,
    grinchCount: 3,
    grinchSpeed: 12.6,
    grinchFireInterval: 2.55,
    grinchShotSpeed: 28,
    grinchDodgeChance: 0.35,
    birdSpeedMult: 1.15,
    birdSpawnMult: 0.85,
    maxBirdsBonus: 3,
    isBossLevel: false,
    bossHp: 0,
    bossSpeed: 0,
    bossFireInterval: 0,
    clearCoinBonus: 120,
    skyColor: '#041f24',
    fogColor: '#082c34',
    groundColor: '#c9e8f6',
    roadColor: '#2c4b5c',
    ambientColor: '#5eead4',
    moonColor: '#dcfce7',
    moonGlowColor: '#67e8f9',
    treeColor1: '#134e4a',
    treeColor2: '#0f766e',
    accentColor: '#38bdf8',
  },
  {
    id: 3,
    theme: 'candy',
    nameKey: 'level3Name',
    descKey: 'level3Desc',
    badge: 'L3',
    houseCount: 14,
    initialSeconds: 90,
    deliveryBonusSeconds: 4,
    grinchCount: 4,
    grinchSpeed: 14.8,
    grinchFireInterval: 2.1,
    grinchShotSpeed: 31,
    grinchDodgeChance: 0.55,
    birdSpeedMult: 1.32,
    birdSpawnMult: 0.72,
    maxBirdsBonus: 5,
    isBossLevel: false,
    bossHp: 0,
    bossSpeed: 0,
    bossFireInterval: 0,
    clearCoinBonus: 160,
    skyColor: '#1b092c',
    fogColor: '#2a1042',
    groundColor: '#f5dff5',
    roadColor: '#6b2d5c',
    ambientColor: '#f0abfc',
    moonColor: '#ffe4f2',
    moonGlowColor: '#f472b6',
    treeColor1: '#9d174d',
    treeColor2: '#be185d',
    accentColor: '#f472b6',
  },
  {
    id: 4,
    theme: 'boss',
    nameKey: 'level4Name',
    descKey: 'level4Desc',
    badge: 'BOSS',
    houseCount: 6,
    initialSeconds: 115,
    deliveryBonusSeconds: 5,
    grinchCount: 2,
    grinchSpeed: 15.2,
    grinchFireInterval: 2.35,
    grinchShotSpeed: 32,
    grinchDodgeChance: 0.65,
    birdSpeedMult: 1.35,
    birdSpawnMult: 0.72,
    maxBirdsBonus: 4,
    isBossLevel: true,
    bossHp: 12,
    bossSpeed: 16.5,
    bossFireInterval: 2.1,
    clearCoinBonus: 260,
    skyColor: '#190810',
    fogColor: '#2b0d17',
    groundColor: '#cbd5e1',
    roadColor: '#3a222c',
    ambientColor: '#fca5a5',
    moonColor: '#fde68a',
    moonGlowColor: '#f97316',
    treeColor1: '#334155',
    treeColor2: '#475569',
    accentColor: '#ef4444',
  },
];

export function getLevelConfig(levelId: number): LevelConfig {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}
