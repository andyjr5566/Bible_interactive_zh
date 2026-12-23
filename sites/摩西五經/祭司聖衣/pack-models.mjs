// raw/*.glb（Blender 匯出）→ public/models/*.glb（壓縮）。node pack-models.mjs
import { readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
let a = 0, b = 0;
for (const f of readdirSync('raw').filter(f => f.endsWith('.glb'))) {
  const r = spawnSync(process.execPath, ['node_modules/gltfpack/cli.js', '-i', `raw/${f}`, '-o', `public/models/${f}`, '-cc', '-kn', '-km', '-kv', '-vpf', '-vtf'], { encoding: 'utf8' });
  if (r.status) { console.error(f, r.stderr || r.stdout); process.exitCode = 1; continue; }
  const x = statSync(`raw/${f}`).size, y = statSync(`public/models/${f}`).size; a += x; b += y; console.log(f, Math.round(x / 1024), '→', Math.round(y / 1024), 'KB');
}
console.log('合計', Math.round(a / 1024), '→', Math.round(b / 1024), 'KB');
