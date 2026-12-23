// 挑牛：天剛亮，院子東邊的營地。爸爸一頭一頭地看，牽出一頭；孩子問兩句。
import { V, cues, sp, mix, during, nods, route, stroll, graze, gaze, H } from '../../../film/kit.js';
const X = 25;   // 營地這一帶的中心
const HERD = [[X - 2.6, -2.7, .5], [X + .5, -3.4, -.35], [X + 3.0, -2.5, -.9]], BULL = [X - .7, -1.5];
const walk1 = route([X + 4.6, 1.0], [X + 3.0, .15], [X + 1.3, .0], [X + .3, .6]);          // 沿著牛走過去
export default {
  id: 'a', name: '挑牛', light: 'dawn', bed: { fire: .02, wind: .26 },
  build(D) {
    const q = cues(D, 1.4); q.say('a1', 1.3); q.say('a2', 2.8); q.say('b1', .6); q.say('f1', 1.1); q.say('b3', .9); q.say('f3', 2.2); const S = q.S, len = q.t, out = [S.a2[1] + .7, S.a2[1] + 3.0], cross = [S.a2[1] - 1.0, S.a2[1] + .9];
    return { S, stops: q.stops, len, shade: [X, -.5],
      act(t, c, W) {
        const { dad, boy, bull, herd } = W; W.show(dad, boy, bull, ...herd); W.world.altar({ fire: .5, smoke: .6 });
        const home = W.prop('home'); home.position.set(X + 5.2, 0, -5.9); home.rotation.y = -.42; const tr = W.prop('trough'); tr.position.set(X - 3.9, 0, -.7); tr.rotation.y = 1.35; const he = W.prop('hearth'); he.position.set(X + 4.6, 0, -2.2);
        herd.forEach((b, i) => { const [x, z, y] = HERD[i]; b.put(x, z, y); b.turn = .10 * Math.sin(c * .33 + i * 2); b.nod = .25 * Math.max(0, Math.sin(c * .21 + i * 1.9)); b.pose(c + i * 7); });
        // 選中的那頭：先站在牛群裡，再被牽出來兩步
        const r = route([BULL[0], BULL[1]], [BULL[0] - .15, BULL[1] + .75], [BULL[0] - .2, BULL[1] + 1.35]); graze(bull, r, ...out, t, { from: .1, to: .15 }); bull.level(c, 1.24 + .01 * Math.sin(c * 1.1), 1);
        // 爸爸：邊走邊看，停在牛旁邊
        const k = sp(...cross, t); stroll(dad.p, walk1, .2, S.a2[1] - 1.0, t, { from: -1.9, to: -2.4, stride: .54 }); dad.p.breath = Math.sin(c * 1.5);
        if (k > 0) { dad.p.x = mix(dad.p.x, BULL[0] - 1.05, k); dad.p.z = mix(dad.p.z, BULL[1] + 2.75 , k) + .35 * Math.sin(k * Math.PI); dad.p.yaw = mix(dad.p.yaw, 1.25, k); if (k < 1) dad.p.walk = { phase: -k * 4, stride: .5, amt: Math.sin(k * Math.PI) }; }
        const eye = V(X + 3 - 3.6 * sp(1, S.a2[1] - 1, t), 1.0, -2.6), g = gaze(dad, eye), boyAt = V(boy.p.x, 1.0, boy.p.z);
        boy.p.x = mix(X + 3.1, X + .75, sp(S.a2[0] + .6, S.a2[1] + .8, t)); boy.p.z = mix(1.3, 2.1, sp(S.a2[0] + .6, S.a2[1] + .8, t)); const bk = sp(S.a2[0] + .6, S.a2[1] + .8, t); boy.p.yaw = mix(-2.35, -2.3, bk); boy.p.walk = bk > 0 && bk < 1 ? { phase: bk * 4, stride: .40, amt: Math.sin(bk * Math.PI) } : null;
        boy.p.breath = Math.sin(c * 1.9 + 1); const toBoy = sp(S.b1[0] - .2, S.b1[0] + .7, t), gb = gaze(dad, V(X + .75, .95, 2.1)); dad.p.look = [mix(g[0], gb[0], toBoy), mix(g[1], gb[1], toBoy) + .05 * nods(t, S.f1) + .05 * nods(t, S.f3)]; dad.p.twist = dad.p.look[0] * .25;
        // 走過牛群時伸手摸一下牛背
        const pat = during(S.a2[0] + .6, S.a2[1] - .8, t, .8, .8); if (pat > 0) { dad.p.hands.R = { at: dad.toWorld(V(-.30, 1.12 + .03 * Math.sin(c * 2), .42)), f: dad.vec(V(-.15, .05, 1)), n: V(0, -1, 0), pole: dad.vec(V(-.8, -.4, -.4)), mix: pat }; dad.p.curl.R = .16; }
        if (k > .15) { dad.p.hands.L = { at: dad.toWorld(V(.30, 1.0, .22)), f: dad.vec(V(.1, -.2, 1)), n: dad.vec(V(-1, -.1, -.1)), pole: dad.vec(V(.8, -.5, -.7)), mix: sp(.15, .5, k) }; dad.p.curl.L = .82; }
        // 最後一句：手放在孩子肩上
        const at = V(0, 1.45, 0).add(V(dad.p.x, 0, dad.p.z)), gd = gaze(boy, at); boy.p.look = [mix(-.15, gd[0], toBoy), mix(.0, Math.max(-.45, gd[1]), toBoy) + .05 * nods(t, S.b1) + .05 * nods(t, S.b3)]; boy.p.tilt = .05 + .06 * toBoy * Math.sin(c * .6);
        const pt = during(S.b1[0] - .1, S.f1[0] + 1.6, t); if (pt > 0) { const to = bull.top(), d = to.clone().sub(boy.toWorld(V(-.12, .85, 0))).normalize(); boy.p.hands.R = { at: boy.toWorld(V(-.12, .85, 0)).addScaledVector(d, .30), f: d, n: V(0, -1, 0), pole: boy.vec(V(-.8, -.7, -.3)), mix: pt }; boy.p.curl.R = [.02, .75, .85, .85, .6]; }
        this.k = k;
      },
      late(t, c, W) { if (this.k > .12) W.lead(c); },
      shots: [
        { t: [-9, S.a2[0] - .35], from: [[X + 8.4, 1.9, 4.6], [X - 2, 1.75, -2.2], 38], to: [[X + 7.4, 1.75, 4.0], [X - 2.2, 1.65, -2.2], 38], focus: 'dad', tall: { from: [[X + 8.2, 1.8, 5.4], [X + .6, 1.6, -2.4], 48], to: [[X + 7.2, 1.7, 4.8], [X + .4, 1.5, -2.4], 48] } },
        { t: [S.a2[0] - .35, S.a2[1] - .3], from: [[X + 2.2, 1.45, 3.0], [X + 1.6, 1.15, -1.8], 38], to: [[X - 1.2, 1.4, 2.7], [X - .1, 1.15, -1.8], 38], focus: 'dad', tall: { from: [[X + 2.2, 1.5, 3.9], [X + 1.7, 1.1, -1.8], 48], to: [[X - 1.0, 1.45, 3.7], [X + .0, 1.1, -1.8], 48] } },
        { t: [S.a2[1] - .3, S.b1[0] - .3], from: [[X + .2, 1.5, 5.9], [X - .55, 1.0, .2], 36], to: [[X - .1, 1.5, 5.6], [X - .55, 1.0, .5], 36], focus: 'top' },
        { t: [S.b1[0] - .3, S.f1[0] - .2], from: [[X - 1.5, 1.05, 3.6], [X + .35, .92, 1.75], 34], to: [[X - 1.42, 1.05, 3.5], [X + .35, .92, 1.75], 34], focus: 'boy', tall: { from: [[X - 1.7, 1.15, 4.0], [X + .42, .98, 1.75], 47], to: [[X - 1.6, 1.15, 3.9], [X + .42, .98, 1.75], 47] } },
        { t: [S.f1[0] - .2, S.b3[0] - .25], from: [[X + 1.3, 1.10, 3.5], [X - 1.2, 1.22, 1.0], 36], to: [[X + 1.2, 1.10, 3.4], [X - 1.2, 1.22, 1.0], 36], focus: 'dad' },
        { t: [S.b3[0] - .25, S.f3[0] - .3], from: [[X - 1.0, 1.0, 3.3], [X + .5, .95, 1.9], 30], focus: 'boy', tall: { from: [[X - 1.1, 1.05, 3.6], [X + .62, .97, 1.95], 42] } },
        { t: [S.f3[0] - .3, 99], from: [[X + 1.7, 1.45, 5.4], [X - .8, 1.15, .7], 36], to: [[X + 2.4, 1.9, 6.8], [X - 1.4, 1.4, 0], 36], focus: 'dad' },
      ] };
  },
};
