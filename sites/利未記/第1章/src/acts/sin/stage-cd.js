// c、d 兩段自己的小工具：地上的紅線、壇角的亮光、會幕裡面的補光。
import * as T from 'three';
import { V, sp, lin } from '../../film/kit.js';
import { point } from './stage.js';
import { makeFlames } from '../../film/flame.js';

const lines = new WeakMap();
/** 地上的紅線：從路的起點畫到第 k 成。只看 k，重播、任意順序都一樣 */
export function redLine(W, i, path, k) {
  if (!lines.has(W)) {
    const m = new Map(), mat = new T.MeshBasicMaterial({ color: '#8e1512' }), geo = new T.BoxGeometry(.15, .008, 1); lines.set(W, { m, mat, geo });
    W.onReset(() => { for (const o of m.values()) o.visible = false; });
  }
  const { m, mat, geo } = lines.get(W), length = path.L * k, step = .3;
  for (let j = 0; j < Math.ceil(length / step); j++) {
    const key = i * 1000 + j; let o = m.get(key);
    if (!o) { o = new T.Mesh(geo, mat); W.world.set.parent.add(o); m.set(key, o); }
    const [x, z] = path.at(j * step), [xx, zz] = path.at(Math.min(length, (j + 1) * step));
    o.visible = true; o.position.set((x + xx) / 2, .016 + i * .001, (z + zz) / 2); o.rotation.y = Math.atan2(xx - x, zz - z); o.scale.z = Math.hypot(xx - x, zz - z) + .04;
  }
}

const lamps = new WeakMap();
/** 會幕裡面的補光：借院子裡燔祭壇的火光（不另外加燈，畫面才不會頓一下），換段時放回原位 */
export function fill(W, at, amt) {
  let o = lamps.get(W);
  if (!o) {
    o = W.world.set.parent.children.find((q) => q.isPointLight && q.distance === 7 && Math.abs(q.position.y - 1.75) < .01);
    if (!o) return;
    lamps.set(W, o); const color = o.color.clone();
    W.onReset(() => { o.position.set(0, 1.75, 0); o.color.copy(color); });
  }
  W.world.altar({ fire: amt, smoke: 0 }); o.position.copy(at); o.color.set('#ffd6a6');
}

const fires = new WeakMap();
/** 壇角上的亮光：at 世界座標、size 高度 */
export function glow(W, at, size, i) {
  if (size <= .005) return;
  let f = fires.get(W);
  if (!f) { f = makeFlames(W.world.set.parent); fires.set(W, f); W.onReset(() => f.hide()); }
  f(at, size, i);
}

/** 蘸血、抹在角上。指尖順著手臂的方向伸出去，手腕不用硬折（回傳是否已經抹到） */
export function daub(P, bowlAt, h, elapsed, duration) {
  const u = elapsed / duration, dip = bowlAt.clone().add(V(0, .06, 0)), ready = P.toWorld(V(-.2, 1.2, .3));
  const tip = u < .25 ? ready.clone().lerp(dip, sp(0, .25, u)) : u < .72 ? dip.clone().lerp(h.at, sp(.25, .72, u)).add(V(0, .1 * Math.sin(Math.PI * lin(.25, .72, u)), 0)) : h.at.clone().lerp(ready, sp(.84, 1, u));
  const f = tip.clone().sub(P.toWorld(V(-.2, 1.38, -.02))).normalize();
  point(P, tip, f, P.vec(V(1, 0, 0)));
}
