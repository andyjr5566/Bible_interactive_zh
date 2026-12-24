// 風箱盒：四面牆各自沿橫摺線一正一反地摺，頂面一直保持水平。攤平時就地疊成一疊，拉起來就是一段城牆、一座塔、一間屋。
// 全部只有繞摺線的轉動，沒有任何一片被拉長或縮短。
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const T = 0.08;                                   // 紙厚
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 一面摺牆：materials 是整面牆的一次印刷，n 段共用；寬可以比印刷窄（wCut）。面朝 +z，底邊在 y=0。 */
function pleatedWall(w, H, n, materials, wCut = w) {
  const g = new THREE.Group(), q = H / n, strips = [];
  for (let i = 0; i < n; i++) {
    const m = makeCard(null, { geomPts: [[-wCut / 2, i * q], [wCut / 2, i * q], [wCut / 2, (i + 1) * q], [-wCut / 2, (i + 1) * q]], materials, thickness: T });
    m.position.y = -i * q; m.name = 'strip';
    const pv = new THREE.Group(); pv.add(m); g.add(pv); strips.push(pv);
  }
  g.userData.set = (c, s, a, lay) => {
    for (let i = 0; i < n; i++) { const p = strips[i]; p.position.set(0, i * q * c + (i + 0.6) * T * 1.05 * lay, i % 2 ? q * s : 0); p.rotation.x = i % 2 ? -a : a; }
  };
  return g;
}

/**
 * bellows({ w, d, H, n, mats: { front, side, back, top, merlon, merlonSide }, taper, sides, merlons })
 * 原點在正面底邊的中央；+z 朝城外；盒子往 -z 長。taper：背面比正面窄多少（多邊形的城圈，裡側比較短）。
 */
export function bellows({ w, d, H, n = 4, mats, taper = 0, sides = true, merlons = 'front', lift = 0 }) {
  const g = new THREE.Group(), wb = w - taper;
  const front = pleatedWall(w, H, n, mats.front); g.add(front);
  const back = pleatedWall(w, H, n, mats.back, wb); back.rotation.y = Math.PI; back.position.z = -d; g.add(back);
  const walls = [front, back];
  if (sides) for (const s of [1, -1]) {
    const side = pleatedWall(d, H, n, mats.side); side.rotation.y = s * Math.PI / 2; side.position.set(s * (w / 2 - T / 2), 0, -d / 2); g.add(side); walls.push(side);
  }
  // 頂面：梯形，朝上
  const lid = new THREE.Group(); g.add(lid);
  const o = 0.06, top = makeCard(null, { geomPts: [[-w / 2 - o, -o], [w / 2 + o, -o], [wb / 2 + o, d + o], [-wb / 2 - o, d + o]], materials: mats.top, thickness: T });
  top.rotation.x = -Math.PI / 2; lid.add(top);
  const flaps = [];
  const addMerlon = (mat, len, x, z, ry) => {
    if (!mat) return;
    const yaw = new THREE.Group(); yaw.position.set(x, T / 2, z); yaw.rotation.y = ry;
    const pv = new THREE.Group(), m = makeCard(null, { geomPts: mat.outline(len), materials: mat.materials, thickness: T }); pv.add(m); yaw.add(pv); lid.add(yaw); flaps.push(pv);
  };
  if (merlons) addMerlon(mats.merlon, w, 0, -T / 2, 0);
  if (merlons === 'all') { addMerlon(mats.merlon, w, 0, -d + T / 2, Math.PI); addMerlon(mats.merlon, d - 0.16, w / 2 - T / 2, -d / 2, Math.PI / 2); addMerlon(mats.merlon, d - 0.16, -w / 2 + T / 2, -d / 2, -Math.PI / 2); }
  g.userData.lid = lid;                             // 頂面的座標：放在屋頂上的東西跟著它升降
  g.userData.set = (h) => {                         // h：1 站直，0 攤平
    const c = Math.min(1, Math.max(0, h)), a = Math.acos(c), s = Math.sin(a), lay = 1 - c;
    for (const p of walls) p.userData.set(c, s, a, lay);
    lid.position.y = H * c + (n + 0.6) * T * 1.05 * lay + lift * lay + T / 2;
    for (const p of walls) p.position.y = lift * lay;
    const f = -Math.PI / 2 * 0.97 * (1 - sm(0.12, 0.55, c)); for (const p of flaps) p.rotation.x = f;
  };
  g.userData.set(1);
  return g;
}

/** 城垛：一條牆頭，上面一個個圓角的齒。outline(len) 給出那個長度的外形 */
export function merlonOutline(len, { base = 0.42, h = 0.5, tooth = 0.62, gap = 0.44 } = {}) {
  const n = Math.max(1, Math.round((len + gap) / (tooth + gap))), k = (len + gap) / (n * (tooth + gap)), t = tooth * k, g = gap * k, r = 0.12;
  const p = [[-len / 2, 0], [len / 2, 0]];
  for (let i = n - 1; i >= 0; i--) {
    const x0 = -len / 2 + i * (t + g), x1 = x0 + t;
    if (i < n - 1) p.push([x1, base]);
    p.push([x1, base + h - r], [x1 - r * 0.4, base + h - r * 0.25], [x1 - r, base + h], [x0 + r, base + h], [x0 + r * 0.4, base + h - r * 0.25], [x0, base + h - r]);
    if (i > 0) p.push([x0, base]);
  }
  p[1] = [len / 2, 0];
  return p;
}
export { P2 };
