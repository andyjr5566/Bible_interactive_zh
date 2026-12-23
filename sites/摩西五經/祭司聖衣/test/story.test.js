import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACTS, BEATS } from '../src/data/story.js';
import { STAGE } from '../src/story/beats.js';
import { MOODS } from '../src/story/moods.js';
import { ITEMS } from '../src/story/time.js';
import { parseRefs, keyOf } from '../src/data/refs.js';
const V = JSON.parse(readFileSync(new URL('../src/data/verses.json', import.meta.url), 'utf8'));
const len = (t) => [...t].length;

test('55 拍、七幕，順序不亂', () => { assert.deepEqual(BEATS.map((b) => b.n), Array.from({ length: 55 }, (_, i) => i + 1)); assert.equal(ACTS.length, 7); assert.ok(BEATS.every((b, i) => !i || b.act - BEATS[i - 1].act >= 0)); });
test('經文是那一節裡逐字的一段；「免得死亡」在那一段裡', () => {
  for (const b of BEATS) if (b.v) { assert.ok(V[b.v[0]]?.includes(b.v[1]), `${b.n} ${b.v[0]}`); if (b.solemn) assert.ok(b.v[1].includes(b.solemn), String(b.n)); }
});
test('依據：照經文的都有章節，照人的都寫是誰', () => {
  for (const b of BEATS) { assert.ok(b.basis.length, String(b.n)); for (const [k, head, note] of b.basis) { assert.ok('abcd'.includes(k)); assert.ok(head); if (k === 'a' && note) for (const r of parseRefs(note)) assert.ok(V[keyOf(r)], `${b.n} ${keyOf(r)}`); if (k === 'b' || k === 'd') assert.ok(note, `${b.n} ${head}`); } if (b.guess) assert.ok(b.basis.some(([k]) => k === 'd'), String(b.n)); }
});
test('字數：拍名 9 字、短句 40 字、開場 90 字、詞最多四個', () => {
  for (const b of BEATS) { assert.ok(len(b.title) <= 9, b.title); if (b.line) assert.ok(len(b.line) <= 40, `${b.n} ${len(b.line)}`); }
  for (const a of ACTS) { assert.ok(len(a.why) <= 90, `${a.n} ${len(a.why)}`); assert.ok(a.words.length <= 4); }
});
test('畫面文字不出現內部用語，也沒有錯的說法', () => {
  const show = JSON.stringify([ACTS, BEATS]);
  for (const w of ['json', 'STEP', '＊', '考證', '核對', '資料', 'glb', 'Codex', '維基', '粗模', '這一拍', '彩色花袍', '腳上綁', '拖出', '釘上去']) assert.ok(!show.includes(w), w);
});
test('每一項都有場景、鏡頭、光線，時間在長度以內', () => {
  for (const i of ITEMS) {
    const s = STAGE[i.id]; assert.ok(s, i.id); assert.ok(['shop', 'court', 'hor', 'plain'].includes(s.set), i.id);
    for (const m of Array.isArray(s.mood) ? s.mood.map((x) => x[1]) : [s.mood]) assert.ok(MOODS[m], `${i.id} ${m}`);
    if (s.clip) assert.equal(s.clip.length, s.clipLen.length); else { assert.ok(s.play && s.shot.length, i.id); s.shot.reduce((a, [t]) => { assert.ok(t >= a && t <= i.D + .001, i.id); return t; }, 0); }
    const { verse, line } = i.windows; if (verse && line) assert.ok(verse[1] <= line[0] || line[1] <= verse[0], i.id);
    for (const [t] of i.cues) assert.ok(t >= 0 && t <= i.D, i.id);
  }
});
