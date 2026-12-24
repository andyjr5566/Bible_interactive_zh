import { V, cues, sp, mix, route, stroll, graze, nods, H } from '../../../film/kit.js';
import { hand } from '../../grain/scenes/a.js';
import { stand, idle, face, watch, localHand, setProp, shot } from '../stage.js';
import { openGate } from '../stage-ab.js';

// 官長走到門外稍遠處停下；父子說完話，他才進門
const walk = [route([23, .72], [20.8, .72]), route([17.6, .72], [15, .72], [12.2, .72])];
const goat = walk.map((_, i) => route(...(i ? [[18.35, 1.45], [15.75, 1.45], [12.95, 1.45]] : [[23.75, 1.45], [21.55, 1.45]])));
const aside = [route([16.3, -.5], [16.0, -1.9]), route([18.2, -.3], [18.5, -1.8])];
// 父子站在離門柱和拉繩兩公尺外，鏡頭從南邊順著光拍，背後只有荒野和遠山
const DAD = [18.0, 3.8], TURN = -.8;
/** 原本擺好的站位和鏡位，整組繞著爸爸轉過來 */
const at = ([x, y, z]) => { const dx = x - 15.4, dz = z - 3.15, c = Math.cos(TURN), k = Math.sin(TURN); return [DAD[0] + dx * c + dz * k, y, DAD[1] - dx * k + dz * c]; };
const spin = (...q) => q.map(([p, l, f]) => [at(p), at(l), f]);
const boyAt = at([15.83, 0, 2.93]), BOY = [boyAt[0], boyAt[2]];

export default {
  id: 'a', name: '官長來了', light: 'morning', bed: { wind: .24, bgm: .17 },
  build(D) {
    const q = cues(D, 1); q.say('a1', 3.3); q.say('b1', .9); q.say('f1', 1); q.say('b2', .8); q.say('f2', 5.9);
    const S = q.S, len = q.t;
    const c1 = 5.2, c2 = S.b1[0] - .7, cf = S.f1[0] - .25, c3 = S.b2[0] - .4, c4 = S.f2[0] + .2, c5 = S.f2[1] + .25;
    const go = [[.1, S.b1[0] - .6], [c5 - .6, len - .2]];
    const seeDad = face(...DAD, 19.5, .72), seeBoy = face(...BOY, 19.5, .72);
    return {
      S, stops: q.stops, len, shade: [15.6, 1],
      sfx: [{ at: .5, n: 'steps', v: .3 }, { at: c1 + .3, n: 'steps', v: .2 }, { at: c2 + .2, n: 'cloth', v: .2 }, { at: c5 + .3, n: 'steps', v: .24 }],
      act(t, c, W) {
        const { ruler: R, goat: G, dad: A, boy: B, elder, commoner } = W; W.show(R, G, A, B, elder, commoner); openGate(W);
        const leg = t < c5 ? 0 : 1;
        stroll(R.p, walk[leg], ...go[leg], t, { stride: .5, to: -H }); idle(R, c, 3); R.p.look = [0, .34]; R.p.bend = .07;
        graze(G, goat[leg], ...go[leg], t, { to: -H }); G.nod = .05 * Math.sin(c * 1.2); G.pose(c);
        localHand(R, 'L', .27, .96, .02, [0, -.25, 1], [-1, 0, 0], .83);
        const stick = R.toWorld(V(-.33, 1.0 + .03 * Math.abs(Math.sin((R.p.walk?.phase ?? 0) * Math.PI)), .2));
        hand(R, 'R', stick, R.vec(V(0, -.25, 1)), R.vec(V(1, 0, 0)), .85); setProp(W, 'staff', stick);
        [elder, commoner].forEach((P, i) => { stroll(P.p, aside[i], 1.0 + i * .7, 3.6 + i * .7, t, { stride: .5, from: i ? -H : 1.2, to: i ? -.5 : .5 }); idle(P, c, i + 4); watch(P, V(R.p.x, 1.4, R.p.z), t); });

        // 父子：站在門邊看著官長走近；孩子拉爸爸的袖子，爸爸蹲下來小聲說
        const turnBoy = sp(S.b1[0] - 1.4, S.b1[0] - .4, t), down = sp(S.b1[0] + .5, S.f1[0] + .5, t);
        const together = sp(S.f2[1] - .2, S.f2[1] + .9, t);
        const talk = t >= c2 && t < c5;
        const rx = V(t >= c2 && t < c5 ? 21 : R.p.x, 1.35, .72);
        const seeX = t < c5 ? 21 : Math.max(14, R.p.x), dadSee = face(...DAD, seeX, .72), boySee = face(...BOY, seeX, .72);
        stand(A, ...DAD, mix(mix(t < c2 ? seeDad : dadSee, face(...DAD, ...BOY) - .2, down), dadSee, together), c);
        stand(B, ...BOY, mix(mix(t < c2 ? seeBoy : boySee, face(...BOY, ...DAD) + .35, turnBoy), boySee, together), c, 1);
        if (talk && together < .5) A.p.yaw = face(...DAD, ...BOY) - .25;
        A.p.kneel = down; A.p.crouch = .1 * down; A.p.bend = .03 * down; A.p.lean = .02 * down;
        const tug = sp(S.b1[0] - .8, S.b1[0] - .2, t) * (1 - sp(S.b1[1], S.b1[1] + .5, t));
        if (tug > 0) {
          const pull = .022 * Math.max(0, Math.sin((t - S.b1[0]) * 6));
          hand(B, 'R', A.toWorld(V(.26, .82, .1)).add(V(pull, -pull, -pull)), A.toWorld(V(0, .82, .1)).sub(B.toWorld(V(0, .82, 0))).normalize(), V(0, -1, 0), .7); B.p.hands.R.mix = tug;
        }
        // 父子說話時背後只留遠遠的長老；官長和羊在畫面外遠處等
        if (talk) { R.root.visible = G.root.visible = commoner.root.visible = false; W.prop('staff').visible = false; Object.assign(elder.p, { x: 20.5, z: -7, yaw: .2, walk: null }); }
        A.p.look = [0, 0]; B.p.look = [0, 0];
        watch(A, t < c2 || together > .5 ? rx : B.toWorld(V(0, 1.3, 0)), t);
        watch(B, turnBoy < .5 || together > .5 ? rx : A.toWorld(V(0, mix(1.55, 1.2, down), .1)), t);
        A.p.look[0] -= .2 * down * (1 - together); A.p.look[1] += -.45 * down + .07 * nods(t, S.f1) + .16 * nods(t, [S.f2[0], S.f2[0] + 1.3]);
        B.p.look[1] += .06 * nods(t, S.b1) + .06 * nods(t, S.b2);
        // 「不知道也算嗎？」：抬頭想一下
        const think = sp(S.b2[1] - .3, S.b2[1] + .3, t) * (1 - sp(S.f2[0] + .2, S.f2[0] + .9, t));
        B.p.tilt = .12 * think; B.p.look[1] -= .1 * think;
      },
      late(t, c, W) { if (W.ruler.root.visible) W.lead(c, W.goat, W.ruler); },
      shots: [
        shot(0, c1, [[24.8, 2.5, 6.6], [18.8, .8, 1.3], 40], [[23.6, 2.25, 6.0], [18.4, .85, 1.3], 39], [[30.5, 4.2, 5.2], [18.4, .6, 1.7], 46], [[29.0, 3.8, 4.8], [18.0, .65, 1.7], 45]),
        shot(c1, c2, [[18.4, 1.45, 3.0], [21.6, 1.0, .95], 38], [[18.2, 1.45, 2.95], [21.1, 1.0, .95], 38], [[18.0, 1.6, 2.5], [21.7, .95, 1.0], 46], [[17.8, 1.6, 2.45], [21.2, .95, 1.0], 46]),
        // 側面兩人：孩子拉袖子發問
        shot(c2, cf, ...spin([[17.0, 1.35, 5.7], [15.65, .98, 3.0], 31], [[16.9, 1.32, 5.5], [15.65, .96, 3.0], 30], [[17.5, 1.55, 6.6], [15.65, .92, 3.0], 39], [[17.35, 1.5, 6.4], [15.65, .9, 3.0], 38])),
        // 爸爸的臉（從孩子那一邊看過去，鏡頭降到他眼睛的高度）
        shot(cf, c3, ...spin([[18.35, 1.14, 3.75], [15.66, 1.0, 3.02], 30], [[18.0, 1.12, 3.68], [15.62, 1.0, 3.02], 29], [[19.2, 1.25, 4.0], [15.65, .95, 3.02], 38], [[18.8, 1.22, 3.92], [15.62, .95, 3.02], 37])),
        // 孩子的臉（從爸爸肩後）
        shot(c3, c4, ...spin([[15.3, 1.42, 5.55], [15.78, 1.0, 2.95], 29], [[15.35, 1.38, 5.35], [15.8, 1.01, 2.95], 28], [[15.2, 1.6, 6.5], [15.72, .95, 2.95], 37], [[15.25, 1.55, 6.3], [15.74, .95, 2.95], 36])),
        shot(c4, c5, ...spin([[18.05, 1.12, 3.7], [15.62, 1.0, 3.02], 29], [[17.85, 1.11, 3.65], [15.62, 1.0, 3.02], 29], [[18.8, 1.22, 3.92], [15.62, .95, 3.02], 37], [[18.6, 1.2, 3.86], [15.62, .95, 3.02], 37])),
        // 門裡面看出去：官長牽羊走進來，父子在門邊看著
        shot(c5, len, [[9.3, 1.75, 1.3], [15, .95, 2.0], 36], [[8.9, 1.85, 1.2], [14.4, .92, 1.9], 36], [[5.6, 2.2, .1], [14.4, .8, 1.75], 42], [[5.2, 2.3, 0], [13.8, .8, 1.75], 42]),
      ],
    };
  },
};
