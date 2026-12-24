// 繞城的隊伍（書 6:8–9、13）：帶兵器的 → 七個祭司拿七個羊角 → 約櫃 → 後隊。
// 每個人是幾片紙拼的：正面一片、側面一片，腿和手臂繞著髖、肩的摺點轉。相同的紙片用同一份模型一次畫完。
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, road, WALL, rahab } from './scene.js';
import { C } from './palette.js';
import { printed } from './progress.js';
import { Doll, sharedPaint, plain } from './doll.js';
const { THREE } = H, { shade, rgba } = P2, D = P2.draw2, PROFILE = -Math.PI / 2;

let sd = 900;
const card = ([pts, paint], back = null, px = 92) => makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.035, pxPerUnit: px, seed: sd++, folds: [], back: back ? back[1] : 'mirror', contact: null });
const piece = (draw, w, h, name) => P2.drawnPiece(draw, { w, h, res: 110, name, layer: { depth: 0.5 } });

// ---- 紙公仔（單位同場景；人高約 1.95，臉朝 +z）-----------------------------------------------------------------
const SKIN = C.skin;
const turbanPaint = (P) => { plain(C.linen)(P); P.draw((g) => { g.strokeStyle = rgba('#a8977f', 0.8); g.lineWidth = 0.018; for (const k of [0.35, 0.7]) { g.beginPath(); g.moveTo(P.box.x0, P.box.y0 + P.box.h * k); g.lineTo(P.box.x1, P.box.y0 + P.box.h * (k + 0.16)); g.stroke(); } }); };
const scarfPaint = sharedPaint((scarf, trim) => (P) => { plain(scarf)(P); P.draw((g) => { const { x0, y0, y1, w, h: hh } = P.box; g.fillStyle = trim; if (hh > 0.3) g.fillRect(x0 - 0.1, y1 - 0.17, w + 0.2, 0.05); g.fillStyle = rgba(shade(scarf, -0.35), 0.5); for (const k of [0.32, 0.68]) g.fillRect(x0 + w * k, y0, 0.018, hh * 0.55); }); });
/** 一張臉：眼睛、眉毛、鼻子、鬍子 */
const face = sharedPaint(({ skin = SKIN, beard = C.hair, band = null }) => (P) => {
  const { x0, x1, y0, y1, w, h } = P.box; P.gradient(shade(skin, 0.1), shade(skin, -0.05), 0.5);
  P.layer((g) => { D.poly(g, [[x0 - 0.02, y0 - 0.02], [x1 + 0.02, y0 - 0.02], [x1 + 0.02, y0 + h * 0.46], [x1 - w * 0.17, y0 + h * 0.4], [w * 0.13, y0 + h * 0.31], [-w * 0.13, y0 + h * 0.31], [x0 + w * 0.17, y0 + h * 0.4], [x0 - 0.02, y0 + h * 0.46]]); }, beard, { depth: 0.25, lip: 0.5, shadow: 0.5 });
  P.draw((g) => {
    g.fillStyle = '#a4573f'; D.rect(g, -w * 0.11, y0 + h * 0.2, w * 0.22, h * 0.055, 0.01);
    g.fillStyle = '#2a1712'; for (const s of [-1, 1]) D.ell(g, s * w * 0.22, y0 + h * 0.6, 0.024, 0.03);
    g.fillStyle = beard; for (const s of [-1, 1]) D.rect(g, s * w * 0.22 - 0.045, y0 + h * 0.72, 0.09, 0.022, 0.01);
    g.fillStyle = shade(skin, -0.2); D.poly(g, [[-0.03, y0 + h * 0.43], [0.04, y0 + h * 0.43], [0.012, y0 + h * 0.6]]);
    if (band) { g.fillStyle = band; g.fillRect(x0 - 0.1, y1 - h * 0.14, w + 0.2, h * 0.2); }
  });
});
const cheek = sharedPaint(({ skin = SKIN, beard = C.hair, cloth }) => (P) => { const { x0, y0, w, h } = P.box; P.gradient(shade(skin, 0.05), shade(skin, -0.08), 0.5); P.draw((g) => { g.fillStyle = beard; g.fillRect(x0 - 0.1, y0 - 0.1, w + 0.2, h * 0.42 + 0.1); g.fillRect(x0 + w * 0.45, y0, w, h * 0.75); }); if (cloth) P.layer((g) => D.rect(g, x0 + w * 0.5, y0 - 0.1, w, h + 0.2), cloth, { depth: 0.2 }); });
/** 袍子：下襬的邊、腰帶、中間的開襟 */
const robeP = sharedPaint(({ robe, trim, sash }, face2 = 0, belt = 0.5) => (P) => {
  const { x0, y0, w, h, x1 } = P.box; P.gradient(shade(robe, 0.12), shade(robe, -0.08), 0.5); P.felt(0.5);
  if (face2 === 0) P.layer((g) => D.poly(g, [[-0.07, y0 - 0.1], [0.075, y0 - 0.1], [0.05, y0 + h + 0.1], [-0.05, y0 + h + 0.1]]), shade(robe, 0.24), { depth: 0.22, lip: 0.6, shadow: 0.5 });
  else P.draw((g) => { g.fillStyle = rgba(shade(robe, -0.3), 0.4); for (const k of [0.3, 0.66]) D.poly(g, [[x0 + w * k - 0.02, y0], [x0 + w * k + 0.015, y0], [x0 + w * k, y0 + h * belt]]); });
  P.draw((g) => { g.fillStyle = trim; g.fillRect(x0 - 0.1, y0, w + 0.2, 0.075); g.fillRect(x0 - 0.1, y0 + 0.1, w + 0.2, 0.022); });
  P.layer((g) => { D.rect(g, x0 - 0.1, y0 + h * belt, w + 0.2, 0.1); if (face2 === 0) D.rect(g, 0.02, y0 + h * belt - 0.28, 0.08, 0.3, 0.02); }, sash, { depth: 0.22, lip: 0.6, shadow: 0.6 });
});
export const person = (o) => {
  const { hem, robe, scarf, trim, turban, beard = C.hair, skin = SKIN } = o, d = new Doll(), long = hem < 0.3, h = 1.42 - hem, belt = (0.94 - hem) / h;
  d.box(0, hem, 0, long ? [0.62, 0.46] : [0.6, 0.42], [0.44, 0.28], h, { front: robeP({ robe, trim, sash: o.sash }, 0, belt), back: robeP({ robe, trim, sash: o.sash }, 1, belt), side: robeP({ robe, trim, sash: o.sash }, 1, belt), top: plain(robe), bottom: plain(shade(robe, -0.35)) });
  const F2 = { front: face({ skin, beard, band: turban ? null : trim }), back: plain(turban ? beard : scarf), side: cheek({ skin, beard }), top: plain(turban ? beard : scarf), bottom: plain(beard) };
  d.box(0, 1.4, 0.05, [0.35, 0.31], [0.37, 0.33], 0.41, F2);
  if (turban) { const wrap = turbanPaint; d.box(0, 1.76, 0.03, [0.45, 0.42], [0.48, 0.45], 0.16, { front: wrap, top: plain(C.linen), bottom: plain(shade(C.linen, -0.2)) }); d.box(0, 1.92, 0.02, [0.38, 0.35], [0.24, 0.22], 0.1, { front: wrap, top: plain(C.linen) }); }
  else { const cl = scarfPaint(scarf, trim); d.box(0, 1.2, -0.11, [0.52, 0.22], [0.45, 0.25], 0.66, { front: cl, top: plain(scarf), bottom: plain(shade(scarf, -0.3)) }); d.box(0, 1.8, 0.04, [0.44, 0.38], [0.36, 0.28], 0.09, { front: plain(scarf), top: plain(scarf) }); }
  return d.build();
};
const LEG = 0.62;
export const legOf = (c, foot) => new Doll().limb([0, LEG + 0.04, 0], [0, 0.06, 0], 0.17, 0.13, plain(c)).box(0, 0, 0.05, [0.17, 0.32], [0.15, 0.24], 0.1, { front: plain(foot) }, -0.03).build();
export const sleeve = sharedPaint((c) => plain(shade(c, -0.04), (P) => P.draw((g) => { g.fillStyle = rgba('#fff2d8', 0.5); g.fillRect(P.box.x0, P.box.y1 - 0.05, P.box.w, 0.025); })));
export const hand = plain(SKIN);
const wood = plain('#a87848'), brz = plain(C.gold);
/** 垂下的手臂：肩在 (0,0,0) */
const armDown = (c, out) => new Doll().limb([0, 0.02, 0], [out * 0.03, -0.3, -0.03], 0.15, 0.15, sleeve(c)).limb([out * 0.03, -0.27, -0.03], [out * 0.03, -0.56, 0.05], 0.12, 0.1, hand);
/** 手肘彎著，握一根桿子 */
const armHold = (c, out) => new Doll().limb([0, 0.02, 0], [out * 0.05, -0.3, -0.07], 0.15, 0.15, sleeve(c)).limb([out * 0.05, -0.28, -0.07], [out * 0.02, -0.25, 0.27], 0.12, 0.1, hand);
const armSpear = (c) => armHold(c, -1).limb([-0.02, -1.24, 0.27], [-0.02, 1.0, 0.27], 0.05, 0.045, wood).limb([-0.02, 0.98, 0.27], [-0.02, 1.13, 0.27], 0.07, 0.14, brz).limb([-0.02, 1.13, 0.27], [-0.02, 1.42, 0.27], 0.14, 0.01, brz).build();
const armStaff = (c) => armHold(c, -1).limb([-0.02, -1.32, 0.27], [-0.02, 0.3, 0.27], 0.055, 0.06, wood).build();
const shield = (c) => piece((g, ink) => { g.fillStyle = ink(shade(c, -0.18)); D.ell(g, 0, 0.44, 0.34, 0.44); g.fillStyle = ink(c); D.ell(g, 0, 0.44, 0.27, 0.36); g.fillStyle = ink(C.gold); D.ell(g, 0, 0.44, 0.1, 0.11); g.fillStyle = ink(shade(C.gold, 0.1), 'print'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; D.ell(g, Math.cos(a) * 0.2, 0.44 + Math.sin(a) * 0.28, 0.024, 0.024); } }, 0.8, 0.95, 'shield');
/** 兩手捧著羊角湊到嘴邊：轉軸在肩的高度 */
const hornArms = () => { const s = sleeve(C.linen), d = new Doll(); for (const k of [-1, 1]) d.limb([k * 0.27, 0.02, 0.02], [k * 0.25, -0.17, 0.2], 0.15, 0.14, s).limb([k * 0.25, -0.16, 0.18], [k * 0.05, 0.08, 0.42 + (k > 0 ? 0.13 : 0)], 0.11, 0.1, hand); return d.build(); };
const horn = piece((g, ink) => {                                      // 嘴在 (0,0)，往前上方彎出去
  const n = 18, q = (t) => { const m = 1 - t; return [2 * m * t * 0.62 + t * t * 0.92, 2 * m * t * -0.12 + t * t * 0.52]; }, up = [], dn = [];
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = q(t), [x1, y1] = q(Math.min(1, t + 0.02)), [x0, y0] = q(Math.max(0, t - 0.02)), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), w = 0.035 + 0.135 * t ** 1.4; up.push([x - dy / l * w, y + dx / l * w + 0.2]); dn.push([x + dy / l * w, y - dx / l * w + 0.2]); }
  g.fillStyle = ink('#dfc299'); D.poly(g, [...up, ...dn.reverse()]); g.fillStyle = ink('#6e4a30'); D.ell(g, 0.92, 0.72, 0.055, 0.16, 0.95);
  g.strokeStyle = ink('#a98253', 'print'); g.lineWidth = 0.024; for (let i = 3; i < 15; i++) { const [x, y] = q(i / 16), w = 0.03 + 0.1 * (i / 16) ** 1.4; g.beginPath(); g.moveTo(x - w * 0.4, y + w + 0.2); g.lineTo(x + w * 0.4, y - w + 0.2); g.stroke(); }
}, 2.3, 1.2, 'horn');
/** 抬約櫃：裡側的手往上扶住肩上的槓 */
const armPole = (k) => new Doll().limb([0, 0.02, 0], [k * 0.03, -0.22, 0.12], 0.15, 0.14, sleeve(C.linen)).limb([k * 0.03, -0.2, 0.11], [k * -0.02, 0.12, 0.25], 0.11, 0.11, hand).build();

// ---- 一次畫很多個 -------------------------------------------------------------------------------------------------
const MAX = 170, insts = [];
const inst = (mesh, max = MAX) => { const m = new THREE.InstancedMesh(mesh.geometry, mesh.material, max); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); H.scene.add(m); insts.push(m); return m; };
const M = () => new THREE.Matrix4(), local = (x, y, z, ry) => M().makeTranslation(x, y, z).multiply(M().makeRotationY(ry));
const part = (mesh, joint, x = 0, y = 0, z = 0, ry = 0) => ({ m: inst(mesh), joint, at: local(x, y, z, ry) });
const HIP = LEG + 0.02, SHX = 0.31;
const legs = (c, foot) => { const m = legOf(c, foot); return [part(m, 'legL', 0, -HIP), part(m, 'legR', 0, -HIP)]; };
const bare = legs(C.skinDk, C.leather);
const guard = C.men.map((c, i) => [part(person({ robe: c, trim: [C.gold, '#efe2c4', C.gold, '#efe2c4'][i], scarf: ['#efe0c2', '#d9bd8e', '#f0dfca', '#a9b6cf'][i], hem: 0.5, sash: C.leather }), 'body'), ...bare, part(armSpear(c), 'armR', -SHX), part(armDown(c, 1).build(), 'armL', SHX), part(card(shield(['#c08a58', '#cfa05c', '#a9714f', '#9a8468'][i])), 'armL', SHX + 0.13, -0.72, 0.06, PROFILE)]);
const folk = C.folk.map((c, i) => [part(person({ robe: c, trim: ['#efe2c4', C.blue, C.gold, '#f3e6cc', '#6c5a80'][i], scarf: ['#e8d5ae', '#f3e8d2', '#d6b088', '#efdcb6', '#b3c0cf'][i], hem: 0.32, sash: ['#7d5a40', '#efe0ba', '#e0b252', '#8a583e', '#546f8c'][i], beard: i === 2 ? '#b3a99e' : i === 4 ? '#6d4a35' : C.hair }), 'body'), ...bare, { ...part(i % 2 ? armStaff(c) : armDown(c, -1).build(), 'armR', -SHX), staff: i % 2 === 1 }, part(armDown(c, 1).build(), 'armL', SHX)]);
const prBody = [part(person({ robe: C.linen, trim: C.blue, hem: 0.12, sash: C.blue, turban: true }), 'body'), ...legs(C.linenDk, C.skinDk)];
const priest = [...prBody, part(hornArms(), 'horn'), part(card(horn), 'horn', 0, 0.0, 0.26, PROFILE)];
const plainR = part(armDown(C.linen, -1).build(), 'armR', -SHX), plainL = part(armDown(C.linen, 1).build(), 'armL', SHX);
const bearer = [[...prBody, part(armPole(1), 'pole', SHX), plainR], [...prBody, part(armPole(-1), 'pole', -SHX), plainL]];

// 約櫃：起行時蒙上純藍色的毯子，把槓穿上（民 4:5–6）
const ark = new THREE.Group(); H.scene.add(ark);
{
  const W = 0.8, L = 1.36, HH = 0.86, y0 = 1.02, blue = (w) => (P) => { const { box } = P; P.gradient(shade(C.blue, 0.12), shade(C.blue, -0.14), 0.5); P.felt(0.6); P.layer((g) => { for (let x = box.x0 + 0.06; x < box.x1; x += 0.17) D.rect(g, x, box.y0 - 0.1, 0.05, box.h + 0.2, 0.02); }, C.blueDk, { lip: 0.4, shadow: 0.3, depth: 0.4 }); P.layer((g) => { for (let x = box.x0 + 0.1; x < box.x1; x += 0.2) D.ell(g, x, box.y0 + 0.2, 0.05, 0.05); D.rect(g, box.x0, box.y0 + 0.28, box.w, 0.045); D.rect(g, box.x0, box.y0 + 0.085, box.w, 0.045); }, C.gold, { lip: 0.6, shadow: 0.4, depth: 0.4 }); };
  const drape = (w) => { const p = [[-w / 2, HH], [-w / 2 - 0.05, 0.1]], n = Math.round(w / 0.2); for (let i = 0; i < n; i++) { const x = -w / 2 - 0.05 + (i + 0.5) * (w + 0.1) / n; p.push([x, 0], [x + (w + 0.1) / n / 2, 0.08]); } p.push([w / 2, HH]); return p; };
  const add = (pts, paint, x, y, z, ry, rx = 0) => { const m = card([pts, paint], null, 90); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); ark.add(m); return m; };
  add(drape(W), blue(W), 0, y0, L / 2, 0); add(drape(W), blue(W), 0, y0, -L / 2, Math.PI); add(drape(L), blue(L), W / 2, y0, 0, Math.PI / 2); add(drape(L), blue(L), -W / 2, y0, 0, -Math.PI / 2);
  add([[-W / 2 - 0.02, -L / 2 - 0.02], [W / 2 + 0.02, -L / 2 - 0.02], [W / 2 + 0.02, L / 2 + 0.02], [-W / 2 - 0.02, L / 2 + 0.02]], (P) => { P.gradient(shade(C.blue, 0.22), C.blue, 0.6); P.felt(0.6); P.layer((g) => { g.beginPath(); g.rect(-W / 2 + 0.07, -L / 2 + 0.07, W - 0.14, L - 0.14); g.rect(-W / 2 + 0.13, -L / 2 + 0.13, W - 0.26, L - 0.26); g.fill('evenodd'); }, C.gold, { lip: 0.6, shadow: 0.4, depth: 0.4 }); }, 0, y0 + HH, 0, 0, -Math.PI / 2);
  // 毯子底下隆起的形狀：兩片相對的弧
  for (const s of [-1, 1]) add([[-0.3, 0], [0.3, 0], [0.27, 0.2], [0.14, 0.34], [0, 0.38], [-0.14, 0.34], [-0.27, 0.2]], (P) => { P.gradient(shade(C.blue, 0.2), shade(C.blue, -0.05), 0.5); P.felt(0.6); }, 0, y0 + HH, s * 0.33, 0, -s * 0.22);
  for (const s of [-1, 1]) { const pole = (P) => { P.gradient(shade(C.gold, 0.18), shade(C.gold, -0.12), 0.8); P.felt(0.5); }; add([[-2.35, -0.05], [2.35, -0.05], [2.35, 0.05], [-2.35, 0.05]], pole, s * (W / 2 + 0.1), y0 + 0.5, 0, Math.PI / 2); add([[-0.05, -2.35], [0.05, -2.35], [0.05, 2.35], [-0.05, 2.35]], pole, s * (W / 2 + 0.1), y0 + 0.5, 0, 0, -Math.PI / 2); }
}

// ---- 隊伍：每個人在隊伍裡的位置（back：在隊首後面多遠；off：離路中線多遠，正的在外側）----------------------------
export const men = [];
const r = P2.rng(4242), add = (kind, parts, back, off, extra = {}) => men.push({ kind, parts, back, off, jit: r(), jb: r(), ph: 0, ...extra });
export const GROUPS = {};
const ROW = 1.72; let at = 0;
const block = (name, rows, kinds, kind) => { const s0 = at; for (let i = 0; i < rows; i++, at += ROW) for (const o of [-1.12, 0, 1.12]) add(kind, kinds[Math.floor(r() * kinds.length)], at + (r() - 0.5) * 0.34, o + (r() - 0.5) * 0.2, { speed: r() }); GROUPS[name] = [s0, at - ROW]; };
block('guard', 15, guard, 'guard'); at += 1.5;
{ const s0 = at; for (let i = 0; i < 7; i++) { add('priest', priest, at, i % 2 ? 0.62 : -0.62); at += 1.45; } GROUPS.priests = [s0, at - 1.45]; at += 2.2; }
{ const c = at + 1.6; GROUPS.ark = [c - 1.6, c + 1.6]; ark.userData.back = c; for (const [dz, sx] of [[-1.72, 1], [-1.72, -1], [1.72, 1], [1.72, -1]]) add('bearer', bearer[sx > 0 ? 1 : 0], c + dz, 0, { side: sx }); at = c + 1.6 + 3.0; }
block('rear', 27, folk, 'folk');
export const LENGTH = at;

// 進城以後站的位置：各人往前直上。喇合家前面的人留在原地，不往她的房子走
const EL = (x, z) => Math.hypot(x / WALL.a, z / WALL.b);
export function planEntry(dist) {
  for (const m of men) {
    const p = road.at(dist - m.back, m.off), away = Math.abs(Math.atan2(Math.sin(Math.atan2(p.x, p.z) - Math.atan2(rahab.x, rahab.z)), Math.cos(Math.atan2(p.x, p.z) - Math.atan2(rahab.x, rahab.z))));
    m.run = null; if (m.kind !== 'guard' && m.kind !== 'folk') continue;
    if (away < 0.36) {                                                 // 正對著喇合家的：她家沒有倒，從旁邊繞上去，站在塌下的牆上
      const dx = p.x - rahab.x, dz = p.z - rahab.z, lat = dx * rahab.nz - dz * rahab.nx, side = lat < 0 ? -1 : 1, L = side * (3.3 + Math.abs(lat) * 0.42 + m.jb * 0.5), d = -0.2 - m.jb * 1.5 + (m.off || 0) * 0.5;
      m.run = { x: rahab.x + rahab.nz * L + rahab.nx * d, z: rahab.z - rahab.nx * L + rahab.nz * d, t0: 0.5 + m.jit * 0.9 + (1.12 - m.off) * 0.18, v: 3.2 + m.jb * 0.8 }; continue;
    }
    const e = EL(p.x, p.z), goal = m.kind === 'guard' ? 0.72 + m.jb * 0.2 : 0.8 + m.jb * 0.38, k = goal / e;
    m.run = { x: p.x * k, z: p.z * k, t0: (m.kind === 'guard' ? 0 : 0.7) + m.jit * 0.9 + (1.12 - m.off) * 0.18, v: 3.4 + m.jb * 0.9 };
  }
}

await printed(0.8);

// ---- 每一格的姿勢 -------------------------------------------------------------------------------------------------
const root = M(), jm = M(), out = M(), e = new THREE.Euler(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
const X = new THREE.Vector3(1, 0, 0), JOINT = { body: null, legL: [0.13, HIP, 0], legR: [-0.13, HIP, 0], armL: [0, 1.34, 0], armR: [0, 1.34, 0], horn: [0, 1.34, 0], pole: [0, 1.34, 0] };
const STEP = 0.6, R0 = STEP / (2 * LEG);
const legA = (ph, g) => { const u = ((ph / Math.PI) % 2 + 2) % 2; if (u >= 1) return g * (3 - 2 * u); const k = u * u * (3 - 2 * u); return g * (2 * k - 1); };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 踩在攤平的城牆上要高一點 */
const groundY = (x, z) => { const k = EL(x, z); return 0.42 * ss(1.17, 1.1, k) * ss(0.78, 0.86, k); };
const flapUp = (t) => { if (t <= 0) return 0; if (t < 0.28) { const u = t / 0.28; return u * u * (3 - 2 * u) * 1.02; } return 1 + 0.12 * Math.exp(-(t - 0.28) * 5) * Math.sin((t - 0.28) * 24); };

/**
 * s：{ dist 走了多遠, phase 腳步, gait 走動程度, stood 站起來開始了幾秒, turn 0..1 轉身面向城, shout 0..1, run 開始往前衝了幾秒（<0 還沒）, blow 0..1 吹角, t 真實時間 }
 */
export function pose(s) {
  for (const m of insts) m.count = 0;
  const track = s.track ?? road;
  const center = s.none ? null : track.at(s.dist - ark.userData.back, 0);
  for (const m of men) {
    if (s.none || (m.side !== undefined && !center)) continue;
    const p = track.at(s.dist - m.back, m.side ? m.side * -0.72 : m.off);
    if (!p) continue;
    let x = p.x, z = p.z, yaw = p.yaw, y = 0, gait = s.gait, ph = s.phase + (m.kind === 'bearer' ? 0 : m.jit * Math.PI * 2), amp = R0, lean = 0;
    if (m.side !== undefined) { const c = center, dz = -(m.back - ark.userData.back), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); yaw = c.yaw; x = c.x + fx * dz + fz * m.side * 0.74; z = c.z + fz * dz - fx * m.side * 0.74; }
    const inward = Math.atan2(-p.nx, -p.nz), turnK = m.kind === 'bearer' ? 0 : ss(0, 1, (s.turn * 1.5 - m.jit * 0.5));
    if (turnK > 0) { yaw += wrapA(inward - yaw) * turnK; if (turnK < 1) { gait = Math.max(gait, 0.45 * Math.sin(Math.PI * turnK)); ph += turnK * Math.PI * 3; } }
    if (s.run >= 0 && m.run) {
      const L = Math.hypot(m.run.x - x, m.run.z - z), tt = Math.max(0, s.run - m.run.t0), acc = 0.5, dn = L / m.run.v + acc, u = Math.min(tt, dn);
      let d = u < acc ? 0.5 * m.run.v * u * u / acc : m.run.v * (u - acc / 2); const slow = 0.9; const left = L - d; if (left < slow) { const w = Math.max(0, left / slow); d = L - slow * w * w * 0.5 - slow * w * 0.5 * (w > 0 ? 1 : 0); }
      d = Math.min(L, Math.max(0, d)); x += (m.run.x - x) * d / L; z += (m.run.z - z) * d / L; const moving = tt > 0 && d < L - 0.02 ? 1 : 0; if (moving) { gait = Math.min(1, tt / 0.25) * Math.min(1, (L - d) / 0.5 + 0.2); ph = d / 0.95 * Math.PI + m.jit * 6; amp = 0.72; lean = 0.13 * gait; } y = groundY(x, z);
    }
    const up = flapUp(s.stood - m.jb * 0.35 - (1 - Math.cos(Math.atan2(p.x, p.z) * 0.5)) * 0.9); if (up <= 0) continue;
    const idle = (1 - gait) * Math.sin(s.t * 1.4 + m.jit * 9) * 0.012, bob = Math.abs(Math.sin(ph)) * 0.045 * gait;
    const sh = s.shout * (0.85 + 0.15 * Math.sin(s.t * 7 + m.jit * 20)), fold = -Math.PI / 2 * (1 - up);
    e.set(fold + lean + idle - sh * 0.06, yaw, 0, 'YXZ'); q.setFromEuler(e); root.compose(v3.set(x, y + 0.03 + bob, z), q, one);
    const a = legA(ph, gait) * amp, b = legA(ph + Math.PI, gait) * amp, long = m.kind === 'priest' || m.kind === 'bearer' ? 0.62 : 1;
    const ang = { legL: -a * long, legR: -b * long, armR: 0, armL: 0, horn: 0, pole: 0 };
    if (m.kind === 'guard') { ang.armR = a * 0.16; ang.armL = b * 0.12; if (sh) { ang.armR -= 0; } }
    else if (m.kind === 'folk') { ang.armR = a * 0.55 - sh * 2.5; ang.armL = b * 0.55 - sh * 2.6; if (m.parts.some((p) => p.staff)) ang.armR = a * 0.2 - sh * 0.5; }
    else if (m.kind === 'bearer') { ang.armR = a * 0.5; ang.armL = b * 0.5; }
    else ang.horn = 0.8 * (1 - Math.min(1, s.blow * 1.4 - m.jit * 0.4 < 0 ? 0 : s.blow * 1.4 - m.jit * 0.4));
    m.x = x; m.z = z;
    for (const pt of m.parts) {
      const J = JOINT[pt.joint];
      if (!J) out.multiplyMatrices(root, pt.at);
      else { const lift = m.kind === 'guard' && pt.joint === 'armR' ? sh * 0.5 : 0; jm.makeRotationX(ang[pt.joint]).setPosition(J[0], J[1] + lift, J[2]); out.multiplyMatrices(root, jm).multiply(pt.at); }
      pt.m.setMatrixAt(pt.m.count++, out);
    }
  }
  for (const m of insts) m.instanceMatrix.needsUpdate = true;
  ark.visible = false;
  ark.userData.at = center;
  if (!center) return;
  const c = center, up = flapUp(s.stood - 0.5), bob = Math.abs(Math.sin(s.phase)) * 0.03 * s.gait;
  ark.visible = up > 0; ark.position.set(c.x, 0.03 + bob, c.z); ark.rotation.set(-Math.PI / 2 * (1 - up), c.yaw, Math.sin(s.phase) * 0.012 * s.gait, 'YXZ');
}
