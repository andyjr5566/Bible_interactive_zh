// 場景：約旦河谷的耶利哥，一座泥磚城，城外是大麥田和棕樹（申 34:3「棕樹城」；書 3:15 收割的日子）
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createHarness } from './harness.js';
import { C } from './palette.js';
import * as PR from './prints.js';
import { bellows, merlonOutline } from './bellows.js';
import { printed } from './progress.js';

const { shade, mix, rgba } = P2, TAU = Math.PI * 2, D = P2.draw2;
export const WALL = { a: 12.6, b: 10.4, H: 5.2, D: 1.6, N: 16 };       // 城牆外緣的橢圓；形狀是示意，經文沒有說
export const ROAD = { a: 18.9, b: 16.4, half: 1.95 };                  // 繞城的路
const RAHAB = 58 * Math.PI / 180;                                      // 喇合家那一段的位置（畫面右前方）

/** 光：天還沒亮 → 日出 → 早晨 → 近午。印刷不變，只有光、影子和霧在變 */
export const MOODS = {
  night: { key: '#9fb2e6', ki: 1.35, dir: [-0.8, 0.8, 0.35], fill: '#7f8fd0', fi: 0.62, sky: '#5267ad', skyG: '#4b3a58', si: 0.85, leak: '#3a3a80', wrap: 0.4, glow: 1.6, lamp: 0,
    post: { exposure: 0.92, tint: [1.0, 0.98, 1.05], saturation: 1.02, haze: '#2a2c5e', hazeStart: 46, hazeEnd: 120, hazeAmount: 0.62, vignette: 0.12, vignetteColor: '#141433', shadowTint: '#23235a' } },
  dawn: { key: '#ffc9a4', ki: 2.75, dir: [-0.95, 0.42, 0.34], fill: '#b9b2e0', fi: 0.95, sky: '#dcc6e2', skyG: '#8d7884', si: 0.7, leak: '#76558c', wrap: 0.34, glow: 0.55, lamp: 0,
    post: { exposure: 0.9, tint: [1.02, 0.985, 1.01], saturation: 0.86, haze: '#dcb6ba', hazeStart: 50, hazeEnd: 130, hazeAmount: 0.46, vignette: 0.06, vignetteColor: '#3a2340', shadowTint: '#4a2c55' } },
  morning: { key: '#ffe3c4', ki: 3.1, glow: 0.0, dir: [-0.72, 0.82, 0.5], fill: '#e4d6de', fi: 0.72, sky: '#f4e6ea', skyG: '#b0917c', si: 0.42, leak: '#8f6470',
    post: { exposure: 0.87, tint: [1.01, 0.99, 0.995], saturation: 0.88, haze: '#e4cdb8', hazeStart: 60, hazeEnd: 150, hazeAmount: 0.32 } },
  dusk: { key: '#ffc79c', ki: 2.7, glow: 0.7, dir: [0.8, 0.6, 0.6], fill: '#c4b2d6', fi: 1.0, sky: '#ecc9c6', skyG: '#96788a', si: 0.7, leak: '#7d5584', wrap: 0.34, lamp: 0,
    post: { exposure: 0.93, tint: [1.02, 0.985, 1.0], saturation: 0.84, haze: '#dca99a', hazeStart: 52, hazeEnd: 130, hazeAmount: 0.4, vignette: 0.05, vignetteColor: '#3a1f3c', shadowTint: '#4c2b58' } },
  // 有月亮的夜：近看人的時候用，比 night 亮
  moon: { key: '#a9bcf8', ki: 1.85, glow: 1.0, dir: [0.35, 0.95, 0.7], fill: '#8f9ce0', fi: 0.95, sky: '#6f82d0', skyG: '#5a4668', si: 1.0, leak: '#44448c', wrap: 0.42, lamp: 0,
    post: { exposure: 0.82, tint: [0.96, 0.985, 1.1], saturation: 1.02, haze: '#2f346c', hazeStart: 46, hazeEnd: 120, hazeAmount: 0.6, vignette: 0.1, vignetteColor: '#171738', shadowTint: '#26265e' } },
  // 在城裡看喇合家的門口：光從城裡這一邊來，帶一點火把的暖色
  inner: { key: '#cdbce0', ki: 1.7, glow: 0.8, dir: [-0.55, 0.9, -0.75], fill: '#a08fc8', fi: 0.95, sky: '#7f86c8', skyG: '#7a5560', si: 1.0, leak: '#5a4680', wrap: 0.42, lamp: 0,
    post: { exposure: 0.84, tint: [0.98, 0.98, 1.08], saturation: 1.0, haze: '#2f346c', hazeStart: 46, hazeEnd: 120, hazeAmount: 0.55, vignette: 0.1, vignetteColor: '#1c1636', shadowTint: '#2e2860' } },
  noon: { key: '#ffecd0', ki: 3.15, glow: 0.0, dir: [0.5, 1.0, 0.52], fill: '#ece2e2', fi: 0.7, sky: '#f6eeee', skyG: '#b8987e', si: 0.42, leak: '#94686a',
    post: { exposure: 0.88, tint: [1.0, 0.99, 1.0], saturation: 0.92, haze: '#e6d6c4', hazeStart: 64, hazeEnd: 160, hazeAmount: 0.28 } },
};

export const H = createHarness({
  ground: C.ground, stock: '#f8f1e6', autoOpen: false, roam: true, crossTurn: 40, moods: MOODS, heroHeight: 1.9,
  view: { pitch: 47, dist: 62, target: [0, 1.5, 0], fov: 26 }, bounds: { x0: -72, x1: 72, z0: -66, z1: 62 },
  light: { key: MOODS.morning.key, keyIntensity: 3.1, keyDir: MOODS.morning.dir, fill: MOODS.morning.fill, fillIntensity: 0.72, sky: MOODS.morning.sky, ground: MOODS.morning.skyG, skyIntensity: 0.42, leak: MOODS.morning.leak, shadowExtent: 30, softness: 0.22, maxPenumbra: 0.9, target: undefined },
  lens: { ...MOODS.morning.post, focusBand: 0.62, ramp: 0.4, maxBlur: 11, greenDesat: 0.1, contrast: 1.14 },
});
const { THREE } = H;

/** 等弧長的橢圓：at(s) 給位置，s 用單位長度，從 +x 往 +z 的反方向（畫面前方由左往右走） */
export function ellipsePath(a, b, start = Math.PI / 2) {
  const N = 1440, S = new Float64Array(N + 1);
  let px = Math.cos(start) * a, pz = Math.sin(start) * b;
  for (let i = 1; i <= N; i++) { const t = start - i / N * TAU, x = Math.cos(t) * a, z = Math.sin(t) * b; S[i] = S[i - 1] + Math.hypot(x - px, z - pz); px = x; pz = z; }
  const L = S[N];
  const angle = (s) => { s = ((s % L) + L) % L; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return start - (lo + (s - S[lo]) / (S[hi] - S[lo] || 1)) / N * TAU; };
  return { L, angle, at(s, off = 0) { const t = angle(s), c = Math.cos(t), n = Math.sin(t), l = Math.hypot(b * c, a * n), nx = b * c / l, nz = a * n / l; return { x: a * c + nx * off, z: b * n + nz * off, nx, nz, yaw: Math.atan2(nz, -nx) }; } };   // yaw：前進的方向
}
export const road = ellipsePath(ROAD.a, ROAD.b);

// ---- 印在地上的東西 -------------------------------------------------------------------------------------------
const ring = (a, b, n = 180, wob = 0.16) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, w = Math.sin(t * 7 + a) * wob + Math.sin(t * 13 + b) * wob * 0.6; return [Math.cos(t) * (a + w), Math.sin(t) * (b + w)]; });
export const FIELDS = [[-33, 9, 15, 10, 0.28], [-31, -13, 13, 9, -0.18], [32, 13, 14, 10, -0.3], [34, -8, 12, 10, 0.16], [-14, 33, 14, 9, -0.1], [15, 34, 13, 9, 0.14], [2, -35, 16, 9, 0.05], [-22, -35, 11, 8, 0.2]];
const brook = [[62, -44], [44, -32], [29, -24], [26, -14], [25.5, 0], [30, 24], [26, 40], [34, 62]];
const brookLine = P2.pathLine(brook), lane = P2.pathLine([[-10, 18], [-13, 23], [-21, 27], [-27, 38], [-26, 62]]);
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, line, drifts, water }) => {
  washes(C.wash);
  for (const [fx, fz, fw, fd, fa] of FIELDS) {
    const ca = Math.cos(fa), sa = Math.sin(fa), at = ([u, v]) => [fx + u * ca - v * sa, fz + u * sa + v * ca];
    torn([[-fw / 2, -fd / 2], [fw / 2, -fd / 2 + 0.6], [fw / 2 - 0.4, fd / 2], [-fw / 2 + 0.5, fd / 2 - 0.3]].map(at), rgba(mix(C.barley, C.ground, 0.35), 0.95));
    for (let v = -fd / 2 + 0.7; v < fd / 2 - 0.4; v += 0.95) line([at([-fw / 2 + 0.6, v]), at([fw / 2 - 0.6, v])], 0.26, rgba(C.barleyDk, 0.42));
  }
  water(bandOf(brookLine.pts, (t) => 1.25 + Math.sin(t * 30) * 0.2), { colors: ['#7fb0ad', '#5d9396'], rim: '#efe0c4', rimPts: bandOf(brookLine.pts, 1.8), deepPts: bandOf(brookLine.pts, 0.6), markColor: 'rgba(250,244,228,0.85)' });
  torn(bandOf(lane.pts, 1.3), C.trail);
  // 城腳的土坡，和繞城的路
  torn(ring(ROAD.a - 3.3, ROAD.b - 3.3), rgba(shade(C.ground, -0.07), 0.9));
  torn(ring(WALL.a + 1.7, WALL.b + 1.7), rgba(mix(C.ground, C.brick, 0.2), 0.9));
  g.save(); g.beginPath();
  const p = (pts, rev) => (rev ? pts.slice().reverse() : pts).forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
  p(ring(ROAD.a + ROAD.half + 0.5, ROAD.b + ROAD.half + 0.5)); g.closePath(); p(ring(ROAD.a - ROAD.half - 0.5, ROAD.b - ROAD.half - 0.5), true); g.closePath();
  g.fillStyle = C.trail; g.fill('evenodd'); g.strokeStyle = 'rgba(255,248,232,0.8)'; g.lineWidth = 0.15 * ppu; g.stroke(); g.restore();
  for (let k = 0; k < 5200; k++) { const s = rnd() * road.L, q = road.at(s, (rnd() - 0.5) * 2 * (ROAD.half + 0.2)), r = (0.05 + rnd() * 0.07) * ppu; g.fillStyle = rnd() < 0.62 ? rgba(C.trailDk, 0.42) : 'rgba(255,246,228,0.75)'; g.beginPath(); g.ellipse(X(q.x), Z(q.z), r * 1.4, r, rnd() * 3, 0, 7); g.fill(); }
  // 城裡的地：踩實的土和一塊塊石板
  torn(ring(WALL.a - WALL.D * 0.5, WALL.b - WALL.D * 0.5, 120, 0.05), mix(C.ground, C.plaster, 0.4), 'rgba(0,0,0,0)');
  for (let k = 0; k < 420; k++) { const t = rnd() * TAU, q = Math.sqrt(rnd()) * 0.86, x = Math.cos(t) * WALL.a * q, z = Math.sin(t) * WALL.b * q; g.fillStyle = rgba(rnd() < 0.5 ? shade(C.ground, -0.12) : '#fff1d8', 0.6); g.beginPath(); g.ellipse(X(x), Z(z), (0.2 + rnd() * 0.24) * ppu, (0.14 + rnd() * 0.16) * ppu, rnd() * 3, 0, 7); g.fill(); }
  drifts((x, y) => {
    const u = rnd();
    if (u < 0.6) { g.strokeStyle = rgba(rnd() < 0.5 ? '#8d8a58' : '#a99a5e', 0.8); g.lineWidth = 2; for (let q = -1; q < 2; q++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + q * 3.4, y - 6 - rnd() * 4); g.stroke(); } }
    else { g.fillStyle = rgba(u < 0.8 ? shade(C.ground, -0.22) : '#fff3dc', 0.75); g.beginPath(); g.ellipse(x, y, 2 + rnd() * 4, 1.5 + rnd() * 2.4, rnd() * 3, 0, 7); g.fill(); }
  });
}, { ppu: 20 });

await printed(0.1);

// ---- 城牆 -------------------------------------------------------------------------------------------------------
const wallPath = ellipsePath(WALL.a, WALL.b, RAHAB), step = wallPath.L / WALL.N;
// s 增加的方向在畫面前方是由左往右，這裡要讓編號往左走，所以取負
const V = Array.from({ length: WALL.N }, (_, i) => wallPath.at(-(i - 0.5) * step));
const chord = (i) => { const p = V[i], q = V[(i + 1) % WALL.N]; return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, w: Math.hypot(p.x - q.x, p.z - q.z) }; };
const NP = 4, WMAX = Math.max(...V.map((_, i) => chord(i).w)) + 0.02;
const creases = (h, n) => Array.from({ length: n - 1 }, (_, i) => h * (i + 1) / n);
const rect = (w, h) => P2.shape.rect(w, h), deep = (w, d) => [[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]];
const wallCr = creases(WALL.H, NP), PW = WMAX + 0.3;
const wallFront = [1, 2, 3].map((k) => H.printed(rect(PW, WALL.H), PR.brickWall({ seed: k, creases: wallCr, plaster: [0.5, 0.8, 0.3][k - 1] }), { res: 1.15 }));
const GW = 5.0, GD = 3.0, GH = 6.4, gateCr = creases(GH, NP);
const gate = { front: H.printed(rect(GW, GH), PR.brickWall({ seed: 7, creases: gateCr, plaster: 0.35, gate: true }), { res: 1.5 }), side: H.printed(rect(GD, GH), PR.brickWall({ seed: 8, creases: gateCr, plaster: 0.4 })), back: H.printed(rect(GW, GH), PR.plasterWall({ seed: 9, base: C.plasterB, creases: gateCr, door: [0, 2.2, 3.3] })), top: null, merlon: null };
const wallBack = [1, 2].map((k) => H.printed(rect(PW, WALL.H), PR.plasterWall({ seed: 20 + k, base: k === 1 ? C.plasterB : C.plaster, creases: wallCr })));
const wallTop = [1, 2].map((k) => H.printed(deep(PW + 0.2, WALL.D + 0.2), PR.flatRoof({ seed: 30 + k, base: C.walk, slabs: true })));
const merlonMat = { outline: (l) => merlonOutline(l), materials: H.printed(rect(PW + 0.2, 1.0), PR.merlonPrint(C.brickLt)) };
const TW = 2.7, TD = 2.5, TH = 6.5, towerCr = creases(TH, NP);
const tower = { front: H.printed(rect(TW, TH), PR.brickWall({ seed: 11, creases: towerCr, base: C.brickDk, plaster: 0.4 }), { res: 1.15 }), side: H.printed(rect(TD, TH), PR.brickWall({ seed: 12, creases: towerCr, base: C.brickDk, plaster: 0.4 })), back: null, top: H.printed(deep(TW + 0.2, TD + 0.2), PR.flatRoof({ seed: 40, base: C.walk, slabs: true })), merlon: merlonMat };
tower.back = tower.front;

export const walls = [];                                            // 每一段：{ kind, i, set, group, x, z, nx, nz, k }
const WOBBLE = P2.rng(77);
const put = (node, x, z, yaw, extra) => { node.position.set(x, 0.02, z); node.rotation.y = yaw; H.scene.add(node); const w = { group: node, set: node.userData.set, x, z, yaw, nx: Math.sin(yaw), nz: Math.cos(yaw), jit: WOBBLE(), ...extra }; walls.push(w); return w; };
const far = (i) => WALL.N / 2 - Math.min(i, WALL.N - i);            // 0：喇合家的正對面，最先塌；越靠近她家越晚
for (let i = 0; i < WALL.N; i++) {
  const c = chord(i), nn = wallPath.at(-i * step), p = V[i], q = V[(i + 1) % WALL.N], yaw = Math.atan2(-(q.z - p.z), q.x - p.x) ;
  // 外法線：取和橢圓法線同方向的那一個
  let nx = -(q.z - p.z), nz = q.x - p.x; const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * nn.nx + nz * nn.nz < 0) { nx = -nx; nz = -nz; }
  const ny = Math.atan2(nx, nz), taper = 2 * WALL.D * Math.tan(Math.PI / WALL.N) * 1.02;
  const keep = i === 0;
  const node = bellows({ w: c.w + 0.02, d: WALL.D, H: WALL.H, n: NP, taper: keep ? 0 : taper, sides: keep, merlons: 'front',
    mats: { front: wallFront[i % 3], back: wallBack[i % 2], side: tower.side, top: wallTop[i % 2], merlon: merlonMat } });
  put(node, c.x, c.z, ny, { kind: keep ? 'rahab' : 'wall', i, k: far(i), w: c.w, y: WALL.H });
}
for (const j of [5, 7, 9, 11, 13, 15]) {
  const p = V[j], yaw = Math.atan2(p.nx, p.nz);
  const node = bellows({ w: TW, d: TD, H: TH, n: NP, merlons: 'all', lift: 0.46, mats: tower });
  put(node, p.x + p.nx * 0.55, p.z + p.nz * 0.55, yaw, { kind: 'tower', i: j, k: WALL.N / 2 - Math.min(j - 0.5, WALL.N - j + 0.5) + 0.1, y: TH });
}
{ // 城門樓：城門關得嚴緊（書 6:1）
  gate.top = H.printed(deep(GW + 0.2, GD + 0.2), PR.flatRoof({ seed: 41, base: C.walk, slabs: true })); gate.merlon = merlonMat;
  const c = walls.find((w) => w.kind === 'wall' && w.i === 3);
  put(bellows({ w: GW, d: GD, H: GH, n: NP, merlons: 'all', lift: 0.46, mats: gate }), c.x + c.nx * 0.7, c.z + c.nz * 0.7, c.yaw, { kind: 'tower', i: 3, k: c.k + 0.1, y: GH });
}
// 喇合的家：在城牆上（書 2:15），窗戶朝城外，房頂有麻稭（書 2:6）
export const RH = { w: 3.5, d: 3.1, H: 8.0 };
const hw = creases(RH.H, 6), houseMat = {
  front: H.printed(rect(RH.w, RH.H), PR.plasterWall({ seed: 61, base: '#efd3a9', creases: hw, windows: [[0, 5.45, 1.15, 1.35]] }), { res: 2 }),
  side: H.printed(rect(RH.d, RH.H), PR.plasterWall({ seed: 62, base: '#e6c497', creases: hw, windows: [[0, 5.7, 0.6, 0.8]] }), { res: 1.4 }),
  back: H.printed(rect(RH.w, RH.H), PR.plasterWall({ seed: 63, base: '#e6c497', creases: hw, door: [0.3, 1.1, 2.3], windows: [[-0.8, 5.5, 0.6, 0.8]] })),
  top: H.printed(deep(RH.w + 0.2, RH.d + 0.2), PR.flatRoof({ seed: 64, base: '#f1dcb8', mat: '#c79a5a' })),
  merlon: { outline: (l) => [[-l / 2, 0], [l / 2, 0], [l / 2, 0.36], [-l / 2, 0.36]], materials: H.printed(rect(RH.w + 0.3, 0.36), PR.merlonPrint('#e9cb9e')) },
};
const rw = walls[0], house = bellows({ w: RH.w, d: RH.d, H: RH.H, n: 6, merlons: 'all', mats: houseMat, lift: 0.3 });
export const rahab = put(house, rw.x + rw.nx * 0.42, rw.z + rw.nz * 0.42, rw.yaw, { kind: 'house', i: 0, k: 99, y: RH.H });
rahab.front = houseMat.front; rahab.merlons = merlonMat.materials;
house.userData.setGlow = (v) => { for (const m of [houseMat.front, houseMat.side, houseMat.back]) if (m[0].emissiveMap) m[0].emissiveIntensity = v; }; H.glowing(house);
// 朱紅線繩：繫在窗上，垂在牆外
{
  const len = 3.5, rope = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.scarlet); g.beginPath(); const x = (y) => Math.sin(y * 1.9) * 0.07;
    g.moveTo(x(0) - 0.13, 0.16); for (let y = 0.16; y <= len; y += 0.1) g.lineTo(x(y) - 0.115, y); for (let y = len; y >= 0.16; y -= 0.1) g.lineTo(x(y) + 0.115, y); g.closePath(); g.fill();
    D.ell(g, 0, len - 0.02, 0.17, 0.2); D.ell(g, -0.2, len + 0.1, 0.17, 0.1, 0.5); D.ell(g, 0.2, len + 0.1, 0.17, 0.1, -0.5); D.rect(g, -0.075, len, 0.15, 0.62, 0.06); for (const s of [-1, 0, 1]) D.poly(g, [[s * 0.05 - 0.06, 0.3], [s * 0.05 + 0.06, 0.3], [s * 0.13 + 0.05, 0], [s * 0.13 - 0.05, 0]]);
    g.strokeStyle = ink(shade(C.scarlet, -0.35), 'print'); g.lineWidth = 0.035; for (let y = 0.3; y < len - 0.2; y += 0.2) { g.beginPath(); g.moveTo(x(y) - 0.11, y); g.lineTo(x(y + 0.13) + 0.11, y + 0.13); g.stroke(); }
    g.strokeStyle = ink(shade(C.scarlet, 0.35), 'print'); for (let y = 0.4; y < len - 0.2; y += 0.2) { g.beginPath(); g.moveTo(x(y) - 0.09, y); g.lineTo(x(y + 0.1) + 0.05, y + 0.1); g.stroke(); }
  }, { w: 1.2, h: len + 0.7, name: 'cord' });
  const mat = H.printed(rope[0], rope[1], { res: 2 }), top = new THREE.Group(), m = H.popup(rope[0], rope[1], { materials: mat, node: null, x: 0, z: 0, yaw: 0, parent: top, order: 0 });
  // popup 給的樞紐在底邊；繩子要從上面掛下來，所以自己放
  H.hinges.splice(H.hinges.indexOf(m), 1); top.clear();
  const card = m.pivot.children[0]; card.position.y = -len; top.add(card); top.position.set(0, 5.5 - RH.H, 0.19);
  house.userData.lid.add(top); rahab.cord = top;                    // 掛在屋頂的座標上，跟著屋子升起
  H.onStep((t) => { top.rotation.z = Math.sin(t * 1.3) * 0.035 + Math.sin(t * 0.53 + 1) * 0.025; top.rotation.x = 0.02 + Math.max(0, Math.sin(t * 0.9)) * 0.03; });
  // 房頂的麻稭：三捆
  const flax = P2.drawnPiece((g, ink) => { const r = P2.rng(5); g.fillStyle = ink('#dcbf80'); D.poly(g, [[-0.46, 0], [0.46, 0], [0.17, 0.5], [0.4, 0.98], [0.2, 1.1], [0, 1.02], [-0.22, 1.12], [-0.4, 0.96], [-0.17, 0.5]]); g.strokeStyle = ink('#b08f4e', 'print'); g.lineWidth = 0.035; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 0.13, 0.03); g.quadraticCurveTo(i * 0.035, 0.5, i * 0.115, 1.0 + r() * 0.05); g.stroke(); } g.fillStyle = ink('#8d6a35'); D.rect(g, -0.24, 0.43, 0.48, 0.14, 0.05); }, { w: 1.1, h: 1.2, name: 'flax' });
  rahab.flax = [[-0.95, -0.85, 0.3], [-0.2, -2.1, -0.25], [0.95, -2.0, 0.2]].map(([x, z, y]) => { const h = H.popup(flax[0], flax[1], { parent: house.userData.lid, x, z, yaw: y, cross: true, order: 40, res: 1.3 }); h.group.position.y = 0.05; return h; });
}

await printed(0.25);
H.warmDraw();

// ---- 城裡的屋子、棕樹 ------------------------------------------------------------------------------------------
export const homes = [];
const kinds = [
  { w: 2.7, d: 2.4, h: 2.9, base: C.plaster, win: [[-0.6, 1.5, 0.5, 0.6], [0.65, 1.5, 0.5, 0.6]], door: null },
  { w: 2.3, d: 2.5, h: 3.7, base: C.plasterB, win: [[0.1, 2.3, 0.55, 0.65]], door: [-0.2, 0.7, 1.4] },
  { w: 3.1, d: 2.3, h: 2.4, base: C.plasterC, win: [[0.85, 1.05, 0.5, 0.55]], door: [-0.6, 0.75, 1.4] },
  { w: 2.2, d: 2.2, h: 4.4, base: '#d99b76', win: [[0, 3.0, 0.5, 0.65], [0, 1.4, 0.5, 0.65, false]], door: null },
];
const matCol = ['#b0603f', '#7c8a5a', '#c79a5a', '#5f7f96'];
let hs = 200;
function home(x, z, yaw, k, s = 1, order = null, parent = null) {
  const K = kinds[k], fp = [[-K.w / 2, 0], [K.w / 2, 0], [K.w / 2, -K.d], [-K.w / 2, -K.d]].map(([a, b]) => [a * s, b * s]), sd = hs += 7;
  const node = prismFold(fp, { h: K.h * s, roof: 'flat', center: true, paper: H.paper, seed: sd, print: { pxPerUnit: 34, effects: 1, back: false }, edgeWidth: 0.07,
    paints: { wall: [PR.plasterWall({ seed: sd, base: K.base, windows: K.win.map(([wx, y, w, h, l]) => [(wx + K.w / 2) * s, y * s, w * s, h * s, l]), door: K.door && [(K.door[0] + K.w / 2) * s, K.door[1] * s, K.door[2] * s], band: k % 2 ? shade(K.base, -0.22) : null }), PR.plasterWall({ seed: sd + 1, base: shade(K.base, -0.04), windows: [[K.d * s / 2, K.h * s * 0.58, 0.45, 0.55]] })], roof: PR.flatRoof({ seed: sd, base: k % 2 ? C.roofB : C.roof, mat: matCol[(sd / 7) % 4 | 0] }) } });
  const h = H.popup(null, null, { node, height: K.h * s, x, z, yaw, parent, order }); H.glowing(h.group); homes.push(h); h.top = node.userData.top; h.kh = K.h * s;
  return h;
}
for (const [x, z, yaw, k, s] of [
  [-6.3, 3.2, 0.25, 0], [-3.1, 5.0, 0.12, 2], [0.4, 5.3, -0.08, 1], [3.6, 3.9, -0.18, 0], [6.4, 1.6, -0.35, 2], [-7.6, -0.6, 0.4, 1],
  [-4.0, 1.4, 0.1, 3], [3.4, 0.7, -0.12, 3], [6.9, -2.3, -0.25, 1], [-6.0, -3.7, 0.2, 0], [-2.6, -5.0, 0.05, 1], [1.2, -5.2, -0.06, 2], [4.5, -4.6, -0.2, 0],
]) home(x, z, yaw, k, s || 1);
await printed(0.4);
{ // 高處的大屋：兩層
  const big = home(-0.3, 1.3, 0.04, 2, 1.55), up = home(-0.2, 0.2, 0.04, 1, 0.9, big.order - 0.6, big.top); homes.push(up);
}
const palms = [1, 2, 3, 4].map((k) => { const p = PR.palm(300 + k, 5.4 + k * 0.55); return { pts: p[0], mat: H.printed(p[0], p[1], { cross: true, res: 1.1 }) }; });
let pk = 0;
export const greens = [];
const palmAt = (x, z, s = 1) => { const p = palms[pk++ % 4], h = H.popup(p.pts, null, { x, z, cross: true, materials: p.mat, scale: s, sway: 0.55 }); h.palm = true; greens.push(h); return h; };
for (const [x, z, s] of [[-5.6, 5.9, 0.8], [6.0, 4.6, 0.78], [-1.2, -3.0, 0.85], [8.4, -0.3, 0.7], [-8.6, -2.6, 0.72], [2.6, -2.6, 0.8]]) palmAt(x, z, s);

await printed(0.5);

// ---- 城外 -------------------------------------------------------------------------------------------------------
let rnd = P2.rng(501);
const roadDist = (x, z) => { const t = Math.atan2(z / ROAD.b, x / ROAD.a), r = Math.hypot(Math.cos(t) * ROAD.a, Math.sin(t) * ROAD.b); return Math.hypot(x, z) - r; };   // 負的在路的裡面
const inField = (x, z, m = 0) => FIELDS.some(([fx, fz, fw, fd, fa]) => { const dx = x - fx, dz = z - fz, u = dx * Math.cos(fa) + dz * Math.sin(fa), v = -dx * Math.sin(fa) + dz * Math.cos(fa); return Math.abs(u) < fw / 2 + m && Math.abs(v) < fd / 2 + m; });
const free = (x, z, m = 0) => roadDist(x, z) > ROAD.half + 1.0 + m && brookLine.dist(x, z) > 2 + m && lane.dist(x, z) > 1.7 + m;
const barley = [1, 2, 3].map((k) => { const p = PR.barleyRow(400 + k); return { pts: p[0], mat: H.printed(p[0], p[1], { res: 0.9 }) }; });
let bk = 0;
for (const [fx, fz, fw, fd, fa] of FIELDS) for (let v = -fd / 2 + 1; v < fd / 2 - 0.3; v += 1.3) for (let u = -fw / 2 + 2.6; u < fw / 2 - 1.6; u += 4.7) {
  const x = fx + u * Math.cos(fa) - v * Math.sin(fa), z = fz + u * Math.sin(fa) + v * Math.cos(fa); if (!free(x, z, 1.6) || (rnd() < 0.08)) continue;
  const b = barley[bk++ % 3]; greens.push(H.popup(b.pts, null, { x, z, yaw: -fa + (rnd() - 0.5) * 0.08, materials: b.mat, scale: 0.92 + rnd() * 0.16, sway: 0.8 }));
}
const low = [];
for (const c of [C.shrub, C.shrubB, '#8d9a78']) { const pts = P2.roughen(P2.shape.mound(rnd, { w: 2.7, h: 1.5, lobes: 7, depth: 0.16 }), rnd); low.push({ pts, mat: H.printed(pts, PR.shrubPrint(c)), sway: 0.5, w: 3 }); }
for (const c of [C.rock, C.stoneLt]) { const pts = P2.roughen(P2.shape.mound(rnd, { w: 2.0, h: 1.05, lobes: 4, depth: 0.1 }), rnd); low.push({ pts, mat: H.printed(pts, PR.rockPrint(c)), sway: 0, w: 2 }); }
const placed = [];
for (let gz = -52; gz <= 50; gz += 2.7) for (let gx = -50; gx <= 50; gx += 2.7) {
  const x = gx + (rnd() - 0.5) * 2.2, z = gz + (rnd() - 0.5) * 2.2, r = Math.hypot(x, z), n = 0.5 + 0.28 * Math.sin(x * 0.17 + 1) * Math.sin(z * 0.15 + 2) + 0.2 * Math.sin(x * 0.31 - z * 0.22), u = rnd(), u2 = rnd();
  if (!free(x, z) || inField(x, z, 0.7) || r > 56) continue;
  const front = z > 0 ? 1 : 0, clear = roadDist(x, z) > (front ? 15 : 5.5);                       // 鏡頭在城外看進來：路的外側只放矮的
  const camp = x < 2 && z > 30;                                                                   // 營地那一片不種高的，才看得到帳棚
  if (clear && !camp && n > 0.5 && u < 0.5 && placed.every(([a, b]) => Math.hypot(a - x, b - z) > 5)) { placed.push([x, z]); palmAt(x, z, 0.95 + u2 * 0.35); if (u2 < 0.5) palmAt(x + 2.1, z + 1.0, 0.75 + u2 * 0.3); continue; }
  if (u < 0.34 + n * 0.3) { const L = low[Math.floor(u2 * 5)], s = 0.55 + rnd() * 0.5; greens.push(H.popup(L.pts, null, { x, z, materials: L.mat, scale: s, sway: L.sway })); if (rnd() < 0.55) { const M = low[Math.floor(rnd() * 5)]; greens.push(H.popup(M.pts, null, { x: x + (rnd() - 0.5) * 2.4, z: z + 0.7, materials: M.mat, scale: s * 0.62, sway: M.sway })); } }
}
await printed(0.6);
// 城西的山（書 2:16）：一層一層往後疊。屋裡那一面和山的背面沒有人看得到，不另外印（back: false）
for (const [x, z, w, h] of [[-34, -50, 34, 11], [0, -55, 40, 13], [36, -50, 34, 10.5], [-60, -26, 26, 9], [60, -28, 26, 9]]) {
  const y = Math.atan2(-x, -z + 20) * 0.6;
  for (let k = 0; k < 4; k++) { const pts = P2.roughen(P2.shape.hill(P2.rng(700 + k * 13 + Math.round(x)), { w: w * (1 - k * 0.07), h: h * (1 - k * 0.2), bumps: 3 }), rnd); greens.push(H.popup(pts, PR.hillPrint(C.hill[k]), { x: x + (k - 1.5) * 1.5, z: z + k * 1.7, yaw: -y * 0.4, res: 0.5, back: false })); }
}
await printed(0.7);
{ const J = PR.jar(), mat = H.printed(J[0], J[1], { cross: true, res: 1.4 }); for (const [x, z, s] of [[-4.6, 6.7, 0.75], [-3.9, 7.0, 0.6], [5.0, 6.0, 0.7], [1.9, 7.1, 0.62], [-8.3, 1.8, 0.65], [8.6, 2.6, 0.7]]) greens.push(H.popup(J[0], null, { x, z, cross: true, materials: mat, scale: s })); }

/** 全部的紙：由外往內豎起來 */
export function riseWorld(delay = 0) {
  for (const h of H.hinges) { if (h.manual) continue; const r = Math.hypot(h.x, h.z), city = homes.includes(h); H.fold(h, true, delay + (city ? 1.3 + r * 0.05 : Math.max(0, (46 - Math.min(46, r)) * 0.022)) + Math.max(0, h.jit)); }
}

export function worldUp() {
  for (const h of H.hinges) h.reset(1);
}

export function worldFlat() {
  for (const h of H.hinges) h.reset(0);
}
