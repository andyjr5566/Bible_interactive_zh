// 回家：傍晚。祭司捧著皮點頭；父子轉身牽手往東走，孩子問、爸爸答，走回營地。
import { V, cues, sp, mix, clamp, nods, gaze, route, H } from '../../../film/kit.js';
import { DAD, BOY, holdHide, smokeColumn } from './i.js';
const PX = 3.65, PZ = -1.15;   // 祭司站的地方
const SPEED = .82, SIDE = .27;   // 走路每秒幾公尺；兩個人各離中線多遠
const YARD = route([(DAD[0] + BOY[0]) / 2, 0], [9, .1], [13.5, .2]), CAMP = route([21, 1.7], [25, 1.6], [28.2, .6], [30.6, -1.4], [31.5, -2.9]);
/** 起步放慢，之後等速 */
const gone = (t, soft = 1.1) => t <= 0 ? 0 : t < soft ? SPEED * t * t / (2 * soft) : SPEED * (t - soft / 2);
/** 兩個人的手握在同一點：爸爸的右手往下，孩子的左手往上 */
export function holdHands(W, k, c, phase = 0, walk = 1) {
  const { dad, boy } = W, a = dad.toWorld(V(-SIDE - .02, 0, .05)), b = boy.toWorld(V(SIDE + .02, 0, .05)), P = a.lerp(b, .5); P.y = .775 + .012 * Math.sin(phase * Math.PI) * walk;
  const fw = dad.vec(V(0, 0, 1)), side = dad.vec(V(-1, 0, 0)); P.addScaledVector(fw, .035 * Math.sin(phase * Math.PI * .5) * walk);   // side：從爸爸往孩子
  dad.p.hands.R = { at: P.clone().addScaledVector(side, -.035).add(V(0, .075, 0)), f: side.clone().multiplyScalar(.25).add(V(0, -1, 0)).addScaledVector(fw, .22).normalize(), n: side.clone().add(V(0, .2, 0)).normalize(), pole: dad.vec(V(-.5, -.2, -1)), mix: k }; dad.p.curl.R = mix(.35, .62, k);
  boy.p.hands.L = { at: P.clone().addScaledVector(side, .045).add(V(0, -.035, 0)), f: side.clone().multiplyScalar(-.45).add(V(0, .55, 0)).addScaledVector(fw, .6).normalize(), n: side.clone().multiplyScalar(-1).add(V(0, -.2, 0)).normalize(), pole: boy.vec(V(.6, -.8, -.6)), mix: k }; boy.p.curl.L = mix(.35, .5, k);
}
export default {
  id: 'j', name: '回家', light: 'dusk', bed: { fire: .16, wind: .3 },
  build(D) {
    const q = cues(D, .3); q.wait(4.9, 'bow'); q.say('j1', 1.3); q.say('b7', .8); q.say('f7', .1); q.wait(5.6, 'far'); const S = q.S, len = q.t;
    const turn = [2.7, 4.3], go = 4.35, out = S.j1[1] + .45;   // 轉身、起步、剪到院子外面
    /** 某一刻走在哪裡：[路, 走了幾公尺] */
    const where = (t) => t < out ? [YARD, gone(t - go)] : [CAMP, SPEED * (t - out)], mid = (t) => { const [r, d] = where(t); return r.at(d); };
    /** 跟著走的鏡頭：off 是離他們多遠，look 是看哪裡 */
    const follow = (t0, t1, off, look, fov, off2 = off) => { const f = (t, o) => { const [x, z] = mid(t); return [[x + o[0], o[1], z + o[2]], [x + look[0], look[1], z + look[2]], fov]; }; return { from: f(t0, off), to: f(t1, off2) }; };
    const cut1 = 5.7, f0 = S.f7[0] - .3, far = S.far[0] - .2, A = [cut1, out - .002], B = [out, f0], C = [f0, far];
    return { S, stops: q.stops, len, sfx: [{ at: turn[0] + .1, n: 'cloth', v: .3 }, { at: go + .4, n: 'steps', v: .35 }, { at: out + .2, n: 'steps', v: .35 }, { at: far, n: 'steps', v: .22 }],
      act(t, c, W) {
        const { dad, boy, priest } = W, D = dad.p, B = boy.p, P = priest.p; W.show(dad, boy); W.world.altar({ fire: 1.05, smoke: 2.6, up: 1 }); smokeColumn(W, c, .9);
        const outside = t >= out, [r, d] = where(t), [x, z, y] = r.at(d), w = sp(go - .1, go + .9, t), k = sp(...turn, t), s = SIDE;
        D.breath = Math.sin(c * 1.5); B.breath = Math.sin(c * 1.9 + 1);
        // 站著時的位置 → 走路時的位置（左邊是北）
        const place = (p, side, x0, z0, yaw0, stride) => { const e = sp(turn[0] + .3, go + .5, t), lx = x + Math.cos(y) * side, lz = z - Math.sin(y) * side; p.x = mix(x0 + d, lx, e); p.z = mix(z0, lz, e); p.yaw = k < 1 ? mix(yaw0, y + (yaw0 < -3 ? -Math.PI * 2 : 0), k) : y; const tw = Math.sin(k * Math.PI) * .45, m = Math.max(w, tw); p.walk = m > .004 ? { phase: d / stride + k * 2, stride, amt: m } : null; };
        place(D, s, DAD[0], DAD[1], -H, .56); place(B, -s, BOY[0], BOY[1], -H, .40); if (k < 1) B.yaw = mix(-H, -3 * H, k);
        // 祭司捧著皮，向父子點頭；父子也點頭
        const bow = (a, u = .9, o = .9) => sp(a, a + u, t) * (1 - sp(a + u + .15, a + u + .15 + o, t)), b0 = bow(.75), b1 = bow(1.35), b2 = bow(1.55, .7, .7);
        if (!outside) { W.show(priest); Object.assign(P, { x: PX, z: PZ, yaw: 1.17 + .25 * sp(go + .5, go + 3, t), breath: Math.sin(c * 1.4 + 2) }); P.bend = .03 + .30 * b0; P.look = [mix(0, -.12, sp(go, go + 2, t)), .06 + .25 * b0]; holdHide(W, priest, { y: 1.02 - .05 * b0, z: .37 + .10 * b0 }); }
        const toP = 1 - sp(turn[0] - .2, turn[0] + .5, t), gd = gaze(dad, V(PX, 1.5, PZ)), gb = gaze(boy, V(PX, 1.45, PZ));
        // 走路時的頭：孩子抬頭問，爸爸低頭答
        const ask = sp(S.b7[0] - .5, S.b7[0] + .4, t) * (1 - sp(S.f7[1] + .1, S.f7[1] + 1.4, t)), ans = sp(S.b7[0] + 1.0, S.f7[0] + .1, t) * (1 - sp(S.f7[1] + .1, S.f7[1] + 1.4, t)), hand = during2(t, turn[1] - .9, turn[1] - .1), ad = gaze(dad, V(B.x, .95, B.z)), ab = gaze(boy, V(D.x, 1.55, D.z)), look = Math.sin(clamp((t - turn[0] - .7) / 1.6) * Math.PI);
        D.look = [mix(gd[0] * toP * .8, ad[0], Math.max(ans, look * .7)), mix(.04 + .28 * b1, ad[1] * .9, Math.max(ans, look * .7)) + .05 * nods(t, S.f7)]; D.bend = .03 + .20 * b1 + .03 * ans; D.twist = D.look[0] * .22;
        B.look = [mix(gb[0] * toP * .8, ab[0], Math.max(ask, look * .7)), mix(-.06 + .22 * b2, Math.max(-.5, ab[1]), Math.max(ask, look * .7)) + .05 * nods(t, S.b7)]; B.bend = .02 + .16 * b2; B.twist = B.look[0] * .22; B.tilt = .04;
        // 開頭：爸爸的手還在孩子背上，轉身時放下
        const off = 1 - sp(turn[0] - .3, turn[0] + .5, t); if (off > 0) { D.hands.L = { at: V(BOY[0] + .135, .872, BOY[1] - .165), f: V(-.10, -.02, 1).normalize(), n: V(-1, -.15, -.1).normalize(), pole: dad.vec(V(.9, -.4, -.5)), mix: off }; D.curl.L = .26; }
        if (hand > 0) holdHands(W, hand, c, d / .56, w);
        // 院子外面：和「挑牛」同一個營地，牛群少了一頭
        if (outside) { const X = 25, home = W.prop('home'); home.position.set(X + 5.2, 0, -5.9); home.rotation.y = -.42; const he = W.prop('hearth'); he.position.set(X + 4.6, 0, -2.2); const tr = W.prop('trough'); tr.position.set(X - 3.9, 0, -.7); tr.rotation.y = 1.35; W.show(...W.herd); W.herd.forEach((b, i) => { const [bx, bz, by] = [[X - 2.6, -2.7, .5], [X + .5, -3.4, -.35], [X + 3.0, -2.5, -.9]][i]; b.put(bx, bz, by); b.turn = .10 * Math.sin(c * .33 + i * 2); b.nod = .25 * Math.max(0, Math.sin(c * .21 + i * 1.9)); b.pose(c + i * 7); }); }
      },
      shade() { return [6, 0]; },
      shots: [
        { t: [-9, cut1], from: [[2.3, 1.35, 2.75], [4.65, 1.12, -.5], 35], to: [[2.55, 1.4, 3.15], [5.2, 1.05, -.3], 37], focus: 'dad', shade: [5, 0], tall: { from: [[1.6, 1.5, 5.2], [4.5, 1.1, -.5], 46], to: [[2.0, 1.55, 5.2], [4.95, 1.1, -.4], 46] } },
        { t: A, lin: true, ...follow(...A, [3.7, 1.05, 2.0], [-.3, 1.05, 0], 38, [3.5, 1.05, 1.9]), focus: 'dad', shade: [8, 0], tall: follow(...A, [4.4, 1.1, 2.1], [-.3, 1.1, 0], 46, [4.2, 1.1, 2.0]) },
        { t: B, lin: true, ...follow(...B, [2.65, 1.0, 1.0], [-.05, 1.08, .02], 37), focus: 'boy', shade: [23, 1.5], tall: follow(...B, [3.0, 1.0, 1.0], [0, 1.08, 0], 47) },
        { t: C, lin: true, ...follow(...C, [1.15, 1.05, 2.5], [.06, 1.16, 0], 38), focus: 'dad', shade: [26, 1.2], tall: follow(...C, [1.3, 1.05, 2.9], [0, 1.1, 0], 47) },
        { t: [far, 99], from: [[21.8, 1.9, 4.4], [28.4, .95, .1], 36], to: [[20.6, 3.5, 5.4], [29.8, .9, -1.6], 38], focus: 'dad', ap: .7, shade: [28, 0], tall: { from: [[21.9, 2.0, 4.0], [28.4, 1.0, .2], 46], to: [[20.8, 3.7, 4.8], [30.2, 1.0, -1.8], 48] } },
      ] };
  },
};
const during2 = (t, a, b) => sp(a, b, t);
