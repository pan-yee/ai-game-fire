import { AudioEngine } from '../audio/audioEngine';
import { ENEMY_ARCHETYPES, type EnemyKind } from '../data/enemies';
import { computeMetaBonuses, getSkinById, type ComputedMetaBonuses, type MechaSkin } from '../data/meta';
import { SKILL_CARDS, type SkillCardDef, type WeaponId } from '../data/skills';
import { getStageById, type StageConfig } from '../data/stages';
import type { SaveData } from '../platform/storage';
import { ObjectPool, SpatialHashGrid } from './pool';
import {
  LANE_MAX_X,
  LANE_MIN_X,
  TURRET_X,
  TURRET_Y,
  WALL_Y,
  WORLD_H,
  WORLD_W,
  type AirdropPod,
  type AmbientMote,
  type BattleCallbacks,
  type BattleModalType,
  type BattleResultSummary,
  type BattleSnapshot,
  type BulletEntity,
  type DrillerUnit,
  type DroneUnit,
  type EnemyEntity,
  type FloatingText,
  type LightningArc,
  type MagmaZone,
  type OrbitalBeam,
  type Particle,
  type ShockwaveRing,
  type XpGem
} from './types';

export class BattleEngine {
  public stage: StageConfig;
  public skin: MechaSkin;
  public meta: ComputedMetaBonuses;
  public codexLevels: Record<string, number>;

  public running = false;
  public paused = false;
  public modal: BattleModalType = 'none';
  public speedMult: 1 | 2 = 1;

  public wave = 1;
  public waveTimer = 0;
  public spawnTimer = 0.25;
  public bossSpawnedThisStage = false;
  public midBossSpawned = false;
  public endlessBossWaveMarker = 0;

  public wallHp = 1600;
  public wallMaxHp = 1600;
  public wallFlash = 0;

  public level = 1;
  public xp = 0;
  public nextXp = 26;
  public ultimateCharge = 25;

  public kills = 0;
  public bossKills = 0;
  public score = 0;
  public creditsEarned = 0;
  public elapsed = 0;
  public reviveUsed = false;
  public freeRerollsLeft = 1;

  public turretAngle = -Math.PI / 2;
  public turretRecoil = 0;
  public muzzleFlash = 0;
  public screenShake = 0;
  public bossBannerText = '';
  public bossBannerTimer = 0;
  public lockedEnemyId: number | null = null;

  public skillLevels: Record<string, number> = {};
  public currentChoices: SkillCardDef[] = [];
  public dpsStats: Record<WeaponId, number> = {
    pulse: 0,
    magma: 0,
    cryo: 0,
    ion: 0,
    driller: 0,
    drone: 0
  };

  public enemies: EnemyEntity[] = [];
  public bullets: BulletEntity[] = [];
  public magmaZones: MagmaZone[] = [];
  public lightnings: LightningArc[] = [];
  public drillers: DrillerUnit[] = [];
  public drones: DroneUnit[] = [];
  public orbitalBeams: OrbitalBeam[] = [];
  public airdrops: AirdropPod[] = [];
  public xpGems: XpGem[] = [];
  public particles: Particle[] = [];
  public shockwaves: ShockwaveRing[] = [];
  public floatingTexts: FloatingText[] = [];
  public ambientMotes: AmbientMote[] = [];

  private nextEntityId = 1;
  private pulseCd = 0;
  private magmaCd = 1.6;
  private cryoCd = 2.0;
  private ionCd = 2.4;
  private drillerCd = 3.2;
  private hudSyncTimer = 0;
  private pendingModalQueue: ('levelup' | 'airdrop')[] = [];
  private bossMusicOn = false;

  private grid = new SpatialHashGrid<EnemyEntity>(72);
  private queryBuf: EnemyEntity[] = [];

  private bulletPool = new ObjectPool<BulletEntity>(
    () => ({
      active: false,
      kind: 'pulse',
      weapon: 'pulse',
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0,
      dmg: 10,
      radius: 6,
      pierce: 0,
      ricochet: 0,
      splitCount: 0,
      isCrit: false,
      color: '#38bdf8',
      life: 2,
      hitIds: []
    }),
    180
  );

  private particlePool = new ObjectPool<Particle>(
    () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      color: '#fff',
      life: 0.4,
      maxLife: 0.4,
      glow: true
    }),
    220
  );

  private gemPool = new ObjectPool<XpGem>(
    () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      xp: 8,
      credits: 2,
      age: 0
    }),
    80
  );

  private textPool = new ObjectPool<FloatingText>(
    () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -40,
      text: '',
      color: '#fff',
      scale: 1,
      life: 0.6,
      maxLife: 0.6
    }),
    70
  );

  constructor(
    save: SaveData,
    stageId: number,
    private audio: AudioEngine,
    private callbacks: BattleCallbacks
  ) {
    this.stage = getStageById(stageId);
    this.skin = getSkinById(save.selectedSkinId);
    this.meta = computeMetaBonuses(save);
    this.codexLevels = { ...save.codexLevels };
    this.speedMult = save.gameSpeed;

    this.initAmbientMotes();
    this.startNewRun();
  }

  private initAmbientMotes(): void {
    this.ambientMotes = [];
    for (let i = 0; i < 36; i++) {
      this.ambientMotes.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: (Math.random() - 0.5) * 14,
        vy: this.stage.biome === 'magma' ? -18 - Math.random() * 24 : 12 + Math.random() * 20,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.22 + Math.random() * 0.45
      });
    }
  }

  public startNewRun(): void {
    this.running = true;
    this.paused = false;
    this.modal = 'none';
    this.wave = 1;
    this.waveTimer = 0;
    this.spawnTimer = 0.25;
    this.bossSpawnedThisStage = false;
    this.midBossSpawned = false;
    this.endlessBossWaveMarker = 0;

    this.wallMaxHp = Math.round(1600 * (1 + this.meta.wallHpPct));
    this.wallHp = this.wallMaxHp;
    this.wallFlash = 0;

    this.level = 1;
    this.xp = 0;
    this.nextXp = 26;
    this.ultimateCharge = 30;
    this.kills = 0;
    this.bossKills = 0;
    this.score = 0;
    this.creditsEarned = 0;
    this.elapsed = 0;
    this.reviveUsed = false;
    this.freeRerollsLeft = 1;
    this.lockedEnemyId = null;
    this.bossBannerTimer = 0;
    this.bossBannerText = '';
    this.pendingModalQueue = [];
    this.bossMusicOn = false;

    this.skillLevels = {};
    if (this.meta.startMultishot > 0) this.skillLevels.pulse_multi = this.meta.startMultishot;
    if (this.meta.startMagma > 0) this.skillLevels.magma_unlock = 1;
    if (this.meta.startCryo > 0) this.skillLevels.cryo_unlock = 1;
    if (this.meta.startIon > 0) this.skillLevels.ion_unlock = 1;

    this.dpsStats = { pulse: 0, magma: 0, cryo: 0, ion: 0, driller: 0, drone: 0 };
    this.enemies = [];
    this.bullets.forEach((b) => this.bulletPool.release(b));
    this.bullets = [];
    this.magmaZones = [];
    this.lightnings = [];
    this.drillers = [];
    this.drones = [];
    this.orbitalBeams = [];
    this.airdrops = [];
    this.xpGems.forEach((g) => this.gemPool.release(g));
    this.xpGems = [];
    this.particles.forEach((p) => this.particlePool.release(p));
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts.forEach((t) => this.textPool.release(t));
    this.floatingTexts = [];

    this.syncDrones();

    // Instant opening skirmish pack so Frame 1-30 has zero dead air
    for (let i = 0; i < 4; i++) {
      this.spawnEnemy('beetle', false, 120 + i * 98, 28 + (i % 2) * 34);
    }

    this.callbacks.onBossStateChange(false);
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  public setSpeed(spd: 1 | 2): void {
    this.speedMult = spd;
  }

  public togglePause(): void {
    if (!this.running) return;
    if (this.modal === 'pause') {
      this.modal = 'none';
      this.paused = false;
      this.callbacks.onModalOpen('none', this.getSnapshot());
    } else if (this.modal === 'none') {
      this.modal = 'pause';
      this.paused = true;
      this.callbacks.onModalOpen('pause', this.getSnapshot());
    }
  }

  public handleTapWorld(wx: number, wy: number): void {
    if (!this.running || this.paused) return;

    // 1. Check tapping an orbital airdrop pod first
    for (const pod of this.airdrops) {
      if (!pod.claimed && Math.hypot(pod.x - wx, pod.y - wy) <= 46) {
        this.claimAirdrop(pod);
        return;
      }
    }

    // 2. Manual tactical target lock-on (click any enemy/boss for +15% focus fire!)
    let best: EnemyEntity | null = null;
    let bestDist = 66;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - wx, e.y - wy);
      if (d <= e.radius + 34 && d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    if (best) {
      this.lockedEnemyId = best.id;
      this.audio.playSfx('uiClick');
      this.spawnText(best.x, best.y - best.radius - 14, '🎯 集火锁定 +15%', '#fbbf24', 1.05);
      this.shockwaves.push({
        x: best.x,
        y: best.y,
        radius: best.radius * 0.6,
        maxRadius: best.radius + 28,
        color: '#fbbf24',
        life: 0.28,
        maxLife: 0.28
      });
    } else {
      this.lockedEnemyId = null;
    }
  }

  public triggerUltimate(): boolean {
    if (!this.running || this.paused || this.ultimateCharge < 100) return false;
    this.ultimateCharge = 0;
    const bonusLv = this.skillLevels.overdrive_charge ?? 0;
    const baseDmg = (85 + this.wave * 18) * (1 + this.meta.atkPct) * (1 + bonusLv * 0.55);
    this.orbitalBeams.push({
      life: 1.55,
      maxLife: 1.55,
      tickTimer: 0,
      dmgPerTick: baseDmg
    });
    this.screenShake = Math.max(this.screenShake, 18);
    this.audio.playSfx('ultimate');
    this.shockwaves.push({
      x: TURRET_X,
      y: WALL_Y,
      radius: 30,
      maxRadius: 420,
      color: '#38bdf8',
      life: 0.6,
      maxLife: 0.6
    });
    this.spawnText(TURRET_X, WALL_Y - 120, '⚡ 轨道星核歼灭炮！', '#fef08a', 1.45);
    return true;
  }

  public getSkillLevel(id: string): number {
    return this.skillLevels[id] ?? 0;
  }

  public selectSkillChoice(skillId: string): void {
    if (this.modal !== 'levelup' && this.modal !== 'airdrop') return;
    this.applySkillUpgrade(skillId);
    this.audio.playSfx('uiClick');
    this.closeSkillModal();
  }

  public takeAllSkillChoices(): void {
    if (this.modal !== 'levelup' && this.modal !== 'airdrop') return;
    for (const card of this.currentChoices) {
      this.applySkillUpgrade(card.id);
    }
    this.audio.playSfx('levelUp');
    this.closeSkillModal();
  }

  public rerollSkillChoices(useFree: boolean): boolean {
    if (this.modal !== 'levelup' && this.modal !== 'airdrop') return false;
    if (useFree) {
      if (this.freeRerollsLeft <= 0) return false;
      this.freeRerollsLeft--;
    }
    this.currentChoices = this.rollSkillCards(3);
    this.audio.playSfx('uiClick');
    this.callbacks.onModalOpen(this.modal, this.getSnapshot());
    return true;
  }

  private closeSkillModal(): void {
    this.modal = 'none';
    this.paused = false;
    this.callbacks.onModalOpen('none', this.getSnapshot());

    // Open next queued modal if multiple level-ups / airdrops happened
    if (this.pendingModalQueue.length > 0) {
      const next = this.pendingModalQueue.shift()!;
      this.openUpgradeModal(next);
    }
  }

  public reviveBattle(): void {
    if (this.modal !== 'revive') return;
    this.reviveUsed = true;
    this.wallHp = this.wallMaxHp;
    this.wallFlash = 0.5;
    this.modal = 'none';
    this.paused = false;
    this.screenShake = 20;
    this.audio.playSfx('ultimate');

    // Clear low-lane threat and knock bosses back safely
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.isBoss) {
        e.y = Math.max(110, e.y - 260);
        e.freezeTimer = Math.max(e.freezeTimer, 2.0);
        this.damageEnemy(e, e.maxHp * 0.12, 'pulse', '#38bdf8', true);
      } else if (e.y > 320) {
        this.spawnBurst(e.x, e.y, '#38bdf8', 12);
        this.enemies.splice(i, 1);
      } else {
        e.y = Math.max(40, e.y - 160);
      }
    }
    this.shockwaves.push({
      x: TURRET_X,
      y: WALL_Y,
      radius: 25,
      maxRadius: 520,
      color: '#22d3ee',
      life: 0.7,
      maxLife: 0.7
    });
    this.spawnText(TURRET_X, WALL_Y - 140, '🛡️ 星核重构 · 满血清屏！', '#67e8f9', 1.45);
    this.callbacks.onModalOpen('none', this.getSnapshot());
  }

  public acceptDefeat(): void {
    this.finishBattle(false);
  }

  private applySkillUpgrade(id: string): void {
    const def = SKILL_CARDS.find((c) => c.id === id);
    if (!def) return;
    const next = Math.min(def.maxLevel, (this.skillLevels[id] ?? 0) + 1);
    this.skillLevels[id] = next;

    if (id === 'wall_repair') {
      const addMax = Math.round(this.wallMaxHp * 0.22);
      this.wallMaxHp += addMax;
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + Math.round(this.wallMaxHp * 0.34));
      this.spawnText(TURRET_X, WALL_Y - 30, '🛡️ 防线护盾超充！', '#34d399', 1.2);
    }

    if (id === 'drone_unlock' || id === 'drone_twin') {
      this.syncDrones();
    }
  }

  private syncDrones(): void {
    const unlocked = this.getSkillLevel('drone_unlock') > 0;
    const count = unlocked ? 1 + this.getSkillLevel('drone_twin') : 0;
    while (this.drones.length < count) {
      this.drones.push({
        index: this.drones.length,
        x: TURRET_X,
        y: WALL_Y - 90,
        angle: -Math.PI / 2,
        fireCd: 0.2,
        beamX: TURRET_X,
        beamY: WALL_Y - 220,
        beamTimer: 0
      });
    }
  }

  private rollSkillCards(count: number): SkillCardDef[] {
    const eligible = SKILL_CARDS.filter((c) => {
      const cur = this.getSkillLevel(c.id);
      if (cur >= c.maxLevel) return false;
      if (c.requires) {
        if (this.getSkillLevel(c.requires.skillId) < c.requires.minLevel) return false;
      }
      return true;
    });

    // Weighted shuffle: slightly favor unlocking new core skills & legendary evolutions early
    const scored = eligible.map((c) => {
      let weight = 1;
      if (c.id.endsWith('_unlock') && this.getSkillLevel(c.id) === 0 && this.level <= 5) {
        weight = 2.1;
      } else if (c.rarity === 'legendary') {
        weight = 1.45;
      } else if (c.rarity === 'epic') {
        weight = 1.2;
      }
      return { card: c, score: Math.random() * weight };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, count).map((s) => s.card);
  }

  private openUpgradeModal(type: 'levelup' | 'airdrop'): void {
    if (this.modal !== 'none') {
      this.pendingModalQueue.push(type);
      return;
    }
    const choices = this.rollSkillCards(3);
    if (choices.length === 0) return;
    this.currentChoices = choices;
    this.modal = type;
    this.paused = true;
    this.audio.playSfx(type === 'airdrop' ? 'airdrop' : 'levelUp');
    this.callbacks.onModalOpen(type, this.getSnapshot());
  }

  public step(rawDt: number): void {
    this.updateAmbientMotes(rawDt);

    if (!this.running || this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.speedMult;
    this.elapsed += dt;

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 36);
    if (this.turretRecoil > 0) this.turretRecoil = Math.max(0, this.turretRecoil - dt * 42);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 16);
    if (this.wallFlash > 0) this.wallFlash = Math.max(0, this.wallFlash - dt * 3.5);
    if (this.bossBannerTimer > 0) this.bossBannerTimer = Math.max(0, this.bossBannerTimer - rawDt);

    // Passive Ultimate charge
    const ultSpeed = 1 + this.getSkillLevel('overdrive_charge') * 0.42;
    this.ultimateCharge = Math.min(100, this.ultimateCharge + dt * 2.1 * ultSpeed);

    // Wave progression & enemy spawning
    this.updateWavesAndSpawning(dt);

    // Rebuild Spatial Hash Grid for O(1) bullet collision
    this.grid.clear();
    for (let i = 0; i < this.enemies.length; i++) {
      this.grid.insert(this.enemies[i]);
    }

    // Weapons firing
    this.updateWeapons(dt);

    // Entities update
    this.updateBullets(dt);
    this.updateMagmaZones(dt);
    this.updateDrillers(dt);
    this.updateDrones(dt);
    this.updateOrbitalBeams(dt);
    this.updateAirdrops(dt);
    this.updateEnemies(dt);
    this.updateXpGems(dt);
    this.updateVisualFx(dt);

    // Sync Boss BGM
    const hasBoss = this.enemies.some((e) => e.isBoss);
    if (hasBoss !== this.bossMusicOn) {
      this.bossMusicOn = hasBoss;
      this.callbacks.onBossStateChange(hasBoss);
    }

    // Check victory condition (Campaign stages)
    if (!this.stage.isEndless && this.bossSpawnedThisStage && this.enemies.length === 0) {
      this.finishBattle(true);
      return;
    }

    // Throttled HUD callback (~12Hz)
    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.085) {
      this.hudSyncTimer = 0;
      this.callbacks.onHudUpdate(this.getSnapshot());
    }
  }

  private updateAmbientMotes(dt: number): void {
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y > WORLD_H + 8) {
        m.y = -8;
        m.x = Math.random() * WORLD_W;
      } else if (m.y < -8) {
        m.y = WORLD_H + 8;
        m.x = Math.random() * WORLD_W;
      }
      if (m.x < 0) m.x = WORLD_W;
      if (m.x > WORLD_W) m.x = 0;
    }
  }

  private updateWavesAndSpawning(dt: number): void {
    this.waveTimer += dt;
    const isFinalWave = !this.stage.isEndless && this.wave >= this.stage.totalWaves;

    if (!isFinalWave && this.waveTimer >= this.stage.waveDuration) {
      this.waveTimer = 0;
      this.wave++;

      // Mid-boss Elite Vanguard (drops Orbital Airdrop Crate!)
      if (!this.stage.isEndless && this.wave === this.stage.midBossWave && !this.midBossSpawned) {
        this.midBossSpawned = true;
        this.spawnEliteVanguard();
      }

      // Endless mode spawns a Boss every 5 waves & Elites every 3 waves
      if (this.stage.isEndless) {
        if (this.wave % 5 === 0 && this.endlessBossWaveMarker !== this.wave) {
          this.endlessBossWaveMarker = this.wave;
          const bossCycle: EnemyKind[] = [
            'boss_broodlord',
            'boss_leviathan',
            'boss_matriarch',
            'boss_overlord',
            'boss_emperor'
          ];
          const bossKind = bossCycle[((this.wave / 5) - 1) % bossCycle.length];
          this.spawnBoss(bossKind);
        } else if (this.wave % 3 === 0) {
          this.spawnEliteVanguard();
        }
      }

      // Campaign Final Wave Boss
      if (!this.stage.isEndless && this.wave >= this.stage.totalWaves && !this.bossSpawnedThisStage) {
        this.bossSpawnedThisStage = true;
        this.spawnBoss(this.stage.bossKind);
      }
    }

    // Spawn regular xeno swarm (stops spawning regular mobs once campaign boss is dead, or slower trickle during boss)
    const activeBoss = this.enemies.some((e) => e.isBoss);
    if (this.bossSpawnedThisStage && !activeBoss && !this.stage.isEndless) {
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < 85) {
      const kind = this.pickEnemyKind();
      this.spawnEnemy(kind, false);
      // Occasional twin spawn on higher waves for exhilarating bullet-hell density
      if (this.wave >= 3 && Math.random() < Math.min(0.55, 0.16 + this.wave * 0.04)) {
        this.spawnEnemy(this.pickEnemyKind(), false);
      }
      const interval = Math.max(
        0.28,
        (this.stage.spawnIntervalBase - this.wave * 0.04) * (activeBoss ? 1.75 : 1)
      );
      this.spawnTimer = interval;
    }
  }

  private pickEnemyKind(): EnemyKind {
    // Wave 1 keeps mostly crisp Crystal Beetles so opening feels snappy & fair
    if (this.wave === 1 && Math.random() < 0.78) {
      return 'beetle';
    }
    let totalW = 0;
    for (const item of this.stage.enemyPool) totalW += item.weight;
    let r = Math.random() * totalW;
    for (const item of this.stage.enemyPool) {
      r -= item.weight;
      if (r <= 0) return item.kind;
    }
    return this.stage.enemyPool[0].kind;
  }

  private spawnEnemy(kind: EnemyKind, isElite: boolean, customX?: number, customY?: number): EnemyEntity {
    const def = ENEMY_ARCHETYPES[kind];
    const waveScale = 1 + (this.wave - 1) * (this.stage.isEndless ? 0.34 : 0.28);
    const hp = Math.round(def.baseHp * this.stage.hpScale * waveScale * (isElite ? 4.2 : 1));
    const spd = def.speed * this.stage.speedScale * (1 + Math.min(0.32, (this.wave - 1) * 0.02)) * (isElite ? 0.85 : 1);
    const x =
      customX ??
      LANE_MIN_X + def.radius + Math.random() * (LANE_MAX_X - LANE_MIN_X - def.radius * 2);
    const y = customY ?? -def.radius - Math.random() * 26;

    const entity: EnemyEntity = {
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * (def.flying ? 32 : 10),
      vy: spd,
      hp,
      maxHp: hp,
      speed: spd,
      radius: isElite ? Math.round(def.radius * 1.42) : def.radius,
      wallDmg: Math.round(def.wallDmg * (isElite ? 1.8 : 1)),
      flying: def.flying,
      isBoss: def.isBoss,
      isElite,
      kineticResist: def.kineticResist,
      elementWeakness: def.elementWeakness,
      xp: Math.round(def.xp * (isElite ? 3.5 : 1)),
      credits: Math.round(def.credits * (isElite ? 5 : 1)),
      flashTimer: 0,
      chillTimer: 0,
      freezeTimer: 0,
      burnTimer: 0,
      stunTimer: 0,
      attackCd: 0.4,
      specialCd: 6.5,
      animPhase: Math.random() * Math.PI * 2,
      shieldActive: false
    };
    this.enemies.push(entity);
    return entity;
  }

  private spawnEliteVanguard(): void {
    const kind: EnemyKind = this.wave >= 6 ? 'aegis' : 'charger';
    const elite = this.spawnEnemy(kind, true, TURRET_X + (Math.random() - 0.5) * 140, -38);
    this.bossBannerText = `⚠️ 精英先锋「${ENEMY_ARCHETYPES[elite.kind].name}」降临 · 击破掉落空投箱！`;
    this.bossBannerTimer = 3.2;
    this.audio.playSfx('bossWarn');
  }

  private spawnBoss(kind: EnemyKind): void {
    const boss = this.spawnEnemy(kind, false, TURRET_X, -70);
    const def = ENEMY_ARCHETYPES[kind];
    this.bossBannerText = `🚨 领主警报 · ${def.name}（点击锁定集火！）`;
    this.bossBannerTimer = 4.2;
    this.screenShake = 14;
    this.audio.playSfx('bossWarn');
    this.audio.playVoice('boss_warning');
    this.lockedEnemyId = boss.id;
  }

  private getPriorityTarget(preferFlyingOrElite = false): EnemyEntity | null {
    if (this.enemies.length === 0) return null;

    if (this.lockedEnemyId !== null) {
      const locked = this.enemies.find((e) => e.id === this.lockedEnemyId && e.hp > 0);
      if (locked && locked.y > -20) return locked;
      if (!locked) this.lockedEnemyId = null;
    }

    let best: EnemyEntity | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      if (e.y < -35) continue;
      let score = e.y; // closer to defense line = higher threat
      if (preferFlyingOrElite) {
        if (e.flying) score += 260;
        if (e.kineticResist > 0.25) score += 210;
        if (e.isBoss || e.isElite) score += 240;
      }
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best ?? this.enemies[0];
  }

  private getWeaponScale(weapon: WeaponId): number {
    const codexLv = this.codexLevels[weapon] ?? 1;
    const isElement = weapon === 'magma' || weapon === 'cryo' || weapon === 'ion';
    return (1 + this.meta.atkPct) * (1 + (codexLv - 1) * 0.14) * (isElement ? 1 + this.meta.elementDmgPct : 1);
  }

  private updateWeapons(dt: number): void {
    const cdFactor = 1 - this.meta.cdReducePct;

    // 1. Starcore Pulse Cannon (Always active)
    this.pulseCd -= dt;
    const target = this.getPriorityTarget(false);
    if (target) {
      const desiredAngle = Math.atan2(target.y - TURRET_Y, target.x - TURRET_X);
      // Smooth turret tracking
      let diff = desiredAngle - this.turretAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.turretAngle += diff * Math.min(1, dt * 16);

      if (this.pulseCd <= 0) {
        const rapidLv = this.getSkillLevel('pulse_rapid');
        const fireRate = 3.15 * (1 + this.meta.fireRatePct + rapidLv * 0.25);
        this.pulseCd = 1 / fireRate;
        this.firePulseVolley(desiredAngle);
      }
    }

    // 2. Plasma Magma Mortar
    const magmaLv = this.getSkillLevel('magma_unlock');
    if (magmaLv > 0 && this.enemies.length > 0) {
      this.magmaCd -= dt;
      if (this.magmaCd <= 0) {
        this.magmaCd = Math.max(1.35, (3.2 - magmaLv * 0.24) * cdFactor);
        this.fireMagmaVolley(magmaLv);
      }
    }

    // 3. Cryo-Nitrogen Field
    const cryoLv = this.getSkillLevel('cryo_unlock');
    if (cryoLv > 0 && this.enemies.length > 0) {
      this.cryoCd -= dt;
      if (this.cryoCd <= 0) {
        this.cryoCd = Math.max(1.25, (2.8 - cryoLv * 0.2) * cdFactor);
        this.fireCryoVolley(cryoLv);
      }
    }

    // 4. Superconducting Ion Arc
    const ionLv = this.getSkillLevel('ion_unlock');
    if (ionLv > 0 && this.enemies.length > 0) {
      this.ionCd -= dt;
      if (this.ionCd <= 0) {
        const codexCd = (this.codexLevels.ion ?? 1) >= 5 ? 0.85 : 1;
        this.ionCd = Math.max(1.15, (3.1 - ionLv * 0.25) * cdFactor * codexCd);
        this.fireIonStrikes(ionLv);
      }
    }

    // 5. Maglev Siege Drillers
    const drillerLv = this.getSkillLevel('driller_unlock');
    if (drillerLv > 0 && this.enemies.length > 0) {
      this.drillerCd -= dt;
      if (this.drillerCd <= 0) {
        this.drillerCd = Math.max(2.1, (4.8 - drillerLv * 0.35) * cdFactor);
        this.deployDrillers(drillerLv);
      }
    }
  }

  private rollCrit(baseDmg: number): { dmg: number; crit: boolean } {
    const critChance = this.meta.critChance + this.getSkillLevel('pulse_crit') * 0.14;
    const critMult = this.meta.critDmg + this.getSkillLevel('pulse_crit') * 0.45;
    if (Math.random() < critChance) {
      return { dmg: baseDmg * critMult, crit: true };
    }
    return { dmg: baseDmg, crit: false };
  }

  private firePulseVolley(baseAngle: number): void {
    const count = 1 + this.getSkillLevel('pulse_multi');
    const pierceLv = this.getSkillLevel('pulse_pierce');
    const codexPierce = (this.codexLevels.pulse ?? 1) >= 3 ? 1 : 0;
    const pierce = pierceLv * 2 + codexPierce;
    const splitLv = this.getSkillLevel('pulse_split');
    const splitCount = splitLv > 0 ? splitLv * 2 + 1 : 0;
    const ricochet = this.getSkillLevel('pulse_ricochet') * 2;
    const speed = 780 * (1 + this.getSkillLevel('pulse_rapid') * 0.15);
    const rawDmg = 34 * this.getWeaponScale('pulse') * (1 + pierceLv * 0.18);

    const spreadStep = 0.11;
    const startAngle = baseAngle - ((count - 1) * spreadStep) / 2;

    for (let i = 0; i < count; i++) {
      const a = startAngle + i * spreadStep;
      const { dmg, crit } = this.rollCrit(rawDmg);
      const b = this.bulletPool.acquire();
      b.active = true;
      b.kind = 'pulse';
      b.weapon = 'pulse';
      b.x = TURRET_X + Math.cos(a) * 34;
      b.y = TURRET_Y + Math.sin(a) * 34;
      b.prevX = b.x;
      b.prevY = b.y;
      b.vx = Math.cos(a) * speed;
      b.vy = Math.sin(a) * speed;
      b.dmg = dmg;
      b.radius = crit ? 7.5 : 6;
      b.pierce = pierce;
      b.ricochet = ricochet;
      b.splitCount = splitCount;
      b.isCrit = crit;
      b.color = crit ? '#fef08a' : this.skin.bulletColor;
      b.life = 1.6;
      b.hitIds.length = 0;
      this.bullets.push(b);
    }

    this.turretRecoil = 8;
    this.muzzleFlash = 1;
    this.audio.playSfx('pulse');
  }

  private fireMagmaVolley(lv: number): void {
    const shots = 1 + this.getSkillLevel('magma_volley');
    const baseDmg = (68 + (lv - 1) * 28) * this.getWeaponScale('magma');
    for (let i = 0; i < shots; i++) {
      const t = this.enemies[Math.floor(Math.random() * Math.min(this.enemies.length, 8))] ?? this.getPriorityTarget(false);
      if (!t) break;
      const a = Math.atan2(t.y - TURRET_Y, t.x - TURRET_X) + (i - (shots - 1) / 2) * 0.14;
      const b = this.bulletPool.acquire();
      b.active = true;
      b.kind = 'magma';
      b.weapon = 'magma';
      b.x = TURRET_X;
      b.y = TURRET_Y - 24;
      b.prevX = b.x;
      b.prevY = b.y;
      b.vx = Math.cos(a) * 520;
      b.vy = Math.sin(a) * 520;
      b.dmg = baseDmg;
      b.radius = 12;
      b.pierce = 0;
      b.ricochet = 0;
      b.splitCount = 0;
      b.isCrit = false;
      b.color = '#f97316';
      b.life = 2.1;
      b.hitIds.length = 0;
      this.bullets.push(b);
    }
    this.audio.playSfx('magma');
  }

  private fireCryoVolley(lv: number): void {
    const codexExtra = (this.codexLevels.cryo ?? 1) >= 5 ? 1 : 0;
    const count = 1 + Math.floor((lv - 1) / 2) + codexExtra;
    const baseDmg = (46 + (lv - 1) * 18) * this.getWeaponScale('cryo');
    const t = this.getPriorityTarget(false);
    const centerAngle = t ? Math.atan2(t.y - TURRET_Y, t.x - TURRET_X) : -Math.PI / 2;

    for (let i = 0; i < count; i++) {
      const a = centerAngle + (i - (count - 1) / 2) * 0.22;
      const b = this.bulletPool.acquire();
      b.active = true;
      b.kind = 'cryo';
      b.weapon = 'cryo';
      b.x = TURRET_X;
      b.y = TURRET_Y - 22;
      b.prevX = b.x;
      b.prevY = b.y;
      b.vx = Math.cos(a) * 610;
      b.vy = Math.sin(a) * 610;
      b.dmg = baseDmg;
      b.radius = 11;
      b.pierce = 6 + lv;
      b.ricochet = 0;
      b.splitCount = 0;
      b.isCrit = false;
      b.color = '#67e8f9';
      b.life = 1.9;
      b.hitIds.length = 0;
      this.bullets.push(b);
    }
    this.audio.playSfx('cryo');
  }

  private fireIonStrikes(lv: number): void {
    const stormLv = this.getSkillLevel('ion_storm');
    const chainLv = this.getSkillLevel('ion_chain');
    const codexChain = (this.codexLevels.ion ?? 1) >= 3 ? 1 : 0;
    const strikes = 1 + stormLv;
    const chainCount = 4 + chainLv * 3 + codexChain;
    const baseDmg = (64 + (lv - 1) * 26) * (1 + chainLv * 0.26) * this.getWeaponScale('ion');

    for (let s = 0; s < strikes; s++) {
      const primary = s === 0 ? this.getPriorityTarget(true) : this.enemies[Math.floor(Math.random() * this.enemies.length)];
      if (!primary) break;

      // Sky-to-target orbital bolt
      this.addJaggedLightning(primary.x + (Math.random() - 0.5) * 30, -10, primary.x, primary.y, '#c084fc', 3.6);
      this.shockwaves.push({
        x: primary.x,
        y: primary.y,
        radius: 8,
        maxRadius: 48,
        color: '#a78bfa',
        life: 0.26,
        maxLife: 0.26
      });

      const visited = new Set<number>();
      let current: EnemyEntity | null = primary;

      for (let hop = 0; hop < chainCount && current; hop++) {
        visited.add(current.id);
        const bonusVsAirOrShield = current.flying || current.kineticResist > 0.25 ? 1.5 : 1.0;
        const { dmg, crit } = this.rollCrit(baseDmg * bonusVsAirOrShield * Math.pow(0.92, hop));
        if (stormLv > 0 && !current.isBoss) {
          current.stunTimer = Math.max(current.stunTimer, 0.65);
        }
        this.damageEnemy(current, dmg, 'ion', '#c4b5fd', crit);

        // Find nearest unvisited enemy within 180px
        let next: EnemyEntity | null = null;
        let bestD = 185;
        for (const cand of this.enemies) {
          if (visited.has(cand.id) || cand.hp <= 0) continue;
          const d = Math.hypot(cand.x - current.x, cand.y - current.y);
          if (d < bestD) {
            bestD = d;
            next = cand;
          }
        }
        if (next) {
          this.addJaggedLightning(current.x, current.y, next.x, next.y, '#67e8f9', 2.4);
        }
        current = next;
      }
    }
    this.audio.playSfx('ion');
  }

  private addJaggedLightning(x1: number, y1: number, x2: number, y2: number, color: string, width: number): void {
    const segs = 6;
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightnings.push({ points: pts, life: 0.24, maxLife: 0.24, color, width });
  }

  private deployDrillers(lv: number): void {
    const count = 1 + this.getSkillLevel('driller_phalanx');
    const codexKb = (this.codexLevels.driller ?? 1) >= 3 ? 1.35 : 1;
    const codexDmg = (this.codexLevels.driller ?? 1) >= 5 ? 1.3 : 1;
    const dmg = (76 + (lv - 1) * 32) * codexDmg * this.getWeaponScale('driller');
    const leaveTrail = this.getSkillLevel('driller_trail') > 0;

    for (let i = 0; i < count; i++) {
      const laneFrac = (i + 1) / (count + 1);
      const x = LANE_MIN_X + 26 + laneFrac * (LANE_MAX_X - LANE_MIN_X - 52) + (Math.random() - 0.5) * 36;
      this.drillers.push({
        id: this.nextEntityId++,
        x,
        y: WALL_Y + 24,
        vy: -290,
        dmg,
        knockback: 54 * codexKb,
        radius: 30,
        trailCd: 0.08,
        leaveTrail,
        hitCooldowns: new Map()
      });
    }
    this.audio.playSfx('driller');
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < -40 || b.x > WORLD_W + 40 || b.y < -60 || b.y > WORLD_H + 40) {
        b.active = false;
        this.bulletPool.release(b);
        this.bullets.splice(i, 1);
        continue;
      }

      const nearby = this.grid.query(b.x, b.y, b.radius + 58, this.queryBuf);
      let consumed = false;

      for (let j = 0; j < nearby.length; j++) {
        const e = nearby[j];
        if (e.hp <= 0 || b.hitIds.includes(e.id)) continue;
        const rr = e.radius + b.radius;
        const dx = e.x - b.x;
        const dy = e.y - b.y;
        if (dx * dx + dy * dy <= rr * rr) {
          b.hitIds.push(e.id);
          this.onBulletHit(b, e);

          if (b.kind === 'magma') {
            consumed = true;
            break;
          }

          if (b.pierce > 0) {
            b.pierce--;
            b.dmg *= 0.92;
          } else if (b.ricochet > 0) {
            b.ricochet--;
            const next = this.findNearestEnemy(e.x, e.y, b.hitIds, 180);
            if (next) {
              const spd = Math.hypot(b.vx, b.vy);
              const ang = Math.atan2(next.y - b.y, next.x - b.x);
              b.vx = Math.cos(ang) * spd;
              b.vy = Math.sin(ang) * spd;
            } else {
              consumed = true;
              break;
            }
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        b.active = false;
        this.bulletPool.release(b);
        this.bullets.splice(i, 1);
      }
    }
  }

  private findNearestEnemy(x: number, y: number, excludeIds: number[], maxDist: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      if (e.hp <= 0 || excludeIds.includes(e.id)) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private onBulletHit(b: BulletEntity, e: EnemyEntity): void {
    if (b.kind === 'magma') {
      const infernoLv = this.getSkillLevel('magma_inferno');
      const codexRad = (this.codexLevels.magma ?? 1) >= 5 ? 1.2 : 1;
      const codexDur = (this.codexLevels.magma ?? 1) >= 3 ? 1.2 : 0;
      const radius = 66 * (1 + infernoLv * 0.32) * codexRad;
      const dur = 3.8 + infernoLv * 1.8 + codexDur;
      const burnDps = b.dmg * 0.42 * (1 + infernoLv * 0.5);

      this.screenShake = Math.max(this.screenShake, 7);
      this.shockwaves.push({
        x: b.x,
        y: b.y,
        radius: 12,
        maxRadius: radius,
        color: '#fb923c',
        life: 0.32,
        maxLife: 0.32
      });
      this.spawnBurst(b.x, b.y, '#fb923c', 16);

      // Direct blast damage
      for (const cand of this.enemies) {
        if (cand.hp <= 0) continue;
        if (Math.hypot(cand.x - b.x, cand.y - b.y) <= radius + cand.radius) {
          const { dmg, crit } = this.rollCrit(b.dmg);
          cand.burnTimer = Math.max(cand.burnTimer, 3.0);
          this.damageEnemy(cand, dmg, 'magma', '#fb923c', crit);
        }
      }

      // Leave persistent glowing lava pool
      if (this.magmaZones.length < 14) {
        this.magmaZones.push({
          x: b.x,
          y: b.y,
          radius: radius * 0.9,
          dps: burnDps,
          life: dur,
          maxLife: dur,
          tickTimer: 0.2,
          kind: 'magma'
        });
      }
      return;
    }

    if (b.kind === 'cryo') {
      e.chillTimer = Math.max(e.chillTimer, 3.4);
      const freezeLv = this.getSkillLevel('cryo_freeze');
      const codexFreeze = (this.codexLevels.cryo ?? 1) >= 3 ? 0.12 : 0;
      const freezeChance = (freezeLv === 1 ? 0.38 : freezeLv >= 2 ? 0.65 : 0.1) + codexFreeze;
      if (Math.random() < freezeChance) {
        e.freezeTimer = Math.max(e.freezeTimer, e.isBoss ? 0.85 : 2.0);
        this.shockwaves.push({
          x: e.x,
          y: e.y,
          radius: 8,
          maxRadius: 46,
          color: '#a5f3fc',
          life: 0.25,
          maxLife: 0.25
        });
      }
      this.spawnBurst(b.x, b.y, '#67e8f9', 6);
      const { dmg, crit } = this.rollCrit(b.dmg);
      this.damageEnemy(e, dmg, 'cryo', '#67e8f9', crit);
      return;
    }

    // Pulse / Split / Drone impact
    this.damageEnemy(e, b.dmg, b.weapon, b.isCrit ? '#fef08a' : b.color, b.isCrit);
    this.spawnBurst(b.x, b.y, b.color, b.kind === 'split' ? 3 : 5);

    // Secondary quantum split shards!
    if (b.kind === 'pulse' && b.splitCount > 0 && this.bullets.length < 380) {
      const shards = b.splitCount;
      for (let s = 0; s < shards; s++) {
        const ang = (Math.PI * 2 * s) / shards + Math.random() * 0.4;
        const sb = this.bulletPool.acquire();
        sb.active = true;
        sb.kind = 'split';
        sb.weapon = 'pulse';
        sb.x = e.x;
        sb.y = e.y;
        sb.prevX = e.x;
        sb.prevY = e.y;
        sb.vx = Math.cos(ang) * 560;
        sb.vy = Math.sin(ang) * 560;
        sb.dmg = b.dmg * 0.56;
        sb.radius = 4.5;
        sb.pierce = Math.max(0, this.getSkillLevel('pulse_pierce') - 1);
        sb.ricochet = 0;
        sb.splitCount = 0;
        sb.isCrit = false;
        sb.color = '#fbbf24';
        sb.life = 0.52;
        sb.hitIds.length = 0;
        sb.hitIds.push(e.id);
        this.bullets.push(sb);
      }
    }
  }

  private updateMagmaZones(dt: number): void {
    for (let i = this.magmaZones.length - 1; i >= 0; i--) {
      const z = this.magmaZones[i];
      z.life -= dt;
      z.tickTimer -= dt;
      if (z.life <= 0) {
        this.magmaZones.splice(i, 1);
        continue;
      }
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.35;
        for (const e of this.enemies) {
          if (e.hp <= 0 || e.flying) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
            e.burnTimer = Math.max(e.burnTimer, 1.0);
            this.damageEnemy(
              e,
              z.dps * 0.35,
              z.kind === 'plasma_trail' ? 'driller' : 'magma',
              z.kind === 'plasma_trail' ? '#fbbf24' : '#fb923c',
              false
            );
          }
        }
      }
    }
  }

  private updateDrillers(dt: number): void {
    const trailLv = this.getSkillLevel('driller_trail');
    for (let i = this.drillers.length - 1; i >= 0; i--) {
      const d = this.drillers[i];
      d.y += d.vy * dt;
      for (const [eid, cd] of d.hitCooldowns.entries()) {
        if (cd - dt <= 0) d.hitCooldowns.delete(eid);
        else d.hitCooldowns.set(eid, cd - dt);
      }

      if (d.leaveTrail) {
        d.trailCd -= dt;
        if (d.trailCd <= 0 && this.magmaZones.length < 18) {
          d.trailCd = 0.22;
          this.magmaZones.push({
            x: d.x,
            y: d.y + 24,
            radius: 34,
            dps: d.dmg * (0.4 + trailLv * 0.25),
            life: 3.4,
            maxLife: 3.4,
            tickTimer: 0.2,
            kind: 'plasma_trail'
          });
        }
      }

      for (const e of this.enemies) {
        if (e.hp <= 0 || e.flying) continue; // Drillers cannot crush airborne Mantises!
        if (d.hitCooldowns.has(e.id)) continue;
        if (Math.hypot(e.x - d.x, e.y - d.y) <= d.radius + e.radius) {
          d.hitCooldowns.set(e.id, 0.26);
          if (!e.isBoss) {
            e.y = Math.max(20, e.y - d.knockback);
          } else {
            e.y = Math.max(20, e.y - d.knockback * 0.22);
          }
          const { dmg, crit } = this.rollCrit(d.dmg);
          this.damageEnemy(e, dmg, 'driller', '#fbbf24', crit);
          this.spawnBurst(e.x, e.y, '#fbbf24', 8);
          this.screenShake = Math.max(this.screenShake, 4.5);
        }
      }

      if (d.y < -80) {
        this.drillers.splice(i, 1);
      }
    }
  }

  private updateDrones(dt: number): void {
    const droneLv = this.getSkillLevel('drone_unlock');
    if (droneLv <= 0 || this.drones.length === 0) return;

    const ocLv = this.getSkillLevel('drone_overclock');
    const codexRate = (this.codexLevels.drone ?? 1) >= 3 ? 1.2 : 1;
    const codexPierce = (this.codexLevels.drone ?? 1) >= 5 ? 1 : 0;
    const fireInterval = Math.max(0.11, (0.34 - droneLv * 0.03) / ((1 + ocLv * 0.32) * codexRate));
    const dmg = (24 + (droneLv - 1) * 10) * (1 + ocLv * 0.32) * this.getWeaponScale('drone');

    for (let i = 0; i < this.drones.length; i++) {
      const dr = this.drones[i];
      const phase = this.elapsed * 1.9 + (i * Math.PI * 2) / this.drones.length;
      const spreadX = this.drones.length === 1 ? 0 : (i - (this.drones.length - 1) / 2) * 140;
      dr.x = TURRET_X + spreadX + Math.sin(phase) * 44;
      dr.y = WALL_Y - 82 + Math.cos(phase * 1.4) * 16;
      if (dr.beamTimer > 0) dr.beamTimer = Math.max(0, dr.beamTimer - dt);

      dr.fireCd -= dt;
      if (dr.fireCd <= 0 && this.enemies.length > 0) {
        const target = this.getPriorityTarget(true);
        if (target) {
          dr.fireCd = fireInterval;
          dr.angle = Math.atan2(target.y - dr.y, target.x - dr.x);
          dr.beamX = target.x;
          dr.beamY = target.y;
          dr.beamTimer = 0.09;

          const bossMult = target.isBoss && ocLv > 0 ? 1.3 : 1;
          const { dmg: finalDmg, crit } = this.rollCrit(dmg * bossMult);
          this.damageEnemy(target, finalDmg, 'drone', '#22d3ee', crit);
          this.spawnBurst(target.x, target.y, '#22d3ee', 3);

          // Lv.5 Codex pierce bounces beam to 1 nearby enemy
          if (codexPierce > 0) {
            const extra = this.findNearestEnemy(target.x, target.y, [target.id], 110);
            if (extra) {
              this.damageEnemy(extra, finalDmg * 0.65, 'drone', '#22d3ee', false);
            }
          }
          this.audio.playSfx('drone');
        }
      }
    }
  }

  private updateOrbitalBeams(dt: number): void {
    for (let i = this.orbitalBeams.length - 1; i >= 0; i--) {
      const beam = this.orbitalBeams[i];
      beam.life -= dt;
      beam.tickTimer -= dt;
      if (beam.tickTimer <= 0) {
        beam.tickTimer = 0.16;
        this.screenShake = Math.max(this.screenShake, 8);
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          const e = this.enemies[k];
          if (e.hp <= 0) continue;
          if (!e.isBoss) e.y = Math.max(24, e.y - 26);
          this.damageEnemy(e, beam.dmgPerTick, 'ion', '#fef08a', true);
        }
      }
      if (beam.life <= 0) {
        this.orbitalBeams.splice(i, 1);
      }
    }
  }

  private updateAirdrops(dt: number): void {
    for (let i = this.airdrops.length - 1; i >= 0; i--) {
      const pod = this.airdrops[i];
      if (pod.claimed) {
        this.airdrops.splice(i, 1);
        continue;
      }
      pod.y += (pod.targetY - pod.y) * Math.min(1, dt * 6);
      pod.life -= dt;
      // Auto-collect after 2.6s so idle/one-handed players never miss an airdrop!
      if (pod.life <= 0) {
        this.claimAirdrop(pod);
        this.airdrops.splice(i, 1);
      }
    }
  }

  private claimAirdrop(pod: AirdropPod): void {
    if (pod.claimed) return;
    pod.claimed = true;
    this.spawnBurst(pod.x, pod.y, '#fbbf24', 18);
    this.openUpgradeModal('airdrop');
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }
      e.animPhase += dt * (e.flying ? 14 : 7);
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
      if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      if (e.burnTimer > 0) e.burnTimer = Math.max(0, e.burnTimer - dt);
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

      const immobilized = e.freezeTimer > 0 || e.stunTimer > 0;
      const slowMult = e.chillTimer > 0 ? 0.58 : 1;

      if (!immobilized) {
        if (e.y + e.radius < WALL_Y) {
          e.y += e.speed * slowMult * dt;
          if (e.flying) {
            e.x += Math.sin(e.animPhase * 0.35) * 44 * dt;
          } else {
            e.x += e.vx * dt;
          }
          if (e.x < LANE_MIN_X + e.radius) {
            e.x = LANE_MIN_X + e.radius;
            e.vx = Math.abs(e.vx);
          } else if (e.x > LANE_MAX_X - e.radius) {
            e.x = LANE_MAX_X - e.radius;
            e.vx = -Math.abs(e.vx);
          }
        } else {
          // Attacking the Holographic Shield Barrier
          e.attackCd -= dt;
          if (e.attackCd <= 0) {
            e.attackCd = e.isBoss ? 1.15 : 0.95;
            this.damageWall(e.wallDmg, e.x);
          }
        }

        // Boss special abilities (summoning swarms / toggling shield)
        if (e.isBoss && e.y > 70) {
          e.specialCd -= dt;
          if (e.specialCd <= 0) {
            e.specialCd = 7.5;
            const spawnKind: EnemyKind =
              e.kind === 'boss_matriarch'
                ? 'mantis'
                : e.kind === 'boss_overlord'
                  ? 'spore'
                  : 'beetle';
            if (this.enemies.length < 70) {
              this.spawnEnemy(spawnKind, false, Math.max(LANE_MIN_X + 30, e.x - 52), e.y + 24);
              this.spawnEnemy(spawnKind, false, Math.min(LANE_MAX_X - 30, e.x + 52), e.y + 24);
              this.spawnText(e.x, e.y - e.radius - 10, '⚡ 母巢增援！', '#e879f9', 1.1);
            }
          }
        }
      }
    }
  }

  private damageWall(amount: number, hitX: number): void {
    this.wallHp = Math.max(0, this.wallHp - amount);
    this.wallFlash = 1;
    this.screenShake = Math.max(this.screenShake, 8);
    this.audio.playSfx('shieldHit');
    this.spawnBurst(hitX, WALL_Y, '#f43f5e', 10);
    this.spawnText(hitX, WALL_Y - 14, `-${amount}`, '#fb7185', 1.12);

    if (this.wallHp <= 0) {
      if (!this.reviveUsed) {
        this.modal = 'revive';
        this.paused = true;
        this.audio.playSfx('defeat');
        this.callbacks.onModalOpen('revive', this.getSnapshot());
      } else {
        this.finishBattle(false);
      }
    }
  }

  private damageEnemy(e: EnemyEntity, rawDmg: number, weapon: WeaponId, color: string, isCrit: boolean): void {
    if (e.hp <= 0) return;
    let dmg = rawDmg;

    // Kinetic shield resistance (encourages elemental / skill counters!)
    if ((weapon === 'pulse' || weapon === 'driller') && e.kineticResist > 0) {
      dmg *= 1 - e.kineticResist;
    }

    // Elemental weakness bonus
    if (e.elementWeakness && e.elementWeakness === weapon) {
      dmg *= 1.35;
    }

    // Cryo Shatter vulnerability amplification
    const shatterLv = this.getSkillLevel('cryo_shatter');
    if (shatterLv > 0 && (e.chillTimer > 0 || e.freezeTimer > 0)) {
      dmg *= 1 + shatterLv * 0.35;
    }

    // Meta Boss/Elite damage bonus
    if ((e.isBoss || e.isElite) && this.meta.bossDmgPct > 0) {
      dmg *= 1 + this.meta.bossDmgPct;
    }

    // Tactical manual lock-on bonus
    if (this.lockedEnemyId === e.id) {
      dmg *= 1.15;
    }

    const dealt = Math.max(1, Math.round(dmg));
    e.hp -= dealt;
    e.flashTimer = 0.085;
    this.dpsStats[weapon] += dealt;

    if (isCrit) this.audio.playSfx('crit');
    this.spawnText(
      e.x + (Math.random() - 0.5) * 22,
      e.y - e.radius * 0.7,
      isCrit ? `${dealt}!` : `${dealt}`,
      isCrit ? '#fef08a' : color,
      isCrit ? 1.24 : 0.94
    );

    if (e.hp <= 0) {
      this.onEnemyKilled(e);
    }
  }

  private onEnemyKilled(e: EnemyEntity): void {
    this.kills++;
    this.score += e.isBoss ? 2500 : e.isElite ? 600 : 50 + this.wave * 10;
    this.creditsEarned += e.credits;

    const ultSpeed = 1 + this.getSkillLevel('overdrive_charge') * 0.42;
    this.ultimateCharge = Math.min(100, this.ultimateCharge + (e.isBoss ? 35 : e.isElite ? 14 : 2.1) * ultSpeed);

    // Chip affix: heal shield wall on kill
    if (this.meta.killHealWall > 0 && this.wallHp < this.wallMaxHp) {
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + this.meta.killHealWall);
    }

    const accent = ENEMY_ARCHETYPES[e.kind].accentColor;
    this.spawnBurst(e.x, e.y, accent, e.isBoss ? 38 : e.isElite ? 22 : 10);
    if (e.isBoss || e.isElite) {
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: e.isBoss ? 180 : 100,
        color: accent,
        life: 0.45,
        maxLife: 0.45
      });
      this.screenShake = Math.max(this.screenShake, e.isBoss ? 18 : 10);
    }

    // Volatile Spore splits into 2 mini Crystal Beetles!
    if (e.kind === 'spore' && this.enemies.length < 78) {
      const m1 = this.spawnEnemy('beetle', false, Math.max(LANE_MIN_X + 24, e.x - 24), e.y);
      const m2 = this.spawnEnemy('beetle', false, Math.min(LANE_MAX_X - 24, e.x + 24), e.y);
      m1.hp = Math.round(m1.hp * 0.55);
      m1.maxHp = m1.hp;
      m2.hp = Math.round(m2.hp * 0.55);
      m2.maxHp = m2.hp;
    }

    // Spawn magnetic XP gem
    if (this.xpGems.length < 95) {
      const g = this.gemPool.acquire();
      g.active = true;
      g.x = e.x;
      g.y = e.y;
      g.vx = (Math.random() - 0.5) * 90;
      g.vy = -50 - Math.random() * 50;
      g.xp = e.xp;
      g.credits = e.credits;
      g.age = 0;
      this.xpGems.push(g);
    } else {
      this.addXp(e.xp);
    }

    // Elite & Endless Boss drop Orbital Supply Pod!
    if (e.isElite || (e.isBoss && this.stage.isEndless)) {
      this.airdrops.push({
        x: Math.min(LANE_MAX_X - 40, Math.max(LANE_MIN_X + 40, e.x)),
        y: Math.max(60, e.y - 120),
        targetY: Math.min(WALL_Y - 120, Math.max(220, e.y)),
        life: 2.2,
        claimed: false
      });
      this.spawnText(e.x, e.y - 26, '📦 轨道空投补给！', '#fbbf24', 1.28);
    }

    if (e.isBoss) {
      this.bossKills++;
      this.spawnText(e.x, e.y - 34, `🏆 领主击破！`, '#fef08a', 1.55);
    }
  }

  private addXp(amount: number): void {
    this.xp += amount * (1 + this.meta.xpGainPct);
    while (this.xp >= this.nextXp) {
      this.xp -= this.nextXp;
      this.level++;
      // Snappy early progression (Lv2 at 26 XP, Lv3 at 48 XP -> 2 upgrades in first 30s!)
      this.nextXp = Math.round(this.nextXp * 1.28 + 18);
      this.openUpgradeModal('levelup');
    }
  }

  private updateXpGems(dt: number): void {
    for (let i = this.xpGems.length - 1; i >= 0; i--) {
      const g = this.xpGems[i];
      g.age += dt;
      if (g.age < 0.24) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vy += 280 * dt;
      } else {
        const dx = TURRET_X - g.x;
        const dy = TURRET_Y - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 26) {
          this.addXp(g.xp);
          this.audio.playSfx('gem');
          g.active = false;
          this.gemPool.release(g);
          this.xpGems.splice(i, 1);
          continue;
        }
        const pull = 460 + g.age * 480;
        g.x += (dx / dist) * pull * dt;
        g.y += (dy / dist) * pull * dt;
      }
    }
  }

  private updateVisualFx(dt: number): void {
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const prog = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * (0.15 + 0.85 * Math.sqrt(Math.max(0, prog)));
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) {
        p.active = false;
        this.particlePool.release(p);
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) {
        t.active = false;
        this.textPool.release(t);
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 240) break;
      const p = this.particlePool.acquire();
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.size = 2.2 + Math.random() * 3.8;
      p.color = color;
      p.maxLife = 0.24 + Math.random() * 0.28;
      p.life = p.maxLife;
      p.glow = true;
      this.particles.push(p);
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, scale = 1): void {
    if (this.floatingTexts.length >= 60) return;
    const ft = this.textPool.acquire();
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -48;
    ft.text = text;
    ft.color = color;
    ft.scale = scale;
    ft.maxLife = 0.62;
    ft.life = 0.62;
    this.floatingTexts.push(ft);
  }

  private finishBattle(victory: boolean): void {
    this.running = false;
    this.paused = true;
    this.modal = victory ? 'victory' : 'defeat';
    this.callbacks.onBossStateChange(false);
    this.audio.playSfx(victory ? 'victory' : 'defeat');
    if (victory) {
      this.audio.playVoice('victory');
    }

    const waveBonusCredits = this.stage.isEndless
      ? this.wave * 32
      : victory
        ? this.stage.rewardCredits
        : Math.round((this.wave / this.stage.totalWaves) * this.stage.rewardCredits * 0.55);
    const totalCredits = this.creditsEarned + waveBonusCredits;

    const shardsEarned = this.stage.isEndless
      ? Math.max(1, Math.floor(this.wave / 2) + this.bossKills * 3)
      : victory
        ? this.stage.rewardShards
        : Math.max(1, Math.floor((this.wave / this.stage.totalWaves) * this.stage.rewardShards * 0.5));

    const summary: BattleResultSummary = {
      victory,
      stageId: this.stage.id,
      stageName: this.stage.name,
      waveReached: this.wave,
      totalWaves: this.stage.totalWaves,
      kills: this.kills,
      bossKills: this.bossKills,
      durationSec: Math.round(this.elapsed),
      creditsEarned: totalCredits,
      shardsEarned,
      score: this.score + (victory ? 5000 : 0),
      dpsStats: { ...this.dpsStats },
      skillsBuilt: Object.entries(this.skillLevels)
        .filter(([, lv]) => lv > 0)
        .map(([id, level]) => ({ id, level }))
    };

    this.callbacks.onModalOpen(this.modal, this.getSnapshot(), summary);
  }

  public getSnapshot(): BattleSnapshot {
    const boss = this.enemies.find((e) => e.isBoss);
    return {
      running: this.running,
      paused: this.paused,
      modal: this.modal,
      stageId: this.stage.id,
      stageName: this.stage.name,
      wave: this.wave,
      totalWaves: this.stage.totalWaves,
      isEndless: Boolean(this.stage.isEndless),
      wallHp: Math.round(this.wallHp),
      wallMaxHp: this.wallMaxHp,
      level: this.level,
      xp: Math.round(this.xp),
      nextXp: this.nextXp,
      ultimateCharge: Math.round(this.ultimateCharge),
      kills: this.kills,
      score: this.score,
      creditsEarned: this.creditsEarned,
      elapsed: Number(this.elapsed.toFixed(1)),
      enemyCount: this.enemies.length,
      bulletCount: this.bullets.length,
      activeBoss: boss
        ? {
            name: ENEMY_ARCHETYPES[boss.kind].name,
            title: ENEMY_ARCHETYPES[boss.kind].title,
            hp: Math.max(0, Math.round(boss.hp)),
            maxHp: boss.maxHp,
            accent: ENEMY_ARCHETYPES[boss.kind].accentColor
          }
        : null,
      bossBannerText: this.bossBannerText,
      bossBannerTimer: this.bossBannerTimer,
      skillLevels: { ...this.skillLevels },
      dpsStats: { ...this.dpsStats },
      choices: [...this.currentChoices],
      reviveUsed: this.reviveUsed,
      freeRerollsLeft: this.freeRerollsLeft,
      lockedEnemyId: this.lockedEnemyId
    };
  }
}
