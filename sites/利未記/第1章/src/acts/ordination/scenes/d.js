// d 亞倫受膏：摩西抹燈臺、桌子，往壇上彈七次；膏油倒在亞倫頭上，順著鬍子流到衣襟；替兒子理頭巾。
import * as T from 'three';
import { V, cues, sp, lin, rnd } from '../../../film/kit.js';
import { Rope } from '../../../film/rig.js';
import { point } from '../../sin/stage.js';
import { fingertip } from '../../grain/scenes/a.js';
import { person, look, hand, shot, crowd, EAST, WEST } from '../stage.js';

const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// 膏油彈在壇上：摩西站在壇東邊
const AT_ALTAR = V(2.3, 0, 0);
// 亞倫跪下接膏油；摩西站在他左邊（畫面右邊）
const A = V(-11.6, 0, 0), M = V(-11.42, 0, -.6);
const SONS = [-1.35, -.45, .45, 1.35], SX = -11.9;
const LAMP_M = V(-20.6, 0, .78), TABLE_M = V(-20.45, 0, -.7);

/** 鏡頭放在 pos，要讓 at 落在畫面的 (sx, sy)（0～1，左上角是 0,0），該看向哪裡 */
function aim(pos, at, sx, sy, fov, aspect) {
  const d = at.clone().sub(pos), len = d.length(), half = Math.tan(fov * Math.PI / 360);
  const yaw = Math.atan2(d.x, d.z) + Math.atan((2 * sx - 1) * half * aspect), pitch = Math.asin(d.y / len) - Math.atan((1 - 2 * sy) * half);
  return pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(len)).toArray();
}

/* ------------------------------------------------ 膏油和貼在身上的油 */
let kit;
function oilKit(W) {
  if (kit?.W === W) return kit;
  const scene = W.world.set.parent;
  const mat = new T.MeshPhysicalMaterial({ color: '#d98a08', roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .66, emissive: '#8a4600', emissiveIntensity: .55, depthWrite: false, side: T.DoubleSide });
  const bright = new T.MeshPhysicalMaterial({ color: '#ffb405', roughness: .05, clearcoat: 1, emissive: '#a85f00', emissiveIntensity: .75 });
  const glint = new T.MeshBasicMaterial({ color: '#fff4bd' });   // 油面上的反光
  const stream = new Rope(bright, 24, .005); stream.mesh.castShadow = false;
  stream.mesh.renderOrder = 4; scene.add(stream.mesh);
  const ball = new T.SphereGeometry(1, 14, 10);
  const drops = Array.from({ length: 32 }, () => { const m = new T.Mesh(ball, bright); scene.add(m); return m; });
  const stains = Array.from({ length: 12 }, () => { const m = new T.Mesh(ball, mat); scene.add(m); return m; });
  const beads = Array.from({ length: 12 }, () => { const g = new T.Group(), body = new T.Mesh(ball, mat), shine = new T.Mesh(ball, glint); shine.scale.setScalar(.34); shine.position.set(-.32, .8, -.3); g.add(body, shine); scene.add(g); return g; });
  kit = { W, mat, stream, drops, stains, beads, films: null };
  const hide = () => { stream.mesh.visible = false; for (const o of [...drops, ...stains, ...beads]) o.visible = false; kit.films?.forEach((f) => { f.mesh.visible = false; }); };
  hide(); W.onReset(hide);
  return kit;
}
/** 把亞倫身上看得到、靠近臉和胸前的面攤成一塊不動的形狀，之後用它找表面 */
function bake(W, center, fw, side) {
  const pos = [], v = [V(), V(), V()];
  W.aaron.root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, cache = new Map();
    const at = (i) => { let q = cache.get(i); if (!q) { q = V().fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, q); o.localToWorld(q); cache.set(i, q); } return q; };
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k] = at(ix ? ix.getX(i + k) : i + k);
      const d = v[0].clone().sub(center);
      if (Math.abs(d.dot(side)) > .2 || d.dot(fw) < -.1 || d.y > .4 || d.y < -.8) continue;
      for (const q of v) pos.push(q.x, q.y, q.z);
    }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere();
  return new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
}
/** 一條貼著表面的薄油：pts 是表面上的點，nrm 是那裡朝外的方向，w 是半寬 */
function film(W, mat, bone, pts, nrm, w) {
  const inv = bone.matrixWorld.clone().invert(), n = pts.length;
  const g = new T.BufferGeometry(), ix = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 15), 3)); g.setIndex(ix);
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.matrixAutoUpdate = false; W.world.set.parent.add(mesh);
  const P = pts.map((p) => p.clone().applyMatrix4(inv)), N = nrm.map((q) => q.clone().transformDirection(inv));
  return {
    mesh,
    /** k 0～1：油流到哪裡 */
    set(k) {
      mesh.visible = k > .002; if (!mesh.visible) return;
      mesh.matrix.copy(bone.matrixWorld); mesh.matrixWorldNeedsUpdate = true;
      const head = k * (n - 1), last = Math.min(n - 1, Math.ceil(head)), a = g.attributes.position;
      for (let i = 0; i <= last; i++) {
        const j = Math.min(i, head), j0 = Math.floor(j), j1 = Math.min(n - 1, j0 + 1), f = j - j0;
        const c = P[j0].clone().lerp(P[j1], f), nn = N[j0].clone().lerp(N[j1], f).normalize();
        const dir = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), s = dir.cross(nn).normalize();
        // 流到的前端圓圓的一小滴，後面慢慢變寬
        const lead = head - j, wide = w * (.86 + .22 * Math.sin(i * .9 + w * 700)) * (lead < .8 ? .45 + lead * .7 : lead < 3 ? 1.15 : 1);
        for (let q = 0; q < 5; q++) {
          const u = (q - 2) / 2, x = c.clone().addScaledVector(s, u * wide).addScaledVector(nn, .0015 + .0028 * (1 - u * u));
          a.setXYZ(i * 5 + q, x.x, x.y, x.z);
        }
      }
      a.needsUpdate = true; g.setDrawRange(0, last * 24); g.computeVertexNormals();
    },
    w,
    /** 這道油上 u（0～1）那一點：位置、往下的方向、朝外的方向（世界座標） */
    at(u) {
      const j = Math.max(0, Math.min(1, u)) * (n - 1), j0 = Math.floor(j), j1 = Math.min(n - 1, j0 + 1), f = j - j0;
      const c = P[j0].clone().lerp(P[j1], f).applyMatrix4(bone.matrixWorld), nn = N[j0].clone().lerp(N[j1], f).transformDirection(bone.matrixWorld);
      const k0 = Math.min(n - 2, j0), dir = P[k0 + 1].clone().sub(P[k0]).transformDirection(bone.matrixWorld);
      return { p: c, n: nn, dir };
    },
  };
}
/** 三道油：從頭頂和冠冕上緣下來，經過臉旁、鬍子，到衣襟 */
function buildFilms(W, K) {
  const aaron = W.aaron, head = aaron.b.head.getWorldPosition(V()), fw = aaron.vec(V(0, 0, 1)), side = aaron.vec(V(1, 0, 0));
  const surf = bake(W, head, fw, side), ray = new T.Raycaster();
  const hit = (from, dir) => { ray.set(from, dir); const h = ray.intersectObject(surf, false)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(dir) > 0) n.negate(); return { p: h.point, n }; };
  const at = (lat, fwd, y) => head.clone().addScaledVector(side, lat).addScaledVector(fw, fwd).setY(y);
  const topAt = (lat, fwd) => hit(at(lat, fwd, head.y + .6), V(0, -1, 0));
  const crownTop = topAt(0, .02)?.p.y ?? head.y + .3;
  K.land = (topAt(.004, .045)?.p ?? at(0, .04, crownTop)).clone();
  K.films = [[.004, .004, .0095], [.04, .06, .0072], [-.036, -.052, .0066]].map(([l0, l1, w]) => {
    const pts = [], nrm = [], add = (h) => { pts.push(h.p); nrm.push(h.n); };
    // 頭頂：從落下的地方往前
    let lastF = 0;
    for (let i = 0; i <= 10; i++) {
      const d = .035 + i * .013, h = topAt(l0 * (.35 + .65 * i / 10), d);
      if (!h || h.p.y < crownTop - .12) break;
      add(h); lastF = d;
    }
    // 前面：由上往下，一直到胸前
    const from = pts.length ? pts[pts.length - 1].y - .012 : crownTop;
    let prev = null;
    for (let y = from; y > head.y - .085; y -= .0125) {
      const k = lin(from, head.y - .085, y), lat = l0 + (l1 - l0) * sp(0, .6, k) + .007 * Math.sin(k * 17 + l1 * 90);
      const h = hit(at(lat, .8, y), fw.clone().negate());
      if (!h) continue;
      const depth = h.p.clone().sub(head).dot(fw);
      // 不跳到手或後面很遠的地方
      if (prev !== null && depth < prev - .09) continue;
      prev = depth; add(h);
    }
    if (pts.length < 4) return { mesh: new T.Object3D(), set() {} };
    return film(W, K.mat, y2bone(aaron, pts), pts, nrm, w);
  });
  surf.geometry.dispose();
}
// 頭不動、胸口也只有呼吸，整道油跟著頭走
const y2bone = (p) => p.b.head;

/* ------------------------------------------------ 摩西手上的角 */
const LIP = V(.139, .025, 0), E = new T.Euler();
/** 角放在 grip，口朝 yaw 的方向，tip 是往下倒多少（負的往下） */
function horn(W, grip, yaw, tip) {
  const o = W.prop('oilhorn'); o.position.copy(grip); o.rotation.set(0, yaw - Math.PI / 2, tip, 'YXZ'); o.updateMatrixWorld(true);
  return o;
}
const lipOffset = (yaw, tip) => LIP.clone().applyEuler(E.set(0, yaw - Math.PI / 2, tip, 'YXZ'));
/** 右手從側面握住角 */
function grasp(p, grip, n = 'R', curl = .78) {
  const s = n === 'L' ? 1 : -1, inward = p.vec(V(-s, 0, 0));
  hand(p, n, grip.clone().addScaledVector(inward, -.028), 1, curl);
}

/** 站著的摩西抹一樣東西：右手食指點上去，左手拿著角 */
function anoint(W, c, K, from, spot, k, i, lean) {
  const p = W.moses; W.show(p);
  person(p, from, face(from.x, from.z, spot.x, spot.z) + lean, c, 1);
  const go = sp(0, .42, k), back = sp(.82, 1, k), rest = p.toWorld(V(-.2, 1.14, .27));
  const rub = sp(.42, .8, k);
  const tip = rest.clone().lerp(spot, go * (1 - back)).add(p.vec(V(1, 0, 0)).multiplyScalar(.035 * Math.sin(rub * Math.PI * 2) * (1 - back)));
  if (spot.y < .9) Object.assign(p.p, { crouch: .2 * go * (1 - back), lean: .3 * go * (1 - back), bend: .22 * go * (1 - back) });
  const grip = p.toWorld(V(.25, 1.12 - (spot.y < .9 ? .22 : 0), .2)); grasp(p, grip, 'L'); horn(W, grip, p.p.yaw, .1);
  point(p, tip, spot.clone().sub(p.toWorld(V(-.18, 1.3, 0))).normalize(), V(0, -1, 0));
  look(p, spot, c); p.p.look[1] = Math.min(.5, p.p.look[1]);
  // 抹過的地方亮亮的一點油
  const s = K.stains[i]; s.visible = k > .42; s.position.copy(spot); s.scale.setScalar(.004 + .018 * sp(.42, .85, k)); s.scale.y *= .45;
}

export default {
  id: 'd', name: '亞倫受膏', light: 'morning', bed: { wind: .2, fire: 0 },
  build(D) {
    const q = cues(D, .8);
    q.say('n2', .2); q.wait(5.2, 'flicks'); q.wait(2.4, 'ready'); q.say('v2', .2); q.wait(4.4, 'finish'); q.say('n3', 1.0);
    const S = q.S, len = q.t;
    const table = 2.6, out = 4.7, pour = 10.6, close = S.v2[1] + 1.0, sons = close + 3.4;
    const f0 = 5.0, gap = .74;                          // 七次，一次多久
    const k0 = pour + .1, up = pour + 1.2, tipT = S.v2[0] + .6, upright = S.v2[1] + .2, down = upright + .7;
    let spots = null;
    const shots = [
        // 燈臺、桌子
        shot(0, table, [[-18.75, 1.62, .55], [-20.68, 1.17, 1.12], 34], [[-18.95, 1.55, .65], [-20.7, 1.15, 1.16], 32], [[-18.3, 1.7, .25], [-20.66, 1.1, 1.1], 40], [[-18.5, 1.64, .35], [-20.68, 1.1, 1.12], 38]),
        shot(table, out, [[-19.3, 1.55, -1.92], [-20.48, .76, -1.1], 34], [[-19.45, 1.48, -1.88], [-20.49, .73, -1.13], 32], [[-19.05, 1.75, -2.1], [-20.45, .78, -1.05], 43], [[-19.2, 1.66, -2.05], [-20.47, .76, -1.08], 41]),
        // 彈七次：從旁邊看，油點飛得過去
        shot(out, pour, [[2.45, 1.95, -3.35], [1.7, 1.17, -.05], 31], [[2.25, 1.85, -3.05], [1.65, 1.2, -.05], 30], [[2.6, 2.1, -4.3], [1.7, 1.05, -.02], 36], [[2.4, 2.0, -4.0], [1.65, 1.08, -.02], 35]),
        // 倒油
        shot(pour, up + .5, [[-8.3, 1.6, .9], [-11.55, 1.05, -.25], 32], [[-8.7, 1.55, .8], [-11.55, 1.15, -.23], 31], [[-7.5, 1.7, 1.0], [-11.55, 1.0, -.25], 36], [[-7.9, 1.65, .9], [-11.55, 1.1, -.23], 35]),
        shot(up + .5, close, [[-9.55, 1.4, .55], [-11.55, 1.22, -.2], 30], [[-9.85, 1.3, .42], [-11.55, 1.17, -.14], 29], [[-8.8, 1.5, .72], [-11.55, 1.15, -.22], 34], [[-9.15, 1.4, .55], [-11.55, 1.12, -.16], 33]),
        shot(close, sons, [[-10.15, 1.18, .45], [-11.55, 1.1, -.02], 30], [[-10.35, 1.15, .3], [-11.55, 1.08, -.01], 29], [[-9.6, 1.22, .55], [-11.55, 1.05, -.04], 35], [[-9.8, 1.2, .42], [-11.55, 1.03, -.02], 34]),
        // 兒子們
        shot(sons, sons + 1.9, [[-7.0, 1.95, -.3], [-11.8, 1.05, .1], 32], [[-7.4, 1.85, -.1], [-11.8, 1.1, .2], 31], [[-5.6, 2.2, -.1], [-11.8, .95, .05], 36], [[-5.9, 2.1, 0], [-11.8, 1.0, .1], 35]),
        shot(sons + 1.9, len, [[-8.85, 1.78, .55], [-11.8, 1.36, 1.62], 29], [[-9.1, 1.74, .75], [-11.8, 1.4, 1.64], 27], [[-8.2, 1.95, .2], [-11.8, 1.22, 1.62], 35], [[-8.4, 1.9, .4], [-11.8, 1.26, 1.64], 34]),
    ];
    // 橫拿的手機很矮：倒油的幾個鏡頭退後一點、看高一點，角和臉才不會切掉
    const pours = shots.filter((q) => q.t[0] >= pour && q.t[0] < sons && q.t[0] !== up + .5).map((q) => ({ q, from: q.from, to: q.to }));
    const back = ([pos, at, fov]) => [pos.map((v, i) => at[i] + (v - at[i]) * 1.18), [at[0], at[1] + .07, at[2]], fov];
    let low = false, seen = '';
    // 出經文的那一鏡：字在左上（直拿在最上面），角口固定放在字的右下方
    const verse = shots.find((q) => q.t[0] === up + .5), LIPAT = V(A.x + .05, 1.42, A.z - .02);
    const frame = () => {
      const stage = document.getElementById('lb-stage'); if (!stage?.clientHeight) return;
      const aspect = stage.clientWidth / stage.clientHeight, flat = innerHeight < 520 && innerWidth > innerHeight;
      if (seen === `${aspect}${flat}`) return; seen = `${aspect}${flat}`;
      const tall = aspect < .8, [sx, sy] = flat ? [.66, .38] : tall ? [.56, .46] : aspect < 1.5 ? [.62, .4] : [.65, .35];
      const fov = tall ? 35 : 30, real = fov * (!tall && aspect < 1.5 ? 1.12 : 1) * (aspect > 2 ? .92 : 1);
      const view = (pos) => [pos, aim(V(...pos), LIPAT, sx, sy, real, aspect), fov];
      const from = view([-9.5, 1.45, .62]), to = view([-9.75, 1.38, .5]);
      verse.from = from; verse.to = to; verse.tall = { from, to };
    };
    return {
      S, len, stops: q.stops, shade: () => [-10, 0],
      lightAt: (t) => (t < out ? 'tent' : 'morning'),
      sfx: [...Array.from({ length: 7 }, (_, i) => ({ at: f0 + i * gap + .42, n: 'pat', v: .14 })), { at: k0 + .2, n: 'cloth', v: .2 }, { at: tipT + .5, n: 'pour', v: .35 }],
      act(t, c, W) {
        const K = oilKit(W), { moses, aaron, sons: S4 } = W;
        const flat = innerHeight < 520 && innerWidth > innerHeight;
        frame();
        if (flat !== low) { low = flat; for (const p of pours) { p.q.from = flat ? back(p.from) : p.from; p.q.to = flat ? back(p.to) : p.to; } }
        W.dress(5); W.dressSons(true);
        if (t < out) {
          // 會幕裡面
          const tent = W.tent({ inside: true, bright: .85 }); W.world.altar({ fire: 0, smoke: 0 }); W.world.hide('cloud');
          if (!spots) {
            const ray = new T.Raycaster(), find = (name, from, dir, fallback) => { ray.set(from, dir); const h = ray.intersectObject(tent.parent.getObjectByName(name), true)[0]; return h ? h.point.addScaledVector(dir, -.004) : fallback; };
            let lamp = null;
            for (const y of [1.12, 1.05, 1.18, .95]) { for (const x of [-20.8, -20.86, -20.74, -20.92, -20.68]) { lamp = find('lampstand', V(x, y, .6), V(0, 0, 1), null); if (lamp) break; } if (lamp) break; }
            spots = [lamp ?? V(-20.8, 1.1, 1.42), find('table', V(-20.5, 1.3, -1.255), V(0, -1, 0), V(-20.5, .665, -1.255))];
          }
          W.manualGlow(t < table ? V(-19.5, 1.9, .2) : V(-19.4, 1.8, -1.0), 3.2);
          if (t < table) anoint(W, c, K, LAMP_M, spots[0], lin(.25, 2.45, t), 0, .5);
          else anoint(W, c, K, TABLE_M, spots[1], lin(table + .15, out - .1, t), 1, -.15);
          return;
        }
        W.world.altar({ fire: 0, smoke: 0 });
        if (t < pour) {
          // 往壇上彈七次
          W.show(moses); crowd(W, c);
          person(moses, AT_ALTAR, WEST, c, 1);
          Object.assign(moses.p, { lean: .06 });
          const grip = moses.toWorld(V(.13, 1.14, .3)); grasp(moses, grip, 'L'); horn(W, grip, moses.p.yaw - .35, .15);
          const mouth = grip.clone().add(lipOffset(moses.p.yaw - .35, .15));
          const i = Math.max(0, Math.min(6, Math.floor((t - f0) / gap))), u = lin(f0 + i * gap, f0 + (i + 1) * gap, t);
          const dip = mouth.clone().add(V(0, .012, 0)), cocked = moses.toWorld(V(-.14, 1.3, .24)), flung = moses.toWorld(V(-.11, 1.34, .5));
          let tip = cocked, dir = moses.vec(V(.1, .7, .7));
          const resting = moses.toWorld(V(-.2, 1.16, .3));
          if (t < f0) { tip = resting.clone().lerp(dip, sp(f0 - .4, f0, t)); dir = moses.vec(V(.6, -.6, .5)); }
          else if (t < f0 + 7 * gap) {
            const back = sp(0, .2, u), fling = sp(.38, .54, u), home = sp(.72, 1, u);
            tip = dip.clone().lerp(cocked, back).lerp(flung, fling).lerp(dip, home);
            tip.y += .05 * Math.sin(Math.PI * lin(0, .3, u));
            dir = moses.vec(V(.6, -.6, .5)).lerp(moses.vec(V(.05, .75, .65)), back).lerp(moses.vec(V(0, -.05, 1)), fling).lerp(moses.vec(V(.6, -.6, .5)), home).normalize();
          } else { const e = sp(f0 + 7 * gap, f0 + 7 * gap + .5, t); tip = dip.clone().lerp(resting, e); dir = moses.vec(V(.6, -.6, .5)); }
          point(moses, tip, dir, moses.vec(V(1, 0, 0)));
          look(moses, V(1.2, 1.25, 0), c);
          // 飛出去的油和壇上留下的油光
          for (let j = 0; j < 7; j++) {
            const start = f0 + j * gap + .48 * gap, fly = .34, k = (t - start) / fly;
            const end = V(1.15, 1.19 + .13 * rnd(j, 2), -.32 + .1 * j + .04 * rnd(j, 3)), from = flung.clone().add(V(-.07, .0, 0));
            const path = (x) => { const p = from.clone().lerp(end, x); p.y += .2 * Math.sin(Math.PI * x); return p; };
            if (k > 0 && k < 1) for (let m = 0; m < 4; m++) {
              const x = k - m * .075; if (x < 0) continue;
              const d = K.drops[j * 4 + m]; d.visible = true; d.position.copy(path(x)); d.scale.setScalar(.022 - .0042 * m);
              d.lookAt(path(Math.min(1, x + .05))); d.scale.z *= 1.9;
            }
            if (k >= 1) {
              const s = K.stains[2 + j]; s.visible = true; s.position.copy(end); s.position.x = 1.165;
              const flash = 1 + .9 * Math.max(0, 1 - (k - 1) * 1.4);
              s.scale.set(.008, .03 * flash, .022 * flash);
            }
          }
          return;
        }
        if (t < sons) {
          // 膏油倒在亞倫頭上
          W.show(moses, aaron, ...S4); crowd(W, c);
          // 出經文那一鏡字壓在左邊：那兩個兒子先挪到畫面外
          const aside = t >= up + .5 && t < close ? 2.6 : 0;
          [[S4[0], -2.6], [S4[1], -1.75], [S4[2], 1.2 + aside], [S4[3], 2.05 + aside]].forEach(([p, z], i) => { person(p, V(-12.6, 0, z), EAST, c, i); look(p, V(A.x, 1.3, A.z), c); p.p.look[1] *= .6; });
          const kneel = sp(k0, k0 + 1.2, t);
          person(aaron, A, EAST, c, 2); Object.assign(aaron.p, { kneel, crouch: .02 * kneel, lean: .02 * kneel });
          for (const [n, s] of [['L', 1], ['R', -1]]) hand(aaron, n, aaron.toWorld(V(s * .13, .52, .22)), kneel, .22, true);
          aaron.p.breath *= 1 - kneel; aaron.p.shift *= 1 - kneel;
          aaron.p.look = [0, -.03 * kneel];
          // 摩西：角拿在胸前，舉高，才傾；倒完先扶正，再放下
          const myaw = face(M.x, M.z, A.x + .03, A.z);
          person(moses, M, myaw, c, 1); moses.p.breath *= .3; moses.p.shift = 0;
          const lift = sp(up - .7, up + .7, t) * (1 - sp(down, down + 1.0, t));
          const tipping = sp(tipT - .2, tipT + .7, t) * (1 - sp(upright, upright + .7, t));
          const ang = .12 - 1.16 * tipping;
          const over = V(A.x + .055, 1.6, A.z - .008), lip = over.clone(); lip.y = (K.land?.y ?? 1.5) + .1 + .05 * (1 - tipping);
          const high = lip.clone().sub(lipOffset(myaw, ang)), lowGrip = moses.toWorld(V(-.14, 1.12, .3));
          const grip = lowGrip.clone().lerp(high, lift); grip.y += .06 * Math.sin(Math.PI * lift);
          grasp(moses, grip, 'R');
          const o = horn(W, grip, myaw, ang);
          const tail = o.localToWorld(V(-.15, -.045, 0));
          hand(moses, 'L', tail.clone().add(V(0, -.014, 0)), 1, .4, true);
          Object.assign(moses.p, { lean: .1 * tipping, bend: .08 * tipping });
          look(moses, V(A.x, 1.32, A.z), c); moses.p.look[1] = Math.min(.5, moses.p.look[1]);
          return;
        }
        // 兒子：摩西替最後一個理頭巾
        W.show(moses, ...S4); crowd(W, c);
        S4.forEach((p, i) => { person(p, V(SX, 0, SONS[i]), EAST, c, i); p.p.look = [.12 * Math.sin(c * .5 + i * 2), .02]; });
        const son = S4[3], u = t - sons;
        const reachK = sp(.3, 1.2, u) * (1 - sp(4.3, 5.2, u));
        const tug = Math.sin(lin(1.4, 4.0, u) * Math.PI * 4) * (u > 1.4 && u < 4 ? 1 : 0);
        son.p.look = [.05 * tug, .02 + .1 * reachK + .025 * tug]; son.p.tilt = .05 * tug;
        const spot = V(SX + .18, 0, SONS[3] + .54);
        person(moses, spot, face(spot.x, spot.z, SX, SONS[3]), c, 1);
        Object.assign(moses.p, { lean: .06 * reachK });
        const crownY = son.rest.head.y + .19;
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const at = moses.toWorld(V(s * .2, 1.02, .2)).lerp(son.toWorld(V(-s * .135, crownY + .014 * s * tug, .02)), reachK);
          if (reachK > 0) hand(moses, n, at, Math.min(1, reachK * 3), .32);
        }
        look(moses, V(SX, 1.6, SONS[3]), c);
      },
      late(t, c, W) {
        const K = oilKit(W);
        if (t >= out && t < pour) return;
        if (t < pour || t >= sons) return;
        const flow = sp(tipT + .35, upright + .5, t);
        if (flow <= 0) return;
        if (!K.films) buildFilms(W, K);
        const speed = [1, .9, .86];
        const reach = K.films.map((f, i) => Math.max(0, Math.min(1, lin(tipT + .55 + i * .35, upright + 1.0 + i * .2, t) * (speed[i] + (1 - speed[i]) * sp(upright, upright + 1.2, t)))));
        K.films.forEach((f, i) => f.set(reach[i]));
        // 一顆一顆往下滑的油珠，看得出油在往下走；停手以後慢慢停住
        const run = Math.min(t, upright + 1.4) - tipT, m4 = new T.Matrix4();
        K.films.forEach((f, i) => {
          if (!f.at || reach[i] < .08) return;
          for (let m = 0; m < 3; m++) {
            const u = m === 0 ? reach[i] : reach[i] * ((run * .34 + m * .37 + i * .21) % 1);
            const { p, n, dir } = f.at(u), b = K.beads[i * 3 + m], x = dir.clone().cross(n).normalize(), z = x.clone().cross(n);
            b.visible = true; b.position.copy(p).addScaledVector(n, .0038);
            b.quaternion.setFromRotationMatrix(m4.makeBasis(x, n, z));
            const r = f.w * (m === 0 ? .9 : .72) * sp(0, .06, u);
            b.scale.set(r, r * .55, r * 1.7);
          }
        });
        // 從角口流下來的那一道：先細後粗，扶正時斷開
        const o = W.prop('oilhorn'); o.updateMatrixWorld(true);
        const lip = o.localToWorld(LIP.clone()), end = K.land;
        const fall = sp(tipT + .25, tipT + .65, t), stop = sp(upright + .05, upright + .5, t);
        if (fall > 0 && stop < 1) {
          const at = (x) => { const p = lip.clone().lerp(end, x); p.y = lip.y + (end.y - lip.y) * x * x; return p; };
          K.stream.r = .0026 + .0048 * sp(tipT + .5, tipT + 1.8, t) * (1 - .75 * stop);
          K.stream.set(Array.from({ length: 8 }, (_, i) => at(stop + (fall - stop) * i / 7)));
          K.stream.mesh.visible = true;
          if (fall >= 1) { const s = K.stains[10]; s.visible = true; s.position.copy(end); s.scale.set(.009, .004, .009); }
        }
        if (t > tipT + .7) { const s = K.stains[11]; s.visible = true; s.position.copy(end).add(V(0, .001, 0)); const g = .008 + .007 * sp(tipT + .7, upright, t); s.scale.set(g, .0035, g); }
      },
      shots,
    };
  },
};
