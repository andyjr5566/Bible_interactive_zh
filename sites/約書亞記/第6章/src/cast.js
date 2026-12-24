// 有名有姓、要自己演的人：兩個探子、喇合、王派來的人。身體和繞城的隊伍同一套紙盒，手臂多一個手肘
import { H, rahab } from './scene.js';
import { C } from './palette.js';
import { Doll, sharedPaint, plain, shade, rgba, D, P2 } from './doll.js';
import { person, legOf, sleeve, hand } from './people.js';
const { THREE } = H, HIP = 0.64;
const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const add = (g, m) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const womanBody = sharedPaint((robe, trim, sash, half, hem, h, front) => (P) => { const { x0, y0, w } = P.box; P.gradient(shade(robe, 0.12), shade(robe, -0.08), 0.5); P.felt(0.5); if (front) P.layer((g) => D.poly(g, [[-0.13, y0 + h + 0.1], [0.13, y0 + h + 0.1], [0, y0 + h - 0.3]]), trim, { depth: 0.2, lip: 0.6, shadow: 0.5 }); if (!half) { P.draw((g) => { g.fillStyle = trim; g.fillRect(x0 - 0.1, y0, w + 0.2, 0.09); g.fillRect(x0 - 0.1, y0 + 0.13, w + 0.2, 0.024); }); P.layer((g) => D.rect(g, x0 - 0.1, 0.92 - hem + y0, w + 0.2, 0.09), sash, { depth: 0.2, lip: 0.6, shadow: 0.6 }); } });
const womanFace = sharedPaint(skin => (P) => { const { x0, y0, y1, w, h: hh } = P.box; P.gradient(shade(skin, 0.13), shade(skin, 0), 0.5); P.draw((g) => { g.fillStyle = C.hair; D.poly(g, [[x0 - 0.02, y1 + 0.02], [x1(P), y1 + 0.02], [x1(P), y1 - hh * 0.3], [0.02, y1 - hh * 0.13], [x0 - 0.02, y1 - hh * 0.3]]); g.fillStyle = '#b4574a'; D.ell(g, 0, y0 + hh * 0.2, 0.042, 0.018); g.fillStyle = '#2a1712'; for (const s of [-1, 1]) { D.ell(g, s * w * 0.22, y0 + hh * 0.52, 0.025, 0.032); D.rect(g, s * w * 0.22 - 0.045, y0 + hh * 0.64, 0.09, 0.016, 0.008); } g.fillStyle = shade(skin, -0.18); D.poly(g, [[-0.025, y0 + hh * 0.34], [0.03, y0 + hh * 0.34], [0.008, y0 + hh * 0.48]]); g.fillStyle = rgba('#d9776a', 0.35); for (const s of [-1, 1]) D.ell(g, s * w * 0.32, y0 + hh * 0.34, 0.04, 0.028); }); });
const x1 = (P) => P.box.x1 + 0.02;
const veilPaint = sharedPaint((veil, trim) => (P) => { plain(veil)(P); P.draw((g) => { const { x0, y0, w, h: hh } = P.box; g.fillStyle = trim; g.fillRect(x0 - 0.1, y0, w + 0.2, 0.05); g.fillStyle = rgba(shade(veil, -0.3), 0.45); for (const k of [0.25, 0.5, 0.75]) g.fillRect(x0 + w * k, y0, 0.018, hh * 0.7); }); });

/** 喇合：不留鬍子的臉、一條長頭巾。hem 是下襬高度；半身的只做腰以上（在窗口用） */
function woman({ robe, trim, veil, sash, half = false }) {
  const d = new Doll(), skin = C.skin, hem = half ? 0.96 : 0.1, h = 1.42 - hem;
  const body = front => womanBody(robe, trim, sash, half, hem, h, front);
  d.box(0, hem, 0, half ? [0.46, 0.3] : [0.66, 0.52], [0.42, 0.27], h, { front: body(1), back: body(0), side: body(0), top: plain(robe), bottom: plain(shade(robe, -0.35)) });
  const face = womanFace(skin);

  d.box(0, 1.4, 0.05, [0.32, 0.29], [0.35, 0.31], 0.4, { front: face, back: plain(veil), side: plain(skin), top: plain(veil), bottom: plain(skin) });
  const cl = veilPaint(veil, trim);
  d.box(0, half ? 1.05 : 0.86, -0.13, [0.58, 0.2], [0.45, 0.25], half ? 0.79 : 0.98, { front: cl, top: plain(veil), bottom: plain(shade(veil, -0.3)) });
  for (const s of [-1, 1]) d.box(s * 0.215, 1.12, 0.05, [0.1, 0.26], [0.07, 0.3], 0.72, { front: plain(veil) });          // 臉兩側垂下來的頭巾
  d.box(0, 1.79, 0.03, [0.45, 0.38], [0.36, 0.28], 0.09, { front: plain(veil), top: plain(veil) });
  return d.build();
}

/** 一個演員。手臂：0 垂下，負的往前抬；手肘負的往前彎。hang 的東西（火把、長矛）掛在手上 */
export class Actor {
  constructor(body, robe, { foot = C.leather, legs = C.skinDk, half = false, parent = H.scene } = {}) {
    this.group = G(parent); this.tilt = G(this.group); add(this.tilt, body); this.half = half;
    const leg = half ? null : legOf(legs, foot);
    this.leg = half ? [] : [0.13, -0.13].map((x) => { const j = G(this.tilt, x, HIP, 0), m = add(j, leg.clone()); m.position.y = -HIP; return j; });
    const up = new Doll().limb([0, 0.03, 0], [0, -0.3, 0], 0.15, 0.145, sleeve(robe)).build(), low = new Doll().limb([0, 0.02, 0], [0, -0.14, 0], 0.135, 0.13, sleeve(robe)).limb([0, -0.13, 0], [0, -0.32, 0], 0.105, 0.1, hand).build();
    this.arm = [0.29, -0.29].map((x) => { const j = G(this.tilt, x, 1.33, 0), e = G(j, 0, -0.28, 0), h = G(e, 0, -0.29, 0); add(j, up.clone()); add(e, low.clone()); return { sh: j, el: e, hand: h, side: Math.sign(x) }; });
    this.at(0, 0); this.show(false);
  }
  show(on) { this.group.visible = on; return this; }
  at(x, z, yaw = 0, y = 0) { this.group.position.set(x, y, z); this.group.rotation.y = yaw; return this; }
  /** 走 d 這麼遠、走動程度 g；run 是跑 */
  walk(d, g, run = false) {
    const st = run ? 1.0 : 0.6, ph = d / st * Math.PI, A = (run ? 0.78 : 0.48) * g, s = Math.sin(ph);
    if (!this.half) { this.leg[0].rotation.x = -s * A; this.leg[1].rotation.x = s * A; }
    this.tilt.position.y = Math.abs(Math.cos(ph)) * 0.045 * g; this.lean(run ? 0.14 * g : 0.02 * g);
    const sw = (run ? 0.75 : 0.34) * g; this.arms([s * sw, run ? -1.1 * g : -0.15], [-s * sw, run ? -1.1 * g : -0.15]); return this;
  }
  lean(x, z = 0) { this.tilt.rotation.x = x; this.tilt.rotation.z = z; return this; }
  /** [肩, 肘, 往外張] 左手、右手（以他自己的左右） */
  arms(l, r) { [l, r].forEach((a, i) => { if (!a) return; const A = this.arm[i]; A.sh.rotation.set(a[0], 0, A.side * (a[2] || 0.04)); A.el.rotation.x = a[1] || 0; }); return this; }
}

const spyLook = [{ robe: '#8a7a52', scarf: '#d8c49a', trim: '#5e4a34' }, { robe: '#5f7488', scarf: '#c9b38c', trim: '#e2d2ac' }];
export const spies = spyLook.map((o) => new Actor(person({ ...o, hem: 0.42, sash: C.leather, beard: '#4a3226' }), o.robe));
const RL = { robe: '#4f8781', trim: '#e6c98c', veil: '#f0e2c6', sash: '#c08a3e' };
export const rahabDoll = new Actor(woman(RL), RL.robe, { legs: RL.robe });
/** 在窗口的喇合：掛在她家正面，只有上半身 */
export const atWindow = new Actor(woman({ ...RL, half: true }), RL.robe, { half: true, parent: rahab.group });

// 火把：一根木棒、兩片交叉的火，地上一圈暖光
const flamePts = [[0, 0], [0.13, 0.1], [0.17, 0.26], [0.1, 0.42], [0.07, 0.36], [0.02, 0.66], [-0.07, 0.42], [-0.12, 0.46], [-0.17, 0.24], [-0.12, 0.08]];
const flame = (() => { const s = new THREE.Shape(flamePts.map(([x, y]) => new THREE.Vector2(x, y))), i = new THREE.Shape(flamePts.map(([x, y]) => new THREE.Vector2(x * 0.55, y * 0.6 + 0.03))); return [new THREE.ShapeGeometry(s), new THREE.ShapeGeometry(i)]; })();
const fire = [new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.95, 0.22), side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.8), side: THREE.DoubleSide })];
const pool = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,170,90,1)'); r.addColorStop(0.45, 'rgba(255,140,70,.42)'); r.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); })();
function torch(actor, i = 1) {
  const g = G(actor.arm[i].hand), stick = add(g, new Doll().limb([0, -0.28, 0], [0, 0.5, 0], 0.06, 0.08, plain('#8a5c38')).build()); stick.castShadow = false;
  const f = G(g, 0, 0.48, 0); for (const y of [0, Math.PI / 2]) for (const k of [0, 1]) { const m = new THREE.Mesh(flame[k], fire[k]); m.rotation.y = y; m.scale.setScalar(k ? 1.02 : 1); f.add(m); }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), pool); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.07, 0.4); p.renderOrder = 3; actor.group.add(p);
  actor.torch = { g, f, flick(t, seed) { f.scale.set(1 + Math.sin(t * 13 + seed) * 0.08, 1 + Math.sin(t * 17 + seed * 2) * 0.13, 1); f.rotation.y = Math.sin(t * 5 + seed) * 0.3; p.scale.setScalar(1 + Math.sin(t * 11 + seed) * 0.05); } };
}
/** 耶利哥王派來的人：深色短袍、銅色的帽子、一手拿火把 */
export const kingsMen = [0, 1, 2, 3].map((i) => { const robe = ['#6b4458', '#5a4a6a', '#6b4458', '#5a4a6a'][i], a = new Actor(person({ robe, trim: C.gold, scarf: '#a9743e', hem: 0.5, sash: '#3e2a2a' }), robe); torch(a); return a; });
/** 舉火把的手勢 */
export const holdTorch = (a, up = 1) => { const s = -0.8 * up - 0.1, e = -0.95 * up; a.arms(null, [s, e, 0.16]); a.torch.g.rotation.x = -(s + e) + 0.16; return a; };
