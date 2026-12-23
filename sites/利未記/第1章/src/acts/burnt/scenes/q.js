// 一樣的結尾：傍晚，祭司拿著鳥的兩個翅膀，把鳥放在柴上；煙往上；父子看著；最後一句經文。
import { V, cues, sp, mix, during, reach, gaze, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
import { smokeColumn, DAD, BOY } from './i.js';
import { trickle } from './p.js';
import { drape } from './f.js';
const STAND = [0, 1.62], ON = [0, 1.41, .74];
export default {
  id: 'q', name: '一樣的結尾', light: 'dusk', bed: { fire: .42, wind: .22 },
  build(D) {
    const q = cues(D, 1.6); q.say('t7', 1.6); q.say('t8', 1.0); q.say('t9', 4.2); const S = q.S, len = q.t, put = S.t7[1] - .3, cA = S.t8[0] - .5, cB = S.t8[0] + (S.t8[1] - S.t8[0]) * .52, cC = S.t9[0] - .7;
    return { S, stops: q.stops, len, shade: () => [1.6, .3], sfx: [{ at: put, n: 'log', v: .18 }, { at: put + .5, n: 'flare', v: .4 }, { at: S.t9[0] - .3, n: 'flare', v: .25 }],
      act(t, c, W) {
        const { dad, boy, priest: Q } = W, P = Q.p; const lit = sp(put + .3, put + 2.6, t); W.show(Q); trickle(W); const inside = t < put - 1.2;   /* 這一鏡相機在壇的上方，不能站在煙裡 */ W.world.altar({ fire: inside ? .62 : mix(.80, 1.36, lit) + .05 * Math.sin(c * .9), glow: inside ? 1.9 : 1, smoke: inside ? 0 : mix(1.2, 3.2, lit), up: mix(.3, 1, lit) }); smokeColumn(W, c, lit);
        if (t < cA) {   // 兩手各拿一邊翅膀，往前送，放下
          const k = sp(put - 1.9, put - .15, t), low = sp(put - .5, put, t), back = sp(put + .25, put + 1.5, t), e = k * (1 - back); Object.assign(P, { x: STAND[0], z: STAND[1], yaw: Math.PI, breath: Math.sin(c * 1.4), lean: .24 * e, bend: .05 + .38 * e, look: [0, .30] });
          const o = Q.toWorld(V(0, mix(1.41, 1.62, sp(put - 2.6, put - .9, t)) + .006 * Math.sin(c * 1.3), mix(.36, .86, k))); o.y = mix(o.y, ON[1], low); o.x = mix(o.x, ON[0], low); o.z = mix(o.z, ON[2], low); const fire = sp(put + .9, put + 2.4, t);
          if (fire < 1) W.dove({ at: o, yaw: 0, open: 1, flap: mix(.10, .05, low), head: false, pitch: mix(-.85, 0, k) }); const hy = o.y + mix(.08, .09, low) + .06 * back;
          for (const [n, s] of [['L', 1], ['R', -1]]) reach(Q, n, V(-s * .19, hy, o.z + mix(.05, .06, k) + .44 * back), { f: [-s * .45, -.05, 1], n: [-s * .1, -1, .1], pole: [s, -.1, -.3], mixK: 1 - sp(put + 1.0, put + 2.0, t), curl: mix(.62, .3, back) });
        } else { priestWaits(W, c, -2.0, 4.2, 2.6); W.show(dad, boy); }
        const A = dad.p, B = boy.p, sky = sp(cB, cB + 2.2, t); Object.assign(A, { x: DAD[0], z: DAD[1], yaw: -H, breath: Math.sin(c * 1.5), bend: .04, look: [.02 * Math.sin(c * .4), .02 - .22 * sky] }); Object.assign(B, { x: BOY[0], z: BOY[1], yaw: -H, breath: Math.sin(c * 1.9 + 1), tilt: .04, look: [.04 * Math.sin(c * .5), -.06 - .28 * sky] });
        A.hands.L = { at: V(BOY[0] + .135, .872 + .003 * Math.sin(c * 1.9 + 1), BOY[1] - .165), f: V(-.10, -.02, 1).normalize(), n: V(-1, -.15, -.1).normalize(), pole: dad.vec(V(.9, -.4, -.5)) }; A.curl.L = [.22, .24, .26, .28, .2];
      },
      late(t, c, W) { const k = Math.min(1, W.priest.p.lean * 12); if (k > 0) drape(W.priest, .03, k); },
      shots: [
        { t: [-9, put - 1.2], from: [[-.50, 2.30, -.32], [.24, 1.42, 1.2], 38], to: [[-.42, 2.26, -.20], [.22, 1.42, 1.2], 37], focus: [0, 1.35, 1.2], tall: { from: [[-.40, 2.35, -.62], [0, 1.46, 1.2], 48], to: [[-.34, 2.32, -.50], [0, 1.46, 1.2], 47] } },
        { t: [put - 1.2, cA], from: [[-1.75, 2.30, 2.30], [-.30, 1.55, .62], 40], to: [[-1.65, 2.25, 2.2], [-.28, 1.60, .56], 39], focus: [0, 1.45, .6], tall: { from: [[-1.6, 2.4, 2.3], [-.02, 1.42, .85], 48], to: [[-1.5, 2.35, 2.2], [-.02, 1.45, .8], 48] } },
        { t: [cA, cB], from: [[-3.2, 2.5, 2.75], [2.6, 1.2, .3], 36], to: [[-2.95, 2.45, 2.65], [2.6, 1.25, .25], 35], focus: 'dad', ap: .8, tall: { from: [[-3.4, 2.75, 3.0], [3.2, 1.3, .1], 46], to: [[-3.1, 2.65, 2.9], [3.2, 1.3, .05], 45] } },
        { t: [cB, cC], from: [[3.7, .7, 3.0], [-.1, 1.8, .1], 40], to: [[4.4, .8, 3.6], [-.3, 4.2, 0], 52], focus: [0, 2.2, 0], ap: .4, tall: { from: [[3.9, .7, 3.1], [0, 2.0, 0], 52], to: [[4.6, .8, 3.7], [-.1, 4.8, 0], 60] } },
        { t: [cC, 99], from: [[9.4, 1.35, 1.9], [2.4, 1.75, -.35], 38], to: [[10.6, 1.55, 2.3], [2.2, 2.15, -.4], 40], focus: 'dad', ap: .7, tall: { from: [[9.8, 1.35, 1.6], [2.6, 1.9, 0], 50], to: [[11.0, 1.55, 1.9], [2.4, 2.3, 0], 52] } },
      ] };
  },
};
