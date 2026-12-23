// 一桌飯：傍晚，院子東門外。鄰居一家提著東西來；掰餅、遞肉、倒水；圍坐；爸爸摟著孩子；鏡頭拉遠，淡到黑。
import { V, cues, sp, mix, during, nods, route, stroll, gaze, rnd } from '../../../film/kit.js';
import { put } from '../stage-ab.js';
import { stream } from '../../grain/scenes/a.js';
import { palmAt, track, evening } from '../stage-g.js';

const TOP = .022;                                   // 餐墊的高度
const DISH = [18.62, 3.3];
// 座位：[x, z, 面向]
const SEAT = { mom: [17.22, 3.34, 1.5], boy: [18.46, 2.56, .08], dad: [19.04, 2.74, -.62], man: [19.76, 3.48, -1.72], woman: [20.14, 4.4, -2.1], kid: [18.42, 4.56, 3.05] };
const LAP = { mom: .30, boy: .24, dad: .33, man: .33, woman: .30, kid: .24 };

const boyOut = route([18.46, 2.56], [18.55, 2.02], [19.6, 1.98], [20.55, 2.5]);
const boyBack = route([20.55, 2.5], [19.6, 1.96], [18.6, 1.98], [18.46, 2.56]);
const manWay = route([23.1, 3.3], [20.6, 3.55], [19.76, 3.48]);
const womanWay = route([23.5, 4.1], [20.8, 4.6], [20.14, 4.4]);
const kidWay = route([22.0, 2.95], [20.7, 3.0], [20.2, 4.85], [19.2, 5.05], [18.42, 4.56]);

export default {
  id: 'g', name: '一桌飯', light: 'dusk', bed: { wind: .22, fire: .16, bgm: .24 },
  build(D) {
    const q = cues(D, 1.0);
    q.say('n6', 3.5); q.say('v4', 6.5); q.say('n7', 1.2); q.say('b3', .8); q.say('f3', .8);
    q.wait(12, 'end');
    const S = q.S, len = q.t, last = S.f3[1] + .8;

    return {
      S, stops: q.stops, len, shade: [18.6, 3.4],
      sfx: [{ at: .3, n: 'steps', v: .3 }, { at: 3.6, n: 'steps', v: .25 }, { at: 5.7, n: 'cloth', v: .25 }, { at: 7.7, n: 'pat', v: .3 }, { at: 9.9, n: 'cloth', v: .2 }, { at: 16.9, n: 'pour', v: .35 }, { at: 19.3, n: 'pat', v: .2 }],
      act(t, c, W) {
        const { dad, boy, mom, man, woman, kid } = W, P = { mom, boy, dad, man, woman, kid };
        W.show(dad, boy, mom, man, woman, kid);
        W.world.altar({ fire: .7, smoke: .9, up: .5 });
        const E = evening(W);
        put(W, 'spread', 18.5, 0, 3.5).scale.set(.78, 1, .78);
        W.camp(V(16.3, 0, 4.6), 1);
        for (const [i, x, z, ry] of [[0, 17.75, 3.95, .6], [1, 18.42, 3.92, -2.2], [2, 19.16, 3.84, 2.6]]) { const tip = W.lamp(i, V(x, TOP, z), ry).getObjectByName('lamp_tip'); if (tip) W.flame(tip.getWorldPosition(V()), .085, i); }
        E.light(c, V(18.4, 1.35, 3.65), 6.5);

        // ── 人的位置 ──
        for (const [n, pup] of Object.entries(P)) {
          const [x, z, yaw] = SEAT[n];
          Object.assign(pup.p, { x, z, yaw, y: TOP * .5, kneel: 1, crouch: .1, lean: .08, bend: .12, breath: Math.sin(c * (1.25 + .07 * x) + z * 3), shift: .006 * Math.sin(c * .7 + x * 5) });
        }
        // 走來的三位鄰居：走到了才跪坐下去
        for (const [pup, way, a, b, yaw, stride] of [[man, manWay, -1.2, 5.7, SEAT.man[2], .5], [woman, womanWay, -1.4, 6.1, SEAT.woman[2], .46], [kid, kidWay, -.6, 6.2, SEAT.kid[2], .34]]) {
          if (t < b + .2) stroll(pup.p, way, a, b, t, { to: yaw, stride });
          const sit = sp(b - .1, b + 1.2, t);
          pup.p.kneel = sit; pup.p.crouch = .1 * sit; pup.p.lean = .03 + .05 * sit; pup.p.bend = .04 + .08 * sit;
        }
        // 孩子：站起來跑去迎接，再跑回位子坐下
        const up = sp(.5, 1.5, t) * (1 - sp(6.9, 8.0, t));
        boy.p.kneel = 1 - up; boy.p.crouch = .1 * (1 - up);
        if (t > 1.1 && t < 4.0) stroll(boy.p, boyOut, 1.2, 3.8, t, { from: SEAT.boy[2], to: 1.75, stride: .62 });
        else if (t >= 4.0 && t < 7.4) stroll(boy.p, boyBack, 4.1, 7.1, t, { from: 1.75, to: SEAT.boy[2], stride: .626 });
        else if (t >= 7.4) boy.p.walk = null;

        // ── 手上的時間表 ──
        const at = (p, x, y, z) => p.toWorld(V(x, y, z)), d = (p, x, y, z) => p.vec(V(x, y, z)).toArray();
        const pose = (where, f, n, curl = .3, arc = 0) => ({ at: where, f, n, curl, arc });
        const lap = (name, s) => { const p = P[name]; return pose(at(p, s * .105, LAP[name], .21), d(p, -s * .2, -.3, 1), d(p, 0, -1, -.15), .22); };
        const side = (p, s, where, curl = .45) => pose(where, d(p, -s * .15, -.25, 1), d(p, -s, .1, 0), curl);
        const under = (p, s, where, curl = .28) => pose(where, d(p, -s * .35, .05, 1), d(p, -s * .15, 1, 0), curl);
        const S_ = (n) => n === 'L' ? 1 : -1;
        // 送到嘴邊（拿著東西吃）
        const mouth = (p, s, h) => pose(at(p, s * .06, h - .05, .24), d(p, -s * .55, .7, .3), d(p, -s * .25, .1, -1), .55);
        const rest = (p, name, s) => pose(at(p, s * .09, LAP[name] + .1 * p.k, .24), d(p, -s * .2, .1, 1), d(p, -s * .35, 1, 0), .42);
        // 一口一口地吃：回傳這一刻的時間表
        const eat = (name, n, from, h, period, ph) => {
          const p = P[name], s = S_(n), keys = [[from, rest(p, name, s)]];
          for (let k = 0, a = from + ph; a < len; k++, a += period + .5 * rnd(k, ph * 7)) if (name !== 'dad' || a + 2.6 < S.b3[0] - 1 || a > S.f3[1] + 1) keys.push([a, rest(p, name, s)], [a + .9, mouth(p, s, h)], [a + 1.7, mouth(p, s, h)], [a + 2.6, rest(p, name, s)]);
          return keys;
        };
        const munch = (name, keys) => { let k = 0; for (let i = 0; i < keys.length; i += 4) { const a = keys[i + 1]?.[0]; if (a != null) k = Math.max(k, during(a + .2, a + 2.4, t, .6, .6)); } const p = P[name].p; p.look[1] += .1 * k + .045 * k * Math.sin(t * 7); };

        // ── 看哪裡（先設基本的，吃東西會再疊上去） ──
        const look = (pup, list) => {
          let v = gaze(pup, list[0][1]);
          for (let i = 1; i < list.length; i++) { const k = sp(list[i][0] - .35, list[i][0] + .45, t); if (k > 0) { const w = gaze(pup, list[i][1]); v = [mix(v[0], w[0], k), mix(v[1], w[1], k)]; } }
          pup.p.look = [v[0] + .05 * Math.sin(c * .7 + pup.p.x * 4), v[1] + .03 * Math.sin(c * .9 + pup.p.z * 3)];
        };
        const head = (n) => V(P[n].p.x, P[n].k > .9 ? 1.0 : .7, P[n].p.z), dish = V(DISH[0], .1, DISH[1]);
        const boyNow = () => V(boy.p.x, .8, boy.p.z);
        look(dad, [[0, V(20.8, 1.2, 3.3)], [3.2, boyNow()], [5.6, head('man')], [7.8, V(18.82, .1, 3.14)], [9.9, head('boy')], [11.9, dish], [13.1, head('man')], [15.3, head('mom')], [17.6, dish], [20.6, head('man')], [23.0, head('woman')], [24.8, head('boy')], [31.2, V(18.3, .5, 3.7)]]);
        look(mom, [[0, V(21, 1.1, 3.4)], [4.4, head('woman')], [7.0, dish], [9.2, head('boy')], [12.0, head('man')], [15.0, V(17.6, .1, 3.24)], [20.0, head('woman')], [22.6, head('boy')], [27.0, head('dad')], [31.4, head('kid')]]);
        look(man, [[0, head('dad')], [6.8, V(19.33, .1, 3.45)], [8.3, head('dad')], [15.2, head('woman')], [17.4, head('mom')], [21.0, head('dad')], [23.6, dish], [26.2, head('boy')]]);
        look(woman, [[0, head('mom')], [6.9, V(19.87, .1, 4.22)], [8.6, head('mom')], [11.6, dish], [14.0, head('kid')], [17.0, V(17.6, .2, 3.24)], [19.6, head('mom')], [22.4, head('man')], [25.8, head('boy')]]);
        look(kid, [[0, V(20.5, .9, 2.6)], [6.6, dish], [9.0, head('boy')], [13.0, head('man')], [16.6, V(17.6, .2, 3.24)], [19.4, head('woman')], [21.6, V(18.1, .3, 3.8)], [24.0, head('boy')], [27.4, head('dad')]]);
        look(boy, [[0, V(21, 1.0, 3.2)], [3.4, V(20.9, .8, 3.0)], [4.3, V(18.4, .6, 2.2)], [6.8, head('dad')], [8.6, V(18.8, .4, 3.0)], [11.6, dish], [13.4, head('man')], [16.2, V(17.6, .1, 3.24)], [19.0, head('kid')], [22.0, head('woman')], [24.6, head('dad')], [31.6, V(18.4, .4, 3.9)]]);
        boy.p.look[1] -= .2 * during(S.b3[0] - .4, S.f3[1], t, .7, 1) - .06 * nods(t, S.b3);
        dad.p.look[1] += .09 * nods(t, S.f3);

        // 孩子靠向爸爸
        const lean = sp(S.b3[0] - 1.0, S.b3[0] + .5, t), arm = sp(S.f3[0] - 1.0, S.f3[0] + .4, t);
        boy.p.roll = -.17 * lean; boy.p.x += .05 * lean; boy.p.tilt = -.12 * lean;
        boy.p.yaw = mix(boy.p.yaw, .2, lean);
        dad.p.yaw = mix(dad.p.yaw, -.28, arm); dad.p.roll = .07 * arm;

        // ── 鄰居帶來的東西 ──
        const lower = (a, b, k) => a.clone().lerp(b, k);
        const set = sp(6.8, 7.9, t);
        const basketAt = lower(at(man, 0, .9, .3), V(19.33, TOP, 3.46), set);
        const platterAt = lower(at(woman, 0, .82, .29), V(19.87, TOP, 4.22), set);
        man.p.bend += .34 * during(6.6, 8.9, t, 1.0, .8); man.p.lean += .2 * during(6.6, 8.9, t, 1.0, .8);
        woman.p.bend += .48 * during(6.6, 8.9, t, 1.0, .8); woman.p.lean += .2 * during(6.6, 8.9, t, 1.0, .8);
        const basket = W.prop('basket'); basket.position.copy(basketAt); basket.rotation.y = mix(man.p.yaw, -1.6, set);
        const platter = W.prop('platter'); platter.position.copy(platterAt); platter.rotation.y = mix(woman.p.yaw, -2.5, set);
        for (const [i, x, y, z] of [[0, -.07, .058, .02], [1, .05, .058, -.04], [2, .06, .058, .055], [3, -.05, .058, -.055]]) { const o = W.prop(i < 3 ? 'loaf' : 'cake', 20 + i); o.position.copy(basketAt).add(V(x, y - .045, z)); o.scale.setScalar(i < 3 ? .82 : 1); o.rotation.y = i * 1.9; }
        const onPlatter = (x, z) => platter.localToWorld(V(x, .03, z));
        platter.updateMatrixWorld(true);
        for (const [i, x, z] of [[1, .02, -.02], [2, .13, .02]]) W.prop('raisin', i).position.copy(onPlatter(x, z));
        const raisinHome = onPlatter(-.12, .01);

        // 端著走、放下、手才離開
        const carryKeys = (p, name, n, centre, hw, hh, out = 8.35) => { const s = S_(n), hold = () => side(p, s, centre.clone().add(at(p, s * hw, 0, 0).sub(at(p, 0, 0, 0))).add(V(0, hh, 0)), .42); return [[0, hold()], [7.95, hold()], [out, side(p, s, hold().at.add(V(0, .05, 0)).add(at(p, s * .06, 0, 0).sub(at(p, 0, 0, 0))), .2)], [out + .7, lap(name, s)]]; };

        const man_R = carryKeys(man, 'man', 'R', basketAt, .235, .09), man_L = carryKeys(man, 'man', 'L', basketAt, .235, .09);
        const woman_R = carryKeys(woman, 'woman', 'R', platterAt, .24, .04), woman_L = carryKeys(woman, 'woman', 'L', platterAt, .24, .04);

        // ── 爸爸：掰餅（分給孩子）→ 夾肉給鄰居 → 吃 ──
        const u = V(Math.cos(SEAT.dad[2]), 0, -Math.sin(SEAT.dad[2]));      // 爸爸的左邊
        const loafHome = V(18.98, TOP + .0425, 3.04), loafUp = V(18.86, .62, 3.0);
        const HAND = V(18.73, .54, 2.9), DOWN = at(dad, -.02, .385, .25);
        const MEAT = V(18.76, TOP + .075, 3.16), PASS = V(19.45, .56, 3.14);
        const sep = sp(9.75, 10.25, t);
        const la = loafHome.clone().lerp(loafUp, sp(8.7, 9.5, t));
        const halfA = la.clone().addScaledVector(u, -.042 - .045 * sep).lerp(HAND, sp(10.3, 11.1, t));
        const halfB = la.clone().addScaledVector(u, .042 + .045 * sep).lerp(DOWN, sp(10.7, 11.7, t));
        const grabSide = (p, s, c0, off, curl = .42) => pose(c0.clone().addScaledVector(u, s * off), d(p, -s * .2, -.35, 1), u.clone().multiplyScalar(-s).toArray(), curl);
        dad.p.bend += .16 * during(7.9, 9.2, t, .9, .7) + .26 * during(11.8, 13.0, t, .8, .7);
        dad.p.lean += .06 * during(7.9, 9.2, t, .9, .7) + .1 * during(11.8, 13.0, t, .8, .7);
        const eatDadFrom = 21.4;
        // 左手去夾肉的時候，右手扶著腿上那半個餅
        const cover = () => pose(DOWN.clone().add(V(0, .045, 0)), d(dad, .75, -.15, .65), d(dad, 0, -1, 0), .4);
        const dad_R = [[0, lap('dad', -1)], [7.9, lap('dad', -1)], [8.6, grabSide(dad, -1, loafHome, .082)],
          [8.7, grabSide(dad, -1, loafHome, .082)], [9.5, grabSide(dad, -1, loafUp, .082)], [9.75, grabSide(dad, -1, loafUp, .082)], [10.25, grabSide(dad, -1, loafUp, .127)],
          [10.3, grabSide(dad, -1, loafUp, .127)], [11.1, grabSide(dad, -1, HAND, .042)], [11.45, grabSide(dad, -1, HAND, .042)], [11.8, grabSide(dad, -1, HAND.clone().add(V(0, .06, 0)), .072, .25)], [12.3, cover()], [20.6, cover()], [21.2, lap('dad', -1)],
          [S.f3[0] - 1.0, lap('dad', -1)]];
        const meatPinch = (w) => pose(w, d(dad, -.15, -.6, .75), d(dad, -.1, -.75, -.65), .62);
        const meatHold = (w) => pose(w, d(dad, .15, -.05, 1), d(dad, -1, .15, 0), .6);
        const downSide = () => grabSide(dad, 1, DOWN, .044);
        const dad_L = [[0, lap('dad', 1)], [7.9, lap('dad', 1)], [8.6, grabSide(dad, 1, loafHome, .082)],
          [8.7, grabSide(dad, 1, loafHome, .082)], [9.5, grabSide(dad, 1, loafUp, .082)], [9.75, grabSide(dad, 1, loafUp, .082)], [10.25, grabSide(dad, 1, loafUp, .127)],
          [10.7, grabSide(dad, 1, loafUp, .127)], [11.7, downSide()], [11.82, downSide()],
          [12.55, meatPinch(MEAT.clone().add(V(0, .028, 0)))], [12.8, meatPinch(MEAT.clone().add(V(0, .028, 0)))], [13.7, meatHold(PASS)], [14.5, meatHold(PASS)], [14.85, meatHold(PASS.clone().add(V(-.02, .09, -.06)))], [15.9, lap('dad', 1)],
          // 之後拿回自己那半個餅來吃
          [19.9, lap('dad', 1)], [20.7, pose(DOWN.clone().add(V(0, .045, 0)), d(dad, -.2, -.3, 1), d(dad, 0, -1, 0), .5)], [20.95, pose(DOWN.clone().add(V(0, .045, 0)), d(dad, -.2, -.3, 1), d(dad, 0, -1, 0), .5)],
          ...eat('dad', 'L', eatDadFrom + .5, .95, 4.6, .3)];
        

        // 爸爸摟住孩子：右手繞到背後，放在孩子另一邊的肩上
        const hug = () => pose(at(boy, -.135, .56, -.035), d(boy, -.8, -.45, .25), d(boy, .35, -.45, .82), .3);
        dad_R.push([S.f3[0] - .25, pose(at(boy, -.04, .76, -.17), d(boy, -1, -.1, 0), d(boy, 0, -.6, .7), .2)], [S.f3[0] + .5, hug()], [len, hug()]);

        // ── 孩子：接過半個餅，抱著吃 ──
        const chest = at(boy, .0, .5, .2);
        const bk = sp(11.5, 12.4, t), hugB = sp(S.b3[0] - .9, S.b3[0] + .1, t);
        const boyEat = [13.2, 17.4, 21.9].reduce((k, a) => Math.max(k, during(a, a + 2.2, t, .8, .8)), 0) * (1 - hugB);
        const boyHalf = halfA.clone().lerp(chest.clone().lerp(at(boy, 0, .6, .2), boyEat), bk);
                const bb = (s) => side(boy, s, boyHalf.clone().addScaledVector(V(Math.cos(boy.p.yaw), 0, -Math.sin(boy.p.yaw)), s * .083), .25);
        const take = () => under(boy, 1, HAND.clone().add(V(0, -.043, 0)));
        const boy_L = [[0, null], [6.9, null], [8.0, lap('boy', 1)], [10.4, lap('boy', 1)], [11.15, take()], [11.45, take()], [12.4, bb(1)], [len, bb(1)]];
        const boy_R = [[0, null], [6.9, null], [8.0, lap('boy', -1)], [11.5, lap('boy', -1)], [12.4, bb(-1)], [len, bb(-1)]];

        // ── 媽媽：倒水 → 拿一個餅吃 ──
        const jugHome = V(17.5, TOP, 3.57), cupAt = V(17.6, TOP, 3.24);
        const jug = W.prop('jug'), cup = W.prop('cup', 1); cup.position.copy(cupAt);
        const liftJ = sp(15.9, 16.75, t) * (1 - sp(18.6, 19.45, t)), tilt = sp(16.55, 17.1, t) * (1 - sp(18.25, 18.75, t));
        const dir = cupAt.clone().sub(jugHome).setY(0).normalize();
        jug.scale.setScalar(.7); jug.rotation.set(0, Math.atan2(dir.z, -dir.x), 1.32 * tilt, 'YXZ');
        const lipLocal = V(-.058, .355, 0).multiplyScalar(.7).applyQuaternion(jug.quaternion), lipAt = cupAt.clone().add(V(0, .15, 0)).addScaledVector(dir, -.012);
        jug.position.copy(jugHome).lerp(lipAt.sub(lipLocal), liftJ); jug.updateMatrixWorld(true);
        const handle = jug.localToWorld(V(.128, .27, 0));
        const jr = () => pose(handle, d(mom, .1, -.35, 1), jug.localToWorld(V(0, .27, 0)).sub(handle).normalize().toArray(), .8);
        const cupSide = cupAt.clone().addScaledVector(mom.vec(V(1, 0, 0)), .046).add(V(0, .045, 0));
        const jl = () => pose(cupSide, d(mom, -.35, -.2, 1), mom.vec(V(-1, .05, 0)).toArray(), .45);
        mom.p.bend += .16 * during(14.9, 20.0, t, 1.0, .9); mom.p.lean += .06 * during(14.9, 20.0, t, 1.0, .9);
        const water = W.part(cup, 'cup_w'); water.userData.y ??= water.position.y;
        const full = sp(17.0, 18.4, t); water.visible = full > 0; water.position.y = water.userData.y - .045 * (1 - full);
        if (tilt > .93 && t < 18.3) stream(W, 'gwater', jug.localToWorld(V(-.05, .352, 0)), cupAt.clone().add(V(0, .03 + .03 * full, 0)), .0058 + .0006 * Math.sin(t * 17), '#9fc4d4');
        const cakeHome = V(17.66, TOP, 3.02);
        const cakeTake = () => pose(cakeHome.clone().add(V(0, .03, 0)), d(mom, .3, -.35, 1), d(mom, 0, -1, -.1), .42);
        const mom_R = [[0, lap('mom', -1)], [15.0, lap('mom', -1)], [15.8, jr()], [19.55, jr()], [20.2, lap('mom', -1)]];
        const eatMom = eat('mom', 'L', 22.0, .89, 4.2, .9);
        const mom_L = [[0, lap('mom', 1)], [15.0, lap('mom', 1)], [16.2, jl()], [19.55, jl()], [20.3, lap('mom', 1)], [20.5, lap('mom', 1)], [21.2, cakeTake()], [21.45, cakeTake()], ...eatMom];
        mom.p.bend += .2 * during(20.4, 21.8, t, .7, .6);

        // ── 鄰居放下東西以後 ──
        // 男：接過肉來吃
        const recv = () => under(man, -1, PASS.clone().add(V(0, -.024, 0)), .3);
        const eatMan = eat('man', 'R', 15.6, .95, 4.4, .5);
        man_R.splice(3, 1, [9.05, lap('man', -1)], [12.9, lap('man', -1)], [13.75, recv()], [14.55, recv()], ...eatMan);
        // 女：從盤子拿一個葡萄餅
        const raisinTake = () => pose(raisinHome.clone().add(V(0, .032, 0)), d(woman, .25, -.35, 1), d(woman, 0, -1, -.1), .45);
        const eatWoman = eat('woman', 'R', 11.6, .89, 4.8, .2);
        woman_R.splice(3, 1, [9.0, lap('woman', -1)], [9.8, raisinTake()], [10.05, raisinTake()], ...eatWoman);
        woman.p.bend += .3 * during(9.0, 10.6, t, .7, .6); woman.p.lean += .16 * during(9.0, 10.6, t, .7, .6);

        // 小孩：抱著餅走來，坐下後掰開，一半放在前面，一半自己吃
        const br = sp(20.2, 20.8, t), put2 = sp(21.0, 22.0, t);
        const kc = at(kid, 0, mix(.6, .42, sp(6.3, 7.4, t)), mix(.2, .24, sp(6.3, 7.4, t))).lerp(at(kid, 0, .55, .27), sp(19.4, 20.1, t));
        const ku = V(Math.cos(kid.p.yaw), 0, -Math.sin(kid.p.yaw));
        const kDown = at(kid, .11, .04, .32); kDown.y = TOP + .036;
        const kA = kc.clone().addScaledVector(ku, -.034 - .035 * br), kB = kc.clone().addScaledVector(ku, .034 + .035 * br).lerp(kDown, put2);
        const kg = (s, centre, off) => side(kid, s, centre.clone().addScaledVector(ku, s * off), .42);
        const eatKid = eat('kid', 'R', 22.6, .62, 3.7, .2);
        const kid_R = [[0, kg(-1, kc, .066)], [20.2, kg(-1, kc, .066)], [20.8, kg(-1, kA, .034)], [21.6, kg(-1, kA, .034)], ...eatKid];
        const kid_L = [[0, kg(1, kc, .066)], [20.2, kg(1, kc, .066)], [20.8, kg(1, kc.clone().addScaledVector(ku, .069), .034)], [21.0, kg(1, kB, .034)], [22.0, kg(1, kB, .034)], [22.3, kg(1, kB.clone().add(V(0, .06, 0)), .06)], [23.1, lap('kid', 1)]];
        kid.p.bend += .46 * during(21.0, 22.5, t, .8, .7); kid.p.lean += .03 * during(21.0, 22.5, t, .8, .7);

        munch('dad', eat('dad', 'L', eatDadFrom + .5, .95, 4.6, .3)); munch('man', eatMan); munch('woman', eatWoman); munch('mom', eatMom); munch('kid', eatKid);
        boy.p.look[1] = Math.min(boy.p.look[1], .26) + .1 * boyEat;

        for (const p of Object.values(P)) p.p.look[1] = Math.min(p.p.look[1], .2 - (p.p.bend + p.p.lean - .2) * .5);
        for (const [pup, name, keys] of [[dad, 'L', dad_L], [dad, 'R', dad_R], [boy, 'L', boy_L], [boy, 'R', boy_R], [mom, 'L', mom_L], [mom, 'R', mom_R], [man, 'L', man_L], [man, 'R', man_R], [woman, 'L', woman_L], [woman, 'R', woman_R], [kid, 'L', kid_L], [kid, 'R', kid_R]]) track(pup, name, t, keys);

        // ── 桌上的東西 ──
        put(W, 'meatdish', DISH[0], TOP, DISH[1]);
        put(W, 'morsel', MEAT.x, MEAT.y - .018, MEAT.z, 1, .7);
        const whole = W.prop('loaf', 1); whole.position.copy(la).y -= .0425; whole.visible = t < 9.95;
        for (const [i, pos, ry] of [[0, halfA, SEAT.dad[2] + Math.PI / 2], [1, halfB, SEAT.dad[2] - Math.PI / 2]]) { const h = W.prop('loafh', i); h.position.copy(i ? pos : bk > 0 ? boyHalf : pos).y -= .0425; h.rotation.y = i ? ry : mix(ry, boy.p.yaw, bk); h.visible = t >= 9.95; }
        for (const [i, pos, s] of [[2, kA, 1], [3, kB, -1]]) { const h = W.prop('loafh', i); h.position.copy(pos).y -= .036; h.rotation.y = kid.p.yaw + s * Math.PI / 2; h.scale.setScalar(.85); h.visible = t >= 20.3; }
        const kw = W.prop('loaf', 2); kw.position.copy(kc).y -= .036; kw.scale.setScalar(.85); kw.visible = t < 20.3;
        put(W, 'cake', cakeHome.x, cakeHome.y, cakeHome.z, 30);
        W.prop('raisin', 0).position.copy(raisinHome);
        for (const [i, x, z, ry] of [[2, 18.02, 3.62, .4], [3, 19.0, 3.72, 1.1], [4, 18.2, 4.3, 2], [5, 17.9, 2.82, .2], [6, 19.0, 3.78, .9]]) put(W, 'cup', x, TOP, z, i, ry);
        for (const [i, x, z] of [[0, 18.14, 3.04], [1, 18.08, 3.66], [2, 18.5, 3.74]]) put(W, 'raisin', x, TOP, z, 10 + i, i);
        for (let i = 0; i < 3; i++) put(W, 'wafer', 18.0, TOP + .006 * i, 4.12, 40 + i, i * 2.1);
        for (let i = 0; i < 2; i++) put(W, 'cake', 17.78, TOP + .023 * i, 3.82, 50 + i, i);
        for (let i = 0; i < 3; i++) put(W, 'wafer', 18.78, TOP + .006 * i, 3.62, 44 + i, i * 1.7);
        for (let i = 0; i < 3; i++) put(W, 'loaf', 18.56 + .09 * i, TOP, 4.22 - .05 * (i % 2), 60 + i, i * 2).scale.setScalar(.7);

        E.set(c, { star: sp(last - 1, last + 5, t), night: sp(last - .5, last + 7, t), shine: .14 * sp(14, 20, t) + .5 * sp(last, last + 6, t), black: sp(len - 1.6, len - .05, t) });
      },
      late(t, c, W) {
        const { dad, boy, man, woman, mom, kid } = W;
        // 東西跟著手：拿起來以後，位置就是掌心
        const follow = (o, pup, n, from, to, off, lift, dy = 0) => { if (t < from) return; const k = sp(from, from + .25, t); o.position.lerp(palmAt(pup, n, off).add(V(0, dy, 0)), k); };
        const meat = W.prop('morsel', 1);
        if (t >= 12.75) {
          const p = dad.at('f0b' + 'L').lerp(dad.at('tbL'), .5); p.y -= .018;
          meat.position.lerp(p, sp(12.75, 13.0, t));
          if (t >= 14.45) meat.position.lerp(palmAt(man, 'R', .018).add(V(0, -.016, 0)), sp(14.45, 14.75, t));
        }
        follow(W.prop('raisin', 0), woman, 'R', 10.05, 99, .014, 0, -.015);
        follow(W.prop('cake', 30), mom, 'L', 21.45, 99, .012, 0, -.012);
        if (t >= 20.95) { const h = W.prop('loafh', 1), k = sp(20.95, 21.2, t); const p = palmAt(dad, 'L', .04); p.y -= .0425; h.position.lerp(p, k); }
        if (t >= 21.6) { const h = W.prop('loafh', 2), p = palmAt(kid, 'R', .034); p.y -= .036; h.position.lerp(p, sp(21.6, 21.9, t)); }
      },
      shots: [
        { t: [0, 3.4], from: [[31.0, 5.6, 9.8], [15.4, 1.5, 5.6], 35], to: [[29.6, 5.1, 9.3], [15.4, 1.4, 5.4], 34], ap: .12, tall: { from: [[31.5, 6.6, 9.8], [16.0, .8, 3.4], 50], to: [[30.0, 6.0, 9.2], [16.2, .8, 3.4], 49] } },
        { t: [3.4, 8.2], from: [[15.5, 2.1, 6.9], [20.0, .7, 2.9], 40], to: [[15.8, 1.95, 6.6], [19.5, .6, 3.0], 38], ap: .2, tall: { from: [[14.9, 3.2, 8.6], [19.8, .5, 3.0], 46], to: [[15.2, 3.0, 8.2], [19.2, .5, 3.0], 44] } },
        { t: [8.2, 11.9], from: [[19.05, 1.36, 5.5], [18.94, .66, 2.95], 33], to: [[19.07, 1.33, 5.37], [18.96, .66, 2.95], 32], ap: .25, tall: { from: [[18.9, 1.95, 6.5], [18.84, .96, 2.95], 34], to: [[18.92, 1.91, 6.35], [18.84, .95, 2.95], 33] } },
        { t: [11.9, 15.2], from: [[19.25, 1.36, 5.5], [19.14, .65, 3.05], 33], to: [[19.27, 1.33, 5.37], [19.16, .65, 3.05], 32], ap: .25, tall: { from: [[18.9, 2.0, 6.6], [19.14, .95, 3.08], 35], to: [[18.92, 1.95, 6.45], [19.16, .94, 3.08], 34] } },
        { t: [15.2, 19.9], from: [[19.05, 1.28, 4.7], [17.74, .62, 3.22], 32], to: [[18.98, 1.25, 4.62], [17.72, .62, 3.22], 31], ap: .3, tall: { from: [[19.3, 1.7, 5.3], [17.42, .42, 3.25], 33], to: [[19.22, 1.66, 5.18], [17.42, .42, 3.25], 32] } },
        { t: [19.9, S.b3[0] - .35], lin: false, from: [[21.0, 2.3, 6.05], [18.5, .28, 3.35], 37], to: [[16.55, 2.3, 6.3], [18.45, .28, 3.35], 37], ap: .2, tall: { from: [[21.7, 3.3, 7.2], [18.5, .35, 3.4], 45], to: [[15.95, 3.3, 7.5], [18.45, .35, 3.4], 45] } },
        { t: [S.b3[0] - .35, last], from: [[18.45, 1.3, 5.0], [18.74, .66, 2.66], 33], to: [[18.55, 1.24, 4.62], [18.74, .68, 2.66], 32], ap: .5, tall: { from: [[18.45, 1.5, 5.5], [18.74, .66, 2.68], 34], to: [[18.55, 1.42, 5.1], [18.74, .67, 2.68], 33] } },
        { t: [last, len], end: last + 8, from: [[21.2, 2.0, 5.9], [18.4, .7, 3.0], 38], to: [[30.5, 6.0, 8.6], [10.0, 3.4, 1.9], 42], ap: .05, tall: { from: [[21.8, 2.5, 6.9], [18.4, .6, 3.1], 46], to: [[32.0, 7.4, 9.4], [11.0, 3.6, 2.2], 54] } },
      ],
    };
  },
};
