import { SpriteBank } from '../assets/sprites';
import { ENEMY_ARCHETYPES } from '../data/enemies';
import type { BattleEngine } from './battleEngine';
import { TURRET_X, TURRET_Y, WALL_Y, WORLD_H, WORLD_W, type EnemyEntity } from './types';

export class BattleRenderer {
  constructor(private sprites: SpriteBank) {}

  public render(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();

    // Screen shake transform
    if (engine.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * engine.screenShake;
      const sy = (Math.random() - 0.5) * engine.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Bespoke Painted Battlefield Map + Biome Ambient Glow
    this.drawBackground(ctx, engine);

    // 2. Ground Magma Burn Pools & Driller Plasma Trails
    this.drawMagmaZones(ctx, engine);

    // 3. Holographic Hexagonal Energy Shield Barrier Wall
    this.drawShieldWall(ctx, engine);

    // 4. Ground Maglev Siege Drillers
    this.drawDrillers(ctx, engine);

    // 5. Ground Xeno Swarm (sorted by Y for clean depth overlap)
    const groundEnemies = engine.enemies.filter((e) => !e.flying).sort((a, b) => a.y - b.y);
    for (const e of groundEnemies) {
      this.drawEnemy(ctx, e, engine);
    }

    // 6. Starcore Mecha Commander Turret + Rotating Twin Plasma Barrels
    this.drawTurret(ctx, engine);

    // 7. Airborne Flying Venom Mantises & Flying Bosses
    const airEnemies = engine.enemies.filter((e) => e.flying).sort((a, b) => a.y - b.y);
    for (const e of airEnemies) {
      this.drawEnemy(ctx, e, engine);
    }

    // 8. Tactical Wingman Drones + Sweeping Laser Beams
    this.drawDrones(ctx, engine);

    // 9. Orbital Supply Airdrop Pods
    this.drawAirdrops(ctx, engine);

    // 10. Glowing Bullet Trails & Projectiles
    this.drawBullets(ctx, engine);

    // 11. Jagged Orbital Ion Lightning Arcs
    this.drawLightnings(ctx, engine);

    // 12. Orbital Starcore Overdrive Ultimate Beam
    this.drawOrbitalBeams(ctx, engine);

    // 13. Shockwaves, XP Gems, Additive Particles, Floating Damage Numbers
    this.drawXpGems(ctx, engine);
    this.drawShockwaves(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    // 14. Wall hit vignette flash
    if (engine.wallFlash > 0.02) {
      ctx.fillStyle = `rgba(244, 63, 94, ${engine.wallFlash * 0.24})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const bg = this.sprites.getBackground(engine.stage.bgAsset);
    if (bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, WORLD_W, WORLD_H);
      // Subtle tint per stage so stages sharing a biome still feel visually distinct
      ctx.fillStyle = engine.stage.ambientTint;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      grad.addColorStop(0, '#070b18');
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // Drifting ambient sci-fi particles (embers / crystal dust / frost)
    const moteColor =
      engine.stage.biome === 'magma'
        ? '#fb923c'
        : engine.stage.biome === 'cryo'
          ? '#a5f3fc'
          : '#d8b4fe';
    ctx.save();
    for (const m of engine.ambientMotes) {
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = moteColor;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMagmaZones(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    for (const z of engine.magmaZones) {
      const alpha = Math.min(1, z.life / 0.8) * 0.72;
      const pulse = 1 + Math.sin(engine.elapsed * 9 + z.x) * 0.06;
      const rad = z.radius * pulse;
      const g = ctx.createRadialGradient(z.x, z.y, rad * 0.12, z.x, z.y, rad);
      if (z.kind === 'plasma_trail') {
        g.addColorStop(0, `rgba(254, 240, 138, ${alpha * 0.85})`);
        g.addColorStop(0.55, `rgba(245, 158, 11, ${alpha * 0.55})`);
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        g.addColorStop(0, `rgba(254, 240, 138, ${alpha * 0.9})`);
        g.addColorStop(0.45, `rgba(249, 115, 22, ${alpha * 0.72})`);
        g.addColorStop(0.82, `rgba(220, 38, 38, ${alpha * 0.35})`);
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(z.x, z.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawShieldWall(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const ratio = engine.wallHp / Math.max(1, engine.wallMaxHp);
    const shieldColor =
      engine.wallFlash > 0.2 ? '#fb7185' : ratio > 0.5 ? '#38bdf8' : ratio > 0.25 ? '#fbbf24' : '#f43f5e';

    ctx.save();
    // Glowing holographic arc shield across the canyon mouth
    const glow = ctx.createLinearGradient(0, WALL_Y - 26, 0, WALL_Y + 14);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0)');
    glow.addColorStop(0.5, ratio > 0.25 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(244, 63, 94, 0.32)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(68, WALL_Y - 26, WORLD_W - 136, 40);

    // Crisp laser barrier line with scrolling dashes
    ctx.strokeStyle = shieldColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = shieldColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(74, WALL_Y);
    ctx.lineTo(WORLD_W - 74, WALL_Y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -engine.elapsed * 45;
    ctx.beginPath();
    ctx.moveTo(74, WALL_Y);
    ctx.lineTo(WORLD_W - 74, WALL_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Emitter anchor pylons on left & right
    for (const px of [74, WORLD_W - 74]) {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = shieldColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, WALL_Y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTurret(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const baseImg = this.sprites.getTurretBase(engine.skin);
    const barrelImg = this.sprites.getTurretBarrel(engine.skin);

    ctx.save();
    ctx.translate(TURRET_X, TURRET_Y);

    // Subtle energy platform ring beneath mecha bastion
    ctx.strokeStyle = engine.skin.accentColor;
    ctx.globalAlpha = 0.45 + Math.sin(engine.elapsed * 4) * 0.15;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Rotating twin rotary barrels with crisp recoil kick
    ctx.save();
    ctx.rotate(engine.turretAngle + Math.PI / 2);
    ctx.translate(0, engine.turretRecoil);
    if (barrelImg.complete && barrelImg.naturalWidth > 0) {
      ctx.drawImage(barrelImg, -42, -74, 84, 94);
    }
    if (engine.muzzleFlash > 0.1) {
      ctx.fillStyle = engine.skin.visorColor;
      ctx.shadowColor = engine.skin.accentColor;
      ctx.shadowBlur = 16;
      ctx.globalAlpha = engine.muzzleFlash;
      ctx.beginPath();
      ctx.arc(-13, -70, 9, 0, Math.PI * 2);
      ctx.arc(13, -70, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // Octagonal Mecha Commander Bastion Base
    if (baseImg.complete && baseImg.naturalWidth > 0) {
      ctx.drawImage(baseImg, -56, -56, 112, 112);
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, engine: BattleEngine): void {
    const img = this.sprites.getEnemy(e.kind);
    const wobble = e.freezeTimer > 0 ? 0 : Math.sin(e.animPhase) * (e.flying ? 5 : 2.6);
    const tilt = e.freezeTimer > 0 ? 0 : Math.sin(e.animPhase * 0.7) * (e.isBoss ? 0.035 : 0.08);
    const drawSize = e.radius * (e.isBoss ? 2.65 : 2.45);

    ctx.save();

    // Flying ground drop shadow
    if (e.flying) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.radius + 16, e.radius * 0.85, e.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elite / Boss radiant ground aura ring
    if (e.isBoss || e.isElite) {
      const auraColor = ENEMY_ARCHETYPES[e.kind].accentColor;
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = e.isBoss ? 3.5 : 2.5;
      ctx.globalAlpha = 0.55 + Math.sin(engine.elapsed * 7) * 0.25;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Target-Lock Tactical Reticle
    if (engine.lockedEnemyId === e.id) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(engine.elapsed * 2.2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      const rr = e.radius + 13;
      for (let k = 0; k < 4; k++) {
        const a0 = (k * Math.PI) / 2 + 0.22;
        const a1 = a0 + 0.65;
        ctx.beginPath();
        ctx.arc(0, 0, rr, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.translate(e.x, e.y + wobble);
    ctx.rotate(tilt);

    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = ENEMY_ARCHETYPES[e.kind].accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hit white-flash feedback
    if (e.flashTimer > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    // Frozen crystal stasis shell
    if (e.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = Math.cos(a) * (e.radius + 5);
        const py = Math.sin(a) * (e.radius + 5);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.chillTimer > 0) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Burning flame ring indicator
    if (e.burnTimer > 0) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
      ctx.beginPath();
      ctx.arc((Math.random() - 0.5) * e.radius, -e.radius * 0.4, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Crisp overhead HP bar (always shown for Boss/Elite or damaged enemies)
    if (e.hp < e.maxHp || e.isElite || e.isBoss) {
      const bw = e.isBoss ? 86 : e.isElite ? 52 : 34;
      const bh = e.isBoss ? 7 : 4.5;
      const bx = e.x - bw / 2;
      const by = e.y - e.radius - (e.isBoss ? 18 : 11);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      const frac = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.isBoss ? '#e879f9' : e.isElite ? '#fbbf24' : '#ef4444';
      ctx.fillRect(bx, by, bw * frac, bh);
    }
  }

  private drawDrillers(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const img = this.sprites.driller;
    for (const d of engine.drillers) {
      ctx.save();
      ctx.translate(d.x, d.y);
      // Golden shockwave cone at drill tip
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -28, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -34, -46, 68, 92);
      }
      ctx.restore();
    }
  }

  private drawDrones(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const img = this.sprites.drone;
    for (const dr of engine.drones) {
      if (dr.beamTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(dr.x, dr.y - 8);
        ctx.lineTo(dr.beamX, dr.beamY);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(dr.x, dr.y);
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -28, -28, 56, 56);
      }
      ctx.restore();
    }
  }

  private drawAirdrops(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    const img = this.sprites.airdrop;
    for (const pod of engine.airdrops) {
      const bob = Math.sin(engine.elapsed * 8) * 5;
      ctx.save();
      // Vertical golden landing beacon
      const beam = ctx.createLinearGradient(pod.x, 0, pod.x, pod.y);
      beam.addColorStop(0, 'rgba(251, 191, 36, 0)');
      beam.addColorStop(1, 'rgba(251, 191, 36, 0.32)');
      ctx.fillStyle = beam;
      ctx.fillRect(pod.x - 16, 0, 32, pod.y);

      ctx.translate(pod.x, pod.y + bob);
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -30, -30, 60, 60);
      }
      ctx.restore();
    }
  }

  private drawBullets(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    for (const b of engine.bullets) {
      if (b.kind === 'magma') {
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'cryo') {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.shadowColor = '#67e8f9';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-12, -7);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-4, -3);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // High-speed glowing plasma pulse & split shards with crisp motion trail
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.radius * 1.35;
        ctx.lineCap = 'round';
        ctx.shadowColor = b.color;
        ctx.shadowBlur = b.isCrit ? 14 : 8;
        ctx.beginPath();
        ctx.moveTo(b.prevX - b.vx * 0.018, b.prevY - b.vy * 0.018);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.8, b.radius * 0.5);
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawLightnings(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    for (const arc of engine.lightnings) {
      const alpha = arc.life / arc.maxLife;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 16;
      ctx.lineWidth = arc.width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      arc.points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = arc.width * 0.42;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawOrbitalBeams(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    for (const beam of engine.orbitalBeams) {
      const alpha = Math.min(1, beam.life * 2.2);
      const width = 180 + Math.sin(engine.elapsed * 42) * 26;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createLinearGradient(TURRET_X - width / 2, 0, TURRET_X + width / 2, 0);
      g.addColorStop(0, 'rgba(56, 189, 248, 0)');
      g.addColorStop(0.22, 'rgba(56, 189, 248, 0.55)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.78, 'rgba(232, 121, 249, 0.55)');
      g.addColorStop(1, 'rgba(232, 121, 249, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(TURRET_X - width / 2, 0, width, WALL_Y);

      // Twin energy helix ribbons
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let y = 0; y <= WALL_Y; y += 22) {
        const x = TURRET_X + Math.sin(y * 0.032 - engine.elapsed * 22) * 58;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawXpGems(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    for (const g of engine.xpGems) {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y - 6);
      ctx.lineTo(g.x + 5, g.y);
      ctx.lineTo(g.x, g.y + 6);
      ctx.lineTo(g.x - 5, g.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    for (const s of engine.shockwaves) {
      const alpha = s.life / s.maxLife;
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3.5 * alpha + 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of engine.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: BattleEngine): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of engine.floatingTexts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      const px = Math.round(14 * t.scale);
      ctx.font = `900 ${px}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
