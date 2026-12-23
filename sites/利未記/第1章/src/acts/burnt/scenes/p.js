// 祭司動手：爸爸把鳥交給祭司；祭司走到壇的南邊，背對鏡頭；壇的側面一道細細的血；再走到壇的東邊，把嗉子丟在倒灰的地方。
import * as T from 'three';
import { V, cues, sp, lin, mix, during, nods, route, stroll, gaze, reach, clamp, rnd, H } from '../../../film/kit.js';
import { cup, peek } from './o.js';
const MAN = [3.58, 2.30], TAKE = [2.74, 2.30], KID = [3.95, 2.92], WORK = [.30, 1.66], PILE = [2.62, .22], DROP = [3.22, .60], LEAVE = [1.0, 2.05], RUN = [.62, 1.129];   // RUN：血流下來的地方（壇的南面）
const go = route(TAKE, [2.1, 2.42], [1.1, 2.30], WORK), out = route(LEAVE, [2.1, 2.05], [3.0, 1.35], DROP);
/** 壇側面細細的血；k 是流到哪裡（0～1） */
export function trickle(W, k = 1) {
  const o = W.prop('ashpile', 91); if (!o.userData.k) { o.clear(); const u = o.userData.k = { value: 0 }, m = new T.MeshStandardMaterial({ color: '#4c110a', roughness: .28, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.defines.USE_UV = '';
    m.onBeforeCompile = (s) => { s.uniforms.uK = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uK;float run(vec2 p,float x,float len,float w,float s){float y=1.-p.y,e=len*smoothstep(0.,1.,uK*1.25-s),c=x+.012*sin(y*9.+s*20.)+.006*sin(y*23.+s*7.);float r=w*(.75+.25*sin(y*14.+s*9.))*mix(1.35,.8,y)+w*.7*exp(-pow((y-e+.02)/.022,2.));return (1.-smoothstep(r*.72,r,abs(p.x-c)))*(1.-smoothstep(e-.004,e+.012,y))*step(.001,e);}`).replace('#include <alphamap_fragment>', 'float q=max(max(run(vUv,.46,.86,.021,0.),run(vUv,.56,.52,.013,.10)),run(vUv,.38,.34,.010,.2));diffuseColor.a*=q*.92;'); };
    const e = new T.Mesh(new T.PlaneGeometry(.55, .55), m); e.position.set(RUN[0], 1.02, RUN[1]); e.receiveShadow = true; e.renderOrder = 2; o.add(e); }
  o.userData.k.value = k;
}
/** 倒灰的地方：近看的灰堆，比遠景用的那個細，裡面有幾塊燒剩的炭 */
function mound(W) {
  const o = W.prop('ashpile', 92); o.position.set(PILE[0], 0, PILE[1]); if (o.userData.m) return; o.userData.m = 1; o.clear(); const mat = new T.MeshStandardMaterial({ roughness: 1, vertexColors: true });
  const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = (v) => v * v * (3 - 2 * v), r = (a, b) => rnd(a * 7 + b * 57, 4); return mix(mix(r(i, j), r(i + 1, j), s(f)), mix(r(i, j + 1), r(i + 1, j + 1), s(f)), s(g)); };
  const top = (x, z) => { const r = Math.hypot(x * 1.0, z * 1.12) * (1 + .22 * (n2(x * 5 + 9, z * 5 + 9) - .5)), k = clamp(1 - r / .46); return .17 * k * k * (3 - 2 * k) + k ** .5 * (.030 * (n2(x * 11 + 40, z * 11 + 40) - .5) + .014 * (n2(x * 31 + 90, z * 31 + 90) - .5)) - .004 * (1 - k) * 2; };
  const g = new T.PlaneGeometry(1.1, 1.1, 110, 110).rotateX(-H), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, top(a.getX(i), a.getZ(i))); g.computeVertexNormals(); const col = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), v = .30 + .16 * (n2(x * 9 + 3, z * 9 + 7) - .5) + .10 * (n2(x * 60 + 5, z * 60 + 5) - .5) - .10 * (n2(x * 26 + 50, z * 26 + 50) > .72 ? 1 : 0); col.set([v * 1.03, v * .98, v * .92], i * 3); } g.setAttribute('color', new T.BufferAttribute(col, 3)); const e = new T.Mesh(g, mat); e.receiveShadow = e.castShadow = true; o.add(e);
  const coal = new T.MeshStandardMaterial({ color: '#1d1815', roughness: .95, flatShading: true }); for (let i = 0; i < 16; i++) { const w = rnd(i, 1) * 6.283, r = .06 + .32 * rnd(i, 2), x = Math.cos(w) * r, z = Math.sin(w) * r, s = .006 + .011 * rnd(i, 3) ** 2, b = new T.Mesh(new T.DodecahedronGeometry(1, 0), coal); b.position.set(x, top(x, z) + s * .2, z); b.scale.set(s * 1.7, s * .7, s); b.rotation.set(rnd(i, 5), rnd(i, 6) * 6, rnd(i, 7)); b.castShadow = true; o.add(b); }
}
export default {
  id: 'p', name: '祭司動手', light: 'day', bed: { fire: .16, bgm: .16, wind: .26 },
  build(D) {
    const q = cues(D, 1.3); q.say('t3', 1.5); q.say('t4', .9); q.say('t5', 1.7); q.say('t6', 2.2); const S = q.S, len = q.t;
    const give = [.5, S.t3[1] - .3], cA = S.t3[1] + .35, g0 = cA - .6, g1 = g0 + 3.4, cB = S.t4[0] + 3.9, cC = S.t5[0] - .55, cD = S.t6[0] - .5, w1 = cD + 3.6, drop = S.t6[0] + (S.t6[1] - S.t6[0]) * .60, cE = drop - .35, cF = drop + 2.0;
    let hand = null;
    return { S, stops: q.stops, len, shade: () => [1.9, 1], labels: [{ text: '東', at: [2.75, .02, 1.35], t: [S.t6[1] - 2.6, len + 1] }],
      sfx: [{ at: give[0] + .8, n: 'cloth', v: .22 }, { at: g0 + .4, n: 'steps', v: .26 }, { at: cD, n: 'steps', v: .26 }, { at: drop + .38, n: 'pat', v: .22 }],
      act(t, c, W) {
        const { dad, boy, priest: Q } = W, A = dad.p, B = boy.p, P = Q.p; W.show(dad, boy, Q); W.world.altar({ fire: .8 }); trickle(W, lin(S.t5[0] - .2, S.t5[0] + 3.4, t)); hand = null;
        mound(W);
        // 爸爸交給祭司
        Object.assign(A, { x: MAN[0], z: MAN[1], yaw: -H, breath: Math.sin(c * 1.5) }); Object.assign(B, { x: KID[0], z: KID[1], yaw: -1.85, breath: Math.sin(c * 1.9 + 1), tilt: .03 }); Object.assign(P, { x: TAKE[0], z: TAKE[1], yaw: H, breath: Math.sin(c * 1.4 + 2) });
        const m0 = mix(give[0], give[1], .42), m1 = mix(give[0], give[1], .60), push = sp(give[0], m0, t), pull = sp(m1, give[1], t), a = [0, 1.06, mix(.27, .41, push)], b = [0, 1.06, mix(.43, .29, pull)];
        const back = sp(m1 - .1, m1 + 1.1, t), join = sp(give[0] + .1, m0 + .1, t);
        A.bend = .05 + .08 * push * (1 - back); A.look = [0, .30 * (1 - back) + .05]; let o = cup(dad, a, { gap: .058, mixK: 1 - back }); if (back > 0) { for (const n of 'LR') { const h = A.hands[n]; h.at.x += .16 * back; } }
        if (t < g0 + .5 || t < cA) { P.bend = .05 + .06 * join * (1 - pull); P.look = [0, .30]; const w = cup(Q, [b[0], b[1] - .035 * (1 - pull) * (1 - sp(m0, m1, t)), b[2]], { gap: .056, mixK: join }); o = o.lerp(w, sp(m0, m1, t)); }
        // 走到壇的南邊，背對鏡頭
        if (t >= g0 && t < cC) { stroll(P, go, g0, g1, t, { from: H, to: Math.PI + .02, stride: .50 }); const lift = sp(g1 + .1, g1 + 1.0, t); P.bend = .05 + .12 * lift; P.look = [0, .30]; o = cup(Q, [0, 1.06 + .06 * lift, .29 + .05 * lift], { gap: .056 }); }
        const yawB = t < g0 ? mix(-H - .5, -H + .3, sp(m0, m1, t)) : P.yaw - .3; if (t < cB) W.dove({ at: o, yaw: yawB, look: peek(c), pitch: -.04 });
        // 血流在壇的旁邊：只看得到祭司的手和袖子在壇的邊上
        if (t >= cC && t < cD) { Object.assign(P, { x: .16, z: 1.66, yaw: Math.PI + .05, bend: .26, lean: .10, look: [-.2, .4] }); reach(Q, 'R', V(RUN[0] - .06, 1.44, 1.22), { f: [-.35, -.25, 1], n: [.2, -.9, .2], pole: [-.8, -.2, -.5], curl: .55 }); reach(Q, 'L', V(.06, 1.42, 1.26), { f: [-.3, -.15, 1], n: [-.4, -.9, 0], curl: .45 }); }
        // 走到壇的東邊，丟在灰堆上
        if (t >= cD) { stroll(P, out, cD - .6, w1, t, { to: Math.atan2(PILE[0] - DROP[0], PILE[1] - DROP[1]), stride: .52 }); const e = sp(w1 - .3, w1 + .7, t) * (1 - sp(drop + .5, drop + 1.6, t)), op = sp(drop - .1, drop + .12, t); P.bend = .05 + .26 * e; P.lean = .05 * e; P.look = [0, .12 + .34 * sp(w1 - .8, w1, t)];
          reach(Q, 'R', Q.toWorld(V(mix(-.10, -.02, e), mix(1.06, .92, e), mix(.24, .55, e))), { f: [.18, mix(.1, -.25, e), 1], n: [.3, mix(.9, -.2, op), .1], pole: [-.8, -.7, -.3], curl: mix(.62, .22, op), mixK: 1 }); reach(Q, 'L', Q.toWorld(V(.09, 1.03, .17)), { f: [-.8, .05, .6], n: [0, 1, -.1], pole: [.8, -.8, -.2], curl: .34 }); W.dove({ at: Q.toWorld(V(.055, 1.055, .235)), yaw: P.yaw + 2.5, head: false }); hand = [drop, op]; }
        // 爸爸的手放在孩子肩上；孩子看著，又低下頭
        const sh = sp(give[1] - .2, give[1] + 1.1, t); if (sh > 0) { A.yaw = mix(-H, -1.75, sh); }
        const see = gaze(boy, V(P.x, 1.1, P.z)), low = during(cB + .5, cC + 1, t, 1.1, .6); B.look = [see[0] * (1 - low * .6), mix(-.12, .45, low)]; B.bend = .02 + .08 * low; if (t > cA) { const g = gaze(dad, V(B.x, .95, B.z)), k = during(cB, cC + 1, t, .9, .6), s2 = gaze(dad, V(P.x, 1.2, P.z)); A.look = [mix(s2[0], g[0], k), mix(.1, g[1], k)]; }
        if (t > give[1] + .3) { const k = sp(give[1] + .3, give[1] + 1.4, t); A.hands.L = { at: V(KID[0] + .05, .868 - .03 * during(cB + .5, cC + 1, t, 1.1, .6), KID[1] - .20), f: V(.05, -.10, 1).normalize(), n: V(.05, -1, -.1).normalize(), pole: dad.vec(V(.7, -.5, -.7)), mix: k }; A.curl.L = .22; A.twist = .18 * k; }
      },
      late(t, c, W) {
        if (!hand) return; const [d] = hand, Q = W.priest, from = Q.at('handR', V(-.01, -.075, .035)), u = clamp((t - d) / .42), k = W.prop('crop'), to = V(PILE[0] + .06, .135, PILE[1] + .12), q = t < d ? from : this.fall(W, u, to); k.position.copy(q); k.rotation.set(.3 + u * 2.2, .6 + u, u * 1.4);
      },
      fall(W, u, to) { const a = W.priest.toWorld(V(-.01, .84, .60)); return V(mix(a.x, to.x, u), mix(a.y, to.y, u * u), mix(a.z, to.z, u)); },
      shots: [
        { t: [-9, cA], from: [[2.95, 1.42, 5.6], [3.34, 1.02, 2.2], 34], to: [[3.0, 1.40, 5.2], [3.32, 1.04, 2.2], 33], focus: 'priest', tall: { from: [[3.1, 1.5, 6.9], [3.40, 1.0, 2.2], 46], to: [[3.12, 1.47, 6.5], [3.38, 1.0, 2.2], 46] } },
        { t: [cA, cB], from: [[1.9, 1.65, 5.9], [1.55, 1.0, 1.6], 38], to: [[1.0, 1.62, 5.2], [.45, 1.05, 1.0], 36], focus: 'priest', tall: { from: [[1.9, 1.7, 6.4], [1.6, 1.0, 1.6], 48], to: [[1.0, 1.65, 5.6], [.4, 1.05, 1.0], 48] } },
        { t: [cB, cC], from: [[2.05, 1.18, 3.75], [3.80, 1.08, 2.62], 38], to: [[2.15, 1.15, 3.68], [3.80, 1.05, 2.62], 37], focus: 'boy', tall: { from: [[1.75, 1.2, 3.9], [3.80, 1.05, 2.62], 50], to: [[1.85, 1.17, 3.83], [3.80, 1.02, 2.62], 49] } },
        { t: [cC, cD], from: [[1.72, 1.12, 2.75], [.62, 1.12, 1.12], 34], to: [[1.62, 1.08, 2.6], [.64, 1.09, 1.12], 33], focus: [RUN[0], 1.0, RUN[1]], tall: { from: [[1.65, 1.15, 2.8], [.60, 1.12, 1.12], 44], to: [[1.55, 1.1, 2.65], [.62, 1.08, 1.12], 43] } },
        { t: [cD, cE], from: [[-.15, 1.80, 4.9], [1.40, .95, .2], 38], to: [[-.10, 1.75, 4.75], [1.45, .90, .2], 37], focus: 'priest', tall: { from: [[.6, 1.9, 5.6], [2.1, .95, .5], 48], to: [[.7, 1.85, 5.2], [2.4, .9, .4], 48] } },
        { t: [cE, cF], from: [[2.35, .98, 1.75], [2.80, .38, .28], 36], to: [[2.40, .90, 1.60], [2.78, .32, .28], 36], focus: [PILE[0], .2, PILE[1]], tall: { from: [[2.35, 1.05, 2.0], [2.76, .42, .28], 46], to: [[2.4, .98, 1.85], [2.74, .36, .28], 46] } },
        { t: [cF, 99], from: [[-.40, 2.4, 5.1], [1.25, .72, .2], 38], to: [[-.5, 2.6, 5.35], [1.25, .72, .2], 38], focus: 'priest', tall: { from: [[.7, 2.5, 5.8], [2.2, .85, .35], 48], to: [[.6, 2.7, 6.1], [2.15, .85, .35], 48] } },
      ] };
  },
};
