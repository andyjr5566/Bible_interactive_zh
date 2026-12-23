// 兩隻手捧著：孩子捧著一隻斑鳩走進院子，爸爸走在旁邊。停下來，孩子抬頭說話；最後看鳥轉頭。
import { V, cues, sp, mix, during, nods, route, stroll, gaze, rnd, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
/** 兩手併攏，手心向上捧著鳥。at 是木偶身體前面的位置；回傳鳥放的地方 */
export function cup(pup, at, { mixK = 1, gap = .046 } = {}) {
  for (const [n, s] of [['L', 1], ['R', -1]]) { pup.p.hands[n] = { at: pup.toWorld(V(at[0] + s * gap, at[1] - .022, at[2] - .055)), f: pup.vec(V(-s * .28, .10, 1)).normalize(), n: pup.vec(V(-s * .50, .86, -.05)).normalize(), pole: pup.vec(V(s * .8, -.8, -.4)), mix: mixK }; pup.p.curl[n] = .26; }
  return pup.toWorld(V(...at));
}
/** 鳥轉頭：停一下，很快換一個方向 */
export function peek(c) { const u = c / 1.15, i = Math.floor(u), k = sp(.0, .16, u - i), f = (n, g) => rnd(n, g) - .5; return [mix(f(i - 1, 3), f(i, 3), k) * 1.7, mix(f(i - 1, 5), f(i, 5), k) * .35]; }
const BOY = [4.30, .05], DAD = [3.86, -.74];
const kid = route([13.8, .35], [11, .25], [7, .1], BOY), man = route([14.1, -.55], [11.2, -.60], [7, -.72], DAD);
export default {
  id: 'o', name: '兩隻手捧著', light: 'morning', bed: { fire: .06, wind: .26 },
  build(D) {
    const q = cues(D, 1.5); q.say('t0', 1.3); q.say('t1', 1.7); q.say('b9', 1.2); q.say('t2', 1.8); const S = q.S, len = q.t, stop = S.t1[1] + .5;
    const cA = S.t1[0] - .5, cB = S.b9[0] - .7, cC = S.t2[0] - .35, at = V(), X = (t) => kid.at((t + .8) / (stop + .8) * kid.L)[0];
    return { S, stops: q.stops, len, shade: [5.5, 0], sfx: [{ at: .4, n: 'steps', v: .28 }, { at: 4.6, n: 'steps', v: .24 }],
      act(t, c, W) {
        const { dad, boy } = W, A = dad.p, B = boy.p; W.show(dad, boy); priestWaits(W, c); W.world.altar({ fire: .7 });
        const ask = sp(S.b9[0] - .7, S.b9[0] + .3, t), end = sp(S.t2[0] - .2, S.t2[0] + .9, t);
        stroll(B, kid, -.8, stop, t, { to: -1.95, stride: .40 }); stroll(A, man, -.8, stop - .3, t, { to: .45, stride: .54 }); A.breath = Math.sin(c * 1.5); B.breath = Math.sin(c * 1.9 + 1);
        const bob = B.walk ? .006 * Math.sin(B.walk.phase * Math.PI * 2) * B.walk.amt : 0, o = cup(boy, [0, .715 + bob + .03 * ask, .235]); at.copy(o); W.dove({ at: o, yaw: B.yaw + .22, look: peek(c), pitch: -.05 });
        A.bend = .05 + .24 * ask; A.lean = .06 * ask; const gd = gaze(dad, V(B.x, .95, B.z)), gb = gaze(boy, V(A.x, 1.42, A.z)), up = ask * (1 - end); A.look = [mix(.25 * during(1, 5, t, 1, 1), gd[0], ask), mix(.10, gd[1], ask) + .05 * nods(t, S.t2)]; A.twist = A.look[0] * .25 * ask;
        B.look = [mix(.05, gb[0], up), mix(.36, Math.max(-.42, gb[1]), up) + .05 * nods(t, S.b9)]; B.bend = .05 + .05 * end; B.tilt = .05 * end;
      },
      shots: [
        { t: [-9, cA], lin: true, from: [[8.6, 1.35, 3.1], [12.6, .95, -.1], 36], to: [[7.7, 1.25, 2.6], [X(cA) + .1, .92, -.15], 36], focus: 'boy', tall: { from: [[8.6, 1.35, 3.1], [12.7, 1.0, -.1], 48], to: [[7.7, 1.25, 2.6], [X(cA) + .1, .95, -.15], 48] } },
        { t: [cA, cB], lin: true, from: [[X(cA) - 1.55, .96, .42], [X(cA) - .05, .84, -.12], 35], to: [[X(cB) - 1.35, .94, .42], [X(cB) - .05, .83, -.12], 33], focus: () => at, tall: { from: [[X(cA) - 1.75, 1.0, 1.05], [X(cA) - .02, .90, -.05], 50], to: [[X(cB) - 1.55, .98, 1.0], [X(cB) - .02, .88, -.05], 48] } },
        { t: [cB, cC], from: [[2.35, 1.12, 1.75], [4.02, 1.05, -.25], 38], to: [[2.45, 1.10, 1.65], [4.02, 1.05, -.25], 38], focus: 'boy', tall: { from: [[2.2, 1.15, 1.9], [4.05, 1.0, -.28], 50], to: [[2.3, 1.12, 1.8], [4.05, 1.0, -.28], 50] } },
        { t: [cC, 99], from: [[3.46, .96, .50], [4.04, .765, -.02], 27], to: [[3.52, .93, .45], [4.04, .76, -.02], 26], focus: () => at, tall: { from: [[3.36, 1.0, .54], [4.07, .77, -.02], 36], to: [[3.44, .97, .48], [4.07, .76, -.02], 34] } },
      ] };
  },
};
