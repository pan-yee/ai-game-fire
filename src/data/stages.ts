import type { EnemyKind } from './enemies';

export type BiomeId = 'amethyst' | 'magma' | 'cryo';

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  biome: BiomeId;
  bgAsset: string;
  accentColor: string;
  ambientTint: string;
  totalWaves: number;
  isEndless?: boolean;
  hpScale: number;
  speedScale: number;
  spawnIntervalBase: number;
  waveDuration: number; // seconds per wave
  enemyPool: { kind: EnemyKind; weight: number }[];
  midBossWave: number;
  bossKind: EnemyKind;
  rewardCredits: number;
  rewardShards: number;
  energyCost: number;
  tacticalTip: string;
  enemyTags: string[];
}

export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: '第1关 · 紫晶裂谷前哨',
    subtitle: 'AMETHYST RIFT OUTPOST',
    biome: 'amethyst',
    bgAsset: './assets/art/bg_amethyst_canyon.webp',
    accentColor: '#c084fc',
    ambientTint: 'rgba(139, 92, 246, 0.08)',
    totalWaves: 10,
    hpScale: 1.0,
    speedScale: 1.0,
    spawnIntervalBase: 0.92,
    waveDuration: 15,
    enemyPool: [
      { kind: 'beetle', weight: 55 },
      { kind: 'aegis', weight: 23 },
      { kind: 'mantis', weight: 22 }
    ],
    midBossWave: 5,
    bossKind: 'boss_broodlord',
    rewardCredits: 220,
    rewardShards: 4,
    energyCost: 5,
    tacticalTip: '推荐组合：脉冲分裂弹 + 等离子熔核炮，快速清扫虫群并击穿重盾壳虫',
    enemyTags: ['晶壳甲虫', '重盾壳虫', '酸液飞螳']
  },
  {
    id: 2,
    name: '第2关 · 熔核星环栈桥',
    subtitle: 'MAGMA CORE VIADUCT',
    biome: 'magma',
    bgAsset: './assets/art/bg_magma_viaduct.webp',
    accentColor: '#fb923c',
    ambientTint: 'rgba(249, 115, 22, 0.08)',
    totalWaves: 12,
    hpScale: 1.48,
    speedScale: 1.06,
    spawnIntervalBase: 0.84,
    waveDuration: 15,
    enemyPool: [
      { kind: 'beetle', weight: 38 },
      { kind: 'aegis', weight: 26 },
      { kind: 'charger', weight: 22 },
      { kind: 'spore', weight: 14 }
    ],
    midBossWave: 6,
    bossKind: 'boss_leviathan',
    rewardCredits: 320,
    rewardShards: 6,
    energyCost: 5,
    tacticalTip: '裂隙狂袭虫冲锋极快！优先点出液氮霜冻力场与破阵钻机控场',
    enemyTags: ['裂隙狂袭虫', '重盾壳虫', '脉冲孢子囊']
  },
  {
    id: 3,
    name: '第3关 · 冰渊晶脉要塞',
    subtitle: 'CRYO VEIN FORTRESS',
    biome: 'cryo',
    bgAsset: './assets/art/bg_cryo_fortress.webp',
    accentColor: '#38bdf8',
    ambientTint: 'rgba(56, 189, 248, 0.08)',
    totalWaves: 12,
    hpScale: 2.05,
    speedScale: 1.1,
    spawnIntervalBase: 0.78,
    waveDuration: 15,
    enemyPool: [
      { kind: 'mantis', weight: 36 },
      { kind: 'beetle', weight: 28 },
      { kind: 'charger', weight: 22 },
      { kind: 'aegis', weight: 14 }
    ],
    midBossWave: 6,
    bossKind: 'boss_matriarch',
    rewardCredits: 450,
    rewardShards: 8,
    energyCost: 5,
    tacticalTip: '本关空中飞螳与浮空Boss居多，强烈建议主升超导脉冲电弧与战术浮游翼炮',
    enemyTags: ['酸液飞螳', '裂隙狂袭虫', '浮空虫后']
  },
  {
    id: 4,
    name: '第4关 · 幽绿酸雾虫道',
    subtitle: 'VENOM SPORE TRENCH',
    biome: 'amethyst',
    bgAsset: './assets/art/bg_amethyst_canyon.webp',
    accentColor: '#84cc16',
    ambientTint: 'rgba(132, 204, 22, 0.09)',
    totalWaves: 14,
    hpScale: 2.75,
    speedScale: 1.14,
    spawnIntervalBase: 0.72,
    waveDuration: 15,
    enemyPool: [
      { kind: 'spore', weight: 26 },
      { kind: 'mantis', weight: 24 },
      { kind: 'aegis', weight: 22 },
      { kind: 'charger', weight: 18 },
      { kind: 'beetle', weight: 10 }
    ],
    midBossWave: 7,
    bossKind: 'boss_overlord',
    rewardCredits: 600,
    rewardShards: 11,
    energyCost: 5,
    tacticalTip: '孢子囊密集分裂！用熔核焦土 + 量子分裂弹构建全屏持续AOE火力网',
    enemyTags: ['脉冲孢子囊', '重盾壳虫', '酸液飞螳']
  },
  {
    id: 5,
    name: '第5关 · 虚空星核母巢',
    subtitle: 'VOID HIVE CORE',
    biome: 'magma',
    bgAsset: './assets/art/bg_magma_viaduct.webp',
    accentColor: '#e879f9',
    ambientTint: 'rgba(217, 70, 239, 0.1)',
    totalWaves: 15,
    hpScale: 3.6,
    speedScale: 1.18,
    spawnIntervalBase: 0.66,
    waveDuration: 15,
    enemyPool: [
      { kind: 'aegis', weight: 24 },
      { kind: 'mantis', weight: 24 },
      { kind: 'charger', weight: 22 },
      { kind: 'spore', weight: 20 },
      { kind: 'beetle', weight: 10 }
    ],
    midBossWave: 8,
    bossKind: 'boss_emperor',
    rewardCredits: 900,
    rewardShards: 18,
    energyCost: 5,
    tacticalTip: '最终战役！提前洗练高阶机甲芯片，并在虫皇降临时启动轨道星核歼灭炮',
    enemyTags: ['全系异星虫潮', '双精英护卫', '虚空虫皇']
  },
  {
    id: 6,
    name: '无尽星渊 · 极限挑战',
    subtitle: 'ENDLESS ABYSS PROTOCOL',
    biome: 'cryo',
    bgAsset: './assets/art/bg_cryo_fortress.webp',
    accentColor: '#fbbf24',
    ambientTint: 'rgba(251, 191, 36, 0.06)',
    totalWaves: 999,
    isEndless: true,
    hpScale: 1.35,
    speedScale: 1.05,
    spawnIntervalBase: 0.82,
    waveDuration: 16,
    enemyPool: [
      { kind: 'beetle', weight: 26 },
      { kind: 'aegis', weight: 22 },
      { kind: 'mantis', weight: 22 },
      { kind: 'charger', weight: 16 },
      { kind: 'spore', weight: 14 }
    ],
    midBossWave: 5,
    bossKind: 'boss_emperor',
    rewardCredits: 180,
    rewardShards: 5,
    energyCost: 0,
    tacticalTip: '每5波降临一名星渊领主，检验终极弹幕构筑上限，免费无限刷资源！',
    enemyTags: ['无尽波次', '每5波领主', '免能源刷榜']
  }
];

export function getStageById(id: number): StageConfig {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
