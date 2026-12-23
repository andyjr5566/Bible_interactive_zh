import { V, cues, sp, mix, clamp, route, stroll, gaze, nods, H } from '../../../film/kit.js';
import { pinch, fingertip, closeThumb } from './a.js';

const path = route([11.2, -.35], [7.9, -.35], [3.83, -.35]);
const childPath = route([11, .55], [7.7, .65], [3.75, .55]);
const resinNames = ['tear', 'tearb', 'tearc'];
export const bowlAt = V(3.34, 1.01, -.35);
export const lastView = [[2.15, 1.60, 2.75], [3.42, 1.04, -.13], 43];
export const lastTall = [[2.40, 1.7, 3.35], [3.42, 1.04, -.13], 54];

export function hand(p, n, at, f, normal, curl, spread = 0) {
  p.p.hands[n] = { at, f: V(...f).normalize(), n: V(...normal).normalize(), pole: p.vec(V(n === 'L' ? .8 : -.8, -.65, -.4)) };
  p.p.curl[n] = curl;
  p.p.spread[n] = spread;
}

// The wrist is the origin of the rig; use the centre of the actual palm for the flour.
export function palm(p, n, height = .017) {
  const wrist = p.at('hand' + n), knuckles = p.at('f1a' + n).add(p.at('f2a' + n)).multiplyScalar(.5);
  const normal = p.palmDir(n);
  return wrist.lerp(knuckles, .64).addScaledVector(normal, height);
}

// 手心（不是手腕）放到 at。
export function palmAt(p, n, at, f, normal, curl, spread = 0) {
  const ff = f.clone().normalize(), nn = normal.clone().addScaledVector(ff, -normal.dot(ff)).normalize();
  hand(p, n, at.clone().addScaledVector(ff, -.062 * p.k).addScaledVector(nn, -.012), ff.toArray(), nn.toArray(), curl, spread);
}

export function family(W, { walk = 6, t = 99, offer = 1, question = 0, reply = 0 } = {}) {
  const { dad, boy } = W;
  W.show(dad, boy);
  stroll(dad.p, path, .1, walk, t, { to: -H, stride: .58 });
  stroll(boy.p, childPath, .1, walk, t, { to: -2.05, stride: .40 });
  dad.p.bend = .045;
  const at = dad.toWorld(V(0, 1.01, mix(.37, .49, offer)));
  // Both hands support the bowl below its rim.
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    hand(dad, n, at.clone().add(dad.vec(V(s, 0, 0)).multiplyScalar(.172)).add(dad.vec(V(0, 0, -1)).multiplyScalar(.10)).add(V(0, .012, 0)),
      dad.vec(V(-s * .18, .03, 1)).toArray(), dad.vec(V(-s * .42, .90, 0)).toArray(), [.35, .35, .35, .35, .05]);
  }
  dad.p.look = gaze(dad, at.clone().add(V(0, .12, 0)));
  dad.p.look[0] = mix(dad.p.look[0], -.92, reply);
  dad.p.look[1] = mix(.40, .64, reply);
  boy.p.look = gaze(boy, at.clone().add(V(0, .12, 0)));
  boy.p.look[0] = mix(boy.p.look[0], -1.0, question);
  boy.p.look[1] = mix(boy.p.look[1], -.48, question);
  boy.p.lean = .12 * question;
  boy.p.stance = { L: [.014, .035 * question], R: [-.014, .035 * question] };
  return at;
}

// 捧著一把麵：手肘貼著身體，手在胸前。[手腕, 指尖方向]，都是祭司自己的座標
export const HOLD = { R: [V(-.12, 1.17, .30), V(.34, .06, .94)], L: [V(.13, 1.08, .25), V(-.62, .06, .78)] };
export function priestHold(W) {
  const p = W.priest; W.show(p);
  Object.assign(p.p, { x: 2.75, z: -.35, yaw: H, bend: .07, look: [0, .40] });
  hand(p, 'R', p.toWorld(HOLD.R[0].clone()), p.vec(HOLD.R[1].clone()).toArray(), [0, 1, 0], .60);
  hand(p, 'L', p.toWorld(HOLD.L[0].clone()), p.vec(HOLD.L[1].clone()).toArray(), p.vec(V(-.6, .8, 0)).toArray(), .40);
}

export function flourInPalm(W, picked = 6, size = 1) {
  const p = W.priest, base = palm(p, 'R'), h = W.prop('handful');
  h.position.copy(base); h.scale.setScalar(size);
  h.quaternion.setFromUnitVectors(V(0, 1, 0), p.palmDir('R'));
  for (let j = 6 - picked; j < 6; j++) {
    const r = W.prop(resinNames[j % 3], j);
    const a = j * Math.PI / 3;
    r.visible = true;
    r.position.copy(base).add(V(.025 * Math.cos(a), .039, .017 * Math.sin(a)));
  }
  return base;
}

function shot(t, from, to, tallFrom, tallTo, focus, ap = .55) {
  return { t, from, to, focus, ap, tall: { from: tallFrom, to: tallTo } };
}

export default {
  id: 'd', name: '取出一把', light: 'morning', bed: { fire: .07 },
  build(D) {
    const q = cues(D, .8); q.say('n5', 3.13); q.say('v3', 6.60); q.say('b3', .7); q.say('f4', 1.5);
    const S = q.S, len = q.t, scoop = S.v3[0], pick = scoop + 4.0, finish = pick + 6 * 1.03;
    const close = [[3.34, 2.08, .38], [3.30, 1.24, -.33], 32];
    const closeM = [[3.48, 2.12, .65], [3.30, 1.25, -.33], 45];
    const GROUP = [[5, 4, 3], [2, 1, 0]], pass = (t) => { const q = (t - pick) / 3.09; return q < 0 || q >= 2 ? { i: -1, u: 0 } : { i: Math.floor(q), u: q % 1 }; };
    const spot = [], center = (bowl, g) => { for (const j of g) spot[j] = bowl.tear(j); return g.reduce((a, j) => a.add(spot[j]), V()).multiplyScalar(1 / g.length); };
    return { S, spot, stops: q.stops, len, shade: [3.4, -.3],
      sfx: [{ at: 1.3, n: 'steps', v: .23 }, { at: 5.3, n: 'steps', v: .20 }, { at: scoop + 1.7, n: 'cloth', v: .23 }],
      act(t, c, W) {
        const offer = sp(5.8, 7.8, t), ask = sp(S.b3[0] - .25, S.b3[0] + .4, t) * (1 - sp(S.f4[1], len - .35, t));
        const at = family(W, { t, walk: 5.8, offer, question: ask, reply: ask * sp(S.f4[0] - .2, S.f4[0] + .5, t) });
        W.world.altar({ fire: .48, smoke: .40 });
        W.show(W.priest); Object.assign(W.priest.p, { x: 2.75, z: -.35, yaw: H });
        const p = W.priest, down = sp(scoop - .3, scoop + 1.35, t), grab = sp(scoop + 1.35, scoop + 2.15, t), lift = sp(scoop + 2.2, scoop + 3.8, t);
        const { i, u } = pass(t), group = i < 0 ? [] : GROUP[i], removed = i < 0 ? (t >= finish ? 6 : 0) : i * 3 + (u >= .30 ? 3 : 0);
        const bowl = W.bowl({ at, yaw: Math.PI, dent: lift > .10, tears: 6 - removed });
        p.p.look = gaze(p, at.clone().add(V(0, .13, 0)));
        p.p.bend = .07 + .10 * down * (1 - lift);
        p.p.look[1] += .07 * nods(t, [6.5, 7.7]);
        // 右手：手心朝下伸進麵裡，抓住，收回胸前才翻過來。
        const inFlour = at.clone().add(V(-.045, .125, .015)), held = p.toWorld(HOLD.R[0].clone()).addScaledVector(p.vec(HOLD.R[1].clone()), .062).add(V(0, .012, 0));
        const point = V(3.17, 1.27, -.20).lerp(inFlour, down).lerp(held, lift); point.y += .10 * Math.sin(Math.PI * lift);
        const turned = sp(.30, .85, lift), f = V(.80, -.55, -.20).lerp(V(.70, -.68, -.16), down).lerp(p.vec(HOLD.R[1].clone()), turned);
        const n = V(-.55, -.80, 0).lerp(V(-.30, .10, -.85), sp(0, .5, turned)).lerp(V(0, 1, 0), sp(.4, 1, turned));
        palmAt(p, 'R', point, f, n, mix(.12, .84, grab) - .24 * turned, .6 * down * (1 - grab));
        p.p.hands.R.mix = sp(scoop - 1.3, scoop - .2, t);
        // 左手：分兩次把乳香攏在指尖，放到右手的麵上。
        hand(p, 'L', p.toWorld(HOLD.L[0].clone()), p.vec(HOLD.L[1].clone()).toArray(), p.vec(V(-.6, .8, 0)).toArray(), .40);
        p.p.hands.L.mix = sp(pick - 1.2, pick - .1, t);
        if (i >= 0) {
          const from = center(bowl, group).add(V(-.03 + .06 * sp(.20, .34, u), .012, 0)), to = held.clone().add(V(.02, .085, 0));
          const go = sp(.36, .64, u), tip = from.lerp(to, go); tip.y += .09 * Math.sin(Math.PI * go) + .10 * (1 - sp(0, .20, u));
          pinch(p, 'L', tip, V(.86, -.50, .10).lerp(V(.42, -.42, .80), go), V(-.42, -.80, .42).lerp(V(-.55, -.80, .05), go), sp(0, .20, u) * (1 - sp(.78, 1, u)));
        }
        if (t >= finish) priestHold(W);
      },
      late(t, c, W) {
        const lift = sp(scoop + 2.2, scoop + 3.8, t), p = W.priest; if (lift <= .10) return;
        const { i, u } = pass(t), done = t >= finish ? 6 : i < 0 ? 0 : i * 3 + (u >= .76 ? 3 : 0);
        flourInPalm(W, done, sp(.45, .85, lift));
        if (i < 0 || u >= .76) return;
        closeThumb(p, 'L', sp(.24, .34, u) * (1 - sp(.68, .74, u)));
        if (u < .30) return;
        const base = palm(p, 'R'), tip = fingertip(p, 'L'), drop = sp(.68, .76, u);
        for (const [m, j] of GROUP[i].entries()) {
          const r = W.prop(resinNames[j % 3], j), a = j * Math.PI / 3, own = this.spot[j]; r.visible = true;
          r.position.copy(own ?? tip).lerp(tip.clone().add(V(.008 * Math.cos(m * 2.1), -.010, .008 * Math.sin(m * 2.1))), sp(.30, .36, u));
          r.position.lerp(base.clone().add(V(.025 * Math.cos(a), .039, .017 * Math.sin(a))), drop * drop);
        }
      },
      shots: [
        shot([0, 5.8], [[12.7, 3.1, 5.7], [5, 1.05, -.4], 39], [[8, 2.6, 5.3], [3.2, 1.1, -.35], 39], [[13.6, 2.7, 5.2], [8.9, 1.0, -.2], 54], [[7.9, 2.4, 5.6], [3.3, 1.1, -.35], 52], 'dad', .85),
        shot([5.8, scoop], [[3.45, 1.68, 2.95], [3.35, 1.15, -.35], 42], [[3.28, 1.72, 2.65], [3.37, 1.18, -.35], 42], lastTall, lastTall, [3.34, 1.2, -.35]),
        shot([scoop, pick], close, close, closeM, closeM, [3.29, 1.24, -.30], .16),
        shot([pick, S.b3[0] - .25], close, [[3.38, 2.04, .42], [3.31, 1.25, -.32], 32], closeM, closeM, [3.29, 1.28, -.30], .16),
        shot([S.b3[0] - .25, S.f4[0] - .25], [[2.12, 1.22, 2.35], [3.36, 1.06, .02], 40], [[2.18, 1.23, 2.38], [3.36, 1.07, .02], 40], [[2.05, 1.3, 2.30], [3.59, .99, .43], 47], [[2.12, 1.30, 2.32], [3.59, .99, .43], 47], 'boy'),
        shot([S.f4[0] - .25, len], lastView, lastView, lastTall, lastTall, [3.4, 1.19, -.32], .55),
      ],
    };
  },
};
