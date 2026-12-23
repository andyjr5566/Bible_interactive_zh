// 宰牛：爸爸把手收回來，帶孩子走遠一點；念經文的時候鏡頭只看孩子，不看牛。再回來，牛已經側躺。
import * as T from 'three';
import { V, cues, sp, mix, during, nods, route, stroll, pace, gaze, reach } from '../../../film/kit.js';
import { BX, rest, lead, priestWaits } from './b.js';
export const DOWN = [5.30, .98, -Math.PI / 2 - .10];   // 牛側躺的位置，後面幾段照這個擺
const SAFE = [2.05, 3.35], TALK = [2.86, 1.98], DTALK = [3.32, 1.52], SIDE = [4.12, -.72];   // 孩子等的地方、說話時兩人的位置、爸爸站在牛旁邊
const YT = Math.atan2(TALK[0] - DTALK[0], TALK[1] - DTALK[1]);
const kid = route([BX - 2.28, -.60], [2.92, .35], TALK), man = route([BX - 1.28, -.66], [3.50, -.86], [3.18, -.25], [3.30, .75], DTALK), back = route(DTALK, [3.22, .60], [3.20, -.25], [3.52, -.80], SIDE), off = route(TALK, SAFE);
const LEGS = [['FrontLowerLegL', 'IKFrontLegL'], ['FrontLowerLegR', 'IKFrontLegR'], ['BackLowerLegL', 'IKBackLegL'], ['BackLowerLegR', 'IKBackLegR']], M4 = () => new T.Matrix4(), Q4 = () => new T.Quaternion();
const REST = [['FrontShoulderL', -.06, 0], ['BackShoulderL', -.04, 0], ['Neck1', 0, -.08], ['Neck2', 0, -.09], ['Neck3', 0, -.07]];   // [骨頭, 腿往下, 頭往下]
/**
 * 牛側躺，頭貼到地上，腿放鬆。別段要用同一個樣子就呼叫這個。
 * 模型的蹄子是另外的骨頭，不會跟著小腿轉，所以先記下站著時蹄子和小腿的關係，躺下後再接回去；下次 put 時還原。
 */
export function fallen(W, c = 0) {
  const b = W.bull, B = b.b; W.show(b); if (!b.hoof) { const put = b.put.bind(b); b.hoof = LEGS.map(([, n]) => [B[n], B[n].position.clone(), B[n].quaternion.clone(), 0]); b.put = (...a) => { for (const h of b.hoof) if (h[3]) { h[0].position.copy(h[1]); h[0].quaternion.copy(h[2]); h[3] = 0; } put(...a); }; }
  b.put(...DOWN); b.pose(0); const rel = LEGS.map(([a, n]) => M4().copy(B[a].matrixWorld).invert().multiply(B[n].matrixWorld)); b.lie(...DOWN, c);
  const F = V(0, 0, 1).applyQuaternion(b.root.quaternion), S = V(-F.z, 0, F.x);
  for (const [n, g, h] of REST) { const o = B[n], pq = o.parent.getWorldQuaternion(Q4()), q = Q4().setFromAxisAngle(F, g).multiply(Q4().setFromAxisAngle(S, h)); o.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); o.updateMatrixWorld(true); }
  LEGS.forEach(([a, n], i) => { const o = B[n], h = b.hoof[i], s = V(); h[1].copy(o.position); h[2].copy(o.quaternion); h[3] = 1; M4().copy(o.parent.matrixWorld).invert().multiply(B[a].matrixWorld).multiply(rel[i]).decompose(o.position, o.quaternion, s); o.updateMatrixWorld(true); });
}
export function slack(W, side = 0) {   // 繩子沒有人牽：從牛頭垂下來，剩下的躺在地上
  W.rope.mesh.visible = true; const a = W.bull.halter(), y = .013; if (side) return W.rope.set([a, V(a.x - .04, .05, a.z + .10), V(a.x - .12, y, a.z + .24), V(a.x - .30, y, a.z + .34), V(a.x - .36, y, a.z + .50), V(a.x - .22, y, a.z + .62), V(a.x - .04, y, a.z + .60)]);
  W.rope.set(loose(a));
}
const loose = (a) => { const y = .013; return [a, V(a.x - .01, a.y * .62, a.z + .02), V(a.x - .01, a.y * .24, a.z + .03), V(a.x - .05, y, a.z + .07), V(a.x - .20, y, a.z + .20), V(a.x - .12, y, a.z + .38), V(a.x + .08, y, a.z + .40)]; };
const held = (c, a, b) => { const m = a.clone().lerp(b, .5); m.y -= .10 + .02 * Math.sin(c * 1.1); return [a, a.clone().lerp(m, .5).add(V(0, -.03, 0)), m, m.clone().lerp(b, .55).add(V(0, -.02, 0)), b, b.clone().add(V(.02, -.16, .03)), b.clone().add(V(.05, -.42 + .01 * Math.sin(c * 1.7), .02))]; };
export default {
  id: 'd', name: '宰牛', light: 'morning', join: true, bed: { fire: .06, bgm: .14, wind: .30 },
  build(D) {
    const q = cues(D, .7); q.say('d1', .75); q.say('f4', .5); q.wait(5.7, 'go'); q.say('d2', .3); q.wait(2.3, 'hush'); q.say('d3', 4.4); const S = q.S;
    const w0 = 2.0, w1 = S.f4[0] - .25, g0 = S.go[0], g1 = g0 + 5.4, cut = S.d3[0] - .55;
    return { S, stops: q.stops, len: q.t, shade: [3.6, 1],
      sfx: [{ at: w0 + .5, n: 'steps', v: .3 }, { at: S.f4[0] + .15, n: 'pat', v: .25 }, { at: g0 + .9, n: 'steps', v: .3 }, { at: S.hush[0] + .5, n: 'cloth', v: .3 }, { at: S.hush[0] + 1.05, n: 'thud', v: .28 }],
      act(t, c, W) {
        const { dad, boy, bull } = W, D = dad.p, B = boy.p; W.show(dad, boy, bull); W.world.altar({ fire: .7 }); this.t = t;
        // 還沒收手以前，和上一段最後一格一樣
        rest(t, c, W); priestWaits(W, c); const lift = sp(.25, 1.5, t), off0 = sp(.9, 2.0, t);
        if (t < cut) {
          bull.turn = .05 * Math.sin(c * .5) * lift; bull.level(c, 1.185 + .035 * lift + .006 * Math.sin(c * 1.3), 1);
          D.bend = mix(.23, .05, lift); D.lean = .05 * (1 - lift); D.look = [mix(.06, -.55, off0), mix(.52, .30, lift)]; D.hands.L.mix = 1 - sp(1.0, 1.9, t);
          if (off0 < 1) { const head = bull.top(), up = bull.crown(), x = head.x - .055, z = head.z, y0 = Math.max(up(x, z - .10), up(x, z - .02) - .02), y1 = up(x + .01, z + .07), h = .16 * lift, at = V(x, Math.max(y0, y1 - .02) + .025 + h, z - .105 - .06 * lift), f = V(.05, Math.max(-.075, y1 + .014 - at.y + h), .19).normalize(); D.hands.R = { at, f, n: V(0, -1, f.y / f.z).normalize(), pole: dad.vec(V(-.8, -.35, -.5)), mix: 1 - off0 }; D.curl.R = [.26, .20, .22, .28, .25].map((v) => mix(v, .35, off0)); D.spread.R = 1.2 * (1 - off0); }
        }
        // 孩子：先跟著爸爸走開，聽完再自己往後退
        if (t < g0) stroll(B, kid, w0 - .2, w1 - .2, t, { from: .92, to: YT + Math.PI, stride: .40 });
        else { const [d, a] = pace(off.L, g0 + .35, g0 + 3.6, t, 1.0), [x, z] = off.at(d); Object.assign(B, { x, z, yaw: mix(YT + Math.PI, 2.62, sp(g0 + .8, g0 + 3.4, t)) }); B.walk = a > .004 ? { phase: -d / .34, stride: .34, amt: a } : null; }
        // 爸爸：走到孩子旁邊，說完再走回牛那裡
        if (t < cut) { if (t < g0) stroll(D, man, w0, w1 + .15, t, { from: .05, to: YT, stride: .54 }); else stroll(D, back, g0 + 1.3, g1, t, { from: YT, to: .25, stride: .54, turn: 1.0 }); }
        // 說話：彎下來，右手放在孩子肩上
        const near = sp(w1 - .05, w1 + 1.0, t) * (1 - sp(g0 + .1, g0 + 1.2, t)), bow = sp(g0 + 3.9, S.d2[1] + .2, t);
        if (near > 0) { D.bend = mix(D.bend, .12, near); D.lean = .06 * near; D.kneel = near; const sh = boy.toWorld(V(.125, .905, -.01)); reach(dad, 'R', sh, { f: [.10, -.10, 1], n: [.12, -1, -.1], pole: [-.7, -.6, -.2], mixK: sp(w1 + .5, w1 + 1.3, t) * (1 - sp(g0 - .3, g0 + .4, t)), curl: .22 }); }
        const face = boy.toWorld(V(0, 1.0, 0)), gd = gaze(dad, face); const toBoy = sp(w1 - .8, w1 + .2, t) * (1 - sp(g0 + 1.0, g0 + 1.9, t)); if (t > 1.2 && t < cut) D.look = [mix(D.look[0], gd[0], toBoy) * (1 - sp(g0 + 1.3, g0 + 2.1, t)), mix(mix(D.look[1], .05, sp(w0, w0 + .6, t)), mix(gd[1], .02, near), toBoy) + .05 * nods(t, S.f4)];
        const gb = gaze(boy, V(D.x, 1.5 - .36 * near, D.z)), ub = sp(w1 - .6, w1 + .3, t); B.look = [mix(mix(.15, 0, sp(.6, 1.6, t)), gb[0], ub) * (1 - bow), mix(mix(-.15, -.02, sp(.6, 1.6, t)), Math.max(-.42, gb[1]), ub) * (1 - bow) + .10 * during(S.f4[1] - .25, S.f4[1] + .55, t, .35, .4)];
        // 孩子兩手本來放在胸前，走路時放下；退到遠處以後又緊緊握在胸前
        const hug = Math.max(1 - sp(.9, 1.7, t), sp(S.d2[0] + .6, S.d2[0] + 1.9, t)), tight = sp(S.d2[1] - .6, S.d2[1] + 1, t); for (const [n, x] of [['L', .05], ['R', -.05]]) if (hug > 0) { B.hands[n] = { at: boy.toWorld(V(x, .70 + .03 * tight, .175 - .01 * tight)), f: boy.vec(V(-Math.sign(x) * .8, .35, .35)), n: boy.vec(V(-Math.sign(x) * .1, -.2, -1)), pole: boy.vec(V(Math.sign(x), -.7, -.2)), mix: hug }; B.curl[n] = mix(.35, .45 + .2 * tight, hug); }
        const low = sp(S.d2[1] - 1.2, S.d2[1] + .9, t); B.look[1] += .50 * low; B.bend = .02 + .12 * low; B.breath = Math.sin(c * 1.9 + 1) * (1 + .5 * low);
        // 右手到腰間拿刀；拿出來的時候背對鏡頭
        const kn = during(g0 + 1.6, g0 + 3.3, t, .6, .8); if (kn > 0 && t < cut) reach(dad, 'R', dad.toWorld(V(-.10, 1.02, .23)), { f: [.5, -.2, .5], n: [.3, -.1, -1], mixK: kn, curl: .6 }); if (t > g0 + 2.2 && t < cut) D.curl.R = .82; this.knife = t > g0 + 2.45 && t < cut;
        // 牛倒下了：爸爸跪在旁邊，手放在牠的脖子上
        if (t >= cut) { fallen(W, c); Object.assign(D, { x: 4.62, z: -.84, yaw: -.12, kneel: 1, bend: .34 , lean: .10, crouch: 0, look: [-.12, .24], walk: null, breath: Math.sin(c * 1.2) * 1.4 }); D.hands = {}; reach(dad, 'R', V(4.42, .570, -.30), { f: [-.05, -.10, 1], n: [0, -1, -.1], curl: .16 }); reach(dad, 'L', dad.toWorld(V(.17, .60, .30)), { f: [-.3, -.5, 1], n: [-.2, -1, -.3], curl: .3 }); }
      },
      late(t, c, W) {
        const { dad, bull } = W; if (t < cut) { const k = sp(1.05, 2.0, t), a = bull.halter(); if (k >= 1) slack(W); else { W.rope.mesh.visible = true; const h = held(c, a, dad.at('handL', V(.035, -.06, .01))), l = loose(a); W.rope.set(h.map((p, i) => p.lerp(l[i], k))); } } else slack(W, 1);
        if (this.knife) { const k = W.prop('knife'); k.position.copy(dad.at('handR', V(-.035, -.075, .02))); k.rotation.set(.75, dad.p.yaw, 0, 'YXZ'); }
      },
      shots: [
        { t: [-9, S.f4[0] - .35], from: [[1.9, 1.45, 4.7], [3.75, 1.0, -.2], 32], to: [[1.8, 1.40, 5.7], [3.25, .92, .35], 34], focus: 'dad', tall: { from: [[2.2, 1.45, 5.6], [3.75, .95, -.2], 44], to: [[2.2, 1.40, 6.0], [3.15, .95, .5], 44] } },
        { t: [S.f4[0] - .35, g0 + .5], from: [[4.75, 1.15, 3.35], [3.10, 1.03, 1.72], 36], to: [[4.62, 1.13, 3.25], [3.10, 1.0, 1.72], 36], focus: 'boy', tall: { from: [[4.95, 1.2, 3.95], [3.12, .98, 1.75], 44], to: [[4.85, 1.18, 3.85], [3.12, .96, 1.75], 44] } },
        { t: [g0 + .5, S.d2[0] - .3], from: [[4.3, 1.65, 6.7], [3.1, .85, 1.0], 36], to: [[4.2, 1.6, 6.9], [3.1, .88, 1.0], 36], focus: 'dad', tall: { from: [[3.4, 1.8, 8.8], [2.75, .95, 0], 47], to: [[3.3, 1.75, 9.1], [2.70, .98, 0], 47] } },
        { t: [S.d2[0] - .3, S.d2[1] + .3], from: [[3.9, 1.05, 4.55], [1.9, .95, 3.2], 34], to: [[3.7, 1.05, 4.45], [1.9, .92, 3.2], 34], focus: 'boy', tall: { from: [[4.1, 1.1, 4.9], [1.95, .95, 3.3], 44], to: [[3.95, 1.1, 4.8], [1.95, .92, 3.3], 44] } },
        { t: [S.d2[1] + .3, cut], from: [[2.9, .85, 1.85], [2.05, .78, 3.3], 34], to: [[2.85, .85, 1.95], [2.05, .74, 3.3], 34], focus: 'boy', tall: { from: [[2.95, .9, 1.55], [2.05, .76, 3.3], 42], to: [[2.9, .9, 1.65], [2.05, .72, 3.3], 42] } },
        { t: [cut, 99], from: [[3.1, 1.05, 3.5], [4.65, .62, -.1], 34], to: [[2.9, 1.10, 3.9], [4.65, .64, -.1], 34], focus: 'dad', tall: { from: [[3.0, 1.25, 4.4], [4.60, .66, -.2], 46], to: [[2.9, 1.30, 4.8], [4.60, .68, -.2], 46] } },
      ] };
  },
};
