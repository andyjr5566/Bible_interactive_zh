// raw/ 裡的模型和旁白 → public/film/。每幕的錄音位置寫進自己的 voices.json。
// 在網站資料夾執行：node scripts/story/pack.mjs [幕…] [--all]
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), site = resolve(here, '../..'), raw = join(here, 'raw'), out = join(site, 'public/film'), acts = join(site, 'src/acts');
const args = process.argv.slice(2), allModels = args.includes('--all'), selected = args.filter((s) => s !== '--all');
const ids = selected.length ? selected : readdirSync(acts).filter((id) => existsSync(join(acts, id, 'act.js')));
for (const id of ids) if (!/^[\w-]+$/.test(id) || !existsSync(join(acts, id, 'act.js'))) throw new Error(`沒有這一幕：${id}`);
const cli = join(site, 'node_modules/gltfpack/cli.js');
if (!existsSync(cli)) throw new Error('先在網站資料夾跑 npm install');
mkdirSync(join(out, 'models'), { recursive: true });
mkdirSync(join(out, 'audio'), { recursive: true });

for (const f of readdirSync(raw).filter((n) => n.endsWith('.glb'))) {
  const dest = join(out, 'models', f);
  if (!allModels && existsSync(dest) && statSync(join(raw, f)).mtimeMs <= statSync(dest).mtimeMs) continue;
  // 牛和羊有走路動畫，取樣用每秒 24 格
  const walk = ['bull.glb', 'ram.glb', 'goat.glb', 'ewe.glb'].includes(f) ? ['-af', '24'] : [];
  const r = spawnSync(process.execPath, [cli, '-i', join(raw, f), '-o', join(out, 'models', f), '-kn', '-km', '-kv', '-cc', '-vpf', '-vtf', ...walk], { encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error(f + (r.error ?? r.stderr));
  console.log(f, statSync(join(raw, f)).size >> 10, '→', statSync(join(out, 'models', f)).size >> 10, 'KB');
}

for (const id of ids) {
  const map = {}, dest = join(out, id); mkdirSync(dest, { recursive: true });
  for (const dir of ['voice', 'voice125', 'voice150']) {
    const all = [];
    let at = 0;
    map[dir] = {};
    for (const f of readdirSync(join(raw, id, dir)).filter((n) => n.endsWith('.mp3'))) {
      const b = readFileSync(join(raw, id, dir, f));
      map[dir][f.slice(0, -4)] = [at, b.length];
      at += b.length;
      all.push(b);
    }
    writeFileSync(join(dest, `${dir}.mp3`), Buffer.concat(all));
  }
  writeFileSync(join(acts, id, 'voices.json'), JSON.stringify(map) + '\n');
  console.log(id, '旁白', Object.keys(map.voice).length, '句');
}
