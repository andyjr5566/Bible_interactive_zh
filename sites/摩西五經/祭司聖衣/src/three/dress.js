import { SETS } from '../data/pieces.js';
import { DON } from './views.js';

export function dressPlan(id, step, { feet = false, solo = false, ephod = 'apron', slot = null } = {}) {
  const { steps } = SETS.find(s => s.id === id);
  if (slot) {
    const index = steps.findIndex(s => s.slot === slot);
    step = index < 0 ? steps.length : index;
  }
  const piece = feet ? null : steps[step];
  const focus = feet ? 'feet' : piece?.p === 'urim' ? 'urim' : piece?.m[0] === 'ysash' ? 'sash' : piece?.m[0] ?? 'whole';
  const alone = solo && !!piece;
  const models = alone ? (focus === 'urim' ? ['breast'] : [...piece.m])
    : ['body', ...steps.slice(0, feet ? steps.length : step + 1).flatMap(s => s.m)];
  if (ephod === 'vest' && models.includes('ephod')) models.push('vest');
  return { models, focus, alone, ephod, selected: focus === 'urim' ? ['breast'] : piece?.m ?? [],
    // 蓋在裡面、會穿出來的：{ 裡面那件: 外面那件 }。外面那件穿好以後就藏起來。
    covered: { ...(models.includes('robe') && { sash: 'robe' }), ...(models.includes('tunic') && { trousers: 'tunic' }), ...(models.includes('check') && { trousers: 'check' }) } };
}

export function plansFor(state) {
  if (state.view === 'compare') return [state.left, state.right].map(id => dressPlan(id, Infinity, { slot: state.slot, ephod: state.ephod }));
  return [dressPlan(state.set, state.step, { ...state, slot: null })];
}

export function visibleModels(plan, dressing = false) {
  return plan.models.filter(m => !plan.covered[m] || dressing && plan.covered[m] === plan.focus);
}

export function donStages(plan) {
  if (plan.focus === 'urim' || plan.focus === 'feet') return [];
  const model = plan.selected[0];
  const key = model === 'ysash' ? 'sash' : model === 'ephod' && plan.ephod === 'vest' ? 'vest' : model;
  let end = 0;
  return (DON[key] ?? []).map(([parts, mode, seconds]) => {
    const start = end;
    end += seconds * 1000;
    return { parts, mode, start, end };
  });
}

export function stageProgress(stage, elapsed) {
  return Math.max(0, Math.min(1, (elapsed - stage.start) / (stage.end - stage.start)));
}
