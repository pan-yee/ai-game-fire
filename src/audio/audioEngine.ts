/**
 * Commercial-Grade Hybrid Audio Engine for STARFIRE GRID.
 * - Real studio BGM generated via OhMyGame Studio (Lyria 3.5): bgm_lobby.mp3 & bgm_battle.mp3
 *   with Boss Overdrive tempo surge (1.07x) and automatic procedural synthwave fallback.
 * - Real Chinese Tactical Commander voiceovers generated via OhMyGame Studio (Gemini 3.8 Flash TTS):
 *   vo_boss_warning.mp3 & vo_victory.mp3 with automatic BGM ducking.
 * - 17 zero-latency Web Audio API procedural combat & UI SFX.
 */

export type BgmMode = 'off' | 'lobby' | 'battle' | 'boss';

export type VoiceKind = 'boss_warning' | 'victory';

export type SfxKind =
  | 'pulse'
  | 'magma'
  | 'cryo'
  | 'ion'
  | 'driller'
  | 'drone'
  | 'crit'
  | 'shieldHit'
  | 'gem'
  | 'levelUp'
  | 'bossWarn'
  | 'ultimate'
  | 'airdrop'
  | 'victory'
  | 'defeat'
  | 'uiClick'
  | 'forge';

const BGM_URLS: Record<'lobby' | 'battle', string> = {
  lobby: './assets/audio/bgm_lobby.mp3',
  battle: './assets/audio/bgm_battle.mp3'
};

const VOICE_URLS: Record<VoiceKind, string> = {
  boss_warning: './assets/audio/vo_boss_warning.mp3',
  victory: './assets/audio/vo_victory.mp3'
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  private muted = false;
  private bgmMuted = false;
  private bgmMode: BgmMode = 'off';

  // Studio Lyria 3.5 HTMLAudio tracks (streamed with seamless looping)
  private bgmTracks: Partial<Record<'lobby' | 'battle', HTMLAudioElement>> = {};
  private activeTrackKey: 'lobby' | 'battle' | null = null;
  private usingStudioBgm = false;
  private duckTimer: number | null = null;
  private duckFactor = 1;

  // Voiceover elements (Gemini 3.8 Flash TTS)
  private voiceClips: Partial<Record<VoiceKind, HTMLAudioElement>> = {};

  // Fallback procedural synthwave sequencer (activates only if MP3 cannot play)
  private bgmTimer: number | null = null;
  private step = 0;
  private lastSfxTime = new Map<SfxKind, number>();
  private unlocked = false;

  constructor() {
    this.initMediaElements();
  }

  private initMediaElements(): void {
    try {
      (['lobby', 'battle'] as const).forEach((k) => {
        const el = new Audio(BGM_URLS[k]);
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0.34;
        this.bgmTracks[k] = el;
      });
      (['boss_warning', 'victory'] as const).forEach((k) => {
        const el = new Audio(VOICE_URLS[k]);
        el.preload = 'auto';
        el.volume = 0.92;
        this.voiceClips[k] = el;
      });
    } catch {
      // Fallback safely in non-audio headless environments
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGains();
  }

  public setBgmMuted(bgmMuted: boolean): void {
    this.bgmMuted = bgmMuted;
    this.syncGains();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  public unlock(): void {
    this.unlocked = true;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain.connect(this.masterGain);
        this.bgmGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.syncGains();
    if (this.bgmMode !== 'off') {
      this.applyBgmPlayback();
    }
  }

  private syncGains(): void {
    if (this.masterGain && this.bgmGain && this.sfxGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.75, now, 0.02);
      this.sfxGain.gain.setTargetAtTime(0.84, now, 0.02);
      this.bgmGain.gain.setTargetAtTime(
        this.bgmMuted || this.usingStudioBgm ? 0 : 0.24 * this.duckFactor,
        now,
        0.05
      );
    }

    const bgmSilent = this.muted || this.bgmMuted;
    for (const [key, el] of Object.entries(this.bgmTracks)) {
      if (!el) continue;
      el.muted = bgmSilent;
      const baseVol = key === 'lobby' ? 0.3 : this.bgmMode === 'boss' ? 0.4 : 0.34;
      el.volume = Math.max(0, Math.min(1, baseVol * this.duckFactor));
      if (key === 'battle') {
        el.playbackRate = this.bgmMode === 'boss' ? 1.07 : 1.0;
      }
    }

    for (const el of Object.values(this.voiceClips)) {
      if (el) el.muted = this.muted;
    }
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.applyBgmPlayback();
  }

  private applyBgmPlayback(): void {
    if (this.bgmMode === 'off') {
      this.stopAllStudioBgm();
      this.stopFallbackBgm();
      return;
    }

    const targetKey: 'lobby' | 'battle' = this.bgmMode === 'lobby' ? 'lobby' : 'battle';
    const targetTrack = this.bgmTracks[targetKey];

    // Switch active studio Lyria 3.5 track
    if (this.activeTrackKey && this.activeTrackKey !== targetKey) {
      const prev = this.bgmTracks[this.activeTrackKey];
      if (prev) {
        prev.pause();
        prev.currentTime = 0;
      }
    }
    this.activeTrackKey = targetKey;

    if (targetTrack && this.unlocked) {
      this.syncGains();
      const playPromise = targetTrack.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.usingStudioBgm = true;
            this.stopFallbackBgm();
            this.syncGains();
          })
          .catch(() => {
            this.usingStudioBgm = false;
            this.startFallbackBgm();
          });
      }
    } else if (this.unlocked) {
      this.usingStudioBgm = false;
      this.startFallbackBgm();
    }
  }

  private stopAllStudioBgm(): void {
    this.activeTrackKey = null;
    for (const el of Object.values(this.bgmTracks)) {
      if (el) {
        el.pause();
        el.currentTime = 0;
      }
    }
  }

  private startFallbackBgm(): void {
    this.stopFallbackBgm();
    if (this.bgmMode === 'off') return;
    this.step = 0;
    const intervalMs = this.bgmMode === 'lobby' ? 250 : this.bgmMode === 'boss' ? 108 : 122;
    this.bgmTimer = window.setInterval(() => this.tickFallbackBgm(), intervalMs);
  }

  private stopFallbackBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playVoice(kind: VoiceKind): void {
    if (this.muted) return;
    this.unlock();
    const clip = this.voiceClips[kind];
    if (!clip) return;
    try {
      clip.currentTime = 0;
      clip.muted = false;
      clip.volume = 0.94;
      // Gently duck BGM while the Chinese Commander voice line plays, restore cleanly on end
      this.duckFactor = 0.28;
      this.syncGains();
      const restore = () => {
        this.duckFactor = 1;
        this.syncGains();
      };
      clip.onended = restore;
      if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
      this.duckTimer = window.setTimeout(restore, 6500);
      void clip.play().catch(() => restore());
    } catch {
      // Ignore playback blocks
    }
  }

  private tickFallbackBgm(): void {
    if (
      this.usingStudioBgm ||
      this.muted ||
      this.bgmMuted ||
      !this.ctx ||
      !this.bgmGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const s = this.step++;

    if (this.bgmMode === 'lobby') {
      const arp = [146.83, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0];
      const freq = arp[s % arp.length];
      this.playTone(freq, 'triangle', 0.22, 0.07, this.bgmGain, now, freq * 1.003);
      if (s % 8 === 0) {
        const bass = [73.42, 65.41, 58.27, 65.41][(s / 8) % 4];
        this.playTone(bass, 'sine', 1.4, 0.14, this.bgmGain, now);
      }
      return;
    }

    const isBoss = this.bgmMode === 'boss';
    const bassSeq = isBoss
      ? [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 65.41, 58.27, 58.27, 73.42, 58.27, 82.41, 87.31, 98.0, 82.41]
      : [73.42, 73.42, 146.83, 73.42, 65.41, 65.41, 130.81, 65.41, 58.27, 58.27, 116.54, 58.27, 82.41, 82.41, 110.0, 98.0];
    this.playTone(bassSeq[s % 16], 'sawtooth', 0.11, isBoss ? 0.12 : 0.09, this.bgmGain, now, bassSeq[s % 16] * 0.99);

    if (s % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isBoss ? 148 : 132, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      g.gain.setValueAtTime(isBoss ? 0.24 : 0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    if (s % 2 === 1) {
      this.playNoise(0.03, 0.045, 7200, this.bgmGain, now);
    }
  }

  public playSfx(kind: SfxKind): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    const nowMs = performance.now();
    const minGap = kind === 'pulse' || kind === 'drone' ? 42 : kind === 'gem' ? 35 : 22;
    const prev = this.lastSfxTime.get(kind) ?? 0;
    if (nowMs - prev < minGap) return;
    this.lastSfxTime.set(kind, nowMs);

    const now = this.ctx.currentTime;
    const out = this.sfxGain;

    switch (kind) {
      case 'pulse':
        this.playTone(460 + Math.random() * 80, 'triangle', 0.055, 0.09, out, now, 130);
        break;
      case 'drone':
        this.playTone(960 + Math.random() * 140, 'sine', 0.045, 0.055, out, now, 480);
        break;
      case 'magma':
        this.playTone(135, 'sawtooth', 0.28, 0.2, out, now, 32);
        this.playNoise(0.22, 0.16, 480, out, now);
        break;
      case 'cryo':
        this.playTone(1320, 'sine', 0.14, 0.09, out, now, 620);
        this.playTone(1760, 'triangle', 0.1, 0.06, out, now + 0.02, 2240);
        break;
      case 'ion':
        this.playTone(1040, 'square', 0.12, 0.09, out, now, 280);
        this.playNoise(0.08, 0.11, 3600, out, now);
        break;
      case 'driller':
        this.playTone(95, 'sawtooth', 0.26, 0.16, out, now, 155);
        break;
      case 'crit':
        this.playTone(880, 'triangle', 0.08, 0.085, out, now, 1320);
        break;
      case 'shieldHit':
        this.playTone(190, 'sawtooth', 0.14, 0.18, out, now, 70);
        break;
      case 'gem':
        this.playTone(740 + Math.random() * 240, 'sine', 0.06, 0.045, out, now, 1180);
        break;
      case 'levelUp':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
          this.playTone(f, 'triangle', 0.16, 0.13, out, now + idx * 0.06)
        );
        break;
      case 'airdrop':
        [440, 587.33, 880, 1174.66].forEach((f, idx) =>
          this.playTone(f, 'sine', 0.18, 0.14, out, now + idx * 0.055)
        );
        break;
      case 'bossWarn':
        for (let i = 0; i < 3; i++) {
          this.playTone(440, 'sawtooth', 0.2, 0.15, out, now + i * 0.26, 220);
        }
        break;
      case 'ultimate':
        this.playTone(220, 'sawtooth', 0.72, 0.24, out, now, 65);
        this.playTone(660, 'triangle', 0.55, 0.16, out, now, 1420);
        this.playNoise(0.55, 0.2, 1200, out, now);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) =>
          this.playTone(f, 'triangle', 0.24, 0.15, out, now + idx * 0.09)
        );
        break;
      case 'defeat':
        [392, 349.23, 311.13, 220].forEach((f, idx) =>
          this.playTone(f, 'sawtooth', 0.28, 0.13, out, now + idx * 0.12)
        );
        break;
      case 'forge':
        [587.33, 880, 1174.66].forEach((f, idx) =>
          this.playTone(f, 'triangle', 0.14, 0.12, out, now + idx * 0.05)
        );
        break;
      case 'uiClick':
        this.playTone(620, 'sine', 0.04, 0.07, out, now, 880);
        break;
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    dest: AudioNode,
    startTime: number,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);
    }
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.01);
  }

  private playNoise(dur: number, vol: number, cutoffHz: number, dest: AudioNode, startTime: number): void {
    if (!this.ctx) return;
    const frames = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(startTime);
    src.stop(startTime + dur + 0.01);
  }
}
