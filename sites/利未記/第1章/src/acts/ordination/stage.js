// 承接聖職共用：會幕門口的位置、人怎麼站、走和轉身、鏡頭。
// 座標：壇在原點，+x 東（院門 x=14.4），會幕門 x=-14.8，洗濯盆 (-7.2, 0)。
import { V, gaze, nods, route } from '../../film/kit.js';
import { lay } from '../peace/stage-ab.js';

export const LAVER = V(-7.2, 0, 0), DOOR = V(-14.8, 0, 0);
export const EAST = Math.PI / 2, WEST = -Math.PI / 2;

export function person(p, at, yaw, t, phase = 0) {
  Object.assign(p.p, { x: at.x, y: at.y, z: at.z, yaw, breath: Math.sin(t * 1.43 + phase), shift: .008 * Math.sin(t * .8 + phase) });
}
export function look(p, at, t, line, nod = .07) { p.p.look = gaze(p, at, .95); p.p.look[1] += nod * nods(t, line); }
/** 跪坐 k 0～1 */
export function low(p, k, bend = .08) { Object.assign(p.p, { kneel: k, crouch: .13 * k, lean: .18 * k, bend: bend * k }); }
/** 手心放到世界座標 at；under 手心朝上，不然手心朝身體中線 */
export function hand(p, n, at, k = 1, curl = .3, under = false) {
  const s = n === 'L' ? 1 : -1;
  lay(p, n, at, p.vec(V(-s * .12, -.15, 1)).toArray(), under ? [0, 1, 0] : p.vec(V(-s, -.12, 0)).toArray(), curl, k);
}
/** 兩手放在腿上（跪坐時） */
export function lap(p, t, k = 1) { for (const [n, s] of [['L', 1], ['R', -1]]) hand(p, n, p.toWorld(V(s * .14, .36 + .005 * Math.sin(t * 1.3 + s), .2)), k, .22, true); }
export const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/** 原地轉身（腳跟著踏）。k 0～1 */
export function turn(p, from, to, k) {
  p.yaw = from + (near(from, to) - from) * smooth(k);
  const amt = k > 0 && k < 1 ? .45 * Math.sin(Math.PI * k) : 0;
  p.walk = amt > .02 ? { phase: k * 2.2, stride: .4, amt } : null;
}
const roads = new Map();
/** 沿 [x, z] 走過去，k 0～1。from／to 是出發、到了以後面向哪裡；back 倒退著走（臉一直朝 from→to） */
export function walkTo(p, pts, k, from, to, { back = false, stride = .6 } = {}) {
  const key = pts.join(); let r = roads.get(key); if (!r) roads.set(key, r = route(...pts));
  const u = Math.max(0, Math.min(1, k)), e = u < .2 ? u * u / .32 : u > .8 ? 1 - (1 - u) * (1 - u) / .32 : .125 + (u - .2) * 1.25;
  const d = e * r.L, [x, z, dir] = r.at(d); p.x = x; p.z = z;
  let yaw;
  if (back) yaw = from + (near(from, to) - from) * smooth(u);
  else { const a = near(from, dir), h = from + (a - from) * smooth(u / .3); yaw = h + (near(h, to) - h) * smooth((u - .7) / .3); }
  p.yaw = yaw;
  const amt = u > 0 && u < 1 ? Math.min(1, u / .15, (1 - u) / .15) : 0;
  p.walk = amt > .02 ? { phase: (back ? -d : d) / stride, stride, amt } : null;
}
export function shot(a, b, from, to, tallFrom = from, tallTo = tallFrom) { return { t: [a, b], from, to, tall: { from: tallFrom, to: tallTo }, ap: .4 }; }

// 會眾：會幕門前面左右兩邊，臉朝中間。[x, z, 朝向]
const SOUTH = [[-10.0, 3.35, 3.0], [-10.95, 3.8, -2.9], [-9.7, 4.45, 3.1], [-11.35, 4.85, -2.7]];
const NORTH = [[-10.1, -3.35, -.4], [-10.95, -3.95, -.55], [-9.7, -4.5, -.35], [-11.3, -5.0, -.6]];
/** 站著看的百姓。south／north 要不要那一邊；dad 是從前的爸爸站在前排；look 大家看哪裡 */
export function crowd(W, t, { south = true, north = true, dad = true, at = V(-11.8, 1.3, 0) } = {}) {
  const seats = [];
  if (south) seats.push(...SOUTH.slice(dad ? 1 : 0));
  if (north) seats.push(...NORTH);
  // 南、北輪流分，手機人少時兩邊都有人
  const order = south && north ? seats.map((_, i) => { const half = dad ? 3 : 4; return i % 2 ? seats[half + (i >> 1)] : seats[i >> 1]; }) : seats;
  W.folk.forEach((p, i) => {
    const s = order[i]; if (!s) return;
    W.show(p); person(p, V(s[0], 0, s[1]), s[2], t, i * 1.7); look(p, at, t);
    p.p.look[0] = Math.max(-.6, Math.min(.6, p.p.look[0] + .25 * Math.sin(t * .37 + i * 2.6)));
  });
  if (dad && south) { const s = SOUTH[0]; W.show(W.youngDad); person(W.youngDad, V(s[0], 0, s[1]), s[2], t, 4); look(W.youngDad, at, t); }
  // 後面的人
  let n = 0;
  for (const side of [south ? 1 : 0, north ? -1 : 0]) {
    if (!side) continue;
    for (let i = 0; i < 14; i++) {
      const o = W.prop('crowd', n++), x = -10.2 - (i % 4) * .85 - (i >> 2) * .15, z = side * (5.6 + (i >> 2) * .8 + (i % 3) * .17);
      o.position.set(x, 0, z); o.rotation.y = Math.atan2(-11.8 - x, -z); o.scale.setScalar(.95 + .09 * ((i * 7) % 5) / 4);
    }
  }
}
/** 會幕門口站一排：兒子、兒子、亞倫、摩西、兒子、兒子（z 由北到南） */
export function row(W, t, { x = -11.9 } = {}) {
  const { moses, aaron, sons } = W; W.show(moses, aaron, ...sons);
  [[sons[0], -2.15], [sons[1], -1.35], [aaron, -.5], [moses, .5], [sons[2], 1.35], [sons[3], 2.15]].forEach(([p, z], i) => {
    person(p, V(x, 0, z), EAST, t, i * 1.3); p.p.look = [.16 * Math.sin(t * .4 + i * 2), .02];
  });
}
