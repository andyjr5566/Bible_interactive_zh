// 把卡片用到的經文從知識庫逐節抽出來，寫成 src/data/verses.json。經文不改寫。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VAULT_ROOT } from '../../../../tools/vault.mjs';
import { PIECES, SETS } from '../src/data/pieces.js';
import { BEATS } from '../src/data/story.js';
import { parseRefs, BOOKS } from '../src/data/refs.js';

const here = dirname(fileURLToPath(import.meta.url)), refs = new Set(), out = {};
for (const p of Object.values(PIECES)) { refs.add(p.verse[0]); p.facts.forEach((f) => f[2] && refs.add(f[2])); }
SETS.forEach((s) => refs.add(s.ref));
for (const b of BEATS) { if (b.v) refs.add(b.v[0]); b.basis.forEach(([k, , r]) => k === 'a' && r && refs.add(r)); for (const x of Object.values(b.spots ?? {})) if (x[2]) refs.add(x[2]); }
for (const ref of refs) for (const { book, ch, v } of parseRefs(ref)) {
  const lines = readFileSync(resolve(VAULT_ROOT, 'raw_scripture', BOOKS[book], `第${ch}章.txt`), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const t = (lines[v - 1] || '').trim(); if (!t) throw new Error(`沒有這一節：${book}${ch}:${v}`);
  out[`${book}${ch}:${v}`] = t;
}
writeFileSync(resolve(here, '../src/data/verses.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, '節');
