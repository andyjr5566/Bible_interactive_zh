// 木偶的骨頭：手臂和腿用「手要到哪裡」來算，布的下襬跟著腿。人面向 +z，左手在 +x。
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { armFrame, solveArm } from './arm.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), RAD = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const m4 = new T.Matrix4();
/** 把 (a, b) 這組方向轉到 (A, B)；a、A 對齊，b 盡量 */
function turn(a, b, A, B) {
  const f = (p, q) => { const x = p.clone().normalize(), z = x.clone().cross(q).normalize(), y = z.clone().cross(x); return new T.Matrix4().makeBasis(x, y, z); };
  return Q().setFromRotationMatrix(f(A, B).multiply(f(a, b).transpose()));
}
const ARM = 33 * RAD, FR = { L: armFrame(1, 33 * RAD), R: armFrame(-1, 33 * RAD) }, armDir = (s) => V(s * Math.sin(ARM), -Math.cos(ARM), 0);

/** 跪下、蹲下、彎腰時把衣服下襬重擺一次：蓋住膝蓋，不讓腿穿出來。每次擺姿勢都會自動做 */
export function drape(pup, pad = .03, w = 1) {
  const { b, root, p } = pup, k = pup.k, at = (n) => root.worldToLocal(b[n].getWorldPosition(V())), h = at('hips'), pts = ['L', 'R'].flatMap((n) => { const l = at('leg' + n), s = at('shin' + n), f = at('foot' + n); return [s, f, l.clone().lerp(s, .6), s.clone().lerp(f, .5)]; }).map((v) => v.sub(h));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, dx = Math.cos(a), dz = -Math.sin(a); let q = 0; for (const v of pts) { const o = v.x * dx + v.z * dz - .035 * k; if (o > 0) q = Math.max(q, Math.atan2(o, Math.max(.04, -v.y)) + pad); }
    q = Math.min(q, 1.25) + (pup.lean ?? p.lean) * dz; const to = b.hips.quaternion.clone().setFromUnitVectors(V(0, -1, 0), V(dx * Math.sin(q), -Math.cos(q), dz * Math.sin(q))); b['sk' + i].quaternion.slerp(to, w);
  }
  root.updateMatrixWorld(true);
}
const mix1 = (a, b, k) => a + (b - a) * k;
export class Puppet {
  constructor(gltf, mats) {
    this.root = clone(gltf.scene); this.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = mats[o.material.name.split('.')[0]] ?? o.material; } });
    this.b = {}; this.root.traverse((o) => { if (o.isBone) this.b[o.name] = o; }); this.root.updateMatrixWorld(true);
    this.rest = {}; for (const n in this.b) this.rest[n] = this.b[n].getWorldPosition(V());
    this.base = {}; for (const n in this.b) this.base[n] = this.b[n].position.clone();
    this.k = this.rest.head.y / 1.45; this.sk = new Float32Array(8); this.skT = new Float32Array(8); this.sway = 0; this.miss = { L: V(), R: V() };
    const L = (a, b) => this.rest[a].distanceTo(this.rest[b]); this.len = { ua: L('upL', 'foreL'), fa: L('foreL', 'handL'), th: L('legL', 'shinL'), sh: L('shinL', 'footL') };
    this.reset();
  }
  reset() { this.p = { x: 0, y: 0, z: 0, yaw: 0, lean: 0, bend: 0, twist: 0, roll: 0, look: [0, 0], tilt: 0, breath: 0, walk: null, hands: {}, curl: { L: .35, R: .35 }, spread: { L: 0, R: 0 }, crouch: 0, kneel: 0 }; }
  /** 照 this.p 擺好姿勢 */
  pose(dt = 0, snap = false) {
    const { p, b, k, rest } = this, w = p.walk, o0 = this.was; if (!o0 || Math.hypot(p.x - o0[0], p.z - o0[1]) > .3 || Math.abs(p.kneel - o0[2]) > .3 || Math.abs(p.lean - o0[3]) > .3) snap = true; this.was = [p.x, p.z, p.kneel, p.lean];   // 剛出場、換鏡頭跳了位置：衣服直接到位，不從舊的樣子盪回來
    this.root.position.set(p.x, p.y, p.z); this.root.rotation.set(0, p.yaw, 0);
    for (const n in b) { b[n].quaternion.identity(); b[n].position.copy(this.base[n]); b[n].scale.setScalar(1); }
    const bob = w ? Math.abs(Math.sin(w.phase * Math.PI)) * .018 * w.amt * k : 0, swing = w ? Math.sin(w.phase * Math.PI) * w.amt : 0;
    // 跪著往前彎，屁股會往腳跟坐回去；站著往前彎，屁股會往後退。這樣重心才在膝蓋或腳上。那一段自己排了腳的位置（stance）就照它的
    const self = p.kneel && p.stance, extra = { lean: 0, bend: 0, twist: 0, roll: 0 }, hip0 = b.hips.position.clone(), th = this.len.th; let lean0, bend0, knee = 0;
    const trunk = () => {
      lean0 = p.lean + extra.lean; bend0 = p.bend + extra.bend; b.hips.position.copy(hip0); let low = p.crouch * k, back = (.20 * Math.sin(lean0) + .07 * Math.sin(bend0)) * k * (1 - p.kneel); knee = 0;
      if (p.kneel && !self) { const c0 = Math.min(1.02, Math.acos(clamp(1 - p.crouch * k / th, -1, 1))), fi = Math.max(c0, Math.min(1.02, .22 + .85 * Math.max(0, lean0) + .5 * Math.max(0, bend0))), sat = mix1(c0, fi, p.kneel); low = th * (1 - Math.cos(sat)); back += th * Math.sin(sat) * .6 * p.kneel; knee = th * Math.sin(sat) * .4 * p.kneel; }
      b.hips.position.y += -low - p.kneel * (rest.hips.y - (th + .07 * k)) + bob - (w ? .012 * k * w.amt : 0); b.hips.position.x += (w ? Math.cos(w.phase * Math.PI) * .012 * w.amt * k : 0) + (p.shift ?? 0); b.hips.position.z -= back;
      b.hips.quaternion.setFromEuler(new T.Euler(lean0, swing * .10, p.roll * .4 + extra.roll * .4, 'YXZ'));
      b.chest.quaternion.setFromEuler(new T.Euler(bend0 + p.breath * .012, p.twist + extra.twist - swing * .16, p.roll * .6 + extra.roll * .6, 'YXZ'));
      b.head.quaternion.setFromEuler(new T.Euler(p.look[1] - bend0 * .5 - lean0 * .5, p.look[0] - (p.twist + extra.twist) * .3 + swing * .06, p.tilt, 'YXZ'));
      this.root.updateMatrixWorld(true);
    };
    trunk();
    // 手伸不到的時候，上身跟著往前、往那一側靠過去
    for (let it = 0; it < 6; it++) {
      let need = 0; const at = V(); let side = 0;
      for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const h = p.hands[n]; if (!h) continue; const S = b['up' + n].getWorldPosition(V()), d = h.at.clone().sub(S), l = d.length(), more = (l - (this.len.ua + this.len.fa) * .955) * (h.mix ?? 1); if (more > .001) { need += more; at.addScaledVector(d.multiplyScalar(1 / l), more); side += s * more; } }
      if (need < .002) break; at.applyQuaternion(this.root.quaternion.clone().invert()); const a = lean0 + bend0, g = clamp((at.z * Math.cos(a) - at.y * (Math.sin(a) + .12)) / (.55 * k), -.05, .25);
      const room = Math.max(0, 1.15 - a); extra.bend += Math.min(g, room) * .55; extra.lean += Math.min(g, room) * .45; extra.twist = clamp(extra.twist - side * .9 / k, -.4, .4); extra.roll = clamp(extra.roll - at.x * .8 / k, -.25, .25); trunk();
    }
    // 腿
    const lean = [];
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
      const ft = rest['foot' + n].clone(); let lift = 0, toe = 0;
      if (w) { const u = ((w.phase + (s > 0 ? 0 : 1)) % 2 + 2) % 2, L = w.stride * .5; let z; if (u < 1) z = L - 2 * L * u; else { const t = u - 1, e = ease(t); z = -L + 2 * L * e; lift = Math.sin(t * Math.PI) * .085 * k; toe = Math.sin(t * Math.PI * 2) * .35; } ft.z += z * w.amt; ft.y += lift * w.amt; toe *= w.amt; }
      if (p.kneel) { ft.z += knee - p.kneel * this.len.sh * .92; toe += p.kneel * 1.15; }
      const st = p.stance?.[n]; if (st) { ft.x += st[0]; ft.z += st[1]; }
      const T0 = this.root.localToWorld(ft.clone()); this.limb('leg' + n, 'shin' + n, V(0, -1, 0), V(0, 0, 1), this.len.th, this.len.sh, T0, this.dir(V(s * .12 + (st ? st[0] : 0), 0, 1)), true);
      this.world('foot' + n, this.root.getWorldQuaternion(Q()).multiply(Q().setFromAxisAngle(V(1, 0, 0), toe)));
      const hip = this.root.worldToLocal(b['leg' + n].getWorldPosition(V())), kn = this.root.worldToLocal(b['shin' + n].getWorldPosition(V())), fo = ft, a = kn.clone().sub(hip), c = fo.clone().sub(hip); const ay = Math.max(.05, -a.y), cy = Math.max(.05, -c.y); lean.push([Math.max(a.z / ay, c.z / cy), Math.min(a.z / ay, c.z / cy), s, a.x / ay - (rest['shin' + n].x - rest['leg' + n].x) / this.len.th]);
    }
    // 下襬：被腿頂到的那邊往外，其他地方慢慢跟
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, dx = Math.cos(a), dz = -Math.sin(a); let o = 0;
      for (const [mx, mn, s, sd] of lean) { const side = .5 + .5 * clamp(dx * s * 1.6, -1, 1); o = Math.max(o, (dz > 0 ? mx * dz : mn * dz) * (.35 + .65 * side), sd * dx * .8); }
      this.skT[i] = Math.atan(Math.min(o, 1.6)) + (w ? .03 * w.amt : 0) + lean0 * dz * .9 + (p.wind ?? 0) * dx * .5; const q = snap || !dt ? 1 : 1 - Math.exp(-dt * (this.skT[i] > this.sk[i] ? 26 : 7)); this.sk[i] = q === 1 ? this.skT[i] : this.sk[i] + (this.skT[i] - this.sk[i]) * q;
      b['sk' + i].quaternion.setFromUnitVectors(V(0, -1, 0), V(dx * Math.sin(this.sk[i]), -Math.cos(this.sk[i]), dz * Math.sin(this.sk[i])));
    }
    // 手
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
      let h = p.hands[n];
      const sw = w ? (s > 0 ? -1 : 1) * Math.sin((w.phase + .5) * Math.PI) * w.amt : 0;
      const idle = { at: this.root.localToWorld(b.chest.getWorldPosition(V()).sub(this.root.position).applyQuaternion(this.root.quaternion.clone().invert()).add(V(s * (rest.upL.x + .075 * k), rest.upL.y - rest.chest.y - (this.len.ua + this.len.fa) * .955 + Math.abs(sw) * .03, .05 * k + sw * .17 * k))), f: this.dir(V(s * .10, -1, .16 + sw * .3)), n: this.dir(V(-s, 0, -.12)), pole: this.dir(V(s * .55, -.1, -1)) };
      if (h) { const m = h.mix ?? 1; h = { at: idle.at.lerp(h.at, m), f: idle.f.lerp(h.f, m).normalize(), n: idle.n.lerp(h.n, m).normalize(), pole: idle.pole.lerp(h.pole ?? idle.pole, m) }; } else h = idle;
      const F = FR[n], r = solveArm(b['up' + n].getWorldPosition(V()), h, b.chest.getWorldQuaternion(Q()), this.len.ua, this.len.fa, F, p.hands[n]?.grab ?? F.d.clone().multiplyScalar(.062 * k).addScaledVector(F.palm, .012)); this.miss[n] = r.miss;
      this.world('up' + n, r.up); this.world('fore' + n, r.fore); this.world('hand' + n, r.hand); b['elb' + n]?.quaternion.slerp(b['fore' + n].quaternion, .5);
      const d = armDir(s), out = V(0, 0, 1).cross(d).multiplyScalar(s); if (out.x * s < 0) out.negate();   // 手背朝外
      const ax = d.clone().cross(out.clone().negate()).normalize(), c = p.curl[n], sp = p.spread[n];
      for (let i = 0; i < 4; i++) { const cc = Array.isArray(c) ? c[i] : c; b[`f${i}a${n}`].quaternion.setFromAxisAngle(ax, cc * 1.25).multiply(Q().setFromAxisAngle(out, -s * (1.5 - i) * .09 * sp)); b[`f${i}b${n}`].quaternion.setFromAxisAngle(ax, cc * 1.45); }
      const tc = Array.isArray(c) ? c[4] : c; b['ta' + n].quaternion.setFromAxisAngle(ax, tc * .55); b['tb' + n].quaternion.setFromAxisAngle(ax, tc * .6);
    }
    this.root.updateMatrixWorld(true); this.lean = lean0; const low = clamp(Math.max(Math.abs(lean0), p.crouch, p.kneel) * 12); if (low > 0) drape(this, .03, low);
    if (p.kneel) { const deep = clamp((Math.max(0, lean0) + .6 * Math.max(0, bend0) - .3) * 2.5), q = 1 - (.42 + .56 * deep) * p.kneel; for (const n of 'LR') { b['leg' + n].scale.set(q, 1, q); b['leg' + n].position.z -= .085 * this.k * deep * p.kneel; } this.root.updateMatrixWorld(true); }   // 跪坐時大腿在衣服裡收細；身體壓得越低收得越多，才不會從腰側穿出來
  }
  toWorld(v) { return v.multiplyScalar(1).applyAxisAngle(V(0, 1, 0), this.p.yaw).add(V(this.p.x, this.p.y, this.p.z)); }
  vec(v) { return v.applyAxisAngle(V(0, 1, 0), this.p.yaw).normalize(); }
  dir(v) { return v.applyQuaternion(this.root.quaternion); }
  world(n, q) { const o = this.b[n], pq = o.parent.getWorldQuaternion(Q()); o.quaternion.copy(pq.invert().multiply(q)); o.updateMatrixWorld(true); }
  /** 兩節的肢體：a 上節、b 下節，伸到 target；pole 是關節凸出去的方向 */
  limb(a, b, rd, rf, l1, l2, target, pole, leg) {
    const S = this.b[a].getWorldPosition(V()), d = target.clone().sub(S), L = Math.min(d.length(), (l1 + l2) * .9995); d.normalize();
    const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), pl = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), E = S.clone().addScaledVector(d, l1 * c).addScaledVector(pl, l1 * Math.sqrt(1 - c * c)), W = S.clone().addScaledVector(d, L);
    const u = E.clone().sub(S), f = W.clone().sub(E), fr = leg ? pl : pl.clone().negate();   // 手肘往後凸，前臂朝前彎；膝蓋相反
    this.world(a, turn(rd, rf, u, fr)); this.world(b, turn(rd, rf, f, fr));
  }
  /** 手心實際朝哪裡、指尖實際指哪裡（世界方向） */
  palmDir(n) { return FR[n].palm.clone().applyQuaternion(this.b['hand' + n].getWorldQuaternion(Q())); }
  handDir(n) { return FR[n].d.clone().applyQuaternion(this.b['hand' + n].getWorldQuaternion(Q())); }
  at(n, o = V()) { return this.b[n].localToWorld(o); }
}
export class Bull {
  /** o：羊用的不同設定 { s 大小, step 一輪走幾公尺, top 頭頂在哪種木頭上, topZ 頭頂大約多前面, lid 閉眼的顏色, eye 眼睛, low 躺下時身體中心多高 } */
  constructor(gltf, mats, o = {}) {
    this.o = o = { s: .31, step: STEP, top: 'bull_main', topZ: 1.33, lid: 'bull_light', eye: 'bull_eye', low: .30, ...o }; this.root = new T.Group(); const m = clone(gltf.scene); this.side = 0; m.scale.setScalar(o.s); this.root.add(m); this.root.rotation.y = -Math.PI / 2; this.meshes = []; this.b = {};
    m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.meshes.push([o, o.material.name.split('.')[0]]); o.material = mats[o.material.name.split('.')[0]] ?? o.material; } if (o.isBone) this.b[o.name] = o; });
    this.mix = new T.AnimationMixer(m); this.act = {}; for (const n of ['Walk', 'Idle']) { const a = this.mix.clipAction(gltf.animations.find((x) => x.name === n)); a.play(); this.act[n] = a; }
    this.lid = mats[o.lid]; this.walk = 0; this.dist = 0; this.nod = 0; this.turn = 0; this.pose(0);
    this.pick = this.find(o.top, (v) => -Math.abs(v.x) * 3 + v.y - Math.abs(v.z - o.topZ) * 1.3); this.tie = this.find('rope', (v) => v.x * .9 - v.y * .5);
  }
  find(name, f) { let best = [-1e9]; for (const [o, n] of this.meshes) if (n === name) for (let i = 0; i < o.geometry.attributes.position.count; i++) { const v = this.root.worldToLocal(this.vert(o, i)), q = f(v); if (q > best[0]) best = [q, o, i]; } return best; }
  vert(o, i) { const v = V().fromBufferAttribute(o.geometry.attributes.position, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); return o.localToWorld(v); }
  pose(c) {
    const w = this.act.Walk, d = this.act.Idle, D = w.getClip().duration; w.setEffectiveWeight(this.walk); d.setEffectiveWeight(1 - this.walk); w.time = (((this.dist / this.o.step) % 1 + 1) % 1) * D; d.time = (c * .8) % d.getClip().duration; for (const n in this.raw) this.b[n].quaternion.copy(this.raw[n]);   // 數值沒變時動畫不會重寫骨頭，所以先還原
    this.mix.update(0); this.raw ??= Object.fromEntries(['Neck1', 'Neck2', 'Neck3', 'Head', ...LIE.map((l) => l[0])].filter((n) => this.b[n]).map((n) => [n, Q()])); for (const n in this.raw) this.raw[n].copy(this.b[n].quaternion); this.root.updateMatrixWorld(true);
    for (const [n, k] of [['Neck1', .3], ['Neck2', .35], ['Neck3', .2], ['Head', .5]]) { const o = this.b[n]; if (!o) continue; const pq = o.parent.getWorldQuaternion(Q()), r = Q().setFromAxisAngle(V(0, 0, 1).applyAxisAngle(V(0, 1, 0), this.root.rotation.y + Math.PI / 2), this.nod * k).premultiply(Q().setFromAxisAngle(V(0, 1, 0), this.turn * k)); o.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); o.updateMatrixWorld(true); }
  }
  /** 放在哪裡、面向哪裡（和木偶一樣，0 是 +z） */
  put(x, z, yaw) { this.root.position.set(x, 0, z); this.root.rotation.set(0, yaw, 0); this.shut(false); }
  /** 眼睛閉上 */
  shut(v) { if (this.closed === v) return; this.closed = v; for (const [o, n] of this.meshes) if (n === this.o.eye) { this.eye ??= o.material; o.material = v ? this.lid : this.eye; } }
  /** 側躺：整隻倒下，腿收一點，頭貼地 */
  lie(x, z, yaw, c = 0) {
    this.walk = 0; this.nod = this.turn = 0; this.root.rotation.order = 'YXZ'; this.put(x, z, yaw); this.pose(0); this.root.rotation.z = Math.PI / 2 * .97; this.root.position.y = this.o.low; this.root.updateMatrixWorld(true);
    const ax = V(1, 0, 0).applyQuaternion(this.root.quaternion), fw = V(0, 0, 1).applyQuaternion(this.root.quaternion);
    for (const [n, a, g = 0] of LIE) { const o = this.b[n]; if (!o) continue; const pq = o.parent.getWorldQuaternion(Q()); o.quaternion.premultiply(pq.clone().invert().multiply(Q().setFromAxisAngle(fw, g).multiply(Q().setFromAxisAngle(ax, a))).multiply(pq)); o.updateMatrixWorld(true); }
    this.shut(true);
  }
  /** 調脖子，讓牛頭頂停在想要的高度 */
  level(c, y, k) { this.nod = 0; this.pose(c); for (let i = 0; i < 4; i++) { this.nod += (this.top().y - y) * .95 * k; this.pose(c); } }
  /** 頭頂的高低：在 (x, z) 附近最高的那一點（世界座標） */
  crown() { if (!this.near) { const t = this.top(); this.near = []; for (const [o, n] of this.meshes) if (n.startsWith('bull_main') || n === 'bull_light') for (let i = 0; i < o.geometry.attributes.position.count; i++) { const v = this.vert(o, i); if (Math.abs(v.x - t.x) < .22 && Math.abs(v.z - t.z) < .24 && v.y > t.y - .2) this.near.push([o, i]); } }
    const P = this.near.map(([o, i]) => this.vert(o, i)); return (x, z, r = .04) => P.reduce((y, v) => Math.abs(v.x - x) < r && Math.abs(v.z - z) < r ? Math.max(y, v.y) : y, -9); }
  top() { return this.vert(this.pick[1], this.pick[2]); }
  halter() { return this.vert(this.tie[1], this.tie[2]); }
}
const LIE = [['FrontShoulderL', -.25, -.42], ['FrontShoulderR', .1, .05], ['FrontUpperLegL', -.35], ['FrontUpperLegR', -.6], ['FrontLowerLegL', .9], ['FrontLowerLegR', 1.2], ['BackShoulderL', .2, -.42], ['BackShoulderR', .45, .05], ['BackLowerLegL', -.2], ['BackLowerLegR', -.35], ['Neck1', .1], ['Head', .15]];
export const STEP = 1.25;   // 牛走一輪前進幾公尺
/** 牽牛的繩子 */
export class Rope {
  constructor(mat, n = 28, r = .011) { this.n = n; this.r = r; const g = this.g = new T.BufferGeometry(), ix = [], uv = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= 6; k++) { uv.push(k / 6 * .07, i / n * 1.2); if (i < n && k < 6) { const a = i * 7 + k; ix.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } } g.setAttribute('position', new T.BufferAttribute(new Float32Array((n + 1) * 21), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((n + 1) * 21), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; }
  set(pts) { const c = new T.CatmullRomCurve3(pts), P = this.g.attributes.position, N = this.g.attributes.normal, u = V(0, 1, 0); for (let i = 0; i <= this.n; i++) { const p = c.getPoint(i / this.n), t = c.getTangent(i / this.n), a = t.clone().cross(u).normalize(), b = a.clone().cross(t); for (let k = 0; k <= 6; k++) { const q = k / 6 * Math.PI * 2, d = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); N.setXYZ(i * 7 + k, d.x, d.y, d.z); d.multiplyScalar(this.r).add(p); P.setXYZ(i * 7 + k, d.x, d.y, d.z); } } P.needsUpdate = N.needsUpdate = true; }
}
export { turn, armDir, V };
