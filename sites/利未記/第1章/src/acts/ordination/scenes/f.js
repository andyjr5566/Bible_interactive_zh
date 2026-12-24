// f 把手放滿：亞倫雙手掌心朝上併攏攤開；摩西把脂油、右腿、三個餅（一次拿）放上去；捧著前後搖兩下；
// 近看放滿東西的手；摩西雙手接過去，放到壇上，煙升起來。
import * as T from 'three';
import { V, cues, sp, lin, mix, during, rnd } from '../../../film/kit.js';
import { person, look, hand, turn, walkTo, shot, crowd, EAST, WEST } from '../stage.js';

const AX = -3.6, MX = -2.8, BACK = -1.9, ALT = -1.38;
const Y0 = 1.05;                                  // 亞倫手心的高度
const FRONT = .32;                                // 手心在他前面多遠
const STACK = V(AX + FRONT + .015, Y0 + .012, 0); // 手上那一落的底
const PILE = V(-.76, 1.452, 0);
const LOGS = -.24;                               // 這一段把壇上的柴往摩西那邊移，伸手就放得到                    // 放到壇上的位置：柴堆中間偏西
const TOP = 1.0;                                  // 矮桌面
/** 每一樣東西在三個地方怎麼擺：[左右, 高, 前, 轉x, 轉y, 轉z]，以拿的人為準
 *  tab 桌上、stk 手上、alt 壇上（攤開） */
const PARTS = {
  suet: { key: 'suet', size: [1.5, .8, 1.5], tab: [0, 0, 0, 0, 0, 0], stk: [0, 0, 0, 0, 0, 0], alt: [0, 0, 0, 0, 0, 0] },
  thigh: { key: 'thigh', size: [1.05, 1, 1.05], tab: [0, 0, 0, 0, 0, 0], stk: [.035, .036, 0, 0, 0, 0], alt: [.04, .03, .04, 0, 0, 0] },
  flat: { key: 'cake0', size: [1, 1.5, 1], color: '#f0dfb6', rough: .9, tab: [-.11, 0, 0, 0, 0, 0], stk: [-.15, .158, -.03, -.5, 0, .22], alt: [-.175, .022, -.125, 0, 0, .06] },
  oil: { key: 'cake1', size: [1.05, 1.4, 1.05], color: '#dca24a', rough: .25, tab: [0, .026, 0, 0, .5, 0], stk: [-.042, .19, -.045, -.5, .4, .04], alt: [-.005, .016, -.15, 0, .5, 0] },
  wafer: { key: 'cake2', size: [1.08, .6, 1.08], color: '#fff3d6', rough: .9, tab: [.11, .008, 0, 0, 1.1, 0], stk: [.07, .178, -.05, -.5, 1.1, -.14], alt: [.18, .012, -.125, 0, 1.1, -.04] },
};
/** 一趟拿的東西。hands：兩手握的地方 [左右, 高, 半寬]；under 手心朝上托著 */
const ITEMS = [
  { parts: ['suet'], at: [-3.04, .56], under: true, onTable: [0, .012, .21], onStack: [0, -.045, .175] },
  { parts: ['thigh'], at: [-2.7, .77], under: true, onTable: [0, .014, .19], onStack: [.03, .034, .2] },
  { parts: ['flat', 'oil', 'wafer'], at: [-2.52, .51], under: false, onTable: [0, .016, .2], onStack: [-.067, .085, .2, -.12] },
];
/** 一趟：轉到桌子、伸手、拿起來、轉回去、放上去、收手 */
const STEP = { turn: [0, .6], reach: [.55, 1.2], lift: [1.25, 1.75], back: [1.6, 2.35], put: [2.2, 2.95], off: [3.1, 3.5] };
const CYCLE = 3.5, FIRST = 1.3;
const ph = (a, [x, y]) => sp(x, y, a);
const yawTo = (at) => Math.atan2(at[0] - MX, at[1]);
const off3 = (o, yaw, [x, y, z]) => o.clone().add(V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw));
const E3 = new T.Euler();
/** 一樣東西在 o、面向 yaw 的人那裡該在的位置和方向 */
function pose(o, yaw, r) {
  return [off3(o, yaw, r), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw).multiply(new T.Quaternion().setFromEuler(E3.set(r[3], r[4], r[5], 'YXZ')))];
}
const blend = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().slerp(b[1], k)];

/** 兩手對著同一個點 c，往兩邊各 w */
function holdAt(p, c, w, under, k, open = 0) {
  if (k <= 0) return;
  const side = p.vec(V(1, 0, 0));
  for (const [n, s] of [['L', 1], ['R', -1]]) hand(p, n, c.clone().addScaledVector(side, s * (w + open)), k, under ? .16 : .26, under);
}

let kit;
/** 矮桌、三個餅的顏色、會垂下來的脂油（只做一次） */
function props(W) {
  if (kit?.W !== W) {
    let mat; W.prop('board').traverse((m) => { if (m.isMesh) mat ??= m.material; });
    const g = new T.Group(), add = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
    add(1.06, .045, .58, -2.8, TOP - .0225, .65);
    for (const x of [-3.28, -2.32]) for (const z of [.41, .89]) add(.05, TOP - .045, .05, x, (TOP - .045) / 2, z);
    add(.96, .035, .035, -2.8, .24, .89);
    g.name = 'ordtable'; W.world.set.parent.add(g); W.onReset(() => { g.visible = false; });
    const mats = {}, soft = [];
    for (const [n, q] of Object.entries(PARTS)) if (q.color) W.prop(q.key, 7).traverse((m) => { if (m.isMesh) { const c = mats[n] ??= new T.MeshStandardMaterial({ color: q.color, vertexColors: true, roughness: q.rough }); m.material = c; } });
    // 脂油：自己一份形狀，手托著的時候邊緣往下垂
    const sheet = W.prop('suet', 7);
    sheet.traverse((m) => {
      if (!m.isMesh) return;
      // 模型的座標是壓縮過的：先換成公尺
      const geo = m.geometry.clone(), from = m.geometry.attributes.position, base = new Float32Array(from.count * 3), v = V();
      if (m !== sheet) m.updateMatrix();
      for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i); if (m !== sheet) v.applyMatrix4(m.matrix); v.toArray(base, i * 3); }
      if (m !== sheet) { m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); }
      geo.setAttribute('position', new T.BufferAttribute(base.slice(), 3)); geo.deleteAttribute('normal'); geo.computeVertexNormals(); m.geometry = geo; soft.push([geo, base]);
    });
    let last = -1;
    const droop = (k) => {
      if (Math.abs(k - last) < .002) return; last = k;
      for (const [geo, base] of soft) {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
          const d = Math.max(0, Math.abs(x) * 1.5 - .1) * 1.15 + Math.max(0, Math.abs(z) * 1.5 - .075) * .9;
          p.setY(i, y - k * Math.min(.085, d) / .8);
        }
        p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      }
    };
    const logs = W.world.set.getObjectByName('logs');
    W.onReset(() => { logs.position.x = 0; });
    kit = { W, g, droop };
  }
  kit.g.visible = true;
  return kit;
}
function place(W, name, [at, q]) {
  const P = PARTS[name], o = W.prop(P.key, 7); o.position.copy(at); o.quaternion.copy(q); o.scale.set(...P.size);
  return o;
}

export default {
  id: 'f', name: '把手放滿', light: 'day', bed: { wind: .2, fire: .08 },
  build(D) {
    const q = cues(D, 1.0); q.say('n6', .4);
    const filled = FIRST + ITEMS.length * CYCLE;           // 放滿了
    const wave = filled + .7, waved = wave + 3.4;          // 搖兩下
    q.wait(waved + .2 - q.t); q.say('n7', .1); q.wait(2.1, 'still');
    const take = q.S.still[1];                             // 摩西接過去
    const S = q.S, walk = take + 2.3, down = take + 4.7, len = down + 3.9;
    return {
      S, len, stops: q.stops, shade: [-2.4, 0],
      sfx: [
        ...ITEMS.map((_, i) => ({ at: FIRST + i * CYCLE + STEP.put[1], n: i < 2 ? 'pat' : 'cloth', v: .22 })),
        { at: wave, n: 'cloth', v: .24 }, { at: wave + 1.6, n: 'cloth', v: .2 }, { at: walk, n: 'steps', v: .22 }, { at: down + .8, n: 'flare', v: .4 },
      ],
      act(t, c, W) {
        const { moses, aaron, sons } = W; W.show(moses, aaron, ...sons);
        W.dress(5); W.dressSons(true); crowd(W, c, { at: V(AX, 1.2, 0) });
        const burn = sp(down + 1.75, down + 3.0, t);        // 手離開、東西擺定了才燒起來
        const logs = W.world.set.getObjectByName('logs'); logs.position.x = LOGS;
        W.manualFire(.45 + .4 * burn, .22 + .9 * burn);
        const K = props(W);

        // 搖兩下：往壇的方向送出去、收回來
        const u = lin(wave, waved, t), dx = .085 * Math.sin(u * Math.PI * 4) * during(0, 1, u, .12, .12);
        const stack = STACK.clone(); stack.x += dx;

        // —— 亞倫 ——
        person(aaron, V(AX, 0, 0), EAST, c, 2);
        const up = sp(.2, 1.2, t), give = sp(take + 1.75, take + 2.6, t);
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const at = V(AX + FRONT + dx - .07 * give, Y0 - .09 * give, -s * .048);
          if (up * (1 - give) > .001) hand(aaron, n, at, up * (1 - sp(take + 2.0, take + 3.0, t)), .03, true);
        }
        aaron.p.bend = .03 - .22 * dx;
        const toHands = V(AX + .34, 1.15, 0);
        look(aaron, t > take + 2.6 ? V(Math.min(moses.p.x || -1, -1), 1.35, 0) : toHands, c);
        aaron.p.look[1] = t > take + 2.6 ? Math.min(.1, aaron.p.look[1]) : mix(.12, .36, sp(filled - 3, wave, t));
        sons.forEach((p, i) => {
          const z = [-1.35, -.66, .66, 1.35][i];
          person(p, V(-4.55 - .1 * Math.abs(z), 0, z), EAST - .12 * Math.sign(z), c, i + 3);
          look(p, t > take + 2.9 ? PILE : toHands, c); p.p.look[1] = Math.max(-.05, Math.min(.22, p.p.look[1]));
        });

        // —— 東西：還在桌上的、已經在手上的 ——
        const i = Math.floor((t - FIRST) / CYCLE), a = t - FIRST - i * CYCLE;
        let droop = 0;
        ITEMS.forEach((it, k) => {
          if (t >= take + 1.55) return;                                     // 整落交給摩西了（下面另外放）
          const onHand = k < i || (k === i && a >= STEP.put[1]);
          if (!onHand && k === i && a >= STEP.lift[0]) return;              // 摩西正拿著
          for (const n of it.parts) place(W, n, onHand ? pose(stack, WEST, PARTS[n].stk) : pose(V(it.at[0], TOP, it.at[1]), yawTo(it.at), PARTS[n].tab));
          if (onHand && k === 0) droop = 1;
        });

        // —— 摩西 ——
        person(moses, V(MX, 0, 0), WEST, c, 1);
        const P = moses.p;
        if (t < FIRST) look(moses, V(AX, 1.4, 0), c);
        else if (i < ITEMS.length) {
          const it = ITEMS[i], yp = yawTo(it.at), src = V(it.at[0], TOP, it.at[1]), d = Math.hypot(it.at[0] - MX, it.at[1]);
          if (a < STEP.back[0]) turn(P, WEST, yp, lin(...STEP.turn, a)); else turn(P, yp, WEST, lin(...STEP.back, a));
          const reach = ph(a, STEP.reach), lift = ph(a, STEP.lift), put = ph(a, STEP.put), off = ph(a, STEP.off);
          const bow = reach * (1 - ph(a, [STEP.lift[0], STEP.lift[1] + .1])) * Math.min(1, .3 + d * .9);
          Object.assign(P, { lean: .13 * bow, bend: .08 * bow });
          P.lean += .09 * put * (1 - off); P.bend += .1 * put * (1 - off);
          const carryAt = moses.toWorld(V(0, 1.03, .34));
          let o = src.clone(), yaw = yp, h = it.onTable.slice();
          if (a >= STEP.lift[0]) {
            o = src.clone().lerp(carryAt, lift); o.y += .04 * Math.sin(Math.PI * lift);
            yaw = P.yaw;
            if (a >= STEP.put[0]) { o.lerp(stack, put); o.y += .05 * Math.sin(Math.PI * put); }
            h = [0, 1, 2, 3].map((j) => mix(it.onTable[j] ?? 0, it.onStack[j] ?? 0, lift));
          }
          holdAt(moses, off3(o, yaw, [h[0], h[1], h[3] ?? 0]), h[2], it.under, reach * (1 - off), .05 * (1 - reach) + .045 * off);
          if (a >= STEP.lift[0] && a < STEP.put[1]) {
            for (const n of it.parts) {
              const R = PARTS[n];
              let q0 = blend(pose(src, yp, R.tab), pose(carryAt, P.yaw, R.stk), lift);
              q0[0].y += .04 * Math.sin(Math.PI * lift);
              if (a >= STEP.put[0]) { q0 = blend(q0, pose(stack, WEST, R.stk), put); q0[0].y += .05 * Math.sin(Math.PI * put); }
              place(W, n, q0);
            }
            if (i === 0) droop = put;
          }
          look(moses, a < STEP.back[0] ? src : a < STEP.off[1] - .2 ? stack : V(AX, 1.3, 0), c);
          P.look[1] = Math.min(.26, P.look[1]);
        } else if (t < take - .4) {
          // 放滿了：退開，看著他搖
          walkTo(P, [[MX, 0], [BACK, 0]], lin(filled + .05, filled + 1.4, t), WEST, WEST, { back: true, stride: .46 });
          look(moses, V(stack.x, 1.2, 0), c);
          P.look[1] = Math.min(.26, P.look[1]);
        } else {
          // —— 接過去、放到壇上 ——
          const reach = sp(take + .8, take + 1.5, t), draw = sp(take + 1.7, take + 2.3, t);
          const set = sp(down, down + 1.0, t), off = sp(down + 1.15, down + 1.7, t), away = sp(down + 1.3, down + 2.5, t);
          if (t < walk) walkTo(P, [[BACK, 0], [MX, 0]], lin(take - .4, take + .9, t), WEST, WEST, { stride: .46 });
          else if (t < walk + .9) {
            const k = lin(walk, walk + .9, t); P.x = MX; P.yaw = mix(WEST, EAST, sp(0, 1, k));
            const amt = .5 * Math.sin(Math.PI * k); P.walk = amt > .02 ? { phase: k * 3, stride: .36, amt } : null;
          } else if (t < down + 1.5) walkTo(P, [[MX, 0], [ALT, 0]], lin(walk + .9, down - .05, t), EAST, EAST, { stride: .56 });
          else walkTo(P, [[ALT, 0], [-1.75, 0]], lin(down + 1.5, down + 2.5, t), EAST, EAST, { back: true, stride: .4 });
          const carry = moses.toWorld(V(0, 1.1, .36));
          let pile = STACK.clone().add(V(0, .05 * sp(take + 1.55, take + 1.7, t), 0));
          if (t >= take + 1.7) pile.lerp(carry, draw);
          if (t >= down) { pile = carry.clone().lerp(PILE, set); pile.y += .08 * Math.sin(Math.PI * set); }
          holdAt(moses, off3(pile, P.yaw, [0, -.045, 0]), .175, true, reach * (1 - off), .06 * (1 - reach) + .05 * off);
          const lean = sp(down - .1, down + .8, t) * (1 - away);
          P.lean = .24 * lean; P.bend = .1 * lean;
          P.lean += .08 * reach * (1 - draw);
          if (t >= take + 1.55) {
            const spread = sp(down + .25, down + 1.0, t);
            for (const R of Object.keys(PARTS)) place(W, R, blend(pose(pile, P.yaw, PARTS[R].stk), pose(pile, P.yaw, PARTS[R].alt), spread));
            droop = 1 - .65 * spread;
          }
          look(moses, t > down + 2.3 ? V(0, 2.6, 0) : t > walk + .8 ? PILE : pile, c);
          P.look[1] = Math.max(-.28, Math.min(.42, P.look[1]));
          // 火從旁邊燒上來，脂油的煙往上
          if (burn > .01) {
            [[-.5, 1.36, .24], [-.48, 1.38, -.2], [-.44, 1.36, .03], [-.72, 1.33, .36], [-.8, 1.33, -.35], [-.58, 1.33, -.36]].forEach(([x, y, z], n) => W.manualFlame(V(x, y, z), burn * (.17 + .05 * (n % 3)), n));
            W.spray('ash', (n) => {
              const k = (t * .42 + rnd(n, 3)) % 1;
              return [PILE.x + .18 * (rnd(n, 1) - .5) + .35 * k * k * (rnd(n, 5) - .3), PILE.y + .25 + 1.5 * k, .3 * (rnd(n, 2) - .5) * (1 + k), .07 + .34 * k, .7 * burn * (1 - k) * Math.min(1, k * 7), n];
            }, c);
          }
        }
        K.droop(droop);
      },
      shots: [
        shot(0, filled,
          [[-1.35, 2.2, 3.05], [-3.0, .97, .22], 31], [[-1.5, 2.15, 2.85], [-3.02, .99, .22], 31],
          [[-1.15, 2.55, 3.8], [-2.98, .85, .25], 38], [[-1.3, 2.5, 3.6], [-3.0, .87, .25], 38]),
        shot(filled, S.n7[0] - .1,
          [[-1.4, 2.05, 2.95], [-3.05, 1.06, 0], 27], [[-1.55, 2.0, 2.75], [-3.12, 1.08, 0], 26],
          [[-1.4, 2.3, 3.4], [-3.05, .95, 0], 34], [[-1.55, 2.25, 3.2], [-3.1, .97, 0], 33]),
        shot(S.n7[0] - .1, take - .4,
          [[-2.42, 1.95, .5], [-3.27, 1.11, 0], 35], [[-2.55, 1.86, .36], [-3.28, 1.12, 0], 33],
          [[-2.2, 2.18, .65], [-3.27, 1.07, 0], 42], [[-2.34, 2.08, .5], [-3.28, 1.08, 0], 40]),
        shot(take - .4, walk + .4,
          [[-1.45, 2.1, 3.1], [-2.85, 1.02, 0], 28], [[-1.4, 2.1, 3.1], [-2.8, 1.02, 0], 28],
          [[-1.3, 2.35, 3.7], [-2.85, .9, 0], 37]),
        shot(walk + .4, len,
          [[-.15, 2.85, 2.35], [-1.1, 1.3, 0], 31], [[-.32, 2.75, 1.75], [-.92, 1.43, 0], 25],
          [[-.05, 3.1, 2.6], [-1.08, 1.28, 0], 42], [[-.28, 2.85, 1.7], [-.94, 1.4, 0], 40]),
      ],
    };
  },
};
