import { Quaternion } from 'three';
import { V, sp, mix, rnd } from '../../film/kit.js';
import { person, look, low, hand, walkTo, shot, EAST, WEST } from '../ordination/stage.js';
import { lay } from '../peace/stage-ab.js';
export { person, look, low, hand, walkTo, shot, EAST, WEST };

// 前排八個細的人偶：北邊一群（年輕的爸爸在裡面），南邊一群；都離火道三公尺以上。
export const FRONT = [
  [-9.3, -5.0, .1], [-9.6, -6.5, -.2], [-7.2, -4.8, .25], [-7.1, -6.4, -.1],
  [-9.3, 5.0, -.15], [-9.6, 6.5, .2], [-7.0, 4.9, -.25], [-6.9, 6.4, .1],
];
// 後面的簡單人群：兩三個一小群，前後左右錯開，不排成格子。南北輪流，手機少畫一半時兩邊都有。
export const BACK = (() => {
  const side = (s) => {
    const out = [];
    const heads = [[-10.9, 7.3], [-8.3, 7.9], [-5.7, 6.9], [-3.2, 8.0], [-.9, 7.1], [-9.4, 9.3], [-4.6, 9.4]];
    for (let c = 0; out.length < 15; c++) {
      const [hx, hz] = heads[c % 7], n = 2 + ((c + (s > 0 ? 1 : 0)) % 3 === 0 ? 1 : 0);
      for (let j = 0; j < n && out.length < 15; j++) {
        const x = hx + [0, .78, .25][j] + .5 * (rnd(c * 3 + j, 3 + s) - .5) + (s > 0 ? .4 : 0);
        const z = s * (Math.min(9.9, hz + .9) + [0, .3, .82][j] + .45 * (rnd(c * 3 + j, 9 + s) - .5));
        out.push([x, z, .5 * (rnd(c * 3 + j, 7 + s) - .5), Math.max(0, (x + 11) / 3 + (Math.abs(z) - 7) * .5)]);
      }
    }
    return out;
  };
  const n = side(-1), m = side(1);
  return n.flatMap((q, i) => [q, m[i]]);
})();
export const DAD = V(17.7, 0, -.06), BOY = V(17.62, 0, .6);
export const TARGET = V(0, 1.5, 0);
export function dress(W) { W.dress(5); W.dressSons(true); }
/** target 大家面向哪裡；enter 走進來的時間（只有幾個人偶在走）；bow 俯伏開始後幾秒 */
export function people(W, t, { enter = 1e3, bow = -1e3, target = TARGET, wind = 1 } = {}) {
  W.eighthRamp();
  W.eighthCrowd(BACK, t, target, bow);
  W.eighthFront.forEach((p, i) => {
    const [x, z, turn] = FRONT[i]; W.show(p);
    // 俯伏時大家順著東西向趴下（稍微朝中間），身子才不會互相壓到
    const down = sp(-1.5, .2, bow), facing = mix(Math.atan2(target.x - x, target.z - z) + turn * .6, WEST + (z < 0 ? .22 : -.22) + turn * .2, down);
    person(p, V(x, 0, z), facing, t, i * 1.7); p.bowed = 0;
    // 三個人走進來，其他人一開始就站好
    const late = [3, 6, 7].indexOf(i);
    if (late >= 0 && enter < 1e3) walkTo(p.p, [[x + 7 + late, z * 1.12], [x + 3, z * 1.06], [x, z]], sp(late * 1.2, 11 + late * 1.6, enter), WEST, facing, { stride: .5 });
    look(p, target.clone().add(V(.5 * Math.sin(t * .31 + i * 2.6), 0, .5 * Math.cos(t * .23 + i))), t); p.p.wind = .045 * wind * Math.sin(t * 1.4 + i);
    const b = bow - (i % 4) * .12 - rnd(i, 6) * .15;
    if (b > 0) prostrate(p, b);
    else if (!i) hand(p, 'R', p.toWorld(V(-.13, .89, .13)), .95, .65);
  });
}
/** 俯伏：先跪下，手撐地，再低頭，額頭碰地 */
export function prostrate(p, b) {
  const kneel = sp(0, .9, b), brace = sp(.7, 1.6, b), down = sp(1.5, 2.7, b);
  low(p, kneel); p.p.lean = .18 * kneel + .55 * brace + .62 * down; p.p.bend = .06 * kneel + .14 * brace + .38 * down;
  p.p.crouch = .13 * kneel + .11 * brace + .085 * down; p.bowed = sp(.6, 1.9, b);
  p.p.look = [0, .1 * brace + .15 * down]; p.p.tilt = 0; p.p.shift = 0; p.p.wind = 0;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const at = p.toWorld(V(s * mix(.16, .2, down), mix(.36, .05, brace), mix(.2, .5, brace) + .14 * down).multiplyScalar(p.k));
    lay(p, n, at, p.vec(V(-s * .12, -.1, 1)).toArray(), [0, -1, 0], .08, brace);
  }
}
export function priests(W, t, a = V(1.9, 0, .25), m = V(2.8, 0, -.35), yaw = WEST, sons = [[2.5, -2.1], [2.55, 2.25], [3.4, -2.2], [3.45, 2.35]]) {
  dress(W); W.show(W.aaron, W.moses, ...W.sons);
  person(W.aaron, a, yaw, t); person(W.moses, m, yaw, t, 2);
  W.sons.forEach((p, i) => { const [x, z] = sons[i]; person(p, V(x, 0, z), Math.atan2(a.x - x, a.z - z), t, i); look(p, a.clone().setY(1.2), t); });
}
export function bless(p, k, t, both = true) {
  for (const [n, s] of [['R', -1], ['L', 1]]) {
    if (!both && n === 'L') continue;
    const at = p.toWorld(V(s * .54, 1.56 + .012 * Math.sin(t * 2), .29).multiplyScalar(p.k));
    lay(p, n, at, p.vec(V(s * .12, .96, .18)).toArray(), p.vec(V(0, .12, 1)).toArray(), .05, k);
  }
}
export function offering(W, k = 0) {
  if (k >= 1) return;
  for (const [i, name, x, z] of [[0, 'fat', -.28, .15], [1, 'chunk', .26, -.27], [2, 'chunk', -.25, -.24]]) {
    const o = W.prop(name, i); o.position.set(x, 1.44 - .2 * k, z); o.scale.setScalar(1.25 * (1 - .9 * k));
    o.rotation.y = i * 1.8;
    W.eighthChar(o, sp(0, .55, k));
  }
}
export const still = (a, b, wide, tall = wide) => shot(a, b, wide, wide, tall, tall);

/** 跪坐時兩手平貼在自己的大腿上：照擺好姿勢後的大腿位置放手，身子就不會歪 */
export function thighs(p, up = .082, k = 1) {
  p.p.hands = {}; p.pose(0, true);
  for (const n of 'LR') {
    const hip = p.at('leg' + n), knee = p.at('shin' + n), dir = knee.clone().sub(hip).setY(0).normalize();
    const at = hip.clone().lerp(knee, .62); at.y += up;
    lay(p, n, at, [dir.x, -.16, dir.z], [0, -1, 0], .16, k);
  }
}

/** 俯伏時衣襬順著小腿往後蓋住，不向兩邊攤開。要在木偶擺好姿勢以後（late）叫 */
export function robes(W) {
  for (const p of W.eighthFront) {
    const k = p.bowed; if (!k || !p.root.visible) continue;
    const hips = p.b.hips.getWorldQuaternion(new Quaternion()).invert(), turn = new Quaternion().setFromAxisAngle(V(0, 1, 0), p.p.yaw);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, dir = V(.13 * Math.cos(a), -.34, -1).normalize().applyQuaternion(turn).applyQuaternion(hips);
      p.b['sk' + i].quaternion.slerp(new Quaternion().setFromUnitVectors(V(0, -1, 0), dir), k);
    }
    p.root.updateMatrixWorld(true);
  }
}
