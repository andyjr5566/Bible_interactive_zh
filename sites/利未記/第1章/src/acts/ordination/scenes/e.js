// e 三隻牲口和三個地方：五個人按手在公牛、公綿羊頭上；摩西端著血；讀者看血抹在哪三個地方。
import * as T from 'three';
import { V, cues, sp, lin } from '../../../film/kit.js';
import { point } from '../../sin/stage.js';
import { fingertip } from '../../grain/scenes/a.js';
import { person, look, hand, shot, crowd, EAST } from '../stage.js';

const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

/* ------------------------------------------------ 按手：牲口頭朝東（+x），人站南北兩邊 */
const BULL = V(3.3, 0, 3.3), RAM = V(3.9, 0, 3.2);
// p：人站在牲口中心的哪裡 [前後, 左右]；to：手放在頭上的哪裡（兩角之間、額頭、頭頂）
const BULL_HANDS = [
  { who: 'aaron', p: [1.28, -.64], to: [1.23, -.075] },
  { who: 0, p: [.75, -.56], to: [1.13, -.075] },
  { who: 1, p: [1.76, -.52], to: [1.32, -.065] },
  { who: 2, p: [.74, .57], to: [1.16, .08] },
  { who: 3, p: [1.26, .62], to: [1.28, .075] },
];
const RAM_HANDS = [
  { who: 'aaron', p: [.6, -.55], to: [.6, -.045] },
  { who: 0, p: [.08, -.47], to: [.49, -.04], lift: .012 },
  { who: 1, p: [1.08, -.46], to: [.7, -.035], lift: .006 },
  { who: 2, p: [.08, .48], to: [.53, .05], lift: .024 },
  { who: 3, p: [.62, .53], to: [.66, .045], lift: .018 },
];
const points = new WeakMap();
/** 牲口身上一點的高度（姿勢固定以後量一次就好） */
function height(beast, x, z, r = .032) {
  let P = points.get(beast);
  if (!P) {
    P = []; beast.root.updateMatrixWorld(true);
    for (const [o, m] of beast.meshes) if (!m.includes('horn')) for (let i = 0; i < o.geometry.attributes.position.count; i++) { const v = beast.vert(o, i); if (v.y > .5) P.push(v.x - beast.root.position.x, v.y, v.z - beast.root.position.z); }
    points.set(beast, P);
  }
  const px = x - beast.root.position.x, pz = z - beast.root.position.z; let y = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - px) < r && Math.abs(P[i + 2] - pz) < r) y = Math.max(y, P[i + 1]);
  return y;
}
const rest = new Map();
/** 五個人把右手平放在牠頭上。k(i)：第 i 個人的手伸到了沒 */
function layOn(W, c, beast, base, list, k) {
  const who = (h) => (h.who === 'aaron' ? W.aaron : W.sons[h.who]);
  list.forEach((h, i) => {
    const p = who(h); W.show(p);
    const x = base.x + h.p[0], z = base.z + h.p[1], tx = base.x + h.to[0], tz = base.z + h.to[1];
    // 身子轉一點，讓右手正好在要放的那一邊
    person(p, V(x, 0, z), face(x, z, tx, tz) + .24, c, i);
    p.p.shift = 0; p.p.breath *= .4; p.p.lean = .1 * k(i);
    const key = `${beast === W.bull}:${i}`; let at = rest.get(key);
    if (!at) { at = V(tx, height(beast, tx, tz) + .004 + (h.lift ?? 0), tz); rest.set(key, at); }
    const v = k(i), d = V(tx - x, 0, tz - z).normalize();
    if (v > 0) {
      const from = p.toWorld(V(-.24, 1.0, .26)), pos = from.lerp(at, v); pos.y += .09 * Math.sin(Math.PI * v);
      hand(p, 'R', pos, Math.min(1, v * 2.5), .1);
      p.p.hands.R.f.copy(d); p.p.hands.R.n.set(0, -1, 0);
      p.p.hands.R.at.copy(pos).addScaledVector(d, -.062 * p.k).add(V(0, .012, 0));
    }
    look(p, at, c); p.p.look[1] = Math.min(.42, p.p.look[1]);
  });
}

/* ------------------------------------------------ 三個地方 */
const A = V(4.2, 0, 3.0);
const SPOTS = [
  { key: 'ear', label: '右耳垂', line: 'p1' },
  { key: 'thumb', label: '右手大拇指', line: 'p2' },
  { key: 'toe', label: '右腳大拇指', line: 'p3' },
];
const TOUCH = 1.15;                       // 點下去幾秒，手指碰到
// 按繼續以後：四個兒子站在哪裡、面向哪裡。最後近看的是第四個（右邊沒有人擋著）
const SON = (i) => V(4.1 - .38 * i, 0, 1.75 + .78 * i), SONYAW = .92;
/** 近看那一個：從他右邊稍微偏前看，耳垂和舉起來的大拇指都在畫面裡 */
const ONE = (d, fov) => {
  const fw = V(Math.sin(SONYAW), 0, Math.cos(SONYAW)), right = V(-fw.z, 0, fw.x), at = SON(3).addScaledVector(fw, .14).addScaledVector(right, .16).setY(1.36);
  return [at.clone().addScaledVector(right, d * .84).addScaledVector(fw, d * .5).setY(1.54).toArray(), at.toArray(), fov];
};
// 兒子們斜斜排成一排；鏡頭正對著他們。d 離多遠、y 鏡頭高、ly 看多高、a／b 沿著排往哪邊偏
const LINE = V(-.38, 0, .78).normalize(), FRONT = V(.9, 0, .44).normalize(), MID = V(A.x - .67, 0, A.z - .08);
const ROW = (d, y, ly, a, b, fov) => { const look = MID.clone().addScaledVector(LINE, b).setY(ly), pos = MID.clone().addScaledVector(LINE, a).addScaledVector(FRONT, d).setY(y); return [pos.toArray(), look.toArray(), fov]; };
let dots;
function dotKit(W) {
  if (dots?.W === W) return dots;
  const scene = W.world.set.parent, ball = new T.SphereGeometry(1, 16, 12);
  const mat = new T.MeshStandardMaterial({ color: '#8c0f08', roughness: .32, emissive: '#3a0300', emissiveIntensity: .5 });
  const list = Array.from({ length: 17 }, () => { const m = new T.Mesh(ball, mat); m.visible = false; scene.add(m); return m; });
  dots = { W, list, found: new WeakMap() };
  W.onReset(() => list.forEach((m) => { m.visible = false; }));
  return dots;
}
/** 在人身上找一點：從 from 往 dir 看過去，碰到皮膚的地方 */
const ray = new T.Raycaster();
function skin(p, name, from, dir) {
  const part = p.root.getObjectByName(name), meshes = [];
  part.traverse((o) => { if (o.isMesh) { if (o.isSkinnedMesh) { o.boundingSphere = null; o.boundingBox = null; } meshes.push(o); } });
  ray.set(from, dir);
  return ray.intersectObjects(meshes, false)[0];
}
/** 三個地方現在在哪裡（世界座標）和朝外的方向。第一次用的時候貼著身體量，記在那塊骨頭上 */
function spots(W, p, wood) {
  const K = dotKit(W); let f = K.found.get(p);
  if (!f) {
    p.root.updateMatrixWorld(true);
    const out = p.vec(V(-1, 0, 0)), fw = p.vec(V(0, 0, 1)), down = V(0, -1, 0);
    const keep = (bone, hit, at, n) => { const b = p.b[bone], inv = b.matrixWorld.clone().invert(); return { b, at: (hit?.point ?? at).clone().applyMatrix4(inv), n: n.clone().transformDirection(inv) }; };
    // 耳垂：耳朵的下端
    const lobe = p.b.head.localToWorld(V(-.112, .098, .0));
    const ear = skin(p, wood, lobe.clone().addScaledVector(out, .4), out.clone().negate());
    // 大拇指：指尖那一節的上面
    const t0 = p.b.tbR.getWorldPosition(V()), t1 = p.b.tbR.localToWorld(p.rest.tbR.clone().sub(p.rest.taR).multiplyScalar(.6)), mid = t0.clone().lerp(t1, .8);
    const tn = out.clone().add(V(0, .9, 0)).normalize(), thumb = skin(p, wood, mid.clone().addScaledVector(tn, .2), tn.clone().negate());
    // 大腳趾：腳最前面、靠中間那一邊
    const foot = p.b.footR.getWorldPosition(V()); let toe = null;
    for (let z = .2; z > .06 && !toe; z -= .008) toe = skin(p, wood, foot.clone().addScaledVector(fw, z).addScaledVector(out, -.022).setY(.5), down);
    const big = toe ? toe.point.clone().addScaledVector(fw, -.012) : foot.clone().addScaledVector(fw, .13).setY(.045);
    const onToe = skin(p, wood, big.clone().setY(.5), down);
    f = [keep('head', ear, lobe, out), keep('tbR', thumb, mid, tn), keep('footR', onToe, big, V(0, 1, 0))];
    K.found.set(p, f);
  }
  return f.map((q) => ({ at: q.at.clone().applyMatrix4(q.b.matrixWorld), n: q.n.clone().transformDirection(q.b.matrixWorld) }));
}
/** 抹上一小點：貼著皮膚扁扁圓圓的一點 */
function paint(W, i, q, j, k) {
  const m = dotKit(W).list[i]; if (k <= 0) return;
  const r = [.0135, .0115, .0175][j] * sp(0, 1, k);
  m.visible = true; m.position.copy(q.at).addScaledVector(q.n, .0005);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), q.n); m.scale.set(r, r * .28, r);
}
/** 站好、右手抬到身前給人抹。up：手抬多高 */
function offer(p, at, yaw, c, i, up = 1.06) {
  person(p, at, yaw, c, i); p.p.shift = 0; p.p.breath *= .35;
  hand(p, 'R', p.toWorld(V(-.27, up, .27)), 1, .12);
  p.p.hands.R.f.copy(p.vec(V(0, .08, 1))); p.p.hands.R.n.copy(p.vec(V(1, 0, 0)));
  p.p.hands.R.at.copy(p.toWorld(V(-.27, up, .27))).addScaledVector(p.p.hands.R.f, -.062 * p.k);
}

/** 右腳往前露出衣襬一點（只挪腳掌，衣襬不跟著走） */
function showToe(p) {
  const b = p.b.footR, at = b.getWorldPosition(V()).addScaledVector(p.vec(V(0, 0, 1)), .075);
  b.position.copy(b.parent.worldToLocal(at)); b.updateMatrixWorld(true);
}

/* 摩西在每個地方怎麼站。位置是從亞倫算起：[東, 南] */
const STAND = {
  wait: { at: [.62, .52], crouch: 0, kneel: 0, lean: 0 },
  ear: { at: [.5, .36], crouch: 0, kneel: 0, lean: .04 },
  thumb: { at: [.72, .42], crouch: .05, kneel: 0, lean: .12 },
  toe: { at: [.62, .34], crouch: .14, kneel: 1, lean: .52 },
};
function bowlIn(W, p) {
  const at = p.toWorld(V(.17, 1.0 - .34 * p.p.kneel, .3));
  const o = W.prop('bloodbowl'); o.position.copy(at).y -= .045;
  hand(p, 'L', at.clone().add(V(0, -.052, 0)), 1, .24, true);
  return at.add(V(0, -.01, 0));
}
function bloodTip(W, p, k) {
  if (k <= 0) return;
  const m = dotKit(W).list[16]; m.visible = true; m.position.copy(fingertip(p, 'R')); m.scale.setScalar(.0085 * k);
}

/* 鏡頭 */
function SHOTS(third, open, sons, len, ramCut) {
  const list = [
    // 公牛、公綿羊：放低、斜斜地從牠面前看，五隻手在頭上
    shot(0, ramCut, [[6.95, 2.0, 4.5], [4.38, 1.05, 3.28], 33], [[6.75, 1.93, 4.4], [4.4, 1.07, 3.28], 31], [[7.5, 2.3, 5.55], [4.35, .95, 3.28], 37], [[7.25, 2.2, 5.35], [4.38, .96, 3.28], 35]),
    shot(ramCut, third, [[6.7, 1.9, 4.35], [4.38, .94, 3.18], 32], [[6.5, 1.83, 4.25], [4.4, .96, 3.18], 30], [[7.3, 2.2, 5.4], [4.37, .82, 3.18], 36], [[7.05, 2.1, 5.2], [4.4, .83, 3.18], 34]),
    // 摩西端著血
    shot(third, third + 4.2, [[A.x + .7, 1.8, A.z + 4.3], [A.x + .5, 1.0, A.z - .1], 30], [[A.x + .7, 1.72, A.z + 3.9], [A.x + .55, 1.05, A.z], 29], [[A.x + .75, 2.0, A.z + 5.6], [A.x + .5, .9, A.z], 37], [[A.x + .75, 1.95, A.z + 5.2], [A.x + .55, .95, A.z], 36]),
    shot(third + 4.2, open, [[A.x + .45, 1.55, A.z + 2.7], [A.x + .62, 1.14, A.z + .25], 30], [[A.x + .48, 1.5, A.z + 2.45], [A.x + .66, 1.13, A.z + .28], 28], [[A.x + .5, 1.65, A.z + 3.6], [A.x + .62, 1.1, A.z + .25], 34], [[A.x + .52, 1.6, A.z + 3.35], [A.x + .66, 1.1, A.z + .28], 32]),
    // 亞倫的右邊
    shot(open, sons, [[A.x + .12, 1.35, A.z + 4.6], [A.x + .28, .52, A.z], 32], [[A.x + .12, 1.35, A.z + 4.5], [A.x + .28, .52, A.z], 32], [[A.x + .2, 1.45, A.z + 4.9], [A.x + .34, .36, A.z], 38], [[A.x + .2, 1.45, A.z + 4.8], [A.x + .34, .36, A.z], 38]),
    // 兒子們：先看四個人一排，再走近看最邊上那一個的耳朵和手，停住
    shot(sons, sons + 2.8, ROW(4.6, 1.8, .85, 0, 0, 32), ROW(4.35, 1.72, .9, 0, 0, 31), ROW(7.0, 2.5, .75, 0, 0, 37), ROW(6.7, 2.4, .8, 0, 0, 36)),
    shot(sons + 2.8, len, ONE(1.5, 29), ONE(1.4, 28), ONE(1.5, 37), ONE(1.4, 36)),
  ];
  list[list.length - 1].ap = 1.6;
  return { list, open: list.find((q) => q.t[0] === open) };
}

/* 橫拿的手機很矮：亮圈縮小、不掛字（下面有同名的按鈕）。播放器把亮圈壓在畫面上緣附近，這裡照鏡頭放回原處 */
let low;
function lowStage(W, spotsAt) {
  if (!low) {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '@media(max-height:520px) and (orientation:landscape){.lb.each .lb-spot{width:34px;height:34px;margin:-17px}.lb.each .lb-spot i{inset:4px;border-width:2px}.lb.each .lb-spot span,.lb.each .lb-arrow{display:none}}';
    const eye = new T.Mesh(new T.BoxGeometry(.001, .001, .001), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    eye.frustumCulled = false; W.world.set.parent.add(eye);
    const v = V();
    eye.onBeforeRender = (renderer, scene, cam) => {
      if (!(innerHeight < 520 && innerWidth > innerHeight)) return;
      const h = document.getElementById('lb-stage')?.clientHeight ?? 0;
      document.querySelectorAll('#lb-spots .lb-spot').forEach((b, i) => { v.copy(low.at()[i]).project(cam); b.style.top = Math.max(18, Math.min(h - 46, (-v.y * .5 + .5) * h)) + 'px'; });
    };
    low = { style, eye };
    W.onReset(() => { style.disabled = true; eye.visible = false; });
  }
  low.at = spotsAt; low.style.disabled = false; low.eye.visible = true;
}

/** 讀者點了哪裡：現在的、上一個 */
function clicks(W) {
  const done = SPOTS.map((_, i) => W.did('mark', i));
  const order = done.map((d, i) => [d, i]).filter(([d]) => d > 0 && d < 1e5).sort((a, b) => a[0] - b[0]);
  return { done, now: order[0], before: order[1] };
}
/** 摩西照點的地方走過去，手指抹上去 */
function moses(W, c, cur, prev, age) {
  const p = W.moses; W.show(p);
  const a = STAND[prev], b = STAND[cur], k = sp(0, .7, age), mixv = (x, y) => x + (y - x) * k;
  const x = A.x + mixv(a.at[0], b.at[0]), z = A.z + mixv(a.at[1], b.at[1]);
  const i = SPOTS.findIndex((s) => s.key === cur);
  const target = i >= 0 ? spots(W, W.aaron, 'aaron_wood')[i] : null;
  const yawOf = (key) => { const s = STAND[key].at; return key === 'wait' ? face(s[0], s[1], 0, .1) : face(s[0], s[1], key === 'ear' ? 0 : .2, .14) + .12; };
  const y0 = yawOf(prev), y1 = yawOf(cur);
  person(p, V(x, 0, z), y0 + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * k, c, 1);
  Object.assign(p.p, { crouch: mixv(a.crouch, b.crouch), kneel: mixv(a.kneel, b.kneel), lean: mixv(a.lean, b.lean), bend: mixv(a.lean, b.lean) * .7, shift: 0 });
  p.p.breath *= .35;
  const bowl = bowlIn(W, p), ready = p.toWorld(V(-.18, 1.12 - .42 * p.p.kneel, .27));
  if (!target) { look(p, V(A.x, 1.4, A.z), c); point(p, ready, p.vec(V(.3, -.3, .9)), V(0, -1, 0)); return; }
  // 0.1～0.6 沾血、0.6～1.15 送過去、停住、1.9 以後收回
  const dip = sp(.05, .45, age) * (1 - sp(.55, .75, age)), go = sp(.6, TOUCH, age), back = sp(2.8, 3.4, age);
  const touch = target.at.clone().addScaledVector(target.n, .003);
  const tip = ready.clone().lerp(bowl, dip).lerp(touch, go * (1 - back));
  tip.addScaledVector(target.n, .07 * Math.sin(Math.PI * go) * (1 - back));
  const reach = target.n.clone().negate().add(touch.clone().sub(p.toWorld(V(-.2, 1.3 - .45 * p.p.kneel, 0))).normalize()).normalize();
  const dir = p.vec(V(.3, -.6, .6)).lerp(reach, go * (1 - back)).normalize();
  point(p, tip, dir, V(0, -1, 0));
  look(p, target.at, c); p.p.look[1] = Math.min(.55, p.p.look[1]);
}

export default {
  id: 'e', name: '三隻牲口', light: 'day', bed: { wind: .2, fire: .12 },
  build(D) {
    const q = cues(D, .8);
    let hooked = false;
    q.say('n4', 1.6); const ramCut = 5.6, third = q.t - .4;
    q.say('n5', .9);
    const open = q.t;
    let at = [V(0, 0, 999), V(0, 0, 999), V(0, 0, 999)];
    const view = (pos, to, fov, tpos = pos, tto = to, tfov = fov) => ({ at: [pos, to, fov], tall: [tpos, tto, tfov] });
    const views = [
      view([A.x - .18, 1.62, A.z + 1.22], [A.x + .1, 1.41, A.z + .1], 29, [A.x - .2, 1.62, A.z + 1.55], [A.x + .13, 1.36, A.z + .1], 37),
      view([A.x + .06, 1.5, A.z + 1.38], [A.x + .33, .9, A.z + .17], 30, [A.x + .08, 1.55, A.z + 1.75], [A.x + .34, .86, A.z + .17], 38),
      view([A.x - .02, .72, A.z + .98], [A.x + .22, -.01, A.z + .09], 25, [A.x - .05, .85, A.z + 1.22], [A.x + .22, -.05, A.z + .09], 33),
    ];
    q.stop({ id: 'mark', kind: 'each', g: 'g2', text: '點一下亮圈，看看是哪三個地方。', spots: SPOTS.map((s, i) => ({ label: s.label, line: s.line, view: views[i], dx: i ? 0 : -44, at: () => at[i] })) });
    q.wait(5.0, 'sons');
    const S = q.S, len = q.t, sons = S.sons[0];
    const shots = SHOTS(third, open, sons, len, ramCut);
    const lows = [[1.485, 1.55], [.98, 1.05], [-.01, .05]];   // 矮畫面：近景看多高、那一點多高
    const sets = (flat) => {
      views.forEach((v, i) => { v.at[1][1] = flat ? lows[i][0] : v.high; });
      const w = shots.open, look = flat ? [A.x + .3, .66, A.z] : [A.x + .28, .52, A.z], pos = flat ? [A.x + .12, 1.35, A.z + 4.9] : [A.x + .12, 1.35, A.z + 4.6];
      w.from = w.to = [pos, look, 32];
    };
    views.forEach((v) => { v.high = v.at[1][1]; });
    return {
      S, len, stops: q.stops, shade: () => [4.5, 3],
      shots: shots.list,
      sfx: [{ at: 2.0, n: 'cloth', v: .18 }, { at: ramCut + 1.3, n: 'cloth', v: .16 }],
      act(t, c, W) {
        const { aaron, bull, ram } = W;
        const flat = innerHeight < 520 && innerWidth > innerHeight;
        sets(flat);
        const ask = document.querySelector('.lb-ask'), askt = document.getElementById('lb-askt');
        if (flat && ask && askt) { Object.assign(ask.style, { bottom: '4px', padding: '2px 6px 2px 14px', flexWrap: 'nowrap', fontSize: '14px', maxWidth: '98%' }); askt.style.flex = '0 1 auto'; }
        if (!hooked) { hooked = true; W.onReset(() => { for (const q of ['.lb-ask', '#lb-askt']) document.querySelector(q)?.removeAttribute('style'); }); }
        W.dress(5); W.dressSons(true); W.manualFire(.75, .55);
        const K = dotKit(W);
        if (t < ramCut) {
          // 公牛：手一個一個放上去
          W.show(bull); bull.walk = 0; bull.nod = .42; bull.turn = 0; bull.put(BULL.x, BULL.z, EAST); bull.pose(0);
          layOn(W, c, bull, BULL, BULL_HANDS, (i) => sp(1.0 + i * .16, 2.2 + i * .16, t));
          W.show(W.moses); person(W.moses, V(BULL.x - .75, 0, BULL.z + .95), face(BULL.x - .75, BULL.z + .95, BULL.x + 1.1, BULL.z), c, 1); look(W.moses, V(BULL.x + 1.0, 1.2, BULL.z), c);
          return;
        }
        if (t < third) {
          W.show(ram); ram.walk = 0; ram.nod = .04; ram.turn = 0; ram.put(RAM.x, RAM.z, EAST); ram.pose(0);
          layOn(W, c, ram, RAM, RAM_HANDS, (i) => sp(ramCut + .25 + i * .14, ramCut + 1.45 + i * .14, t));
          W.show(W.moses); person(W.moses, V(RAM.x - .85, 0, RAM.z + .95), face(RAM.x - .85, RAM.z + .95, RAM.x + .5, RAM.z), c, 1); look(W.moses, V(RAM.x + .55, 1.0, RAM.z), c);
          return;
        }
        // 第三隻：躺在後面；摩西端著碗
        const slain = W.flock[1]; W.show(slain); slain.lie(A.x + .9, A.z - 1.55, 2.0);
        crowd(W, c, { dad: false });
        if (t < open) {
          W.show(aaron, ...W.sons, W.moses);
          offer(aaron, A, EAST, c, 2);
          W.sons.forEach((p, i) => { person(p, V(A.x - .45 - .12 * i, 0, A.z - .75 - .66 * i), EAST - .25, c, i); look(p, V(A.x + .9, 1.2, A.z + .2), c); p.p.look[1] *= .6; });
          const m = W.moses, u = t - third;
          const mx = A.x + .95, mz = A.z + .5;
          person(m, V(mx, 0, mz), face(mx, mz, A.x, A.z) - .35 * (1 - sp(2.6, 3.6, u)), c, 1); m.p.shift = 0;
          const bowl = bowlIn(W, m), ready = m.toWorld(V(-.18, 1.14, .28));
          const dip = sp(4.4, 5.2, u) * (1 - sp(5.9, 6.7, u)), up = sp(5.9, 6.7, u);
          const tip = ready.clone().lerp(bowl, dip); tip.y += .07 * Math.sin(Math.PI * lin(4.4, 5.2, u)) + .1 * up;
          point(m, tip, m.vec(V(.3, -.3, .9)).lerp(m.vec(V(.45, -.85, .25)), dip).normalize(), V(0, -1, 0));
          look(m, u < 3.6 ? V(A.x, 1.45, A.z) : bowl, c); m.p.look[1] = Math.min(.45, m.p.look[1]);
          look(aaron, V(mx, 1.4, mz), c);
          return;
        }
        if (t < sons) {
          lowStage(W, () => at);
          W.show(aaron, ...W.sons);
          offer(aaron, A, EAST, c, 2); aaron.p.look = [0, -.02];
          W.sons.forEach((p, i) => { person(p, V(A.x - .7 - .1 * i, 0, A.z - 1.0 - .66 * i), EAST - .25, c, i); look(p, V(A.x + .5, 1.2, A.z + .2), c); p.p.look[1] *= .6; });
          const { done, now, before } = clicks(W);
          if (!now) moses(W, c, 'wait', 'wait', 9);
          else moses(W, c, SPOTS[now[1]].key, before ? SPOTS[before[1]].key : 'wait', done.every((d) => d > 1e5) ? 9 : now[0]);
          return;
        }
        // 兒子們也一樣
        const near = sp(sons + 2.0, sons + 2.8, t);
        W.sons.forEach((p, i) => { W.show(p); offer(p, SON(i), SONYAW, c, i, i === 3 ? 1.06 + .2 * near : 1.06); p.p.look = [.08 * Math.sin(c * .5 + i * 2) * (i === 3 ? 1 - near : 1), 0]; });
        W.show(aaron, W.moses);
        offer(aaron, V(A.x - 1.9, 0, A.z - 1.5), 1.0, c, 2);
        person(W.moses, V(A.x + .55, 0, A.z - 2.1), .5, c, 1); bowlIn(W, W.moses); look(W.moses, V(A.x - .5, 1.3, A.z), c);
      },
      late(t, c, W) {
        if (t < open - 1.2) return;
        if (t < open) { bloodTip(W, W.moses, sp(5.3, 5.8, t - third)); return; }
        showToe(W.aaron); if (t >= sons) W.sons.forEach(showToe);
        const K = dotKit(W), P = spots(W, W.aaron, 'aaron_wood');
        const { done, now } = clicks(W);
        const passed = t > open + .06;
        if (t < sons) {
          at = P.map((q) => q.at);
          if (now && now[0] > .5 && now[0] < 3.1) bloodTip(W, W.moses, 1);
          P.forEach((q, j) => { const d = done[j]; paint(W, j, q, j, d > 0 ? lin(TOUCH, TOUCH + .35, d) : 0); });
          return;
        }
        // 按繼續的人也看得到亞倫身上的三點
        P.forEach((q, j) => paint(W, j, q, j, passed ? 1 : 0));
        W.sons.forEach((p, i) => spots(W, p, 'son_wood').forEach((q, j) => paint(W, 3 + i * 3 + j, q, j, sp(sons + .5 + j * .45, sons + .9 + j * .45, t))));
      },
    };
  },
};
