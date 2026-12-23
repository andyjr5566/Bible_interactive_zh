// 按手：使用者看過同意的樣張。讀者點牛頭，爸爸才把手按上去。
import { V, cues, sp, mix, during, nods, clamp } from '../../../film/kit.js';
import { BX, rest, lead, priestWaits } from './b.js';
export default {
  id: 'c', name: '按手', light: 'morning', join: true,
  build(D) {
    const q = cues(D, .5); q.say('n2', .9); q.say('b2', .5); q.say('f2', .6); q.stop({ id: 'ask', kind: 'tap', g: 'g1', text: '點一下牛頭，幫爸爸把手按上去', spots: [{ label: '把手按在牛頭上', at: (W) => W.bull.top() }] }); q.wait(3.0, 'press'); q.say('n3', 1.1); q.say('n4', 1.0); q.say('n5', .7); q.say('n6', 1.4); const S = q.S, X = BX;
    return { S, stops: q.stops, len: q.t, shade: [4.2, 0], sfx: [{ at: S.press[0] + 1.35, n: 'pat', v: .5 }],
      act(t, c, W) {
        const { dad, boy, bull } = W, D = dad.p, B = boy.p; W.show(dad, boy, bull); rest(t, c, W); priestWaits(W, c); W.world.altar({ fire: .7 });
        const p0 = S.press[0], press = sp(p0 + .1, p0 + 1.5, t), weight = sp(p0 + 1.35, p0 + 2.6, t), look = during(S.b2[0] - .4, S.f2[1] - .2, t, 1, 1);
        bull.turn = .05 * Math.sin(c * .5) * (1 - press); bull.level(c, 1.22 - .035 * weight + .006 * Math.sin(c * 1.3), 1);
        D.bend = .05 + .13 * weight + .05 * press; D.lean = .05 * weight; const toBoy = look; D.look = [mix(mix(0, -.95, toBoy), .06, press), mix(mix(.12, .42, toBoy), .52, sp(S.f2[1] - .4, S.f2[1] + .6, t)) + .05 * nods(t, S.f2)]; D.twist = -.22 * toBoy; D.tilt = .05 * toBoy + .015 * Math.sin(c * .7);
        if (press > 0) {   // 右手：抬起來，慢慢放到牛頭上，再把重量壓上去
          const head = bull.top(), hover = sp(p0 + .1, p0 + .95, t), down = sp(p0 + .85, p0 + 1.5, t), up = bull.crown(), x = head.x - .055, z = head.z, y0 = Math.max(up(x, z - .10), up(x, z - .02) - .02), y1 = up(x + .01, z + .07);
          const at = V(x, Math.max(y0, y1 - .02) + .030 - .005 * weight + .19 * (1 - down), z - .105), f = V(.05, Math.max(-.075, y1 + .014 - at.y + .19 * (1 - down)) + .02 * (1 - down), .19).normalize(), n = V(0, -1, f.y / f.z).normalize();
          D.hands.R = { at, f, n, pole: dad.vec(V(-.8, -.35, -.5)), mix: hover }; D.curl.R = [.16, .10, .12, .18, .15].map((x) => mix(.35, x + .10 * (1 - down), hover)); D.spread.R = hover * 1.2;
        }
        const up = sp(S.b2[0] - .5, S.b2[0] + .3, t) * (1 - sp(p0 + .3, p0 + 1.3, t)); B.look = [mix(mix(-.05, .55, up), .15, press), mix(-.05, -.42, up) - .10 * press + .05 * nods(t, S.b2)]; B.tilt = .10 * up * Math.sin(c * .6 + 1) + .05; B.bend = .02 - .05 * up; B.twist = .12 * up;
        const hug = sp(p0 + 1.2, p0 + 2.4, t); if (hug > 0) for (const [n, x] of [['L', .05], ['R', -.05]]) { B.hands[n] = { at: boy.toWorld(V(x, .70, .175)), f: boy.vec(V(-Math.sign(x) * .8, .35, .35)), n: boy.vec(V(-Math.sign(x) * .1, -.2, -1)), pole: boy.vec(V(Math.sign(x), -.7, -.2)), mix: hug }; B.curl[n] = .45; }
      },
      late(t, c, W) { W.lead(c); },
      shots: [
        { t: [-9, S.b2[0] - .5], from: [[X - 3.4, 1.15, 4.2], [X - .9, 1.05, -.35], 32], to: [[X - 2.9, 1.20, 4.3], [X - .9, 1.05, -.35], 32], focus: 'dad', ap: 1.25, tall: { from: [[X - 3.0, 1.2, 5.2], [X - 1.38, .95, -.35], 46], to: [[X - 2.6, 1.25, 5.4], [X - 1.38, .95, -.35], 46] } },
        { t: [S.b2[0] - .5, S.f2[0] - .15], from: [[X - 2.75, .95, 1.45], [X - 1.98, 1.00, -.55], 32], to: [[X - 2.68, .95, 1.32], [X - 1.98, 1.00, -.55], 32], focus: 'boy', tall: { from: [[X - 2.9, 1.0, 2.35], [X - 1.95, .98, -.55], 47], to: [[X - 2.85, 1.0, 2.2], [X - 1.95, .98, -.55], 47] } },
        { t: [S.f2[0] - .15, S.f2[1] - .1], from: [[X - 2.75, .92, .95], [X - 1.32, 1.36, -.60], 34], to: [[X - 2.68, .95, 1.0], [X - 1.32, 1.36, -.60], 34], focus: 'dad', tall: { from: [[X - 2.75, .95, 1.35], [X - 1.32, 1.22, -.60], 46], to: [[X - 2.68, .98, 1.35], [X - 1.32, 1.22, -.60], 46] } },
        { t: [S.f2[1] - .1, S.press[0] + .35], from: [[X - 1.95, 1.28, 2.75], [X - 1.55, 1.08, -.4], 34], to: [[X - 1.85, 1.28, 2.55], [X - 1.50, 1.10, -.4], 34], focus: 'top', ap: 1.2, tall: { from: [[X - 2.1, 1.35, 3.6], [X - 1.72, .98, -.4], 48], to: [[X - 2.0, 1.35, 3.45], [X - 1.70, .98, -.4], 48] } },
        { t: [S.press[0] + .35, S.n3[0] - .25], from: [[X - 2.42, 1.44, 1.05], [X - 1.38, 1.20, -.16], 36], to: [[X - 2.28, 1.41, .93], [X - 1.38, 1.19, -.16], 34], focus: 'top', ap: .6, tall: { from: [[X - 2.3, 1.5, 1.35], [X - 1.36, 1.10, -.18], 44], to: [[X - 2.2, 1.46, 1.25], [X - 1.36, 1.10, -.18], 42] } },
        { t: [S.n3[0] - .25, S.n4[0] - .3], from: [[X - .52, 1.98, 1.00], [X - 1.72, 1.10, -.28], 38], to: [[X - .40, 1.98, 1.14], [X - 1.80, 1.12, -.28], 38], focus: 'top', ap: .6, tall: { from: [[X - .55, 2.1, 1.45], [X - 1.55, 1.28, -.30], 50], to: [[X - .45, 2.1, 1.6], [X - 1.58, 1.30, -.30], 50] } },
        { t: [S.n4[0] - .3, S.n5[0] - .2], from: [[X - 2.75, 1.15, 1.75], [X - 1.50, 1.12, -.35], 36], to: [[X - 2.62, 1.18, 1.62], [X - 1.50, 1.12, -.35], 36], focus: 'top', ap: .9, tall: { from: [[X - 2.75, 1.2, 2.75], [X - 1.78, 1.02, -.4], 49], to: [[X - 2.65, 1.2, 2.6], [X - 1.78, 1.02, -.4], 49] } },
        { t: [S.n5[0] - .2, 99], from: [[X + 1.5, 1.45, 4.0], [X - 2.6, 1.35, -.9], 36], to: [[X + 2.6, 1.9, 5.2], [X - 3.2, 1.6, -1.0], 36], focus: 'dad', tall: { from: [[X + .6, 1.45, 4.6], [X - 1.7, 1.3, -.9], 48], to: [[X + 1.6, 1.9, 5.8], [X - 2.2, 1.6, -1.0], 48] } },
      ] };
  },
};
