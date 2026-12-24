import { V, cues, sp } from '../../../film/kit.js';
import { people, priests, walkTo, bless, offering, shot, EAST, WEST } from '../stage.js';

export default {
  id: 'c', name: '舉手', light: 'day', bed: { wind: 0, fire: .1 },
  build(D) {
    const q = cues(D, 1.3); q.say('v2', 2); q.wait(2.3); q.say('n4', 6.0); q.say('b1', 1.2); q.say('f2', 2);
    const S = q.S, len = q.t, go = S.v2[1] + 2, door = S.n4[1] + 1.8, shut = door + 3, cut = S.b1[0] - .6;
    return {
      S, len, stops: q.stops, shade: [-5, 0], sfx: [{ at: go + .4, n: 'steps', v: .25 }, { at: door, n: 'cloth', v: .25 }],
      act(t, c, W) {
        const wind = 1 - sp(door, cut + 2, t);
        W.glory({ drop: .9, thick: 1, light: .05, fire: 0, spread: 0 });
        W.world.altar({ fire: .65, smoke: .65, up: 1 - wind }); offering(W);
        W.eighthCurtain(sp(door - .8, door + .25, t) * (1 - sp(shut - .7, shut, t)), wind, c);
        people(W, c, { target: t < go ? V(0, 1.6, 2) : V(-14.8, 2, 0), wind });
        priests(W, c, V(0, .83, 2.0), V(2.95, 0, .8), EAST, [[2.5, -2.1], [3.5, -1.3], [3.4, -2.7], [4.4, -2.0]]);
        const A = W.aaron, M = W.moses;
        bless(A, sp(.2, 1.3, t) * (1 - sp(go - .6, go + .5, t)), c);
        if (t >= go) {
          // 分兩個鏡頭走：先下壇，下一個鏡頭已經快到門口
          if (t < door - 1.6) {
            walkTo(A.p, [[0, 2], [0, 3.3], [-2.2, 3.2], [-3.9, 2.4]], (t - go) / (door - 1.6 - go), EAST, WEST);
            A.p.y = Math.abs(A.p.x) < .65 ? Math.max(0, 1.35 * (3.2 - A.p.z) / 1.96) : 0;
            walkTo(M.p, [[2.95, .8], [2.6, -1.4], [.6, -2.4], [-1.6, -2.3]], (t - go) / (door - 1.6 - go), WEST, WEST);
          } else {
            walkTo(A.p, [[-9.6, .8], [-13, .45], [-15.5, .4]], (t - door + 1.6) / (shut - .3 - door + 1.6), WEST, WEST);
            walkTo(M.p, [[-9.9, -.75], [-13.2, -.5], [-15.5, -.45]], (t - door + 1.6) / (shut - .1 - door + 1.6), WEST, WEST);
          }
          if (A.p.x < -15.1) A.root.visible = false;
          if (M.p.x < -15.1) M.root.visible = false;
        }
      },
      shots: [
        shot(0, go, [[3.8, 1.15, 4.1], [-.25, 1.64, 2.1], 36], [[3.6, 1.1, 4], [-.25, 1.64, 2.1], 36], [[4.15, 1.15, 4.1], [0, 1.65, 2], 42]),
        shot(go, door - 1.6, [[7, 4.3, 6.7], [-1.5, 1, 1.2], 46], [[5.6, 3.9, 6.2], [-4, 1, 1], 45], [[7.5, 5.6, 7.8], [-1, 1, 1], 55], [[6, 5.2, 7.2], [-3.5, 1, 1], 55]),
        shot(door - 1.6, cut, [[-7.4, 2.5, 2.7], [-14.6, 1.5, 0], 40], [[-8.6, 2.3, 2.1], [-14.6, 1.5, 0], 39], [[-4.6, 3.3, 2.8], [-14.6, 1.6, 0], 50], [[-6, 3, 2.4], [-14.6, 1.6, 0], 50]),
        shot(cut, len, [[-1.4, 2.75, 8.2], [-14.8, 1.8, 0], 36], [[-1.9, 2.7, 7.9], [-14.8, 1.85, 0], 35], [[.5, 3.5, 7.5], [-14.8, 1.9, 0], 48]),
      ],
    };
  },
};
