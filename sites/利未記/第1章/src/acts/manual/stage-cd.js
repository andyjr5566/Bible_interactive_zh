// c、d 兩段自己的小工具：畫面形狀、水面、石板、銅面變亮、平躺的碎片。
import * as T from 'three';
import { V, sp, lin, rnd } from '../../film/kit.js';
import { prop } from './stage.js';

/** 畫面形狀：tall 手機直拿、flat 手機橫拿、wide 其他 */
export function layout() {
  const e = document.getElementById('lb-stage'), a = e ? e.clientWidth / e.clientHeight : 2;
  return a < .8 ? 'tall' : a > 2.7 ? 'flat' : 'wide';
}

const cache = new WeakMap();
function extra(W, key, make) {
  if (!cache.has(W)) { const m = new Map(); cache.set(W, m); W.onReset(() => { for (const o of m.values()) o.visible = false; }); }
  const m = cache.get(W);
  if (!m.has(key)) { const o = make(); W.world.set.parent.add(o); m.set(key, o); }
  const o = m.get(key); o.visible = true; return o;
}
/** 一片水面 */
export function water(W, key, at, r) {
  const o = extra(W, key, () => new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: '#4f8f9c', roughness: .08, clearcoat: 1, transparent: true, opacity: .85 })));
  o.position.copy(at); o.scale.setScalar(r); return o;
}
const shined = new WeakMap();
/** 銅鍋：k 0 是煮過、油污暗沉，1 是刷洗乾淨、發亮 */
export function shine(W, o, k) {
  if (!shined.has(o)) {
    const list = [];
    o.traverse((m) => { if (m.isMesh) { const base = m.material, own = base.clone(); m.material = own; list.push({ own, color: own.color.clone() }); } });
    shined.set(o, list);
    W.onReset(() => { for (const { own, color } of shined.get(o)) { own.color.copy(color); own.roughness = .42; own.metalness = .65; } });
  }
  for (const { own, color } of shined.get(o)) { own.color.copy(color).multiplyScalar(.45 + .8 * k); own.roughness = .72 - .5 * k; own.metalness = .45 + .35 * k; }
}

const painted = new WeakSet();
function once(o, fn) { if (!painted.has(o)) { painted.add(o); fn(o); } }
/** 瓦鍋下半截燻黑（完整的鍋和碎片用同一套高度，打碎以後顏色才接得上） */
export function soot(o) {
  once(o, () => o.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone(), p = g.attributes.position, c = g.attributes.color, v = V();
    if (!c) return;
    o.updateMatrixWorld(true);
    const toPot = o.matrixWorld.clone().invert().multiply(m.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(toPot);
      const y = v.y + .018 * Math.sin(Math.atan2(v.z, v.x) * 5) + .012 * Math.sin(Math.atan2(v.z, v.x) * 11 + 2);
      const k = sp(.07, .19, y);
      c.setXYZ(i, c.getX(i) * (.13 + .77 * k), c.getY(i) * (.1 + .74 * k), c.getZ(i) * (.09 + .71 * k));
    }
    m.geometry = g;
  }));
}
/** 湯和肉的顏色深一點 */
export function deepen(o) {
  once(o, () => o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(.55, .4, .32); } }));
}
/** 石頭中間的炭燒紅 */
export function embers(o, c) {
  once(o, () => o.traverse((m) => { if (m.isMesh && m.name.endsWith('_c')) { m.material = m.material.clone(); m.material.emissive.set('#ff4208'); m.userData.ember = true; } }));
  o.traverse((m) => { if (m.userData.ember) m.material.emissiveIntensity = 1.6 + .5 * Math.sin(c * 7) * Math.sin(c * 3.1); });
}

/* ------------------------------------------------ 碎片 */
const shards = new WeakMap(), UP = V(0, 1, 0);
/** 最扁的那個方向（頂點分布最薄的軸） */
function thinAxis(points) {
  const mean = points.reduce((a, b) => a.add(b), V()).multiplyScalar(1 / points.length);
  let best = V(0, 1, 0), least = Infinity;
  for (let i = 0; i < 400; i++) {
    // 半球上均勻取方向，挑厚度最小的
    const y = (i + .5) / 400, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = V(r * Math.cos(a), y, r * Math.sin(a));
    let lo = Infinity, hi = -Infinity;
    for (const p of points) { const d = n.dot(p) - n.dot(mean); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    if (hi - lo < least) { least = hi - lo; best = n; }
  }
  return best;
}
/** 地面上的外框（凸包） */
function hull(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
}
function overlap(a, b, gap = .006) {
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, nz = (p[0] - q[0]) / L;
    const span = (set) => set.reduce((r, v) => { const d = v[0] * nx + v[1] * nz; return [Math.min(r[0], d), Math.max(r[1], d)]; }, [Infinity, -Infinity]);
    const A = span(a), B = span(b);
    if (A[1] + gap < B[0] || B[1] + gap < A[0]) return false;
  }
  return true;
}
function plan(o, feet) {
  // 祭司站的地方不落碎片
  const taken = feet ? [Array.from({ length: 12 }, (_, i) => [feet.x + .2 * Math.cos(i * Math.PI / 6), feet.z + .2 * Math.sin(i * Math.PI / 6)])] : [];
  const list = o.children.map((m, i) => {
    const p = m.position.clone(), q = m.quaternion.clone(), pos = m.geometry.attributes.position;
    const rest = Array.from({ length: pos.count }, (_, j) => V().fromBufferAttribute(pos, j).applyQuaternion(q));
    const n = thinAxis(rest), out = p.clone().sub(V(0, .13, 0));
    if (n.dot(out) < 0) n.negate();
    // 彎的那面朝上，四周的邊貼著地
    return { m, i, p, q, rest, flat: new T.Quaternion().setFromUnitVectors(n, UP) };
  });
  const size = (s) => new T.Box3().setFromPoints(s.rest).getSize(V()).length();
  for (const s of [...list].sort((a, b) => size(b) - size(a))) {
    const az = Math.atan2(s.p.z, s.p.x);
    let done = false;
    for (let step = 0; step < 1200 && !done; step++) {
      // 由裡往外、左右輪流找一個放得下的位置
      const r = .03 + .012 * Math.floor(step / 13 % 30), a = az + [0, .25, -.25, .55, -.55, .9, -.9, 1.4, -1.4, 2, -2, 2.6, 3.14][step % 13];
      const yaw = new T.Quaternion().setFromAxisAngle(UP, (rnd(s.i, 5) - .5) * 1.6 + Math.floor(step / 390) * 1.05 + (step % 3) * .5);
      const turn = yaw.multiply(s.flat.clone()), pts = s.rest.map((v) => v.clone().applyQuaternion(turn));
      const x = r * Math.cos(a), z = r * Math.sin(a), h = hull(pts.map((v) => [v.x + x, v.z + z]));
      const far = Math.max(...h.map((v) => Math.hypot(v[0], v[1])));
      if (far > .45 || taken.some((other) => overlap(h, other))) continue;
      taken.push(h);
      s.end = turn.clone().multiply(s.q); s.to = V(x, 0, z); s.low = -Math.min(...pts.map((v) => v.y)); done = true;
    }
    if (!done) {
      console.warn("碎片沒有空位", s.i);
      const turn = s.flat, x = .34 * Math.cos(az), z = .34 * Math.sin(az);
      s.end = turn.clone().multiply(s.q); s.to = V(x, 0, z); s.low = -Math.min(...s.rest.map((v) => v.clone().applyQuaternion(turn).y));
    }
    s.verts = Array.from({ length: s.m.geometry.attributes.position.count }, (_, j) => V().fromBufferAttribute(s.m.geometry.attributes.position, j));
  }
  return list;
}
/** 瓦鍋碎開：往下、往外散開，每一片平躺在地上，彼此不相疊 */
export function shatter(W, at, age, feet) {
  const o = prop(W, 'potbroken', at);
  soot(o);
  if (!shards.has(o)) shards.set(o, plan(o, feet));
  const k = sp(0, .4, age), fall = lin(0, .4, age) ** 2, v = V();
  for (const { m, p, q, end, to, low, verts } of shards.get(o)) {
    m.quaternion.copy(q).slerp(end, k);
    let y = p.y * (1 - fall) + low * fall;
    if (k < 1) { let min = Infinity; for (const a of verts) min = Math.min(min, v.copy(a).applyQuaternion(m.quaternion).y); y = Math.max(y, -min); }
    m.position.set(p.x + (to.x - p.x) * k, y, p.z + (to.z - p.z) * k);
  }
}
