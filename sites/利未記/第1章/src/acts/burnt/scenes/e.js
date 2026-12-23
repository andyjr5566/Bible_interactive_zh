// 灑血：祭司捧著盆子從牛那邊走到壇邊，灑在壇的東面，再繞到南面；另一位祭司在北面做一樣的事。然後孩子問、爸爸答。
import * as T from 'three';
import { V, cues, sp, lin, mix, during, nods, route, stroll, gaze, reach, clamp, rnd } from '../../../film/kit.js';
import { fallen, slack } from './d.js';
const EAST = [2.14, .02], SOUTH = [.52, 2.14], NORTH = [-.20, -2.14], BOY = [3.20, 4.05], DAD = [3.92, 3.74];   // 站的地方；兩根抬槓在 z ±1.24，人都在槓的外面或兩槓中間
const come = route([3.62, -1.02], [3.10, -.62], [2.62, -.12], EAST), round = route(EAST, [2.50, .62], [2.42, 1.50], [1.75, 2.12], [1.10, 2.22], SOUTH);

const aside = route([4.66, -1.02], [4.2, -1.08], [3.72, -.98]), leave = route([3.72, -.98], [3.32, -.35], [3.20, .90], [3.34, 2.4]), join = route([3.62, 2.15], [3.86, 2.95], DAD);   // 爸爸：讓到牛頭旁邊、離開、走到孩子身邊

/* ---- 壇側面的血痕：一片貼著壇面的薄片，圖裡記著每一點「有多濃」和「第幾秒才到」 */
const FACE = [[[1.129, 1.015, .34], Math.PI / 2, 1], [[.32, 1.015, 1.129], 0, 2], [[-.20, 1.015, -1.129], Math.PI, 3]];   // 東、南、北
function stain(seed) {
  const w = 512, h = 212, A = w / h, d = new Uint8Array(w * h * 4), S = [], R = (i) => rnd(i, seed * 9.7);   // 橫的也用高度當單位：x 從 0 到 A
  const add = (x, y, a, long, wide, q) => S.push([x, y, Math.cos(a), Math.sin(a), long, wide, q]);
  for (let i = 0; i < 12; i++) { const a = mix(2.6, .54, (i + .9 * R(i)) / 12), l = .60 + .26 * R(i + 20) + .18 * Math.abs(Math.cos(a)), m = R(i + 40); add(A / 2 + Math.cos(a) * l * 1.05, .06 + Math.sin(a) * l * .86, a * .7 + .45, .05 + .09 * m, .022 + .030 * R(i + 60), .02 + .10 * R(i + 70)); }   // 從下往上潑開，一條一條
  for (let i = 0; i < 15; i++) { const x = (i + R(i + 500)) / 15 - .5; add(A / 2 + x * 1.45, .67 + .17 * (R(i + 520) - .5) - .45 * x * x, x * -.9 + (R(i + 540) - .5) * .8, .07 + .10 * R(i + 560), .030 + .036 * R(i + 580), .03 + .06 * R(i + 590)); }   // 中間最濃的一片
  for (let i = 0; i < 70; i++) { const a = mix(2.8, .34, R(i + 90)), l = .50 + .62 * R(i + 170); add(A / 2 + Math.cos(a) * l * 1.15, .08 + Math.sin(a) * l * .86, a, .006 + .022 * R(i + 250) ** 3, .005 + .012 * R(i + 250) ** 3, .04 + .12 * R(i + 330)); }                                                                     // 濺開的小點
  const runs = [12, 14, 17, 18, 21, 23, 25].map((k, i) => [S[k][0] + .03 * (R(i + 400) - .5), S[k][1], .14 + .36 * R(i + 420) ** 1.3, .0075 + .0045 * R(i + 440)]);                                                                                                                                                                                                              // 往下流的幾道
  const F = new Float32Array(w * h), Q = new Float32Array(w * h).fill(1), box = (x0, x1, y0, y1, fn) => { for (let y = Math.max(0, Math.floor(y0 * h)); y < Math.min(h, y1 * h + 1); y++) for (let x = Math.max(0, Math.floor(x0 * h)); x < Math.min(w, x1 * h + 1); x++) fn(y * w + x, x / h, y / h); };   // 每一塊只算它蓋到的地方，不然會頓一下
  for (const [a, b, co, si, l, m, q] of S) { const r = Math.max(l, m) * 2; box(a - r, a + r, b - r, b + r, (o, X, v) => { const dx = X - a, dy = v - b, k = ((dx * co + dy * si) / l) ** 2 + ((dy * co - dx * si) / m) ** 2; if (k < 4) { const g = Math.exp(-k * 1.2) * 1.15; F[o] += g; if (g > .2) Q[o] = Math.min(Q[o], q); } }); }
  for (const [a, b, L, r] of runs) box(a - .05, a + .05, b - L - .05, b + .05, (o, X, v) => { const s = clamp((b - v) / L), e = v > b ? (v - b) * 3 : v < b - L ? b - L - v : 0, c = Math.hypot(X - a - .010 * Math.sin(v * 17 + a * 40), e) / (r * (1.15 - .5 * s + .75 * s ** 6)), g = clamp(1.6 - c); if (g > 0) { if (g > F[o]) Q[o] = Math.min(Q[o], .16 + .84 * s); F[o] = Math.max(F[o], g); } });
  for (let o = 0; o < w * h; o++) { d[o * 4] = 255 * clamp((F[o] - .30) * 2.2); d[o * 4 + 1] = 255 * Q[o]; d[o * 4 + 3] = 255; }
  const t = new T.DataTexture(d, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** 壇側面的血痕。k 是東、南、北三面各出現多少（0～1）；別段要留著痕跡，就在 act 裡呼叫 marks(W) */
export function marks(W, k = [1, 1, 1]) {
  const o = W.prop('ashpile', 90);   // 借一個小東西的位置，這樣換段時會自己收起來
  if (!o.userData.marks) { o.clear(); o.userData.marks = FACE.map(([at, ry, seed]) => {
    const u = { value: 0 }, map = { value: stain(seed) }, m = new T.MeshStandardMaterial({ color: '#340c07', roughness: .36, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.defines.USE_UV = '';
    m.onBeforeCompile = (s) => { s.uniforms.uK = u; s.uniforms.uM = map; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;uniform sampler2D uM;').replace('#include <alphamap_fragment>', 'vec4 q=texture2D(uM,vUv);diffuseColor.a*=q.r*.92*smoothstep(q.g-.02,q.g+.05,uK*1.08-.02);diffuseColor.rgb*=.75+.5*q.r;'); };
    const e = new T.Mesh(new T.PlaneGeometry(1.28, .53), m); e.position.set(...at); e.rotation.y = ry; e.receiveShadow = true; e.renderOrder = 2; o.add(e); return u; }); }
  o.userData.marks.forEach((u, i) => { u.value = k[i]; });
}

/* ---- 捧著盆子、往壇的側面一潑 */
const pulse = (t, at) => { const up = sp(at - 2.0, at - 1.1, t), wind = sp(at - .95, at - .28, t), go = sp(at - .24, at + .16, t), back = sp(at + .85, at + 2.0, t); return { up: up * (1 - back), w: wind * (1 - go), s: go * (1 - back) }; };
function hold(P, bowl, W, { up, w, s }, level, c) {
  const p = P.p, tilt = -.14 * w + .98 * s; p.bend = .04 - .03 * w + .15 * s; p.lean = .05 * s; p.look = [0, .22 - .10 * up + .02 * s];
  const at = P.toWorld(V(0, .98 + .09 * up - .05 * w + .09 * s + .004 * Math.sin(c * 1.6), .335 - .06 * w + .17 * s)), q = new T.Quaternion().setFromEuler(new T.Euler(tilt, p.yaw, 0, 'YXZ')), on = (v) => v.applyQuaternion(q);
  bowl.position.copy(at); bowl.quaternion.copy(q); const f = W.part(bowl, 'basin_f'); f.visible = level > .03; if (f.material.side !== T.DoubleSide) { f.material.side = T.DoubleSide; f.material.needsUpdate = true; }   // 液面的模型面朝下，要兩面都畫
   const r = mix(.62, 1, level); f.scale.set(r, 1, r); f.position.y = -.052 * (1 - level); f.rotation.x = -tilt * .35;
  for (const [n, k] of [['L', 1], ['R', -1]]) { p.hands[n] = { at: on(V(k * .160, .004, -.085)).add(at), f: on(V(-k * .08, .16, 1)).normalize(), n: on(V(-k * .8, .62, 0)).normalize(), pole: P.vec(V(k * .75, -.7, -.5)), mix: 1 }; p.curl[n] = [.10, .12, .15, .18, .12]; }
}
/** 兩手放在身前 */
const folded = (P, y, z, k = 1) => { for (const [n, s] of [['L', 1], ['R', -1]]) { P.p.hands[n] = { at: P.toWorld(V(s * .055, y + (s > 0 ? .02 : 0), z)), f: P.vec(V(-s, .12, .3)), n: P.vec(V(0, 0, -1)), pole: P.vec(V(s, -.8, -.2)), mix: k }; P.p.curl[n] = .30; } };

export default {
  id: 'e', name: '灑血', light: 'day', bed: { fire: .10, bgm: .18, wind: .28 },
  build(D) {
    const q = cues(D, 1.3); q.say('e1', 1.2); q.say('e2', 0); const S = q.S, T1 = S.e2[0] + 2.1, a2 = T1 + 1.7, T3 = a2 + 1.9, b2 = a2 + 4.5, T2 = b2 + 1.5; q.wait(Math.max(1, T2 + 4.9 - q.t)); q.say('b5', 1.0); q.say('f5', 2.4);
    const W0 = 1.0, W1 = S.e2[0] - .1, cC = a2 + .15, cD = b2 - .15, cE = S.b5[0] - 1.35, cG = S.f5[0] + (S.f5[1] - S.f5[0]) * .56, tosses = [[T1, 0], [T2, 1], [T3, 2]];
    return { S, stops: q.stops, len: q.t, shade: [2.2, .8],
      sfx: [{ at: W0 + .5, n: 'steps', v: .28 }, { at: T1 + .12, n: 'splash', v: .45 }, { at: a2 + .5, n: 'steps', v: .28 }, { at: T3 + .12, n: 'splash', v: .25 }, { at: T2 + .12, n: 'splash', v: .45 }, { at: S.b5[1] - .1, n: 'cloth', v: .3 }],
      act(t, c, W) {
        const { dad, boy, priest: P, priest2: Q } = W, B = boy.p, A = dad.p; W.world.altar({ fire: .75 }); fallen(W, c); const talk = t >= cE;
        marks(W, [lin(T1 + .34, T1 + 4.6, t) ** .7, lin(T2 + .34, T2 + 4.6, t) ** .7, lin(T3 + .34, T3 + 4.6, t) ** .7]);
        // 第一位祭司
        W.show(P, Q); const b1 = W.prop('basin'), bb = W.prop('basin', 1); if (t < a2 - .7) stroll(P.p, come, W0, W1, t, { from: -1.15, to: -1.24, stride: .46 }); else stroll(P.p, round, a2, b2, t, { from: -1.24, to: -Math.PI, stride: .46 });
        const h1 = pulse(t, T1), h2 = pulse(t, T2), lv = 1 - .42 * sp(T1 - .1, T1 + .3, t) - .42 * sp(T2 - .1, T2 + .3, t); hold(P, b1, W, t < a2 ? h1 : h2, lv, c); P.p.breath = Math.sin(c * 1.4 + 2);
        // 第二位祭司，在北面
        Object.assign(Q.p, { x: NORTH[0], z: NORTH[1], yaw: 0, breath: Math.sin(c * 1.3) }); hold(Q, bb, W, pulse(t, T3), 1 - .55 * sp(T3 - .1, T3 + .3, t), c + 3);
        // 盆口到壇面之間，短短的一道弧
        const hit = tosses.find(([a]) => t > a - .02 && t < a + .85); if (hit) { const [a, i] = hit, who = i === 2 ? Q : P, from = who.toWorld(V(0, 1.24, .68)), F = FACE[i]; 
          const mu = W.fx.drops.mesh.material.uniforms; mu.lit.value.set('#40110b'); mu.col.value.set('#230604');
          W.spray('drops', (n) => { const r = rnd(n, i + 3), s = (t - a - .04 - .30 * rnd(n, 7)) / (.36 + .10 * r), g = clamp(s); if (s <= 0 || s >= 1) return [0, -9, 0, 0, 0, 0]; const w = (rnd(n, 11) - .5) * .92, y = 1.06 + .20 * (rnd(n, 13) - .5), to = F[1] === Math.PI / 2 ? V(F[0][0], y, F[0][2] - w) : V(F[0][0] + (i === 1 ? w : -w), y, F[0][2]), p = from.clone().add(who.vec(V(1, 0, 0)).multiplyScalar(w * .22)).lerp(to, g); p.y += .55 * g * (1 - g); return [p.x, p.y, p.z, .014 + .026 * r, 1, n]; }, t); }
        // 爸爸和孩子
        if (t < cG) W.show(dad); if (!talk) {
          if (t < b2) stroll(A, aside, a2 + 1.0, a2 + 3.4, t, { from: -.55, to: -1.0, stride: .50 }); else stroll(A, leave, T2 + .8, T2 + 4.6, t, { from: -1.0, stride: .54 });
          const go = sp(T2 + .7, T2 + 1.5, t); A.breath = Math.sin(c * 1.5); A.bend = .05; A.look = [gaze(dad, V(P.p.x, 1.2, P.p.z))[0] * .7 * (1 - go), .12 * (1 - go)]; folded(dad, 1.0, .21, 1 - go); }
        if (talk && t < cG) W.show(boy); Object.assign(B, { x: BOY[0], z: BOY[1], yaw: -2.42, breath: Math.sin(c * 1.9 + 1), tilt: .03 * Math.sin(c * .6) });
        if (talk) {
          const k = sp(S.b5[1] - .5, S.b5[1] + .75, t); stroll(A, join, cE - .5, S.b5[0] + .5, t, { to: -2.35, stride: .54 }); Object.assign(A, { yaw: mix(A.yaw, -1.55, k), breath: Math.sin(c * 1.5), kneel: k, bend: .05 + .05 * k }); const ask = sp(S.b5[0] - .5, S.b5[0] + .4, t), end = sp(S.f5[0] + 1.6, S.f5[0] + 2.6, t);
          const ga = gaze(dad, boy.toWorld(V(0, 1.0, 0))), gb = gaze(boy, V(A.x, 1.55 - .38 * k, A.z)); A.look = [mix(mix(0, .55, ask), clamp(ga[0], -.8, .8), k), mix(mix(.08, .30, ask), .04, k) + .05 * nods(t, S.f5)]; A.twist = .18 * ask * (1 - k);
          B.look = [gb[0] * .9 * ask * (1 - .75 * end), mix(-.05, Math.max(-.40, gb[1]), ask * (1 - end)) + .05 * nods(t, S.b5)]; B.twist = .15 * ask * (1 - end); folded(boy, .69, .175);
          const h = sp(S.b5[1] + .3, S.b5[1] + 1.2, t); folded(dad, 1.0 - .36 * k, .21, sp(S.b5[0] + .2, S.b5[0] + 1.2, t) * (1 - h)); if (h > 0) reach(dad, 'L', boy.toWorld(V(-.125, .905, -.02)), { f: [-.1, -.08, 1], n: [-.1, -1, 0], pole: [.8, -.6, -.2], mixK: h, curl: .22 }); if (h > 0) reach(dad, 'R', dad.toWorld(V(-.13, .60, .22)), { f: [.25, -.35, 1], n: [.2, -1, -.2], mixK: h, curl: .3 });
        }
      },
      late(t, c, W) { slack(W, 1); },
      shots: [
        { t: [-9, W1 + .15], from: [[2.35, 1.62, 3.3], [3.35, .98, -.6], 36], to: [[1.95, 1.60, 3.2], [2.45, .98, -.2], 36], focus: 'priest', tall: { from: [[2.6, 1.7, 4.0], [3.5, .95, -.6], 46], to: [[2.2, 1.65, 3.8], [2.35, .95, -.2], 46] } },
        { t: [W1 + .15, cC], from: [[3.65, 1.72, 3.05], [1.42, 1.03, .10], 34], to: [[3.50, 1.67, 2.90], [1.34, 1.02, .12], 34], focus: 'priest', tall: { from: [[3.9, 1.78, 3.5], [1.68, 1.0, .10], 44], to: [[3.75, 1.72, 3.35], [1.60, 1.0, .12], 44] } },
        { t: [cC, cD], from: [[4.9, 2.9, 4.9], [1.15, .70, .1], 36], to: [[4.3, 2.8, 5.5], [1.05, .72, .3], 36], focus: 'priest', tall: { from: [[5.0, 3.1, 6.0], [1.05, .75, .1], 47], to: [[4.5, 3.0, 6.5], [.95, .75, .3], 47] } },
        { t: [cD, cE], from: [[-1.45, 1.66, 4.25], [.52, 1.0, 1.40], 34], to: [[-1.15, 1.58, 3.95], [.48, 1.0, 1.30], 32], focus: [.5, 1, 1.13], tall: { from: [[-1.6, 1.72, 4.7], [.50, .98, 1.45], 44], to: [[-1.35, 1.62, 4.4], [.46, .98, 1.4], 42] } },
        { t: [cE, S.f5[0] - .2], from: [[.62, 1.28, 3.30], [3.40, 1.10, 3.80], 34], to: [[.76, 1.24, 3.34], [3.45, 1.06, 3.88], 34], focus: 'boy', tall: { from: [[.65, 1.25, 3.35], [3.5, 1.0, 3.90], 44], to: [[.75, 1.22, 3.37], [3.5, .98, 3.90], 44] } },
        { t: [S.f5[0] - .2, cG], from: [[1.45, 1.10, 3.42], [3.52, .92, 3.90], 32], to: [[1.54, 1.08, 3.44], [3.52, .92, 3.90], 32], focus: 'dad', tall: { from: [[1.0, 1.15, 3.38], [3.55, .90, 3.90], 42], to: [[1.1, 1.12, 3.40], [3.55, .90, 3.90], 42] } },
        { t: [cG, 99], from: [[3.9, 1.75, 3.3], [.75, 1.05, .65], 34], to: [[3.6, 1.68, 3.05], [.75, 1.08, .65], 34], focus: [1.1, 1, 1.1], tall: { from: [[4.0, 1.8, 4.0], [.85, 1.05, .7], 44], to: [[3.7, 1.7, 3.7], [.85, 1.08, .7], 44] } },
      ] };
  },
};
