import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, seek, step, move, tick, tap, hands, crossedCues, storyHash, indexFromHash } from '../src/story/player.js';

const items = [
  { id: 'act1', kind: 'act', act: 1, D: 4 },
  { id: '1', kind: 'beat', act: 1, D: 10, src: { hands: { n: 4 } }, cues: [[1,'a'], [2,'b'], [3,'c'], [4,'d']] },
  { id: '2', kind: 'beat', act: 1, D: 6 },
];

test('按下一步、上一步，都接著一路播下去', () => {
  let s = step(items, initialState(), 1);
  assert.deepEqual(s, { i: 1, t: 0, mode: 'auto', taps: 0 });
  s = tick(items, s, 12);
  assert.deepEqual([s.i, s.t, s.mode], [2, 2, 'auto']);
  assert.equal(step(items, seek(items, s, 1, 5), -1).i, 1);
  assert.equal(step(items, seek(items, s, 1, 1), -1).i, 0);
});

test('單一手勢只能跨一個交界', () => {
  const s = move(items, initialState(), 100, 0);
  assert.equal(s.i, 1);
  assert.equal(move(items, s, 100, 0).i, 1);
  assert.equal(move(items, s, 100, 1).i, 2);
});

test('自動播放延續、到結尾停', () => {
  const s = { ...initialState(), mode: 'auto' };
  assert.deepEqual(tick(items, s, 20), { i: 2, t: 6, mode: 'hold', taps: 0 });
  assert.equal(tick(items, s, 5).t, 1);
});

test('動手進度追上點擊、時間補完且回捲不減少', () => {
  let s = tap(items[1], initialState(1, 2));
  assert.equal(hands(items[1], s, 0, .25), .5);
  assert.equal(hands(items[1], s, 3, .1), 3);
  assert.equal(hands(items[1], { ...s, t: 10 }, 0, 0), 4);
  assert.equal(hands(items[1], { ...s, t: 8, mode: 'auto' }, 0, 0), 4);
  assert.equal(seek(items, s, 1, 0).taps, 0);
});

test('聲音只向前且最多三個、網址能對應項目', () => {
  assert.deepEqual(crossedCues(items, initialState(1, 0), initialState(1, 5)).map(c => c[1]), ['a','b','c']);
  assert.deepEqual(crossedCues(items, initialState(1, 5), initialState(1, 0)), []);
  assert.equal(storyHash(items[0]), '#act=1');
  assert.equal(indexFromHash(items, '#beat=2'), 2);
  assert.equal(indexFromHash(items, '#nonsense'), 0);
});
