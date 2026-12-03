/**
 * Cross-platform commercial save storage adapter.
 * Automatically bridges Web localStorage, WeChat Mini-Game (wx), and Douyin (tt).
 */

export type ChipSlotId = 'cpu' | 'reactor' | 'wing' | 'engine';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface ChipAffix {
  id: string;
  label: string;
  stat:
    | 'atkPct'
    | 'critChance'
    | 'critDmg'
    | 'fireRatePct'
    | 'wallHpPct'
    | 'bossDmgPct'
    | 'elementDmgPct'
    | 'cdReducePct'
    | 'startMultishot'
    | 'startMagma'
    | 'startCryo'
    | 'startIon'
    | 'killHealWall'
    | 'xpGainPct';
  value: number;
}

export interface MechaChip {
  uid: string;
  slot: ChipSlotId;
  name: string;
  rarity: Rarity;
  affix: ChipAffix;
  locked?: boolean;
}

export interface SaveData {
  version: number;
  credits: number;
  starShards: number;
  energy: number;
  maxEnergy: number;
  highestClearedStage: number; // 0..5
  bestEndlessWave: number;
  bestEndlessScore: number;
  selectedStageId: number;
  selectedSkinId: string;
  unlockedSkins: string[];
  codexLevels: Record<string, number>; // pulse, magma, cryo, ion, driller, drone
  equippedChips: Record<ChipSlotId, MechaChip>;
  chipBag: MechaChip[];
  muted: boolean;
  bgmMuted: boolean;
  gameSpeed: 1 | 2;
  dailyClaimedDate: string;
  stats: {
    totalKills: number;
    totalRuns: number;
    totalBossKills: number;
    adsWatched: number;
  };
}

declare global {
  interface Window {
    wx?: {
      getStorageSync?: (key: string) => string;
      setStorageSync?: (key: string, value: string) => void;
      createRewardedVideoAd?: (opts: { adUnitId: string }) => {
        show: () => Promise<void>;
        load: () => Promise<void>;
        onClose: (cb: (res: { isEnded: boolean }) => void) => void;
        offClose?: (cb: (res: { isEnded: boolean }) => void) => void;
        onError: (cb: (err: unknown) => void) => void;
      };
    };
    tt?: Window['wx'];
  }
}

const SAVE_KEY = 'starfire_grid_save_v1';

export function createInitialSave(): SaveData {
  return {
    version: 1,
    credits: 680,
    starShards: 18,
    energy: 30,
    maxEnergy: 30,
    highestClearedStage: 0,
    bestEndlessWave: 0,
    bestEndlessScore: 0,
    selectedStageId: 1,
    selectedSkinId: 'azure_vanguard',
    unlockedSkins: ['azure_vanguard'],
    codexLevels: {
      pulse: 1,
      magma: 1,
      cryo: 1,
      ion: 1,
      driller: 1,
      drone: 1
    },
    equippedChips: {
      cpu: {
        uid: 'starter-cpu',
        slot: 'cpu',
        name: '星核火控芯片·精良',
        rarity: 'rare',
        affix: {
          id: 'atk_12',
          label: '全武器攻击力 +12%',
          stat: 'atkPct',
          value: 0.12
        }
      },
      reactor: {
        uid: 'starter-reactor',
        slot: 'reactor',
        name: '离子反应炉·史诗',
        rarity: 'epic',
        affix: {
          id: 'elem_20',
          label: '熔核/霜冻/电弧伤害 +20%',
          stat: 'elementDmgPct',
          value: 0.2
        }
      },
      wing: {
        uid: 'starter-wing',
        slot: 'wing',
        name: '翼架护盾核·精良',
        rarity: 'rare',
        affix: {
          id: 'wall_18',
          label: '能量防线护盾上限 +18%',
          stat: 'wallHpPct',
          value: 0.18
        }
      },
      engine: {
        uid: 'starter-engine',
        slot: 'engine',
        name: '超频引擎·史诗',
        rarity: 'epic',
        affix: {
          id: 'boss_25',
          label: '对精英与母巢Boss伤害 +25%',
          stat: 'bossDmgPct',
          value: 0.25
        }
      }
    },
    chipBag: [],
    muted: false,
    bgmMuted: false,
    gameSpeed: 1,
    dailyClaimedDate: '',
    stats: {
      totalKills: 0,
      totalRuns: 0,
      totalBossKills: 0,
      adsWatched: 0
    }
  };
}

export function loadSave(): SaveData {
  try {
    const raw =
      window.wx?.getStorageSync?.(SAVE_KEY) ??
      window.tt?.getStorageSync?.(SAVE_KEY) ??
      window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      codexLevels: { ...base.codexLevels, ...(parsed.codexLevels ?? {}) },
      equippedChips: { ...base.equippedChips, ...(parsed.equippedChips ?? {}) },
      stats: { ...base.stats, ...(parsed.stats ?? {}) }
    };
  } catch {
    return createInitialSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    const serialized = JSON.stringify(data);
    if (window.wx?.setStorageSync) {
      window.wx.setStorageSync(SAVE_KEY, serialized);
    } else if (window.tt?.setStorageSync) {
      window.tt.setStorageSync(SAVE_KEY, serialized);
    } else {
      window.localStorage.setItem(SAVE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}
