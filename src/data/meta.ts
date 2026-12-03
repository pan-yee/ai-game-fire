import type { ChipAffix, ChipSlotId, MechaChip, Rarity, SaveData } from '../platform/storage';

export interface MechaSkin {
  id: string;
  name: string;
  subtitle: string;
  costCredits: number;
  costShards: number;
  atkBonusPct: number;
  primaryColor: string;
  accentColor: string;
  visorColor: string;
  bulletColor: string;
  desc: string;
}

export const MECHA_SKINS: MechaSkin[] = [
  {
    id: 'azure_vanguard',
    name: '星蓝先锋 · MK-IV',
    subtitle: '标准星际防线涂装',
    costCredits: 0,
    costShards: 0,
    atkBonusPct: 0,
    primaryColor: '#2563eb',
    accentColor: '#38bdf8',
    visorColor: '#67e8f9',
    bulletColor: '#38bdf8',
    desc: '经典蓝银高能防线涂装，均衡稳定'
  },
  {
    id: 'solar_sovereign',
    name: '炽金战神 · 耀斑',
    subtitle: '星核指挥官限定',
    costCredits: 800,
    costShards: 12,
    atkBonusPct: 0.14,
    primaryColor: '#d97706',
    accentColor: '#fbbf24',
    visorColor: '#fef08a',
    bulletColor: '#fbbf24',
    desc: '全局攻击力 +14%，高能熔金脉冲弹幕特效'
  },
  {
    id: 'aurora_phantom',
    name: '极光幻影 · 零度',
    subtitle: '量子特种涂装',
    costCredits: 1400,
    costShards: 22,
    atkBonusPct: 0.24,
    primaryColor: '#059669',
    accentColor: '#34d399',
    visorColor: '#a7f3d0',
    bulletColor: '#34d399',
    desc: '全局攻击力 +24%，翡翠离子流光拖尾'
  },
  {
    id: 'void_emperor',
    name: '虚空龙骑 · 终焉',
    subtitle: '绝世星渊涂装',
    costCredits: 2400,
    costShards: 38,
    atkBonusPct: 0.38,
    primaryColor: '#7e22ce',
    accentColor: '#e879f9',
    visorColor: '#f5d0fe',
    bulletColor: '#e879f9',
    desc: '全局攻击力 +38%，虚空星璇紫金超频炮火'
  }
];

export const CHIP_SLOT_INFO: Record<ChipSlotId, { name: string; icon: string; role: string }> = {
  cpu: { name: '火控CPU', icon: '🧠', role: '主炮伤害 / 暴击 / 开局齐射' },
  reactor: { name: '星核反应炉', icon: '⚛️', role: '元素增伤 / 冷却缩减 / 开局武装' },
  wing: { name: '挂载翼架', icon: '🛡️', role: '防线护盾 / 击杀回盾 / 经验加速' },
  engine: { name: '超频引擎', icon: '🚀', role: '攻速暴涨 / Boss特攻 / 全能强化' }
};

export const RARITY_META: Record<
  Rarity,
  { name: string; color: string; bg: string; border: string; mult: number }
> = {
  common: { name: '普通', color: '#cbd5e1', bg: 'rgba(100,116,139,0.22)', border: '#64748b', mult: 0.75 },
  rare: { name: '精良', color: '#38bdf8', bg: 'rgba(56,189,248,0.18)', border: '#38bdf8', mult: 1.0 },
  epic: { name: '史诗', color: '#c084fc', bg: 'rgba(192,132,252,0.18)', border: '#c084fc', mult: 1.38 },
  legendary: { name: '传说', color: '#fbbf24', bg: 'rgba(251,191,36,0.20)', border: '#fbbf24', mult: 1.85 },
  mythic: { name: '绝世', color: '#fb7185', bg: 'rgba(251,113,133,0.22)', border: '#fb7185', mult: 2.45 }
};

interface AffixTemplate {
  stat: ChipAffix['stat'];
  baseValue: number;
  slots: ChipSlotId[];
  minRarity?: Rarity;
  format: (v: number) => string;
}

const AFFIX_POOL: AffixTemplate[] = [
  { stat: 'atkPct', baseValue: 0.11, slots: ['cpu', 'engine'], format: (v) => `全武器攻击力 +${Math.round(v * 100)}%` },
  { stat: 'critChance', baseValue: 0.08, slots: ['cpu'], format: (v) => `全武器暴击率 +${Math.round(v * 100)}%` },
  { stat: 'critDmg', baseValue: 0.28, slots: ['cpu', 'engine'], format: (v) => `暴击伤害倍率 +${Math.round(v * 100)}%` },
  { stat: 'fireRatePct', baseValue: 0.1, slots: ['engine', 'cpu'], format: (v) => `主炮射速 +${Math.round(v * 100)}%` },
  { stat: 'elementDmgPct', baseValue: 0.15, slots: ['reactor'], format: (v) => `熔核/霜冻/电弧伤害 +${Math.round(v * 100)}%` },
  { stat: 'cdReducePct', baseValue: 0.08, slots: ['reactor', 'engine'], format: (v) => `全自动技能冷却 -${Math.round(v * 100)}%` },
  { stat: 'wallHpPct', baseValue: 0.18, slots: ['wing'], format: (v) => `能量防线护盾上限 +${Math.round(v * 100)}%` },
  { stat: 'killHealWall', baseValue: 4, slots: ['wing'], format: (v) => `每击杀 1 只异星虫回复 ${Math.round(v)} 点防线护盾` },
  { stat: 'xpGainPct', baseValue: 0.14, slots: ['wing', 'reactor'], format: (v) => `局内升级经验获取 +${Math.round(v * 100)}%` },
  { stat: 'bossDmgPct', baseValue: 0.18, slots: ['engine', 'cpu'], format: (v) => `对精英与母巢Boss伤害 +${Math.round(v * 100)}%` },
  {
    stat: 'startMultishot',
    baseValue: 1,
    slots: ['cpu'],
    minRarity: 'legendary',
    format: () => `【绝世核心】开局主炮齐射弹道直接 +1`
  },
  {
    stat: 'startMagma',
    baseValue: 1,
    slots: ['reactor'],
    minRarity: 'epic',
    format: () => `【战术预装】开局自带 Lv.1 等离子熔核炮`
  },
  {
    stat: 'startIon',
    baseValue: 1,
    slots: ['reactor'],
    minRarity: 'epic',
    format: () => `【战术预装】开局自带 Lv.1 超导脉冲电弧`
  },
  {
    stat: 'startCryo',
    baseValue: 1,
    slots: ['wing'],
    minRarity: 'epic',
    format: () => `【战术预装】开局自带 Lv.1 液氮霜冻力场`
  }
];

const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export function rollChip(slot: ChipSlotId, guaranteedMinRarity: Rarity = 'common'): MechaChip {
  const roll = Math.random();
  let rarity: Rarity = 'common';
  if (roll > 0.94) rarity = 'mythic';
  else if (roll > 0.8) rarity = 'legendary';
  else if (roll > 0.54) rarity = 'epic';
  else if (roll > 0.24) rarity = 'rare';

  if (RARITY_ORDER.indexOf(rarity) < RARITY_ORDER.indexOf(guaranteedMinRarity)) {
    rarity = guaranteedMinRarity;
  }

  const rIdx = RARITY_ORDER.indexOf(rarity);
  const candidates = AFFIX_POOL.filter((t) => {
    if (!t.slots.includes(slot)) return false;
    if (t.minRarity && rIdx < RARITY_ORDER.indexOf(t.minRarity)) return false;
    return true;
  });

  const tpl = candidates[Math.floor(Math.random() * candidates.length)] ?? AFFIX_POOL[0];
  const isFlat =
    tpl.stat === 'startMultishot' ||
    tpl.stat === 'startMagma' ||
    tpl.stat === 'startCryo' ||
    tpl.stat === 'startIon';
  const val = isFlat ? tpl.baseValue : Number((tpl.baseValue * RARITY_META[rarity].mult).toFixed(2));
  const slotMeta = CHIP_SLOT_INFO[slot];
  const rMeta = RARITY_META[rarity];

  return {
    uid: `chip-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    slot,
    name: `${slotMeta.name}·${rMeta.name}`,
    rarity,
    affix: {
      id: `${tpl.stat}_${val}`,
      label: tpl.format(val),
      stat: tpl.stat,
      value: val
    }
  };
}

export interface ComputedMetaBonuses {
  atkPct: number;
  critChance: number;
  critDmg: number;
  fireRatePct: number;
  wallHpPct: number;
  bossDmgPct: number;
  elementDmgPct: number;
  cdReducePct: number;
  startMultishot: number;
  startMagma: number;
  startCryo: number;
  startIon: number;
  killHealWall: number;
  xpGainPct: number;
  powerRating: number;
}

export function computeMetaBonuses(save: SaveData): ComputedMetaBonuses {
  const b: ComputedMetaBonuses = {
    atkPct: 0,
    critChance: 0.08,
    critDmg: 1.65,
    fireRatePct: 0,
    wallHpPct: 0,
    bossDmgPct: 0,
    elementDmgPct: 0,
    cdReducePct: 0,
    startMultishot: 0,
    startMagma: 0,
    startCryo: 0,
    startIon: 0,
    killHealWall: 0,
    xpGainPct: 0,
    powerRating: 100
  };

  // Unlocked skins give cumulative collection bonus (commercial skin incentive)
  for (const skin of MECHA_SKINS) {
    if (save.unlockedSkins.includes(skin.id)) {
      b.atkPct += skin.atkBonusPct;
    }
  }

  // Codex upgrades give permanent ATK + weapon level perks
  let codexTotal = 0;
  for (const lv of Object.values(save.codexLevels)) {
    codexTotal += Math.max(0, lv - 1);
  }
  b.atkPct += codexTotal * 0.05;
  if ((save.codexLevels.pulse ?? 1) >= 5) {
    b.critChance += 0.1;
  }

  // Equipped 4 Mecha Chips
  for (const chip of Object.values(save.equippedChips)) {
    const { stat, value } = chip.affix;
    b[stat] += value;
  }

  b.cdReducePct = Math.min(0.45, b.cdReducePct);

  b.powerRating = Math.round(
    1000 *
      (1 + b.atkPct + b.elementDmgPct * 0.5 + b.fireRatePct * 0.7 + b.bossDmgPct * 0.35 + b.wallHpPct * 0.3) +
      b.startMultishot * 350 +
      (b.startMagma + b.startCryo + b.startIon) * 220 +
      codexTotal * 65
  );

  return b;
}

export function getSkinById(id: string): MechaSkin {
  return MECHA_SKINS.find((s) => s.id === id) ?? MECHA_SKINS[0];
}
