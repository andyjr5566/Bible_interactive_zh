import { H, walls, WALL } from './scene.js';
import { ss } from './camera.js';
const { THREE } = H;
export const up = (x) => { if (x <= 0) return 0; if (x < 0.55) { const u = x / 0.55; return Math.sin(u * Math.PI / 2) ** 1.25; } return 1 - 0.05 * Math.exp(-(x - 0.55) * 6) * Math.abs(Math.sin((x - 0.55) * 13)); };
/** 從喇合家的正對面開始，沿著兩邊往她家塌過來 */
export const fallStart = (T, w) => T.fall + (w.k / 7) * 2.65 + w.jit * 0.07 + (w.kind === 'tower' ? 0.05 : 0);
export const FALL = 0.62;
function setWall(w, h, dx = 0) {
  w.set(h); w.group.position.x = w.x + w.nz * dx + 0; w.group.position.z = w.z - w.nx * dx; w.h = h;
}
export function riseWalls(t) {
  for (const w of walls) {
    const h = up(t - 0.35 - (w.kind === 'house' ? 1.5 : 0.9 * (Math.abs(w.x) / WALL.a * 0.3 + (w.z / WALL.b + 1) / 2 * 0.7)) - w.jit * 0.12);
    setWall(w, h);
  }
}
export function standWalls() {
  for (const w of walls) setWall(w, 1);
}
export function fallWalls(T, t) {
  for (const w of movers) {
    let h = 1, dx = 0;
    const x = t - fallStart(T, w);
    if (x > 0) { const u = Math.min(1, x / FALL); h = 1 - u * u * (0.75 + 0.25 * u); if (x > FALL) { const b = x - FALL; h = 0.055 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 16)); } }
    if (t > T.cry + 0.5 && x < FALL) dx = Math.sin(t * 61 + w.i * 2) * 0.028 * ss(T.cry + 0.5, T.fall, t);
    setWall(w, h, dx);
  }
}

// ---- 塵土和碎磚：小紙片 --------------------------------------------------------------------------------------------
const rnd = H.P2.rng(88), DUST = 420, CHIP = 260;
const disc = new THREE.Shape(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, q = 1 + Math.sin(i * 2.7) * 0.13; disc[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
const mk = (geo, n, cols) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#7a5a48', emissiveIntensity: 0.55 }), n), c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(cols[i % cols.length])); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.visible = false; H.scene.add(m); return m; };
const dust = mk(new THREE.ShapeGeometry(disc), DUST, ['#ecd3b2', '#dcb893', '#f3e2c8', '#cfa17e']), chips = mk(new THREE.BoxGeometry(1, 0.3, 0.6), CHIP, ['#b8704f', '#93523c', '#cd8d66', '#e4c39b']);
const movers = walls.filter((w) => w.kind === 'wall' || w.kind === 'tower');
const bit = (n, f) => Array.from({ length: n }, (_, i) => { const w = movers[i % movers.length], u = (rnd() - 0.5) * 4.4, out = f(rnd()); return { w, x: w.x + w.nz * u, z: w.z - w.nx * u, dir: rnd() < 0.72 ? 1 : -1, out, up: rnd(), s: rnd(), spin: (rnd() - 0.5) * 9, t: rnd(), a: rnd() * 6.28 }; });
const dustBits = bit(DUST, (q) => 0.8 + q * 2.8), chipBits = bit(CHIP, (q) => 0.9 + q * q * 3.2), o = new THREE.Object3D();
export function debrisAt(T, t) {
  const on = t > T.fall; dust.visible = on && t < T.fallEnd + 4; chips.visible = on; if (!on) return;
  if (dust.visible) { dustBits.forEach((b, i) => {
    const x = t - fallStart(T, b.w) - FALL * 0.72 - b.t * 0.22, L = 1.3 + b.s * 1.5;
    if (x <= 0 || x > L) o.scale.setScalar(0); else { const k = 1 - Math.exp(-x * 2.4), d = b.dir * (1.4 + b.out * k); o.position.set(b.x + b.w.nx * d, 0.3 + (0.5 + b.up * 2.3) * k, b.z + b.w.nz * d); o.rotation.set(-0.7 + b.s, b.a + b.spin * k * 0.3, b.a + b.spin * k * 0.4); o.scale.setScalar((0.22 + b.s * 0.42) * ss(0, 0.18, x) * (1 - ss(L * 0.45, L, x))); }
    o.updateMatrix(); dust.setMatrixAt(i, o.matrix); }); dust.instanceMatrix.needsUpdate = true; }
  chipBits.forEach((b, i) => {
    const x = t - fallStart(T, b.w) - FALL * 0.8 - b.t * 0.12, fly = 0.5 + b.up * 0.35;
    if (x <= 0) o.scale.setScalar(0); else { const u = Math.min(1, x / fly), d = b.dir * (1.5 + b.out * u), hh = (0.7 + b.up * 1.3) * 4 * u * (1 - u); o.position.set(b.x + b.w.nx * d, 0.08 + hh + (Math.abs(d) < 1.6 ? 0.4 : 0), b.z + b.w.nz * d); o.rotation.set(b.spin * (1 - u), b.a + b.spin * u * 0.4, b.spin * 0.7 * (1 - u)); const s = 0.26 + b.s * 0.24; o.scale.set(s * 1.25, s, s); }
    o.updateMatrix(); chips.setMatrixAt(i, o.matrix); }); chips.instanceMatrix.needsUpdate = true;
}

export function hideDebris() {
  dust.visible = chips.visible = false;
}
