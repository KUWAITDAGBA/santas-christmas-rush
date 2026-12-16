export type SleighId = 'classic' | 'frostblade' | 'golden' | 'rocket';
export type OutfitId = 'crimson' | 'arctic' | 'emerald' | 'royal';
export type RockId = 'cobble' | 'frost' | 'peppermint' | 'meteor';

export type SleighUpgrade = {
  id: SleighId;
  nameKey: 'sleighClassic' | 'sleighFrostblade' | 'sleighGolden' | 'sleighRocket';
  perkKey: 'sleighClassicPerk' | 'sleighFrostbladePerk' | 'sleighGoldenPerk' | 'sleighRocketPerk';
  cost: number;
  hullColor: string;
  backColor: string;
  trimColor: string;
  runnerColor: string;
  lanternColor: string;
  trailColor: string;
  hasTwinThrusters: boolean;
  speedMult: number;
  boostMaxMult: number;
  maxHealth: number;
  maxPresents: number;
  turnMult: number;
};

export type OutfitUpgrade = {
  id: OutfitId;
  nameKey: 'outfitCrimson' | 'outfitArctic' | 'outfitEmerald' | 'outfitRoyal';
  perkKey: 'outfitCrimsonPerk' | 'outfitArcticPerk' | 'outfitEmeraldPerk' | 'outfitRoyalPerk';
  cost: number;
  coatColor: string;
  trimColor: string;
  beltColor: string;
  buckleColor: string;
  hatColor: string;
  invulnBonus: number;
  replenishMult: number;
  deliveryRadiusMult: number;
  scoreMult: number;
  bonusSecondsExtra: number;
  hpRegenPerSec: number;
};

export type RockUpgrade = {
  id: RockId;
  nameKey: 'rockCobble' | 'rockFrost' | 'rockPeppermint' | 'rockMeteor';
  perkKey: 'rockCobblePerk' | 'rockFrostPerk' | 'rockPeppermintPerk' | 'rockMeteorPerk';
  cost: number;
  color: string;
  emissive: string;
  scale: number;
  damage: number;
  cooldownMult: number;
  splashRadius: number;
  stunExtraSeconds: number;
  hitRadiusMult: number;
};

export const SLEIGH_UPGRADES: SleighUpgrade[] = [
  {
    id: 'classic',
    nameKey: 'sleighClassic',
    perkKey: 'sleighClassicPerk',
    cost: 0,
    hullColor: '#c9232b',
    backColor: '#a81920',
    trimColor: '#ffd700',
    runnerColor: '#fbbf24',
    lanternColor: '#ffd166',
    trailColor: '#fde047',
    hasTwinThrusters: false,
    speedMult: 1,
    boostMaxMult: 1,
    maxHealth: 100,
    maxPresents: 6,
    turnMult: 1,
  },
  {
    id: 'frostblade',
    nameKey: 'sleighFrostblade',
    perkKey: 'sleighFrostbladePerk',
    cost: 90,
    hullColor: '#0284c7',
    backColor: '#0369a1',
    trimColor: '#e0f2fe',
    runnerColor: '#67e8f9',
    lanternColor: '#38bdf8',
    trailColor: '#67e8f9',
    hasTwinThrusters: false,
    speedMult: 1.22,
    boostMaxMult: 1.35,
    maxHealth: 115,
    maxPresents: 6,
    turnMult: 1.12,
  },
  {
    id: 'golden',
    nameKey: 'sleighGolden',
    perkKey: 'sleighGoldenPerk',
    cost: 160,
    hullColor: '#d97706',
    backColor: '#b45309',
    trimColor: '#fef08a',
    runnerColor: '#fde047',
    lanternColor: '#fef9c3',
    trailColor: '#fbbf24',
    hasTwinThrusters: false,
    speedMult: 1.15,
    boostMaxMult: 1.25,
    maxHealth: 135,
    maxPresents: 8,
    turnMult: 1.08,
  },
  {
    id: 'rocket',
    nameKey: 'sleighRocket',
    perkKey: 'sleighRocketPerk',
    cost: 240,
    hullColor: '#991b1b',
    backColor: '#7f1d1d',
    trimColor: '#38bdf8',
    runnerColor: '#facc15',
    lanternColor: '#f472b6',
    trailColor: '#38bdf8',
    hasTwinThrusters: true,
    speedMult: 1.35,
    boostMaxMult: 1.5,
    maxHealth: 150,
    maxPresents: 8,
    turnMult: 1.22,
  },
];

export const OUTFIT_UPGRADES: OutfitUpgrade[] = [
  {
    id: 'crimson',
    nameKey: 'outfitCrimson',
    perkKey: 'outfitCrimsonPerk',
    cost: 0,
    coatColor: '#dc2626',
    trimColor: '#f8fafc',
    beltColor: '#1e1b18',
    buckleColor: '#fbbf24',
    hatColor: '#dc2626',
    invulnBonus: 0,
    replenishMult: 1,
    deliveryRadiusMult: 1,
    scoreMult: 1,
    bonusSecondsExtra: 0,
    hpRegenPerSec: 0,
  },
  {
    id: 'arctic',
    nameKey: 'outfitArctic',
    perkKey: 'outfitArcticPerk',
    cost: 80,
    coatColor: '#2563eb',
    trimColor: '#e0f2fe',
    beltColor: '#0f172a',
    buckleColor: '#67e8f9',
    hatColor: '#1d4ed8',
    invulnBonus: 0.45,
    replenishMult: 1.35,
    deliveryRadiusMult: 1.08,
    scoreMult: 1.1,
    bonusSecondsExtra: 0,
    hpRegenPerSec: 0,
  },
  {
    id: 'emerald',
    nameKey: 'outfitEmerald',
    perkKey: 'outfitEmeraldPerk',
    cost: 140,
    coatColor: '#15803d',
    trimColor: '#fef9c3',
    beltColor: '#78350f',
    buckleColor: '#facc15',
    hatColor: '#166534',
    invulnBonus: 0.25,
    replenishMult: 1.2,
    deliveryRadiusMult: 1.25,
    scoreMult: 1.25,
    bonusSecondsExtra: 1,
    hpRegenPerSec: 0,
  },
  {
    id: 'royal',
    nameKey: 'outfitRoyal',
    perkKey: 'outfitRoyalPerk',
    cost: 220,
    coatColor: '#7c2d12',
    trimColor: '#fde047',
    beltColor: '#fbbf24',
    buckleColor: '#ffffff',
    hatColor: '#b91c1c',
    invulnBonus: 0.5,
    replenishMult: 1.45,
    deliveryRadiusMult: 1.3,
    scoreMult: 1.45,
    bonusSecondsExtra: 2,
    hpRegenPerSec: 1.2,
  },
];

export const ROCK_UPGRADES: RockUpgrade[] = [
  {
    id: 'cobble',
    nameKey: 'rockCobble',
    perkKey: 'rockCobblePerk',
    cost: 0,
    color: '#94a3b8',
    emissive: '#000000',
    scale: 1,
    damage: 1,
    cooldownMult: 1,
    splashRadius: 0,
    stunExtraSeconds: 0,
    hitRadiusMult: 1,
  },
  {
    id: 'frost',
    nameKey: 'rockFrost',
    perkKey: 'rockFrostPerk',
    cost: 85,
    color: '#67e8f9',
    emissive: '#0891b2',
    scale: 1.18,
    damage: 2,
    cooldownMult: 0.72,
    splashRadius: 0,
    stunExtraSeconds: 0,
    hitRadiusMult: 1.18,
  },
  {
    id: 'peppermint',
    nameKey: 'rockPeppermint',
    perkKey: 'rockPeppermintPerk',
    cost: 150,
    color: '#fb7185',
    emissive: '#e11d48',
    scale: 1.3,
    damage: 2,
    cooldownMult: 0.8,
    splashRadius: 9,
    stunExtraSeconds: 5,
    hitRadiusMult: 1.28,
  },
  {
    id: 'meteor',
    nameKey: 'rockMeteor',
    perkKey: 'rockMeteorPerk',
    cost: 230,
    color: '#fde047',
    emissive: '#f59e0b',
    scale: 1.45,
    damage: 3,
    cooldownMult: 0.56,
    splashRadius: 12,
    stunExtraSeconds: 10,
    hitRadiusMult: 1.42,
  },
];

export function getSleighUpgrade(id: SleighId): SleighUpgrade {
  return SLEIGH_UPGRADES.find((s) => s.id === id) ?? SLEIGH_UPGRADES[0];
}

export function getOutfitUpgrade(id: OutfitId): OutfitUpgrade {
  return OUTFIT_UPGRADES.find((o) => o.id === id) ?? OUTFIT_UPGRADES[0];
}

export function getRockUpgrade(id: RockId): RockUpgrade {
  return ROCK_UPGRADES.find((r) => r.id === id) ?? ROCK_UPGRADES[0];
}

export type PlayerLoadout = {
  coins: number;
  selectedLevel: number;
  highestUnlockedLevel: number;
  unlockedSleighs: SleighId[];
  unlockedOutfits: OutfitId[];
  unlockedRocks: RockId[];
  equippedSleigh: SleighId;
  equippedOutfit: OutfitId;
  equippedRock: RockId;
  completedLevels: number[];
};
