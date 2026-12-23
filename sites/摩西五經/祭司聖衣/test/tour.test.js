import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TOURS, begin, react, view, arrowAt, barAt } from '../src/ui/tour.js';
import { WARDROBE } from '../src/data/narration.js';

const at = i => ({ tour: 'walk', i, done: false });
const did = i => ({ ...at(i), done: true });

test('一路按「下一個」走得完，每一步都停下來等', () => {
  let s = begin('walk'), n = 0;
  while (s) { const v = view(s); assert.equal(v.count, `第 ${n + 1} 步／共 8 步`); assert.equal(v.text, WARDROBE[v.say]); assert.ok(v.main && v.skip); s = react(s, 'tour-next'); n++; }
  assert.equal(n, 8);
  assert.equal(react(begin('compare'), 'tour-next'), null);
});

test('每一步都可以不看', () => { for (let i = 0; i < 8; i++) assert.equal(react(at(i), 'tour-skip'), null); });

test('照做了，留在同一步，說「對，就是這樣」，箭頭移到「下一個」', () => {
  for (const [i, act] of [[4, 'close'], [4, 'back'], [5, 'play'], [6, 'tab']]) {
    assert.ok(view(at(i)).quiet);
    const s = react(at(i), act), v = view(s);
    assert.deepEqual(s, did(i));
    assert.deepEqual([v.text, v.main, v.point, v.quiet, v.say], ['對，就是這樣', '下一個', 'main', false, null]);
    assert.equal(react(s, act), s);
    assert.deepEqual(react(s, 'tour-next'), at(i + 1));
  }
});

test('點清單裡任何一件，直接說那一件', () => { for (const act of ['step', 'feet']) assert.deepEqual(react(at(1), act), at(2)); });

test('人要拖超過 40px 才算', () => {
  const s = at(3);
  assert.equal(react(s, 'drag', 40), s);
  assert.deepEqual(react(s, 'drag', 41), did(3));
});

test('按了別的東西，教學留在原地', () => {
  for (let i = 0; i < 8; i++) for (const act of ['sound', 'expand', 'next', 'compare', 'gem']) { const s = at(i); assert.equal(react(s, act), s); }
  assert.deepEqual(react(at(2), 'story'), at(2));
  const early = at(2); assert.equal(react(early, 'drag', 300), early);
});

test('最後一步按「回到故事」也算看完', () => { assert.equal(react(at(7), 'story'), null); assert.equal(view(at(7)).main, '知道了'); });

test('旁白都有稿子，錄音檔都在', () => {
  const used = Object.values(TOURS).flat().map(s => s.say);
  assert.deepEqual([...used].sort(), Object.keys(WARDROBE).sort());
  for (const name of used) assert.ok(existsSync(new URL(`../public/voice/${name}.mp3`, import.meta.url)), name);
});

const screen = { width: 390, height: 844 }, box = (left, top, right, bottom) => ({ left, top, right, bottom });

test('箭頭貼著目標站，不跑出畫面', () => {
  assert.deepEqual(arrowAt(box(0, 420, 390, 500), 'below', 44, screen).box, box(173, 500, 217, 570));
  assert.deepEqual(arrowAt(box(200, 100, 260, 144), 'beside', 44, screen).box, box(130, 100, 200, 144));
  assert.equal(arrowAt(box(360, 0, 390, 44), 'below', 44, screen).x, 366);
});

test('教學條放下緣，碰到不能蓋的就往上讓，放不下就說放不下', () => {
  const zone = box(0, 500, 390, 790), bar = { width: 366, height: 120 };
  assert.deepEqual(barAt(zone, bar), { left: 12, top: 662 });
  assert.deepEqual(barAt(zone, bar, [box(120, 795, 260, 838), box(170, 725, 214, 795)]), { left: 12, top: 597 });
  assert.equal(barAt(zone, bar, [box(0, 420, 390, 500), box(170, 500, 214, 700)]), null);
});
