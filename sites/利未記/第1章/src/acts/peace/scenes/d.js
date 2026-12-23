// 給神的一份：祭司跪在木板旁，把腰子放在脂油上，兩手捧到壇上燒；再回來捧肥尾巴。父子抬頭看煙往上。
// 鏡頭一直在北邊這一側（壇在畫面右邊）。
import * as T from 'three';
import { V, cues, sp, mix, during, route, stroll, gaze, rnd, H } from '../../../film/kit.js';
import { marks } from '../../burnt/scenes/e.js';
import { board, onBoard, folded, alive, faceTo, ITEMS, BOARD, TOP } from '../stage-cd.js';

const KX = 2.95, AX = 1.50, KZ = .30;
const [SUET, KID, TAIL] = [0, 1, 2];
const G = [4.8, 13.2];          // 兩趟各自離開木板的時間
const PUT = 4.4;                // 離開木板幾秒後放到火上
const go = [route([KX, KZ], [2.2, KZ], [AX, ITEMS[SUET].altar.z]), route([KX, ITEMS[TAIL].z], [2.2, .15], [AX, ITEMS[TAIL].altar.z])];
const ret = route([AX, ITEMS[SUET].altar.z], [2.2, .40], [KX, ITEMS[TAIL].z]);
const away = route([AX, ITEMS[TAIL].altar.z], [2.30, -.60], [2.35, -1.65], [1.45, -2.45]);
const DAD = [4.6, 2.6], BOY = [4.1, 3.2];
const dadWay = route([BOARD.x, 1.30], [3.9, 2.1], DAD), boyWay = route([4.6, 3.45], [4.45, 3.2], BOY);
/** 腰子疊在脂油上的高度 */
const STACK = .042;
/** 壇上多墊的幾根柴：[x, y, z] */
const BED = [[.64, 1.410, -.43], [.64, 1.410, -.29], [.64, 1.410, .23], [.64, 1.410, .37], [.60, 1.345, -.02]];

/** 祭司這一刻在哪裡、蹲多低 */
function priest(P, t, c) {
  const p = P.p; let kn = 0, at = 0;
  const B1 = G[0] + 5.5, B2 = B1 + 2.0, L1 = G[1] + 5.6, L2 = L1 + 3.3;
  if (t < .3) { p.x = BOARD.x - .45; p.z = -.50; p.yaw = .04; }
  else if (t < G[0]) { stroll(p, route([BOARD.x - .45, -.50], [KX, KZ]), .3, 1.8, t, { from: .04, to: H, stride: .42 }); kn = sp(1.6, 2.6, t); }
  else if (t < B1) { stroll(p, go[0], G[0] + .95, G[0] + 3.3, t, { from: H, to: -H, stride: .50 }); kn = 1 - sp(G[0] + .05, G[0] + .95, t); }
  else if (t < G[1]) { stroll(p, ret, B1, B2, t, { from: -H, to: H, stride: .50, turn: 1.2 }); kn = sp(B2 - .4, B2 + .5, t); }
  else if (t < L1) { stroll(p, go[1], G[1] + .95, G[1] + 3.3, t, { from: H, to: -H, stride: .50 }); kn = 1 - sp(G[1] + .05, G[1] + .95, t); }
  else stroll(p, away, L1, L2, t, { from: -H, to: faceTo(1.45, -2.45, .3, 0), stride: .52, turn: 1.1 });   // 放完了，退到壇的北側
  for (const g of G) at += sp(g + 3.3, g + 4.3, t) * (1 - sp(g + 4.55, g + 5.2, t));
  p.kneel = kn; p.bend = .04 + .30 * kn + .07 * at; p.lean = .30 * kn + .03 * at; p.look = [0, .25 + .30 * kn + .20 * at]; alive(P, c, 2);
}

/** 一隻手扶在某樣東西上：under 0 從兩側扶、1 托在底下 */
function grip(P, o, q, s, under, extra) {
  const rot = (v) => v.applyAxisAngle(V(0, 1, 0), o.rotation.y);
  const side = V(s * (q.w + .006), q.h * .45, -.02), low = V(s * q.w * .68, -.008, -.035);
  const palm = rot(side.lerp(low, under).add(extra ?? V())).add(o.position);
  const f = rot(V(-s * .12, mix(-.45, .02, under), 1).normalize()), n = rot(V(-s * (1 - under), under, 0).normalize());
  return { palm, f, n };
}

export default {
  id: 'd', name: '給神的一份', light: 'day', join: true, bed: { fire: .20, bgm: .18, wind: .24 },
  build(D) {
    const q = cues(D, 2.0); q.say('n4', 0); q.wait(Math.max(0, G[1] + PUT + .6 - q.t)); q.say('v2', 4.6); const S = q.S, len = q.t;
    const V2 = S.v2[0];
    return {
      S, stops: q.stops, len, shade: [2.6, .3],
      sfx: [...G.map((g) => ({ at: g + .1, n: 'cloth', v: .2 })), ...G.map((g) => ({ at: g + PUT, n: 'flare', v: .3 })), { at: G[0] + 1.2, n: 'steps', v: .22 }, { at: G[0] + 5.7, n: 'steps', v: .2 }, { at: G[1] + 1.2, n: 'steps', v: .22 }],
      act(t, c, W) {
        const { dad, boy, priest: P } = W; W.show(dad, boy, P); board(W); marks(W, [.9, 0, 0]); this.carried = null;
        priest(P, t, c);
        const placed = G.filter((g) => t >= g + PUT).length;
        const flash = G.reduce((s, g) => s + during(g + PUT - .1, g + PUT + 2.2, t, .35, 1.5), 0);
        const drip = t > G[0] + PUT + 1 ? Math.max(0, Math.sin(t * 2.3) * Math.sin(t * 3.7)) ** 4 : 0;
        W.world.altar({ fire: .42 + .05 * placed + .12 * flash + .10 * drip, smoke: .55 + .22 * placed, up: .25 + .55 * sp(V2 - 1.5, V2 + 1, t) });
        // 要放東西的地方先墊好柴
        BED.forEach(([x, y, z], i) => { const o = W.prop('log', 60 + i); o.position.set(x, y, z); if (i === 4) { o.rotation.y = H; o.position.x = .60; } });

        const [suet, kid, tail] = [SUET, KID, TAIL].map((i) => onBoard(W, i));
        const shrink = sp(G[0] + PUT + .6, G[0] + PUT + 9, t);
        // 先把腰子放到脂油上
        const stack = sp(3.1, 4.1, t);
        kid.position.lerp(V(suet.position.x, TOP + STACK, suet.position.z), stack); kid.position.y += .09 * Math.sin(Math.PI * stack);

        const hands = (o, q, under, out, back, over, mixK, pre) => {
          for (const [n, s] of [['L', 1], ['R', -1]]) {
            let { palm, f, n: nn } = grip(P, o, q, s, under, V(s * .07 * out, 0, -.04 * out));
            if (pre && pre.k < 1) { const a = grip(P, pre.o, pre.q, s, 0); palm = a.palm.lerp(palm, pre.k); palm.y += .07 * Math.sin(Math.PI * pre.k); f = a.f.lerp(f, pre.k).normalize(); nn = a.n.lerp(nn, pre.k).normalize(); }
            // 抽出來要先收回身前，再放下，手臂才不會穿過壇沿
            palm.lerp(P.toWorld(V(s * .19, 1.36, .24)), back);
            const wrist = palm.addScaledVector(f, -.062 * P.k).addScaledVector(nn, -.012);
            P.p.hands[n] = { at: wrist, f, n: nn, pole: P.vec(V(mix(s * .55, s, over), mix(-1, -.12, over), mix(-.25, -.1, over))), mix: mixK };
            P.p.curl[n] = .22;
          }
        };

        [[suet, SUET], [tail, TAIL]].forEach(([o, i], trip) => {
          const g = G[trip], a = t - g, it = ITEMS[i];
          if (a >= 0 && a < PUT) {
            const stand = sp(g + .05, g + .95, t), high = sp(g + 1.6, g + 2.6, t), fwd = sp(g + 3.6, g + PUT, t);
            const carry = P.toWorld(V(0, mix(mix(.66, 1.02, stand), 1.55, high), mix(.36, .55, high)));
            const pos = o.position.clone().lerp(carry, sp(g, g + .7, t));
            pos.lerp(it.altar, fwd); pos.y += .06 * Math.sin(Math.PI * fwd); o.position.copy(pos); o.rotation.y = P.p.yaw;
          } else if (a >= PUT) { o.position.copy(it.altar); o.rotation.y = -H; if (i === SUET) o.scale.set(1 - .08 * shrink, 1 - .2 * shrink, 1 - .08 * shrink); }
          if (i === SUET && a >= 0) { kid.position.copy(o.position); kid.position.y += STACK * o.scale.y; kid.rotation.y = o.rotation.y; }
          const from = trip ? g - .65 : 2.6;
          if (t < from || a > PUT + 1.6) return;
          const under = sp(g + .05, g + .75, t), out = sp(g + PUT + .02, g + PUT + .4, t), back = sp(g + PUT + .3, g + PUT + 1.05, t), over = sp(g + 3.5, g + PUT, t);
          const mixK = sp(from, from + .55, t) * (1 - sp(g + PUT + 1.05, g + PUT + 1.6, t));
          // 第一趟：手先扶著腰子放到脂油上，再移到脂油兩側
          const pre = trip === 0 ? { o: kid, q: ITEMS[KID], k: sp(4.15, 4.7, t) } : null;
          hands(o, it, under, out, back, over, mixK, pre);
          if (a >= 0 && a < PUT) this.carried = trip ? [o] : [o, kid];
        });
        folded(P, 1.02, .19, sp(G[1] + 9.0, G[1] + 10.0, t));

        // 父子：走到南邊看著
        stroll(dad.p, dadWay, .5, 3.6, t, { from: Math.PI, to: faceTo(...DAD), stride: .52 }); alive(dad, c);
        stroll(boy.p, boyWay, 1.2, 3.0, t, { from: faceTo(4.6, 3.45, 3.4, .4), to: faceTo(...BOY), stride: .36 }); alive(boy, c, 1);
        const seen = P.at('head'), up = sp(V2 - .3, V2 + 1.4, t);
        for (const [p, i] of [[dad, 0], [boy, 1]]) {
          const here = sp(2.6 + i * .5, 3.6 + i * .5, t), g = gaze(p, seen, .7), a = gaze(p, V(0, 3.2 + 2.4 * sp(V2, len, t), 0), .7);
          p.p.look = [mix(mix(0, g[0], here), a[0], up), mix(mix(.3, g[1], here), Math.max(-.52, a[1]), sp(V2 - .3 + i * .35, V2 + 1.4 + i * .35, t))];
        }
        folded(dad, .90, .20, sp(3.6, 4.6, t));
        folded(boy, .69, .17, sp(3.2, 4.2, t));
      },
      late(t, c, W) {
        // 拿著的東西跟著手實際到的地方走，不讓手和東西之間有縫
        if (this.carried) { const P = W.priest, d = V(); for (const n of 'LR') d.add(P.b['hand' + n].getWorldPosition(V()).sub(P.p.hands[n].at)); for (const o of this.carried) o.position.addScaledVector(d, .5); }
        // 放上去以後：靠近的火苗舔著它，火星往上飄
        let k = 40, n = 0;
        for (const [trip, i] of [SUET, TAIL].entries()) {
          const on = sp(G[trip] + PUT + .5, G[trip] + PUT + 2.0, t); if (on <= 0) continue; n++;
          const it = ITEMS[i];
          [[-.16, -.06], [-.17, .07], [-.05, -.15], [.0, .15]].forEach(([dx, dz], j) => W.flame(V(it.altar.x + dx, 1.435, it.altar.z + dz), on * (.10 + .05 * rnd(j, i + 7) + .015 * Math.sin(t * 7 + j * 2 + i)), k++));
        }
        for (let i = 0; i < 9 * n; i++) {
          const life = 1.6 + rnd(i, 2), a = ((t - G[0] - PUT) / life + rnd(i, 3)) % 1, x = .45 + .4 * (rnd(i, 4) - .5) - .35 * a * a;
          W.flame(V(x + .08 * Math.sin(t * 2 + i), 1.7 + a * (1.2 + rnd(i, 5)), (rnd(i, 6) - .5) * .9 + .06 * Math.sin(t * 1.7 + i * 2)), .022 * (1 - a), k++);
        }
      },
      shots: [
        { t: [0, 2.0], from: [[4.55, 1.45, .55], [3.38, .06, .40], 32], to: [[4.45, 1.30, .35], [3.36, .10, .38], 32], focus: [3.4, .09, .4], ap: .5, tall: { from: [[4.95, 2.05, .55], [3.40, .0, .40], 42], to: [[4.85, 1.95, .40], [3.38, .0, .38], 42] } },
        { t: [2.0, G[0]], from: [[4.45, 1.30, -.95], [3.20, .22, .30], 34], to: [[4.35, 1.22, -.90], [3.20, .22, .30], 33], focus: [3.35, .12, .3], ap: .4, tall: { from: [[5.0, 1.9, -1.55], [3.20, .22, .30], 40], to: [[4.9, 1.8, -1.5], [3.20, .22, .30], 39] } },
        { t: [G[0], G[0] + 1.6], from: [[4.85, 1.55, -1.95], [3.05, .55, .28], 36], to: [[4.95, 1.75, -2.10], [2.95, .95, .25], 37], focus: 'priest', tall: { from: [[5.4, 1.90, -2.5], [3.12, .55, .28], 45], to: [[5.6, 2.15, -2.8], [3.0, .95, .25], 46] } },
        { t: [G[0] + 1.6, G[0] + 3.0], from: [[2.65, 2.05, -2.90], [2.25, .90, .25], 36], to: [[2.35, 2.10, -2.85], [1.85, 1.02, .25], 36], focus: 'priest', tall: { from: [[2.85, 2.35, -4.0], [2.20, .90, .25], 44], to: [[2.55, 2.40, -3.9], [1.80, 1.05, .25], 44] } },
        { t: [G[0] + 3.0, G[0] + 5.6], from: [[2.05, 2.30, -1.80], [.98, 1.38, .22], 34], to: [[1.95, 2.28, -1.70], [.95, 1.40, .24], 34], focus: [.9, 1.5, .3], ap: .4, tall: { from: [[2.35, 2.55, -2.65], [1.05, 1.30, .20], 40], to: [[2.25, 2.50, -2.55], [1.00, 1.32, .22], 40] } },
        { t: [G[0] + 5.6, G[1] + 1.6], from: [[5.0, 1.75, -1.85], [2.90, .75, .50], 37], to: [[4.95, 1.75, -1.80], [2.90, .75, .52], 37], focus: 'priest', tall: { from: [[5.6, 2.15, -2.6], [2.95, .75, .50], 46], to: [[5.55, 2.15, -2.55], [2.95, .75, .52], 46] } },
        { t: [G[1] + 1.6, G[1] + 3.0], from: [[2.65, 2.05, -2.90], [2.25, .90, .05], 36], to: [[2.35, 2.10, -2.85], [1.85, 1.02, -.15], 36], focus: 'priest', tall: { from: [[2.85, 2.35, -4.0], [2.20, .90, .05], 44], to: [[2.55, 2.40, -3.9], [1.80, 1.05, -.15], 44] } },
        { t: [G[1] + 3.0, V2 - .5], from: [[2.10, 2.30, -2.30], [.95, 1.38, -.30], 34], to: [[1.98, 2.32, -2.20], [.90, 1.42, -.30], 34], focus: [.88, 1.5, -.36], ap: .4, tall: { from: [[2.40, 2.55, -3.15], [1.05, 1.30, -.28], 40], to: [[2.25, 2.55, -3.0], [.98, 1.34, -.28], 40] } },
        { t: [V2 - .5, V2 + 1.8], from: [[.45, 3.05, -1.65], [.92, 1.42, -.02], 30], to: [[.50, 2.92, -1.52], [.92, 1.42, -.02], 29], focus: [.88, 1.5, -.1], ap: .3, tall: { from: [[.35, 3.75, -2.35], [.92, 1.36, -.02], 34], to: [[.40, 3.6, -2.2], [.92, 1.36, -.02], 33] } },
        { t: [V2 + 1.8, V2 + 4.0], from: [[2.45, 1.45, .95], [4.35, 1.05, 2.90], 39], to: [[2.55, 1.40, 1.08], [4.35, 1.12, 2.90], 39], focus: 'boy', ap: .4, tall: { from: [[1.35, 1.6, -.1], [4.35, 1.0, 2.90], 36], to: [[1.45, 1.55, .05], [4.35, 1.08, 2.90], 36] } },
        { t: [V2 + 4.0, len], from: [[9.9, 1.15, .30], [2.0, .80, .30], 44], to: [[10.3, 1.05, .30], [1.6, 1.05, .30], 45], focus: 'dad', ap: .15, tall: { from: [[13.6, 1.25, .45], [2.0, .75, .45], 52], to: [[14.1, 1.15, .45], [1.6, 1.0, .45], 53] } },
      ],
    };
  },
};
