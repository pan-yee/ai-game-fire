import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { directoryBytes, MINIGAME_MAIN_BUDGET_BYTES } from '../scripts/package-budget.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

test('100% 商业合规词库校验：src/ 源码严禁出现高风险侵权或违规词', () => {
  const forbidden = ['向僵尸开炮', '向变异体开炮', '66号公路', '温压弹', '干冰弹', '至尊宝石', '丧尸', '僵尸'];
  const srcFiles = walkFiles(path.join(root, 'src'));
  assert.ok(srcFiles.length >= 10, '应包含完整模块化 TypeScript 源码');
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const kw of forbidden) {
      assert.equal(text.includes(kw), false, `源码 ${path.relative(root, file)} 含有禁止词 "${kw}"`);
    }
  }
});

test('核心运行期美术与 Lyria 3.5 / Gemini TTS 音频资产齐全', () => {
  const required = [
    'public/og-cover.jpg',
    'public/icon-512.png',
    'public/manifest.webmanifest',
    'public/_headers',
    'public/assets/art/key_art_poster.webp',
    'public/assets/art/bg_amethyst_canyon.webp',
    'public/assets/art/bg_magma_viaduct.webp',
    'public/assets/art/bg_cryo_fortress.webp',
    'public/assets/art/xeno_boss_showcase.webp',
    'public/assets/audio/bgm_lobby.mp3',
    'public/assets/audio/bgm_battle.mp3',
    'public/assets/audio/vo_boss_warning.mp3',
    'public/assets/audio/vo_victory.mp3'
  ];
  for (const rel of required) {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `缺失必备发布资产: ${rel}`);
    assert.ok(fs.statSync(full).size > 100, `资产文件体积异常: ${rel}`);
  }
});

test('全平台构建产物完整且严格小于 4MB 小游戏主包红线', () => {
  const distDir = path.join(root, 'dist');
  assert.ok(fs.existsSync(path.join(distDir, 'index.html')), 'dist/index.html 缺失，请先运行 npm run build:all');

  const targets = [
    { name: 'wechat', dir: path.join(root, 'minigame'), cfg: 'project.config.json' },
    { name: 'douyin', dir: path.join(root, 'douyin-minigame'), cfg: 'project.tt.json' },
    { name: 'xiaohongshu', dir: path.join(root, 'dist-platforms', 'xiaohongshu'), cfg: 'project.config.json' }
  ];

  for (const t of targets) {
    assert.ok(fs.existsSync(path.join(t.dir, 'game.js')), `${t.name} 缺少 game.js`);
    assert.ok(fs.existsSync(path.join(t.dir, 'game.json')), `${t.name} 缺少 game.json`);
    assert.ok(fs.existsSync(path.join(t.dir, t.cfg)), `${t.name} 缺少 ${t.cfg}`);
    const bytes = directoryBytes(t.dir, ['project.private.config.json']);
    assert.ok(
      bytes <= MINIGAME_MAIN_BUDGET_BYTES,
      `${t.name} 主包体积 ${(bytes / 1048576).toFixed(2)} MB 超过 4MB 限制`
    );
  }

  const zips = [
    `starfire-grid-h5-${pkg.version}.zip`,
    `taptap-h5-${pkg.version}.zip`,
    `wechat-minigame-${pkg.version}.zip`,
    `douyin-minigame-${pkg.version}.zip`,
    `xiaohongshu-minigame-${pkg.version}.zip`
  ];
  for (const z of zips) {
    const zp = path.join(root, 'release', z);
    assert.ok(fs.existsSync(zp), `缺失发布压缩包: release/${z}`);
    assert.ok(fs.statSync(zp).size > 500_000, `发布包体积异常过小: release/${z}`);
  }
});

test('商店推广物料包完整 (release/promo/)', () => {
  const promoFiles = [
    'release/promo/og-cover.jpg',
    'release/promo/itch-cover.jpg',
    'release/promo/icon-512.png',
    'release/promo/xhs-cover.jpg',
    'release/promo/screenshots/01-lobby.png',
    'release/promo/screenshots/04-live-battle-magma-driller.png'
  ];
  for (const rel of promoFiles) {
    assert.ok(fs.existsSync(path.join(root, rel)), `缺少商店推广物料: ${rel}`);
  }
});
