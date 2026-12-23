// 剝皮切塊：爸爸背對鏡頭工作，身體擋住手和刀；鏡頭轉去看孩子，再轉回來時肉塊已經排好、皮也疊好。
import { V, cues, sp, mix, during, reach, gaze, H } from '../kit.js';
import { DOWN, fallen, slack } from './d.js';
import { marks } from './e.js';
const [X, Z] = DOWN, DAD = [X - .05, Z + .66], BOY = [3.20, 4.05], MAT = [X + .02, Z - .50], HIDE = [X + 1.78, Z - .30], TOP = -.012;
/** 肉塊在草蓆上的位置：[東西, 第幾個, x, z, 轉] */
const CUTS = [['ribs', 0, -.93, -.36, 0], ['ribs', 1, -.93, .34, 0], ['leg', 0, -.50, -.32, 0], ['leg', 1, -.25, -.34, .03], ['leg', 2, 0, -.32, -.02], ['leg', 3, .25, -.34, .02], ['loin', 0, .55, -.38, 0], ['loin', 1, .85, -.37, .04],
  ['chunk', 0, -.45, .46, .05], ['chunk', 2, .47, .46, .03], ['fat', 0, .92, .38, 0]], LAST = [-.01, .47];
/** 跪著；sit 0 是跪直，1 是坐在腳跟上 */
export function kneel(pup, sit) { const p = pup.p, k = pup.k; p.kneel = 1; p.crouch = .115 * sit; p.stance = { L: [.03 * k, .26 * k * sit], R: [-.03 * k, .26 * k * sit] }; }
/** 跪下、蹲下、彎腰時把衣服下襬重擺一次：蓋住膝蓋，不讓腿穿出來（late 裡用） */
export function drape(pup, pad = .03, w = 1) {
  const { b, root, p } = pup, k = pup.k, at = (n) => root.worldToLocal(b[n].getWorldPosition(V())), h = at('hips'), pts = ['L', 'R'].flatMap((n) => { const l = at('leg' + n), s = at('shin' + n), f = at('foot' + n); return [s, f, l.clone().lerp(s, .6), s.clone().lerp(f, .5)]; }).map((v) => v.sub(h));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, dx = Math.cos(a), dz = -Math.sin(a); let q = 0; for (const v of pts) { const o = v.x * dx + v.z * dz - .035 * k; if (o > 0) q = Math.max(q, Math.atan2(o, Math.max(.04, -v.y)) + pad); }
    q = Math.min(q, 1.25) + p.lean * dz; const to = b.hips.quaternion.clone().setFromUnitVectors(V(0, -1, 0), V(dx * Math.sin(q), -Math.cos(q), dz * Math.sin(q))); b['sk' + i].quaternion.slerp(to, w);
  }
  root.updateMatrixWorld(true);
}
/** 草蓆、肉塊和疊好的皮。skip：已經拿走的，例如 ['ribs0', 'fat0']。下一段也用這個擺 */
export function spread(W, skip = []) {
  const m = W.prop('mat'); m.position.set(MAT[0], .004, MAT[1]); m.scale.set(1.2, 1, 1.18); const h = W.prop('hide'); h.position.set(HIDE[0], -.01, HIDE[1]); h.rotation.y = .10;
  for (const [n, i, x, z, r] of [...CUTS, ['chunk', 1, ...LAST, -.04]]) if (!skip.includes(n + i)) { const o = W.prop(n, i); o.position.set(MAT[0] + x, TOP, MAT[1] + z); o.rotation.y = r; }
}
export default {
  id: 'f', name: '剝皮切塊', light: 'day', bed: { fire: .06 },
  build(D) {
    const q = cues(D, 1.5); q.say('h1', 1.2); q.wait(3.0, 'away'); q.wait(4.4, 'boy'); q.wait(3.0, 'back'); q.wait(.8); q.say('h2', 3.4); const S = q.S, len = q.t, swap = S.boy[0] + 1.0, put = S.h2[0] + .5; let pull = V(X, .8, Z + .5);
    return { S, stops: q.stops, len, shade: () => [X - .8, Z + .6], sfx: [1.2, 2.9, 4.7, 6.4, 8.1].map((at) => ({ at, n: 'cloth', v: .28 })).concat([{ at: put + 1.55, n: 'pat', v: .35 }]),
      act(t, c, W) {
        const { dad, boy } = W, P = dad.p, B = boy.p; W.show(dad, boy); marks(W); W.world.altar({ fire: .45, smoke: .6 }); const done = this.done = t >= swap; pull = V(X, .8, Z + .5).lerp(V(BOY[0], .7, BOY[1]), sp(S.away[0] + .6, S.boy[0] - .5, t));   // 鏡頭轉過去時，焦點跟著慢慢移

        P.x = DAD[0]; P.z = DAD[1]; P.yaw = Math.PI; P.breath = Math.sin(c * 1.5);
        if (!done) {   // 手在身體前面一推一拉，肩膀跟著動
          fallen(W, c); kneel(dad, 0); const w = Math.sin(t * 2.6), slow = Math.sin(t * .5);
          P.lean = .20 + .03 * w; P.bend = .34 + .05 * w; P.twist = .10 * w + .10 * slow; P.look = [.10 * slow, .30]; P.shift = .015 * slow;
          for (const [n, s, k] of [['R', -1, w], ['L', 1, -.35 * w]]) reach(dad, n, dad.toWorld(V(s * (.16 + .03 * k), .62 + .03 * k, .46 + .07 * k)), { f: [-s * .35, -.35, 1], curl: .75, pole: [s * 1, -.1, -.35] });
        } else {
          spread(W, ['chunk1']);
          // 最後一塊：彎下去放好，坐回來，用手背擦額頭
          kneel(dad, 1); const down = sp(put, put + 1.5, t), up = sp(put + 1.9, put + 3.2, t), low = down * (1 - up), hold = 1 - sp(put + 1.55, put + 2.1, t), wipe = during(put + 3.4, put + 6.2, t, .9, .9);
          P.lean = .08 + .52 * low; P.bend = .10 + .42 * low + .02 * up - .06 * wipe; P.look = [.12 * wipe, .30 + .15 * low - .12 * up - .10 * wipe]; P.tilt = .10 * wipe;
          const o = W.prop('chunk', 1), from = dad.toWorld(V(0, .52, .36)), to = V(MAT[0] + LAST[0], TOP, MAT[1] + LAST[1]), at = from.clone().lerp(to, down); at.y += .10 * Math.sin(down * Math.PI); o.position.copy(at); o.rotation.y = -.04;
          for (const [n, s] of [['L', 1], ['R', -1]]) reach(dad, n, dad.toWorld(V(s * .17, .40, .10)), { f: [-s * .15, -.55, 1], n: [-s * .1, -1, -.4], pole: [s, -.1, -.6], mixK: 1 - hold, curl: .22 });   // 手放在腿上
          if (hold > 0) for (const [n, s] of [['L', -1], ['R', 1]]) reach(dad, n, V(at.x + s * (.225 + .05 * (1 - hold)), at.y + .13 + .10 * (1 - hold), at.z + .05), { f: [-s * -.25, -.55, 1], n: [s, -.2, .1], pole: [-s * .9, -.1, -.5], curl: .4, mixK: 1 });
          if (hold > 0 && hold < 1) for (const [n, s] of [['L', 1], ['R', -1]]) { const h = P.hands[n]; h.at.lerp(dad.toWorld(V(s * .17, .40, .10)), 1 - hold); }
          if (wipe > 0) { const sw = Math.sin((t - put - 3.4) * 2.4) * wipe, rest = P.hands.R.at.clone(); reach(dad, 'R', rest.lerp(dad.toWorld(V(-.155 + .035 * sw, 1.045, .235)), wipe), { f: [mix(.15, .9, wipe), mix(-.55, .14, wipe), mix(1, .1, wipe)], n: [0, mix(-1, .1, wipe), mix(-.4, 1, wipe)], pole: [-1, -.45, .5], curl: .25 }); }
        }
        // 孩子坐在遠一點的地方，把手伸到太陽底下，看地上的影子
        B.x = BOY[0]; B.z = BOY[1]; B.yaw = 2.05; B.breath = Math.sin(c * 1.9 + 1); kneel(boy, 1); B.bend = .16; const wv = Math.sin(t * .9), out = V(.13 + .10 * wv, .47 + .02 * Math.sin(t * 1.7), .33), sh = boy.toWorld(out.clone()); sh.x -= sh.y * .43; sh.z -= sh.y * .5; sh.y = 0;
        B.look = gaze(boy, sh); reach(boy, 'L', boy.toWorld(out), { f: [.12 + .25 * wv, .05, 1], n: [0, -1, 0], pole: [.8, -.6, -.3], curl: .06 }); B.spread.L = 1.6 + .9 * Math.sin(t * 1.4); reach(boy, 'R', boy.toWorld(V(-.10, .235, .12)), { f: [.2, -.55, 1], n: [0, -1, -.3], curl: .25 });
      },
      late(t, c, W) { if (!this.done) slack(W, 1); drape(W.dad); drape(W.boy); },
      shots: [
        { t: [-9, S.away[0]], from: [[X + .15, 1.65, Z + 4.4], [X - .05, .72, Z + .2], 34], to: [[X + .05, 1.55, Z + 4.1], [X - .05, .74, Z + .2], 34], focus: 'dad', tall: { from: [[X + .1, 1.7, Z + 5.0], [X - .05, .8, Z + .2], 46], to: [[X + .05, 1.6, Z + 4.7], [X - .05, .8, Z + .2], 46] } },
        { t: [S.away[0], S.boy[0]], from: [[X + .05, 1.55, Z + 4.1], [X - .05, .74, Z + .2], 34], to: [[X + .35, 1.10, Z + 4.1], [3.12, .50, 3.95], 30], focus: () => pull, tall: { from: [[X + .05, 1.6, Z + 4.7], [X - .05, .8, Z + .2], 46], to: [[X + .3, 1.15, Z + 4.4], [3.2, .58, 4.0], 38] } },
        { t: [S.boy[0], S.boy[1]], from: [[X + .35, 1.10, Z + 4.1], [3.12, .50, 3.95], 30], to: [[X + .05, 1.02, Z + 4.0], [3.12, .47, 3.95], 30], focus: 'boy', tall: { from: [[X + .3, 1.15, Z + 4.4], [3.2, .58, 4.0], 38], to: [[X + .1, 1.08, Z + 4.3], [3.2, .55, 4.0], 38] } },
        { t: [S.back[0], S.back[1]], from: [[X + .05, 1.02, Z + 4.0], [3.12, .47, 3.95], 30], to: [[X - 1.2, 1.85, Z + 3.5], [X + .05, .42, Z - .10], 36], focus: 'dad', tall: { from: [[X + .1, 1.08, Z + 4.3], [3.2, .55, 4.0], 38], to: [[X - 1.4, 2.0, Z + 3.6], [X + .05, .45, Z], 54] } },
        { t: [S.back[1], put + 3.2], from: [[X - 1.9, 1.55, Z - 2.9], [X + .22, .42, Z - .05], 38], to: [[X - 1.5, 1.5, Z - 2.8], [X + .16, .44, Z], 38], focus: 'dad', tall: { from: [[X - 1.3, 1.9, Z - 3.7], [X, .5, Z], 50], to: [[X - 1.0, 1.85, Z - 3.6], [X, .5, Z], 50] } },
        { t: [put + 3.2, 99], from: [[X - 1.6, 1.15, Z - 1.4], [X, .82, Z + .5], 34], to: [[X - 1.5, 1.15, Z - 1.3], [X, .82, Z + .5], 34], focus: 'dad', tall: { from: [[X - 1.6, 1.3, Z - 2.0], [X, .72, Z + .4], 46], to: [[X - 1.5, 1.3, Z - 1.9], [X, .72, Z + .4], 46] } },
      ] };
  },
};
