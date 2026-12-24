// 搬到營外：院子東門四個人抬出去；營外灰堆旁燒起來；父子在營邊看煙。
import { V, cues, sp, lin, mix, route, stroll, gaze, nods, H, rnd } from '../../../film/kit.js';
import { stand, localHand, setProp, shot } from '../stage.js';
import { bonfire } from '../stage-ef.js';

const Z = 1.125, BY = .83;                    // 走兩根門柱中間；木架的高度
const offsets = [[-1.30, -.76], [-1.30, .76], [1.30, -.76], [1.30, .76]];
const fire = V(60, 0, -30);
const DAD = [55.2, -26.4], BOY = [55.75, -26.1];
const SMOKE = V(59.2, 3.2, -30);

export default {
  id: 'e', name: '搬到營外', light: 'day', bed: { wind: .25, bgm: .12, fire: .12 },
  build(D) {
    const q = cues(D, 1); q.say('n5', 3.5); q.say('v4', 2); q.say('b3', .8); q.say('f3', 2.7);
    const S = q.S, len = q.t, cut = S.v4[0] - .4, close = S.b3[0] - .4;
    const tracks = offsets.map(([x, z]) => route([14.5 + x, Z + z], [20.8 + x, Z + z]));
    return {
      S, stops: q.stops, len, lightAt: (t) => (t < cut ? 'day' : 'dusk'), shade: () => [55, -27],
      sfx: [{ at: .6, n: 'steps', v: .24 }, { at: 3.6, n: 'steps', v: .2 }, { at: cut + .4, n: 'flare', v: .3 }],
      act(t, c, W) {
        if (t < cut) {
          W.world.hide('gate');               // 院門的簾子收起來，才抬得出去
          W.show(...W.bearers);
          W.bearers.forEach((P, i) => {
            stroll(P.p, tracks[i], -.6, cut + .7, t, { stride: .56, from: H, to: H });
            const n = offsets[i][1] > 0 ? 'L' : 'R', s = n === 'L' ? 1 : -1;
            localHand(P, n, s * .29, BY + .02, .03, [0, -.1, 1], [-s * .7, .7, 0], .85);
            P.p.look = [.07 * Math.sin(c * .7 + i * 2), .04 + .03 * Math.sin(c * .5 + i)];
            P.p.lean = .03; P.p.roll = -s * .03;
          });
          const x = W.bearers[0].p.x - offsets[0][0], ph = W.bearers[0].p.walk?.phase ?? 0;
          const bier = setProp(W, 'bier', V(x, BY + .01 * Math.abs(Math.sin(ph * Math.PI)), Z)); W.part(bier, 'bier_m').visible = true;
        } else {
          setProp(W, 'pyre', fire);
          const amt = sp(cut - .5, cut + 2.4, t);
          bonfire(W, fire, .35 + .65 * amt);
          const covered = W.prop('bier'); covered.position.set(fire.x, .80 - .08 * sp(cut + 3, len, t), fire.z); covered.scale.set(1, 1 - .14 * sp(cut + 3, len, t), 1); W.part(covered, 'bier_m').visible = false;
          const { dad, boy } = W; if (t >= close) W.show(dad, boy);
          stand(dad, ...DAD, 1.78, c); stand(boy, ...BOY, 1.25, c, 1);
          // 爸爸看著煙回答；孩子抬頭問爸爸，聽完再看過去
          dad.p.look = gaze(dad, SMOKE); dad.p.look[1] = -.10 + .06 * nods(t, S.f3);
          const ask = sp(S.b3[0] - .2, S.b3[0] + .5, t) * (1 - sp(S.f3[0] + 1.1, S.f3[0] + 2.0, t));
          const up = gaze(boy, V(DAD[0], 1.75, DAD[1])), away = gaze(boy, SMOKE);
          boy.p.look = [mix(away[0], up[0], ask), mix(-.22, up[1], ask) + .06 * nods(t, S.b3)];
          for (let i = 0; i < 18; i++) {
            const a = [2, 36, 51, 66, 80, 94][i % 6] * Math.PI / 180, r = 27 + 9 * Math.floor(i / 6) + 3 * rnd(i, 1);
            const o = setProp(W, 'home', V(66 - r * Math.cos(a), 0, -35 + r * Math.sin(a)), i); o.rotation.y = -a + .5 * Math.sin(i);
          }
          W.spray('steam', (i) => { const u = (c * .085 + rnd(i, 2)) % 1; return [60 - 2.6 * u * u + .35 * Math.sin(i + c * .3) * u, 1.3 + 6.5 * u, -30 + .3 * Math.sin(i * 2) * (.3 + u), .28 + u * .95, .75 * Math.min(1, u * 7) * (1 - u) * amt, i]; }, t);
        }
      },
      shots: [
        shot(0, cut, [[22.6, 3.1, 7.1], [15.7, .95, .95], 30], [[27.2, 3.1, 7.1], [20.1, .95, .95], 30], [[24.8, 3.5, 5.0], [15.5, .9, 1.1], 43], [[29.6, 3.5, 5.0], [20.1, .9, 1.1], 43]),
        shot(cut, close, [[66.6, 3.3, -35.8], [61.6, 1.5, -28.8], 42], [[65.9, 3.0, -34.8], [61.3, 1.45, -28.7], 41], [[67, 3.6, -36.5], [60, 1.9, -30], 50], [[66.2, 3.3, -35.4], [60, 1.9, -30], 50]),
        shot(close, len, [[58.0, 1.72, -21.2], [57.45, 1.16, -27.15], 32.5], [[57.85, 1.69, -21.7], [57.38, 1.16, -27.15], 32], [[56.2, 2.1, -17.0], [57.1, 1.15, -26], 49], [[56.25, 2.08, -17.4], [57.1, 1.15, -26], 48]),
      ],
    };
  },
};
