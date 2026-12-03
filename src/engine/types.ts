import type { EnemyKind } from '../data/enemies';
import type { SkillCardDef, WeaponId } from '../data/skills';

export const WORLD_W = 540;
export const WORLD_H = 960;
export const LANE_MIN_X = 88;
export const LANE_MAX_X = 452;
export const WALL_Y = 780;
export const TURRET_X = 270;
export const TURRET_Y = 842;

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  wallDmg: number;
  flying: boolean;
  isBoss: boolean;
  isElite: boolean;
  kineticResist: number;
  elementWeakness?: 'magma' | 'cryo' | 'ion';
  xp: number;
  credits: number;
  flashTimer: number;
  chillTimer: number;
  freezeTimer: number;
  burnTimer: number;
  stunTimer: number;
  attackCd: number;
  specialCd: number;
  animPhase: number;
  shieldActive: boolean;
}

export type BulletKind = 'pulse' | 'split' | 'magma' | 'cryo' | 'drone';

export interface BulletEntity {
  active: boolean;
  kind: BulletKind;
  weapon: WeaponId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  dmg: number;
  radius: number;
  pierce: number;
  ricochet: number;
  splitCount: number;
  isCrit: boolean;
  color: string;
  life: number;
  hitIds: number[];
}

export interface MagmaZone {
  x: number;
  y: number;
  radius: number;
  dps: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  kind: 'magma' | 'plasma_trail';
}

export interface LightningArc {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

export interface DrillerUnit {
  id: number;
  x: number;
  y: number;
  vy: number;
  dmg: number;
  knockback: number;
  radius: number;
  trailCd: number;
  leaveTrail: boolean;
  hitCooldowns: Map<number, number>;
}

export interface DroneUnit {
  index: number;
  x: number;
  y: number;
  angle: number;
  fireCd: number;
  beamX: number;
  beamY: number;
  beamTimer: number;
}

export interface OrbitalBeam {
  life: number;
  maxLife: number;
  tickTimer: number;
  dmgPerTick: number;
}

export interface AirdropPod {
  x: number;
  y: number;
  targetY: number;
  life: number;
  claimed: boolean;
}

export interface XpGem {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  xp: number;
  credits: number;
  age: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  glow: boolean;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export type BattleModalType = 'none' | 'levelup' | 'airdrop' | 'revive' | 'victory' | 'defeat' | 'pause';

export interface BattleResultSummary {
  victory: boolean;
  stageId: number;
  stageName: string;
  waveReached: number;
  totalWaves: number;
  kills: number;
  bossKills: number;
  durationSec: number;
  creditsEarned: number;
  shardsEarned: number;
  score: number;
  dpsStats: Record<WeaponId, number>;
  skillsBuilt: { id: string; level: number }[];
}

export interface BattleSnapshot {
  running: boolean;
  paused: boolean;
  modal: BattleModalType;
  stageId: number;
  stageName: string;
  wave: number;
  totalWaves: number;
  isEndless: boolean;
  wallHp: number;
  wallMaxHp: number;
  level: number;
  xp: number;
  nextXp: number;
  ultimateCharge: number; // 0..100
  kills: number;
  score: number;
  creditsEarned: number;
  elapsed: number;
  enemyCount: number;
  bulletCount: number;
  activeBoss: { name: string; title: string; hp: number; maxHp: number; accent: string } | null;
  bossBannerText: string;
  bossBannerTimer: number;
  skillLevels: Record<string, number>;
  dpsStats: Record<WeaponId, number>;
  choices: SkillCardDef[];
  reviveUsed: boolean;
  freeRerollsLeft: number;
  lockedEnemyId: number | null;
}

export interface BattleCallbacks {
  onHudUpdate: (snap: BattleSnapshot) => void;
  onModalOpen: (type: BattleModalType, snap: BattleSnapshot, result?: BattleResultSummary) => void;
  onBossStateChange: (active: boolean) => void;
}
