// a、b 兩段用：往兩邊收起的院門、壇角上指定哪一面抹血。
import * as T from 'three';
import { V, sp, lin } from '../../film/kit.js';
import { point } from './stage.js';

const gates = new WeakMap();
/** 院門中間的簾子收到兩旁，留出 z = from～to 的通道 */
export function openGate(W, from = -2.25, to = 4.05) {
  const old = W.world.set.getObjectByName('gate');
  if (!gates.has(W)) {
    const g = new T.Group(); W.world.set.parent.add(g); gates.set(W, g);
    W.onReset(() => { g.visible = false; });
    const sheet = (z0, z1, folds, amp, seed) => {
      const nu = 60, nv = 10, geo = new T.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv, H = 2.25;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + .5, v = p.getY(i) + .5, sag = .05 * Math.sin(Math.PI * u) * v;
        const w = amp * (.35 + .65 * (1 - v)) * Math.sin(u * folds * Math.PI * 2 + seed + .6 * Math.sin(v * 3 + u * 5));
        p.setXYZ(i, 14.4 + w, .07 + (H - .07) * v - sag, z0 + (z1 - z0) * u);
        uv.setXY(i, u * folds * .45, v * H);
      }
      geo.computeVertexNormals();
      const m = new T.Mesh(geo, old.material); m.castShadow = m.receiveShadow = true; g.add(m);
    };
    sheet(-4.5, from - .42, 4, .06, 1); sheet(from - .42, from, 4, .13, 2);
    sheet(to, to + .42, 4, .13, 4); sheet(to + .42, 4.5, 3, .06, 5);
  }
  W.world.hide('gate'); gates.get(W).visible = true;
}
/** 壇角上朝 out 那一面的一點 */
export function hornFace(sx, sz, out, height, mesh) {
  const mid = V(sx * 1.074, height, sz * 1.074), n = out.clone().normalize();
  const hit = mesh && new T.Raycaster(mid.clone().addScaledVector(n, .4), n.clone().negate(), 0, .7).intersectObject(mesh, true)[0];
  return { at: hit ? hit.point : mid.clone().addScaledVector(n, .05), out: n };
}

/** 沾血、抹在角上。手平舉在身前 → 伸進碗裡 → 舉到角上 → 往下抹 → 收回。u 是 0～1 */
export function ready(p, k = 1) {
  if (k <= 0) return;
  point(p, p.toWorld(V(-.2, 1.17, .4)), p.vec(V(0, .1, 1)), p.vec(V(1, 0, 0)));
  p.p.hands.R.mix = k;
}
export function smearAt(p, bowlAt, h, u, dipping = true) {
  const rest = p.toWorld(V(-.2, 1.17, .4)), dip = dipping ? bowlAt.clone().add(V(0, .075, 0)) : rest.clone(), top = h.at.clone().add(V(0, .05, 0)).addScaledVector(h.out, .012);
  const tip = u < .3 ? rest.clone().lerp(dip, sp(.02, .3, u)) : u < .66 ? dip.clone().lerp(top, sp(.32, .66, u)).add(V(0, .1 * Math.sin(Math.PI * lin(.32, .66, u)), 0))
    : u < .82 ? top.clone().lerp(h.at.clone().add(V(0, -.035, 0)), sp(.68, .82, u)) : h.at.clone().add(V(0, -.035, 0)).lerp(rest, sp(.84, 1, u));
  const fwd = p.vec(V(0, .1, 1)), down = dipping ? p.vec(V(.35, -.65, .68)) : fwd, into = h.out.clone().negate(); if (!dipping) into.lerp(fwd, .45).normalize();
  const f = fwd.clone().lerp(down, sp(0, .28, u)).lerp(into, sp(.34, .62, u)).lerp(fwd, sp(.84, 1, u)).normalize();
  point(p, tip, f, p.vec(V(.8, -.6, 0)));
  p.p.hands.R.pole = p.vec(V(-1, -.45, -.1));
}

/** 空氣裡的浮塵：近拍時飄到鏡頭前會變成一顆白點，這一段不要 */
const dusts = new WeakMap();
export function noDust(W) {
  if (!dusts.has(W)) {
    const o = W.world.set.parent.children.find((m) => m.renderOrder === 7 && m.material?.uniforms?.op?.value === .75);
    dusts.set(W, o); W.onReset(() => { if (o) o.visible = true; });
  }
  const o = dusts.get(W); if (o) o.visible = false;
}
