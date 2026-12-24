// 書 2 章和前六天要用的東西：會開關的城門、房頂的麻稈和梯口、窗口、放人下去的繩子、營裡的帳棚
import { H, walls, rahab, RH } from './scene.js';
import { C } from './palette.js';
import { gatePrint } from './prints.js';
import { Doll, plain, shade, rgba, D, P2 } from './doll.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
const { THREE } = H;
let sd = 7000;
const card = (pts, paint, { t = 0.06, px = 70, back = 'mirror' } = {}) => { const m = makeCard(pts, { paint, paper: H.paper, thickness: t, edgeWidth: 0.04, pxPerUnit: px, seed: sd++, folds: [], back, contact: null }); m.castShadow = m.receiveShadow = true; return m; };
const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ---- 城門：蓋在牆上印的那扇門前面，兩扇往外開 --------------------------------------------------------------------
export const gateWall = walls.find((w) => w.kind === 'tower' && w.i === 3);
const archHalf = (s, w = 1.15, h = 3.56) => { const p = [[0, 0], [s * w, 0]]; for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * i / 8; p.push([s * Math.cos(a) * w, h - w + Math.sin(a) * w]); } return s > 0 ? p : p.reverse(); };
const gateG = G(gateWall.group, 0, 0.02, 0.07);
{ const w = 1.13, h = 3.54, p = [[-w, 0], [w, 0]]; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.push([Math.cos(a) * w, h - w + Math.sin(a) * w]); } gateG.add(card(p, (P) => { P.gradient('#2c1a20', '#472a28', 0.6); }, { px: 30 })); }
const leaves = [-1, 1].map((s) => { const j = G(gateG, s * 1.15, 0, 0.08), m = card(archHalf(s), gatePrint, { px: 80, t: 0.09 }); m.position.x = -s * 1.15; j.add(m); return { j, s }; });
/** 0 關上，1 全開；show 決定要不要用這兩扇（牆塌的那一段用牆上印的） */
export function gate(open, show = true) { gateG.visible = show; for (const { j, s } of leaves) j.rotation.y = s * open * 1.75; }

// ---- 喇合的房頂 ----------------------------------------------------------------------------------------------------
export const roof = G(rahab.group.userData.lid, 0, 0.05, 0);
/** 一捆麻稈：兩頭散開、中間紮兩道 */
const straw = (w, seed) => {
  const r = P2.rng(seed), n = 11, up = [], dn = [], half = (x) => 0.27 - 0.09 * Math.exp(-(((Math.abs(x) / w - 0.24) / 0.09) ** 2));
  for (let i = 0; i <= 26; i++) { const x = -w / 2 + 0.16 + (w - 0.32) * i / 26; up.push([x, half(x) + r() * 0.025]); dn.push([x, -half(x) - r() * 0.025]); }
  const end = (s) => { const p = []; for (let i = 0; i <= n; i++) { const y = lerp(0.27, -0.27, i / n) * s; p.push([s * (w / 2 - 0.13 + r() * 0.06), y]); if (i < n) p.push([s * (w / 2 + 0.06 + r() * 0.16), y - s * 0.026]); } return p; };
  return [...dn, ...end(1).reverse(), ...up.reverse(), ...end(-1).reverse()];
};
const strawPaint = (seed) => (P) => {
  const r = P2.rng(seed), { x0, y0, w, h } = P.box; P.gradient('#ecd9a4', '#cdb06e', 0.5);
  P.draw((g) => { for (let i = 0; i < 90; i++) { g.strokeStyle = rgba(['#8d7038', '#fff0c4', '#a98a4a', '#b9a862'][r() * 4 | 0], 0.8); g.lineWidth = 0.014 + r() * 0.012; const y = y0 + r() * h, a = x0 + r() * w * 0.4; g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(a + w * 0.3, y + (y0 + h / 2 - y) * 0.35, a + w * (0.45 + r() * 0.4), y + (r() - 0.5) * 0.05); g.stroke(); } });
  P.layer((g) => { for (const k of [0.27, 0.73]) D.rect(g, x0 + w * k - 0.05, y0 - 0.1, 0.1, h + 0.2, 0.02); }, '#9a6a3a', { lip: 0.5, shadow: 0.6, depth: 0.3 });
};
const lerp = (a, b, k) => a + (b - a) * k;
/** 七捆麻稈：蓋著人的時候平躺；掀開以後一捆捆靠在後面的矮牆上 */
const bundles = Array.from({ length: 7 }, (_, i) => {
  const m = card(straw(2.25, 60 + i), strawPaint(80 + i), { px: 90, t: 0.07 }), e = new THREE.Euler(); roof.add(m);
  const p0 = new THREE.Vector3(-0.36 + (i % 2 ? 0.1 : -0.1), 0.47 + (i % 3) * 0.05, -0.3 - i * 0.345), q0 = new THREE.Quaternion().setFromEuler(e.set(-Math.PI / 2 + 0.26, 0, (i % 2 ? 1 : -1) * 0.05 + i * 0.013, 'XYZ'));
  const p1 = new THREE.Vector3(-1.45 + i * 0.3, 1.13, -2.78 + (i % 2) * 0.13), q1 = new THREE.Quaternion().setFromEuler(e.set(-0.1, (i % 2 ? 1 : -1) * 0.14, Math.PI / 2 + (i % 3 - 1) * 0.05, 'XYZ'));
  return { m, i, p0, q0, p1, q1 };
});
/** 1 蓋好，0 都靠到後面去了。離後牆近的先動 */
export function cover(k, show = true) {
  for (const b of bundles) { b.m.visible = show; const x = Math.min(1, Math.max(0, (1 - k) * 2.1 - (6 - b.i) * 0.18)), u = x * x * (3 - 2 * x); b.m.position.lerpVectors(b.p0, b.p1, u); b.m.position.y += Math.sin(u * Math.PI) * 0.35; b.m.quaternion.slerpQuaternions(b.q0, b.q1, u); }
}
{ const h = card([[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]], (P) => P.gradient('#2e1c22', '#4a2d2a', 0.5), { t: 0.03, px: 40 }); h.rotation.x = -Math.PI / 2; h.position.set(1.18, 0.02, -2.45); roof.add(h); }
export const HATCH = [1.18, -2.45];
const ladder = G(roof, HATCH[0], 0, HATCH[1] - 0.3); { const w = plain('#a87848'), d = new Doll(); for (const s of [-1, 1]) d.limb([s * 0.26, -0.4, 0.05], [s * 0.26, 0.72, -0.08], 0.07, 0.07, w); for (const y of [0.1, 0.42]) d.limb([-0.26, y, 0], [0.26, y, 0], 0.05, 0.05, w); const m = d.build(); m.castShadow = true; ladder.add(m); }

// ---- 窗口：探子下去的時候打開 ------------------------------------------------------------------------------------
const WIN = { y: 5.45, w: 1.15, h: 1.35 };
export const windowG = G(rahab.group, 0, 0, 0);
{ // 窗裡的小房間：五片發著燈光的紙
  const W = 2.3, B = WIN.y - 0.14, T = WIN.y + WIN.h + 0.25, Z = -2.1, lamp = (a, b) => (P) => { P.gradient(a, b, 0.6); P.felt(0.5); };
  const wall = (w, h, paint, x, y, z, rx, ry, glow) => { const m = card([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], paint, { t: 0.02, px: 40 }); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.castShadow = false; m.material[0].emissive.set('#ff9a45'); m.material[0].emissiveIntensity = glow; windowG.add(m); };
  wall(W, T - B, lamp('#ffd592', '#d08a4c'), 0, B, Z, 0, 0, 0.6);
  for (const s of [-1, 1]) wall(-Z, T - B, lamp('#eeb876', '#b06f40'), s * W / 2, B, Z / 2, 0, -s * Math.PI / 2, 0.36);
  wall(W, -Z, lamp('#d99a60', '#b87444'), 0, B, 0, -Math.PI / 2, 0, 0.55); wall(W, -Z, lamp('#d99a60', '#c08048'), 0, T, Z, Math.PI / 2, 0, 0.3);
}
/** 真的在牆上開一個洞（用切面），人才能從窗口進出；關上的時候切面移到遠處，牆上印的窗照常看得到 */
const cuts = [0, 1, 2, 3].map(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4));
H.renderer.localClippingEnabled = true; for (const m of rahab.front) { m.clippingPlanes = cuts; m.clipIntersection = true; }
// 房子裡面還藏著一段城牆，它的垛口會從窗裡露出來，把小房間裡的那幾個也切掉
const inside = Array.from({ length: 6 }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4)), out = new THREE.Vector3(rahab.nx, 0, rahab.nz), z0 = out.x * rahab.x + out.z * rahab.z;
for (const m of rahab.merlons) { m.clippingPlanes = inside; m.clipIntersection = true; }
const right = new THREE.Vector3(Math.cos(rahab.yaw), 0, -Math.sin(rahab.yaw)), at0 = right.x * rahab.x + right.z * rahab.z;
function opening(on) {
  if (!on) { for (const c of [...cuts, ...inside]) { c.normal.set(0, 1, 0); c.constant = 1e4; } return; }
  const box = [[right, -at0 - 1.15], [right, at0 - 1.15, -1], [out, -z0], [out, z0 - 2.1, -1]]; box.forEach(([n, c, s = 1], i) => { inside[i].normal.copy(n).multiplyScalar(s); inside[i].constant = c; });
  inside[4].normal.set(0, 1, 0); inside[4].constant = -(WIN.y + 1.6); inside[5].normal.set(0, -1, 0); inside[5].constant = WIN.y - 0.6;
  const y = 0.02 + WIN.y; cuts[0].normal.copy(right); cuts[0].constant = -at0 - WIN.w / 2; cuts[1].normal.copy(right).negate(); cuts[1].constant = at0 - WIN.w / 2;
  cuts[2].normal.set(0, 1, 0); cuts[2].constant = -(y + WIN.h); cuts[3].normal.set(0, -1, 0); cuts[3].constant = y;
}
{ const sill = new Doll().box(0, 0, 0.2, [1.6, 0.34], [1.6, 0.34], 0.12, { front: plain(C.stoneLt) }).build(); sill.position.y = WIN.y - 0.12; sill.castShadow = sill.receiveShadow = true; windowG.add(sill); }
/** 繩子：從窗台垂下來，len 是垂多長 */
const ropeP = (P) => { P.gradient('#c79a62', '#a4753f', 0.5); P.draw((g) => { g.strokeStyle = rgba('#6d4826', 0.7); g.lineWidth = 0.02; for (let y = P.box.y0; y < P.box.y1; y += 0.07) { g.beginPath(); g.moveTo(P.box.x0, y); g.lineTo(P.box.x1, y + 0.06); g.stroke(); } }); };
const rope = new Doll().limb([0, 0, 0], [0, -1, 0], 0.075, 0.075, ropeP).build(), over = new Doll().limb([0, 0, -0.55], [0, 0, 0.04], 0.075, 0.075, ropeP).build(); rope.castShadow = true;
const ropeJ = G(windowG, 0, WIN.y + 0.05, 0.46); ropeJ.add(rope, over);
export function lowering({ show, len = 0, swing = 0 }) { windowG.visible = show; opening(show); ropeJ.visible = show && len > 0; rope.scale.y = Math.max(0.01, len); ropeJ.rotation.z = swing; }
export const SILL = WIN.y;

// ---- 以色列人的營：路的盡頭一片帳棚（位置是示意；吉甲在耶利哥東邊，書 4:19）---------------------------------------
export const tents = [];
{
  const W = 4.4, HH = 2.3, pts = [[-W / 2, 0], [W / 2, 0], [W / 2 - 0.25, 0.75], [0.9, HH - 0.25], [0.5, HH], [0.3, HH - 0.12], [-0.7, HH - 0.2], [-0.95, HH], [-1.2, HH - 0.3], [-W / 2 + 0.25, 0.8]];
  const paint = (c) => (P) => { P.gradient(shade(c, 0.1), shade(c, -0.12), 0.5); P.felt(0.7); P.layer((g) => { for (let i = -2; i <= 2; i++) D.poly(g, [[i * 0.9 - 0.1, -0.1], [i * 0.9 + 0.12, -0.1], [i * 0.42 + 0.05, HH + 0.1], [i * 0.42 - 0.04, HH + 0.1]]); }, shade(c, 0.17), { lip: 0.5, shadow: 0.4 }); P.layer((g) => D.poly(g, [[-0.55, -0.05], [0.55, -0.05], [0.1, 1.5]]), '#3b2525', { lip: 0.7, shadow: 0.8 }); };
  const mats = ['#a5846c', '#b89a7c', '#94786a'].map((c) => H.printed(pts, paint(c), { res: 0.9 })), r = P2.rng(91);
  for (const [x, z, s] of [[-33, 35, 1], [-37.5, 40, 1.05], [-19.5, 38, 1], [-22, 44, 1.05], [-15.5, 42, 1], [-42, 46, 1.1], [-24, 50, 1.1], [-17, 48.5, 1.05], [-10, 46, 1], [-43, 54, 1.1], [-30, 54, 1.1], [-12, 53, 1.1], [-22, 57, 1.1]]) for (const [k, dz] of [[0.94, -1.5], [1, 0]]) tents.push(H.popup(pts, null, { x, z: z + dz, yaw: (r() - 0.5) * 0.3, materials: mats[tents.length % 6 >> 1], scale: s * k, sway: 0.25 }));
}
/** 全部收起來（不是這一段用的） */
export function hideProps() { gate(0, false); cover(0, false); roof.visible = false; lowering({ show: false }); }
hideProps();
