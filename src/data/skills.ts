/**
 * 6 Original Compliant Weapon Archetypes + 24 Deep Roguelike Evolution Cards.
 * Zero copied names from third-party games; engineered for maximum bullet-hell evolution dopamine.
 */

export type WeaponId = 'pulse' | 'magma' | 'cryo' | 'ion' | 'driller' | 'drone';

export type SkillRarity = 'normal' | 'epic' | 'legendary';

export interface SkillCardDef {
  id: string;
  weapon: WeaponId | 'bastion';
  name: string;
  shortName: string;
  icon: string;
  rarity: SkillRarity;
  maxLevel: number;
  requires?: { skillId: string; minLevel: number };
  tag: string;
  desc: (nextLv: number) => string;
}

export const WEAPON_META: Record<
  WeaponId,
  { name: string; shortName: string; color: string; icon: string; desc: string; milestone3: string; milestone5: string }
> = {
  pulse: {
    name: '星核脉冲炮',
    shortName: '脉冲主炮',
    color: '#38bdf8',
    icon: '⚡',
    desc: '主炮塔高频自动发射高能脉冲弹，可通过齐射、分裂、穿透进化为全屏弹幕风暴',
    milestone3: 'Lv.3 永久激活：初始弹道穿透 +1',
    milestone5: 'Lv.5 永久激活：初始暴击率 +10%'
  },
  magma: {
    name: '等离子熔核炮',
    shortName: '熔核炮',
    color: '#f97316',
    icon: '☄️',
    desc: '发射高爆星核熔弹，命中引爆范围火焰并在地表残留持续灼烧熔岩域',
    milestone3: 'Lv.3 永久激活：熔岩域持续时间 +1.2s',
    milestone5: 'Lv.5 永久激活：爆炸半径 +20%'
  },
  cryo: {
    name: '液氮霜冻力场',
    shortName: '霜冻力场',
    color: '#67e8f9',
    icon: '❄️',
    desc: '发射广域穿透霜冻冰矛，大幅减速虫群并触发量子冰封与易伤脆化',
    milestone3: 'Lv.3 永久激活：冰冻概率额外 +12%',
    milestone5: 'Lv.5 永久激活：冰矛同时发射 2 道'
  },
  ion: {
    name: '超导脉冲电弧',
    shortName: '脉冲电弧',
    color: '#a78bfa',
    icon: '🌩️',
    desc: '引导天基轨道离子束轰击高威胁目标并触发多目标电弧链击，克制飞螳与重盾',
    milestone3: 'Lv.3 永久激活：电弧连锁目标 +1',
    milestone5: 'Lv.5 永久激活：冷却缩减 -15%'
  },
  driller: {
    name: '磁悬浮破阵钻机',
    shortName: '破阵钻机',
    color: '#fbbf24',
    icon: '🛸',
    desc: '派遣重装磁悬浮电浆钻机沿战道直线冲锋，强力碾压并击退一切地面虫群',
    milestone3: 'Lv.3 永久激活：击退距离 +35%',
    milestone5: 'Lv.5 永久激活：冲锋伤害 +30%'
  },
  drone: {
    name: '战术浮游翼炮',
    shortName: '浮游翼炮',
    color: '#22d3ee',
    icon: '🛰️',
    desc: '部署自主协战浮游僚机悬停于防线上方，高频发射制导激光打击空地目标',
    milestone3: 'Lv.3 永久激活：僚机射速 +20%',
    milestone5: 'Lv.5 永久激活：激光附带 1 次穿透'
  }
};

export const SKILL_CARDS: SkillCardDef[] = [
  // ---- 1. PULSE CANNON (always unlocked) ----
  {
    id: 'pulse_multi',
    weapon: 'pulse',
    name: '齐射弹道扩展',
    shortName: '齐射扩展',
    icon: '🔱',
    rarity: 'epic',
    maxLevel: 4,
    tag: '主炮质变',
    desc: () => '星核脉冲炮每次齐射额外增加 +1 发扇形高能脉冲弹'
  },
  {
    id: 'pulse_split',
    weapon: 'pulse',
    name: '次级量子分裂弹',
    shortName: '分裂弹',
    icon: '💥',
    rarity: 'legendary',
    maxLevel: 3,
    tag: '核心神技',
    desc: (lv) => `主炮子弹命中目标瞬间爆裂出 ${lv * 2 + 1} 颗高能次级弹片，瞬间引爆满屏弹幕`
  },
  {
    id: 'pulse_pierce',
    weapon: 'pulse',
    name: '贯穿星核弹芯',
    shortName: '穿透弹芯',
    icon: '☄️',
    rarity: 'normal',
    maxLevel: 3,
    tag: '主炮强化',
    desc: () => '主炮与分裂弹穿透能力 +2，同时主炮伤害 +18%'
  },
  {
    id: 'pulse_rapid',
    weapon: 'pulse',
    name: '双联枪管超频',
    shortName: '枪管超频',
    icon: '⚡',
    rarity: 'normal',
    maxLevel: 4,
    tag: '攻速暴涨',
    desc: () => '星核脉冲炮射速 +25%，子弹飞行速度 +15%'
  },
  {
    id: 'pulse_crit',
    weapon: 'pulse',
    name: '弱点暴击锁定',
    shortName: '弱点暴击',
    icon: '🎯',
    rarity: 'normal',
    maxLevel: 3,
    tag: '爆发输出',
    desc: () => '全武器暴击率 +14%，暴击伤害倍率 +45%'
  },
  {
    id: 'pulse_ricochet',
    weapon: 'pulse',
    name: '星盾折射跳弹',
    shortName: '折射跳弹',
    icon: '✨',
    rarity: 'epic',
    maxLevel: 2,
    tag: '清场神技',
    desc: () => '脉冲弹命中后自动折射弹跳至附近 +2 名敌人，连锁收割'
  },

  // ---- 2. MAGMA MORTAR ----
  {
    id: 'magma_unlock',
    weapon: 'magma',
    name: '等离子熔核炮',
    shortName: '熔核炮',
    icon: '🔥',
    rarity: 'epic',
    maxLevel: 5,
    tag: '火海AOE',
    desc: (lv) =>
      lv === 1
        ? '解锁新武装：周期轰射等离子熔弹，爆炸后留下持续 4 秒的高温熔岩灼烧域'
        : `升级至 Lv.${lv}：熔核直击与灼烧伤害 +38%，冷却缩减`
  },
  {
    id: 'magma_volley',
    weapon: 'magma',
    name: '赤焰连环陨爆',
    shortName: '连环陨爆',
    icon: '🌋',
    rarity: 'legendary',
    maxLevel: 2,
    requires: { skillId: 'magma_unlock', minLevel: 1 },
    tag: '熔核质变',
    desc: () => '每次触发等离子熔核炮额外追加 +1 枚连续星陨轰击'
  },
  {
    id: 'magma_inferno',
    weapon: 'magma',
    name: '焦土熔池扩张',
    shortName: '焦土扩张',
    icon: '☀️',
    rarity: 'epic',
    maxLevel: 3,
    requires: { skillId: 'magma_unlock', minLevel: 1 },
    tag: '范围灼烧',
    desc: () => '熔岩域半径 +32%，持续时间 +1.8 秒，灼烧 DPS +50% 并融化重盾甲壳'
  },

  // ---- 3. CRYO FIELD ----
  {
    id: 'cryo_unlock',
    weapon: 'cryo',
    name: '液氮霜冻力场',
    shortName: '霜冻力场',
    icon: '❄️',
    rarity: 'normal',
    maxLevel: 5,
    tag: '穿透控场',
    desc: (lv) =>
      lv === 1
        ? '解锁新武装：发射穿透寒晶冰矛，造成范围冰伤并使虫群减速 42%'
        : `升级至 Lv.${lv}：寒晶冰矛伤害 +35% 并增加发射道数`
  },
  {
    id: 'cryo_freeze',
    weapon: 'cryo',
    name: '量子绝对冰封',
    shortName: '绝对冰封',
    icon: '🧊',
    rarity: 'legendary',
    maxLevel: 2,
    requires: { skillId: 'cryo_unlock', minLevel: 1 },
    tag: '群体定身',
    desc: (lv) => `霜冻命中时 ${lv === 1 ? '38%' : '65%'} 概率触发绝对冰封定身 2 秒，并引发寒霜爆裂`
  },
  {
    id: 'cryo_shatter',
    weapon: 'cryo',
    name: '极寒脆化共鸣',
    shortName: '脆化增伤',
    icon: '💎',
    rarity: 'epic',
    maxLevel: 3,
    requires: { skillId: 'cryo_unlock', minLevel: 1 },
    tag: '全队增伤',
    desc: () => '被减速或冰封的异星虫群承受的所有来源伤害额外 +35%'
  },

  // ---- 4. ION ARC ----
  {
    id: 'ion_unlock',
    weapon: 'ion',
    name: '超导脉冲电弧',
    shortName: '脉冲电弧',
    icon: '🌩️',
    rarity: 'normal',
    maxLevel: 5,
    tag: '对空克盾',
    desc: (lv) =>
      lv === 1
        ? '解锁新武装：天基轨道落雷轰击高危目标并触发 4 目标电弧链击，对飞螳/盾虫增伤 50%'
        : `升级至 Lv.${lv}：轨道落雷伤害 +38%，冷却缩减`
  },
  {
    id: 'ion_chain',
    weapon: 'ion',
    name: '高压链式跃迁',
    shortName: '链式跃迁',
    icon: '⚡',
    rarity: 'epic',
    maxLevel: 3,
    requires: { skillId: 'ion_unlock', minLevel: 1 },
    tag: '全屏闪电',
    desc: () => '电弧额外跃迁 +3 个目标，每次链击伤害 +26%'
  },
  {
    id: 'ion_storm',
    weapon: 'ion',
    name: '天基离子矩阵',
    shortName: '离子矩阵',
    icon: '🌀',
    rarity: 'legendary',
    maxLevel: 2,
    requires: { skillId: 'ion_unlock', minLevel: 1 },
    tag: '电弧质变',
    desc: () => '轨道电弧触发次数 +1，并附带 0.65 秒高压麻痹眩晕'
  },

  // ---- 5. MAGLEV DRILLER ----
  {
    id: 'driller_unlock',
    weapon: 'driller',
    name: '磁悬浮破阵钻机',
    shortName: '破阵钻机',
    icon: '🚜',
    rarity: 'normal',
    maxLevel: 5,
    tag: '击退碾压',
    desc: (lv) =>
      lv === 1
        ? '解锁新武装：出动磁悬浮破阵钻机直线冲锋，强力碾压并击退地面虫潮'
        : `升级至 Lv.${lv}：破阵钻机碾压伤害 +40%，出动频率提升`
  },
  {
    id: 'driller_phalanx',
    weapon: 'driller',
    name: '重装破阵编队',
    shortName: '破阵编队',
    icon: '🛡️',
    rarity: 'legendary',
    maxLevel: 2,
    requires: { skillId: 'driller_unlock', minLevel: 1 },
    tag: '横扫战道',
    desc: () => '每次出动额外增派 +1 台平行战道磁悬浮钻机，强势清空前线'
  },
  {
    id: 'driller_trail',
    weapon: 'driller',
    name: '电浆裂地尾焰',
    shortName: '电浆尾焰',
    icon: '🔶',
    rarity: 'epic',
    maxLevel: 2,
    requires: { skillId: 'driller_unlock', minLevel: 1 },
    tag: '持续灼烧',
    desc: () => '破阵钻机驶过路径留下持续 3.5 秒的高压电浆火带，持续炙烤地面目标'
  },

  // ---- 6. WINGMAN DRONES ----
  {
    id: 'drone_unlock',
    weapon: 'drone',
    name: '战术浮游翼炮',
    shortName: '浮游翼炮',
    icon: '🛰️',
    rarity: 'normal',
    maxLevel: 5,
    tag: '高频激光',
    desc: (lv) =>
      lv === 1
        ? '解锁新武装：部署自主浮游僚机高频扫射制导激光，空地兼顾'
        : `升级至 Lv.${lv}：僚机激光伤害 +36%，射速提升`
  },
  {
    id: 'drone_twin',
    weapon: 'drone',
    name: '苍穹多翼编队',
    shortName: '多翼编队',
    icon: '✈️',
    rarity: 'legendary',
    maxLevel: 2,
    requires: { skillId: 'drone_unlock', minLevel: 1 },
    tag: '火力倍增',
    desc: () => '额外部署 +1 架战术浮游翼炮（最多 3 架同步集火扫射）'
  },
  {
    id: 'drone_overclock',
    weapon: 'drone',
    name: '光束过载聚焦',
    shortName: '光束聚焦',
    icon: '🔦',
    rarity: 'epic',
    maxLevel: 3,
    requires: { skillId: 'drone_unlock', minLevel: 1 },
    tag: '精准穿甲',
    desc: () => '浮游僚机射速 +32%，激光伤害 +32%，对 Boss 额外增伤 30%'
  },

  // ---- 7. BASTION / COMMANDER ----
  {
    id: 'wall_repair',
    weapon: 'bastion',
    name: '纳米防线超充',
    shortName: '防线超充',
    icon: '🛡️',
    rarity: 'normal',
    maxLevel: 3,
    tag: '生存续航',
    desc: () => '立即修复 32% 防线护盾，并永久提升本局最大护盾值 +22%'
  },
  {
    id: 'overdrive_charge',
    weapon: 'bastion',
    name: '星核歼灭加速',
    shortName: '歼灭加速',
    icon: '🌟',
    rarity: 'epic',
    maxLevel: 2,
    tag: '大招爆发',
    desc: () => '轨道星核歼灭炮充能速度 +42%，释放威力 +55%'
  }
];

export function getSkillCard(id: string): SkillCardDef {
  return SKILL_CARDS.find((s) => s.id === id) ?? SKILL_CARDS[0];
}
