import test from 'node:test';
import assert from 'node:assert/strict';
import { SETS } from '../src/data/pieces.js';
import { parseHash, writeHash, isWardrobeHash, playStep, moveStep, compareRows } from '../src/ui/state.js';

test('網址來回一致', () => {
  for (const set of SETS) {
    const hashes = [`#set=${set.id}`, `#set=${set.id}/feet`, ...set.steps.map(step => `#set=${set.id}/${step.p}`)];
    for (const hash of hashes) assert.equal(writeHash(parseHash(hash)), hash);
    for (const right of SETS) {
      const hash = `#compare=${set.id}/${right.id}`;
      assert.equal(writeHash(parseHash(hash)), hash);
    }
  }
});

test('無效網址回到大祭司整套', () => {
  for (const hash of ['', '#wrong', '#set=high/wrong', '#set=high/robe/extra', '#compare=high', '#compare=high/wrong', '#set=high/']) {
    assert.equal(writeHash(parseHash(hash)), '#set=high');
  }
});

test('從頭播放大祭司剛好走過每一件，然後整套', () => {
  const high = SETS.find(set => set.id === 'high');
  let state = playStep(parseHash('#set=high'), true);
  for (const step of high.steps) {
    assert.equal(writeHash(state), `#set=high/${step.p}`);
    state = playStep(state);
  }
  assert.equal(writeHash(state), '#set=high');
  assert.equal(writeHash(playStep(parseHash('#set=high/feet'), true)), '#set=high/trousers');
  assert.equal(writeHash(moveStep(state, -1)), '#set=high/plate');
  assert.equal(writeHash(moveStep(parseHash('#set=high/trousers'), -1)), '#set=high/trousers');
});

test('對照只列至少一邊有的衣服', () => {
  const rows = compareRows('high', 'yom');
  assert.equal(rows.length, 8);
  assert.equal(rows.find(row => row.slot === '藍外袍').right, '經文沒列');
  assert.ok(!compareRows('priest', 'ash').some(row => row.slot === '胸牌'));
});


test('舊網址和單件捷徑仍可開衣櫃', () => {
  assert.equal(writeHash(parseHash('#item=ephod')), '#set=high/ephod');
  assert.equal(writeHash(parseHash('#high/ephod')), '#set=high/ephod');
  assert.equal(writeHash(parseHash('#compare/high/yom')), '#compare=high/yom');
  assert.ok(isWardrobeHash('#item=ephod'));
  assert.ok(!isWardrobeHash('#set=high/unknown'));
  assert.ok(!isWardrobeHash('#beat=19'));
});
