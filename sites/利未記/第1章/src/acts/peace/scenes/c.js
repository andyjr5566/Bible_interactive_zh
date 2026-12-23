// 一樣的地方：爸爸按手；羊頭低下去，祭司用銅盆接著（不拍刀）；祭司把血灑在壇的東面；最後壇前的木板。
import * as T from 'three';
import { V, cues, sp, lin, mix, clamp, nods, route, stroll, gaze, rnd, H } from '../../../film/kit.js';
import { hand } from '../../grain/scenes/a.js';
import { marks } from '../../burnt/scenes/e.js';
import { board, onBoard, basinHold, folded, alive, faceTo, BOARD } from '../stage-cd.js';

const EWE = [4.6, 1.0], EAST = [2.14, -.14];
const walk = route([2.30, 1.35], [2.38, .70], EAST);
export default {
  id: 'c', name: '一樣的地方', light: 'day', bed: { fire: .10, bgm: .18, wind: .26 },
  build(D) {
    const q = cues(D, .8); q.say('n2', 4.6); q.say('n3', 3.2); const S = q.S, len = q.t;
    const cut2 = 3.2, cut3 = 6.6, cut4 = S.n3[0] - .5, T1 = 9.1;
    let part = 1;
    return {
      S, stops: q.stops, len, shade: () => (part < 3 ? [4.2, 1.0] : part < 4 ? [1.9, .4] : [3.4, .4]),
      sfx: [{ at: .5, n: 'pat', v: .2 }, { at: cut2 + .6, n: 'cloth', v: .22 }, { at: T1 + .12, n: 'splash', v: .38 }],
      act(t, c, W) {
        const { dad, boy, priest: P, ewe } = W; part = t < cut2 ? 1 : t < cut3 ? 2 : t < cut4 ? 3 : 4;
        W.world.altar({ fire: .7 }); W.show(dad, boy, P);
        const A = dad.p, B = boy.p;
        if (part < 3) {
          W.show(ewe); ewe.put(...EWE, -H); ewe.turn = .02 * Math.sin(c * .6); const down = sp(cut2 + .35, cut2 + 2.2, t); ewe.nod = .03 * Math.sin(c * .9) * (1 - down) + 2.1 * down; ewe.pose(c);
          // 爸爸站在羊的南邊，右手按在頭上；羊低頭以前先把手收回來
          const off = sp(cut2 - .1, cut2 + .5, t), top = V(4.13, ewe.top().y, 1.0);
          if (part === 1) { const u = ewe.top(); top.set(u.x, u.y, u.z); }
          else { top.set(4.12, .93, 1.0); }
          const back = sp(cut2 + .2, cut2 + 1.4, t);
          Object.assign(A, { x: 3.98, z: 1.50 + .30 * back, walk: back > 0 && back < 1 ? { phase: back * 1.2, stride: .34, amt: Math.sin(back * Math.PI) } : null, yaw: Math.PI + .08, bend: mix(.30, .05, off), lean: mix(.10, 0, off), look: [mix(.05, 0, off), mix(.45, .40, off)] }); alive(dad, c);
          const press = .006 * Math.sin(c * 1.6);
          if (off < 1) hand(dad, 'R', top.clone().add(V(.0, .004 + press + .22 * off, .02 + .14 * off)), V(.12, -.10, -1), V(0, -1, .05), .18, 1 - off);
          Object.assign(B, { x: 5.45, z: 2.0, yaw: faceTo(5.45, 2.0, 4.2, 1.0), look: [0, .15] }); alive(boy, c, 1);
          // 祭司在羊頭的北邊，跪著，銅盆端在低處
          const kn = sp(cut2 - .2, cut2 + 1.2, t);
          // 他先捧著盆子站在一旁等；爸爸收手以後，上前一步跪下
          const near = sp(cut2 - .1, cut2 + 1.2, t);
          Object.assign(P.p, { x: mix(3.55, 3.82, near), z: mix(.05, .40, near), yaw: .38, walk: near > 0 && near < 1 ? { phase: near * 1.5, stride: .34, amt: Math.sin(near * Math.PI) } : null, kneel: kn, bend: .06 + .36 * kn, lean: .22 * kn, look: [0, .30 + .15 * kn] }); alive(P, c, 2);
          basinHold(W, P, P.toWorld(V(0, mix(.98, .38, kn), .36)), { level: .8 });
        } else if (part === 3) {
          // 祭司走到壇的東面，往壇的側面潑
          const up = sp(T1 - 1.5, T1 - .8, t), wind = sp(T1 - .75, T1 - .25, t), go = sp(T1 - .22, T1 + .16, t), back = sp(T1 + .8, T1 + 1.9, t);
          const u = up * (1 - back), w = wind * (1 - go), s = go * (1 - back);
          stroll(P.p, walk, cut3 - 1.0, T1 - .9, t, { from: -2.9, to: -H + .34, stride: .46 });
          Object.assign(P.p, { bend: .04 - .03 * w + .15 * s, lean: .05 * s, look: [0, .22 - .10 * u + .02 * s] }); P.p.breath = Math.sin(c * 1.4);
          basinHold(W, P, P.toWorld(V(0, .98 + .09 * u - .05 * w + .09 * s + .004 * Math.sin(c * 1.6), .335 - .06 * w + .17 * s)), { tilt: -.14 * w + .98 * s, level: 1 - .6 * sp(T1 - .1, T1 + .3, t) });
          marks(W, [lin(T1 + .34, T1 + 2.8, t) ** .7 * .9, 0, 0]);
          if (t > T1 - .02 && t < T1 + .85) {
            const from = P.toWorld(V(0, 1.24, .68)), mu = W.fx.drops.mesh.material.uniforms; mu.lit.value.set('#40110b'); mu.col.value.set('#230604');
            W.spray('drops', (n) => { const r = rnd(n, 3), s = (t - T1 - .04 - .30 * rnd(n, 7)) / (.36 + .10 * r), g = clamp(s); if (s <= 0 || s >= 1) return [0, -9, 0, 0, 0, 0]; const w = (rnd(n, 11) - .5) * .92, y = 1.06 + .20 * (rnd(n, 13) - .5), z = from.clone().add(P.vec(V(1, 0, 0)).multiplyScalar(w * .22)).lerp(V(1.129, y, .34 - w), g); z.y += .55 * g * (1 - g); return [z.x, z.y, z.z, .012 + .020 * r, .9, n]; }, t);
          }
          Object.assign(A, { x: 4.7, z: 2.6, yaw: faceTo(4.7, 2.6, 1.2, .3), look: [0, .08] }); alive(dad, c);
          Object.assign(B, { x: 5.3, z: 2.35, yaw: faceTo(5.3, 2.35, 1.2, .3), look: [0, .05] }); alive(boy, c, 1);
        } else {
          // 木板：祭司在北邊，爸爸在南邊
          marks(W, [.9, 0, 0]); board(W); for (let i = 0; i < 3; i++) onBoard(W, i);
          const talk = sp(S.n3[0], S.n3[0] + .9, t), down = sp(S.n3[1] - .8, S.n3[1] + .5, t);
          Object.assign(P.p, { x: BOARD.x, z: -.50, yaw: .04, bend: .05 + .07 * down, look: [mix(.10, 0, down), mix(.22, .52, down) + .04 * Math.sin(c * .8) * (1 - down)] }); alive(P, c, 2); folded(P, 1.02, .19);
          Object.assign(A, { x: BOARD.x, z: 1.30, yaw: Math.PI - .04, bend: .03 + .08 * down, look: [mix(-.12, 0, down), mix(.14, .52, down) + .05 * nods(t, [S.n3[0] + 1.6, S.n3[0] + 2.6])] }); alive(dad, c); folded(dad, .98, .20, talk);
          Object.assign(B, { x: 4.6, z: 3.45, yaw: faceTo(4.6, 3.45, 3.4, .4) }); B.look = [0, .25 + .2 * down]; alive(boy, c, 1); folded(boy, .69, .17);
        }
      },
      shots: [
        { t: [0, cut2], from: [[1.25, 2.0, 3.45], [4.05, .92, .95], 38], to: [[1.45, 1.95, 3.30], [4.08, .92, .95], 37], focus: [4.1, .92, 1.0], ap: .5, tall: { from: [[.75, 2.05, 1.38], [4.30, .90, 1.38], 42], to: [[.95, 1.98, 1.38], [4.32, .90, 1.38], 41] } },
        { t: [cut2, cut3], from: [[2.00, 1.45, 2.15], [4.08, .82, .95], 34], to: [[2.35, 1.30, 2.05], [3.92, .48, .76], 31], focus: [4.0, .55, .8], ap: .7, tall: { from: [[1.75, 1.60, 2.70], [4.05, .80, .95], 42], to: [[2.15, 1.45, 2.45], [3.94, .52, .80], 40] } },
        { t: [cut3, cut4], from: [[4.25, 2.10, 2.35], [1.40, 1.0, .20], 32], to: [[4.00, 2.00, 2.20], [1.28, 1.0, .18], 32], focus: 'priest', tall: { from: [[4.9, 2.4, 2.95], [1.55, .95, .15], 43], to: [[4.65, 2.3, 2.75], [1.40, .95, .12], 43] } },
        { t: [cut4, S.n3[1]], from: [[6.95, 3.05, .62], [3.20, .68, .40], 35], to: [[6.85, 3.0, .60], [3.20, .66, .40], 35], focus: [3.4, 1.0, .4], ap: .4, tall: { from: [[10.6, 4.2, .9], [3.20, .50, .40], 46], to: [[10.3, 4.1, .85], [3.20, .48, .40], 46] } },
        { t: [S.n3[1], len], from: [[6.85, 3.0, .60], [3.20, .66, .40], 35], to: [[4.55, 1.45, .55], [3.38, .06, .40], 32], focus: [3.4, .08, .4], ap: .5, tall: { from: [[10.3, 4.1, .85], [3.20, .48, .40], 46], to: [[4.95, 2.05, .55], [3.40, .0, .40], 42] } },
      ],
    };
  },
};
