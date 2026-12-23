import test from 'node:test';
import assert from 'node:assert/strict';
import { dressPlan, plansFor, visibleModels, donStages, stageProgress } from '../src/three/dress.js';

test('大祭司照次序穿衣，外袍穿好才藏腰帶', () => {
  const sequence = ['trousers', 'check', 'sash', 'robe', 'ephod', 'band', 'breast', null, 'crown', 'plate'];
  const models = ['body'];
  sequence.forEach((model, step) => {
    if (model) models.push(model);
    if (model === 'robe') models.push('bells');
    const plan = dressPlan('high', step);
    assert.deepEqual(plan.models, models);
    assert.equal(visibleModels(plan, step === 3).includes('sash'), step === 2 || step === 3);
  });
  assert.deepEqual(dressPlan('high', sequence.length).models, models);
});

test('七月初十、收壇灰、看腳、單獨看', () => {
  assert.deepEqual(dressPlan('yom', 4).models, ['body', 'trousers', 'tunic', 'ysash', 'crown']);
  assert.deepEqual(dressPlan('ash', 2).models, ['body', 'trousers', 'tunic']);
  assert.deepEqual(dressPlan('high', 0, { feet: true, solo: true }).models, dressPlan('high', 10).models);
  assert.deepEqual(dressPlan('high', 3, { solo: true }).models, ['robe', 'bells']);
  assert.deepEqual(dressPlan('high', 7, { solo: true }).models, ['breast']);
  assert.deepEqual(dressPlan('high', 9, { solo: true }).models, ['plate']);
  assert.deepEqual(dressPlan('high', 4, { solo: true, ephod: 'vest' }).models, ['ephod', 'vest']);
});

test('比較衣服的同一格，沒有的維持整套', () => {
  const state = { view: 'compare', left: 'high', right: 'yom', slot: '內袍' };
  assert.deepEqual(plansFor(state).map(p => p.models), [['body', 'trousers', 'check'], ['body', 'trousers', 'tunic']]);
  assert.deepEqual(plansFor({ ...state, slot: '胸牌' }).map(p => p.focus), ['breast', 'whole']);
  assert.deepEqual(plansFor({ ...state, right: 'high' })[0], plansFor({ ...state, right: 'high' })[1]);
  assert.equal(plansFor({ ...state, view: 'dress', set: 'high', step: 0 })[0].focus, 'trousers');
});

test('穿衣動畫各段相接且進度限制在 0 到 1', () => {
  const stages = donStages(dressPlan('high', 3));
  assert.deepEqual(stages.map(s => [s.mode, s.start, s.end]), [['down', 0, 2200], ['pop', 2200, 3100]]);
  assert.equal(stageProgress(stages[1], 1800), 0);
  assert.equal(stageProgress(stages[1], 2650), .5);
  assert.equal(stageProgress(stages[1], 4000), 1);
  assert.equal(donStages(dressPlan('high', 4, { ephod: 'vest' }))[0].mode, 'down');
  assert.deepEqual(donStages(dressPlan('high', 7)), []);
});
