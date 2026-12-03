import { SpriteBank } from '../assets/sprites';
import { AudioEngine } from '../audio/audioEngine';
import { ENEMY_ARCHETYPES } from '../data/enemies';
import {
  CHIP_SLOT_INFO,
  computeMetaBonuses,
  MECHA_SKINS,
  RARITY_META,
  rollChip
} from '../data/meta';
import { getSkillCard, WEAPON_META, type WeaponId } from '../data/skills';
import { getStageById, STAGES } from '../data/stages';
import { BattleEngine } from '../engine/battleEngine';
import { BattleRenderer } from '../engine/renderer';
import {
  WORLD_H,
  WORLD_W,
  type BattleModalType,
  type BattleResultSummary,
  type BattleSnapshot
} from '../engine/types';
import { showRewardedAd, type AdPlacement, type AdPlacementConfig } from '../platform/adSdk';
import { loadSave, persistSave, type ChipSlotId, type SaveData } from '../platform/storage';

type LobbyTab = 'campaign' | 'chips' | 'codex' | 'skins' | 'gallery';

const GALLERY_ITEMS = [
  {
    id: 'key_art',
    title: '效果图 01 · 《星际火力网》商业主视觉海报',
    desc: '星核机甲堡垒 + 浮游双翼 + 全系弹幕大战紫晶母巢巨兽',
    src: './assets/art/key_art_poster.webp',
    wide: false
  },
  {
    id: 'amethyst',
    title: '效果图 02 · 第1关 紫晶裂谷前哨俯视战场',
    desc: '暗曜石六角战道 + 紫晶悬崖 + 底部能量护盾平台',
    src: './assets/art/bg_amethyst_canyon.webp',
    wide: false
  },
  {
    id: 'magma',
    title: '效果图 03 · 第2/5关 熔核星环栈桥战场',
    desc: '铆接重钢高架桥 + 两侧炽热熔岩裂谷 + 堡垒导能管',
    src: './assets/art/bg_magma_viaduct.webp',
    wide: false
  },
  {
    id: 'cryo',
    title: '效果图 04 · 第3/4关 冰渊晶脉要塞战场',
    desc: '极寒深海玄武岩战道 + 蓝晶冰川壁垒 + 霜冻防线',
    src: './assets/art/bg_cryo_fortress.webp',
    wide: false
  },
  {
    id: 'units',
    title: '效果图 05 · 核心机甲武装与异星虫潮角色设定总览',
    desc: '星核炮台 / 浮游翼炮 / 磁悬浮钻机 / 晶壳甲虫 / 酸液飞螳 / 紫晶母巢领主',
    src: './assets/art/xeno_boss_showcase.webp',
    wide: true
  }
];

export class GameApp {
  private root: HTMLElement;
  private save: SaveData;
  private audio = new AudioEngine();
  private sprites = new SpriteBank();
  private renderer = new BattleRenderer(this.sprites);

  private screen: 'lobby' | 'battle' = 'lobby';
  private activeTab: LobbyTab = 'campaign';
  private showDps = true;

  private engine: BattleEngine | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private lastResult: BattleResultSummary | null = null;
  private resultDoubled = false;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.save = loadSave();
    this.audio.setMuted(this.save.muted);
    this.audio.setBgmMuted(this.save.bgmMuted);

    // Preload background images immediately
    STAGES.forEach((s) => this.sprites.getBackground(s.bgAsset));

    // Unlock audio cleanly on first interaction
    window.addEventListener(
      'pointerdown',
      () => {
        this.audio.unlock();
        if (this.screen === 'lobby') this.audio.setBgmMode('lobby');
      },
      { once: true }
    );

    // Keyboard shortcuts (Space = Ultimate, Esc/P = Pause, 1/2/3 = Pick Skill)
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'battle' || !this.engine) return;
      if (e.code === 'Space' && this.engine.modal === 'none') {
        e.preventDefault();
        this.engine.triggerUltimate();
      } else if (e.code === 'Escape' || e.key === 'p' || e.key === 'P') {
        this.engine.togglePause();
      } else if (this.engine.modal === 'levelup' || this.engine.modal === 'airdrop') {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < this.engine.currentChoices.length) {
          this.engine.selectSkillChoice(this.engine.currentChoices[idx].id);
        }
      }
    });

    this.renderShell();
    this.renderLobby();
    this.registerPlaytestBridge();
  }

  private renderShell(): void {
    this.root.innerHTML = `<div class="phone-shell" id="phone-shell"><div id="screen-mount" style="flex:1;display:flex;flex-direction:column;min-height:0;position:relative;"></div><div id="toast-layer"></div></div>`;
  }

  private get shell(): HTMLElement {
    return document.getElementById('screen-mount')!;
  }

  private get shellFrame(): HTMLElement {
    return document.getElementById('phone-shell')!;
  }

  private saveNow(): void {
    persistSave(this.save);
  }

  private showToast(msg: string): void {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    layer.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    layer.appendChild(el);
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      if (layer.contains(el)) el.remove();
    }, 2400);
  }

  private async runAd(placement: AdPlacement, onReward: () => void): Promise<void> {
    const res = await showRewardedAd(placement, (cfg, resolve) => {
      this.openSimulatedAdModal(cfg, resolve);
    });
    if (res.completed) {
      this.save.stats.adsWatched++;
      this.saveNow();
      onReward();
    }
  }

  private openSimulatedAdModal(cfg: AdPlacementConfig, resolve: (ok: boolean) => void): void {
    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop';
    overlay.style.zIndex = '50';
    let remaining = 2;

    overlay.innerHTML = `
      <div class="modal-box" style="border-color:#fbbf24;text-align:center;">
        <div style="font-size:11px;color:#94a3b8;letter-spacing:1px;">IAA 商业激励视频模拟接口（微信/抖音自动桥接原生广告）</div>
        <div class="modal-title">📺 ${cfg.title}</div>
        <div style="font-size:13px;color:#fde68a;background:rgba(251,191,36,0.12);padding:10px;border-radius:12px;border:1px solid rgba(251,191,36,0.35);">
          奖励：${cfg.rewardDesc}
        </div>
        <div style="height:8px;background:#1e293b;border-radius:99px;overflow:hidden;">
          <div id="ad-prog" style="height:100%;width:15%;background:linear-gradient(90deg,#38bdf8,#fbbf24);transition:width 1s linear;"></div>
        </div>
        <div id="ad-cd" style="font-size:12px;color:#cbd5e1;">激励发放倒计时 ${remaining}s...</div>
        <div class="modal-btn-grid">
          <button class="btn-secondary" id="ad-cancel">取消</button>
          <button class="btn-primary" id="ad-claim" disabled>等待完成...</button>
        </div>
      </div>
    `;
    this.shell.appendChild(overlay);

    const progEl = overlay.querySelector('#ad-prog') as HTMLElement;
    const cdEl = overlay.querySelector('#ad-cd') as HTMLElement;
    const claimBtn = overlay.querySelector('#ad-claim') as HTMLButtonElement;
    const cancelBtn = overlay.querySelector('#ad-cancel') as HTMLButtonElement;

    requestAnimationFrame(() => {
      progEl.style.width = '55%';
    });

    const timer = window.setInterval(() => {
      remaining--;
      if (remaining > 0) {
        cdEl.textContent = `激励发放倒计时 ${remaining}s...`;
        progEl.style.width = '90%';
      } else {
        window.clearInterval(timer);
        progEl.style.width = '100%';
        cdEl.textContent = '✅ 激励验证通过，立即领取奖励！';
        claimBtn.disabled = false;
        claimBtn.textContent = '🎁 领取奖励';
      }
    }, 900);

    cancelBtn.onclick = () => {
      window.clearInterval(timer);
      overlay.remove();
      resolve(false);
    };
    claimBtn.onclick = () => {
      window.clearInterval(timer);
      overlay.remove();
      resolve(true);
    };
  }

  // =========================================================================
  // LOBBY SCREEN & 5 COMMERCIAL META TABS
  // =========================================================================
  private renderLobby(): void {
    this.screen = 'lobby';
    this.stopBattleLoop();
    this.audio.setBgmMode('lobby');
    const meta = computeMetaBonuses(this.save);
    const today = new Date().toISOString().slice(0, 10);
    const canDaily = this.save.dailyClaimedDate !== today;

    this.shell.innerHTML = `
      <div class="lobby-screen">
        <div class="lobby-bg" style="background-image:url('./assets/art/key_art_poster.webp')"></div>
        <div class="lobby-scrim"></div>
        <div class="lobby-content">
          <div class="top-bar">
            <div class="res-group">
              <div class="res-pill" title="星际信用点">
                <span>🪙</span>
                <span id="res-credits">${this.save.credits}</span>
                <button class="res-plus" id="btn-supply">+领</button>
              </div>
              <div class="res-pill" title="星核碎片">
                <span>💎</span>
                <span id="res-shards">${this.save.starShards}</span>
              </div>
              <div class="res-pill" title="出击能源">
                <span>⚡</span>
                <span>${this.save.energy}/${this.save.maxEnergy}</span>
              </div>
            </div>
            <div class="res-group">
              ${canDaily ? `<button class="icon-btn" id="btn-daily" style="border-color:#fbbf24;color:#fde047;">🎁签到</button>` : ''}
              <button class="icon-btn" id="btn-bgm" title="背景音乐开关" style="opacity:${this.save.bgmMuted ? '0.45' : '1'};">🎵</button>
              <button class="icon-btn" id="btn-mute" title="全局声音开关">${this.save.muted ? '🔇' : '🔊'}</button>
            </div>
          </div>

          <div class="tab-body" id="lobby-tab-body"></div>

          <div class="bottom-nav">
            <button class="nav-item ${this.activeTab === 'campaign' ? 'active' : ''}" data-tab="campaign">
              <span class="nav-ic">⚔️</span><span>闯关</span>
            </button>
            <button class="nav-item ${this.activeTab === 'chips' ? 'active' : ''}" data-tab="chips">
              <span class="nav-ic">🧬</span><span>芯片</span>
            </button>
            <button class="nav-item ${this.activeTab === 'codex' ? 'active' : ''}" data-tab="codex">
              <span class="nav-ic">📘</span><span>图鉴</span>
            </button>
            <button class="nav-item ${this.activeTab === 'skins' ? 'active' : ''}" data-tab="skins">
              <span class="nav-ic">🎨</span><span>涂装</span>
            </button>
            <button class="nav-item ${this.activeTab === 'gallery' ? 'active' : ''}" data-tab="gallery">
              <span class="nav-ic">🖼️</span><span>设定</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // Wire top buttons
    this.shell.querySelector('#btn-bgm')?.addEventListener('click', () => {
      this.save.bgmMuted = !this.save.bgmMuted;
      this.audio.setBgmMuted(this.save.bgmMuted);
      this.saveNow();
      this.renderLobby();
      this.showToast(this.save.bgmMuted ? '🎵 已关闭背景音乐' : '🎵 已开启 Lyria 3.5 科幻原声音乐');
    });

    this.shell.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      this.saveNow();
      this.renderLobby();
    });

    this.shell.querySelector('#btn-supply')?.addEventListener('click', () => {
      this.audio.playSfx('uiClick');
      void this.runAd('lobby_supply', () => {
        this.save.credits += 350;
        this.save.starShards += 6;
        this.save.energy = Math.min(this.save.maxEnergy, this.save.energy + 10);
        this.saveNow();
        this.audio.playSfx('forge');
        this.showToast('🎁 已领取星际空投：+350🪙 +6💎 +10⚡');
        this.renderLobby();
      });
    });

    this.shell.querySelector('#btn-daily')?.addEventListener('click', () => {
      this.save.dailyClaimedDate = today;
      this.save.credits += 280;
      this.save.starShards += 5;
      this.save.energy = this.save.maxEnergy;
      this.saveNow();
      this.audio.playSfx('forge');
      this.showToast('🎉 每日签到成功：+280🪙 +5💎 能源已回满！');
      this.renderLobby();
    });

    // Wire bottom nav
    this.shell.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playSfx('uiClick');
        this.activeTab = (btn as HTMLElement).dataset.tab as LobbyTab;
        this.renderLobby();
      });
    });

    const body = this.shell.querySelector('#lobby-tab-body') as HTMLElement;
    if (this.activeTab === 'campaign') this.renderCampaignTab(body, meta.powerRating);
    else if (this.activeTab === 'chips') this.renderChipsTab(body, meta.powerRating);
    else if (this.activeTab === 'codex') this.renderCodexTab(body);
    else if (this.activeTab === 'skins') this.renderSkinsTab(body);
    else this.renderGalleryTab(body);
  }

  private isStageUnlocked(stageId: number): boolean {
    if (stageId === 1) return true;
    if (stageId === 6) return this.save.highestClearedStage >= 1; // Endless unlocks after Stage 1
    return stageId <= this.save.highestClearedStage + 1;
  }

  private renderCampaignTab(body: HTMLElement, powerRating: number): void {
    const st = getStageById(this.save.selectedStageId);
    const unlocked = this.isStageUnlocked(st.id);
    const cleared = !st.isEndless && this.save.highestClearedStage >= st.id;
    const bossDef = ENEMY_ARCHETYPES[st.bossKind];
    const idx = STAGES.findIndex((s) => s.id === st.id);

    const chipCards = (['cpu', 'reactor', 'wing', 'engine'] as ChipSlotId[])
      .map((slot) => {
        const chip = this.save.equippedChips[slot];
        const rMeta = RARITY_META[chip.rarity];
        return `
          <div class="chip-mini" style="border-color:${rMeta.border};background:${rMeta.bg};">
            <div class="chip-mini-top">
              <span style="color:${rMeta.color}">${CHIP_SLOT_INFO[slot].icon} ${CHIP_SLOT_INFO[slot].name}</span>
              <span style="color:${rMeta.color}">${rMeta.name}</span>
            </div>
            <div class="chip-mini-affix">${chip.affix.label}</div>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div class="brand-header">
        <div class="brand-title">星际火力网</div>
        <div class="brand-sub">STARFIRE GRID · XENO FRONTIER</div>
        <div class="power-badge">⚔️ 机甲综合战力 ${powerRating} &nbsp;|&nbsp; 🏆 已通关 ${this.save.highestClearedStage}/5 关</div>
      </div>

      <div class="glass-card stage-card">
        <div class="stage-banner-row">
          <button class="stage-nav-btn" id="stage-prev" ${idx <= 0 ? 'disabled' : ''}>◀</button>
          <div class="stage-title-box">
            <div class="stage-name">${st.name}</div>
            <div class="stage-sub">${st.subtitle} · ${st.isEndless ? `最高波次 W${this.save.bestEndlessWave}` : `共 ${st.totalWaves} 波`}</div>
          </div>
          <button class="stage-nav-btn" id="stage-next" ${idx >= STAGES.length - 1 ? 'disabled' : ''}>▶</button>
        </div>

        <div class="stage-preview-row">
          <img class="stage-thumb" src="${st.bgAsset}" alt="${st.name}" />
          <div class="stage-info-col">
            <div class="tag-row">
              ${
                cleared
                  ? `<span class="tag-pill cleared">✓ 已首通</span>`
                  : unlocked
                    ? `<span class="tag-pill" style="border-color:#fbbf24;color:#fde68a;">🔥 可挑战</span>`
                    : `<span class="tag-pill locked">🔒 通关前置关卡解锁</span>`
              }
              ${st.enemyTags.map((t) => `<span class="tag-pill">${t}</span>`).join('')}
            </div>

            <div class="boss-mini-card">
              <img src="./assets/art/portrait_boss.webp" alt="${bossDef.name}" />
              <div>
                <div class="boss-mini-name">👑 ${bossDef.name}</div>
                <div class="boss-mini-desc">${bossDef.traitText}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="tactical-tip" style="margin-top:8px;">💡 ${st.tacticalTip}</div>
      </div>

      <div class="glass-card">
        <div class="section-head">
          <div class="section-title">🧬 已装载机甲芯片词条</div>
          <button class="link-btn" id="goto-chips">纳米洗练重构 →</button>
        </div>
        <div class="chip-mini-grid">${chipCards}</div>
      </div>

      <div class="cta-row">
        <button class="btn-primary" id="btn-deploy" ${!unlocked ? 'disabled' : ''}>
          ${
            !unlocked
              ? `🔒 需通关第 ${st.id === 6 ? 1 : st.id - 1} 关`
              : `🎯 出击闯关 ${st.energyCost > 0 ? `<span class="cost-chip">-${st.energyCost}⚡</span>` : `<span class="cost-chip">免费</span>`}`
          }
        </button>
      </div>
    `;

    body.querySelector('#stage-prev')?.addEventListener('click', () => {
      if (idx > 0) {
        this.audio.playSfx('uiClick');
        this.save.selectedStageId = STAGES[idx - 1].id;
        this.saveNow();
        this.renderLobby();
      }
    });
    body.querySelector('#stage-next')?.addEventListener('click', () => {
      if (idx < STAGES.length - 1) {
        this.audio.playSfx('uiClick');
        this.save.selectedStageId = STAGES[idx + 1].id;
        this.saveNow();
        this.renderLobby();
      }
    });
    body.querySelector('#goto-chips')?.addEventListener('click', () => {
      this.audio.playSfx('uiClick');
      this.activeTab = 'chips';
      this.renderLobby();
    });
    body.querySelector('#btn-deploy')?.addEventListener('click', () => {
      if (!unlocked) return;
      if (this.save.energy < st.energyCost) {
        this.showToast('⚡ 能源不足！点击顶部「+领」免费补充能源');
        return;
      }
      this.save.energy -= st.energyCost;
      this.save.stats.totalRuns++;
      this.saveNow();
      this.startBattle(st.id);
    });
  }

  private renderChipsTab(body: HTMLElement, powerRating: number): void {
    const slots: ChipSlotId[] = ['cpu', 'reactor', 'wing', 'engine'];
    const cardsHtml = slots
      .map((slot) => {
        const chip = this.save.equippedChips[slot];
        const info = CHIP_SLOT_INFO[slot];
        const rMeta = RARITY_META[chip.rarity];
        return `
          <div class="meta-card" style="border-color:${rMeta.border};">
            <div class="meta-row">
              <div>
                <div style="font-size:14px;font-weight:900;color:${rMeta.color};">${info.icon} ${chip.name}</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${info.role}</div>
              </div>
              <span class="tag-pill" style="color:${rMeta.color};border-color:${rMeta.border};background:${rMeta.bg};">${rMeta.name}</span>
            </div>
            <div style="font-size:12.5px;font-weight:800;color:#f8fafc;background:rgba(2,6,23,0.6);padding:7px 9px;border-radius:9px;">
              ✦ ${chip.affix.label}
            </div>
            <div class="meta-actions">
              <button class="small-btn gold" data-reforge="${slot}">🧬 洗练 (2💎 + 80🪙)</button>
              <button class="small-btn" data-ad-reforge="${slot}" style="border-color:#fbbf24;color:#fde68a;">📺 免费精良+洗练</button>
            </div>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div class="glass-card" style="text-align:center;">
        <div style="font-size:15px;font-weight:900;color:#67e8f9;">🧬 机甲芯片 & 纳米模组重构</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">洗练四大核心芯片，最高可出【传说/绝世】开局齐射+1、预装熔核/电弧词条！</div>
        <div class="power-badge">⚔️ 当前战力 ${powerRating}</div>
      </div>
      ${cardsHtml}
    `;

    body.querySelectorAll('[data-reforge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = (btn as HTMLElement).dataset.reforge as ChipSlotId;
        if (this.save.starShards < 2 || this.save.credits < 80) {
          this.showToast('💎 碎片或信用点不足，可闯关或点击免费洗练！');
          return;
        }
        this.save.starShards -= 2;
        this.save.credits -= 80;
        const rolled = rollChip(slot, 'common');
        this.save.equippedChips[slot] = rolled;
        this.saveNow();
        this.audio.playSfx('forge');
        this.showToast(`✨ 重构成功：[${RARITY_META[rolled.rarity].name}] ${rolled.affix.label}`);
        this.renderLobby();
      });
    });

    body.querySelectorAll('[data-ad-reforge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = (btn as HTMLElement).dataset.adReforge as ChipSlotId;
        void this.runAd('chip_free_reforge', () => {
          const rolled = rollChip(slot, 'rare');
          this.save.equippedChips[slot] = rolled;
          this.saveNow();
          this.audio.playSfx('forge');
          this.showToast(`👑 精良保底重构：[${RARITY_META[rolled.rarity].name}] ${rolled.affix.label}`);
          this.renderLobby();
        });
      });
    });
  }

  private renderCodexTab(body: HTMLElement): void {
    const weapons: WeaponId[] = ['pulse', 'magma', 'cryo', 'ion', 'driller', 'drone'];

    const items = weapons
      .map((wid) => {
        const meta = WEAPON_META[wid];
        const lv = this.save.codexLevels[wid] ?? 1;
        const costCredits = 120 * lv;
        const costShards = lv >= 3 ? lv - 1 : 0;
        const canAfford = this.save.credits >= costCredits && this.save.starShards >= costShards;
        return `
          <div class="meta-card">
            <div class="meta-row">
              <div style="display:flex;align-items:center;gap:9px;">
                <div class="codex-emblem" style="border:1.5px solid ${meta.color};box-shadow:0 0 12px ${meta.color}44;">${meta.icon}</div>
                <div>
                  <div style="font-size:14px;font-weight:900;color:${meta.color};">${meta.name} <span style="color:#fff;">Lv.${lv}</span></div>
                  <div style="font-size:11px;color:#94a3b8;">永久伤害 +${(lv - 1) * 14}%</div>
                </div>
              </div>
              <button class="small-btn gold" data-up-weapon="${wid}" ${!canAfford || lv >= 10 ? 'disabled' : ''}>
                ${lv >= 10 ? '已满级' : `升级 <span class="cost-chip" style="padding:1px 5px;font-size:10px;">${costCredits}🪙${costShards > 0 ? `+${costShards}💎` : ''}</span>`}
              </button>
            </div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.4;">${meta.desc}</div>
            <div style="display:flex;flex-direction:column;gap:3px;font-size:10.5px;">
              <div style="color:${lv >= 3 ? '#34d399' : '#64748b'};">${lv >= 3 ? '✓' : '○'} ${meta.milestone3}</div>
              <div style="color:${lv >= 5 ? '#fbbf24' : '#64748b'};">${lv >= 5 ? '✓' : '○'} ${meta.milestone5}</div>
            </div>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div class="glass-card" style="text-align:center;">
        <div style="font-size:15px;font-weight:900;color:#67e8f9;">📘 星际武装图鉴升级</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">永久提升六大武装基础倍率，升至 Lv.3 / Lv.5 解锁局内常驻质变特效！</div>
      </div>
      ${items}
    `;

    body.querySelectorAll('[data-up-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wid = (btn as HTMLElement).dataset.upWeapon as WeaponId;
        const lv = this.save.codexLevels[wid] ?? 1;
        const costCredits = 120 * lv;
        const costShards = lv >= 3 ? lv - 1 : 0;
        if (this.save.credits < costCredits || this.save.starShards < costShards || lv >= 10) return;
        this.save.credits -= costCredits;
        this.save.starShards -= costShards;
        this.save.codexLevels[wid] = lv + 1;
        this.saveNow();
        this.audio.playSfx('forge');
        this.showToast(`⬆️ ${WEAPON_META[wid].name} 升级至 Lv.${lv + 1}！`);
        this.renderLobby();
      });
    });
  }

  private renderSkinsTab(body: HTMLElement): void {
    const cards = MECHA_SKINS.map((sk) => {
      const unlocked = this.save.unlockedSkins.includes(sk.id);
      const equipped = this.save.selectedSkinId === sk.id;
      const canBuy = this.save.credits >= sk.costCredits && this.save.starShards >= sk.costShards;
      return `
        <div class="meta-card" style="border-color:${equipped ? sk.accentColor : 'rgba(148,163,184,0.22)'};">
          <div class="meta-row">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="skin-swatch" style="background:linear-gradient(135deg,${sk.primaryColor},${sk.accentColor});"></div>
              <div>
                <div style="font-size:14px;font-weight:900;color:${sk.accentColor};">${sk.name}</div>
                <div style="font-size:11px;color:#94a3b8;">${sk.subtitle}</div>
              </div>
            </div>
            ${
              equipped
                ? `<span class="tag-pill cleared">已穿戴</span>`
                : unlocked
                  ? `<button class="small-btn" data-equip-skin="${sk.id}">穿戴</button>`
                  : `<button class="small-btn gold" data-buy-skin="${sk.id}" ${!canBuy ? 'disabled' : ''}>解锁 ${sk.costCredits}🪙+${sk.costShards}💎</button>`
            }
          </div>
          <div style="font-size:11.5px;color:#e2e8f0;">${sk.desc}</div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div class="glass-card" style="text-align:center;">
        <div style="font-size:15px;font-weight:900;color:#fde68a;">🎨 机甲堡垒涂装库</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">解锁涂装自动叠加全局攻击力加成，战斗内炮塔与脉冲弹幕同步换色！</div>
      </div>
      ${cards}
    `;

    body.querySelectorAll('[data-equip-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.save.selectedSkinId = (btn as HTMLElement).dataset.equipSkin!;
        this.saveNow();
        this.audio.playSfx('uiClick');
        this.renderLobby();
      });
    });

    body.querySelectorAll('[data-buy-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.buySkin!;
        const sk = MECHA_SKINS.find((s) => s.id === id);
        if (!sk) return;
        if (this.save.credits < sk.costCredits || this.save.starShards < sk.costShards) return;
        this.save.credits -= sk.costCredits;
        this.save.starShards -= sk.costShards;
        this.save.unlockedSkins.push(sk.id);
        this.save.selectedSkinId = sk.id;
        this.saveNow();
        this.audio.playSfx('levelUp');
        this.showToast(`🎉 已解锁并穿戴「${sk.name}」！`);
        this.renderLobby();
      });
    });
  }

  private renderGalleryTab(body: HTMLElement): void {
    const tiles = GALLERY_ITEMS.map(
      (item) => `
      <div class="gallery-card ${item.wide ? 'wide' : ''}" data-gallery="${item.id}">
        <img src="${item.src}" alt="${item.title}" />
        <div class="gallery-caption">${item.title}</div>
      </div>
    `
    ).join('');

    body.innerHTML = `
      <div class="glass-card" style="text-align:center;">
        <div style="font-size:15px;font-weight:900;color:#67e8f9;">🖼️ 商业级美术设定集（5张全合规原画）</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">100% 原创星际科幻世界观，点击任意效果图可全屏高清鉴赏</div>
      </div>
      <div class="gallery-grid">${tiles}</div>
    `;

    body.querySelectorAll('[data-gallery]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = (card as HTMLElement).dataset.gallery;
        const item = GALLERY_ITEMS.find((g) => g.id === id);
        if (!item) return;
        this.audio.playSfx('uiClick');
        const ov = document.createElement('div');
        ov.className = 'modal-backdrop';
        ov.innerHTML = `
          <div class="modal-box">
            <div class="modal-title" style="font-size:15px;">${item.title}</div>
            <img class="lightbox-img" src="${item.src}" alt="${item.title}" />
            <div style="font-size:12px;color:#cbd5e1;text-align:center;">${item.desc}</div>
            <button class="btn-secondary" id="close-lb">关闭预览</button>
          </div>
        `;
        ov.querySelector('#close-lb')?.addEventListener('click', () => ov.remove());
        ov.addEventListener('click', (e) => {
          if (e.target === ov) ov.remove();
        });
        this.shell.appendChild(ov);
      });
    });
  }

  // =========================================================================
  // BATTLE SCREEN & LIVE LOOP
  // =========================================================================
  public startBattle(stageId: number): void {
    this.screen = 'battle';
    this.resultDoubled = false;
    this.lastResult = null;
    this.audio.unlock();
    this.audio.setBgmMode('battle');

    this.shell.innerHTML = `
      <div class="battle-screen" id="battle-screen">
        <canvas id="battle-canvas"></canvas>

        <div class="battle-top-hud">
          <div class="hud-row">
            <div class="hud-badge" id="hud-wave">波次 1/10</div>
            <div class="hud-badge" id="hud-kills">击杀 0</div>
            <div style="display:flex;gap:5px;">
              <button class="icon-btn" id="btn-dps" title="实时伤害统计">📊</button>
              <button class="icon-btn" id="btn-spd">⏩ ${this.save.gameSpeed}x</button>
              <button class="icon-btn" id="btn-bmute">${this.save.muted ? '🔇' : '🔊'}</button>
              <button class="icon-btn" id="btn-pause">⏸</button>
            </div>
          </div>
          <div class="xp-bar-wrap">
            <div class="xp-bar-fill" id="hud-xp-fill"></div>
            <div class="xp-bar-label" id="hud-xp-lbl">Lv.1 · 0 / 26 XP</div>
          </div>
          <div class="boss-hp-panel" id="hud-boss-box" style="display:none;">
            <div class="boss-hp-head">
              <span id="hud-boss-name">👑 紫晶母巢巨兽</span>
              <span id="hud-boss-hp">100%</span>
            </div>
            <div class="boss-hp-track">
              <div class="boss-hp-fill" id="hud-boss-fill" style="width:100%;"></div>
            </div>
          </div>
        </div>

        <div class="boss-warning-banner" id="hud-boss-banner" style="display:none;"></div>
        <div class="dps-panel" id="hud-dps-panel" style="display:${this.showDps ? 'block' : 'none'};"></div>

        <div class="battle-bottom-hud">
          <div class="build-strip" id="hud-build-strip"></div>
          <div class="wall-hp-row">
            <div class="wall-hp-track">
              <div class="wall-hp-fill" id="hud-wall-fill" style="width:100%;"></div>
              <div class="wall-hp-text" id="hud-wall-text">🛡️ 1600 / 1600</div>
            </div>
            <button class="ult-btn" id="btn-ult">⚡ 歼灭 30%</button>
          </div>
        </div>

        <div id="battle-modal-mount"></div>
      </div>
    `;

    this.canvas = document.getElementById('battle-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.resizeCanvas();
    window.addEventListener('resize', this.handleResize);

    // Canvas click/tap -> tactical focus-fire lock or airdrop collect
    this.canvas.addEventListener('pointerdown', (ev) => {
      if (!this.engine || !this.canvas) return;
      this.audio.unlock();
      const rect = this.canvas.getBoundingClientRect();
      const wx = ((ev.clientX - rect.left) / rect.width) * WORLD_W;
      const wy = ((ev.clientY - rect.top) / rect.height) * WORLD_H;
      this.engine.handleTapWorld(wx, wy);
    });

    // HUD buttons
    document.getElementById('btn-spd')?.addEventListener('click', () => {
      this.save.gameSpeed = this.save.gameSpeed === 1 ? 2 : 1;
      this.saveNow();
      this.engine?.setSpeed(this.save.gameSpeed);
      const b = document.getElementById('btn-spd');
      if (b) b.textContent = `⏩ ${this.save.gameSpeed}x`;
      this.audio.playSfx('uiClick');
    });

    document.getElementById('btn-dps')?.addEventListener('click', () => {
      this.showDps = !this.showDps;
      const p = document.getElementById('hud-dps-panel');
      if (p) p.style.display = this.showDps ? 'block' : 'none';
      this.audio.playSfx('uiClick');
    });

    document.getElementById('btn-bmute')?.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      this.saveNow();
      const b = document.getElementById('btn-bmute');
      if (b) b.textContent = this.save.muted ? '🔇' : '🔊';
    });

    document.getElementById('btn-pause')?.addEventListener('click', () => {
      this.audio.playSfx('uiClick');
      this.engine?.togglePause();
    });

    document.getElementById('btn-ult')?.addEventListener('click', () => {
      this.engine?.triggerUltimate();
    });

    this.engine = new BattleEngine(this.save, stageId, this.audio, {
      onHudUpdate: (snap) => this.updateBattleHud(snap),
      onModalOpen: (type, snap, result) => this.renderBattleModal(type, snap, result),
      onBossStateChange: (active) => {
        if (this.screen === 'battle') {
          this.audio.setBgmMode(active ? 'boss' : 'battle');
        }
      }
    });

    this.lastTs = performance.now();
    this.startBattleLoop();
  }

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private resizeCanvas(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = WORLD_W * dpr;
    this.canvas.height = WORLD_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private startBattleLoop(): void {
    this.stopBattleLoop();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (this.engine && this.ctx) {
        this.engine.step(dt);
        this.renderer.render(this.ctx, this.engine);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopBattleLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
  }

  private updateBattleHud(snap: BattleSnapshot): void {
    const waveEl = document.getElementById('hud-wave');
    const killsEl = document.getElementById('hud-kills');
    const xpFill = document.getElementById('hud-xp-fill');
    const xpLbl = document.getElementById('hud-xp-lbl');
    const wallFill = document.getElementById('hud-wall-fill');
    const wallText = document.getElementById('hud-wall-text');
    const ultBtn = document.getElementById('btn-ult');
    const bossBox = document.getElementById('hud-boss-box');
    const bossName = document.getElementById('hud-boss-name');
    const bossHp = document.getElementById('hud-boss-hp');
    const bossFill = document.getElementById('hud-boss-fill');
    const bossBanner = document.getElementById('hud-boss-banner');
    const dpsPanel = document.getElementById('hud-dps-panel');
    const buildStrip = document.getElementById('hud-build-strip');

    if (waveEl) {
      waveEl.textContent = snap.isEndless ? `无尽 W${snap.wave}` : `波次 ${snap.wave}/${snap.totalWaves}`;
    }
    if (killsEl) killsEl.textContent = `击杀 ${snap.kills}`;
    if (xpFill) xpFill.style.width = `${Math.min(100, (snap.xp / Math.max(1, snap.nextXp)) * 100)}%`;
    if (xpLbl) xpLbl.textContent = `Lv.${snap.level} · ${snap.xp}/${snap.nextXp} XP`;

    const hpPct = Math.max(0, (snap.wallHp / Math.max(1, snap.wallMaxHp)) * 100);
    if (wallFill) {
      wallFill.style.width = `${hpPct}%`;
      wallFill.classList.toggle('low', hpPct < 30);
    }
    if (wallText) wallText.textContent = `🛡️ 防线护盾 ${snap.wallHp} / ${snap.wallMaxHp}`;

    if (ultBtn) {
      const ready = snap.ultimateCharge >= 100;
      ultBtn.classList.toggle('ready', ready);
      ultBtn.textContent = ready ? '⚡ 释放歼灭炮！' : `⚡ 歼灭 ${snap.ultimateCharge}%`;
    }

    if (bossBox && bossName && bossHp && bossFill) {
      if (snap.activeBoss) {
        bossBox.style.display = 'block';
        bossName.textContent = `👑 ${snap.activeBoss.name}`;
        const pct = Math.max(0, (snap.activeBoss.hp / Math.max(1, snap.activeBoss.maxHp)) * 100);
        bossHp.textContent = `${snap.activeBoss.hp} (${pct.toFixed(0)}%)`;
        bossFill.style.width = `${pct}%`;
      } else {
        bossBox.style.display = 'none';
      }
    }

    if (bossBanner) {
      if (snap.bossBannerTimer > 0 && snap.bossBannerText) {
        bossBanner.style.display = 'block';
        bossBanner.textContent = snap.bossBannerText;
      } else {
        bossBanner.style.display = 'none';
      }
    }

    if (dpsPanel && this.showDps) {
      const entries = (Object.entries(snap.dpsStats) as [WeaponId, number][])
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]);
      const total = entries.reduce((acc, [, v]) => acc + v, 0) || 1;
      dpsPanel.innerHTML =
        `<div style="font-weight:900;color:#38bdf8;margin-bottom:2px;">📊 实时伤害统计</div>` +
        entries
          .slice(0, 5)
          .map(([wid, dmg]) => {
            const m = WEAPON_META[wid];
            const pct = Math.round((dmg / total) * 100);
            const kStr = dmg >= 1000 ? `${(dmg / 1000).toFixed(1)}k` : `${Math.round(dmg)}`;
            return `
              <div class="dps-row">
                <div class="dps-row-head"><span>${m.icon}${m.shortName}</span><span>${kStr} (${pct}%)</span></div>
                <div class="dps-bar"><div style="width:${pct}%;background:${m.color};"></div></div>
              </div>
            `;
          })
          .join('');
    }

    if (buildStrip) {
      const pills = Object.entries(snap.skillLevels)
        .filter(([, lv]) => lv > 0)
        .map(([id, lv]) => {
          const c = getSkillCard(id);
          return `<span class="build-pill">${c.icon} ${c.shortName} Lv.${lv}</span>`;
        })
        .join('');
      buildStrip.innerHTML = pills || `<span class="build-pill">⚡ 脉冲主炮 Lv.1 · 点击异星虫可锁定集火</span>`;
    }
  }

  private renderBattleModal(
    type: BattleModalType,
    snap: BattleSnapshot,
    result?: BattleResultSummary
  ): void {
    const mount = document.getElementById('battle-modal-mount');
    if (!mount) return;
    if (type === 'none') {
      mount.innerHTML = '';
      return;
    }

    if (type === 'levelup' || type === 'airdrop') {
      const isAirdrop = type === 'airdrop';
      const cardsHtml = snap.choices
        .map((c) => {
          const nextLv = (snap.skillLevels[c.id] ?? 0) + 1;
          return `
            <button class="skill-card ${c.rarity}" data-pick="${c.id}">
              <div class="skill-card-ic">${c.icon}</div>
              <div style="flex:1;min-width:0;">
                <div class="skill-card-head">
                  <span>${c.name}</span>
                  <span class="skill-card-lv">Lv.${nextLv}</span>
                  <span class="skill-card-tag">${c.tag}</span>
                </div>
                <div class="skill-card-desc">${c.desc(nextLv)}</div>
              </div>
            </button>
          `;
        })
        .join('');

      mount.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-title">${isAirdrop ? '📦 精英轨道空投补给！' : `⬆️ 指挥官升级 · Lv.${snap.level}`}</div>
            <div class="modal-sub">${isAirdrop ? '免费任选 1 项空投核心，或激活三倍补给全部收下' : '选择 1 项星核词条，构建满屏弹幕质变流派'}</div>
            <div class="skill-cards-col">${cardsHtml}</div>
            <div class="modal-btn-grid">
              <button class="btn-secondary" id="btn-reroll">
                ${snap.freeRerollsLeft > 0 ? `🎲 免费刷新 (${snap.freeRerollsLeft})` : '📺 激励刷新池'}
              </button>
              <button class="btn-ad" id="btn-take-all">👑 三个全都要 (📺)</button>
            </div>
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-pick]').forEach((el) => {
        el.addEventListener('click', () => {
          this.engine?.selectSkillChoice((el as HTMLElement).dataset.pick!);
        });
      });

      mount.querySelector('#btn-reroll')?.addEventListener('click', () => {
        if (!this.engine) return;
        if (this.engine.freeRerollsLeft > 0) {
          this.engine.rerollSkillChoices(true);
        } else {
          void this.runAd('skill_reroll', () => {
            this.engine?.rerollSkillChoices(false);
          });
        }
      });

      mount.querySelector('#btn-take-all')?.addEventListener('click', () => {
        void this.runAd(isAirdrop ? 'airdrop_triple' : 'skill_take_all', () => {
          this.engine?.takeAllSkillChoices();
          this.showToast('👑 三个全都要！战力瞬间飙升！');
        });
      });
      return;
    }

    if (type === 'revive') {
      mount.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box" style="border-color:#fb7185;text-align:center;">
            <div class="modal-title" style="color:#fda4af;">🚨 防线护盾濒临崩溃！</div>
            <div class="modal-sub">已坚守至第 ${snap.wave} 波，现在撤离太可惜了！</div>
            <div style="font-size:12.5px;color:#e0f2fe;background:rgba(56,189,248,0.12);padding:10px;border-radius:12px;">
              激活紧急星核重构：<strong>护盾回满 100% + 冲击波清屏击退</strong>！
            </div>
            <button class="btn-primary" id="btn-revive-ad">📺 满血清屏复活（限 1 次）</button>
            <button class="btn-secondary" id="btn-give-up">放弃撤离，结算战利品</button>
          </div>
        </div>
      `;
      mount.querySelector('#btn-revive-ad')?.addEventListener('click', () => {
        void this.runAd('battle_revive', () => {
          this.engine?.reviveBattle();
        });
      });
      mount.querySelector('#btn-give-up')?.addEventListener('click', () => {
        this.engine?.acceptDefeat();
      });
      return;
    }

    if (type === 'pause') {
      const built = Object.entries(snap.skillLevels)
        .filter(([, lv]) => lv > 0)
        .map(([id, lv]) => {
          const c = getSkillCard(id);
          return `<span class="tag-pill">${c.icon} ${c.name} Lv.${lv}</span>`;
        })
        .join('');
      mount.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box" style="text-align:center;">
            <div class="modal-title">⏸ 战术暂停</div>
            <div class="modal-sub">${snap.stageName} · 波次 ${snap.wave}</div>
            <div class="tag-row" style="justify-content:center;">${built || '<span class="tag-pill">星核脉冲炮 Lv.1</span>'}</div>
            <button class="btn-primary" id="btn-resume">▶ 继续战斗</button>
            <div class="modal-btn-grid">
              <button class="btn-secondary" id="btn-restart">🔄 重新开局</button>
              <button class="btn-secondary" id="btn-quit">🏠 返回大厅</button>
            </div>
          </div>
        </div>
      `;
      mount.querySelector('#btn-resume')?.addEventListener('click', () => this.engine?.togglePause());
      mount.querySelector('#btn-restart')?.addEventListener('click', () => this.startBattle(snap.stageId));
      mount.querySelector('#btn-quit')?.addEventListener('click', () => this.renderLobby());
      return;
    }

    if ((type === 'victory' || type === 'defeat') && result) {
      this.lastResult = result;
      this.applyBattleResultToSave(result);

      const hpPct = snap.wallHp / Math.max(1, snap.wallMaxHp);
      const stars = result.victory ? (hpPct >= 0.7 ? '★★★' : hpPct >= 0.35 ? '★★☆' : '★☆☆') : '☆☆☆';
      const dpsEntries = (Object.entries(result.dpsStats) as [WeaponId, number][])
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]);
      const totalDmg = dpsEntries.reduce((a, [, v]) => a + v, 0) || 1;
      const dpsHtml = dpsEntries
        .map(([wid, dmg]) => {
          const m = WEAPON_META[wid];
          const pct = Math.round((dmg / totalDmg) * 100);
          return `
            <div class="dps-row" style="font-size:11px;">
              <div class="dps-row-head"><span>${m.icon} ${m.name}</span><span>${Math.round(dmg)} (${pct}%)</span></div>
              <div class="dps-bar" style="height:6px;"><div style="width:${pct}%;background:${m.color};"></div></div>
            </div>
          `;
        })
        .join('');

      const nextStageId = result.victory && result.stageId < 5 ? result.stageId + 1 : null;

      mount.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box" style="border-color:${result.victory ? '#fbbf24' : '#fb7185'};">
            <div class="modal-title" style="color:${result.victory ? '#fde047' : '#fda4af'};">
              ${result.victory ? '🏆 异星防线坚守成功！' : '💥 防线失守 · 战术撤离'}
            </div>
            <div style="text-align:center;font-size:24px;color:#fbbf24;letter-spacing:6px;margin:-4px 0;">${stars}</div>
            <div class="modal-sub">${result.stageName} · 耗时 ${result.durationSec}s</div>

            <div class="result-stats-grid">
              <div class="stat-tile"><div class="stat-val">W${result.waveReached}</div><div class="stat-lbl">到达波次</div></div>
              <div class="stat-tile"><div class="stat-val">${result.kills}</div><div class="stat-lbl">击杀虫群</div></div>
              <div class="stat-tile"><div class="stat-val" style="color:#fbbf24;">+${result.creditsEarned}🪙</div><div class="stat-lbl">获得信用点</div></div>
            </div>

            <div style="display:flex;justify-content:center;gap:12px;font-size:13px;font-weight:900;color:#67e8f9;background:rgba(56,189,248,0.1);padding:7px;border-radius:10px;">
              <span>💎 获得星核碎片 +${result.shardsEarned}</span>
              <span>🏅 战绩分 ${result.score}</span>
            </div>

            <div style="background:rgba(2,6,23,0.55);padding:9px;border-radius:12px;">
              <div style="font-size:11px;font-weight:900;color:#38bdf8;margin-bottom:4px;">📊 本局火力贡献报告</div>
              ${dpsHtml}
            </div>

            <button class="btn-ad" id="btn-double-reward" ${this.resultDoubled ? 'disabled' : ''}>
              ${this.resultDoubled ? '✅ 已领取双倍战利品！' : '📺 战利品双倍提取 (+' + result.creditsEarned + '🪙 +' + result.shardsEarned + '💎)'}
            </button>

            <div class="modal-btn-grid">
              <button class="btn-secondary" id="btn-back-lobby">🏠 返回大厅养成</button>
              <button class="btn-primary" id="btn-next-or-retry" style="padding:11px;">
                ${nextStageId ? `🚀 挑战第${nextStageId}关` : '🔄 再战一局'}
              </button>
            </div>
          </div>
        </div>
      `;

      mount.querySelector('#btn-double-reward')?.addEventListener('click', () => {
        if (this.resultDoubled || !this.lastResult) return;
        void this.runAd('result_double', () => {
          this.resultDoubled = true;
          this.save.credits += this.lastResult!.creditsEarned;
          this.save.starShards += this.lastResult!.shardsEarned;
          this.saveNow();
          this.audio.playSfx('forge');
          this.showToast(`🎉 双倍提取成功：额外 +${this.lastResult!.creditsEarned}🪙 +${this.lastResult!.shardsEarned}💎`);
          const b = mount.querySelector('#btn-double-reward') as HTMLButtonElement | null;
          if (b) {
            b.disabled = true;
            b.textContent = '✅ 已领取双倍战利品！';
          }
        });
      });

      mount.querySelector('#btn-back-lobby')?.addEventListener('click', () => this.renderLobby());
      mount.querySelector('#btn-next-or-retry')?.addEventListener('click', () => {
        const targetId = nextStageId ?? result.stageId;
        this.save.selectedStageId = targetId;
        this.saveNow();
        this.startBattle(targetId);
      });
    }
  }

  private applyBattleResultToSave(result: BattleResultSummary): void {
    this.save.credits += result.creditsEarned;
    this.save.starShards += result.shardsEarned;
    this.save.stats.totalKills += result.kills;
    this.save.stats.totalBossKills += result.bossKills;

    if (result.stageId === 6) {
      this.save.bestEndlessWave = Math.max(this.save.bestEndlessWave, result.waveReached);
      this.save.bestEndlessScore = Math.max(this.save.bestEndlessScore, result.score);
    } else if (result.victory) {
      this.save.highestClearedStage = Math.max(this.save.highestClearedStage, result.stageId);
      if (result.stageId < 5) {
        this.save.selectedStageId = result.stageId + 1;
      }
    }
    this.saveNow();
  }

  private registerPlaytestBridge(): void {
    (window as unknown as Record<string, unknown>).__OHMYGAME_PLAYTEST__ = {
      snapshot: () => ({
        screen: this.screen,
        activeTab: this.activeTab,
        credits: this.save.credits,
        starShards: this.save.starShards,
        highestClearedStage: this.save.highestClearedStage,
        battle: this.engine?.getSnapshot() ?? null
      }),
      startStage: (id: number) => this.startBattle(id),
      triggerUltimate: () => this.engine?.triggerUltimate() ?? false,
      step: (ms: number) => {
        if (!this.engine) return;
        const steps = Math.max(1, Math.ceil(ms / 16));
        const dt = ms / 1000 / steps;
        for (let i = 0; i < steps; i++) this.engine.step(dt);
      },
      reset: () => this.renderLobby()
    };
  }
}
