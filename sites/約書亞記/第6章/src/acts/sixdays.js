import { verses } from '../verses.js';
// 〈六天〉約書亞記 6:1–14：城門關緊；第一天看清楚隊伍；後面五天越過越快，天天都一樣
import { rahab } from '../scene.js';
import { ss } from '../camera.js';
import { standWalls, hideDebris } from '../walls.js';
import { pose, GROUPS, LENGTH } from '../people.js';
import { oneLap, IN, LAP, X } from '../route.js';
import { gateWall, hideProps } from '../props.js';

const lerp = (a, b, k) => a + (b - a) * k, deg = Math.PI / 180, mid = (g) => (GROUPS[g][0] + GROUPS[g][1]) / 2;
const track = oneLap;
const HEAD = IN - 26;                                              // 早上隊伍排在路上，隊首離城還有一段

/** 一段路：keys 是 [時刻, 速度]，key(F) 裡的 F 調到剛好走完 goal */
function motion(key, goal) {
  const area = (K) => { let a = 0; for (let i = 1; i < K.length; i++) a += (K[i][0] - K[i - 1][0]) * (K[i][1] + K[i - 1][1]) / 2; return a; };
  const a0 = area(key(0)), F = (goal - a0) / (area(key(1)) - a0), K = key(F), t0 = K[0][0], n = Math.ceil((K[K.length - 1][0] - t0) * 60) + 2, d = new Float32Array(n), ph = new Float32Array(n), sp = new Float32Array(n);
  let q = 1; for (let i = 1; i < n; i++) { const x = t0 + i / 60; while (q < K.length - 1 && K[q][0] < x) q++; const v = lerp(K[q - 1][1], K[q][1], Math.min(1, (x - K[q - 1][0]) / (K[q][0] - K[q - 1][0]))); sp[i] = v; d[i] = d[i - 1] + v / 60; ph[i] = ph[i - 1] + Math.min(v, 3 + v * 0.02) / 60 / 0.6 * Math.PI; }
  const at = (A) => (t) => { const u = Math.min(n - 1, Math.max(0, (t - t0) * 60)), i = Math.min(n - 2, Math.floor(u)); return lerp(A[i], A[i + 1], u - i); };
  return { F, dist: at(d), phase: at(ph), speed: at(sp) };
}

export function create(D) {
  const T = { closed: 1.0 };
  T.order = T.closed + D('closed') + 0.9; T.verse = T.order + D('order') + 0.2; T.walk = T.order + 1.2;
  T.guard = T.verse + 5.4; T.priests = T.guard + D('guard') + 1.3; T.ark = T.priests + D('priests') + 0.9; T.rear = T.ark + D('ark') + 1.5; T.silent = T.rear + D('rear') + 1.4;
  T.lapse = T.silent + 0.4; T.camp = T.silent + Math.max(D('silent') + 1.4, 7.2); T.night = T.camp + D('camp') + 0.5; T.dawn = T.night + 1.1;
  const slow = 1.2;
  // 第一天：走到城前面（鏡頭在看全景）→ 照平常的速度讓人看清楚 → 快轉繞完、回營
  const reach = IN + 11.5 + 1.5 + mid('guard') - HEAD, day1 = motion((F) => [[T.walk, 0], [T.walk + 1.5, F], [T.guard - 2, F], [T.guard - 0.4, slow], [T.lapse, slow]], reach + slow * (T.lapse - T.guard + 0.4)), a1 = reach + slow * (T.lapse - T.guard + 0.4);
  const rest = motion((F) => [[T.lapse, slow], [T.lapse + 2.2, F], [T.night - 1.6, F], [T.night, 0]], IN + LAP + 14 + LENGTH - HEAD - a1);
  const days = []; let at = T.dawn;
  for (const len of [6.4, 5.4, 5.2, 5.2, 5.2]) { const s = at, e = at + len; days.push({ s, e, m: motion((F) => [[s, F * 0.6], [s + 0.6, F], [e - 0.9, F], [e - 0.3, F * 0.5]], IN + LAP + 14 + LENGTH - HEAD) }); at = e; }
  T.second = days[0].s + 0.5; T.every = days[2].s + 0.2; T.verse2 = days[3].s; T.last = at; T.end = at + 2.4;
  const dayOf = (t) => { let n = 0; for (const d of days) if (t >= d.s) n++; return n; };
  const now = (t) => { const n = dayOf(t); return n ? days[n - 1].m : t < T.lapse ? day1 : { dist: (x) => a1 + rest.dist(x), phase: (x) => day1.phase(T.lapse) + rest.phase(x), speed: rest.speed }; };
  const where = (t) => HEAD + now(t).dist(t);
  // 角聲：看隊伍時一段；之後每天繞到一半吹一次
  const blows = [[T.priests + D('priests') * 0.55, T.priests + D('priests') + 3.2], [T.lapse + 2.4, T.lapse + 4.8], ...days.map((d) => [d.s + 1.4, d.s + 3.2])];
  const blow = (t) => { for (const [a, b] of blows) if (t > a - 0.6 && t < b + 0.6) return ss(a - 0.6, a, t) * (1 - ss(b, b + 0.6, t)); return 0; };
  const spot = (g, k) => (t) => { const s = where(t) - lerp(GROUPS[g][0], GROUPS[g][1], k); return track.at(Math.min(X, Math.max(0, s))); };
  const follow = (g, k, w, pitch) => { const f = spot(g, k); return (t) => { const p = f(t), a = Math.atan2(p.x / 18.9, p.z / 16.4) * 0.72; return { x: p.x - Math.sin(a) * 1.0, y: 1.5, z: p.z - Math.cos(a) * 1.0, az: a, pitch, w, h: w * 0.5, lift: 0 }; }; };
  const ga = Math.atan2(gateWall.nx, gateWall.nz);
  return {
    id: 'sixdays', title: '六天', T, ask: null,
    says: ['closed', 'order', 'guard', 'priests', 'ark', 'rear', 'silent', 'camp', 'second', 'every'].map((id) => [T[id], id]),
    sounds(cue, s) {
      cue(0, () => { s.loop('wind', 0.9, 2); s.loop('music', 0.8, 3); s.loop('march', 0, 0.5); });
      cue(T.walk + 0.4, () => { s.loop('march', 1, 1.4); s.rate('march', 1.5, 0.5); }); cue(T.guard - 1.6, () => s.rate('march', 1, 1.2));
      [0, 0.7, 1.5].forEach((d, i) => cue(blows[0][0] + d, () => s.hit(`horn-${i + 1}`, { gain: 0.75, pan: (i - 1) * 0.35 })));
      cue(T.silent, () => s.loop('music', 0.4, 3)); cue(T.lapse, () => s.rate('march', 1.7, 2)); cue(T.night - 1, () => s.loop('march', 0, 1));
      blows.slice(1).forEach(([a], i) => { cue(a, () => s.hit(`horn-${i % 4 + 1}`, { gain: 0.75, pan: -0.3 })); cue(a + 0.6, () => s.hit(`horn-${(i + 2) % 4 + 1}`, { gain: 0.6, pan: 0.35 })); });
      for (const d of days) { cue(d.s + 0.1, () => { s.loop('march', 1, 0.6); s.rate('march', 1.7, 0.2); }); cue(d.e - 0.9, () => s.loop('march', 0.25, 0.7)); } cue(T.last - 0.4, () => s.loop('march', 0, 1.2));
    },
    verses: [
      [T.verse, T.guard - 0.9, ...verses.sixdays[0]],
      [T.verse2, T.last + 1.4, ...verses.sixdays[1]],
    ],
    plan: [[-9, 1, 'camp'], [T.closed + 1.6, 3.6, 'gate'], [T.order - 0.4, 3.2, 'wide'], [T.guard - 2.6, 3.0, 'guard'], [T.priests - 1.3, 2.4, 'priests'], [T.ark - 1.2, 2.2, 'ark'], [T.rear - 1.2, 2.6, 'rear'], [T.lapse - 0.2, 3.4, 'lapse']],
    shots: {
      camp: (t) => ({ x: -23, y: 1.5, z: 37 - t * 0.5, az: -22 * deg, pitch: 33, w: 42, h: 27, lift: 0 }),
      gate: (t) => ({ x: gateWall.x + gateWall.nx * 1.5, y: 2.6, z: gateWall.z + gateWall.nz * 1.5, az: ga * 0.6 + t * 0.006, pitch: 26, w: 18, h: 11, lift: 0 }),
      wide: (t) => ({ x: -1, y: 1, z: 1.5, az: (-14 + (t - T.order) * 0.4) * deg, pitch: 49, w: 48, h: 38, lift: 0.44 * ss(T.verse - 2, T.verse, t) }),
      guard: follow('guard', 0.45, 18, 35), priests: follow('priests', 0.5, 14, 33), ark: follow('ark', 0.5, 11.5, 34), rear: follow('rear', 0.12, 17, 37),
      lapse: (t) => { const k = ss(T.lapse, T.last, t); return { x: -1, y: 1, z: 1.2, az: lerp(-20, 14, k) * deg, pitch: lerp(48, 50, k), w: 47, h: 36, lift: 0.4 * ss(T.verse2 - 2, T.verse2, t) }; },
    },
    light(t) {
      const K = [[0, 'dawn'], [T.closed + 3, 'morning'], [T.rear, 'morning'], [T.lapse + 2, 'noon'], [T.camp - 1.5, 'noon'], [T.night - 1.2, 'dusk'], [T.night, 'night'], [T.dawn - 0.2, 'night']];
      for (const d of days) { const L = d.e - d.s; K.push([d.s + L * 0.16, 'dawn'], [d.s + L * 0.42, 'noon'], [d.s + L * 0.6, 'noon'], [d.e - 0.95, 'dusk'], [d.e - 0.35, 'night'], [d.e - 0.05, 'night']); } K.push([1e5, 'night']);
      let i = 1; while (K[i][0] < t) i++; return [K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], t)];
    },
    tag(t) {
      const G = [['guard', '帶兵器的', 0.45, 3.3], ['priests', '七個祭司', 0.5, 2.75], ['ark', '約櫃', 0.5, 2.75, '起行時蒙上純藍色的毯子（民 4:6）'], ['rear', '後隊', 0.12, 2.75]];
      for (const [g, name, k, y, note] of G) if (t > T[g] + 0.1 && t < T[g] + Math.max(D(g) + 0.7, 2.6)) { const p = spot(g, k)(t); return { name, note, at: [p.x, y, p.z] }; }
      return t > 0.8 && t < T.closed + 1.9 ? { name: '以色列人的營', at: [-27, 4.4, 47] } : null;
    },
    badge(t) { if (t < T.silent - 0.2 || t > T.last + 1.6) return null; const n = dayOf(t), e = n ? days[n - 1].e - 0.9 : T.night - 1.2; return { text: `第${'一二三四五六'[n]}天`, n: n + (t > e ? 1 : 0), total: 6, icon: 'sun' }; },
    note: () => '',
    enter() { hideDebris(); hideProps(); standWalls(); rahab.cord.position.z = 0.19; },
    leave() {},
    paint(t, real) {
      const m = now(t), v = m.speed(t); standWalls();
      pose({ track, dist: where(t), phase: m.phase(t), gait: Math.min(1, v), stood: 99, turn: 0, shout: 0, run: -1, blow: blow(t), t: real });
    },
  };
}
