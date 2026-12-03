/**
 * Reused & Upgraded HD Vector Sprite Atlas for STARFIRE GRID.
 * Preserves and elevates the compliant sci-fi SVG craftsmanship from the design context
 * (commander_turret, drone_wingman, airdrop_chest -> orbital supply pod) and replaces
 * all zombie silhouettes with 100% original bioluminescent alien xeno & mecha artwork
 * matching our commercial key art and unit showcase artboard.
 */

import type { EnemyKind } from '../data/enemies';
import type { MechaSkin } from '../data/meta';

function svgToImage(svg: string): HTMLImageElement {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  return img;
}

export function buildTurretBaseSvg(skin: MechaSkin): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="baseGlow" cx="50%" cy="52%" r="48%">
      <stop offset="0%" stop-color="${skin.accentColor}" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="armorMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="50%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="helmGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skin.accentColor}"/>
      <stop offset="55%" stop-color="${skin.primaryColor}"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="visorGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${skin.accentColor}"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="${skin.visorColor}"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="134" r="102" fill="url(#baseGlow)"/>
  <polygon points="86,66 170,66 212,108 212,172 170,214 86,214 44,172 44,108" fill="url(#armorMetal)" stroke="${skin.accentColor}" stroke-width="6"/>
  <polygon points="96,82 160,82 194,116 194,164 160,198 96,198 62,164 62,116" fill="#1e293b" stroke="#94a3b8" stroke-width="3"/>
  <!-- Side Amber Energy Ammo Feeds -->
  <path d="M52,118 Q28,140 52,164" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>
  <path d="M204,118 Q228,140 204,164" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>
  <rect x="48" y="108" width="20" height="60" rx="6" fill="#0f172a" stroke="#fbbf24" stroke-width="3"/>
  <rect x="188" y="108" width="20" height="60" rx="6" fill="#0f172a" stroke="#fbbf24" stroke-width="3"/>
  <!-- Shoulder Armor Pauldrons -->
  <rect x="54" y="88" width="38" height="30" rx="9" fill="url(#helmGrad)" stroke="#e2e8f0" stroke-width="3"/>
  <rect x="164" y="88" width="38" height="30" rx="9" fill="url(#helmGrad)" stroke="#e2e8f0" stroke-width="3"/>
  <!-- Commander Helmet & Glowing Visor -->
  <circle cx="128" cy="140" r="44" fill="url(#helmGrad)" stroke="#e0f2fe" stroke-width="4.5"/>
  <polygon points="98,128 128,116 158,128 148,146 128,154 108,146" fill="url(#visorGrad)" stroke="#0f172a" stroke-width="3"/>
  <polygon points="118,98 138,98 132,114 124,114" fill="${skin.visorColor}" stroke="#0f172a" stroke-width="2"/>
  <circle cx="128" cy="170" r="7" fill="${skin.accentColor}"/>
</svg>`;
}

export function buildTurretBarrelSvg(skin: MechaSkin): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 180">
  <defs>
    <linearGradient id="barM" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="50%" stop-color="#e2e8f0"/>
      <stop offset="100%" stop-color="#334155"/>
    </linearGradient>
  </defs>
  <!-- Twin Rotary Plasma Barrels -->
  <rect x="44" y="16" width="22" height="96" rx="6" fill="url(#barM)" stroke="#0f172a" stroke-width="4"/>
  <rect x="94" y="16" width="22" height="96" rx="6" fill="url(#barM)" stroke="#0f172a" stroke-width="4"/>
  <!-- Barrel Cooling Rings -->
  <rect x="41" y="34" width="28" height="9" rx="3" fill="${skin.accentColor}" stroke="#0f172a" stroke-width="2"/>
  <rect x="91" y="34" width="28" height="9" rx="3" fill="${skin.accentColor}" stroke="#0f172a" stroke-width="2"/>
  <rect x="41" y="56" width="28" height="7" rx="3" fill="#1e293b"/>
  <rect x="91" y="56" width="28" height="7" rx="3" fill="#1e293b"/>
  <!-- Muzzle Brakes -->
  <rect x="40" y="8" width="30" height="14" rx="4" fill="${skin.primaryColor}" stroke="${skin.visorColor}" stroke-width="2.5"/>
  <rect x="90" y="8" width="30" height="14" rx="4" fill="${skin.primaryColor}" stroke="${skin.visorColor}" stroke-width="2.5"/>
  <!-- Center Bridge -->
  <rect x="64" y="70" width="32" height="32" rx="6" fill="#1e293b" stroke="${skin.accentColor}" stroke-width="3"/>
</svg>`;
}

const DRONE_WINGMAN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <circle cx="26" cy="52" r="22" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="4" stroke-dasharray="9 5"/>
  <circle cx="102" cy="52" r="22" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="4" stroke-dasharray="9 5"/>
  <rect x="26" y="47" width="76" height="10" rx="5" fill="#475569" stroke="#0f172a" stroke-width="3"/>
  <rect x="57" y="14" width="14" height="30" rx="5" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>
  <ellipse cx="64" cy="64" rx="22" ry="30" fill="#1e293b" stroke="#38bdf8" stroke-width="4"/>
  <circle cx="64" cy="54" r="12" fill="#06b6d4" stroke="#e0f2fe" stroke-width="2.5"/>
  <circle cx="60" cy="50" r="4" fill="#ffffff"/>
  <polygon points="56,94 64,114 72,94" fill="#38bdf8" fill-opacity="0.8"/>
</svg>`;

const MAGLEV_DRILLER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 256">
  <defs>
    <linearGradient id="drillGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#b45309"/>
      <stop offset="50%" stop-color="#fde047"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="hullMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <!-- Rear Cyan Thruster Flames -->
  <polygon points="54,206 68,248 82,206" fill="#38bdf8" fill-opacity="0.88"/>
  <polygon points="110,206 124,248 138,206" fill="#38bdf8" fill-opacity="0.88"/>
  <!-- Hover Pods -->
  <rect x="26" y="96" width="24" height="106" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/>
  <rect x="142" y="96" width="24" height="106" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/>
  <!-- Armored Hull -->
  <rect x="44" y="84" width="104" height="128" rx="18" fill="url(#hullMetal)" stroke="#cbd5e1" stroke-width="4"/>
  <!-- Glowing Amber Cockpit & Core -->
  <polygon points="68,118 124,118 114,152 78,152" fill="#f59e0b" stroke="#fef08a" stroke-width="3"/>
  <rect x="64" y="164" width="64" height="26" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
  <!-- Golden Plasma Drill Cone -->
  <polygon points="96,12 148,90 44,90" fill="url(#drillGold)" stroke="#78350f" stroke-width="5" stroke-linejoin="round"/>
  <line x1="60" y1="68" x2="132" y2="68" stroke="#92400e" stroke-width="5"/>
  <line x1="72" y1="48" x2="120" y2="48" stroke="#92400e" stroke-width="5"/>
  <line x1="84" y1="30" x2="108" y2="30" stroke="#fef9c3" stroke-width="4"/>
</svg>`;

const AIRDROP_POD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <circle cx="64" cy="64" r="56" fill="#fbbf24" fill-opacity="0.22"/>
  <rect x="18" y="28" width="92" height="76" rx="14" fill="#d97706" stroke="#fef08a" stroke-width="5"/>
  <rect x="24" y="34" width="80" height="24" rx="8" fill="#f59e0b"/>
  <rect x="54" y="26" width="20" height="80" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
  <circle cx="64" cy="66" r="15" fill="#38bdf8" stroke="#ffffff" stroke-width="4"/>
  <circle cx="64" cy="66" r="6" fill="#e0f2fe"/>
</svg>`;

// ---- 5 COMPLIANT ORIGINAL XENO ENEMIES ----
const XENO_BEETLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <ellipse cx="80" cy="134" rx="42" ry="12" fill="#000" fill-opacity="0.35"/>
  <!-- Articulated Legs -->
  <path d="M40,68 L18,52 M36,90 L14,88 M42,110 L20,122" stroke="#1e3a8a" stroke-width="9" stroke-linecap="round"/>
  <path d="M120,68 L142,52 M124,90 L146,88 M118,110 L140,122" stroke="#1e3a8a" stroke-width="9" stroke-linecap="round"/>
  <!-- Rounded Metallic Indigo Carapace -->
  <ellipse cx="80" cy="84" rx="44" ry="50" fill="#2563eb" stroke="#0f172a" stroke-width="6"/>
  <ellipse cx="80" cy="76" rx="34" ry="38" fill="#1d4ed8"/>
  <!-- Bioluminescent Crystal Spikes on Back -->
  <polygon points="80,28 94,64 66,64" fill="#67e8f9" stroke="#e0f2fe" stroke-width="2.5"/>
  <polygon points="56,46 68,78 44,72" fill="#c084fc" stroke="#f5d0fe" stroke-width="2"/>
  <polygon points="104,46 116,72 92,78" fill="#c084fc" stroke="#f5d0fe" stroke-width="2"/>
  <!-- Front Mandibles & Glowing Cyan Eyes -->
  <path d="M62,126 Q56,144 70,144" fill="none" stroke="#93c5fd" stroke-width="6" stroke-linecap="round"/>
  <path d="M98,126 Q104,144 90,144" fill="none" stroke="#93c5fd" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="64" cy="112" rx="9" ry="7" fill="#67e8f9" stroke="#0f172a" stroke-width="2.5"/>
  <ellipse cx="96" cy="112" rx="9" ry="7" fill="#67e8f9" stroke="#0f172a" stroke-width="2.5"/>
</svg>`;

const XENO_AEGIS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <ellipse cx="90" cy="152" rx="58" ry="14" fill="#000" fill-opacity="0.4"/>
  <!-- Heavy Carapace Body -->
  <ellipse cx="90" cy="82" rx="54" ry="50" fill="#312e81" stroke="#0f172a" stroke-width="6"/>
  <polygon points="90,26 116,58 64,58" fill="#818cf8" stroke="#e0e7ff" stroke-width="3"/>
  <!-- Glowing Eyes -->
  <circle cx="70" cy="90" r="8" fill="#fde047"/>
  <circle cx="110" cy="90" r="8" fill="#fde047"/>
  <!-- Massive Front Crystal Riot Carapace Shield -->
  <path d="M22,102 Q90,142 158,102 L148,144 Q90,172 32,144 Z" fill="#1e1b4b" stroke="#38bdf8" stroke-width="6" stroke-linejoin="round"/>
  <path d="M38,116 Q90,144 142,116" fill="none" stroke="#67e8f9" stroke-width="6" stroke-linecap="round"/>
  <polygon points="78,128 90,148 102,128" fill="#fbbf24"/>
</svg>`;

const XENO_MANTIS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <!-- Translucent Emerald Energy Wings -->
  <ellipse cx="38" cy="64" rx="34" ry="18" transform="rotate(-24 38 64)" fill="#6ee7b7" fill-opacity="0.72" stroke="#34d399" stroke-width="4"/>
  <ellipse cx="122" cy="64" rx="34" ry="18" transform="rotate(24 122 64)" fill="#6ee7b7" fill-opacity="0.72" stroke="#34d399" stroke-width="4"/>
  <ellipse cx="42" cy="92" rx="24" ry="12" transform="rotate(18 42 92)" fill="#a7f3d0" fill-opacity="0.6" stroke="#10b981" stroke-width="3"/>
  <ellipse cx="118" cy="92" rx="24" ry="12" transform="rotate(-18 118 92)" fill="#a7f3d0" fill-opacity="0.6" stroke="#10b981" stroke-width="3"/>
  <!-- Sleek Scythe Blades -->
  <path d="M56,96 L36,132 L54,122" fill="#34d399" stroke="#064e3b" stroke-width="4" stroke-linejoin="round"/>
  <path d="M104,96 L124,132 L106,122" fill="#34d399" stroke="#064e3b" stroke-width="4" stroke-linejoin="round"/>
  <!-- Thorax & Head -->
  <ellipse cx="80" cy="64" rx="18" ry="30" fill="#10b981" stroke="#064e3b" stroke-width="5"/>
  <polygon points="80,20 88,40 72,40" fill="#a3e635" stroke="#064e3b" stroke-width="3"/>
  <circle cx="80" cy="102" r="21" fill="#34d399" stroke="#064e3b" stroke-width="5"/>
  <!-- Crimson Compound Eyes -->
  <ellipse cx="68" cy="108" rx="9" ry="12" transform="rotate(-15 68 108)" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>
  <ellipse cx="92" cy="108" rx="9" ry="12" transform="rotate(15 92 108)" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>
  <circle cx="66" cy="104" r="3" fill="#fecaca"/>
  <circle cx="90" cy="104" r="3" fill="#fecaca"/>
</svg>`;

const XENO_CHARGER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <ellipse cx="80" cy="132" rx="40" ry="12" fill="#000" fill-opacity="0.35"/>
  <!-- Blazing Horns / Blades -->
  <polygon points="48,98 22,146 66,124" fill="#fbbf24" stroke="#7c2d12" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="112,98 138,146 94,124" fill="#fbbf24" stroke="#7c2d12" stroke-width="4" stroke-linejoin="round"/>
  <!-- Aerodynamic Crimson-Orange Carapace -->
  <polygon points="80,22 124,78 110,126 50,126 36,78" fill="#ea580c" stroke="#431407" stroke-width="6" stroke-linejoin="round"/>
  <polygon points="80,36 106,76 80,104 54,76" fill="#fb923c"/>
  <!-- Glowing Energy Core & Fierce Eyes -->
  <polygon points="80,54 92,76 80,92 68,76" fill="#fef08a"/>
  <polygon points="58,104 74,112 60,118" fill="#fef08a"/>
  <polygon points="102,104 86,112 100,118" fill="#fef08a"/>
</svg>`;

const XENO_SPORE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs>
    <radialGradient id="sporeCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ecfccb"/>
      <stop offset="50%" stop-color="#84cc16"/>
      <stop offset="100%" stop-color="#14532d"/>
    </radialGradient>
  </defs>
  <circle cx="80" cy="80" r="62" fill="#84cc16" fill-opacity="0.22"/>
  <circle cx="80" cy="80" r="46" fill="url(#sporeCore)" stroke="#052e16" stroke-width="6"/>
  <circle cx="58" cy="64" r="12" fill="#d9f99d" stroke="#166534" stroke-width="3"/>
  <circle cx="100" cy="70" r="10" fill="#d9f99d" stroke="#166534" stroke-width="3"/>
  <circle cx="82" cy="100" r="13" fill="#bef264" stroke="#166534" stroke-width="3"/>
  <circle cx="80" cy="80" r="8" fill="#ffffff"/>
</svg>`;

function buildBossSvg(opts: {
  body: string;
  trim: string;
  core: string;
  horn: string;
  eye: string;
  wing?: boolean;
}): string {
  const wings = opts.wing
    ? `<ellipse cx="42" cy="116" rx="38" ry="64" transform="rotate(24 42 116)" fill="${opts.trim}" fill-opacity="0.35" stroke="${opts.trim}" stroke-width="5"/>
       <ellipse cx="214" cy="116" rx="38" ry="64" transform="rotate(-24 214 116)" fill="${opts.trim}" fill-opacity="0.35" stroke="${opts.trim}" stroke-width="5"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <radialGradient id="bossAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${opts.core}" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="${opts.body}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="128" cy="128" r="118" fill="url(#bossAura)"/>
  ${wings}
  <!-- Twin Shoulder Plasma Pods -->
  <rect x="18" y="64" width="44" height="62" rx="12" fill="#1e293b" stroke="${opts.trim}" stroke-width="5"/>
  <circle cx="40" cy="84" r="9" fill="${opts.horn}"/>
  <circle cx="40" cy="108" r="9" fill="${opts.horn}"/>
  <rect x="194" y="64" width="44" height="62" rx="12" fill="#1e293b" stroke="${opts.trim}" stroke-width="5"/>
  <circle cx="216" cy="84" r="9" fill="${opts.horn}"/>
  <circle cx="216" cy="108" r="9" fill="${opts.horn}"/>
  <!-- Armored Carapace Torso -->
  <polygon points="74,48 182,48 214,116 184,196 72,196 42,116" fill="${opts.body}" stroke="${opts.trim}" stroke-width="7" stroke-linejoin="round"/>
  <!-- Curved Crown Horns -->
  <path d="M74,64 Q44,12 96,26 Q86,52 92,68 Z" fill="${opts.horn}" stroke="#0f172a" stroke-width="5"/>
  <path d="M182,64 Q212,12 160,26 Q170,52 164,68 Z" fill="${opts.horn}" stroke="#0f172a" stroke-width="5"/>
  <!-- Blazing Starcore Chest Reactor -->
  <polygon points="128,84 146,112 174,124 146,136 128,164 110,136 82,124 110,112" fill="${opts.core}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="128" cy="124" r="14" fill="#ffffff"/>
  <!-- Fierce Boss Visage & Mandibles -->
  <ellipse cx="128" cy="186" rx="44" ry="30" fill="${opts.body}" stroke="${opts.trim}" stroke-width="5"/>
  <polygon points="98,176 120,186 102,194" fill="${opts.eye}"/>
  <polygon points="158,176 136,186 154,194" fill="${opts.eye}"/>
  <path d="M100,210 L114,234 L122,212 M156,210 L142,234 L134,212" fill="${opts.horn}" stroke="#0f172a" stroke-width="4"/>
</svg>`;
}

export class SpriteBank {
  private enemyImages: Record<EnemyKind, HTMLImageElement>;
  private turretBases = new Map<string, HTMLImageElement>();
  private turretBarrels = new Map<string, HTMLImageElement>();
  private bgImages = new Map<string, HTMLImageElement>();
  public readonly drone: HTMLImageElement;
  public readonly driller: HTMLImageElement;
  public readonly airdrop: HTMLImageElement;

  constructor() {
    this.drone = svgToImage(DRONE_WINGMAN_SVG);
    this.driller = svgToImage(MAGLEV_DRILLER_SVG);
    this.airdrop = svgToImage(AIRDROP_POD_SVG);

    this.enemyImages = {
      beetle: svgToImage(XENO_BEETLE_SVG),
      aegis: svgToImage(XENO_AEGIS_SVG),
      mantis: svgToImage(XENO_MANTIS_SVG),
      charger: svgToImage(XENO_CHARGER_SVG),
      spore: svgToImage(XENO_SPORE_SVG),
      boss_broodlord: svgToImage(
        buildBossSvg({ body: '#3b0764', trim: '#c084fc', core: '#f0abfc', horn: '#fbbf24', eye: '#fef08a' })
      ),
      boss_leviathan: svgToImage(
        buildBossSvg({ body: '#451a03', trim: '#fb923c', core: '#fde047', horn: '#f97316', eye: '#ffffff' })
      ),
      boss_matriarch: svgToImage(
        buildBossSvg({ body: '#0c4a6e', trim: '#38bdf8', core: '#e0f2fe', horn: '#67e8f9', eye: '#f43f5e', wing: true })
      ),
      boss_overlord: svgToImage(
        buildBossSvg({ body: '#14532d', trim: '#84cc16', core: '#d9f99d', horn: '#facc15', eye: '#ef4444' })
      ),
      boss_emperor: svgToImage(
        buildBossSvg({ body: '#2e1065', trim: '#e879f9', core: '#fef08a', horn: '#38bdf8', eye: '#fb7185', wing: true })
      )
    };
  }

  public getEnemy(kind: EnemyKind): HTMLImageElement {
    return this.enemyImages[kind];
  }

  public getTurretBase(skin: MechaSkin): HTMLImageElement {
    let img = this.turretBases.get(skin.id);
    if (!img) {
      img = svgToImage(buildTurretBaseSvg(skin));
      this.turretBases.set(skin.id, img);
    }
    return img;
  }

  public getTurretBarrel(skin: MechaSkin): HTMLImageElement {
    let img = this.turretBarrels.get(skin.id);
    if (!img) {
      img = svgToImage(buildTurretBarrelSvg(skin));
      this.turretBarrels.set(skin.id, img);
    }
    return img;
  }

  public getBackground(src: string): HTMLImageElement {
    let img = this.bgImages.get(src);
    if (!img) {
      img = new Image();
      img.src = src;
      this.bgImages.set(src, img);
    }
    return img;
  }
}
