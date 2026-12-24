// 開場三段共用：營地的位置、人怎麼坐站、鏡頭怎麼對準。
import * as T from 'three';
import { V, gaze, nods, mix } from '../../film/kit.js';
import { lay } from '../peace/stage-ab.js';

export const HOME = V(30.2, 0, -5.9), YAW = -.42, WEST = -Math.PI / 2;
export const local = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), YAW).add(HOME);
export const CLOUD = V(-21.4, 5.6, 0);

/** 父子家門口和旁邊的幾頂帳棚 */
export function homes(W) {
  const put = (i, at, yaw) => { const o = W.prop('home', i); o.position.copy(at); o.rotation.y = yaw; };
  put(0, HOME, YAW);
  for (const [i, x, z, yaw] of [[1, 24, -10, -.3], [2, 22, 8, .2], [3, 34, 4, -.8], [4, 38, -11, .5], [5, 18, -12, .3]]) put(i, V(x, 0, z), yaw);
}
/** 遠景：一圈一圈的帳棚、乾淨的院子、壇上沒有火 */
export function camp(W) {
  W.world.altar({ fire: 0, smoke: 0, logs: false });
  W.rings(); homes(W);
}
/** 相機在 from，要讓 at 落在畫面的 (nx, ny)（-1～1，往右、往上為正），回傳鏡頭該看的點 */
export function aim(from, at, nx, ny, fov, aspect) {
  const d = at.clone().sub(from), dist = d.length(), h = Math.tan(fov * Math.PI / 360);
  const yaw = Math.atan2(d.x, d.z) + Math.atan(nx * h * aspect), pitch = Math.asin(d.y / dist) - Math.atan(ny * h);
  return from.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist));
}
/** 一個鏡頭。wide／tall 各是 [起點相機, 終點相機, 主角位置, nx, ny, 視角] */
export function shot(a, b, wide, tall, o = {}) {
  const side = ([p, q, at, nx, ny, fov], aspect, k) => ({ from: [p.toArray(), aim(p, at, nx, ny, fov * k, aspect).toArray(), fov], to: [q.toArray(), aim(q, at, nx, ny, fov * k, aspect).toArray(), fov] });
  return { t: [a, b], ...side(wide, 2.25, .92), tall: side(tall, .64, 1), ap: .5, ...o };
}
export function person(p, at, yaw, t, phase = 0) {
  Object.assign(p.p, { x: at.x, y: at.y, z: at.z, yaw, breath: Math.sin(t * 1.43 + phase), shift: .008 * Math.sin(t * .62 + phase) });
}
export function look(p, at, t, line, nod = .07) { p.p.look = gaze(p, at, .9); p.p.look[1] += nod * nods(t, line); }
/** 跪坐 k 0～1 */
export function low(p, k, bend = .08) { Object.assign(p.p, { kneel: k, crouch: .13 * k, lean: .18 * k, bend: bend * k }); }
/** 手心放到世界座標 at，手心朝上（under）或朝身體中線 */
export function hand(p, n, at, k = 1, curl = .3, under = false) {
  const s = n === 'L' ? 1 : -1;
  lay(p, n, at, p.vec(V(-s * .12, -.15, 1)).toArray(), under ? [0, 1, 0] : p.vec(V(-s, -.12, 0)).toArray(), curl, k);
}
/** 兩手放在腿上。k 是從這個位置回到垂下的程度 */
export function lap(p, y, z, w, k, t) {
  for (const [n, s] of [['L', 1], ['R', -1]]) lay(p, n, p.toWorld(V(s * w, y + .004 * Math.sin(t * 1.4), z)), p.vec(V(-s * .25, -.25, 1)).toArray(), [0, -1, 0], .22, k);
}
/** 站著時雙手在腹前交疊 */
export function fold(p, k = 1) {
  for (const [n, s] of [['L', 1], ['R', -1]]) lay(p, n, p.toWorld(V(s * .022, 1.00 + (s > 0 ? .012 : -.012), s > 0 ? .235 : .212)), p.vec(V(-s, -.42, .05)).toArray(), p.vec(V(0, 0, -1)).toArray(), .32, k);
}
/** 站在院門外看的百姓。seats 是 [x, z, 偏轉] */
export function crowd(W, seats, t) {
  W.folk.forEach((p, i) => {
    const s = seats[i]; if (!s) return;
    W.show(p); person(p, V(s[0], 0, s[1]), WEST + s[2], t, i * 1.7);
    const up = CLOUD.clone(); up.z += 3 * Math.sin(i * 2.1);
    look(p, up, t); p.p.look[1] += .03 * Math.sin(t * .5 + i);
    p.p.look[0] += .22 * Math.max(0, Math.sin(t * .31 + i * 2.6) - .7) * (i % 2 ? 1 : -1);
  });
}
export const SEATS = [[20.1, -.9, .08], [20.3, -2.4, .12], [21.4, -1.6, 0], [19.9, -3.9, .2], [21.6, -3.2, .1], [22.9, -2.6, .05], [20.4, 3.9, -.14], [21.8, -4.6, .2], [23.4, -4.0, .1], [23.9, -1.4, .02]];
export { mix };
