// raw/ 裡的模型和旁白 → public/burnt/（模型壓縮；旁白每種速度併成一個檔，位置寫進 src/burnt/voices.json）。
// 在網站資料夾執行：node scripts/story/pack.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), site = resolve(here, '../..'), raw = join(here, 'raw'), out = join(site, 'public/burnt');
const cli = join(site, 'node_modules/gltfpack/cli.js');
if (!existsSync(cli)) throw new Error('先在網站資料夾跑 npm install');
mkdirSync(join(out, 'models'), { recursive: true });
mkdirSync(join(out, 'audio'), { recursive: true });

for (const f of readdirSync(raw).filter((n) => n.endsWith('.glb'))) {
  // 牛和羊有走路動畫，取樣用每秒 24 格
  const walk = ['bull.glb', 'ram.glb', 'goat.glb'].includes(f) ? ['-af', '24'] : [];
  const r = spawnSync(process.execPath, [cli, '-i', join(raw, f), '-o', join(out, 'models', f), '-kn', '-km', '-kv', '-cc', '-vpf', '-vtf', ...walk], { encoding: 'utf8' });
  if (r.status) throw new Error(f + r.stderr);
  console.log(f, statSync(join(raw, f)).size >> 10, '→', statSync(join(out, 'models', f)).size >> 10, 'KB');
}

const map = {};
for (const dir of ['voice', 'voice125', 'voice150']) {
  const all = [];
  let at = 0;
  map[dir] = {};
  for (const f of readdirSync(join(raw, dir)).filter((n) => n.endsWith('.mp3'))) {
    const b = readFileSync(join(raw, dir, f));
    map[dir][f.slice(0, -4)] = [at, b.length];
    at += b.length;
    all.push(b);
  }
  writeFileSync(join(out, 'audio', `${dir}.mp3`), Buffer.concat(all));
}
writeFileSync(join(site, 'src/burnt/voices.json'), JSON.stringify(map) + '\n');
console.log('旁白', Object.keys(map.voice).length, '句');
