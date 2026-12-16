export type SceneTheme = 'village' | 'alpine' | 'candy' | 'boss';

export type VillainRoster = {
  grinch: number;
  scrooge: number;
  cookie: number;
};

export type LevelConfig = {
  id: number;
  theme: SceneTheme;
  nameKey: 'level1Name' | 'level2Name' | 'level3Name' | 'level4Name';
  descKey: 'level1Desc' | 'level2Desc' | 'level3Desc' | 'level4Desc';
  badge: string;
  houseCount: number;
  initialSeconds: number;
  deliveryBonusSeconds: number;
  villainRoster: VillainRoster;
  /** Total non-boss ground villains (Grinches + Scrooges + Cookie Monsters). */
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
    villainRoster: { grinch: 2, scrooge: 0, cookie: 0 },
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
    skyColor: '#111c33',
    fogColor: '#15233d',
    groundColor: '#cdd9e6',
    roadColor: '#475569',
    ambientColor: '#94b2d9',
    moonColor: '#f5efd8',
    moonGlowColor: '#a3bddb',
    treeColor1: '#2b5941',
    treeColor2: '#356b4e',
    accentColor: '#d4a359',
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
    villainRoster: { grinch: 3, scrooge: 1, cookie: 0 },
    grinchCount: 4,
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
    skyColor: '#0e222b',
    fogColor: '#142f3a',
    groundColor: '#c3d6e0',
    roadColor: '#2f6e8c',
    ambientColor: '#7cb5ba',
    moonColor: '#e2efe9',
    moonGlowColor: '#82b6bf',
    treeColor1: '#235252',
    treeColor2: '#2c6664',
    accentColor: '#67a9c4',
  },
  {
    id: 3,
    theme: 'candy',
    nameKey: 'level3Name',
    descKey: 'level3Desc',
    badge: 'L3',
    houseCount: 14,
    initialSeconds: 95,
    deliveryBonusSeconds: 4,
    villainRoster: { grinch: 4, scrooge: 1, cookie: 1 },
    grinchCount: 6,
    grinchSpeed: 14.8,
    grinchFireInterval: 2.15,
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
    skyColor: '#1e1629',
    fogColor: '#291f36',
    groundColor: '#ddd3de',
    roadColor: '#6e495d',
    ambientColor: '#bfa4c9',
    moonColor: '#f2e4ec',
    moonGlowColor: '#b88ca8',
    treeColor1: '#6b3b52',
    treeColor2: '#7d4660',
    accentColor: '#c988a5',
  },
  {
    id: 4,
    theme: 'boss',
    nameKey: 'level4Name',
    descKey: 'level4Desc',
    badge: 'BOSS',
    houseCount: 8,
    initialSeconds: 120,
    deliveryBonusSeconds: 5,
    villainRoster: { grinch: 5, scrooge: 2, cookie: 1 },
    grinchCount: 8,
    grinchSpeed: 15.8,
    grinchFireInterval: 2.0,
    grinchShotSpeed: 33,
    grinchDodgeChance: 0.68,
    birdSpeedMult: 1.38,
    birdSpawnMult: 0.7,
    maxBirdsBonus: 5,
    isBossLevel: true,
    bossHp: 14,
    bossSpeed: 17.0,
    bossFireInterval: 2.0,
    clearCoinBonus: 280,
    skyColor: '#1a151c',
    fogColor: '#271e26',
    groundColor: '#b5bec9',
    roadColor: '#45343c',
    ambientColor: '#b59a9a',
    moonColor: '#ede0c4',
    moonGlowColor: '#b5846e',
    treeColor1: '#3b4754',
    treeColor2: '#4d5b6b',
    accentColor: '#c96f55',
  },
];

export function getLevelConfig(levelId: number): LevelConfig {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}
