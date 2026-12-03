/**
 * 100% Original Commercially Compliant Alien Xeno Enemy & Boss Definitions.
 * Zero zombies, zero gore — crisp sci-fi bioluminescent insectoids & crystalline titans.
 */

export type EnemyKind =
  | 'beetle'
  | 'aegis'
  | 'mantis'
  | 'charger'
  | 'spore'
  | 'boss_broodlord'
  | 'boss_leviathan'
  | 'boss_matriarch'
  | 'boss_overlord'
  | 'boss_emperor';

export interface EnemyArchetype {
  kind: EnemyKind;
  name: string;
  title: string;
  baseHp: number;
  speed: number; // px/sec in logical 540x960 space
  radius: number;
  wallDmg: number;
  xp: number;
  credits: number;
  flying: boolean;
  isBoss: boolean;
  kineticResist: number; // 0..0.6 damage reduction against physical Pulse/Driller
  elementWeakness?: 'magma' | 'cryo' | 'ion';
  accentColor: string;
  traitText: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetype> = {
  beetle: {
    kind: 'beetle',
    name: '晶壳甲虫',
    title: '异星前锋',
    baseHp: 82,
    speed: 48,
    radius: 19,
    wallDmg: 22,
    xp: 9,
    credits: 3,
    flying: false,
    isBoss: false,
    kineticResist: 0,
    accentColor: '#38bdf8',
    traitText: '高密度地面集群，适合分裂弹与熔核炮清场'
  },
  aegis: {
    kind: 'aegis',
    name: '重盾壳虫',
    title: '晶甲盾卫',
    baseHp: 215,
    speed: 31,
    radius: 25,
    wallDmg: 40,
    xp: 17,
    credits: 6,
    flying: false,
    isBoss: false,
    kineticResist: 0.42,
    elementWeakness: 'magma',
    accentColor: '#818cf8',
    traitText: '正面抗脉冲弹42%，弱熔核灼烧与电弧穿刺'
  },
  mantis: {
    kind: 'mantis',
    name: '酸液飞螳',
    title: '低空翼虫',
    baseHp: 74,
    speed: 74,
    radius: 19,
    wallDmg: 26,
    xp: 12,
    credits: 5,
    flying: true,
    isBoss: false,
    kineticResist: 0,
    elementWeakness: 'ion',
    accentColor: '#34d399',
    traitText: '高速低空飞行，免疫地面破阵钻机，弱电弧与翼炮'
  },
  charger: {
    kind: 'charger',
    name: '裂隙狂袭虫',
    title: '高速突击',
    baseHp: 118,
    speed: 86,
    radius: 21,
    wallDmg: 48,
    xp: 16,
    credits: 6,
    flying: false,
    isBoss: false,
    kineticResist: 0.1,
    elementWeakness: 'cryo',
    accentColor: '#fb923c',
    traitText: '极速冲锋撕裂防线，弱液氮霜冻减速与钻机击退'
  },
  spore: {
    kind: 'spore',
    name: '脉冲孢子囊',
    title: '高能分裂体',
    baseHp: 165,
    speed: 38,
    radius: 23,
    wallDmg: 55,
    xp: 20,
    credits: 8,
    flying: false,
    isBoss: false,
    kineticResist: 0.15,
    elementWeakness: 'magma',
    accentColor: '#a3e635',
    traitText: '被击破时会释放2只小型晶壳甲虫，建议集火清除'
  },
  boss_broodlord: {
    kind: 'boss_broodlord',
    name: '紫晶母巢巨兽',
    title: '第1关 领主',
    baseHp: 2100,
    speed: 20,
    radius: 48,
    wallDmg: 150,
    xp: 120,
    credits: 120,
    flying: false,
    isBoss: true,
    kineticResist: 0.15,
    elementWeakness: 'ion',
    accentColor: '#c084fc',
    traitText: '高血量紫晶甲壳，周期召唤晶壳甲虫，点击准星集火秒杀'
  },
  boss_leviathan: {
    kind: 'boss_leviathan',
    name: '熔核甲壳泰坦',
    title: '第2关 领主',
    baseHp: 3400,
    speed: 19,
    radius: 50,
    wallDmg: 185,
    xp: 150,
    credits: 160,
    flying: false,
    isBoss: true,
    kineticResist: 0.25,
    elementWeakness: 'cryo',
    accentColor: '#f97316',
    traitText: '熔岩护甲减免物理伤害，极怕液氮冰封脆化增伤'
  },
  boss_matriarch: {
    kind: 'boss_matriarch',
    name: '寒渊冰晶虫后',
    title: '第3关 领主',
    baseHp: 4600,
    speed: 24,
    radius: 48,
    wallDmg: 210,
    xp: 180,
    credits: 200,
    flying: true,
    isBoss: true,
    kineticResist: 0.15,
    elementWeakness: 'magma',
    accentColor: '#38bdf8',
    traitText: '浮空母巢领主，免疫地面钻机，弱等离子熔核与浮游翼炮'
  },
  boss_overlord: {
    kind: 'boss_overlord',
    name: '毒潮孢子主宰',
    title: '第4关 领主',
    baseHp: 6200,
    speed: 21,
    radius: 52,
    wallDmg: 240,
    xp: 210,
    credits: 260,
    flying: false,
    isBoss: true,
    kineticResist: 0.22,
    elementWeakness: 'ion',
    accentColor: '#84cc16',
    traitText: '持续孵化酸液飞螳与孢子囊，需高额AOE电弧压制'
  },
  boss_emperor: {
    kind: 'boss_emperor',
    name: '虚空星核虫皇',
    title: '最终星渊霸主',
    baseHp: 8800,
    speed: 20,
    radius: 56,
    wallDmg: 290,
    xp: 300,
    credits: 400,
    flying: false,
    isBoss: true,
    kineticResist: 0.25,
    elementWeakness: 'ion',
    accentColor: '#e879f9',
    traitText: '三阶段星核护盾切换并召唤精英护卫，终极构筑试金石'
  }
};
