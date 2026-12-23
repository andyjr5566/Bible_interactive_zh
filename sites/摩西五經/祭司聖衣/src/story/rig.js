// 讓人動起來。身體和每一件衣服都用同一組骨頭，權重照「在身上的哪個位置」算，層和層之間才不會互相穿過去。
// 座標和模型一樣：人面向 +z，左手在 +x，公尺。關節位置量自人台的原始骨架。
import * as T from 'three';

const V = (a) => new T.Vector3(...a), UP = V([0, 1, 0]), RAD = Math.PI / 180;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WAIST = [0, 1.0, -.02], NECK = [0, 1.545, -.03], HIP = [.095, .93, -.03];
const ARM = [[.1876, 1.4555, -.0629], [.2636, 1.2196, -.0700], [.3373, .9995, -.0117], [.3685, .9054, .0101]];   // 肩、肘、腕、掌心前緣
const FINGERS = [   // 指根、中間關節、指尖
  [[.365, .906, .047], [.374, .872, .058], [.392, .812, .070]], [[.367, .900, .025], [.380, .863, .035], [.401, .799, .048]],
  [[.368, .893, .000], [.379, .862, .009], [.397, .802, .024]], [[.358, .903, -.023], [.370, .870, -.014], [.389, .819, -.005]],
];
const THUMB = [[.334, .975, .024], [.317, .935, .056], [.306, .880, .099]];
export const NAMES = ['root', 'legL', 'legR', 'chest', 'head'];
for (const s of ['L', 'R']) { for (const n of ['up', 'fore', 'hand']) NAMES.push(n + s); for (let i = 0; i < 4; i++) NAMES.push(`f${i}a${s}`, `f${i}b${s}`); NAMES.push('ta' + s, 'tb' + s); }
const ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const flip = (p, s) => (s === 'L' ? p : [-p[0], p[1], p[2]]);
const PIVOT = { root: [0, 0, 0], legL: HIP, legR: flip(HIP, 'R'), chest: WAIST, head: NECK };
for (const s of ['L', 'R']) {
  ['up', 'fore', 'hand'].forEach((n, i) => { PIVOT[n + s] = flip(ARM[i], s); });
  FINGERS.forEach((f, i) => { PIVOT[`f${i}a${s}`] = flip(f[0], s); PIVOT[`f${i}b${s}`] = flip(f[1], s); });
  PIVOT['ta' + s] = flip(THUMB[0], s); PIVOT['tb' + s] = flip(THUMB[1], s);
}
const PARENT = { legL: 'root', legR: 'root', chest: 'root', head: 'chest' };
for (const s of ['L', 'R']) { Object.assign(PARENT, { ['up' + s]: 'chest', ['fore' + s]: 'up' + s, ['hand' + s]: 'fore' + s, ['ta' + s]: 'hand' + s, ['tb' + s]: 'ta' + s }); for (let i = 0; i < 4; i++) { PARENT[`f${i}a${s}`] = 'hand' + s; PARENT[`f${i}b${s}`] = `f${i}a${s}`; } }

const [S, E, W, K] = ARM.map(V), d1 = E.clone().sub(S).normalize(), d2 = W.clone().sub(E).normalize(), dh = K.clone().sub(W).normalize();
const elbowAxis = d1.clone().add(d2).normalize(), L1 = E.distanceTo(S), L2 = W.distanceTo(E);
// 手臂和身體的分界線：腋下以下衣袖和身側是分開的，分界要窄；肩膀是連著的，分界要寬
const split = (y) => (y > 1.35 ? .163 : y > 1.2 ? .163 + (1.35 - y) * .1 : .178 + (1.2 - y) * .33);
const segment = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return { d: p.distanceTo(a.clone().addScaledVector(ab, t)), t }; };

/** 一個點受哪幾根骨頭影響：[[骨頭, 權重]…]，合計 1。kind：body 身體、sleeve 有袖子的、vest 沒有袖子的 */
export function weights(x, y, z, kind = 'body') {
  const s = x >= 0 ? 'L' : 'R', p = V([Math.abs(x), y, z]), out = {};
  const add = (n, w) => { if (w > .002) out[n] = (out[n] ?? 0) + w; };
  const wide = .006 + .050 * ss(1.27, 1.40, y);
  let arm = ss(-wide, wide, p.x - split(y));
  if (kind === 'vest') arm *= ss(1.34, 1.42, y);
  if (y > 1.56) arm = 0;
  const rest = 1 - arm;
  if (rest > 0) {
    const head = ss(1.50, 1.60, y), chest = ss(.94, 1.16, y), low = ss(.96, .55, y), left = ss(-.11, .11, x);
    add('head', rest * head); add('chest', rest * (1 - head) * chest);
    add('root', rest * (1 - chest) * (1 - low)); add('legL', rest * (1 - chest) * low * left); add('legR', rest * (1 - chest) * low * (1 - left));
  }
  if (arm > 0) {
    const fore = ss(-.05, .05, p.clone().sub(E).dot(elbowAxis)), hand = kind === 'body' ? ss(-.018, .018, p.clone().sub(W).dot(dh)) : 0;
    add('up' + s, arm * (1 - fore)); add('fore' + s, arm * fore * (1 - hand));
    if (arm * fore * hand > 0) {
      let best = { d: .024, n: null };
      FINGERS.forEach(([a, b, c], i) => { const m = V(a), k = V(b), t = V(c), q = Math.min(segment(p, m, k).d, segment(p, k, t).d); if (q < best.d) best = { d: q, n: i, bend: ss(-.006, .006, p.clone().sub(k).dot(t.clone().sub(m).normalize())), in: ss(-.010, .008, p.clone().sub(m).dot(k.clone().sub(m).normalize())) }; });
      const [a, b, c] = THUMB.map(V), q = Math.min(segment(p, a, b).d, segment(p, b, c).d);
      if (q < best.d) best = { d: q, n: 't', bend: ss(-.008, .008, p.clone().sub(b).dot(c.clone().sub(a).normalize())), in: ss(-.004, .022, p.clone().sub(a).dot(b.clone().sub(a).normalize())) };
      const w = arm * fore * hand, k = best.n == null ? 0 : best.in, A = best.n === 't' ? 'ta' : `f${best.n}a`, B = best.n === 't' ? 'tb' : `f${best.n}b`;
      add('hand' + s, w * (1 - k)); if (k) { add(A + s, w * k * (1 - best.bend)); add(B + s, w * k * best.bend); }
    }
  }
  const list = Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = list.reduce((a, q) => a + q[1], 0);
  return list.map(([n, w]) => [ID[n], w / sum]);
}

const skinned = new WeakMap();
const KIND = { body: 'body', tunic: 'sleeve', check: 'sleeve' };
/** 把載入的零件換成跟著骨頭動的版本；同一份形狀只算一次。 */
export function skinParts(parts, model, skeleton) {
  for (const name of Object.keys(parts)) {
    const swap = [];
    parts[name].updateMatrixWorld(true);
    parts[name].traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) swap.push(o); });
    for (const mesh of swap) {
      const from = mesh.geometry, kind = KIND[model] ?? 'vest';
      if (!skinned.has(from)) {
        const g = new T.BufferGeometry(), n = from.attributes.position.count, ix = new Uint8Array(n * 4), w = new Float32Array(n * 4), p = new T.Vector3();
        for (const k in from.attributes) g.setAttribute(k, from.attributes[k]);
        g.setIndex(from.index); for (const q of from.groups) g.addGroup(q.start, q.count, q.materialIndex);
        for (let i = 0; i < n; i++) { p.fromBufferAttribute(from.attributes.position, i).applyMatrix4(mesh.matrixWorld); weights(p.x, p.y, p.z, kind).forEach(([b, k], j) => { ix[i * 4 + j] = b; w[i * 4 + j] = k; }); }
        g.setAttribute('skinIndex', new T.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
        g.computeBoundingBox(); g.computeBoundingSphere(); skinned.set(from, g);
      }
      const s = new T.SkinnedMesh(skinned.get(from), mesh.material);
      s.name = mesh.name; s.userData = mesh.userData; s.castShadow = mesh.castShadow; s.receiveShadow = mesh.receiveShadow; s.frustumCulled = false;
      s.position.copy(mesh.position); s.quaternion.copy(mesh.quaternion); s.scale.copy(mesh.scale);
      s.bindMode = T.DetachedBindMode; s.bind(skeleton, mesh.matrixWorld.clone()); s.boundingBox = s.geometry.boundingBox; s.boundingSphere = s.geometry.boundingSphere;
      for (const c of [...mesh.children]) s.add(c);
      if (mesh === parts[name]) parts[name] = s; else { mesh.parent.add(s); mesh.removeFromParent(); }
    }
  }
  return parts;
}

const basis = (dir, side) => { const x = dir.clone().normalize(), z = side.clone().addScaledVector(x, -side.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, z.clone().cross(x).normalize(), z); };
const turn = (from, to) => new T.Quaternion().setFromRotationMatrix(to.multiply(from.invert()));
const mirror = (v, s) => (s === 'L' ? v.clone() : new T.Vector3(-v.x, v.y, v.z));

export function createRig() {
  const bones = {}, list = NAMES.map((n) => { const b = bones[n] = new T.Bone(); b.name = n; return b; });
  for (const n of NAMES) { const p = PARENT[n]; if (p) bones[p].add(bones[n]); bones[n].position.copy(V(PIVOT[n])).sub(V(p ? PIVOT[p] : [0, 0, 0])); }
  bones.root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(list), home = Object.fromEntries(NAMES.map((n) => [n, bones[n].position.clone()]));
  const world = new T.Quaternion(), inv = new T.Quaternion(), M = new T.Matrix4();

  function hand(side, o, toLocal) {
    const s = side === 'l' ? 'L' : 'R', up = bones['up' + s], fore = bones['fore' + s], palm = bones['hand' + s];
    const chest = bones.chest.matrixWorld, shoulder = V(PIVOT['up' + s]).sub(V(WAIST)).applyMatrix4(chest);
    const rest = { d1: mirror(d1, s), d2: mirror(d2, s), dh: mirror(dh, s) };
    const local = (v) => V(v).transformDirection(toLocal), out = s === 'L' ? 1 : -1;
    const at = o.at ? V(o.at).applyMatrix4(toLocal) : V([out * (o.x ?? .262), o.y ?? .925, o.z ?? .045]).applyMatrix4(bones.root.matrixWorld);
    let dir = o.dir ? local(o.dir) : null, wrist = at.clone();
    for (let i = 0; i < 3; i++) { const d = dir ?? wrist.clone().sub(shoulder).add(V([0, -.12, .02])).normalize(); wrist = at.clone().addScaledVector(d, -.078); if (dir) break; }
    // 手肘往哪邊彎：預設往下、往外、稍微往後
    const pole = o.elbow ? local(o.elbow) : V([out * .55, -1, -.55]).normalize(), line = wrist.clone().sub(shoulder);
    // 差一點點搆不到的時候，手臂最多拉長一成二，看不出來
    const long = Math.max(1, Math.min(1.12, line.length() / ((L1 + L2) * .985))), A = L1 * long, B = L2 * long;
    fore.position.copy(home['fore' + s]).multiplyScalar(long); palm.position.copy(home['hand' + s]).multiplyScalar(long);
    const far = Math.min(line.length(), (A + B) * .992), way = line.normalize(), a = (A * A - B * B + far * far) / (2 * far), h = Math.sqrt(Math.max(0, A * A - a * a));
    const off = pole.addScaledVector(way, -pole.dot(way)).normalize(), elbow = shoulder.clone().addScaledVector(way, a).addScaledVector(off, h); wrist = shoulder.clone().addScaledVector(way, far);
    const n0 = rest.d1.clone().cross(rest.d2).normalize(), e1 = elbow.clone().sub(shoulder).normalize(), e2 = wrist.clone().sub(elbow).normalize(), n1 = e1.clone().cross(e2).normalize();
    const q1 = turn(basis(rest.d1, n0), basis(e1, n1)), q2 = turn(basis(rest.d2, n0), basis(e2, n1));
    const across = V([0, 0, 1]), fwd = dir ?? e2.clone().lerp(V([0, -1, .15]), .15).normalize();
    const face = o.palm ? local(o.palm) : null, side0 = across.clone();
    let q3;
    if (face) { const want = s === 'L' ? face.clone().cross(fwd) : fwd.clone().cross(face); q3 = turn(basis(rest.dh, side0), basis(fwd, want)); } else { q3 = new T.Quaternion().setFromUnitVectors(rest.dh.clone().applyQuaternion(q2), fwd).multiply(q2); }
    // 手掌轉多了，前臂跟著轉一半，手腕才不會像擰毛巾
    const twist = q3.clone().multiply(q2.clone().invert()), ax = new T.Vector3(twist.x, twist.y, twist.z), along = ax.dot(e2), roll = 2 * Math.atan2(along, twist.w);
    q2.premultiply(new T.Quaternion().setFromAxisAngle(e2, (Math.abs(roll) > Math.PI ? roll - Math.sign(roll) * 2 * Math.PI : roll) * .5));
    bones.chest.getWorldQuaternion(world); up.quaternion.copy(inv.copy(world).invert()).multiply(q1);
    fore.quaternion.copy(q1.clone().invert()).multiply(q2); palm.quaternion.copy(q2.clone().invert()).multiply(q3);
    const curl = Array.isArray(o.curl) ? o.curl : Array(4).fill(o.curl ?? .22), sign = s === 'L' ? 1 : -1;
    // 指頭繞著「小指到食指」那條線彎向掌心
    curl.forEach((c, i) => { const f = FINGERS[i], axis = V([0, 0, 1]).addScaledVector(rest.dh, -rest.dh.z).normalize(); bones[`f${i}a${s}`].quaternion.setFromAxisAngle(axis, -sign * c * 72 * RAD); bones[`f${i}b${s}`].quaternion.setFromAxisAngle(axis, -sign * c * 98 * RAD); });
    const th = o.thumb ?? .2, axis = mirror(V([.45, .55, .70]), s).normalize();
    bones['ta' + s].quaternion.setFromAxisAngle(axis, sign * th * 34 * RAD); bones['tb' + s].quaternion.setFromAxisAngle(axis, sign * th * 40 * RAD);
  }

  /** bend 彎腰、twist 轉身、nod 低頭、look 轉頭（度）；walk 走了幾公尺；l、r 是左右手：{ at 掌心位置, dir 手指方向, palm 掌心朝哪、curl 握多緊、thumb、elbow } */
  function pose(o, matrix) {
    for (const n of NAMES) { bones[n].quaternion.identity(); bones[n].position.copy(home[n]); }
    if (!o) { bones.root.updateMatrixWorld(true); return; }
    const step = Math.PI * (o.walk ?? 0) / .52, swing = 14 * RAD * (o.walk ? o.stride ?? 1 : 0);
    bones.legL.rotation.x = -swing * Math.sin(step); bones.legR.rotation.x = swing * Math.sin(step);
    bones.chest.rotation.set((o.bend ?? 0) * RAD, (o.twist ?? 0) * RAD + swing * .12 * Math.sin(step), 0, 'YXZ');
    bones.head.rotation.set((o.nod ?? 0) * RAD, (o.look ?? 0) * RAD, (o.tilt ?? 0) * RAD, 'YXZ');
    bones.root.updateMatrixWorld(true);
    M.copy(matrix).invert();
    const sway = swing * .9 * Math.sin(step);
    hand('l', o.l ?? { z: .045 + .20 * sway }, M); hand('r', o.r ?? { z: .045 - .20 * sway }, M);
    bones.root.updateMatrixWorld(true);
  }
  return { skeleton, bones, pose, dispose() { skeleton.dispose(); } };
}
