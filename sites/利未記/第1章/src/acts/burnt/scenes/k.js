// 隔天：黎明。祭司把灰鏟起來倒在壇的東邊；換了別的衣服，提灰走到營外潔淨的地方；回到壇上，火一直燒著。
import * as T from 'three';
import { V, cues, sp, mix, clamp, route, stroll, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
const PILE = [2.62, .22], STAND = [1.72, -.60], FEED = [1.86, .02];   // 灰堆、鏟灰時站的地方、添柴時站的地方
const SITE = 48.6;   // 營外倒灰的地方（再往東地面開始起伏）
const TURN = 4.9;   // 鏟一次灰幾秒
/** 鏟子的動作：[秒, 方向, 鏟尖離人多遠, 鏟尖高, 柄往下斜多少, 翻轉, 柄偏右多少]。方向 −1.27 是壇，.83 是灰堆 */
const KEY = [[0, -.30, 1.0, 1.10, .05, 0, .10], [.55, -.80, 1.0, 1.46, .08, 0, .24], [1.0, -1.27, 1.04, 1.47, .16, 0, .24], [1.4, -1.27, 1.12, 1.22, .40, 0, .24], [1.8, -1.27, 1.20, 1.18, .39, 0, .24], [2.35, -1.27, 1.04, 1.48, .04, 0, .24], [2.7, -.90, 1.0, 1.47, .06, 0, .24], [3.35, .83, 1.10, 1.00, .25, 0, .08], [3.75, .83, 1.12, .64, .56, 0, .04], [4.1, .83, 1.12, .61, .58, 1.9, .04], [4.4, .83, 1.10, .66, .54, 1.9, .04], [TURN, -.30, 1.0, 1.10, .05, 0, .10]];
/** 平順地經過每一點，不會衝過頭，也不會每一點都停一下 */
const slope = (n, j) => { if (n < 1 || n > KEY.length - 2) return 0; const a = (KEY[n][j] - KEY[n - 1][j]) / (KEY[n][0] - KEY[n - 1][0]), b = (KEY[n + 1][j] - KEY[n][j]) / (KEY[n + 1][0] - KEY[n][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
const key = (u) => { let i = 1; while (i < KEY.length - 1 && u > KEY[i][0]) i++; const a = KEY[i - 1], b = KEY[i], d = b[0] - a[0], k = clamp((u - a[0]) / d), k2 = k * k, k3 = k2 * k; return a.map((v, j) => j ? v * (2 * k3 - 3 * k2 + 1) + b[j] * (3 * k2 - 2 * k3) + d * (slope(i - 1, j) * (k3 - 2 * k2 + k) + slope(i, j) * (k3 - k2)) : u); };
/** 兩手握著鏟子站在 STAND；u 是這一次的第幾秒 */
function shovelling(W, P, u, c) {
  const [, a, r, h, pitch, roll, lat] = key(u), p = P.p, sh = W.prop('shovel'), rate = Math.abs(key(Math.min(TURN, u + .05))[1] - key(Math.max(0, u - .05))[1]) / .1;
  const dir = V(Math.sin(a) * Math.cos(pitch), -Math.sin(pitch), Math.cos(a) * Math.cos(pitch)), tip = V(STAND[0] + Math.sin(a) * r, h, STAND[1] + Math.cos(a) * r), side = V(Math.cos(a), 0, -Math.sin(a)); tip.addScaledVector(side, -lat);
  const o = tip.clone().addScaledVector(dir, -.58), q = new T.Quaternion().setFromEuler(new T.Euler(pitch, a, 0, 'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); sh.position.copy(o); sh.quaternion.copy(q);
  const into = sp(1.04, 1.20, r) * (a < 0 ? 1 : 0); Object.assign(p, { x: STAND[0], z: STAND[1], yaw: a, breath: Math.sin(c * 1.4), twist: -1.6 * lat, lean: .02 * into, bend: .06 + .16 * into + .20 * (1 - sp(.55, 1.1, h)) }); p.look = [.25 * lat, clamp(Math.atan2(1.5 - h, r), 0, .7) * .8]; if (rate > .02) p.walk = { phase: a * 1.4, stride: .20, amt: clamp(rate * .45, 0, .8) };
  const up = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), at = (z, off) => o.clone().addScaledVector(dir, z).addScaledVector(up, off);
  // 右手在後、手心往下；左手在前、手心往上
  p.hands.R = { at: at(-.34, .045).addScaledVector(side, -.075), f: side.clone().multiplyScalar(.75).addScaledVector(dir, .65).normalize(), n: up.clone().negate(), pole: P.vec(V(-1, -.3, -.5)) }; p.curl.R = .72;
  p.hands.L = { at: at(-.15, -.042).addScaledVector(side, .075), f: side.clone().multiplyScalar(-.75).addScaledVector(dir, .65).normalize(), n: up.clone(), pole: P.vec(V(.8, -.8, -.4)) }; p.curl.L = .72;
  // 鏟子上的灰
  const load = sp(1.45, 1.85, u) * (1 - sp(3.85, 4.15, u)); if (load > .02) { const l = W.prop('ashpile', 1); l.position.copy(at(.47, .012)); l.quaternion.copy(q); l.scale.set(.21 * load, .42 * load, .21 * load); }
  return at(.52, 0);
}
/** 一堆灰：第幾個、位置、寬、高、轉多少。幾堆疊在一起比較自然 */
const heap = (W, i, x, y, z, k, h, r) => { const o = W.prop('ashpile', i); o.position.set(x, y, z); o.rotation.y = r; o.scale.set(k, h, k); };
/** 倒在壇旁邊的灰堆；k 是大小 */
const outside = (W, k) => { heap(W, 0, PILE[0], 0, PILE[1], k, k * 1.05, 0); heap(W, 2, PILE[0] - .06, 0, PILE[1] + .06, k * .78, k * 1.12, 2.4); };
/** 灰從 from 落到地上 to：v 是開始倒以後幾秒，dur 倒多久；落地後揚起一點灰塵 */
function pourAsh(W, c, v, dur, from, to, wide, puff) {
  if (v <= 0 || v > dur + 2.2) return; const r = (i, g) => { const x = Math.sin(i * 53.3 + g * 17.1) * 3719.3; return x - Math.floor(x); }, F = .40, off = [0, -9, 0, 0, 0, 0];
  W.spray('ash', (i) => {
    if (i < 38) { const a = (v - i / 38 * dur) / F; return a < 0 || a > 1 ? off : [mix(from.x, to[0], a) + (r(i, 1) - .5) * wide, mix(from.y, .06, a * a), mix(from.z, to[1], a) + (r(i, 2) - .5) * wide, .062 + .06 * a, 1.9 * (1 - a * .35), r(i, 3) * 6]; }
    const e = (v - (i - 38) / 12 * dur - F) / 1.5, w = r(i, 4) * 6.28; return e < 0 || e > 1 ? off : [to[0] + Math.cos(w) * (.08 + .42 * e), .06 + .34 * e * r(i, 5), to[1] + Math.sin(w) * (.08 + .42 * e), puff * .7 + .26 * e, (1 - e) * .5 * sp(0, .15, e), r(i, 3) * 6 + e];
  }, c);
}
export default {
  id: 'k', name: '隔天', light: 'dawn', bed: { fire: .12, wind: .24 },
  build(D) {
    const q = cues(D, 1.7); q.say('k1', .9); const c1 = q.t + .45; q.wait(.9); q.say('k2', .1); q.wait(Math.max(0, c1 + TURN * 2 + .1 - q.t)); const c2 = q.t; q.wait(.5); q.say('k3', .1); q.wait(3.6, 'pour'); const c3 = q.t; q.wait(1.0, 'feed'); q.say('k4', .2); q.wait(8.2, 'rest'); const S = q.S, len = q.t;
    const path = route([SITE - 5, 1.5], [SITE - 2.6, 1.6], [SITE, 1.7]), arrive = c2 + 4.9, drop = c3 + 2.7, wide = c3 + 5.0;
    const f0 = [[4.2, 1.75, 2.9], [.75, 1.25, .0], 36], f1 = [[3.95, 1.75, 2.75], [.75, 1.27, .0], 36], t0 = [[4.4, 1.8, 3.4], [.95, 1.2, 0], 46], t1 = [[4.2, 1.8, 3.25], [.95, 1.2, 0], 46];
    return { S, stops: q.stops, len, shade: [2, 0], sfx: [0, 1].flatMap((n) => [{ at: c1 + n * TURN + 1.35, n: 'scoop', v: .45 }, { at: c1 + n * TURN + 3.95, n: 'scoop', v: .22 }]).concat([{ at: c2 + .2, n: 'steps', v: .3 }, { at: arrive + 1.9, n: 'scoop', v: .3 }, { at: drop, n: 'log', v: .45 }, { at: drop + .9, n: 'flare', v: .4 }]),
      act(t, c, W) {
        const { priest, priestB } = W, out = t >= c2 && t < c3, feed = t >= c3, grow = sp(drop + .5, drop + 3.0, t);
        W.world.altar({ fire: feed ? mix(.36, 1.0, grow) : .36 + .02 * Math.sin(c * 1.7), smoke: feed ? mix(.8, 1.7, grow) : .8, up: feed ? .5 * grow + .3 : .3, logs: false });
        // 壇上：灰和三根燒剩的柴
        if (!out) {
          const dug = sp(c1 + 1.4, c1 + 2.0, t) * .5 + sp(c1 + TURN + 1.4, c1 + TURN + 2.0, t) * .5;
          [[-.10, -.05, 1.75, .85, .7], [.30, .22, 1.2, .72, 2.1], [-.38, .30, 1.1, .62, 3.9], [.05, -.42, 1.2, .66, 5.2], [.46, -.34, .95, .72 - .22 * dug, 1.2]].forEach(([x, z, k, h, r], i) => heap(W, 10 + i, x, 1.10, z, k, h, r));
          [[-.16, 1.235, .06, .35, .68], [-.02, 1.255, -.24, -.95, .50], [-.24, 1.30, -.06, 1.25, .56]].forEach(([x, y, z, r, s], i) => { const l = W.prop('log', i); l.position.set(x, y, z); l.rotation.y = r; l.scale.set(s, .85, .85); });
        }
        if (t < c2) {   // 鏟灰，倒在壇的旁邊
          if (t >= c1 - .45) W.show(priest); const n = clamp(Math.floor((t - c1) / TURN), 0, 1), u = clamp(t - c1 - n * TURN, 0, TURN), tip = shovelling(W, priest, u, c); if (t < c1 - .45) W.prop('shovel').visible = false;
          const k = .62 + .13 * (sp(4.0, 4.7, t - c1) + sp(4.0, 4.7, t - c1 - TURN)); outside(W, k);
          if (t > c1) pourAsh(W, c, u - 3.85, .42, tip, [PILE[0], PILE[1]], .10, .10);
        } else if (out) {   // 換了衣服，提灰到營外
          const P = priestB, p = P.p, pail = W.prop('pail'), ash = W.part(pail, 'pail_a'); W.show(P); const d = stroll(p, path, c2 - 1.2, arrive, t, { stride: .56, to: 1.35 }); p.breath = Math.sin(c * 1.4);
          const m = sp(arrive + .15, arrive + 1.15, t), tilt = 2.05 * sp(arrive + 1.2, arrive + 2.3, t), sway = p.walk ? Math.sin(p.walk.phase * Math.PI) * p.walk.amt : 0; p.roll = .05 * (1 - m); p.bend = .03 + .20 * m; p.look = [0, .05 + .42 * m];
          // 提著走時掛在左手，倒的時候兩手扶著桶邊
          const hang = P.toWorld(V(.40, .905, .03 + .05 * sway)), hold = P.toWorld(V(.0, 1.12, .47)), o = hang.clone().lerp(hold, m), yaw = p.yaw - H * (1 - m), Q = new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw, .05 * sway * (1 - m), 'YXZ')), pivot = V(0, -.27, 0), rot = (v) => v.sub(pivot).applyQuaternion(Q).add(o).add(pivot);
          pail.quaternion.copy(Q); pail.position.copy(rot(V(0, 0, 0))); ash.visible = tilt < 1.35;
          p.hands.L = { at: hang.clone().add(V(0, .075, 0)).lerp(rot(V(.174, -.235, -.06)), m), f: P.vec(V(0, -1, .12)).lerp(P.vec(V(-.05, -.25, 1)), m).normalize(), n: P.vec(V(-1, 0, 0)), pole: P.vec(V(.7, -.4, -.8)) }; p.curl.L = mix(.9, .30, m);
          if (m > 0) { p.hands.R = { at: rot(V(-.174, -.235, -.06)), f: P.vec(V(.05, -.25, 1)), n: P.vec(V(1, 0, 0)), pole: P.vec(V(-.7, -.4, -.8)), mix: m }; p.curl.R = .30; }
          const v = t - arrive - 1.75, lip = rot(V(0, -.17, .15)), g = P.toWorld(V(0, 0, .86)), hk = sp(.35, 1.6, v); if (hk > .01) { heap(W, 3, g.x, 0, g.z, .72 * hk, .8 * hk, .4); heap(W, 4, g.x + .07, 0, g.z - .05, .55 * hk, .82 * hk, 2.6); }
          pourAsh(W, c, v, .75, lip, [g.x, g.z], .13, .14);
        } else {   // 添一根柴
          outside(W, .88);
          const s = t - c3, fwd = sp(.7, 2.2, s), fall = clamp((t - drop) / .22), free = sp(drop - c3 + .05, drop - c3 + 1.0, s); priestWaits(W, c, FEED[0], FEED[1], -H); const P = priest, p = P.p, rest = { L: { ...p.hands.L }, R: { ...p.hands.R } };
          p.lean = .02 * fwd * (1 - free); p.bend = .36 * fwd * (1 - free); p.look = [0, mix(.30, .10, free)];
          const z = mix(.62, 1.17, fwd), y = mix(1.30, 1.50, sp(.3, 1.1, s)) - .10 * sp(1.6, 2.6, s) - .10 * fall * fall, tip = mix(-.10, .04, sp(1.2, 2.5, s)) * (1 - fall), l = W.prop('log', 4); l.position.copy(P.toWorld(V(0, y, z))); l.rotation.set(0, 0, tip, 'YXZ');
          for (const [n, s1, dz, dy] of [['L', 1, -.18, -.02], ['R', -1, -.34, -.02]]) { const h = { at: P.toWorld(V(s1 * .085, y + fall * .10 + dy + .10 * free, z + dz - .05 - .22 * free)), f: P.vec(V(-s1 * .45, .05, 1)), n: P.vec(V(-s1, .45, .1)), pole: P.vec(V(s1 * .9, -.6, -.4)) }, r = rest[n]; p.hands[n] = { at: h.at.lerp(r.at, sp(.35, 1, free)), f: h.f.lerp(r.f, free).normalize(), n: h.n.lerp(r.n, free).normalize(), pole: h.pole.lerp(r.pole, free) }; p.curl[n] = mix(.6, .28, free); }
        }
      },
      shots: [
        { t: [-9, c1 - .45], from: [[3.1, 2.25, 2.55], [.05, 1.22, -.05], 36], to: [[2.6, 2.2, 2.15], [.0, 1.22, -.05], 36], focus: [0, 1.3, 0], ap: .7, tall: { from: [[3.0, 2.4, 2.9], [0, 1.25, 0], 48], to: [[2.6, 2.3, 2.5], [0, 1.25, 0], 48] } },
        { t: [c1 - .45, c1 + 2.45], from: [[-1.75, 2.45, 1.55], [.85, 1.22, -.35], 38], to: [[-1.6, 2.35, 1.4], [.9, 1.24, -.38], 38], focus: 'priest', ap: .7, tall: { from: [[-2.0, 2.6, 1.4], [.8, 1.25, -.35], 48], to: [[-1.8, 2.5, 1.3], [.85, 1.27, -.38], 48] } },
        { t: [c1 + 2.45, c1 + TURN + 1.9], from: [[5.0, 1.75, 2.6], [1.8, .68, -.2], 38], to: [[4.8, 1.65, 2.55], [1.85, .66, -.2], 38], focus: 'priest', ap: .8, tall: { from: [[5.4, 1.75, 3.1], [1.85, .9, -.2], 47], to: [[5.2, 1.7, 3.0], [1.9, .88, -.2], 47] } },
        { t: [c1 + TURN + 1.9, c2], from: [[4.45, 1.15, 2.1], [1.95, .82, -.25], 38], to: [[4.6, 1.05, 1.85], [2.2, .62, -.05], 38], focus: 'priest', ap: .8, tall: { from: [[4.7, 1.2, 2.6], [2.0, .9, -.2], 47], to: [[4.9, 1.15, 2.4], [2.2, .75, -.05], 47] } },
        { t: [c2 - 1.2, arrive], from: [[SITE - 1.60, 1.25, 3.4], [SITE - 5.30, 1.15, 1.35], 36], to: [[SITE + 3.00, 1.2, 4.3], [SITE + 0.25, .98, 1.6], 36], focus: 'priestB', shade: [SITE - 2.20, 1.5], tall: { from: [[SITE - 0.90, 1.3, 3.2], [SITE - 5.00, 1.2, 1.4], 46], to: [[SITE + 3.70, 1.25, 4.3], [SITE + 0.30, .98, 1.6], 46] } },
        { t: [arrive, c3], from: [[SITE + 3.00, 1.2, 4.3], [SITE + 0.25, .98, 1.6], 36], to: [[SITE + 2.70, 1.2, 4.5], [SITE + 0.35, .82, 1.65], 36], focus: 'priestB', shade: [SITE + 0.30, 1.7], tall: { from: [[SITE + 3.70, 1.25, 4.3], [SITE + 0.30, .98, 1.6], 46], to: [[SITE + 3.30, 1.25, 4.5], [SITE + 0.40, .85, 1.65], 46] } },
        { t: [c3, wide], from: f0, to: f1, focus: [.8, 1.35, 0], ap: .7, shade: [0, 0], tall: { from: t0, to: t1 } },
        { t: [wide, len - 3], from: f1, to: [[21.0, 8.8, 13.0], [-9.0, 3.5, -.8], 41], focus: [0, 1.3, 0], ap: .4, shade: [0, 0], tall: { from: t1, to: [[20.0, 9.6, 10.5], [-9.0, 3.4, -.6], 50] } },
        { t: [len - 3, 99], from: [[21.0, 8.8, 13.0], [-9.0, 3.5, -.8], 41], focus: [0, 1.3, 0], ap: .4, shade: [0, 0], tall: { from: [[20.0, 9.6, 10.5], [-9.0, 3.4, -.6], 50] } },
      ] };
  },
};
