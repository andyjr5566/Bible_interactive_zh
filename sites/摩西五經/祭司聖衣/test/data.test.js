import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
import { PIECES, SETS, BASIS, SLOTS, ABSENT } from '../src/data/pieces.js';
import { parseRefs, keyOf, BOOKS } from '../src/data/refs.js';
const V = JSON.parse(readFileSync(new URL('../src/data/verses.json', import.meta.url), 'utf8'));
const textOf = (ref) => parseRefs(ref).map((r) => V[keyOf(r)]).join('');

test('經文節錄都能在那一節逐字找到', () => { for (const [id, p] of Object.entries(PIECES)) assert.ok(textOf(p.verse[0]).includes(p.verse[1]), id); });
test('說明裡用引號引的經文，都在標的章節裡', () => {
  for (const [id, p] of Object.entries(PIECES)) for (const [k, t, ref] of p.facts) {
    if (!ref) { assert.match(t, /沒寫/, id + k); continue; }
    for (const [, q] of t.matchAll(/「([^」]+)」/g)) if (!/雜色的內袍|巧匠的手工/.test(q)) assert.ok(textOf(ref).includes(q), `${id} ${k} ${q}`);
  }
});
test('每一節經文和知識庫一字不差', { skip: !IN_VAULT }, () => {
  for (const [k, t] of Object.entries(V)) { const [{ book, ch, v }] = parseRefs(k); const l = readFileSync(`${VAULT_ROOT}/raw_scripture/${BOOKS[book]}/第${ch}章.txt`, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/); assert.equal(l[v - 1].trim(), t, k); }
});
test('每一套的每一件都有卡片，依據的種類都認得', () => {
  for (const s of SETS) { assert.ok(ABSENT[s.id]); for (const x of s.steps) { assert.ok(PIECES[x.p], x.p); if (x.slot) assert.ok(SLOTS.includes(x.slot), x.slot); } }
  for (const [id, p] of Object.entries(PIECES)) { p.unsaid.forEach((u) => { assert.ok(BASIS[u.k], id); if (u.k === 'b') assert.ok(u.by, `${id} ${u.q} 沒寫是誰說的`); }); p.old.forEach((o) => !o.url || assert.match(o.url, /^https:/)); }
});
test('畫面文字不出現內部用語', () => {
  const show = JSON.stringify(PIECES, (k, v) => (k === 'e' || k === 'url' ? undefined : v)) + JSON.stringify(SETS, (k, v) => (['e', 'm', 'id', 'p'].includes(k) ? undefined : v));
  for (const w of ['json', 'STEP', '考證', '核對', '資料', 'glb', 'Codex', '維基']) assert.ok(!show.includes(w), w);
});
