// a 那天我也在：現在。父子坐在院門外，一位祭司從他們和門簾中間走過去；鏡頭越過簾子推向會幕，畫面淡到亮。
import { V, cues, sp, lin, route, stroll, during } from '../../../film/kit.js';
import { person, look, low, shot, WEST } from '../stage.js';
import { lay } from '../../peace/stage-ab.js';

// 院門在 x=14.4；父子坐在外面，臉半朝著鏡頭，祭司走在他們和門簾中間
const DAD = V(17.7, 0, -.08), BOY = V(17.66, 0, .8), DYAW = -.2, BYAW = Math.PI + .2;
const PATH = route([15.75, -2.3], [15.75, 5.6]);
/** 坐正，手心貼在大腿上；up 0～1 右手抬起來一點（說話） */
function sit(P, t, up = 0) {
  low(P, 1); P.p.lean = -.12; P.p.bend = -.07; P.p.shift = 0;
  const k = P.k;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const u = n === 'R' ? up : 0;
    const at = P.toWorld(V(s * (.135 + .04 * u), (.262 + .24 * u + .012 * u * Math.sin(t * 3.1)) , .022 + .19 * u).multiplyScalar(k));
    lay(P, n, at, P.vec(V(-s * .1, -.55 + .7 * u, .85)).toArray(), P.vec(V(-s * .25 * u, -.8 + .1 * u, -.6 + .9 * u)).toArray(), .16 + .1 * u, 1);
  }
}
export default {
  id: 'a', name: '那天我也在', light: 'day', bed: { wind: .2, fire: .04 },
  build(D) {
    const q = cues(D, 3.1); q.say('b1', .9); q.say('f1', .3); q.wait(3.6, 'push');
    const S = q.S, len = q.t, close = 3.0, push = S.f1[1] - 1.4;
    return {
      S, len, stops: q.stops, shade: [16.5, .5],
      act(t, c, W) {
        const { dad, boy, priest } = W; W.show(dad, boy, priest);
        W.world.hide('ropes'); W.manualFire(.7, .5);
        person(priest, V(), 0, c, 2); stroll(priest.p, PATH, .2, 11.5, t, { stride: .46 });
        const eye = V(priest.p.x, 1.45, priest.p.z);
        person(dad, DAD, DYAW, c, 1); person(boy, BOY, BYAW, c, 3); 
        const ask = during(S.b1[0] - .2, S.f1[0] + .8, t, .5, .6), down = during(S.f1[0] - .1, S.f1[0] + 2.6, t, .6, .8), far = sp(S.f1[0] + 2.2, S.f1[0] + 3.2, t);
        look(boy, eye.clone().lerp(DAD.clone().setY(1.2), Math.max(ask, sp(S.f1[0], S.f1[0] + .6, t))), c, S.b1);
        look(dad, eye.clone().lerp(BOY.clone().setY(.85), down).lerp(V(-14.8, 2.4, 0), far), c, S.f1);
        sit(dad, c, during(S.f1[0] + .25, S.f1[0] + 2.7, t, .7, .9)); sit(boy, c);
        dad.p.look[0] = Math.max(-.6, Math.min(.6, dad.p.look[0])); dad.p.look[1] = Math.max(-.1, Math.min(.12, dad.p.look[1]));
        boy.p.tilt = .08 * ask;
        W.ordFlash(sp(len - 1.9, len - .05, t));
      },
      shots: [
        shot(0, close, [[22.6, 1.55, .8], [15.5, .84, .36], 32], [[22.4, 1.52, .75], [15.5, .84, .36], 32], [[22.15, 1.6, .55], [15.5, .82, .36], 46], [[22.0, 1.58, .55], [15.5, .82, .36], 46]),
        shot(close, push, [[20.75, 1.12, .6], [17.6, .64, .36], 25], [[20.55, 1.1, .6], [17.6, .64, .36], 25], [[21.95, 1.25, .5], [17.3, .66, .36], 40], [[21.75, 1.23, .5], [17.3, .66, .36], 40]),
        shot(push, len, [[21.2, 2.3, .6], [-15, 2.2, 0], 40], [[4.0, 3.5, 1.2], [-15, 1.9, 0], 31], [[21.6, 2.4, .5], [-15, 2.0, 0], 46], [[4.0, 3.6, 1.0], [-15, 1.8, 0], 40]),
      ],
    };
  },
};
