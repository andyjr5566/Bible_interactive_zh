// 紙公仔：身體、頭、手腳都是摺起來的小紙盒。每個零件把所有面印在同一張紙上，一次畫完，從哪個方向看都是立體的
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { H } from './scene.js';
const { shade, rgba } = P2, D = P2.draw2, V = (x, y, z) => new THREE.Vector3(x, y, z);
let sd = 5000;
const sheets = new Map(), painters = new Map();
let hits = 0;
let faces = 0;

export function sharedPaint(factory) {
  return (...args) => {
    let cache = painters.get(factory);
    if (!cache) painters.set(factory, cache = new Map());
    const key = typeof args[0] === 'function' ? args[0] : JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, factory(...args));
    return cache.get(key);
  };
}

export function finishPrints() {
  const dollPrints = sd - 5000, dollHits = hits;
  sheets.clear();
  painters.clear();
  const pc = window.__papercraft, stats = pc.printStats;
  pc.printStats = n => ({ ...stats(n), dollPrints, dollFaces: faces, dollHits });
}

/** 一塊素色的紙：兩個色階、邊上一道摺痕磨白 */
const paintPlain = (c, extra) => (P) => { P.gradient(shade(c, 0.1), shade(c, -0.09), 0.5); P.felt(0.5); if (extra) extra(P); };
const solid = sharedPaint(paintPlain);
export const plain = (c, extra = null) => extra ? paintPlain(c, extra) : solid(c);
const mirror = sharedPaint(side => (P) => { P.g.save(); P.g.scale(-1, 1); side(P); P.g.restore(); });
const crease = (P, pts) => P.draw((g) => { g.lineJoin = 'round'; P2.tracePath(g, pts); g.strokeStyle = rgba('#2c1718', 0.42); g.lineWidth = 0.03; g.stroke(); P2.tracePath(g, pts.map(([x, y], i, a) => { const cx = a.reduce((s, p) => s + p[0], 0) / a.length, cy = a.reduce((s, p) => s + p[1], 0) / a.length, k = 0.022 / (Math.hypot(x - cx, y - cy) || 1); return [x + (cx - x) * k, y + (cy - y) * k]; })); g.strokeStyle = rgba('#fff6e4', 0.4); g.lineWidth = 0.014; g.stroke(); });

// 同一張紙上的各面仍用自己的座標和裁切範圍，紙紋一起印。
function printSheet(parts, ppu) {
  if (!parts.length) return;
  let x = 0, y = 0, row = 0, width = 0;
  for (const part of parts) {
    if (x + part.w > 512) { x = 0; y += row; row = 0; }
    part.x = x;
    part.y = y;
    x += part.w;
    row = Math.max(row, part.h);
    width = Math.max(width, x);
  }
  const w = width / ppu, h = (y + row) / ppu;
  const sheet = P2.printCard([[0, 0], [w, 0], [w, h], [0, h]], {
    pxPerUnit: ppu, sheet: H.paper.sheet, seed: sd++, bleed: '#cdb090', effects: 1,
    paint(P) {
      const original = { ...P.box };
      for (const { pts, box, x, y, paint, w, h: height } of parts) {
        P.g.save();
        P.g.beginPath();
        P.g.rect(x / ppu, h - (y + height) / ppu, w / ppu, height / ppu);
        P.g.clip();
        P.g.translate(x / ppu - box.x0, h - y / ppu - box.y1);
        P2.tracePath(P.g, pts);
        P.g.clip();
        Object.assign(P.box, box);
        P.region(x, y, w, height);
        paint(P);
        crease(P, pts);
        P.g.restore();
      }
      Object.assign(P.box, original);
    },
  });
  for (const part of parts) part.canvas = sheet.canvas;
}

export class Doll {
  constructor(ppu = 150) { this.q = []; this.ppu = ppu; }
  /** 一個面：c = 左下、右下、右上、左上（從外面看） */
  panel(c, paint) {
    const w0 = c[0].distanceTo(c[1]), w1 = c[3].distanceTo(c[2]), up = V().addVectors(c[2], c[3]).sub(c[0]).sub(c[1]).multiplyScalar(0.5), h = Math.max(0.01, up.length());
    this.q.push({ c, pts: [[-w0 / 2, 0], [w0 / 2, 0], [w1 / 2, h], [-w1 / 2, h]], paint }); return this;
  }
  /** 盒子：底 [寬, 深]、頂 [寬, 深]；中心可以往前後偏 */
  box(x, y0, z, [w0, d0], [w1, d1], h, { front, back = front, side = front, top = side, bottom = null }, dz = 0) {
    const y1 = y0 + h, a = V(x - w0 / 2, y0, z + d0 / 2), b = V(x + w0 / 2, y0, z + d0 / 2), c = V(x + w0 / 2, y0, z - d0 / 2), d = V(x - w0 / 2, y0, z - d0 / 2), z1 = z + dz;
    const A = V(x - w1 / 2, y1, z1 + d1 / 2), B = V(x + w1 / 2, y1, z1 + d1 / 2), C = V(x + w1 / 2, y1, z1 - d1 / 2), E = V(x - w1 / 2, y1, z1 - d1 / 2);
    this.panel([a, b, B, A], front); this.panel([c, d, E, C], back); this.panel([b, c, C, B], side); this.panel([d, a, A, E], side === front ? side : mirror(side));
    if (top) this.panel([A, B, C, E], top); if (bottom) this.panel([d, c, b, a], bottom);
    return this;
  }
  /** 手腳：兩點之間的小方管 */
  limb(p0, p1, s0, s1, paint) {
    const a = V(...p0), b = V(...p1), t = V().subVectors(b, a).normalize(), x = Math.abs(t.x) > 0.9 ? V(0, 0, 1) : V(1, 0, 0), n = V().crossVectors(x, t).normalize(), m = V().crossVectors(t, n).normalize();
    const at = (o, s, i, j) => V().copy(o).addScaledVector(m, i * s / 2).addScaledVector(n, j * s / 2), R = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let k = 0; k < 4; k++) { const [i, j] = R[k], [u, v] = R[(k + 1) % 4]; this.panel([at(a, s0, i, j), at(a, s0, u, v), at(b, s1, u, v), at(b, s1, i, j)], paint); }
    this.panel(R.map(([i, j]) => at(b, s1, i, j)), paint); this.panel(R.slice().reverse().map(([i, j]) => at(a, s0, i, j)), paint);
    return this;
  }
  build() {
    const parts = [];
    const prints = this.q.map(({ pts, paint }) => {
      const key = [this.ppu, ...pts.flat().map(v => Math.round(v * 50))].join();
      let m = sheets.get(paint);
      if (!m) sheets.set(paint, m = new Map());
      if (m.has(key)) hits++;
      else {
        const box = P2.bbox(pts);
        const part = { pts, paint, box, w: Math.ceil(box.w * this.ppu), h: Math.ceil(box.h * this.ppu) };
        parts.push(part);
        m.set(key, part);
      }
      return m.get(key);
    });
    faces += parts.length;
    printSheet(parts, this.ppu);
    const uniq = [...new Set(prints)].sort((a, b) => b.h - a.h), W = 512, pos = new Map(); let x = 2, y = 2, row = 0;
    for (const p of uniq) { const { w, h } = p; if (x + w + 2 > W) { x = 2; y += row + 3; row = 0; } pos.set(p, [x, y]); x += w + 3; row = Math.max(row, h); }
    const HH = 2 ** Math.ceil(Math.log2(y + row + 2)), cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d'); g.fillStyle = '#cdb090'; g.fillRect(0, 0, W, HH);
    for (const [p, [a, b]] of pos) g.drawImage(p.canvas, p.x, p.y, p.w, p.h, a, b, p.w, p.h);
    const P = [], N = [], U = [], I = [], n = V(), e1 = V(), e2 = V();
    this.q.forEach(({ c }, k) => {
      const { pts } = prints[k];
      const p = prints[k], [ox, oy] = pos.get(p), { x0, y0, w, h } = p.box, i0 = P.length / 3; n.crossVectors(e1.subVectors(c[1], c[0]), e2.subVectors(c[3], c[0])).normalize();
      c.forEach((v, i) => { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); const u = (pts[i][0] - x0) / w, t = (pts[i][1] - y0) / h; U.push((ox + u * p.w) / W, 1 - (oy + (1 - t) * p.h) / HH); }); I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const nm = H.paper.normalMap.clone(); nm.repeat.set(W / this.ppu / 4, HH / this.ppu / 4); nm.needsUpdate = true;
    return new THREE.Mesh(geo, paperMaterial({ map: tex, normalMap: nm, normalScale: 0.5 }));
  }
}
export { D, shade, rgba, P2 };
