// 印刷：每一種紙片的圖案。單位和場景相同，y 向上
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from './palette.js';
const { shade, mix, rgba } = P2;
const D = P2.draw2;

/** 泥磚牆：石頭牆腳、一排排泥磚、剝落的灰泥、淡淡的橫摺線（這面牆本來就是摺起來的） */
export function brickWall({ seed = 1, creases = [], base = C.brick, plaster = 0.5, gate = false } = {}) {
  return (P) => {
    const { box } = P, r = P2.rng(seed * 97 + 5);
    P.gradient(shade(C.mortar, 0.02), shade(C.mortar, -0.12), 0.5);
    const rowH = 0.4, tones = [base, shade(base, 0.09), shade(base, -0.1), C.brickLt, mix(base, C.plasterB, 0.35), shade(base, 0.02)];
    P.layer((g) => {
      for (let j = 0, y = box.y0 + 0.95; y < box.y1; j++, y += rowH) {
        for (let x = box.x0 - (j % 2 ? 0.5 : 0) - r() * 0.12; x < box.x1;) {
          const w = 0.78 + r() * 0.3; g.fillStyle = tones[Math.floor(r() * tones.length)];
          D.rect(g, x + 0.035, y + 0.035, w - 0.07, rowH - 0.07, 0.07); x += w;
        }
      }
    }, base, { shadow: 0.6, lip: 0.55 });
    // 灰泥：大片、圓滑、偏上
    const blob = (cx, cy, rx, ry) => P2.shape.radial(r, { cx, cy, rx, ry, lobes: 5, depth: 0.2, wobble: 0.07 });
    const n = Math.round(plaster * box.w * 0.5);
    for (let k = 0; k < n; k++) P.layer(blob(box.x0 + (k + 0.2 + r() * 0.6) * box.w / n, box.y0 + box.h * (0.5 + r() * 0.42), 0.55 + r() * 0.65, 0.35 + r() * 0.5), k % 2 ? C.plasterB : C.plaster, { lip: 0.8, shadow: 0.8, felt: 0.4 });
    // 石頭牆腳
    P.layer((g) => {
      for (let j = 0; j < 2; j++) for (let x = box.x0 - r() * 0.5; x < box.x1;) {
        const w = 0.7 + r() * 0.6, h = 0.44 + r() * 0.06; g.fillStyle = [C.stone, C.stoneLt, shade(C.stone, -0.1), shade(C.stoneLt, -0.06)][Math.floor(r() * 4)];
        D.rect(g, x + 0.03, box.y0 + j * 0.48 + 0.02, w - 0.06, h, 0.16); x += w;
      }
    }, C.stone, { lip: 0.7, shadow: 0.8 });
    P.felt(0.5);
    P.draw((g) => { for (const y of creases) { g.fillStyle = rgba(C.ink, 0.2); g.fillRect(box.x0, y - 0.02, box.w, 0.03); g.fillStyle = rgba('#fff2dc', 0.32); g.fillRect(box.x0, y + 0.012, box.w, 0.028); } });
    if (gate) gatePrint(P);
    P.innerShade(shade(base, -0.55), { alpha: 0.28, blurPx: 9 });
  };
}

/** 城門：關得嚴緊 */
export function gatePrint(P) {
  const arch = (w, h) => { const p = [[-w, 0], [w, 0], [w, h - w]]; for (let i = 1; i < 14; i++) { const a = Math.PI * i / 14; p.push([Math.cos(a) * w, h - w + Math.sin(a) * w]); } p.push([-w, h - w]); return p; };
  P.layer(arch(1.5, 3.95), C.stoneLt, { lip: 1, shadow: 1.2, felt: 0.4 });
  P.draw((g) => { g.strokeStyle = rgba(shade(C.stone, -0.4), 0.55); g.lineWidth = 0.05; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(c * 1.18, 2.45 + s * 1.18); g.lineTo(c * 1.5, 2.45 + s * 1.5); g.stroke(); } for (const y of [0.55, 1.1, 1.65, 2.2]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.18, y); g.lineTo(s * 1.5, y); g.stroke(); } });
  P.layer(arch(1.16, 3.6), C.door, { lip: 0.8, shadow: 1.4 });
  P.layer((g) => { g.save(); const a = arch(1.12, 3.55); P2.tracePath(g, a); g.clip(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? shade(C.door, 0.1) : shade(C.door, 0.02); D.rect(g, -1.12 + i * 0.28 + 0.015, 0.03, 0.25, 3.6, 0.03); } g.restore(); }, C.door, { lip: 0.6, shadow: 0.5 });
  P.layer((g) => { for (const y of [0.7, 1.75, 2.7]) D.rect(g, -1.05, y, 2.1, 0.17, 0.05); D.rect(g, -0.85, 1.28, 1.7, 0.2, 0.06); }, C.bronze, { lip: 1, shadow: 0.9 });
  P.draw((g) => { g.fillStyle = rgba(shade(C.bronze, -0.5), 0.8); for (const y of [0.785, 1.835, 2.785]) for (let x = -0.9; x < 1; x += 0.36) D.ell(g, x, y, 0.035, 0.035); g.fillStyle = rgba('#22100a', 0.75); g.fillRect(-0.02, 0, 0.04, 3.5); });
}

/** 灰泥面（牆的裡側、屋子的牆） */
export function plasterWall({ seed = 1, base = C.plaster, creases = [], windows = [], door = null, band = null, cord = false } = {}) {
  return (P) => {
    const { box } = P, r = P2.rng(seed * 71 + 3);
    P.gradient(shade(base, 0.06), shade(base, -0.1), 0.5); P.felt(0.7);
    for (let k = 0; k < Math.round(box.w * 0.45) + 1; k++) P.layer(P2.shape.radial(r, { cx: box.x0 + r() * box.w, cy: box.y0 + (0.12 + r() * 0.75) * box.h, rx: 0.35 + r() * 0.6, ry: 0.2 + r() * 0.35, lobes: 5, depth: 0.2 }), shade(base, r() < 0.5 ? 0.09 : -0.09), { lip: 0.5, shadow: 0.35 });
    // 露出來的幾塊磚
    P.layer((g) => { for (let k = 0; k < box.w * 0.8; k++) { const x = box.x0 + r() * box.w, y = box.y0 + 0.2 + r() * box.h * 0.8; g.fillStyle = r() < 0.5 ? C.brick : C.brickLt; D.rect(g, x, y, 0.42, 0.19, 0.05); if (r() < 0.6) D.rect(g, x + 0.24, y - 0.23, 0.42, 0.19, 0.05); } }, C.brick, { lip: 0.6, shadow: 0.4 });
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 0.1, box.y0 - 0.1); for (let x = box.x0 - 0.1; x <= box.x1 + 0.1; x += 0.25) g.lineTo(x, box.y0 + 0.34 + Math.sin(x * 2.3 + seed) * 0.07 + r() * 0.05); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.closePath(); g.fill(); }, shade(base, -0.2), { lip: 0.5, shadow: 0.4 });
    if (band) P.layer((g) => D.rect(g, box.x0 - 0.1, box.y1 - 0.42, box.w + 0.2, 0.2), band, { lip: 0.7, shadow: 0.6 });
    P.draw((g) => { for (const y of creases) { g.fillStyle = rgba(C.ink, 0.15); g.fillRect(box.x0, y - 0.02, box.w, 0.028); g.fillStyle = rgba('#fff6e6', 0.4); g.fillRect(box.x0, y + 0.01, box.w, 0.026); } });
    if (door) {
      const [x, w, h] = door;
      P.layer((g) => D.rect(g, x - w / 2 - 0.12, box.y0, w + 0.24, h + 0.14, 0.08), shade(base, 0.16), { lip: 0.8, shadow: 0.8 });
      P.layer((g) => D.rect(g, x - w / 2, box.y0, w, h, 0.05), C.door, { lip: 0.5, shadow: 1.1 });
      P.draw((g) => { g.fillStyle = rgba(shade(C.door, -0.4), 0.6); for (let i = 1; i < 4; i++) g.fillRect(x - w / 2 + w * i / 4 - 0.015, box.y0, 0.03, h); });
    }
    for (const [x, y, w, h, lit = true] of windows) {
      P.layer((g) => D.rect(g, x - w / 2 - 0.13, y - 0.15, w + 0.26, h + 0.28, 0.07), shade(base, 0.2), { lip: 0.8, shadow: 0.9 });
      P.layer((g) => D.rect(g, x - w / 2, y, w, h, 0.05), lit ? C.window : '#59382f', { lip: 0, shadow: 1.1 });
      if (lit) P.glow((g) => { g.fillStyle = '#fff'; g.fillRect(x - w / 2 + 0.02, y + 0.02, w - 0.04, h - 0.04); });
      P.layer((g) => { D.rect(g, x - 0.04, y, 0.08, h); D.rect(g, x - w / 2, y + h * 0.5 - 0.035, w, 0.07); }, C.door, { lip: 0.4, shadow: 0.4 });
      P.layer((g) => D.rect(g, x - w / 2 - 0.2, y - 0.2, w + 0.4, 0.14, 0.05), C.stoneLt, { lip: 0.8, shadow: 0.8 });
    }
    P.innerShade(shade(base, -0.5), { alpha: 0.26, blurPx: 9 });
  };
}

/** 屋頂和城牆走道：抹平的泥，帶一點蓆子和石板 */
export function flatRoof({ seed = 1, base = C.roof, mat = null, slabs = false } = {}) {
  return (P) => {
    const { box } = P, r = P2.rng(seed * 53 + 9);
    P.gradient(shade(base, 0.05), shade(base, -0.06), 0.8); P.felt(0.7);
    if (slabs) P.layer((g) => { for (let x = box.x0 - r(); x < box.x1;) { const w = 0.8 + r() * 0.5; for (let y = box.y0 + 0.08; y < box.y1; y += 0.72) { g.fillStyle = shade(base, (r() - 0.5) * 0.18); D.rect(g, x + 0.04, y + 0.03, w - 0.08, 0.64, 0.1); } x += w; } }, base, { lip: 0.6, shadow: 0.5 });
    else {
      P.layer((g) => { const m = 0.24; g.beginPath(); g.rect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2); g.rect(box.x0 + m, box.y0 + m, box.w - 2 * m, box.h - 2 * m); g.fill('evenodd'); }, shade(base, 0.12), { lip: 0.8, shadow: 0.9 });
      if (mat) { const mw = box.w * 0.44, mh = box.h * 0.42, x = box.x0 + box.w * (0.16 + r() * 0.3), y = box.y0 + box.h * (0.2 + r() * 0.28); P.layer((g) => D.rect(g, x, y, mw, mh, 0.05), mat, { lip: 0.7, shadow: 0.7 }); P.draw((g) => { g.fillStyle = rgba('#fff0d4', 0.5); for (let k = 0.12; k < 0.95; k += 0.22) g.fillRect(x + mw * k, y, 0.06, mh); }); }
      P.marks('dot', { color: shade(base, -0.3), alpha: 0.4, size: 0.05, units: true, density: 0.4 });
    }
    P.innerShade(shade(base, -0.5), { alpha: 0.22, blurPx: 8 });
  };
}
export const merlonPrint = (base = C.brickLt) => (P) => { P.gradient(shade(base, 0.12), shade(base, -0.06), 0.5); P.felt(0.6); P.marks('brick', { color: shade(base, -0.4), alpha: 0.4, size: 0.2, units: true }); P.innerShade(shade(base, -0.5), { alpha: 0.25, blurPx: 6 }); };

/** 棕樹：胖樹幹一節一節，葉子往外垂 */
export function palm(seed, h) {
  return P2.drawnPiece((g, ink) => {
    const r = P2.rng(seed), lean = (r() - 0.5) * 0.9, top = h * 0.72, X = (t) => lean * t * t;
    g.fillStyle = ink(C.trunk); g.beginPath(); g.moveTo(-0.34, 0); for (let i = 0; i <= 12; i++) { const t = i / 12; g.lineTo(X(t) - 0.34 + 0.15 * t, t * top); } for (let i = 12; i >= 0; i--) { const t = i / 12; g.lineTo(X(t) + 0.34 - 0.15 * t, t * top); } g.closePath(); g.fill();
    g.strokeStyle = ink(shade(C.trunk, -0.3), 'print'); g.lineWidth = 0.09; for (let i = 1; i < 11; i++) { const t = i / 11; g.beginPath(); g.moveTo(X(t) - 0.3 + 0.13 * t, t * top + 0.1); g.lineTo(X(t), t * top - 0.03); g.lineTo(X(t) + 0.3 - 0.13 * t, t * top + 0.1); g.stroke(); }
    const cx = X(1), cy = top, frond = (a, L, c) => {          // 一片葉：弧形的軸，兩側胖胖的小葉
      const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.72 - 0.34 * L * Math.abs(Math.cos(a)), mx = cx + Math.cos(a) * L * 0.55, my = cy + Math.sin(a) * L * 0.8 + 0.18 * L;
      g.fillStyle = ink(c); const pts = [], back = [];
      for (let i = 0; i <= 9; i++) { const t = i / 9, mt = 1 - t, x = mt * mt * cx + 2 * mt * t * mx + t * t * ex, y = mt * mt * cy + 2 * mt * t * my + t * t * ey, dx = 2 * mt * (mx - cx) + 2 * t * (ex - mx), dy = 2 * mt * (my - cy) + 2 * t * (ey - my), n = Math.hypot(dx, dy) || 1, w = (0.1 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.7) * (i % 2 ? 1 : 0.62); pts.push([x - dy / n * w, y + dx / n * w]); back.push([x + dy / n * w, y - dx / n * w]); }
      D.poly(g, [...pts, ...back.reverse()]);
      g.strokeStyle = ink(shade(c, 0.24), 'print'); g.lineWidth = 0.06; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    };
    const L = h * 0.42;
    for (const [a, k, c] of [[-0.35, 0.94, C.palmDk], [Math.PI + 0.35, 0.94, C.palmDk], [0.2, 1, C.palm], [Math.PI - 0.2, 1, C.palm], [0.75, 0.98, C.palmLt], [Math.PI - 0.75, 0.98, C.palmLt], [1.2, 0.86, C.palm], [Math.PI - 1.2, 0.86, C.palmDk]]) frond(a + (r() - 0.5) * 0.18, L * k * (0.92 + r() * 0.16), c);
    g.fillStyle = ink(C.date); for (const [x, y] of [[-0.32, -0.28], [-0.1, -0.42], [0.18, -0.36], [0.36, -0.22], [-0.2, -0.12], [0.1, -0.14]]) D.ell(g, cx + x, cy + y, 0.17, 0.2);
  }, { w: h * 1.15, h: h * 1.12, name: 'palm' });
}
/** 大麥：一排飽滿的麥穗 */
export function barleyRow(seed, w = 4.6) {
  return P2.drawnPiece((g, ink) => {
    const r = P2.rng(seed); g.fillStyle = ink(C.barleyDk); D.rect(g, -w / 2, 0, w, 0.5);
    for (let x = -w / 2 + 0.16, k = 0; x < w / 2 - 0.08; x += 0.25, k++) { const h = 0.95 + r() * 0.35, l = (r() - 0.5) * 0.22; g.fillStyle = ink([C.barley, shade(C.barley, 0.14), shade(C.barley, -0.1)][k % 3]); D.poly(g, [[x - 0.09, 0.05], [x + 0.09, 0.05], [x + l + 0.05, h - 0.2], [x + l - 0.05, h - 0.2]]); D.ell(g, x + l * 1.1, h, 0.105, 0.3, -l * 0.8); g.fillStyle = ink(shade(C.barley, 0.35), 'print'); D.ell(g, x + l * 1.1 - 0.03, h + 0.04, 0.03, 0.18, -l * 0.8); }
  }, { w: w + 0.3, h: 1.8, name: 'barley' });
}
export const shrubPrint = (c) => (P) => { const { box } = P, r = P2.rng(Math.round(box.w * 91)); P.gradient(shade(c, 0.1), shade(c, -0.14), 0.6); P.felt(); P.layer((g) => { for (let k = 0; k < 15; k++) { const a = Math.PI * (0.08 + 0.84 * r()), q = 0.3 + r() * 0.6; g.fillStyle = shade(c, 0.12 + r() * 0.18); P2.fillLeaf(g, Math.cos(a) * box.w * 0.44 * q, Math.sin(a) * box.h * 0.82 * q, 0.5, a, 0.36); } }, shade(c, 0.2), { lip: 0.8, shadow: 0.7 }); P.layer((g) => { for (let k = 0; k < 7; k++) D.ell(g, (r() - 0.5) * box.w * 0.7, box.h * (0.25 + r() * 0.5), 0.09, 0.09); }, '#f2e3bd', { lip: 0.5, shadow: 0.5 }); P.innerShade(shade(c, -0.6), { alpha: 0.35, blurPx: 8 }); };
export const rockPrint = (c = C.rock) => (P) => { const { box } = P; P.gradient(shade(c, 0.14), shade(c, -0.08), 0.5); P.felt(); P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y0 - 0.1); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.lineTo(box.x1 + 0.1, box.y1); g.lineTo(box.x0 + box.w * 0.42, box.y1 + 0.1); g.closePath(); g.fill(); }, shade(c, -0.2), { lip: 0.7, shadow: 0.4 }); P.marks('tick', { color: shade(c, -0.4), alpha: 0.4, size: 0.12, units: true }); P.innerShade(shade(c, -0.6), { alpha: 0.35, blurPx: 7 }); };
export const hillPrint = (c) => (P) => { const { box } = P; P.gradient(shade(c, 0.1), shade(c, -0.08), 0.6); P.felt(); P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 0.1, box.y0 - 0.1); for (let x = box.x0 - 0.1; x < box.x1 + 0.3; x += 0.4) g.lineTo(x, box.y0 + box.h * (0.34 + 0.1 * Math.sin(x * 0.9) + 0.05 * Math.sin(x * 2.3))); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.closePath(); g.fill(); }, shade(c, -0.12), { lip: 0.7, shadow: 0.6 }); P.marks('tick', { color: shade(c, -0.35), alpha: 0.35, size: 0.2, units: true, angle: 1.1 }); };
export const jar = (c = C.brick) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(c); D.ell(g, 0, 0.55, 0.42, 0.5); D.rect(g, -0.2, 0, 0.4, 0.2, 0.04); D.rect(g, -0.16, 0.95, 0.32, 0.26); g.fillStyle = ink(shade(c, 0.2)); D.rect(g, -0.25, 1.14, 0.5, 0.13, 0.05); g.fillStyle = ink('#f0dcb8', 'print'); D.rect(g, -0.42, 0.62, 0.84, 0.07); D.rect(g, -0.4, 0.42, 0.8, 0.05); }, { w: 1, h: 1.35, name: 'jar' });
