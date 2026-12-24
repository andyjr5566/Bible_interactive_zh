// c 穿衣服：左邊木架，右邊亞倫。照順序點，摩西取下、捧過去、背對鏡頭擋住他、往前送、退開，已經穿好。
import * as T from 'three';
import { V, cues, sp, lin, mix } from '../../../film/kit.js';
import { person, look, hand, walkTo, shot, row, EAST, WEST } from '../stage.js';

const AX = -11, AZ = 2.35, RX = -11.1, RZ = 3.75;
const AARON = V(AX, 0, AZ);
const WAIT = [-10.55, .95], VIA = [-10.22, 2.45], FRONT = [AX + .62, AZ], PX = RX + .57;
/** 五件：名字、架上的位置、手在兩邊多寬、手心朝上、捧著和遞出去的高和遠（握的地方）、握的地方比原點高多少 */
const ITEMS = [
  { name: '內袍、腰帶', key: 'foldtunic', at: [RX, .45, RZ + .7], w: .215, under: true, carry: [1.08, .34], give: [1.16, .47], grip: 0, spot: .1, tag: .46 },
  { name: '藍外袍', key: 'foldrobe', at: [RX, 1.52, RZ + .32], w: .25, under: true, carry: [1.22, .35], give: [1.41, .46], grip: -.02, spot: -.3, tag: .8 },
  { name: '以弗得', key: 'foldephod', at: [RX, 1.52, RZ - .28], w: .175, under: true, carry: [1.22, .35], give: [1.36, .46], grip: -.02, spot: -.28, tag: 1.1 },
  { name: '胸牌', key: 'breastplate', at: [RX, .49, RZ - .5], w: .128, under: false, carry: [1.2, .33], give: [1.27, .47], grip: 0, spot: .08, tag: 1.4 },
  { name: '冠冕、金牌', key: 'crownset', at: [RX, .45, RZ - .78], w: .135, under: false, carry: [1.2, .34], give: [1.66, .45], grip: .065, spot: .1, tag: 1.82 },
];
// 一件要多久：走過去、伸手、拿起來、走到亞倫面前、往前送、收手、退開
for (const it of ITEMS) {
  const go = Math.hypot(VIA[0] - WAIT[0], VIA[1] - WAIT[1]) + Math.hypot(PX - VIA[0], it.at[2] - VIA[1]), back = Math.hypot(FRONT[0] - PX, FRONT[1] - it.at[2]);
  let t = 0; const next = (d) => [t, (t += d)];
  it.T = { go: next(.3 + go / 1.9), reach: next(.4), lift: next(.5), bring: next(.3 + back / 1.7), put: next(.5), off: next(.4), step: next(.7) };
  it.swap = it.T.put[1]; it.end = t;
}
const ph = (a, [x, y]) => lin(x, y, a);

/** 這一格進行到哪一件（-1 還沒點）和點了幾秒 */
function now(W) { let k = -1, a = 0; ITEMS.forEach((_, i) => { const d = W.did('dress', i); if (d > 0) { k = i; a = d; } }); return { k, a }; }

const Q = new T.Quaternion(), E = new T.Euler();
const rot = (y, z = 0) => new T.Quaternion().setFromEuler(E.set(0, y, z, 'YXZ'));
/** 架上原來的樣子 */
function hang(W, i) {
  const it = ITEMS[i], o = W.prop(it.key); o.position.set(...it.at);
  o.rotation.set(0, 0, i === 3 ? -.32 : 0, 'YXZ'); return o;
}
function stance(p, k) { Object.assign(p.p, { crouch: .2 * k, lean: .55 * k, bend: .36 * k }); }
/** 兩手和東西用同一個點：c 是握的地方的中心 */
function holdAt(p, it, c, mixK) {
  const left = p.vec(V(1, 0, 0));
  for (const [n, s] of [['L', 1], ['R', -1]]) hand(p, n, c.clone().addScaledVector(left, s * it.w).add(V(0, it.under ? -.012 : 0, 0)), mixK, it.under ? .22 : .4, it.under);
}
function dresser(W, i, a, c) {
  const p = W.moses, it = ITEMS[i], h = it.T, src = V(it.at[0], it.at[1] + it.grip, it.at[2]);
  person(p, V(), WEST, c, 1);
  const carry = () => p.toWorld(V(0, ...it.carry)), give = () => p.toWorld(V(0, ...it.give));
  let item = null;
  if (a < h.go[1]) {
    walkTo(p.p, [WAIT, VIA, [PX, it.at[2]]], ph(a, h.go), .25, WEST); item = hang(W, i);
  } else if (a < h.lift[1]) {
    p.p.x = PX; p.p.z = it.at[2]; p.p.yaw = WEST;
    const r = sp(...h.reach, a), l = sp(...h.lift, a), low = it.at[1] < 1;
    if (low) stance(p, r * (1 - l));
    const at = src.clone().lerp(carry(), l); at.y += .1 * Math.sin(Math.PI * l);
    holdAt(p, it, at, r);
    item = hang(W, i); item.position.copy(at); item.position.y -= it.grip;
    if (i === 3) item.quaternion.copy(rot(0, -.32)).slerp(rot(0, -Math.PI / 2), l);
  } else {
    let at;
    if (a < h.bring[1]) { walkTo(p.p, [[PX, it.at[2]], [(PX + FRONT[0]) / 2 + .14, (it.at[2] + AZ) / 2], FRONT], ph(a, h.bring), WEST, WEST); at = carry(); }
    else if (a < h.step[0]) { p.p.x = FRONT[0]; p.p.z = FRONT[1]; at = carry().lerp(give(), sp(...h.put, a)); }
    else { walkTo(p.p, [FRONT, [FRONT[0] + .08, AZ - .5], WAIT], ph(a, h.step), WEST, .25, { back: true, stride: .42 }); at = null; }
    if (at) {
      const away = sp(...h.off, a);
      holdAt(p, it, away > 0 ? at.clone().lerp(p.toWorld(V(0, .95, .24)), away) : at, 1 - away);
      if (a < it.swap) {
        item = W.prop(it.key); item.position.copy(at); item.position.y -= it.grip;
        item.quaternion.copy(rot(p.p.yaw + EAST, i === 3 ? -Math.PI / 2 : 0));
      }
    }
  }
  return item;
}

export default {
  id: 'c', name: '穿衣服', light: 'morning', bed: { wind: .2, fire: .05 },
  build(D) {
    const q = cues(D, 1.2);
    let next = 0, busy = false;
    q.stop({ id: 'dress', kind: 'each', seq: true, g: 'g1', text: '亞倫要穿上大祭司的衣服。請點衣服，一件一件幫他穿。', spots: ITEMS.map((it, i) => ({
      label: it.name, line: 'o' + (i + 1),
      // 只有輪到的那一件有亮圈
      at: () => i === next && !busy ? V(it.at[0] + .05, it.at[1] + it.spot, it.at[2]) : V(0, 0, 999),
    })) });
    q.wait(2.6, 'settle'); q.wait(4.8, 'round'); q.wait(2.0, 'hold');
    const S = q.S, len = q.t, stop = S.dress[0], round = S.round[0], hold = S.hold[0];
    const labels = ITEMS.map((it) => ({ text: it.name, at: [AX + .06, it.tag, AZ - .6], t: [1e9, 2e9], small: true }));
    const shots = [
      shot(0, round, [[0, 0, 0], [0, 0, 0], 28], [[0, 0, 0], [0, 0, 0], 28]),
      shot(round, hold, [[0, 0, 0], [0, 0, 0], 30], [[0, 0, 0], [0, 0, 0], 30]),
      shot(hold, len, [[AX + 3.6, 1.45, AZ + .5], [AX, 1.12, AZ], 29], [[AX + 3.25, 1.45, AZ + .4], [AX, 1.18, AZ], 29], [[AX + 3.9, 1.45, AZ + .5], [AX, 1.0, AZ], 38], [[AX + 3.6, 1.45, AZ + .4], [AX, 1.05, AZ], 37]),
    ];
    let live = null; // 正在穿的那一件（按「繼續」以後還要接著做一下）
    return {
      S, len, stops: q.stops, labels, shots, shade: [-10.6, 3],
      sfx: [{ at: hold + .2, n: 'bell', v: .35 }],
      act(t, c, W) {
        const { moses, aaron } = W; W.show(aaron);
        W.manualFire(0, 0); // 這一天早上壇還沒開始用
        const done = W.did('dress', 4) > 1e5, d = t - stop;
        let { k, a } = now(W);
        if (!done) live = k >= 0 ? { k, a } : null;
        else if (live) { k = live.k; a = live.a + Math.max(0, d); }
        else { k = -1; a = 0; }
        // 還沒穿完就按了「繼續」：手上的動作接著做，亮一下，再換成穿好的樣子
        const cutting = d > .01 && (done || (k >= 0 && ITEMS[k].end - (a - d) > 3.4));
        const finished = cutting && d >= .55, it = ITEMS[k];
        W.ordFlash(cutting ? sp(0, .5, d) * (1 - sp(.6, 1.4, d)) : 0);
        const wears = finished ? 5 : k < 0 ? 0 : a >= it.swap ? k + 1 : k;
        busy = !finished && k >= 0 && a < it.end; next = finished ? 5 : k + 1;
        W.dress(wears);
        // 架上還沒拿的
        for (let i = wears; i < 5; i++) if (!(i === k && !finished)) hang(W, i);
        const rack = W.prop('rack'); rack.position.set(RX, 0, RZ);
        const inRound = t >= round;
        if (!inRound) {
          W.show(moses);
          if (finished) {
            person(moses, V(WAIT[0], 0, WAIT[1]), .25, c, 1); look(moses, V(AX, 1.4, AZ), c);
          } else if (k < 0) {
            person(moses, V(WAIT[0], 0, WAIT[1]), .25, c, 1);
            look(moses, V(RX, 1.0, RZ), c);
          } else {
            if (a >= it.end) { person(moses, V(WAIT[0], 0, WAIT[1]), .25, c, 1); look(moses, k < 4 ? V(RX, 1.0, ITEMS[k + 1].at[2]) : V(AX, 1.4, AZ), c); }
            else dresser(W, k, a, c);
          }
        }
        // 後面遠遠站著的人
        for (let i = 0; i < 18; i++) {
          const o = W.prop('crowd', i), x = -13.2 - (i % 3) * .75, z = i < 9 ? -1.8 - i * .62 : 6.2 + (i - 9) * .6;
          o.position.set(x, 0, z); o.rotation.y = EAST + (i < 9 ? -.2 : .2);
        }
        // 亞倫
        person(aaron, AARON, EAST, c, 2);
        const coming = !finished && k >= 0 && a > it.T.bring[0] && a < it.end;
        look(aaron, coming ? V(moses.p.x, 1.45, moses.p.z) : finished || k < 0 && t < stop ? V(AX + 5, 1.45, AZ + .5 * Math.sin(c * .4)) : V(RX + 1, 1.3, RZ), c);
        aaron.p.look[1] = Math.min(.22, aaron.p.look[1]);
        // 名字停在他旁邊
        labels.forEach((l, i) => {
          const on = !inRound && !(cutting && d < 1) && wears > i, age = !finished && i === k ? a - it.swap : 9;
          l.t = on ? [t - Math.max(0, age), 2e9] : [1e9, 2e9];
        });
        // 鏡頭：等人點的時候看得到架子和亞倫；他走過去就靠近一點
        const e = document.getElementById('lb-stage'), tall = e && e.clientWidth / e.clientHeight < .8;
        const close = finished ? sp(stop + .2, stop + 2.4, t) : k < 0 ? 0 : sp(it.T.bring[0] - .5, it.T.bring[0] + .7, a) * (1 - sp(it.T.step[0] + .2, it.end + .5, a));
        const wide = tall ? { p: [AX + 7.4, 2.6, 3.22], l: [AX, .42, 3.22], f: 38 } : { p: [AX + 5.6, 2.25, 3.0], l: [AX, .62, 3.0], f: 29 };
        const tight = tall ? { p: [AX + 5.6, 2.1, AZ], l: [AX, .62, AZ], f: 35 } : { p: [AX + 4.8, 1.9, AZ + .05], l: [AX, .75, AZ + .05], f: 28 };
        const lerp = (x, y) => x.map((v, i) => mix(v, y[i], close));
        const cam = [lerp(wide.p, tight.p), lerp(wide.l, tight.l), mix(wide.f, tight.f, close)];
        // 手機直拿看不到整排：他去拿的時候，鏡頭跟過去
        if (tall && !finished && k >= 0) { const pan = .7 * (it.at[2] - 3.22) * sp(0, .8, a) * (1 - sp(it.T.bring[0] - .4, it.T.bring[0] + .7, a)); cam[0][2] += pan; cam[1][2] += pan; if (Math.abs(pan) > .12) labels.forEach((l) => { l.t = [1e9, 2e9]; }); }
        Object.assign(shots[0], { from: cam, to: cam, tall: { from: cam, to: cam } });
        // 繞他半圈，從腳看到頭
        if (inRound) {
          const u = sp(round, hold - .2, t), ang = mix(-1.75, .55, u), r = tall ? 3.5 : 2.45, y = mix(.55, 1.72, u);
          const view = [[AX + r * Math.cos(ang), y, AZ + r * Math.sin(ang)], [AX, mix(.45, 1.45, u), AZ], tall ? 34 : 32];
          Object.assign(shots[1], { from: view, to: view, tall: { from: view, to: view } });
          W.manualGlow(V(AX + 1.5, 1.7, AZ + .6), 1.5 * sp(round, round + 1, t));
        }
      },
    };
  },
};
