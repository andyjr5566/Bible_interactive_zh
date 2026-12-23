import test from 'node:test';
import assert from 'node:assert/strict';
import { guide } from '../src/story/guide.js';
import { ITEMS } from '../src/story/time.js';
import { SAY, GUIDE } from '../src/data/narration.js';

const item = (id) => ITEMS.find((x) => x.id === id), ask = (more = {}) => ({ seen: new Set(), acted: false, done: false, ...more });

test('故事停著的時候，每一種情況都看得到怎麼繼續', () => {
  for (const it of ITEMS) {
    const paused = guide({ item: it, mode: 'hold', t: 1 });
    assert.deepEqual(paused.main, ['繼續播放', 'play'], it.id);
    if (!it.invite) continue;
    for (const a of [ask(), ask({ acted: true }), ask({ seen: new Set(Object.keys(it.src.spots ?? {})) })]) {
      const final = it === ITEMS.at(-1), g = guide({ item: it, final, mode: 'auto', t: it.D - .03, ask: a, taps: it.src.hands?.n ?? 0, h: it.src.hands?.n ?? 0 });
      assert.ok([g.main, g.other].some((x) => x?.[1] === (final ? 'restart' : 'go')), it.id);
    }
  }
});

test('播放中不出現；邀請唸到了才出現', () => {
  const it = item('2');
  assert.equal(guide({ item: it, mode: 'auto', t: it.invite[0] - .1 }), null);
  assert.equal(guide({ item: it, mode: 'auto', t: it.invite[0] + .1 }).point, 'spot');
});

test('點東西：先請人點，點過會說還剩幾樣，全部點完請人繼續', () => {
  const it = item('2'), ids = Object.keys(it.src.spots), at = (n) => guide({ item: it, mode: 'auto', t: it.D, ask: ask({ seen: new Set(ids.slice(0, n)) }) });
  assert.equal(at(0).point, 'spot');
  assert.match(at(1).text, new RegExp(`還有 ${ids.length - 1} 樣`));
  assert.equal(at(1).point, 'main');
  assert.match(at(ids.length).text, /都看過了/);
});

test('敲金子：一步一步說還要幾下，換成剪的會說，做完指著繼續', () => {
  const it = item('4'), at = (taps, h = taps) => guide({ item: it, mode: 'auto', t: it.D, ask: ask(), taps, h });
  assert.deepEqual(at(0).main, ['敲一下', 'hand']);
  assert.equal(at(1).text, '再敲 4 下');
  assert.deepEqual(at(5).main, ['剪一條', 'hand']);
  assert.match(at(5).text, /改用剪的/);
  assert.equal(at(6).text, '再剪 2 條');
  assert.equal(at(8, 7.2).main, undefined);
  assert.deepEqual(at(8).main, ['繼續', 'go']);
  assert.equal(at(8).point, 'main');
});

test('請人動手的那一段，旁白最後都是邀請；提示都有錄音稿', () => {
  for (const id of Object.keys(SAY)) { const it = item(id); if (it.src.spots || it.src.hands || it.src.open || it.src.link) assert.ok(it.invite, id); if (it.invite) assert.ok(it.src.spots || it.src.hands || it.src.open || it.src.link, id); for (const name of Object.values(it.src.hands?.cue ?? {})) assert.ok(GUIDE[name], name); }
  for (const text of Object.values(GUIDE)) assert.ok(!/[「」＊＃]/.test(text));
});

test('連到別的網站：先請人按，看完回來指著繼續', () => {
  const it = item('30'), at = (more) => guide({ item: it, mode: 'auto', t: it.D, ask: ask(more) });
  assert.deepEqual([at().main[1], at().other[1]], ['link', 'go']);
  assert.deepEqual(at({ acted: true }).main, ['繼續', 'go']);
});
test('一件一件做的，每一步都說下一步是什麼', () => {
  for (const it of ITEMS) if (Array.isArray(it.src.hands?.label)) { const { label, say } = it.src.hands; label.forEach((x, k) => assert.ok(say[k] || label[k - 1] === x, `${it.id} ${x}`)); }
});
