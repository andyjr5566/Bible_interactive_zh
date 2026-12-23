// 全燒：傍晚。煙直直往上；父子站在壇的東邊看著火，孩子抬頭問，爸爸低頭答。皮歸給祭司。
import { V, cues, sp, mix, nods, gaze, carry, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
/** 父子站著看火的位置（面向西）：下一段從這裡接下去 */
export const DAD = [5.60, -.25], BOY = [5.47, .25];
/** 祭司站在壇的南邊，皮疊好放在旁邊的草蓆上 */
export const PRIEST = [1.35, 2.75];
/** 祭司兩手捧著疊好的皮 */
export function holdHide(W, P, { y = 1.02, z = .37 } = {}) { const h = W.prop('hide'); carry(P, h, [0, y, z], { w: .19, palm: 'under', dy: .035 }); return h; }
/** 壇口到半空的煙補濃一點，煙柱才接得上火 */
export function smokeColumn(W, c, k = 1, top = 4.6) { W.spray('ash', (i, t, n) => { const l = ((i / n + t * .055) % 1 + 1) % 1, r = (a) => { const x = Math.sin(i * 91.7 + a * 47.3) * 9123.7; return x - Math.floor(x); }; return [(r(1) - .5) * .7 * (1 - l * .6) + Math.sin(t * .5 + i) * .05 - l * l * .35, 1.75 + l * top, (r(2) - .5) * .7 * (1 - l * .6), .26 + l * .55, Math.min(1, l * 6) * (1 - l) * 1.1 * k, r(3) * 6 + t * .12]; }, c); }
export default {
  id: 'i', name: '全燒', light: 'dusk', bed: { fire: .5, wind: .22 },
  build(D) {
    const q = cues(D, 1.8); q.say('s1', 1.2); q.say('s2', .7); q.wait(4.0, 'watch'); q.say('b6', .8); q.say('f6', .2); q.wait(3.6, 'hide'); const S = q.S, len = q.t;
    const cutHide = S.f6[1] - .25;
    return { S, stops: q.stops, len, shade: [3.2, .2], sfx: [{ at: .3, n: 'flare', v: .4 }, { at: S.s2[0] - .2, n: 'flare', v: .25 }],
      act(t, c, W) {
        const { dad, boy, priest, priest2 } = W; W.show(dad, boy, priest, priest2);
        const up = sp(0, S.s2[0] + 1.5, t); W.world.altar({ fire: 1.38 + .08 * Math.sin(c * .9), smoke: mix(2.2, 3.4, up), up: mix(.45, 1, up) });
        // 爸爸和孩子：並肩看火；抬頭看煙
        const D = dad.p, B = boy.p, ask = sp(S.b6[0] - .75, S.b6[0] + .15, t), ans = sp(S.b6[0] + .5, S.b6[1] + .35, t), back = sp(S.f6[1] + .2, S.f6[1] + 1.4, t), sky = sp(S.s2[0] - .5, S.s2[0] + 2, t) * (1 - sp(S.watch[0] + 1.8, S.watch[0] + 3.2, t));
        Object.assign(D, { x: DAD[0], z: DAD[1], yaw: -H + .16 * ans, breath: Math.sin(c * 1.5), bend: .04 + .05 * ans }); Object.assign(B, { x: BOY[0], z: BOY[1], yaw: -H - .30 * ask, breath: Math.sin(c * 1.9 + 1), tilt: .04 });
        const gd = gaze(dad, V(BOY[0], .98, BOY[1])), gb = gaze(boy, V(DAD[0], 1.55, DAD[1]));
        D.look = [mix(.02 * Math.sin(c * .4), gd[0], ans), mix(.02 - .20 * sky, gd[1], ans) + .05 * nods(t, S.f6)]; D.twist = .16 * ans;
        B.look = [mix(.04 * Math.sin(c * .5), gb[0], ask), mix(-.06 - .26 * sky, Math.max(-.5, gb[1]), ask) + .05 * nods(t, S.b6)]; B.twist = -.22 * ask; B.tilt += .05 * ask;
        // 爸爸的左手搭在孩子肩上
        D.hands.L = { at: V(BOY[0] + .135, .872 + .003 * Math.sin(c * 1.9 + 1), BOY[1] - .165), f: V(-.10, -.02, 1).normalize(), n: V(-1, -.15, -.1).normalize(), pole: dad.vec(V(.9, -.4, -.5)) }; D.curl.L = [.22, .24, .26, .28, .2];
        // 祭司
        const near = t > S.watch[0] + 1.0; priestWaits(W, c, ...(near ? PRIEST : [-2.2, 3.8]), near ? -2.65 : 2.9); const P = priest.p;
        Object.assign(priest2.p, { x: -1.0, z: -2.75, yaw: .32, breath: Math.sin(c * 1.3), look: [0, -.08] }); for (const [n, s] of [['L', .06], ['R', -.06]]) { priest2.p.hands[n] = { at: priest2.toWorld(V(s, 1.045 + (s > 0 ? .02 : 0), .20)), f: priest2.vec(V(-Math.sign(s), .15, .25)), n: priest2.vec(V(0, 0, -1)), pole: priest2.vec(V(Math.sign(s), -.8, -.2)) }; priest2.p.curl[n] = .28; }
        if (near) { const mat = W.prop('mat'); mat.position.set(PRIEST[0] + .75, 0, PRIEST[1] + .35); mat.rotation.y = .12; mat.scale.set(.55, 1, .7); }
        if (near && t < cutHide) { const h = W.prop('hide'); h.position.set(PRIEST[0] + .75, .035, PRIEST[1] + .35); h.rotation.y = .12; }
        if (t >= cutHide) { const e = sp(cutHide + 1.0, cutHide + 2.4, t); P.yaw = mix(-.05, .35, e); P.look = [mix(-.05, .75, e), mix(.42, .06, e)]; P.bend = .03; holdHide(W, priest); }
        smokeColumn(W, c, up);
      },
      shots: [
        { t: [-9, S.s2[0] - .35], from: [[4.5, .40, 3.3], [-.9, 1.75, .75], 40], to: [[4.1, .40, 3.05], [-.9, 1.95, .75], 40], focus: [0, 1.6, 0], ap: .5, tall: { from: [[4.6, .40, 3.6], [0, 2.3, .1], 54], to: [[4.2, .40, 3.3], [0, 2.6, .1], 54] } },
        { t: [S.s2[0] - .35, S.watch[0] + 1.0], from: [[3.6, .7, 2.9], [-.1, 1.8, .1], 40], to: [[4.6, .8, 3.7], [-.4, 5.0, 0], 54], focus: [0, 2.2, 0], ap: .4, tall: { from: [[3.9, .7, 3.1], [0, 2.0, 0], 52], to: [[4.8, .8, 3.8], [-.1, 5.4, 0], 62] } },
        { t: [S.watch[0] + 1.0, S.b6[0] - .55], from: [[-3.2, 2.6, 2.75], [2.6, 1.2, .3], 36], to: [[-2.9, 2.5, 2.65], [2.6, 1.2, .25], 34], focus: 'dad', ap: .8, tall: { from: [[-3.4, 2.75, 3.0], [3.2, 1.3, .1], 46], to: [[-3.1, 2.65, 2.9], [3.2, 1.3, .05], 44] } },
        { t: [S.b6[0] - .55, S.f6[0] - .25], from: [[3.0, 1.0, -.55], [5.5, 1.10, .04], 38], to: [[3.12, 1.0, -.50], [5.5, 1.10, .04], 38], focus: 'boy', tall: { from: [[2.7, 1.0, -.5], [5.5, 1.10, 0], 48], to: [[2.85, 1.0, -.45], [5.5, 1.10, 0], 48] } },
        { t: [S.f6[0] - .25, cutHide], from: [[3.75, 1.0, 1.05], [5.55, 1.27, -.05], 38], to: [[3.85, 1.02, 1.0], [5.55, 1.27, -.05], 38], focus: 'dad', tall: { from: [[3.0, 1.0, 1.1], [5.55, 1.15, 0], 47], to: [[3.12, 1.02, 1.05], [5.55, 1.15, 0], 47] } },
        { t: [cutHide, 99], from: [[.1, 1.2, 6.1], [.50, 1.32, 1.6], 34], to: [[.2, 1.25, 5.85], [.55, 1.34, 1.6], 34], focus: 'priest', tall: { from: [[.2, 1.2, 6.7], [1.22, 1.25, 1.8], 46], to: [[.35, 1.25, 6.4], [1.25, 1.27, 1.8], 46] } },
      ] };
  },
};
