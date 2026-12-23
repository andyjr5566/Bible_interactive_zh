// 羊群：同一個營地，天剛亮。綿羊和山羊都有；爸爸摸摸一隻公綿羊，牽出來；孩子伸手讓羊聞。
import { V, cues, sp, mix, during, nods, route, stroll, graze, gaze, H } from '../../../film/kit.js';
const X = 25, HERD = [[X - 2.0, -2.5, .7], [X + 2.3, -2.3, -.8], [X + .7, -3.2, .15], [X + 3.5, -1.0, -1.5]], RAM = [X + .15, -1.15];
const path = route([RAM[0], RAM[1]], [RAM[0] - .1, RAM[1] + .7], [RAM[0] - .15, RAM[1] + 1.25]), walk = route([X - 3.4, 1.5], [X - 2.0, .5], [X - .42, -.86]);
export default {
  id: 'l', name: '羊群', light: 'dawn', bed: { fire: .02, wind: .26 },
  build(D) {
    const q = cues(D, 1.6); q.say('r0', 1.5); q.say('r1', 1.7); q.say('b8', .8); q.say('f8', 2.0); const S = q.S, len = q.t, out = [S.r1[1] - 2.2, S.r1[1] + .3], come = [.2, S.r1[0] + 1.0];
    return { S, stops: q.stops, len, shade: [X, -.6], sfx: [{ at: come[0] + .6, n: 'steps', v: .2 }, { at: out[0], n: 'cloth', v: .25 }],
      act(t, c, W) {
        const { dad, boy, ram, flock } = W, P = dad.p, B = boy.p; W.show(dad, boy, ram, ...flock); W.world.altar({ fire: .5, smoke: .6 });
        const home = W.prop('home'); home.position.set(X + 5.2, 0, -5.9); home.rotation.y = -.42; const tr = W.prop('trough'); tr.position.set(X - 4.2, 0, -1.6); tr.rotation.y = 1.2; const he = W.prop('hearth'); he.position.set(X + 5.4, 0, -2.6);
        flock.forEach((b, i) => { const [x, z, y] = HERD[i]; b.put(x, z, y + .10 * Math.sin(c * .13 + i * 2)); b.turn = .32 * Math.sin(c * .37 + i * 2.2); b.nod = i % 2 ? .9 * sp(.1, .7, Math.sin(c * .26 + i * 1.7)) : .12 * Math.sin(c * .5 + i); b.pose(c + i * 5); });
        graze(ram, path, ...out, t, { from: .35, to: .75, turn: .8 }); const free = 1 - sp(out[0] - .4, out[0] + .6, t); ram.turn = .25 * Math.sin(c * .4) * free - .20 * sp(S.b8[0] - .4, S.b8[0] + .8, t); ram.nod = .08 * Math.sin(c * .9) + .22 * sp(S.b8[0] - .4, S.b8[0] + .8, t); ram.pose(c);
        stroll(P, walk, ...come, t, { from: 1.9, to: H - .1, stride: .54 }); P.breath = Math.sin(c * 1.5); const back = sp(...out, t); P.x = mix(P.x, RAM[0] - .95, back); P.z = mix(P.z, RAM[1] + 1.15, back); P.yaw = mix(P.yaw, 1.45, back); if (back > 0 && back < 1) P.walk = { phase: -back * 2.4, stride: .45, amt: Math.sin(back * Math.PI) };
        const pat = during(come[1] - .5, out[0] + .2, t, 1.0, .8), rub = Math.sin(t * 1.9), at = V(RAM[0] - .13 + .02 * rub, .845, RAM[1] + .02 + .13 * rub); P.bend = .05 + .34 * pat; P.lean = .10 * pat;
        if (pat > 0) { dad.p.hands.R = { at: at.clone().add(V(-.05, .02, 0)), f: V(.85, -.35, -.25).normalize(), n: V(-.2, -1, 0).normalize(), pole: dad.vec(V(-.8, -.3, -.5)), mix: pat }; P.curl.R = .10; }
        if (back > .1) { P.hands.L = { at: dad.toWorld(V(.27, .92, .22)), f: dad.vec(V(.1, -.3, 1)), n: dad.vec(V(-1, -.1, -.1)), pole: dad.vec(V(.8, -.5, -.7)), mix: sp(.1, .5, back) }; P.curl.L = .82; }
        // 孩子蹲在羊前面，伸手讓牠聞
        const go = sp(S.r1[1] - .6, S.b8[0] - .1, t), hi = sp(S.b8[0] - .5, S.b8[0] + .5, t); B.x = mix(X + 1.75, X + .74, go); B.z = mix(1.6, .98, go); B.yaw = mix(-2.5, -2.05, go); B.walk = go > 0 && go < 1 ? { phase: go * 2.4, stride: .38, amt: Math.sin(go * Math.PI) } : null; B.breath = Math.sin(c * 1.9 + 1); B.bend = .06 + .16 * hi;
        const nose = ram.vert(ram.pick[1], ram.pick[2]), sniff = V(nose.x + .13, .80 + .015 * Math.sin(c * 2.2), nose.z + .16); if (hi > 0) { const from = boy.toWorld(V(.12, .84, 0)), d = sniff.clone().sub(from); d.setLength(Math.min(.30, d.length())); B.hands.L = { at: from.add(d), f: d.clone().normalize(), n: V(0, 1, 0), pole: boy.vec(V(.7, -.8, -.3)), mix: hi }; B.curl.L = .10; }
        const gb = gaze(boy, V(P.x, 1.45, P.z)), gr = gaze(boy, V(nose.x, .85, nose.z)), up = during(S.b8[0], S.f8[1] + .6, t, .7, .8); B.look = [mix(gr[0], gb[0], up), mix(gr[1], Math.max(-.45, gb[1]), up) + .05 * nods(t, S.b8)];
        const gd = gaze(dad, V(RAM[0], .8, RAM[1])), g2 = gaze(dad, V(B.x, .95, B.z)), to = sp(S.b8[0], S.b8[0] + .8, t); P.look = [mix(gd[0], g2[0], to), mix(gd[1], g2[1], to) + .08 * nods(t, S.f8)]; P.twist = P.look[0] * .2; this.k = back;
      },
      late(t, c, W) { if (this.k > .12) W.lead(c, W.ram); },
      shots: [
        { t: [-9, S.r1[0] - .4], from: [[X - 4.6, 1.35, 4.4], [X + .6, .75, -1.6], 38], to: [[X - 3.5, 1.2, 3.9], [X + .5, .75, -1.5], 38], focus: () => V(X, .7, -1.2), tall: { from: [[X - 3.6, 1.5, 5.0], [X - .2, .8, -1.4], 48], to: [[X - 2.8, 1.35, 4.6], [X - .1, .8, -1.3], 48] } },
        { t: [S.r1[0] - .4, S.r1[1] - 2.4], from: [[X + 1.7, 1.0, 2.0], [X - .85, .98, -1.0], 38], to: [[X + 1.45, 1.0, 1.8], [X - .80, .98, -1.0], 38], focus: () => V(X + .1, .85, -.9), tall: { from: [[X + 1.5, 1.05, 1.9], [X - .1, .92, -1.0], 48], to: [[X + 1.3, 1.05, 1.7], [X - .05, .92, -1.0], 48] } },
        { t: [S.r1[1] - 2.4, S.b8[0] - .5], from: [[X + 1.2, 1.35, 5.2], [X + .1, .85, .0], 36], to: [[X + .9, 1.3, 4.8], [X + .1, .85, .2], 36], focus: () => V(X, .8, .1) },
        { t: [S.b8[0] - .5, S.f8[0] - .2], from: [[X - .9, .82, 2.75], [X + .55, .78, .75], 34], to: [[X - .82, .82, 2.65], [X + .55, .78, .75], 34], focus: 'boy', tall: { from: [[X - .9, .95, 3.3], [X + .50, .80, .8], 46] } },
        { t: [S.f8[0] - .2, 99], from: [[X - 2.3, 1.15, 3.7], [X + .02, .88, .4], 34], to: [[X - 2.9, 1.4, 4.7], [X + .1, .95, .2], 36], focus: 'dad', tall: { from: [[X - 2.0, 1.3, 4.3], [X + .05, .92, .4], 50], to: [[X - 2.5, 1.5, 5.2], [X + .1, 1.0, .2], 50] } },
      ] };
  },
};
