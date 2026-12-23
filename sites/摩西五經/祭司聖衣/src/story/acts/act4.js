// 第四幕　第一次穿上
import { P, H, upTo, SONS, MOSES, AARON, OWN, mix, on, ease, turned, body, DOOR, ring } from './common.js';

// ── 小工具（第五幕也用） ──────────────────────────────
// 照時間走一串姿勢：[[秒, 值]…]，中間慢起慢停。值可以是數字、座標，或一隻手。
export const blend = (a, b, k) => {
  if (a == null) return b; if (b == null) return a;
  if (typeof a === 'number' && typeof b === 'number') return mix(a, b, k);
  if (Array.isArray(a) || Array.isArray(b)) { const n = (Array.isArray(a) ? a : b).length, g = (v, i) => (Array.isArray(v) ? v[i] : v); return Array.from({ length: n }, (_, i) => mix(g(a, i), g(b, i), k)); }
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, blend(a[n], b[n], k)]));
};
export const track = (t, list) => {
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const next = list[i + 1]; if (!next || t <= list[i][0]) return list[i][1];
  return blend(list[i][1], next[1], ease((t - list[i][0]) / (next[0] - list[i][0])));
};
// 一個人的手。q 是 1 左手、-1 右手；位置寫成「誰的身前」（預設自己，o.on 可以換成別人）
export const person = (xz, face) => {
  const b = body(xz, face);
  const hand = (q, p, d, f, o = {}) => { const g = o.on ?? b; return { at: g.at(p), dir: g.dir(d), palm: g.dir(f), curl: o.c ?? .3, thumb: o.th ?? .3, elbow: b.dir(o.e ?? [q * .55, -1, -.55]) }; };
  return { xz, face, ...b, hand, rest: (q, dx = 0) => hand(q, [q * (.262 + dx), .925 + dx * .25, .05], [q * dx * 1.5, -1, .15], [-q, .1, .05], { c: .22, th: .2 }) };
};
// 走路：[[秒, [x, z]]…]，兩點之間走直線。回傳現在的位置、走了幾公尺、步子多大（停下來就站直）
export const path = (t, list) => {
  let i = 0, walk = 0; const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  while (i + 1 < list.length && t >= list[i + 1][0]) { walk += far(list[i][1], list[i + 1][1]); i++; }
  const [t0, a] = list[i], next = list[i + 1]; if (!next || t <= t0) return { at: a, walk, stride: 0 };
  const d = far(a, next[1]), k = (t - t0) / (next[0] - t0), q = ease(k);
  return { at: blend(a, next[1], q), walk: walk + d * q, stride: Math.min(1, d * 6 * k * (1 - k) / (next[0] - t0) / .5) };
};
// 只有一件衣服、裡面沒有人：拿在手上、放在凳子上。c 是那件衣服的中心，要放到場景的 to；face 轉向、lean 前後倒
export const garment = (s, name, model, c, to, { face = 90, lean = 0, ...more } = {}) => {
  const a = lean * Math.PI / 180, q = turned(face, [c[0], c[1] * Math.cos(a) - c[2] * Math.sin(a), c[1] * Math.sin(a) + c[2] * Math.cos(a)]);
  s.put(name, { hi: true, wear: [model], at: to.map((v, i) => v - q[i]), face, lean, parts: { 'body.body': 0, ...more } });
};
export const inOut = (s, a = .45, b = .45) => s.dim(Math.max(a ? 1 - s.span(0, a) : 0, b ? s.span(s.D - b, s.D) : 0));   // 這一段開頭、結尾暗一下
const uneased = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : .5 - Math.sin(Math.asin(1 - 2 * q) / 3));
// 衣服從頭上往下放，下緣剛好在 y 這個高度；[上緣, 下緣] 是那件衣服的範圍
const fall = (y, [top, low]) => uneased((top - y) / (top - low));

// ── 第四幕 ──────────────────────────────
const A0 = [DOOR, 0], A = person(A0, 90);
const ROW = (i) => [DOOR - 1.05, (1.5 - i) * 1.15];   // 四個兒子在亞倫後面，從畫面左邊到右邊照長幼
const COURT = ['laver', 'laver_water', 'altar'];
const sons = (s, o, more = () => ({})) => SONS.forEach((name, i) => s.put(`son${i}`, { skin: true, at: ROW(i), face: 90, ...o, ...more(i) }));
const own = { wear: ['tunic'], tint: OWN };
// 水罐：G 是罐身中間的位置，a 是罐嘴朝哪邊（度），tilt 倒多斜。回傳罐嘴、把手的位置
export const jug = (s, name, G, a, tilt, k = 1) => {
  const r = a * Math.PI / 180, t = tilt * Math.PI / 180, at = ([x, y, z]) => { const u = k * (x * Math.cos(t) - (y - .15) * Math.sin(t)), v = k * (x * Math.sin(t) + (y - .15) * Math.cos(t)); return [G[0] + u * Math.cos(r) + k * z * Math.sin(r), G[1] + v, G[2] - u * Math.sin(r) + k * z * Math.cos(r)]; };
  s.prop(name, { at: at([0, 0, 0]), rot: [0, a, tilt], scale: k });
  return { at, lip: at([-.088, .285, 0]), grip: at([.135, .165, 0]), low: at([-.02, .02, 0]) };
};
const behind = (x, z = -.40) => { const p = A.at([x, 0, z]); return [p[0], p[2]]; };   // 摩西站在亞倫後面，手從兩邊伸過來，才不會擋住衣服
// 亞倫左手邊的凳子，還沒戴上的先放在上面。c 是那件的中心，on 是放在凳子上的位置，to 是戴好的位置（都用亞倫的身前座標）
const TOP = .7875, PIECE = {
  breast: { c: [0, 1.312, .160], on: [.81, TOP + .012, -.34], lean: -90 }, crown: { c: [0, 1.7825, -.0075], on: [1.15, TOP + .112, -.38], lean: 0 },
  plate: { c: [0, 1.73, .07], on: [.98, TOP + .02, -.20], lean: 0, parts: { 'plate.platecord': 0 } },
};
const table = (s, left) => {
  s.prop('stool', { at: A.at([.98, 0, -.34]), rot: [0, 90, 0], scale: [1.95, 1.75, 1.3] });
  for (const n of left) garment(s, n + '1', n, PIECE[n].c, A.at(PIECE[n].on), { lean: PIECE[n].lean, ...PIECE[n].parts });
};
export const WORLD = { at: (p) => p, dir: (d) => d };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
// 伸出食指去碰一點：tip 是指尖要到的地方
export const point = (who, q, tip, d, f, o = {}) => {
  const a = unit(d), n = unit(f), c = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]];
  return who.hand(q, tip.map((v, i) => v - .129 * a[i] - .021 * n[i] + q * .038 * c[i]), d, f, { on: WORLD, c: [.06, .66, .82, .88], th: .5, ...o });
};
// 裝油的角：G 是手握的地方（開口下面一點），a 是往哪邊倒，tilt 0 是開口朝上。回傳開口和尾巴的位置
const horn = (s, G, a, tilt) => {
  const r = a * Math.PI / 180, t = (tilt - 90) * Math.PI / 180, at = ([x, y]) => { const u = (x - .06) * Math.cos(t) - (y + .005) * Math.sin(t), v = (x - .06) * Math.sin(t) + (y + .005) * Math.cos(t); return [G[0] + u * Math.cos(r), G[1] + v, G[2] - u * Math.sin(r)]; };
  s.prop('p4horn', { at: at([0, 0]), rot: [0, a, tilt - 90] }); return { mouth: at([0, 0]), tail: at([.2, -.075]) };
};
export const add3 = (a, b) => a.map((v, i) => v + b[i]);
const grip = (M, G, q = 1) => ({ ...M.hand(q, [0, 0, 0], [-q * .25, .1, 1], [-q, .05, .1], { c: .72, th: .7 }), at: add3(G, M.dir([q * .026, 0, -.012])) });
const NUM = '一二三四五六七';
const WALK = 2.0;   // 他們從旁邊走過來，走這麼遠

export default {
  act4: { set: 'court', mood: 'morning', shot: [[0, { x: -5, y: 2, h: 9, w: 13, yaw: 58, pitch: 10 }], ['@1-.2', { x: -4.4, y: 1.5, z: -.8, h: 5.4, w: 8, yaw: 60, pitch: 8 }], ['@2-1.4', { x: -4.6, y: 1.3, z: -1, h: 3.6, w: 5.6, yaw: 64, pitch: 6 }], ['@2+2', { x: 4.4, y: .9, z: 0, h: 11.5, w: 19, pw: 13, yaw: 66, pitch: 17 }], [1, { x: 4, y: .9, z: 0, h: 11, w: 18, pw: 12.5, yaw: 64, pitch: 16 }]],
    play(s) {
      s.crowd('door', 1);
      sons(s, own, (i) => ({ at: [ROW(i)[0], ROW(i)[1] - WALK] }));
      s.put('aaron', { ...AARON, ...own, at: [DOOR, -WALK], face: 90, look: 14 * on(s, 1, .5, 1.2) });
      s.put('moses', { ...MOSES, at: [DOOR + .52, -.72 - WALK], face: 90 - 90 * on(s, 2, 3, 1.2), look: -20 * on(s, 1, 1, 1.4) });
      s.prop('basin', { at: [DOOR + .50, 0, 0] }); s.prop('stool', { at: [DOOR + 1.0, 0, -.62] }); jug(s, 'jug', [DOOR + 1.0, .60, -.62], 90, 0);
    } },
  24: { set: 'court', mood: 'morning', hide: ['altar'], shot: [[0, { x: DOOR + .2, y: .82, z: -.6, h: 2.2, w: 2.8, pw: 2.1, yaw: 52, pitch: 10 }], ['@1-.3', { x: DOOR, y: .95, z: -.9, h: 2.5, w: 4.4, pw: 3.2, yaw: 56, pitch: 8 }], ['@1+2.6', { x: DOOR + .1, y: 1.05, z: -.1, h: 2.0, w: 2.6, pw: 2.1, yaw: 48, pitch: 9 }], ['@1+4.2', { x: DOOR + .36, y: .91, z: -.1, h: 2.02, w: 2.0, pw: 1.45, yaw: 44, pitch: 12 }], [1, { x: DOOR + .36, y: .91, z: -.1, h: 1.96, w: 1.9, pw: 1.4, yaw: 40, pitch: 13 }]],
    cues: (D, L) => [1.0, 1.5, 2.0, 2.5].map((d) => [L(1) - 1 + d, 'step', { gain: .12 }]),
    play(s) {
      const go = s.say(1, -.9), k = s.span(go, go + 2.9), dz = -WALK * (1 - k), t0 = s.span(go - .7, go + .1), t1 = s.span(go + 2.7, go + 3.5), face = mix(mix(90, 0, t0), 90, t1), step = { walk: WALK * k, stride: 1 - s.lin(go + 2.6, go + 3) };
      s.crowd('door', 1);
      sons(s, own, (i) => ({ at: [ROW(i)[0], ROW(i)[1] + dz], face, ...step }));
      // 亞倫伸出兩手接水
      const me = person([DOOR, dz], face), reach = s.span(go + 3.1, go + 4), rub = Math.sin(s.t * 5) * .016 * s.span(go + 4.8, go + 5.3), pour = go + 4.3;
      const cup = (q) => track(reach, [[0, me.rest(q)], [1, me.hand(q, [q * (.062 + rub * q), 1.02 + rub * q * .5, .45], [-q * .45, -.12, .9], [-q * .35, 1, .05], { c: .34, th: .25 })]]);
      s.put('aaron', { ...AARON, ...own, hi: true, at: me.xz, face, ...step, bend: 10 * reach, nod: 18 * reach, l: cup(1), r: cup(-1) });
      // 摩西走到凳子旁邊，兩手拿起水罐，倒水
      const M = person([DOOR + .52, -.72 + dz], 0), stool = [DOOR + 1.0, .60, -.62], up = [DOOR + .62, 1.22, -.30], tip = [DOOR + .50, 1.36, -.235];
      const G = track(s.t, [[go + 2.9, stool], [go + 3.5, up], [pour, tip]]), tilt = track(s.t, [[pour - .5, 0], [pour + .1, 68], [s.D, 74]]), J = jug(s, 'jug', G, 90, tilt);
      const grab = s.span(go + 2.3, go + 2.9), low = grab * (1 - s.span(go + 2.9, go + 3.6));
      s.prop('stool', { at: [stool[0], 0, stool[2]] }); s.prop('basin', { at: [DOOR + .50, 0, 0] });
      const onJug = (q) => (q < 0 ? { ...M.hand(-1, [0, 0, 0], [.35, -.15, 1], [1, 0, .1], { c: .74, th: .6 }), at: [J.grip[0] - .035, J.grip[1], J.grip[2] - .01] } : { ...M.hand(1, [0, 0, 0], [-.35, .25, .9], [-.7, .7, 0], { c: .3, th: .3 }), at: [J.low[0] + .085, J.low[1] + .03, J.low[2] + .02] });
      s.put('moses', { ...MOSES, hi: true, at: M.xz, face: 0, twist: 34 * low, ...step, bend: 26 * low + 8 * s.span(pour - .4, pour), nod: 16, l: track(grab, [[0, M.rest(1)], [1, onJug(1)]]), r: track(grab, [[0, M.rest(-1)], [1, onJug(-1)]]) });
      if (s.t > pour) {
        s.stream('water', J.lip, [DOOR + .47, 1.05, 0], s.span(pour, pour + .35), { color: '#bcd3dc', r: .012, arc: .03 });
        s.stream('water2', [DOOR + .47, 1.02, 0], [DOOR + .49, .09, 0], s.span(pour + .3, pour + .7), { color: '#bcd3dc', r: .006, arc: 0 });
      }
      inOut(s, 0, .4);
    } },
  25: { set: 'court', mood: 'morning', hide: COURT, shot: [[0, { x: DOOR - .1, y: 1.0, z: .12, h: 2.25, w: 2.5, pw: 1.8, yaw: 58, pitch: 5 }], ['@1-.4', { x: DOOR - .1, y: 1.05, z: .1, h: 2.2, w: 2.4, pw: 1.6, yaw: 56, pitch: 5 }], ['@2-.8', { x: DOOR - .08, y: 1.18, z: .06, h: 1.85, w: 2.0, pw: 1.4, yaw: 58, pitch: 5 }], ['@2+3.4', { x: DOOR - .06, y: 1.1, z: .04, h: 1.9, w: 2.0, pw: 1.35, yaw: 60, pitch: 5 }], ['@2+4.7', { x: DOOR + .05, y: .32, z: .02, h: .8, w: .9, pw: .7, yaw: 64, pitch: 9 }], ['@3-.4', { x: DOOR + .05, y: .32, z: .02, h: .76, w: .86, pw: .68, yaw: 66, pitch: 9 }], ['@3+1.2', { x: DOOR - .04, y: 1.05, z: .04, h: 1.7, w: 1.8, pw: 1.3, yaw: 66, pitch: 5 }], [1, { x: DOOR - .02, y: 1.12, z: .04, h: 1.5, w: 1.6, pw: 1.15, yaw: 70, pitch: 5 }]],
    cues: (D, L) => [[L(2) - .3, 'cloth', { gain: .4 }], [L(2) + 1.3, 'cloth', { gain: .3 }], [L(2) + 3, 'cloth', { gain: .4 }], ...ring(L(2) + 4.5), ...ring(L(2) + 5), ...ring(L(2) + 5.5), [L(3) + .2, 'cloth', { gain: .35 }], [L(3) + 2.4, 'cloth', { gain: .3 }]],
    play(s) {
      const t = s.t, a = (d) => s.say(2, d), b = (d) => s.say(3, d), on1 = { on: A };
      // 摩西捧著內袍走過來，站到亞倫後面。衣服收成一圈，舉過頭，再放下來
      const go = path(t, [[.1, [-1.35, -.40]], [3.1, [-.13, -.40]], [b(4.1), [-.13, -.40]], [b(5.3), [.30, -.42]]]), M = person(behind(...go.at), track(t, [[2.6, 180], [3.6, 90], [b(4.2), 90], [b(5.4), 152]]));
      const side = (q, y, o = {}) => M.hand(q, [q * .285, y, .02], [q * -.25, -.25, 1], [-q, .1, .1], { ...on1, c: .6, th: .5, e: [q * .9, -.5, -.3], ...o });
      const back = (q, y, x = .16) => M.hand(q, [q * x, y, -.20], [-q * .5, 0, 1], [-q * .5, 0, 1], { ...on1, c: .4, e: [q * .9, -.6, -.3] });
      const front = (q, y, x = .07, z = .19) => M.hand(q, [q * x, y, z], [-q * .95, -.1, .15], [0, 0, -1], { ...on1, c: .4, th: .5, e: [q * 1, -.3, -.2] });
      const held = track(t, [[1.7, [0, 1.12, .33]], [3.7, [.13, 1.93, .40]]]), wide = track(t, [[1.7, .20], [3.7, .285]]);
      const carry = (q) => M.hand(q, [held[0] + q * wide, held[1], held[2] + .02], [q * -.25, -.2, 1], [-q, .1, .1], { c: .6, th: .5, e: [q * .9, -.5, -.3] });
      const HIP = 1.02, own2 = 1.557, CH = [1.557, .044], RO = [1.578, .131], TR = [1.581, 1.196];
      // y1、y2：兩圈衣服現在的高度
      const y1 = track(t, [[a(-1.6), 1.93], [a(.7), HIP], [a(1.15), .03]]), lift = track(t, [[a(2.2), 1.2], [a(2.85), 1.93], [a(3.0), 1.93], [a(4.0), HIP], [a(4.4), .12]]), y2 = t < a(3) ? 1.93 : lift;
      const hands = (q) => track(t, [
        [a(-1.7), t < a(-1.7) ? carry(q) : side(q, 1.93)], [a(-1.6), side(q, 1.93)], [a(.7), side(q, HIP)],
        [a(1.0), back(q, 1.22)], [a(1.5), side(q, 1.25)], [a(1.9), front(q, 1.25)], [a(2.1), front(q, 1.25, .11)],
        [a(2.4), back(q, 1.35)], [a(2.85), side(q, 1.93)], [a(3.0), side(q, 1.93)], [a(4.0), side(q, HIP)], [a(4.4), side(q, .98)], [a(4.7), side(q, 1.0)], [a(5.0), side(q, .96)], [a(5.3), side(q, 1.0)], [a(5.6), side(q, .97)],
        [b(-.1), back(q, 1.10)], [b(.7), side(q, 1.12)], [b(1.2), front(q, 1.12, .12)], [b(1.55), M.hand(q, [q * .12, 1.60, -.03], [0, .3, 1], [0, -1, .2], { ...on1, c: .3, e: [q * .9, .2, -.4] })], [b(2.0), front(q, 1.30, .09)],
        [b(2.3), back(q, 1.16)], [b(2.8), side(q, 1.17)], [b(3.3), front(q, 1.165)], [b(3.6), front(q, 1.165, .05, .21)], [b(4.0), front(q, 1.16, .13, .21)], [b(4.7), M.rest(q)],
      ]);
      s.put('moses', { ...MOSES, hi: true, at: M.xz, face: M.face, walk: go.walk, stride: go.stride, bend: track(t, [[2, 0], [4, 4], [a(-1), 4], [a(.8), 12], [a(1.9), 12], [a(2.6), 5], [a(3), 5], [a(4), 12], [b(1.2), 12], [b(1.6), 6], [b(3), 12], [b(4.8), 0]]), nod: 8, l: hands(1), r: hands(-1) });
      // 衣服在頭上那一圈，套到哪裡就剩多少
      const q1 = (CH[0] - y1) / (CH[0] - CH[1]), q2 = (RO[0] - y2) / (RO[0] - RO[1]), open = s.span(1.7, 3.7);
      if (t < a(1.15)) s.prop('p4bunch#1', { at: t < a(-1.6) ? M.at(held) : A.at([0, y1, 0]), rot: [0, M.face, 0], scale: [mix(.74, 1, open), mix(1.25, 1, open), mix(.45, 1, open)], color: '#e6dcc3', p: 1 - .9 * Math.max(0, q1) });
      if (t > a(2.15) && t < a(4.4)) s.prop('p4bunch#2', { at: A.at([0, lift, track(t, [[a(2.15), -.24], [a(2.7), -.05], [a(2.9), 0]])]), rot: [0, 90, 0], scale: blend([.5, .6, .4], [1, 1, 1], s.span(a(2.15), a(2.7))), color: '#1e2b70', p: 1 - .9 * Math.max(0, q2) });
      const p1 = fall(y1, CH), wear = ['check', 'sash', 'robe', 'bells', 'ephod', 'band'], parts = { 'check.check': ['down', p1], 'robe.robe': ['down', fall(y2, RO)], 'robe.trim': ['down', fall(y2, TR)] };
      if (p1 < 1) { wear.push('tunic'); parts['tunic.tunic'] = ['up', Math.min(1, uneased(1 - Math.max(0, q1) + .03))]; }   // 自己的衣服，新的放到哪裡就遮到哪裡
      const strap = s.lin(b(1.5), b(2.05));
      Object.assign(parts, { 'ephod.apron': ['wrap', s.lin(b(-.05), b(1.25))], 'ephod.strap': ['down', strap], 'ephod.gold': ['down', Math.min(1, strap * 3)], 'ephod.onyx': ['down', Math.min(1, strap * 3)], 'ephod.onyxname': ['down', Math.min(1, strap * 3)] });
      const ringing = s.span(a(4.3), a(4.5)) * (1 - s.span(a(5.7), a(6.6)));
      const arm = (q) => { const k = track(t, [[a(-1), 0], [a(0), .10], [a(1), .06], [a(2.9), .06], [a(3.4), .12], [a(4.6), .08], [b(4), .05]]); return A.rest(q, k); };
      s.put('aaron', { ...AARON, hi: true, tint: OWN, at: A0, face: 90 + 3.5 * ringing * Math.sin((t - a(4.3)) * 7), wear, parts, don: { sash: s.lin(a(1.05), a(2.05)), bells: y2 < .125 ? 1 : 0, band: s.lin(b(2.35), b(3.9)) }, bells: ringing, walk: ringing * .3 * (t - a(4.3)), stride: 0, nod: 6, l: arm(1), r: arm(-1) });
      sons(s, own); table(s, ['breast', 'crown', 'plate']); inOut(s, .45, 0);
    } },
  26: { set: 'court', mood: 'morning', hide: COURT, shot: [[0, { x: DOOR - .02, y: 1.18, z: .0, h: 1.35, w: 1.6, pw: 1.1, yaw: 74, pitch: 5 }], ['@0+1.6', { x: DOOR, y: 1.28, z: -.02, h: .86, w: 1.0, pw: .74, yaw: 78, pitch: 6 }], ['@0+3', { x: DOOR + .1, y: 1.38, z: -.04, h: .56, w: .7, pw: .54, yaw: 76, pitch: 20 }], ['@1-.5', { x: DOOR + .1, y: 1.38, z: -.04, h: .56, w: .7, pw: .54, yaw: 77, pitch: 20 }], ['@1+1.2', { x: DOOR, y: 1.64, z: -.02, h: .86, w: 1.0, pw: .74, yaw: 82, pitch: 4 }], ['@1+3', { x: DOOR, y: 1.66, z: 0, h: .62, w: .74, pw: .58, yaw: 86, pitch: 3 }], ['@2+.4', { x: DOOR, y: 1.64, z: 0, h: .64, w: .76, pw: .6, yaw: 88, pitch: 3 }], ['@2+2.8', { x: DOOR, y: .97, z: .02, h: 2.3, w: 1.7, pw: 1.15, yaw: 90, pitch: 4 }], [1, { x: DOOR, y: .98, z: 0, h: 2.28, w: 1.6, pw: 1.1, yaw: 92, pitch: 4 }]],
    cues: (D, L) => [[L(0) + 1.8, 'cloth', { gain: .3 }], [L(1) + 1.6, 'cloth', { gain: .35 }], ...ring(L(2) + 1.6)],
    play(s) {
      const t = s.t, a = (d) => s.say(0, d), b = (d) => s.say(1, d), c = (d) => s.say(2, d), on1 = { on: A };
      const go = path(t, [[0, [.30, -.42]], [.9, [.30, -.42]], [a(1.2), [-.05, -.40]], [a(2.05), [-.05, -.40]], [a(2.5), [.40, -.45]], [a(3.0), [.47, .03]], [a(4.8), [.47, .03]], [b(0), [.46, -.45]], [b(.75), [.46, -.45]], [b(1.6), [-.05, -.40]], [c(.7), [-.05, -.40]], [c(1.3), [-.4, -.48]], [c(2.4), [-.98, -.36]]]);
      const M = person(behind(...go.at), 90 + track(t, [[0, 62], [.9, 62], [a(1.1), 0], [a(2.1), 0], [a(3.0), -82], [a(4.8), -82], [b(.2), 64], [b(.8), 64], [b(1.5), 0], [b(2.5), 0], [b(2.9), 34], [b(3.5), 0], [c(.8), 0], [c(1.3), -76], [c(2.2), -76], [c(2.9), 0]]));
      // 兩手捧著一件東西：p 是東西的中心（亞倫的身前座標），w 是兩手離中心多寬
      const hold = (q, p, w, o = {}) => M.hand(q, [p[0] + q * w, p[1], p[2]], [-q * .35, -.05, 1], [-q, .05, .1], { ...on1, c: .5, th: .5, e: [q * .9, -.45, -.2], ...o });
      const flat = (q, p, w) => M.hand(q, [p[0] + q * w, p[1] + .03, p[2] - .02], [0, -.45, 1], [-q * .75, -.6, 0], { ...on1, c: .35, th: .4, e: [q * .7, .1, -.6] });
      // 胸牌：從凳子上拿起來，繞到胸前，貼上去
      const B = PIECE.breast, bp = track(t, [[.75, B.on], [a(.7), [.42, 1.22, .20]], [a(1.35), [.02, 1.34, .33]], [a(2.0), B.c]]), bl = track(t, [[.75, -90], [a(.8), -20], [a(1.35), 0]]), worn = t >= a(2.0);
      const C = PIECE.crown, cp = track(t, [[b(.7), C.on], [b(1.2), [.40, 1.62, -.20]], [b(1.8), [0, 1.98, -.03]], [b(2.4), C.c]]), crowned = t >= b(2.4);
      const Q = PIECE.plate, pp = track(t, [[b(3.0), Q.on], [b(3.4), [.42, 1.55, .12]], [b(3.9), [.02, 1.74, .22]], [b(4.3), Q.c]]), plated = t >= b(4.3);
      const fist = (p, o = {}) => M.hand(1, p, [-.75, -.65, .05], [-.3, -.3, -1], { ...on1, c: .8, th: .8, e: [.7, -.8, .1], ...o }), edge = M.hand(-1, [.150, 1.35, .185], [-.45, .15, .9], [-1, 0, -.3], { ...on1, c: .4, th: .4, e: [-.5, -1, 0] });
      const l = track(t, [[0, M.rest(1)], [.7, flat(1, B.on, .10)], [.75, flat(1, B.on, .10)], [a(.7), hold(1, [.42, 1.22, .20], .12)], [a(1.35), hold(1, bp, .125)], [a(2.0), hold(1, bp, .125)], [a(2.7), M.hand(1, [.18, .98, .24], [-.1, -.6, .8], [-1, 0, .2], { c: .8, th: .8 })], [a(3.3), fist([.10, 1.56, .26])], [a(3.6), fist([.03, 1.52, .215])], [a(4.1), fist([.02, 1.455, .20])], [a(4.4), fist([.02, 1.455, .20], { c: .5 })], [a(4.8), fist([.12, 1.54, .28], { c: .3 })], [b(.6), hold(1, C.on, .13)], [b(.7), hold(1, C.on, .13)], [b(1.2), hold(1, [.40, 1.62, -.20], .13)], [b(1.8), hold(1, cp, .135)], [b(2.4), hold(1, cp, .135)], [b(2.6), hold(1, [0, 1.80, -.03], .19)], [b(2.95), flat(1, Q.on, .10)], [b(3.0), flat(1, Q.on, .10)], [b(3.4), hold(1, [.42, 1.55, .12], .115)], [b(3.9), hold(1, pp, .12)], [b(4.3), hold(1, pp, .12)], [c(.2), hold(1, [0, 1.71, -.10], .13)], [c(.7), hold(1, [0, 1.70, -.18], .06)], [c(1.5), M.rest(1)]]);
      const r = track(t, [[0, M.rest(-1)], [.7, flat(-1, B.on, .10)], [.75, flat(-1, B.on, .10)], [a(.7), hold(-1, [.20, 1.22, .20], .30, { e: [-.6, -.8, -.2] })], [a(1.35), hold(-1, bp, .125)], [a(2.0), hold(-1, bp, .125)], [a(2.5), M.rest(-1)], [a(3.2), edge], [a(4.6), edge], [b(.6), hold(-1, C.on, .13)], [b(.7), hold(-1, C.on, .13)], [b(1.2), hold(-1, [.40, 1.62, -.20], .13)], [b(1.8), hold(-1, cp, .135)], [b(2.4), hold(-1, cp, .135)], [b(2.6), hold(-1, [0, 1.80, -.03], .19)], [b(3.2), hold(-1, [0, 1.80, .04], .2)], [b(3.9), hold(-1, pp, .12)], [b(4.3), hold(-1, pp, .12)], [c(.2), hold(-1, [0, 1.71, -.10], .13)], [c(.7), hold(-1, [0, 1.70, -.18], .06)], [c(1.5), M.rest(-1)]]);
      const bend = track(t, [[0, 0], [.7, 24], [a(1.3), 8], [a(2), 8], [a(2.6), 0], [a(3.4), 3], [a(4.8), 3], [b(.6), 24], [b(1.4), 0], [b(2.5), 2], [b(2.95), 24], [b(3.7), 5], [c(.6), 2], [c(1.4), 0]]);
      s.put('moses', { ...MOSES, hi: true, at: M.xz, face: M.face, walk: go.walk, stride: go.stride, bend, nod: 10, l, r });
      table(s, [...(t < .75 ? ['breast'] : []), ...(t < b(.7) ? ['crown'] : []), ...(t < b(3.0) ? ['plate'] : [])]);
      if (t >= .75 && !worn) garment(s, 'breast1', 'breast', B.c, A.at(bp), { lean: bl });
      if (t >= b(.7) && !crowned) garment(s, 'crown1', 'crown', C.c, A.at(cp));
      if (t >= b(3.0) && !plated) garment(s, 'plate1', 'plate', Q.c, A.at(pp), { ...Q.parts });
      const wear = [...upTo(H, 'band'), ...(worn ? ['breast'] : []), ...(crowned ? ['crown'] : []), ...(plated ? ['plate'] : [])];
      s.put('aaron', { ...AARON, hi: true, at: A0, face: 90, wear, parts: { 'plate.platecord': ['wrap', s.lin(b(4.3), c(.6))] }, pocket: s.span(a(2.8), a(3.4)) * (1 - s.span(a(4.5), a(5.0))), bells: .5 * s.span(c(1.5), c(1.7)) * (1 - s.span(c(2.2), c(3))), nod: 4, l: A.rest(1, .05), r: A.rest(-1, .05) });
      sons(s, own);
      if (t >= s.say(3)) for (const [id, p] of Object.entries({ crown: [-.095, 1.86, .06], plate: [.085, 1.73, .11], shoulder: [-.13, 1.575, .01], breast: [.10, 1.32, .17], band: [-.14, 1.165, .15], ephod: [.16, .82, .15], robe: [-.02, .52, .19], bells: [-.10, .14, .19] })) s.spot(id, A.at(p));
    } },
  27: { set: 'court', mood: 'morning', shot: [[0, { x: -6.18, y: 1.22, z: .92, h: .58, w: .78, pw: .56, yaw: 44, pitch: 18 }], ['@0+2.8', { x: -6.2, y: 1.24, z: .92, h: .66, w: .9, pw: .62, yaw: 46, pitch: 16 }], ['@1', { x: -6.32, y: 1.36, z: .90, h: 1.1, w: 1.5, pw: 1.0, yaw: 58, pitch: 8 }], ['@1+4.2', { x: -6.32, y: 1.34, z: .90, h: 1.2, w: 1.6, pw: 1.1, yaw: 62, pitch: 7 }], ['@1+4.25', { x: 7.35, y: 1.12, z: .1, h: 2.0, w: 2.9, pw: 2.25, yaw: -22, pitch: 13 }, 'cut'], [1, { x: 7.35, y: 1.15, z: .1, h: 1.8, w: 2.6, pw: 2.1, yaw: -14, pitch: 14 }]],
    play(s) {
      const t = s.t, a = (d) => s.say(0, d), b = (d) => s.say(1, d), cut = b(4.25), first = t < cut;
      inOut(s, .45, 0);
      if (first) {   // 會幕門口的柱子：左手拿角，右手食指沾了油，抹在柱子上
        s.hide('altar', 'laver', 'laver_water');
        const M = person([-6.10, .62], -52), G = M.at([.10, 1.16, .33]), J = horn(s, G, -20, 6 * Math.sin(t * .8)), dip = (o = 0) => point(M, -1, add3(J.mouth, [0, .02 + o, 0]), M.dir([.45, -1, .1]), M.dir([.55, .15, -.8]), { e: [-1, -.35, -.3] });
        const post = (y, o = 0) => point(M, -1, [-6.572 + o, y, 1.085 - o * .5], [-.62, .16, .77], [-.6, -.62, -.5], { e: [-1, -.6, -.2] });
        const r = track(t, [[a(-.3), M.rest(-1)], [a(1.1), dip(.10)], [a(1.7), dip(-.035)], [a(2.4), dip(-.035)], [a(3.0), dip(.12)], [a(3.7), dip(-.035)], [a(4.3), dip(-.035)], [a(4.9), dip(.12)], [b(-.1), post(1.54, .08)], [b(.3), post(1.52)], [b(1.7), post(1.24)], [b(2.0), post(1.24, .10)], [b(2.5), dip(-.03)], [b(2.8), dip(-.03)], [b(3.3), post(1.50, .06)], [b(3.5), post(1.48)], [b(4.6), post(1.26)]]);
        s.put('moses', { ...MOSES, hi: true, at: M.xz, face: M.face, nod: track(t, [[a(4.8), 20], [b(.2), 4]]), look: track(t, [[a(4.8), 0], [b(.2), 6]]), bend: 4, l: grip(M, G), r });
        s.prop('p4smear', { at: [-6.5715, 1.53, 1.10], rot: [0, 90, 0], p: Math.max(.001, s.span(b(.3), b(1.7))) }); if (t > b(3.5)) s.prop('p4smear#2', { at: [-6.575, 1.50, 1.075], rot: [0, 105, 0], p: Math.max(.001, s.span(b(3.5), b(4.6))) });
        if (t > a(1.4) && t < b(-.3)) s.label('膏油', add3(J.mouth, [0, -.13, .06]));
      } else {   // 銅壇：沾一下，彈一下，一共七次
        const M = person([6.36, .34], 90), G = M.at([.06, 1.18, .30]), J = horn(s, G, 180, 0), from = b(4.9), gap = .76, k = (t - from) / gap, i = Math.max(0, Math.min(6, Math.floor(k))), u = k < 0 ? 0 : k >= 7 ? 1 : k - i;
        const dip = point(M, -1, add3(J.mouth, [0, -.03, 0]), [.10, -1, .1], M.dir([.6, 0, -.8]), { e: [-1, -.3, -.3] }), up = M.hand(-1, [-.20, 1.42, .30], [.1, .75, .6], [.1, -.55, .8], { c: [.3, .4, .5, .6], th: .4 }), out = M.hand(-1, [-.12, 1.40, .52], [.05, -.05, 1], [0, -1, .1], { c: .08, th: .1 });
        const r = k < 0 ? track(t, [[cut, M.rest(-1)], [from, dip]]) : k >= 7 ? track(t, [[from + 7 * gap, dip], [from + 7 * gap + .9, M.rest(-1)]]) : track(u, [[0, dip], [.12, dip], [.42, up], [.58, out], [.70, out], [1, dip]]);
        s.put('moses', { ...MOSES, hi: true, at: M.xz, face: 90, nod: 12, bend: 5 + 3 * Math.sin(Math.PI * u), l: grip(M, G), r });
        for (let j = 0; j <= i && k > 0; j++) s.drops(`o${j}`, [6.98, 1.42, .44], [7.7 + .14 * (j % 3), 1.352, -.35 + .11 * j], j < i ? 1 : Math.max(0, (u - .52) / .46), { n: 9, color: '#e8b04a' });
        if (k > .5 && t < s.say(2, 4.6)) s.label(`第${NUM[i]}次`, [7.6, 1.86, 0]);
      }
    } },
  28: { set: 'court', mood: 'morning', hide: COURT, shot: [[0, { x: DOOR + .02, y: 1.62, z: -.08, h: 1.15, w: 1.35, pw: .98, yaw: 58, pitch: 5 }], ['@0+2', { x: DOOR + .02, y: 1.74, z: -.05, h: .74, w: .9, pw: .64, yaw: 60, pitch: 7 }], ['@1', { x: DOOR + .04, y: 1.70, z: -.02, h: .62, w: .76, pw: .54, yaw: 64, pitch: 6 }], ['@1+3', { x: DOOR + .02, y: 1.58, z: -.05, h: 1.0, w: 1.2, pw: .86, yaw: 68, pitch: 5 }], [1, { x: DOOR + .02, y: 1.50, z: -.05, h: 1.3, w: 1.5, pw: 1.05, yaw: 70, pitch: 5 }]],
    play(s) {   // 摩西站在亞倫左手邊，舉起角，油從頭頂流到兩邊的鬍子
      const t = s.t, a = (d) => s.say(0, d), b = (d) => s.say(1, d), M = person(behind(.44, -.10), 14);
      const up = s.span(a(-.5), a(1.3)), down = s.span(b(2.0), b(3.4)), G = track(t, [[a(-.5), A.at([.36, 1.22, .22])], [a(.5), A.at([.42, 1.76, .16])], [a(1.2), A.at([.30, 2.02, .03])], [a(1.9), A.at([.085, 2.0, .015])], [b(1.4), A.at([.085, 2.0, .015])], [b(2.1), A.at([.34, 2.02, .06])], [b(2.8), A.at([.42, 1.72, .16])], [b(3.6), A.at([.36, 1.22, .22])]]), tilt = track(t, [[a(1.1), 6], [a(2.0), 102], [b(.6), 106], [b(1.6), 92], [b(2.5), 10]]), J = horn(s, G, 90, tilt);
      const high = up * (1 - down), hold = blend(grip(M, G, -1), { ...M.hand(-1, [0, 0, 0], [0, 0, 1], [0, 1, 0], { c: .7, th: .7, e: [-.6, -.7, -.5] }), at: add3(G, [-.01, -.012, -.035]), dir: A.dir([-.55, .35, .75]), palm: A.dir([.1, .85, .5]) }, high);
      const tail = { ...M.hand(1, [0, 0, 0], [0, 0, 1], [0, 1, 0], { c: .4, th: .4 }), at: add3(J.tail, [0, -.035, 0]), dir: A.dir([-.8, .3, -.1]), palm: [0, 1, 0] };
      s.put('moses', { ...MOSES, hi: true, at: M.xz, face: M.face, nod: -4 * high, l: blend(M.rest(1), tail, high), r: hold });
      s.put('aaron', { ...AARON, hi: true, at: A0, face: 90, wear: H, l: A.rest(1), r: A.rest(-1) });
      const pour = s.span(a(1.75), a(2.1)) + s.span(b(.7), b(1.2)); if (pour > 0 && pour < 2) s.stream('oil', add3(J.mouth, [0, -.03, .012]), A.at([0, 1.892, .012]), pour, { color: '#dfa53c', r: .0065, arc: .004 });
      if (t > a(2.05)) s.prop('p4oilrun', { at: [DOOR, 0, 0], rot: [0, 90, 0], p: s.lin(a(2.05), b(1.4)) });
      sons(s, own); inOut(s, 0, .4);
    } },
  29: { set: 'court', mood: 'morning', hide: COURT, shot: [[0, { x: DOOR - .6, y: 1.12, z: 1.0, h: 1.7, w: 2.6, pw: 1.5, yaw: 78, pitch: 5 }], ['@0+3', { x: DOOR - .6, y: 1.12, z: .55, h: 1.9, w: 3.2, pw: 1.8, yaw: 82, pitch: 5 }], ['@1', { x: DOOR - .6, y: 1.05, z: 0, h: 2.35, w: 4.5, pw: 4.2, yaw: 86, pitch: 5 }], [1, { x: DOOR - .6, y: 1.05, z: 0, h: 2.3, w: 4.4, pw: 4.15, yaw: 92, pitch: 5 }]],
    cues: (D, L) => [0, 1, 2, 3].map((i) => [L(0) + .1 + 3 * i, 'cloth', { gain: .3 }]),
    play(s) {   // 摩西從後面一個一個幫他們束腰帶、包頭巾
      const t = s.t, T = (i) => .5 + 3 * i, spot = (i) => [DOOR - .6, (1.5 - i) * 1.05];
      const go = path(t, [0, 1, 2, 3].flatMap((i) => { const p = [spot(i)[0] - .40, spot(i)[1] + .10]; return [[T(i) - (i ? 0 : .5), p], [T(i) + 2.15, p]]; }).concat([[T(3) + 4.0, [DOOR - .9, -3.3]]])), i = Math.max(0, Math.min(3, Math.floor((t - .5 + .4) / 3))), B = person(spot(i), 90);
      const M = person(go.at, 90 + track(t, [0, 1, 2, 3].flatMap((n) => [[T(n) - .15, 0], [T(n) + 2.1, 0], [T(n) + 2.4, 78], [T(n) + 2.65, 78]]).concat([[T(3) + 3.8, 78], [T(3) + 4.3, 0]])));
      const o = { on: B, c: .4, th: .5 }, back = (q, y, x) => M.hand(q, [q * x, y, -.18], [-q * .5, 0, 1], [-q * .5, 0, 1], { ...o, e: [q * .9, -.6, -.3] }), side = (q, y, x) => M.hand(q, [q * x, y, .02], [-q * .25, -.1, 1], [-q, .1, .1], { ...o, e: [q * .9, -.5, -.3] }), front = (q, y, x, z) => M.hand(q, [q * x, y, z], [-q * .95, -.05, .15], [0, 0, -1], { ...o, e: [q, -.3, -.2] });
      const u = t - T(i), hands = (q) => track(u, [[-.4, M.rest(q)], [0, back(q, 1.24, .16)], [.45, side(q, 1.25, .25)], [.85, front(q, 1.25, .06, .18)], [1.05, front(q, 1.25, .10, .19)], [1.4, back(q, 1.74, .07)], [1.7, side(q, 1.75, .13)], [2.0, front(q, 1.74, .06, .145)], [2.4, M.rest(q)]]);
      s.put('moses', { ...MOSES, hi: true, at: M.xz, face: M.face, walk: go.walk, stride: go.stride, bend: 10 * s.span(T(i) - .3, T(i)) * (1 - s.span(T(i) + 1.05, T(i) + 1.4)), nod: 8, l: hands(1), r: hands(-1) });
      SONS.forEach((name, n) => {
        const told = s.say(1, [.7, 1.6, 2.8, 4.0][n]);
        s.put(`son${n}`, { skin: true, hi: true, at: spot(n), face: 90, wear: P, don: { sash: s.lin(T(n) + .05, T(n) + 1.05), cap: s.lin(T(n) + 1.4, T(n) + 2.05) }, nod: 9 * s.span(told, told + .4) * (1 - s.span(told + .5, told + 1)) });
        if (t > told) s.label(name, [spot(n)[0], 2.02, spot(n)[1]]);
      });
      inOut(s, .45, 0);
    } },
  30: { set: 'court', mood: 'morning', shot: [[0, { x: 4.5, y: 1.6, z: 0, h: 6.6, w: 10, pw: 8, yaw: 60, pitch: 11 }], ['@1-.5', { x: 6.2, y: 1.7, z: 0, h: 4.6, w: 7, pw: 5.6, yaw: 55, pitch: 9 }], ['@1-.45', { x: DOOR + .3, y: 1.25, z: .25, h: 1.5, w: 1.8, pw: 1.3, yaw: -2, pitch: 7 }, 'cut'], ['@1+2.7', { x: DOOR + .09, y: 1.61, z: .08, h: .54, w: .72, pw: .5, yaw: -12, pitch: 5 }], ['@1+4.9', { x: DOOR + .08, y: 1.615, z: .08, h: .46, w: .62, pw: .44, yaw: -14, pitch: 5 }], ['@1+5.6', { x: DOOR + .42, y: 1.16, z: .16, h: .52, w: .7, pw: .5, yaw: -14, pitch: 18 }], ['@1+6.9', { x: DOOR + .42, y: 1.16, z: .16, h: .46, w: .62, pw: .46, yaw: -14, pitch: 18 }], ['@1+6.95', { x: DOOR + .14, y: .11, z: .12, h: .48, w: .64, pw: .5, yaw: 70, pitch: 20 }, 'cut'], ['@1+8.7', { x: DOOR + .14, y: .08, z: .12, h: .42, w: .56, pw: .46, yaw: 72, pitch: 20 }], ['@2-.2', { x: DOOR - .2, y: 1.0, z: .2, h: 2.25, w: 2.6, pw: 1.7, yaw: 66, pitch: 5 }], ['@2+2.4', { x: DOOR, y: .98, z: .12, h: 2.15, w: 1.9, pw: 1.25, yaw: 62, pitch: 5 }], [1, { x: DOOR, y: .98, z: .12, h: 2.15, w: 1.9, pw: 1.25, yaw: 60, pitch: 5 }]],
    play(s) {   // 右耳垂、右手大拇指、右腳大拇指。亞倫面向東，右手在南邊
      const t = s.t, b = (d) => s.say(1, d), c = (d) => s.say(2, d), cut = b(-.45);
      s.flame('altar', [8, 1.35, 0], .42); s.smoke('altar', [8, 1.6, 0], .8, { height: 6, spread: .9 });
      const EAR = A.at([-.084, 1.629, -.006]), THUMB = A.at([-.152, 1.184, .388]), TOE = A.at([-.086, .028, .116]);
      if (t < cut) { s.put('aaron', { ...AARON, hi: true, at: A0, face: 90, wear: H }); s.put('moses', { ...MOSES, hi: true, at: [5.9, .7], face: 90 }); sons(s, { wear: P }); return; }
      s.hide(COURT);
      const lift = s.span(b(4.6), b(5.5)), give = A.hand(-1, [-.22, 1.10, .36], [.05, .12, 1], [1, 0, .1], { c: .4, th: 0 }), low = t > b(6.93);
      s.put('aaron', { ...AARON, hi: true, at: A0, face: 90, wear: H, l: A.rest(1), r: track(lift, [[0, A.rest(-1)], [1, give]]) });
      // 摩西先站在亞倫右前方，抹耳垂、大拇指；再到右邊跪下來抹腳
      const go = low ? path(t, [[b(8.9), [-.56, .34]], [b(9.6), [-.62, .1]], [c(.4), [-.98, -.62]]]) : path(t, [[b(4.8), [-.44, .52]], [b(5.5), [-.50, .80]]]), down = low ? 1 - s.span(b(8.8), b(9.5)) : 0, kneel = -.60 * down, son = person(ROW(1), 90);
      const face = low ? 90 + track(t, [[b(8.8), 96], [b(9.5), -60], [c(.2), -146], [c(1), -178]]) : 90 + track(t, [[b(4.8), 144], [b(5.5), 138]]), M = person(behind(...go.at), face);
      const bowl = M.at([.20, 1.02 + kneel - .20 * down, .26 + .16 * down]), on = { on: WORLD }, over = point(M, -1, add3(bowl, [0, .16, 0]), M.dir([.35, -1, .1]), M.dir([.6, .1, -.7]), { e: [-1, -.5, -.3] }), dip = point(M, -1, add3(bowl, [0, .05, 0]), M.dir([.35, -1, .1]), M.dir([.6, .1, -.7]), { e: [-1, -.5, -.3] });
      const ear = (who, o) => point(M, -1, who.at([(who === A ? -.085 : -.0665) - o * .7, 1.627, (who === A ? -.022 : .004) + o]), who.dir(who === A ? [.42, .16, -.88] : [.88, .1, -.4]), who.dir(who === A ? [.80, -.25, .36] : [.3, -.55, .6]), { e: who === A ? [-.8, -1, -.1] : [-.6, -1, -.2] });
      const thumb = (o) => point(M, -1, A.at([-.154 - o * .5, 1.190 + o * .7, .386 + o * .5]), A.dir([.42, -.66, -.62]), A.dir([-.1, -.72, .68]), { e: [-1, -.4, -.2] }), toe = (o) => point(M, -1, A.at([-.080 - o * .6, .036 + o, .122 + o * .4]), A.dir([.5, -.8, -.25]), A.dir([-.5, -.45, .5]), { e: [-1, -.2, .2] });
      const r = low ? track(t, [[b(6.9), toe(.12)], [b(7.4), toe(.09)], [b(7.8), toe(0)], [b(8.5), toe(.001)], [b(8.8), toe(.12)], [b(9.5), over], [c(.9), ear(son, .1)], [c(1.4), ear(son, 0)], [c(2.6), ear(son, 0)], [c(3.2), over]]) : track(t, [[cut, M.rest(-1)], [b(.8), over], [b(1.2), dip], [b(1.8), dip], [b(2.2), over], [b(3.1), ear(A, .08)], [b(3.6), ear(A, 0)], [b(4.4), ear(A, .001)], [b(4.8), ear(A, .10)], [b(5.4), thumb(.07)], [b(5.8), thumb(0)], [b(6.5), thumb(.001)], [b(6.9), thumb(.10)]]);
      s.put('moses', { ...MOSES, hi: true, at: [M.xz[0], kneel, M.xz[1]], face, walk: go.walk, stride: go.stride, bend: 4 + 52 * down, nod: 10, l: { ...M.hand(1, [0, 0, 0], [-.2, 0, 1], [0, 1, 0], { c: .3, th: .2 }), at: add3(bowl, [0, -.02, 0]) }, r });
      s.prop('bloodbowl', { at: bowl, scale: .72 }); s.prop('p4ear', { at: A.at([-.074, 1.654, -.010]), rot: [0, 90, 0] });
      const mark = (n, p, when, rot, k = 1) => { if (t > when) s.prop(`mark#${n}`, { at: p, rot, scale: k }); };
      mark(1, EAR, b(3.65), [0, 0, 0], .72); mark(2, THUMB, b(5.85), [-60, 30, 0], .85); mark(3, TOE, b(7.85), [-70, 0, 0], .95); mark(4, son.at([-.0665, 1.627, .004]), c(1.45), [0, 0, 0]);
      const far = t > c(1.4), tag = (text, p, from, to, late, close, wide) => { if (t > from && t < to || t > late) s.label(text, add3(p, A.dir(far ? wide : close))); };
      tag('右耳垂', EAR, b(3.5), b(4.95), c(1.4), [0, -.075, -.03], [-.17, .02, 0]); tag('右手大拇指', THUMB, b(5.6), b(6.93), c(1.9), [0, .06, -.10], [-.20, .07, 0]); tag('右腳大拇指', TOE, b(7.5), b(9), c(2.4), [.06, .10, .02], [-.22, .10, 0]);
      sons(s, { wear: P, hi: true });
    } },
  31: { set: 'court', mood: 'morning', hide: COURT, shot: [[0, { x: DOOR + .1, y: 1.05, z: .3, h: 2.5, w: 3.9, pw: 2.5, yaw: 36, pitch: 7 }], ['@1', { x: DOOR + .15, y: 1.12, z: .3, h: 2.1, w: 3.3, pw: 2.1, yaw: 38, pitch: 6 }], ['@1+5.6', { x: DOOR, y: 1.12, z: .3, h: 2.05, w: 3.3, pw: 2.1, yaw: 40, pitch: 6 }], ['@2+.6', { x: DOOR + .02, y: 1.18, z: .04, h: .92, w: 1.1, pw: .74, yaw: 48, pitch: 5 }], [1, { x: DOOR - .5, y: 1.12, z: .42, h: 1.5, w: 2.2, pw: 1.5, yaw: 50, pitch: 5 }]],
    play(s) {   // 右手沾膏油、沾血，彈出去；落在衣服上是小小的點
      const t = s.t, b = (d) => s.say(1, d), P0 = [DOOR + 1.36, -.05], aim = track(t, [[b(3.6), Math.atan2(DOOR - P0[0], 0 - P0[1]) * 180 / Math.PI], [b(4.2), Math.atan2(DOOR - 1.05 - P0[0], .75 - P0[1]) * 180 / Math.PI]]), M = person(P0, aim);
      const G = M.at([.12, 1.16, .30]), J = horn(s, G, aim - 90, 0), stool = [P0[0] - .16, 0, P0[1] - .56], bowl = [stool[0], .79, stool[2]];
      s.prop('stool', { at: stool, rot: [0, 20, 0], scale: [1, 1.75, 1] }); s.prop('bloodbowl', { at: bowl, scale: .8 });
      const oil = point(M, -1, add3(J.mouth, [0, -.03, 0]), M.dir([.45, -1, 0]), M.dir([.55, .1, -.8]), { e: [-1, -.4, -.3] }), blood = point(M, -1, add3(bowl, [0, .055, 0]), add3(M.dir([-.2, 0, .3]), [0, -1, 0]), M.dir([.7, .1, -.7]), { e: [-.9, .2, -.6] });
      const up = M.hand(-1, [-.24, 1.42, .26], [.05, .8, .5], [.1, -.5, .8], { c: [.3, .4, .5, .6] }), out = M.hand(-1, [-.12, 1.36, .52], [.05, -.1, 1], [0, -1, .1], { c: .08, th: .1 });
      const throws = [[b(.6), oil], [b(2.2), blood], [b(4.0), oil], [b(5.4), blood]], key = [[b(-1.2), M.rest(-1)]]; throws.forEach(([w, from]) => key.push([w - .35, from], [w, from], [w + .4, up], [w + .56, out], [w + .75, out])); key.push([b(7), M.rest(-1)]);
      const lean = Math.max(...[b(2.2), b(5.4)].map((w) => s.span(w - .7, w - .3) * (1 - s.span(w + .05, w + .4))));
      s.put('moses', { ...MOSES, hi: true, at: P0, face: aim, bend: 4 + 16 * lean, twist: -20 * lean, nod: 6 + 8 * lean, l: grip(M, G), r: track(t, key) });
      const hand = M.at([-.10, 1.36, .62]), land = (n) => s.lin(throws[n][0] + .55, throws[n][0] + 1.25);
      throws.forEach(([, from], n) => { const p = land(n); if (p > 0 && p < 1) (n < 2 ? [[DOOR + .16, 1.15, 0]] : [ROW(0), ROW(1), ROW(2), ROW(3)].map(([x, z]) => [x + .14, 1.1, z])).forEach((to, j) => s.drops(`f${n}${j}`, hand, to, p, { n: n < 2 ? 22 : 9, color: from === oil ? '#e0ae4a' : '#7c1410' })); });
      const hitA = (s.span(throws[0][0] + 1.0, throws[0][0] + 1.3) + s.span(throws[1][0] + 1.0, throws[1][0] + 1.3)) / 2, hitS = (s.span(throws[2][0] + 1.0, throws[2][0] + 1.3) + s.span(throws[3][0] + 1.0, throws[3][0] + 1.3)) / 2;
      s.put('aaron', { ...AARON, hi: true, at: A0, face: 90, wear: H, l: A.rest(1), r: A.rest(-1) }); sons(s, { wear: P, hi: true });
      if (hitA > 0) s.prop('p4spotsA', { at: [DOOR, 0, 0], rot: [0, 90, 0], p: hitA }); if (hitS > 0) SONS.forEach((_, n) => s.prop(`p4spotsS#${n}`, { at: [ROW(n)[0], 0, ROW(n)[1]], rot: [0, 90, 0], p: hitS })); inOut(s, .45, .45);
    } },
  32: { set: 'court', mood: [[0, 'day'], ...Array.from({ length: 7 }, (_, i) => { const at = (h) => `@0+${(.5 + (i + h - .3) * 1.5).toFixed(2)}`; return [[at(.62), 'day'], [at(.82), 'night'], [at(1.14), 'night'], [at(1.34), 'day']]; }).flat(), [1, 'day']], shot: [[0, { x: -5.6, y: 1.5, h: 4.0, w: 6.4, pw: 4.6, yaw: 72, pitch: 4 }], ['@1', { x: -5.6, y: 1.9, h: 4.8, w: 7.2, pw: 5, yaw: 68, pitch: 3 }], ['@2-.4', { x: -5.4, y: 1.9, h: 4.8, w: 7.2, pw: 5, yaw: 64, pitch: 3 }], ['@2+2.4', { x: -3.6, y: 1.5, h: 4.4, w: 6.6, pw: 4.6, yaw: 60, pitch: 6 }], [1, { x: 2.2, y: 1.4, h: 6.4, w: 14, pw: 9.5, yaw: 50, pitch: 11 }]],
    play(s) {   // 太陽升起、落下七次。k 是第幾天的幾點，0.25 天亮、0.75 天黑
      const t = s.t, k = Math.min(7.42, .3 + Math.max(0, t - 1.3) / 1.5), day = Math.floor(k - .22), up = s.span(s.say(2, -.2), s.say(2, .9)), go = path(t, [[s.say(2, 1.0), [0, 0]], [s.D + .6, [3.4, 0]]]);
      s.sun(k); s.label(day < 7 ? `第${NUM[Math.max(0, day)]}天` : '第八天', [-6.6, 3.7, 0]);
      // 七天都在門口：站著，日子一天一天過，朝向慢慢換
      const who = (name, o, [x, z], n) => { const face = 90 + (1 - up) * 26 * Math.sin(k * 1.15 + n * 2.1), me = person([x + go.at[0], z], face), lap = (q) => blend(me.hand(q, [q * .07, 1.02, .24], [-q * .5, -.45, .7], [0, -1, .1], { c: .25 }), me.rest(q), up); s.put(name, { skin: true, hi: true, at: [me.xz[0], 0, z], face, walk: go.walk, stride: go.stride, nod: 7 * (1 - up), look: (1 - up) * 14 * Math.sin(t * .5 + n * 1.7), bells: name === 'aaron' ? .4 * go.stride : 0, ...(up < 1 ? { l: lap(1), r: lap(-1) } : {}), ...o }); }; inOut(s, .45, .45);
      who('aaron', { ...AARON, wear: H }, A0, 0); SONS.forEach((_, i) => who(`son${i}`, { wear: P }, ROW(i), i + 1));
    }, cues: (D, L) => [0, .55, 1.1, 1.65, 2.2, 2.75].flatMap((d) => ring(L(2) + 1.5 + d).slice(0, 2)) },
};
