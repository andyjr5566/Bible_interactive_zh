const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const initialState = (i = 0, t = 0) => ({ i, t, mode: 'hold', taps: 0 });

export function seek(items, state, i, t = 0, mode = 'hold') {
  i = clamp(i, 0, items.length - 1);
  return { i, t: clamp(t, 0, items[i].D), mode, taps: i === state.i && t > 0 ? state.taps : 0 };
}

// 按了上一步、下一步，就從那裡一直播下去，不會播完一小段又停住
export function step(items, state, direction) {
  const i = direction < 0 && state.t >= 1.5 ? state.i : state.i + direction;
  return seek(items, state, i, 0, 'auto');
}

// 手勢由呼叫端記住第一次接觸的項目，直到下一次手勢。
export function move(items, state, delta, origin = state.i, direction = Math.sign(delta)) {
  let { i, t } = state;
  t += delta;
  const low = Math.max(0, origin - (direction < 0 ? 1 : 0));
  const high = Math.min(items.length - 1, origin + (direction > 0 ? 1 : 0));
  if (t > items[i].D && i < high) { t -= items[i].D; i++; }
  else if (t < 0 && i > low) { i--; t += items[i].D; }
  return seek(items, state, i, t);
}

export function tick(items, state, dt) {
  if (state.mode === 'hold') return state;
  let { i, t, mode } = state;
  t += Math.max(0, dt);
  if (mode === 'auto') {
    while (t >= items[i].D && i < items.length - 1) { t -= items[i].D; i++; }
  }
  if (t >= items[i].D) mode = 'hold';
  return seek(items, state, i, t, mode);
}

export function tap(item, state) {
  return { ...state, taps: Math.min(item.src?.hands?.n ?? 0, state.taps + 1) };
}

// trial：讀者自己動手，只看按了幾下
export function hands(item, state, previous, dt, wasAuto = false, trial = false) {
  const n = item.src?.hands?.n ?? 0;
  if (trial) return clamp(Math.max(previous, Math.min(state.taps, previous + dt * 2.4)), 0, n);
  if (item.invite && item.hands && state.t >= item.invite[0]) return 0;   // 輪到讀者，換一塊還沒敲的
  if (item.invite && !item.hands) return 0;   // 只給讀者做的，示範寫在 beats.js
  if (item.hands) return n * clamp((state.t - item.hands[0]) / (item.hands[1] - item.hands[0]), 0, 1);
  const auto = state.mode === 'auto' || wasAuto;
  const p = state.t / item.D;
  const scheduled = n * clamp(auto ? (p - .25) / .55 : (p - .65) / .35, 0, 1);

  return clamp(Math.max(previous, scheduled, Math.min(state.taps, previous + dt * 2)), 0, n);
}

export function crossedCues(items, before, after) {
  if (after.i < before.i || (after.i === before.i && after.t <= before.t)) return [];
  const cues = [];
  for (let i = before.i; i <= after.i && cues.length < 3; i++) {
    const from = i === before.i ? before.t : -Infinity;
    const to = i === after.i ? after.t : items[i].D;
    for (const cue of items[i].cues ?? []) {
      if (cue[0] > from && cue[0] <= to) cues.push(cue);
      if (cues.length === 3) break;
    }
  }
  return cues;
}

export function storyHash(item) {
  return item.kind === 'act' ? '#act=' + item.act : '#beat=' + item.id;
}

export function indexFromHash(items, hash) {
  const i = items.findIndex(item => storyHash(item) === hash);
  return Math.max(0, i);
}

