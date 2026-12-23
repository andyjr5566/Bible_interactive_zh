// 壇的北邊：父子牽著公羊走到壇的北邊，地上浮出「北」。鏡頭看孩子、看落在地上的繩子；再回來，羊已經側躺。祭司灑血。
import * as T from 'three';
import { V, cues, sp, lin, mix, during, nods, route, stroll, graze, gaze, reach, clamp, rnd, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
import { marks } from './e.js';
import { drape, kneel } from './f.js';
const STAND = [.30, -3.05], MAN = [-.62, -3.62], SAFE = [3.45, -4.40], WAIT = [1.05, 2.30], EAST = [2.14, .02];
/** 羊側躺的位置 */
export const LAY = [.34, -2.55, -H - .10];
const sheep = route([7.9, -2.35], [5.6, -2.6], [2.8, -3.0], STAND), man = route([6.7, -2.95], [4.4, -3.2], [1.8, -3.58], MAN), kid = route([9.1, -3.0], [6.6, -3.2], [4.4, -3.45], [2.35, -3.62]), off = route([2.35, -3.62], [2.75, -4.02], SAFE);
/** 羊側躺：身體貼地，腿放鬆，頭著地 */
export function laid(W, c = 0) {
  const b = W.ram, B = b.b; W.show(b); b.lie(...LAY, c); const F = V(0, 0, 1).applyQuaternion(b.root.quaternion), S = V(-F.z, 0, F.x);
  for (const [n, g, h] of LOOSE) { const o = B[n], pq = o.parent.getWorldQuaternion(new T.Quaternion()), q = new T.Quaternion().setFromAxisAngle(F, g).multiply(new T.Quaternion().setFromAxisAngle(S, h)); o.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); o.updateMatrixWorld(true); }
}
const LOOSE = [['FrontShoulderR', -.09, 0], ['BackShoulderR', -.09, 0], ['FrontShoulderL', -.03, 0], ['BackShoulderL', -.02, 0], ['Neck1', 0, -.10], ['Neck2', 0, -.13]];   // [骨頭, 腿往下, 頭往下]
/** 沒有人牽的繩子：從羊頭垂到地上，彎彎地躺著。up：羊頭那一端還離地多高 */
export function loose(W, up = 0) {
  W.rope.mesh.visible = true; const a = W.ram.halter(), y = .012, k = 1 - .25 * up; const d = .11 * up; W.rope.set([V(a.x, a.y + up, a.z), V(a.x - .06, .06 + up * .6, a.z + .09), V(a.x - .15, y + up * .15, a.z + .20 * k), V(a.x - .31 + d, y, a.z + .28), V(a.x - .48 + d, y, a.z + .28 - d * .3), V(a.x - .60 + d, y, a.z + .38), V(a.x - .55 + d, y, a.z + .52)]);
}
/* 捧著盆子往壇的側面一潑，和公牛那次一樣 */
const pulse = (t, at) => { const up = sp(at - 2.0, at - 1.1, t), wind = sp(at - .95, at - .28, t), go = sp(at - .24, at + .16, t), back = sp(at + .85, at + 2.0, t); return { up: up * (1 - back), w: wind * (1 - go), s: go * (1 - back) }; };
function toss(P, W, t, c, at) {
  const bowl = W.prop('basin'), { up, w, s } = pulse(t, at), p = P.p, tilt = -.14 * w + .98 * s, level = 1 - .6 * sp(at - .1, at + .3, t); p.bend = .04 - .03 * w + .15 * s; p.lean = .05 * s; p.look = [0, .22 - .10 * up + .02 * s]; p.breath = Math.sin(c * 1.4 + 2);
  const o = P.toWorld(V(0, .98 + .09 * up - .05 * w + .09 * s + .004 * Math.sin(c * 1.6), .335 - .06 * w + .17 * s)), q = new T.Quaternion().setFromEuler(new T.Euler(tilt, p.yaw, 0, 'YXZ')), on = (v) => v.applyQuaternion(q);
  bowl.position.copy(o); bowl.quaternion.copy(q); const f = W.part(bowl, 'basin_f'), r = mix(.62, 1, level); f.visible = true; f.material.side = T.DoubleSide; f.scale.set(r, 1, r); f.position.y = -.052 * (1 - level); f.rotation.x = -tilt * .35;
  for (const [n, k] of [['L', 1], ['R', -1]]) { p.hands[n] = { at: on(V(k * .160, .004, -.085)).add(o), f: on(V(-k * .08, .16, 1)).normalize(), n: on(V(-k * .8, .62, 0)).normalize(), pole: P.vec(V(k * .75, -.7, -.5)), mix: 1 }; p.curl[n] = [.10, .12, .15, .18, .12]; }
  if (t < at - .02 || t > at + .85) return; const from = P.toWorld(V(0, 1.24, .68)), mu = W.fx.drops.mesh.material.uniforms; mu.lit.value.set('#40110b'); mu.col.value.set('#230604');
  W.spray('drops', (n) => { const r = rnd(n, 3), s = (t - at - .04 - .30 * rnd(n, 7)) / (.36 + .10 * r), g = clamp(s); if (s <= 0 || s >= 1) return [0, -9, 0, 0, 0, 0]; const w = (rnd(n, 11) - .5) * .92, y = 1.06 + .20 * (rnd(n, 13) - .5), z = from.clone().add(P.vec(V(1, 0, 0)).multiplyScalar(w * .22)).lerp(V(1.129, y, .34 - w), g); z.y += .55 * g * (1 - g); return [z.x, z.y, z.z, .012 + .020 * r, .9, n]; }, t);
}
export default {
  id: 'm', name: '壇的北邊', light: 'morning', bed: { fire: .07, bgm: .16, wind: .28 },
  build(D) {
    const q = cues(D, 1.0); q.say('r2', .9); q.say('r3', 1.3); q.say('r4', .2); q.wait(2.3, 'rope'); q.wait(2.6, 'still'); q.say('r5', 1.3); const S = q.S;
    const come = [-1.4, 6.9], cutN = S.r3[0] - .75, cutB = S.r4[0] - .55, cutR = S.rope[0], cutL = S.still[0], cutP = S.r5[0] - .35, T1 = S.r5[0] + 1.5; let part = 0;
    return { S, stops: q.stops, len: q.t, shade: () => (part > 3 ? [1.6, .2] : [1.8, -2.2]), labels: [{ text: '北', at: [1.15, .02, -2.12], t: [S.r3[0] - .1, cutB + .1] }],
      sfx: [{ at: .4, n: 'steps', v: .28 }, { at: S.r4[0] + .3, n: 'cloth', v: .2 }, { at: cutR + .55, n: 'cloth', v: .3 }, { at: cutR + 1.0, n: 'thud', v: .2 }, { at: T1 + .12, n: 'splash', v: .32 }],
      act(t, c, W) {
        const { dad, boy, ram, priest: P } = W, A = dad.p, B = boy.p; part = t < cutB ? 0 : t < cutR ? 1 : t < cutL ? 2 : t < cutP ? 3 : 4; this.part = part; this.t = t; W.world.altar({ fire: .7 }); W.show(boy, P); if (part !== 2) W.show(dad, ram); A.breath = Math.sin(c * 1.5); B.breath = Math.sin(c * 1.9 + 1);
        // 祭司在壇的南邊等；後來捧著盆子站在東面
        if (part < 4) priestWaits(W, c, ...WAIT, 2.5); else { Object.assign(P.p, { x: EAST[0], z: EAST[1], yaw: -H + .10 }); toss(P, W, t, c, T1); }
        marks(W, [lin(T1 + .34, T1 + 3.6, t) ** .7 * .62, 0, part > 3 ? .62 : 0]);
        if (part < 2) {
          graze(ram, sheep, ...come, t, { to: -H, turn: .8 }); ram.turn = .10 * Math.sin(c * .5); ram.nod = .06 * Math.sin(c * .9); ram.pose(c);
          stroll(A, man, come[0], come[1] - .1, t, { to: .55, stride: .54 }); A.hands.L = { at: dad.toWorld(V(.27, .92, .22)), f: dad.vec(V(.1, -.3, 1)), n: dad.vec(V(-1, -.1, -.1)), pole: dad.vec(V(.8, -.5, -.7)) }; A.curl.L = .82;
          const stop = sp(come[1] - .6, come[1] + .5, t), g = gaze(dad, V(B.x, 1, B.z)); A.look = [.5 * stop, .12];
        } else { laid(W, c); if (part === 2) ram.root.visible = false; Object.assign(A, { x: LAY[0] - .12, z: LAY[1] - 1.24, yaw: -.10, bend: .44, lean: .20, look: [-.10, .30], breath: Math.sin(c * 1.2) * 1.4 }); kneel(dad, .6); reach(dad, 'R', V(LAY[0] - .26, .385, LAY[1] - .74), { f: [-.05, -.15, 1], n: [0, -1, -.15], curl: .16 }); reach(dad, 'L', dad.toWorld(V(.17, .50, .20)), { f: [-.2, -.5, 1], n: [-.2, -1, -.3], curl: .25 }); }
        // 孩子：跟著走一段，自己退到遠一點的地方，轉開，低下頭
        const g0 = S.r3[0] + .4, g1 = S.r3[1] + .2, away = sp(cutB + .5, cutB + 2.1, t), low = sp(cutB + 1.5, cutB + 3.4, t);
        if (t < g0 - .6) stroll(B, kid, come[0] + .1, come[1] + .1, t, { to: -H, stride: .40 }); else stroll(B, off, g0, g1, t, { from: -H, to: -.55, stride: .38, turn: 1.0 });
        if (t > cutB) { Object.assign(B, { x: SAFE[0], z: SAFE[1], yaw: mix(-.55, .62, away), walk: null }); if (away > 0 && away < 1) B.walk = { phase: away, stride: .3, amt: .45 * Math.sin(away * Math.PI) }; }
        B.look = [mix(t < cutB ? -.1 : -.62, .10, away), mix(-.02, .52, low)]; B.bend = .02 + .12 * low; const hug = t < cutB ? sp(g1 - .8, g1, t) : 1;
        for (const [n, x] of [['L', .05], ['R', -.05]]) if (hug > 0) { B.hands[n] = { at: boy.toWorld(V(x, .70 + .03 * low, .175 - .01 * low)), f: boy.vec(V(-Math.sign(x) * .8, .35, .35)), n: boy.vec(V(-Math.sign(x) * .1, -.2, -1)), pole: boy.vec(V(Math.sign(x), -.7, -.2)), mix: hug }; B.curl[n] = .45 + .2 * low; }
      },
      late(t, c, W) { if (this.part < 2) W.lead(c, W.ram); else { loose(W, this.part === 2 ? .42 * (1 - sp(cutR + .2, cutR + 1.15, t)) : 0); if (W.dad.root.visible) drape(W.dad); } },
      shots: [
        { t: [-9, cutN], from: [[9.9, 2.3, .3], [1.6, .8, -1.75], 38], to: [[7.4, 2.5, .2], [.6, .7, -1.9], 38], focus: 'dad', tall: { from: [[13.2, 4.2, -1.3], [1.0, 1.0, -1.40], 52], to: [[12.2, 4.7, -1.3], [.6, .9, -1.35], 52] } },
        { t: [cutN, cutB], from: [[8.3, 5.0, -.4], [0, .50, -1.0], 40], to: [[7.9, 5.2, -.5], [0, .45, -1.05], 40], focus: [1, 0, -2.4], ap: .5, tall: { from: [[10.8, 8.0, -1.1], [.2, .9, -1.2], 50], to: [[10.4, 8.2, -1.1], [.2, .9, -1.2], 50] } },
        { t: [cutB, cutR], from: [[4.05, .95, -2.40], [3.40, .80, -4.40], 34], to: [[4.00, .92, -2.50], [3.40, .77, -4.40], 34], focus: 'boy', tall: { from: [[4.1, .98, -2.15], [3.42, .86, -4.40], 44], to: [[4.05, .95, -2.25], [3.42, .83, -4.40], 44] } },
        { t: [cutR, cutL], from: [[-1.0, .82, -1.98], [-.46, .0, -3.0], 27], to: [[-.96, .79, -2.02], [-.46, .0, -3.0], 27], focus: () => V(-.45, .02, -3.05), tall: { from: [[-1.0, 1.05, -1.86], [-.52, .0, -2.98], 36], to: [[-.97, 1.02, -1.89], [-.52, .0, -2.98], 36] } },
        { t: [cutL, cutP], from: [[1.55, 1.28, -1.46], [.16, .38, -3.18], 42], to: [[1.35, 1.24, -1.46], [.12, .38, -3.18], 42], focus: 'dad', tall: { from: [[1.75, 1.75, -1.36], [.22, .42, -3.1], 58], to: [[1.6, 1.7, -1.36], [.18, .42, -3.1], 58] } },
        { t: [cutP, 99], from: [[3.65, 1.72, 3.05], [1.42, 1.03, .10], 34], to: [[3.45, 1.66, 2.85], [1.30, 1.02, .12], 34], focus: 'priest', tall: { from: [[3.9, 1.78, 3.5], [1.68, 1.0, .10], 44], to: [[3.7, 1.70, 3.3], [1.56, 1.0, .12], 44] } },
      ] };
  },
};
