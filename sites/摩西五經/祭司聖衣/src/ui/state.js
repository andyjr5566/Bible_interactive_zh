import { SETS, PIECES, SLOTS, ABSENT } from '../data/pieces.js';

export const outfit = id => SETS.find(set => set.id === id);
export const whole = id => outfit(id).steps.length;

export function dress(set = 'high', step = whole(set), feet = false) {
  return { view: 'dress', set, step, feet, solo: false, close: false, back: false,
    ephod: 'apron', gem: null, left: 'high', right: 'yom', slot: null };
}

export function wardrobeHash(hash) {
  const value = hash.replace(/^#/, '');
  if (value.startsWith('item=')) return 'high/' + value.slice(5);
  if (value.startsWith('set=')) return value.slice(4);
  if (value.startsWith('compare=')) return 'compare/' + value.slice(8);
  return value;
}

export function isWardrobeHash(hash) {
  const [id, part, right, ...extra] = wardrobeHash(hash).split('/');
  if (id === 'compare') return !!outfit(part) && !!outfit(right) && !extra.length;
  return !!outfit(id) && right === undefined && (part === undefined || part === 'feet' || outfit(id).steps.some(step => step.p === part));
}

export function parseHash(hash) {
  const [id, part, right, ...extra] = wardrobeHash(hash).split('/');
  if (id === 'compare' && outfit(part) && outfit(right) && !extra.length) {
    return { ...dress(), view: 'compare', left: part, right };
  }
  if (!outfit(id) || right !== undefined) return dress();
  if (part === undefined) return dress(id);
  if (part === 'feet') return dress(id, whole(id), true);
  const step = outfit(id).steps.findIndex(item => item.p === part);
  return step === -1 ? dress() : dress(id, step);
}

export function writeHash(state) {
  if (state.view === 'compare') return `#compare=${state.left}/${state.right}`;
  const part = state.feet ? 'feet' : outfit(state.set).steps[state.step]?.p;
  return `#set=${state.set}${part ? '/' + part : ''}`;
}

export function selectStep(state, step, feet = false) {
  return { ...state, step, feet, solo: false, close: false, back: false, gem: null };
}

export function moveStep(state, direction) {
  return selectStep(state, Math.max(0, Math.min(whole(state.set), state.step + direction)));
}

export function playStep(state, starting = false) {
  const last = whole(state.set);
  const step = starting && (state.feet || state.step === last) ? 0 : Math.min(last, state.step + 1);
  return selectStep(state, step);
}

export function compareRows(left, right) {
  return SLOTS.flatMap(slot => {
    const a = outfit(left).steps.find(step => step.slot === slot);
    const b = outfit(right).steps.find(step => step.slot === slot);
    return a || b ? [{ slot, left: a?.s ?? ABSENT[left], right: b?.s ?? ABSENT[right],
      leftAbsent: !a, rightAbsent: !b }] : [];
  });
}

