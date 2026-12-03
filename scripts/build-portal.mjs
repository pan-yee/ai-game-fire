import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'release', 'portal-h5');
const zipPath = path.join(root, 'release', `starfire-grid-h5-${pkg.version}.zip`);

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ not found. Run `npm run build` first.');
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(zipPath), { recursive: true });
fs.cpSync(distDir, outDir, { recursive: true });

if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
execFileSync(
  'python',
  [
    '-c',
    [
      'import os, sys, zipfile',
      'src, dst = sys.argv[1], sys.argv[2]',
      'with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:',
      '    for dp, _, fns in sorted(os.walk(src)):',
      '        for fn in sorted(fns):',
      '            full = os.path.join(dp, fn)',
      '            arc = os.path.relpath(full, src).replace(os.sep, "/")',
      '            zf.write(full, arc)'
    ].join('\n'),
    outDir,
    zipPath
  ],
  { stdio: 'inherit' }
);

const kb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`Portal H5 ZIP ready (itch.io / Game Jolt / CrazyGames / Poki): ${zipPath} (${kb} KB)`);
