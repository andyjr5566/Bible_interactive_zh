import * as T from 'three';
import { V, sp, lin, mix, gaze, route, stroll, rnd } from '../../film/kit.js';
import { hand, fingertip } from '../grain/scenes/a.js';
import { armDir, turn } from '../../film/rig.js';

export const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export function idle(p, c, i = 0) {
  p.p.breath = Math.sin(c * (1.4 + .13 * i) + i * 2);
  p.p.shift = .012 * Math.sin(c * .63 + i * 2);
  p.p.roll = .014 * Math.sin(c * .52 + i);
}
export function stand(p, x, z, yaw, c, i = 0) {
  Object.assign(p.p, { x, z, yaw }); idle(p, c, i);
}
export function watch(p, at, t, cue) {
  p.p.look = gaze(p, at);
  if (cue && t >= cue[0] && t <= cue[1]) p.p.look[1] += .055 * Math.sin((t - cue[0]) * 4) * Math.sin(Math.PI * lin(...cue, t));
}
export function localHand(p, n, x, y, z, f, normal, curl = .3) {
  hand(p, n, p.toWorld(V(x, y, z)), p.vec(V(...f)), p.vec(V(...normal)), curl);
}
export function setProp(W, name, at, i = 0) {
  const o = W.prop(name, i); o.position.copy(at); return o;
}
export function shot(a, b, from, to, tallFrom, tallTo = tallFrom, focus = from[1]) {
  return { t: [a, b], from, to, tall: { from: tallFrom, to: tallTo }, focus, ap: .25 };
}
// 遠路保持起步及末段的正常速度，中間加快，腳步相位仍按實際位移。
export function longWalk(p, r, a, b, t, opts) {
  const u = lin(a, b, t), edge = .15, slow = .48, fast = (1 - edge * slow) / (1 - edge);
  const integral = u < edge ? slow * u + (fast - slow) * u * u / (2 * edge) : u > 1 - edge ? 1 - (slow * (1 - u) + (fast - slow) * (1 - u) ** 2 / (2 * edge)) : fast * u - (fast - slow) * edge / 2;
  return stroll(p, r, a, b, mix(a, b, integral), opts);
}
export function bowl(W, p, c, at = p.toWorld(V(.14, 1.00 + .004 * Math.sin(c * 2), .30))) {
  const o = setProp(W, 'bowl', at); o.rotation.y = p.p.yaw;
  W.part(o, 'bowl_f').visible = true;
  hand(p, 'L', at.clone().add(V(0, -.01, 0)), p.vec(V(0, 0, 1)), V(0, 1, 0), .12);
  return at;
}
// 食指伸直，以指尖而非手腕為接觸點。
export function point(p, at, f, n) {
  const d = armDir(-1), out = V(0, 0, 1).cross(d).negate(); if (out.x > 0) out.negate();
  const palm = out.clone().negate(), a = p.rest.f0aR, b = p.rest.f0bR;
  const grab = a.clone().sub(p.rest.handR);
  grab.addScaledVector(b.clone().sub(a), 1.9);
  const q = turn(d, palm, f.clone().normalize(), n.clone().normalize());
  p.p.hands.R = { at: at.clone().sub(grab.clone().applyQuaternion(q)), grab, f: f.clone().normalize(), n: n.clone().normalize(), pole: p.vec(V(-.8, -.7, -.25)) };
  p.p.curl.R = [0, .85, .85, .85, .65];
}
export function horn(center, sx, sz, radius, height, mesh) {
  const out = V(sx, 0, sz).normalize(), mid = center.clone().add(V(sx * radius, height, sz * radius));
  const ray = new T.Raycaster(mid.clone().addScaledVector(out, .5), out.clone().negate(), 0, .85);
  const hit = mesh && ray.intersectObject(mesh, true)[0];
  return { at: hit ? hit.point : mid.clone().addScaledVector(out, .035), out: hit?.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : out };
}
export function dab(W, h, i, scale = 1, glow = 0) {
  const o = setProp(W, 'dab', h.at.clone().addScaledVector(h.out, .002), i);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), h.out); o.scale.setScalar(scale);
  if (glow > 0) W.flame(h.at.clone().add(V(0, .04, 0)), .11 * glow, 90 + i);
}
export function smear(p, at, h, elapsed, duration) {
  const u = elapsed / duration, dip = at.clone().add(V(0, .065, 0)), outward = h.out.clone();
  const ready = p.toWorld(V(-.19, 1.22, .23));
  const tip = u < .25 ? ready.clone().lerp(dip, sp(0, .25, u)) : u < .72 ? dip.clone().lerp(h.at, sp(.25, .72, u)).add(V(0, .10 * Math.sin(Math.PI * lin(.25, .72, u)), 0)) : h.at.clone().lerp(ready, sp(.84, 1, u));
  const f = V(0, -1, 0).lerp(outward.clone().negate(), sp(.25, .64, u) * (1 - sp(.84, 1, u))).normalize();
  point(p, tip, f, p.vec(V(1, 0, 0)));
  return u >= .72;
}
export function fingerBlood(W, p, i = 50) {
  const o = setProp(W, 'dab', fingertip(p, 'R'), i); o.scale.setScalar(.23);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), p.handDir('R'));
}
// 線段只依目前點選後經過的時間繪製，重播與任意順序均一致。
const lines = new WeakMap();
export function trail(W, i, path, k) {
  if (!lines.has(W)) {
    const m = new Map(); lines.set(W, m); W.onReset(() => { for (const o of m.values()) o.visible = false; });
  }
  const cache = lines.get(W), length = path.L * k;
  for (let j = 0; j < Math.ceil(length / .18); j++) {
    const key = i * 1000 + j; let o = cache.get(key);
    if (!o) { o = new T.Mesh(new T.BoxGeometry(.09, .008, 1), new T.MeshBasicMaterial({ color: '#751d1c' })); W.world.set.parent.add(o); cache.set(key, o); }
    const [x, z] = path.at(j * .18), [xx, zz] = path.at(Math.min(length, (j + 1) * .18));
    o.visible = true; o.position.set((x + xx) / 2, .014, (z + zz) / 2); o.rotation.y = Math.atan2(xx - x, zz - z); o.scale.z = Math.hypot(xx - x, zz - z) + .012;
  }
}

