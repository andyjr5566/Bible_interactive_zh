// c、d 兩段共用：壇前的木板和上面三樣東西、祭司捧盆、看著的父子。
import * as T from 'three';
import { V, sp, H } from '../../film/kit.js';

/** 木板的中心（長邊沿南北，東邊的鏡頭看過去三樣左右排開） */
export const BOARD = V(3.40, .018, .40);
export const TOP = BOARD.y + .035;
/** 三樣東西：名字、在木板上的 z、半寬、厚、放到壇上哪裡 */
export const ITEMS = [
  { n: 'suet', z: .18, w: .13, h: .05, altar: V(.90, 1.458, .30) },
  { n: 'kidneys', z: .42, w: .082, h: .05, altar: V(.90, 1.500, .30) },
  { n: 'fattail', z: .65, w: .12, h: .09, altar: V(.88, 1.458, -.36) },
];
export function board(W) {
  const mat = W.prop('mat'); mat.position.set(BOARD.x, 0, BOARD.z); mat.rotation.y = H;
  const b = W.prop('board'); b.position.copy(BOARD); b.rotation.y = H;
}
export function onBoard(W, i) { const q = ITEMS[i], o = W.prop(q.n); o.position.set(BOARD.x, TOP, q.z); o.rotation.y = H; return o; }

/** 祭司兩手捧銅盆。at 是盆子的位置（世界座標），tilt 往前倒多少 */
export function basinHold(W, P, at, { tilt = 0, level = 1, mixK = 1, i = 0 } = {}) {
  const bowl = W.prop('basin', i), q = new T.Quaternion().setFromEuler(new T.Euler(tilt, P.p.yaw, 0, 'YXZ')), on = (v) => v.applyQuaternion(q);
  bowl.position.copy(at); bowl.quaternion.copy(q);
  const f = W.part(bowl, 'basin_f'); f.visible = level > .03; if (f.material.side !== T.DoubleSide) { f.material.side = T.DoubleSide; f.material.needsUpdate = true; }
  const r = .62 + .38 * level; f.scale.set(r, 1, r); f.position.y = -.052 * (1 - level); f.rotation.x = -tilt * .35;
  for (const [n, k] of [['L', 1], ['R', -1]]) { P.p.hands[n] = { at: on(V(k * .160, .004, -.085)).add(at), f: on(V(-k * .08, .16, 1)).normalize(), n: on(V(-k * .8, .62, 0)).normalize(), pole: P.vec(V(k * .75, -.7, -.5)), mix: mixK }; P.p.curl[n] = [.10, .12, .15, .18, .12]; }
  return bowl;
}
/** 兩手放在身前 */
export function folded(P, y, z, k = 1) { if (k <= 0) return; for (const [n, s] of [['L', 1], ['R', -1]]) { P.p.hands[n] = { at: P.toWorld(V(s * .055, y + (s > 0 ? .02 : 0), z)), f: P.vec(V(-s, .12, .3)), n: P.vec(V(0, 0, -1)), pole: P.vec(V(s, -.8, -.2)), mix: k }; P.p.curl[n] = .30; } }
/** 站著的人一點點重心移動 */
export function alive(p, c, i = 0) { p.p.breath = Math.sin(c * (1.4 + i * .2) + i * 2); p.p.roll = .012 * Math.sin(c * .7 + i * 1.7); }
export const faceTo = (x, z, tx = 0, tz = 0) => Math.atan2(tx - x, tz - z);
export const ramp = (a, b, t) => sp(a, b, t);
