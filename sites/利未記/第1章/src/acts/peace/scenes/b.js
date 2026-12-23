// 有酵的餅：媽媽把四種餅放進籃子；孩子拿起一個有酵的捏一捏；三個人牽著羊、提著籃子往院子走。
import { V, cues, sp, mix, during, held, nods, route, stroll, graze, gaze, H } from '../../../film/kit.js';
import { camp, put, lay } from '../stage-ab.js';
import { kneel } from '../../burnt/scenes/f.js';

const MOM = [27.0, .32], BOY = [27.76, .86], DAD = [26.15, -.1], SHEEP = [25.3, -.42];
const B = V(27.0, .017, .76);                                    // 籃子
// 餅：[名字, 放哪裡, 半寬, 厚, 大小, 籃子裡的位置]
const BREADS = [
  { n: 'cake', at: V(26.72, .017, .50), r: .065, h: .023, s: 1, in: V(-.095, .012, .045) },
  { n: 'wafer', at: V(26.71, .017, .68), r: .100, h: .007, s: 1, in: V(-.048, .022, -.075) },
  { n: 'flat', at: V(27.32, .017, .48), r: .100, h: .010, s: .6, in: V(.078, .014, -.055) },
  { n: 'loaf', at: V(27.33, .017, .69), r: .079, h: .085, s: 1, in: V(.045, .024, .072) },
];
const MINE = V(27.45, .017, .95), ON_TOP = V(-.088, .034, .068);   // 孩子拿的那個有酵餅
const START = [.8, 2.4, 4.0, 5.7], REACH = .6, CARRY = 1.05;

const sheepPath = route([23.6, .42], [21.9, .42], [20.2, .42]);
const dadPath = route([24.3, 1.15], [22.6, 1.15], [20.9, 1.15]);
const momPath = route([24.8, -.25], [23.1, -.25], [21.4, -.25]);
const boyPath = route([25.1, -1.05], [23.4, -1.05], [21.7, -1.05]);

/** 從 a 拿到 b：先提起來、平移、再放下，不會穿過籃子邊 */
function over(a, b, k, top) {
  const p = a.clone().lerp(b, sp(.16, .84, k));
  p.y = k < .5 ? mix(a.y, top, sp(0, .36, k)) : mix(b.y, top, 1 - sp(.64, 1, k));
  return p;
}

export default {
  id: 'b', name: '有酵的餅', light: 'morning', bed: { wind: .25, fire: .02 },
  build(D) {
    const q = cues(D, 2.0);
    q.say('n1', 2.2); q.say('b2', 1.0); q.say('f2', 5.6); q.say('v1', 3.0);
    const S = q.S, len = q.t;
    const take = [S.n1[1] + 1.65, S.n1[1] + 2.25];                 // 孩子伸手、拿起來
    const give = S.f2[1] + .35;                                  // 交給媽媽
    const got = give + .95, inAt = got + 1.15;                   // 媽媽接到、放進籃子
    const grab = inAt + .75, lift = [grab + .1, grab + 1.9];     // 抓籃子、站起來
    const go = S.v1[0] - .3;
    return {
      S, stops: q.stops, len, shade: [26.6, .4],
      sfx: [...START.map((s) => ({ at: s + REACH + CARRY, n: 'pat', v: .2 })), { at: take[0] + .4, n: 'cloth', v: .2 }, { at: lift[0], n: 'cloth', v: .28 }, { at: go + .5, n: 'steps', v: .3 }, { at: go + 3.5, n: 'steps', v: .24 }],
      act(t, c, W) {
        const { dad, boy, mom, ewe } = W, A = dad.p, P = boy.p, M = mom.p;
        W.show(dad, boy, mom, ewe); camp(W);
        put(W, 'mat', 27.0, 0, .9);

        // ---- 媽媽 ----
        const rise = sp(lift[0] + .3, lift[1], t), up = sp(lift[0], lift[1], t);
        const sit = 1 - rise;
        Object.assign(M, { x: MOM[0], z: MOM[1], y: -.085 * sit, yaw: 0, breath: Math.sin(c * 1.4 + 2) });
        if (sit > 0) kneel(mom, sit);
        M.crouch = .165 * sit;
        M.kneel = sit;
        const walk = [go - 1.5, len + 1.5];
        if (t >= go) stroll(M, momPath, ...walk, t, { stride: .32 });
        const placing = during(START[0], START[3] + REACH + CARRY + .3, t, .6, .6);
        const taking = during(give + .2, inAt + .3, t, .7, .5);
        const picking = during(grab - .7, lift[0] + 1.1, t, .7, .9);
        M.twist = .32 * during(give + .2, got + .6, t, .6, .6);   // 身子轉向孩子去接，手才不用橫過胸前
        M.bend = .05 + .25 * placing + .22 * taking + .45 * picking;
        M.lean = .25 * placing + .10 * taking + .30 * picking;

        // ---- 餅和籃子 ----
        const basket = B.clone();
        const lap = mom.toWorld(V(0, .48, .42)), held0 = mom.toWorld(V(0, .90, .36));
        if (up > 0) basket.copy(B.clone().lerp(lap, sp(0, .45, up)).lerp(held0, sp(.35, 1, up)));
        const bk = put(W, 'basket', basket.x, basket.y, basket.z);
        bk.rotation.y = M.yaw;
        const inside = (o) => basket.clone().add(o.clone().applyAxisAngle(V(0, 1, 0), M.yaw));

        const pos = BREADS.map((b, i) => {
          const top = b.at.clone();
          const grabbed = START[i] + REACH, k = sp(grabbed, grabbed + CARRY, t);
          const p = t >= grabbed + CARRY ? inside(b.in) : over(top, B.clone().add(b.in), k, i === 3 ? .25 : .27);
          const o = put(W, b.n, p.x, p.y, p.z, 0, i * 1.3 + (t >= grabbed + CARRY ? M.yaw : 0)); o.scale.setScalar(b.s);
          return { p, top };
        });

        // ---- 第二個有酵的餅：孩子拿起來、捏一捏、交給媽媽 ----
        const chest = V(BOY[0] - .23, .40, BOY[1]), hand0 = V(27.34, .34, .70);
        const squeeze = during(S.b2[0] - .1, S.b2[0] + 2.0, t, .35, .35) * (.5 - .5 * Math.cos((t - S.b2[0]) * 6.2));
        let loaf;
        if (t < take[1]) loaf = MINE.clone().lerp(chest, sp(take[0] + .05, take[1], t));
        else if (t < got) loaf = chest.clone().lerp(hand0, sp(give, got - .05, t));
        else loaf = over(hand0, B.clone().add(ON_TOP), sp(got + .1, inAt, t), .40);
        if (t >= inAt) loaf = inside(ON_TOP);
        const mine = put(W, 'loaf', loaf.x, loaf.y, loaf.z, 1, t >= inAt ? M.yaw : 0);
        mine.scale.set(1 + .05 * squeeze, 1 + .05 * squeeze, 1 - .13 * squeeze);

        // ---- 媽媽的手 ----
        const rest = (s) => mom.toWorld(V(s * .11, mix(.90, .40, M.kneel), .19));
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const side = (p, r, h) => p.clone().add(V(s * (r + .004), h * .5 + .004, 0));
          let at = null;
          for (let i = 0; i < 4; i++) {
            const b = BREADS[i], g = START[i] + REACH, end = g + CARRY;
            if (t >= g - .04 && t <= end) at = side(pos[i].p, b.r, b.h);
            else if (t < g - .04 && !at) {
              const from = i ? side(B.clone().add(BREADS[i - 1].in), BREADS[i - 1].r, BREADS[i - 1].h) : rest(s);
              const t0 = i ? START[i - 1] + REACH + CARRY : START[0] - .3, k = sp(t0, g - .04, t);
              if (t >= t0) { at = over(from, side(pos[i].top, b.r, b.h), k, Math.max(.27, from.y)); }
              else at = from;
              break;
            }
          }
          const endPlace = START[3] + REACH + CARRY;
          if (t > endPlace) at = over(side(B.clone().add(BREADS[3].in), BREADS[3].r, BREADS[3].h), rest(s), sp(endPlace + .05, endPlace + 1.0, t), .30);
          if (!at) at = rest(s);
          // 接孩子手上的餅，放到最上面
          const catching = sp(give + .15, got - .05, t);
          if (catching > 0 && t <= inAt) at = t < got - .05 ? rest(s).lerp(side(loaf, .079, .085), catching) : side(loaf, .079, .085);
          const grip = (o) => basket.clone().add(V(o * .216, .082, 0).applyAxisAngle(V(0, 1, 0), M.yaw));
          if (t > inAt) at = over(side(B.clone().add(ON_TOP), .079, .085), grip(s), sp(inAt + .05, grab, t), .34);
          if (t >= grab) at = grip(s);
          const holding = sp(inAt + .1, grab, t);
          const dirF = V(mix(0, -s * .1, holding), mix(-.55, -.15, holding), 1).applyAxisAngle(V(0, 1, 0), M.yaw);
          const nrm = V(-s, -.18 * (1 - holding), 0).applyAxisAngle(V(0, 1, 0), M.yaw);
          lay(mom, n, at, dirF.toArray(), nrm.toArray(), mix(.34, .46, holding));
        }

        // ---- 孩子 ----
        const stand = sp(give + 1.8, give + 3.0, t);
        Object.assign(P, { x: BOY[0], z: BOY[1], y: -.085 * (1 - stand), yaw: -H, kneel: 1 - stand, breath: Math.sin(c * 1.9 + 1) });
        if (t >= go) stroll(P, boyPath, go - 1.5, len + 1.5, t, { stride: .28 });
        const reachDown = during(take[0] - .5, take[1] + .1, t, .5, .7), offer = during(give - .2, got + .5, t, .6, .5);
        P.bend = .04 + .48 * reachDown + .30 * offer;
        P.lean = .13 * reachDown + .18 * offer;
        const own = held(take[0] + .05, got, t, .55, .45);
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const thigh = boy.toWorld(V(s * .085, mix(.52, .25, P.kneel), .13));
          const w = .083 - .012 * squeeze * (t < got ? 1 : 0);
          const hold = t <= got ? loaf.clone().add(V(.028 * (t < got ? 1 : 0), .022, s * w)) : hand0.clone().add(V(.028 * (1 - sp(got, got + .3, t)), .022, s * (w + .05 * sp(got, got + .3, t))));
          const at = thigh.clone().lerp(hold, own);
          at.y += .05 * Math.sin(Math.PI * own) * (t < take[0] + .1 || t > got ? 1 : 0);
          if (t < go) lay(boy, n, at, [-1, mix(-.55, -.25, own), 0], [0, mix(-1, .5, own), -s * own], t >= take[0] && t < got ? .34 + .14 * squeeze : .22);
        }

        // ---- 爸爸和羊 ----
        const aim = during(S.f2[0] - .7, S.f2[1] + .6, t, .7, .8);   // 指的時候身子先轉一點，手才不用橫過胸前
        Object.assign(A, { x: DAD[0], z: DAD[1], yaw: mix(1.02, .55, aim), breath: Math.sin(c * 1.5), walk: aim > 0 && aim < 1 ? { phase: aim * 2, stride: .2, amt: .3 * Math.sin(aim * Math.PI) } : null });
        if (t >= go) graze(ewe, sheepPath, go - 1.5, len + 1.5, t);
        else { ewe.put(SHEEP[0], SHEEP[1], -H); ewe.walk = 0; }
        ewe.turn = .22 * Math.sin(c * .41) * (1 - sp(go - .6, go, t)); ewe.nod = .08 * Math.sin(c * .9) + .10 * during(3, 9, t, 1.5, 1.5); ewe.pose(c);
        if (t >= go) stroll(A, dadPath, go - 1.5, len + 1.5, t, { stride: .46 });
        const point = during(S.f2[0] - .25, S.f2[1] + .15, t, .7, .7);
        A.bend = .04 + .12 * point; A.lean = .05 * point;

        // 眼睛看哪裡
        const bread = t < take[0] - .8 ? (() => { let i = 0; while (i < 3 && t > START[i + 1]) i++; return pos[i].p; })() : loaf;
        const g1 = gaze(mom, bread), toBoy = during(S.b2[0] + .5, S.f2[0] + .2, t, .6, .5), toDad = during(S.f2[0], S.f2[1], t, .7, .6);
        const gb = gaze(mom, V(P.x, .8, P.z)), gd = gaze(mom, V(A.x, 1.45, A.z));
        M.look = [mix(mix(g1[0], gb[0], toBoy), gd[0], toDad), mix(mix(g1[1], gb[1], toBoy), Math.max(-.4, gd[1]), toDad)];
        const walking = t >= go ? 1 : 0;
        M.look[1] = mix(Math.min(M.look[1], .2), -.22, Math.max(placing, taking));   // 彎腰時頭抬起來，臉才看得到
        M.look = [mix(M.look[0], .12 * Math.sin(c * .5), walking), mix(M.look[1], .12, walking)];

        const look = gaze(boy, loaf), ask = sp(S.b2[0] - .2, S.b2[0] + .4, t) * (1 - sp(give - .2, give + .3, t));
        const bd = gaze(boy, V(DAD[0], 1.35, DAD[1])), watch = gaze(boy, bread);
        const early = sp(take[0] - .6, take[0], t);
        P.look = [mix(mix(watch[0], look[0], early), bd[0], ask * .85), mix(mix(watch[1], look[1], early), Math.max(-.5, bd[1]), ask * .85)];
        const point2 = during(S.f2[0] + 1.6, S.f2[1], t, .5, .5);
        P.look = [mix(P.look[0], look[0], point2 * .7), mix(P.look[1], look[1], point2 * .7)];
        P.look[1] += .05 * nods(t, S.b2);
        P.look = [mix(P.look[0], .2 * Math.sin(c * .7), walking), mix(P.look[1], -.05, walking)];
        P.tilt = -.08 * ask;

        const dk = gaze(dad, V(26.95, .12, .7)), dBoy = gaze(dad, V(BOY[0], .7, BOY[1]));
        const tell = sp(S.b2[0], S.b2[0] + .7, t);
        const onBread = during(S.f2[0] + 1.3, S.f2[1], t, .5, .6);
        A.look = [mix(mix(dk[0], dBoy[0], tell), dk[0], onBread * .6), mix(mix(dk[1], dBoy[1], tell), dk[1], onBread * .6) + .08 * nods(t, S.f2)];
        A.look = [mix(A.look[0], -.05, walking), mix(A.look[1], .06, walking)];
        A.twist = .12 * A.look[0] * point;
        A.look[1] = mix(A.look[1], Math.min(A.look[1], .22), aim);

        // 右手牽繩；左手指著餅
        lay(dad, 'R', dad.toWorld(V(-.27, .92, .20)), dad.vec(V(-.1, -.3, 1)).toArray(), dad.vec(V(1, -.1, -.1)).toArray(), .82);
        if (point > 0) {
          dad.pose(0);
          const sh = dad.at('upL'), dir = V(27.2, .15, .8).sub(sh).normalize();
          const beat = .022 * Math.sin((t - S.f2[0]) * 4.6) * during(S.f2[0], S.f2[1], t, .4, .4);
          const tip = sh.clone().addScaledVector(dir, .60).add(V(0, .03 + beat, 0));
          lay(dad, 'L', tip, dir.toArray(), [-.3, -1, 0], [.05, .85, .9, .95, .55], point);
          dad.p.hands.L.pole = dad.vec(V(.45, -1, -.35));
        }
      },
      late(t, c, W) {
        W.lead(c, W.ewe, W.dad, 'R');
      },
      shots: [
        // 媽媽和孩子，看得到臉
        { t: [0, START[3] - .15], from: [[26.45, 1.30, 2.85], [27.08, .40, .62], 32], to: [[26.55, 1.24, 2.65], [27.08, .38, .64], 31], focus: [27.0, .2, .65], ap: .25, tall: { from: [[27.35, 1.85, 3.55], [27.33, .40, .62], 43], to: [[27.35, 1.75, 3.35], [27.33, .38, .64], 42] } },
        // 從上面看籃子：圓鼓鼓的那個放進去，跟扁的比一比
        { t: [START[3] - .15, S.b2[0] - .75], from: [[27.10, 1.36, 1.86], [27.05, .09, .78], 27], to: [[27.09, 1.26, 1.72], [27.04, .08, .80], 25], focus: [27.04, .08, .80], ap: .2, tall: { from: [[27.10, 1.75, 2.2], [27.05, .08, .74], 40], to: [[27.09, 1.62, 2.05], [27.04, .07, .76], 38] } },
        { t: [S.b2[0] - .75, S.f2[0] - .25], from: [[26.30, 1.12, 2.50], [27.48, .53, .80], 33], to: [[26.42, 1.08, 2.35], [27.50, .53, .81], 32], focus: 'boy', ap: .5, tall: { from: [[26.55, 1.40, 3.2], [27.28, .52, .78], 47], to: [[26.62, 1.36, 3.08], [27.28, .52, .78], 46] } },
        { t: [S.f2[0] - .25, give - .1], from: [[27.45, 1.55, 3.85], [26.82, .84, .25], 39], to: [[27.35, 1.50, 3.65], [26.84, .83, .28], 39], focus: 'dad', ap: .3, tall: { from: [[27.9, 2.0, 5.3], [26.35, .72, .2], 55], to: [[27.7, 1.9, 5.1], [26.35, .72, .22], 55] } },
        { t: [give - .1, go], from: [[28.30, 1.60, 3.55], [26.90, .80, .35], 38], to: [[28.45, 1.70, 3.75], [26.85, .86, .30], 39], focus: 'mom', ap: .3, tall: { from: [[28.2, 2.1, 5.1], [26.35, .72, .25], 55], to: [[28.3, 2.2, 5.3], [26.35, .78, .2], 55] } },
        { t: [go, len], from: [[30.6, 2.7, .1], [23.6, .55, .75], 34], to: [[29.2, 2.7, .1], [22.2, .55, .75], 34], focus: 'mom', ap: .15, tall: { from: [[31.6, 3.2, .1], [23.9, .55, .05], 46], to: [[30.2, 3.2, .1], [22.5, .55, .05], 46] } },
      ],
    };
  },
};
