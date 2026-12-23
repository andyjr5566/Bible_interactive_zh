// 搖一搖：祭司把羊胸放在爸爸兩隻手上，自己的手從下面托著爸爸的手，兩個人一起往前送、收回來。
import { V, cues, sp, mix, during, gaze, H } from '../../../film/kit.js';
import { hand } from '../../grain/scenes/a.js';

const Z = .55, X = 3.075, Y = 1.05;                 // 兩人中間；Y 是羊胸的底
const DAD = 3.45, PRIEST = 2.70, AMP = .13, CYCLE = 1.4, SHAKE = 4.2;
const mixV = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

export default {
  id: 'e', name: '搖一搖', light: 'day', bed: { fire: .12 },
  build(D) {
    const q = cues(D, 1);
    q.say('v3', .8);
    q.wait(1.2);                                       // 請讀者動手的那句，停下來時播放器自己會唸
    q.stop({ id: 'wave', kind: 'tap', g: 'g1', text: '點一下羊胸，幫忙搖一搖', spots: [{ label: '搖一搖', at: [X, Y + .09, Z] }] });
    q.wait(.45 + SHAKE + .9, 'shake');
    q.say('n5', 3.2);
    const S = q.S, len = q.t, stop = S.wave[0];
    const go = stop + .45, again = S.n5[0] + .9, down = S.n5[1] - .9;
    // 一次一次搖：往會幕（−x）送出去，再收回來
    const wave = (t) => {
      const a = t - go, b = t - again;
      return -AMP * (Math.sin(a / CYCLE * Math.PI * 2) * during(0, SHAKE, a, .3, .3) + .8 * Math.sin(b / 1.9 * Math.PI * 2) * during(0, 1.9, b, .3, .3));
    };
    return {
      S, stops: q.stops, len, shade: [X, Z],
      sfx: [{ at: 3.2, n: 'pat', v: .28 }, { at: go, n: 'cloth', v: .22 }, { at: go + CYCLE, n: 'cloth', v: .18 }, { at: go + CYCLE * 2, n: 'cloth', v: .18 }],
      act(t, c, W) {
        const { dad, boy, priest } = W, A = dad.p, B = boy.p, P = priest.p;
        W.show(dad, boy, priest); W.world.altar({ fire: .8, smoke: .9 });
        const dx = wave(t), low = .09 * sp(down, down + 1.8, t), y = Y - low;
        Object.assign(A, { x: DAD, z: Z, yaw: -H, bend: .04 + .05 * Math.max(0, -dx / AMP), breath: Math.sin(c * 1.5) });
        Object.assign(P, { x: PRIEST, z: Z, yaw: H, bend: .06 + .05 * Math.max(0, dx / AMP), breath: Math.sin(c * 1.4 + 2) });

        const bring = sp(1.2, 2.5, t), set = sp(2.5, 3.2, t);
        const bx = mix(X - .11, X, bring) + dx, by = mix(mix(1.15, Y + .08, bring), y, set);
        const breast = W.prop('breast'); breast.position.set(bx, by, Z);

        // 爸爸：兩手手心朝上，先伸出來等著
        const up = sp(.3, 1.7, t);
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          hand(dad, n, V(X + .05 + dx, mix(.94, y, up), Z + s * .082), V(-1, mix(-.5, 0, up), -s * .12), V(0, 1, 0), [.12, .12, .12, .12, -.25]);
          dad.p.hands[n].mix = up;
        }
        // 祭司：先扶著兩邊放下去，手從旁邊退開，再繞到爸爸的手下面托住
        const k1 = sp(3.5, 4.0, t), k2 = sp(4.0, 4.6, t), k3 = sp(4.6, 5.4, t);
        for (const [n, s] of [['L', -1], ['R', 1]]) {
          let at = [bx, by + .04, Z + s * .152], f = [1, -.1, 0], nn = [0, 0, -s];
          at = mixV(at, [bx, by + .03, Z + s * .21], k1);
          at = mixV(at, [bx - .03, by - .08, Z + s * .20], k2);
          f = mixV(f, [1, 0, 0], k2); nn = mixV(nn, [0, .5, -s * .85], k2);
          at = mixV(at, [bx - .045, by - .025, Z + s * .122], k3);
          f = mixV(f, [1, 0, -s * .12], k3); nn = mixV(nn, [0, 1, 0], k3);
          hand(priest, n, V(...at), V(...f), V(...nn), [.14, .14, .14, .14, -.2]);
        }

        Object.assign(B, { x: 4.02, z: 1.0, breath: Math.sin(c * 1.9 + 1), shift: .012 * Math.sin(c * .8) });
        B.yaw = Math.atan2(X - B.x, Z - B.z);
        const lean = during(go, go + SHAKE + .6, t, .9, .9);
        B.bend = .05 + .10 * lean;
        const p = breast.position.clone().add(V(0, .05, 0));
        B.look = gaze(boy, p); B.tilt = .09 * during(S.n5[0], S.n5[1], t, .8, .8);
        A.look = gaze(dad, p); A.look[1] = Math.min(.55, A.look[1]);
        P.look = gaze(priest, p); P.look[1] = Math.min(.5, P.look[1]);
        const ask = during(stop - .8, stop + .5, t, .7, .5);      // 請讀者動手時，祭司看爸爸
        P.look[1] = mix(P.look[1], 0, ask);
        const wonder = during(S.n5[0] + 2.9, S.n5[1] + .6, t, .8, .8);
        A.look[1] = mix(A.look[1], .1, wonder);
      },
      shots: [
        { t: [0, 5.6], from: [[3.75, 1.72, 3.75], [2.72, 1.30, .60], 34], to: [[3.50, 1.66, 3.50], [2.74, 1.28, .58], 34], focus: [X, 1.1, Z], ap: .35, tall: { from: [[3.75, 1.85, 4.6], [3.14, 1.22, .65], 46], to: [[3.45, 1.80, 4.4], [3.11, 1.20, .62], 45] } },
        { t: [5.6, S.n5[0] - .3], from: [[3.08, 1.55, 3.05], [3.07, 1.11, Z], 32], to: [[3.08, 1.52, 2.90], [3.07, 1.10, Z], 32], focus: [X, 1.1, Z], ap: .3, tall: { from: [[3.08, 1.80, 3.9], [3.08, 1.02, Z], 42] } },
        { t: [S.n5[0] - .3, len], from: [[2.40, 2.55, 2.30], [3.09, 1.08, .55], 33], to: [[2.62, 2.45, 2.18], [3.09, 1.03, .55], 32], focus: [X, 1.05, Z], ap: .3, tall: { from: [[2.20, 3.15, 2.90], [3.08, .98, .55], 43], to: [[2.45, 3.02, 2.75], [3.08, .94, .55], 42] } },
      ],
    };
  },
};
