// 擺柴：讀者點地上的柴，祭司彎腰抱起一根，走到壇邊放到火上；另一位從對面放。柴疊成交錯兩層，火越來越大。
import { V, cues, sp, mix, reach, stroll, route , clamp, H } from '../../../film/kit.js';
import { marks } from './e.js';
import { drape } from './f.js';
const PILE = [2.62, .75], PICK = [2.62, -.17], EAST = [1.56, 0], WEST = [-1.56, 0], NORTH = [0, -1.62], WAIT = [-1.90, -.35];
/** 地上那堆，井字形疊四層：[x, 高, z, 轉]，由下往上；拿的時候從最後一根拿起 */
const STACK = [[-.30, .045, 0, H], [.30, .045, .02, H], [0, .128, .30, .03], [.02, .128, -.30, -.02], [-.29, .211, -.01, H + .03], [.29, .211, .01, H - .03], [0, .294, -.29, 0]].map(([x, y, z, q]) => [PILE[0] + x, y, PILE[1] + z, q]);
/** 壇上新柴的位置，照放上去的順序：[x, 高, z, 轉] */
const NEW = [[.33, 1.155, 0, H + .05], [-.31, 1.158, .02, H - .06], [0, 1.238, -.36, .06], [.02, 1.240, .34, -.05], [-.01, 1.242, -.01, .03]];
/** 快燒完的舊柴：[x, 高, z, 轉, 大小] */
const OLD = [[.64, 1.142, .10, H + .22, .74], [-.63, 1.142, -.12, H - .16, .80], [.02, 1.14, .02, H + .10, .66]];
/** 兩手從上面握著一根橫的柴。at 是柴的中間（世界座標） */
export function hold(pup, at, { k = 1, dip = .3, w = .24, up = 0 } = {}) {
  const f = pup.vec(V(0, -dip, 1)), n = pup.vec(V(0, -1, -dip)), side = pup.vec(V(1, 0, 0));
  for (const [q, s] of [['L', 1], ['R', -1]]) { pup.p.hands[q] = { at: at.clone().addScaledVector(side, s * w).addScaledVector(f, -.078).addScaledVector(n, -.050), f: f.clone(), n: n.clone(), pole: pup.vec(V(s * 1, mix(-.35, .9, up), mix(-.5, .1, up))), mix: k }; pup.p.curl[q] = mix(.3, .62, k); }
}
const lay = (o, [x, y, z, r, s = 1], rx = 1.9) => { o.position.set(x, y, z); o.rotation.set(rx, r, 0, 'YXZ'); o.scale.set(s, 1, 1); };
export default {
  id: 'g', name: '擺柴', light: 'day', bed: { fire: .22 },
  build(D) {
    const q = cues(D, 1.1); q.say('w1', .7); q.stop({ id: 'ask', kind: 'tap', g: 'g2', text: '點一下木柴，請祭司擺到火上', spots: [{ label: '請祭司擺柴', at: [STACK[6][0], STACK[6][1] + .03, STACK[6][2]] }] }); q.wait(7.15, 'act'); q.say('w2', 0); const S = q.S, a0 = S.act[0];
    /** 每一根離開手的時間；最後兩根在剪接的時候放好 */
    const drop = [a0 + 5.75, a0 + 9.0, a0 + 13.0, a0 + 15.2, a0 + 15.2], len = a0 + 20.2, cut = [a0 + 7.15, a0 + 11.0, a0 + 15.2], fly = .42;
    const step = route(PICK, [2.1, -.12], EAST);
    /** 站在壇邊把柴放上去：先抬高過壇的邊，再往前送，鬆手，柴落到位置上 */
    const give = (W, pup, i, t, T, up0) => {
      const p = pup.p, lift = up0 ? 1 : sp(T - 1.5, T - .65, t), out = sp(T - .85, T + .05, t), back = sp(T + .15, T + 1.0, t), k = (1 - sp(T + .75, T + 1.4, t)), e = out * (1 - back), o = W.prop('log', i);
      p.lean = .22 * e; p.bend = .06 + .38 * e; p.y = .03 * e; p.look = [0, .28 + .05 * e]; const c = pup.toWorld(V(0, mix(1.04, 1.50, lift) - .06 * out, mix(.36, .38, lift) + .40 * out)); hold(pup, t < T ? c : pup.toWorld(V(0, 1.44 + .07 * back, .78 - .46 * back)), { k: t < T ? 1 : k, dip: mix(.3, .12, lift), up: lift });
      const yaw = p.yaw, rx = 1.9; if (t < T) { o.position.copy(c); o.rotation.set(rx, yaw, 0, 'YXZ'); }
      else { const [x, y, z, r] = NEW[i], u = clamp((t - T) / fly), rel = pup.toWorld(V(0, 1.44, .78)); let dr = (r - yaw) % Math.PI; if (dr > H) dr -= Math.PI; if (dr < -H) dr += Math.PI; o.position.set(mix(rel.x, x, u), mix(rel.y, y, u * u) + .10 * 4 * u * (1 - u) * .6, mix(rel.z, z, u)); o.rotation.set(rx, yaw + dr * u, 0, 'YXZ'); }
    };
    return { S, stops: q.stops, len, shade: [1, 0],
      sfx: [{ at: a0 + 1.6, n: 'log', v: .25 }, { at: a0 + 3.4, n: 'steps', v: .3 }, ...drop.slice(0, 3).flatMap((d) => [{ at: d + fly, n: 'log', v: .5 }, { at: d + fly + .25, n: 'flare', v: .35 }]), { at: cut[2] + .2, n: 'flare', v: .5 }],
      act(t, c, W) {
        const { priest: A, priest2: B } = W, P = A.p, Q = B.p, n = drop.filter((d) => t >= d - .001).length; W.show(A, B); marks(W);
        const grow = [0, .12, .22, .24, .12, .12].reduce((s, v, i) => i ? s + v * sp(drop[i - 1] + fly, drop[i - 1] + fly + 1.6, t) : s, 0), puff = drop.slice(0, 3).reduce((s, d) => s + Math.exp(-(((t - d - fly - .45) / .4) ** 2)) * .16, 0); const full = t >= cut[2]; W.world.altar({ fire: .30 + grow + puff, smoke: .5 + grow * .6, logs: full });   // 最後一鏡已經擺滿了，和下一段接得上
        if (!full) OLD.forEach((v, i) => lay(W.prop('log', 10 + i), v)); if (!full) for (let i = 0; i < n; i++) if (t >= drop[i] + fly || i > 2) lay(W.prop('log', i), NEW[i]);
        // 地上那堆：拿走的不再出現。第一根在 a0+1.9 離開，後面兩根在剪接時就已經在祭司手上
        const gone = t < a0 + 1.95 ? 0 : t < cut[0] ? 1 : t < cut[1] ? 2 : t < cut[2] ? 3 : 5; for (let i = 0; i < STACK.length - gone; i++) lay(W.prop('log', 20 + i), STACK[i], 1.75);
        // 另一位祭司先站在壇的北邊看火
        const wait = (pup, x, z, yaw, s = 0) => { const p = pup.p; Object.assign(p, { x, z, yaw, breath: Math.sin(c * 1.4 + s) }); p.look = [.03 * Math.sin(c * .4 + s), .16]; for (const [m, d] of [['L', .06], ['R', -.06]]) { p.hands[m] = { at: pup.toWorld(V(d, 1.045 + (d > 0 ? .02 : 0), .20)), f: pup.vec(V(-Math.sign(d), .15, .25)), n: pup.vec(V(0, 0, -1)), pole: pup.vec(V(Math.sign(d), -.8, -.2)) }; p.curl[m] = .28; } };
        wait(B, WAIT[0], WAIT[1], H - .1, 2); P.breath = Math.sin(c * 1.4);
        if (t < cut[0]) {
          // 站著看火 → 轉向柴堆、蹲下、拿起來 → 轉身走到壇邊 → 放上去
          const face = sp(a0 + .1, a0 + 1.0, t), dn = sp(a0 + .55, a0 + 1.7, t), up = sp(a0 + 2.0, a0 + 3.2, t), low = dn * (1 - up), w0 = a0 + 3.0, w1 = a0 + 4.75;
          if (t < w0 - .7) { wait(A, PICK[0], PICK[1], mix(-H + .1, 0, face)); if (face > 0 && face < 1) P.walk = { phase: face * 1.6, stride: .2, amt: Math.sin(face * Math.PI) * .5 }; } else stroll(P, step, w0, w1, t, { from: 0, to: -H, stride: .52, turn: .9 });
          P.crouch = .20 * low; P.bend = .05 + .85 * low; P.lean = .62 * low; P.z += .18 * low; P.look = [0, mix(.16, .30, face)]; P.stance = { L: [.05 * low, -.18 * low], R: [-.05 * low, -.18 * low] };
          const lift = sp(w1 - 1.1, w1 - .1, t); if (t < w1) {
            const top = V(...STACK[6]), chest = A.toWorld(V(0, mix(1.04, 1.50, lift), mix(.36, .38, lift))), at = t < a0 + 1.95 ? top : top.clone().lerp(chest, up); if (t >= a0 + 1.95) at.y += .05 * Math.sin(up * Math.PI);
            const k = sp(a0 + .7, a0 + 1.7, t), was = P.hands; hold(A, at, { k: 1, dip: mix(mix(.3, .12, lift), .9, low), up: lift }); if (k < 1) for (const m of ['L', 'R']) { const h = P.hands[m], o = was[m]; if (o) { h.at.lerpVectors(o.at, h.at.clone().add(V(0, .12 * (1 - k), 0)), k); h.f.lerpVectors(o.f, h.f.clone(), k).normalize(); h.n.lerpVectors(o.n, h.n.clone(), k).normalize(); h.pole.lerpVectors(o.pole, h.pole.clone(), k); P.curl[m] = mix(.28, .62, k); } }
            if (t >= a0 + 1.95) { const o = W.prop('log', 0); o.position.copy(at); o.rotation.set(1.9, P.yaw, 0, 'YXZ'); }
          } else give(W, A, 0, t, drop[0], true);
         
        } else if (t < cut[1]) { wait(A, EAST[0] + .35, EAST[1] - .3, -H + .15); Object.assign(Q, { x: WEST[0], z: WEST[1], yaw: H }); Q.hands = {}; give(W, B, 1, t, drop[1]); }
        else if (t < cut[2]) { wait(B, ...WAIT, H - .1, 2); Object.assign(P, { x: NORTH[0], z: NORTH[1], yaw: 0 }); P.hands = {}; give(W, A, 2, t, drop[2]); }
        else { wait(B, ...WAIT, H - .1, 2); wait(A, EAST[0] + .45, -.55, -H + .2); }
      },
      late(t, c, W) { for (const p of [W.priest, W.priest2]) { const k = clamp(Math.max(p.p.lean, p.p.crouch) * 12); if (k > 0) drape(p, .03, k); } },
      shots: [
        { t: [-9, a0], from: [[3.5, 1.75, 5.0], [1.05, .82, 0], 38], to: [[3.2, 1.7, 4.6], [1.15, .76, 0], 38], end: a0, focus: 'priest', tall: { from: [[2.9, 1.8, 6.0], [1.95, .85, .1], 48], to: [[2.8, 1.75, 5.7], [2.0, .82, .1], 48] } },
        { t: [a0, cut[0]], from: [[3.2, 1.7, 4.6], [1.15, .76, 0], 38], to: [[1.7, 2.25, 3.7], [.72, 1.14, 0], 36], focus: 'priest', tall: { from: [[2.8, 1.75, 5.7], [2.0, .82, .1], 48], to: [[1.6, 2.3, 4.0], [.85, 1.10, 0], 46] } },
        { t: [cut[0], cut[1]], from: [[1.0, 2.1, 2.35], [-1.25, 1.28, 0], 38], to: [[.88, 2.05, 2.25], [-1.22, 1.28, 0], 38], focus: [0, 1.25, 0], tall: { from: [[1.6, 2.1, 2.7], [-.35, 1.25, 0], 48], to: [[1.5, 2.05, 2.55], [-.35, 1.25, 0], 48] } },
        { t: [cut[1], cut[2]], from: [[.40, 2.1, 2.7], [.24, 1.30, -.6], 34], to: [[.32, 2.05, 2.55], [.22, 1.30, -.6], 34], focus: [0, 1.25, 0], tall: { from: [[.8, 2.1, 3.3], [0, 1.25, -.5], 46], to: [[.7, 2.05, 3.1], [0, 1.25, -.5], 46] } },
        { t: [cut[2], 99], from: [[1.45, 2.25, 3.2], [.30, 1.22, 0], 38], to: [[1.95, 2.2, 4.2], [.40, 1.25, 0], 38], focus: [0, 1.3, 0], tall: { from: [[1.5, 2.5, 4.0], [.45, 1.15, 0], 48], to: [[1.8, 2.45, 4.9], [.45, 1.2, 0], 48] } },
      ] };
  },
};
