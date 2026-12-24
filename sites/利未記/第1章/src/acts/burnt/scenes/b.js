// 進院子：從東邊的門進來，看見壇、洗濯盆、會幕。停下來讓讀者點看三樣東西。最後的位置就是下一段的開頭。
import { V, cues, sp, mix, route, stroll, graze } from '../../../film/kit.js';
export const BX = 5.35;   // 牛最後站的地方
/** 停好以後三個角色的樣子，下一段接著用 */
export function rest(t, c, W, { turn = 1 } = {}) {
  const { dad, boy, bull } = W; bull.put(BX, .02, -Math.PI / 2); bull.turn = .05 * Math.sin(c * .5) * turn; const D = dad.p, B = boy.p;
  Object.assign(D, { x: BX - 1.28, z: -.66, yaw: .05, breath: Math.sin(c * 1.5), bend: .05 }); D.look = [0, .12]; Object.assign(B, { x: BX - 2.28, z: -.60, yaw: .92, breath: Math.sin(c * 1.9 + 1), tilt: .05, bend: .02 }); B.look = [-.05, -.05]; lead(W, 1);
}
/** 左手牽著繩子；k 0 是走路時，1 是停下來 */
export function lead(W, k) { const d = W.dad; d.p.hands.L = { at: d.toWorld(V(.20, 1.0, .05)).lerp(d.toWorld(V(.24, 1.02, .20)), k), f: d.vec(V(-.25, -.25, 1)), n: d.vec(V(-1, -.1, -.2)), pole: d.vec(V(.7, -.5, -.8)) }; d.p.curl.L = [.80, .82, .84, .86, .75]; }
/** 祭司在壇的另一邊等著，兩手放在前面 */
export function priestWaits(W, c, x = -.35, z = -1.95, yaw = 1.15) { const P = W.priest; W.show(P); Object.assign(P.p, { x, z, yaw, breath: Math.sin(c * 1.4 + 2), tilt: .01 * Math.sin(c * .5) }); P.p.look = [.02 * Math.sin(c * .4), .05]; for (const [n, s] of [['L', .06], ['R', -.06]]) { P.p.hands[n] = { at: P.toWorld(V(s, 1.045 + (s > 0 ? .02 : 0), .20)), f: P.vec(V(-Math.sign(s), .15, .25)), n: P.vec(V(0, 0, -1)), pole: P.vec(V(Math.sign(s), -.8, -.2)) }; P.p.curl[n] = .28; } }
export default {
  id: 'b', name: '會幕門口', light: 'morning', bed: { fire: .08 },
  build(D) {
    const q = cues(D, 1.6), arrive = 9.4; q.say('n1', .3); q.wait(Math.max(0, arrive + .9 - q.t)); q.stop({ id: 'look', kind: 'look', g: 'g0', text: '點一下亮圈，看看這裡有什麼', spots: [
      { line: 'oa', label: '祭壇', at: [0, 1.25, 0], view: { at: [[2.6, 1.9, 4.0], [0, .85, 0], 38], tall: [[3.6, 2.0, 4.0], [0, .9, 0], 50] } },
      { line: 'ol', label: '洗濯盆', at: [-7.2, .95, 0], view: { at: [[-4.6, 1.5, 2.4], [-7.2, .75, 0], 34], tall: [[-4.6, 1.5, 2.8], [-7.2, .8, 0], 42] } },
      { line: 'ot', label: '會幕', dx: 34, at: [-14.4, 3.2, 0], view: { at: [[-4.8, 1.6, 4.4], [-15, 2.7, -.2], 40], tall: [[-5.4, 1.6, 4.0], [-15, 3.0, -.2], 52] } }] }); q.wait(.5); const S = q.S, len = q.t;
    const cow = route([13.6, .35], [11, .15], [8, .02], [BX, .02]), man = route([12.2, -.35], [9.6, -.55], [7, -.66], [BX - 1.28, -.66]), kid = route([11.2, -.25], [8.6, -.45], [6, -.6], [BX - 2.28, -.60]);
    return { S, stops: q.stops, len, shade: [5.5, 0],
      act(t, c, W) {
        const { dad, boy, bull } = W; W.show(dad, boy, bull); rest(t, c, W, { turn: 0 }); priestWaits(W, c);
        graze(bull, cow, -.6, arrive, t); bull.level(c, mix(1.27, 1.22, sp(arrive - .5, arrive + .6, t)) + .006 * Math.sin(c * 1.3), 1);
        stroll(dad.p, man, -.6, arrive - .1, t, { to: .05 }); stroll(boy.p, kid, -.7, arrive + .3, t, { to: .92, stride: .40 }); lead(W, sp(arrive - .8, arrive + .3, t));
        dad.p.look = [0, .05]; boy.p.look = [.25 * Math.sin(c * .5) * (1 - sp(arrive - 1, arrive, t)) - .05, -.10]; W.world.altar({ fire: .7 });
      },
      late(t, c, W) { W.lead(c); },
      shots: [
        { t: [-9, 5.2], from: [[17.6, 3.7, 4.6], [3, .9, -.4], 40], to: [[14.6, 2.7, 4.6], [1.0, 1.0, -.5], 40], focus: 'dad', tall: { from: [[17.4, 3.6, 3.6], [4, 1.2, -1.3], 52], to: [[14.6, 2.8, 4.2], [2.6, 1.2, -1.9], 54] } },
        { t: [5.2, 99], from: [[9.2, 1.6, -5.6], [1.6, 1.3, .3], 42], to: [[7.8, 1.75, -5.6], [-.4, 1.4, .6], 46], end: S.look[0], focus: 'dad', tall: { from: [[10.6, 1.9, -5.6], [4.4, 1.2, .3], 58], to: [[9.2, 2.2, -3.6], [-1.6, 1.4, .3], 58] } },
      ] };
  },
};
