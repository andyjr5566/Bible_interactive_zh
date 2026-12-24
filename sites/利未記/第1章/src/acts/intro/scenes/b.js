import { V, cues, sp, mix, during } from '../../../film/kit.js';
import { camp, shot, local, YAW, person, look, low, lap, CLOUD } from '../stage.js';

// 和「給祭司的條例」同一個帳棚口：兩人坐著看會幕那邊
const BOY = local(-1.26, 0, 2.74), DAD = local(-.52, 0, 2.52), FIRE = V(-10, 4, 0);
export default {
  id: 'b', name: '晚上', light: 'night', bed: { wind: .16, fire: .16, bgm: .22 },
  build(D) {
    let shade = [-6, 0];
    const q = cues(D, 1.4); q.say('n2', .4); q.wait(2.2, 'hold'); q.say('b2', 1.0); q.say('f2', 2.2);
    const S = q.S, len = q.t, cut = S.b2[0] - .9;
    return {
      S, len, stops: q.stops, shade: () => shade,
      act(t, c, W) {
        camp(W);
        shade = t < cut ? [-6, 0] : [28, -3];
        W.glory({ drop: 1, thick: 1, light: .10, fire: 1 });
        if (t < cut) { W.introShadow(48); return; }
        W.introShadow(8);
        const { dad, boy } = W; W.show(dad, boy);
        person(dad, DAD, YAW - .62, c); person(boy, BOY, YAW - .72, c, 2);
        low(dad, 1); low(boy, .9, .06);
        lap(dad, .37, .22, .12, 1, c); lap(boy, .27, .19, .085, 1, c);
        const ask = during(S.b2[0] - .2, S.f2[0] - .1, t, .7, .7), answer = during(S.f2[0] - .4, S.f2[1] + .9, t, .9, .9);
        look(boy, FIRE.clone().lerp(DAD.clone().setY(1.25), Math.max(ask, answer)), t, S.b2);
        look(dad, FIRE.clone().lerp(BOY.clone().setY(.95), during(S.b2[0] + .3, S.f2[1] + .5, t, .9, .9)), t, S.f2);
        dad.p.look[1] = Math.min(.3, Math.max(-.25, dad.p.look[1])); boy.p.look[1] = Math.max(-.3, boy.p.look[1]);
        W.introLamp(local(-.72, .03, 3.22), 1.2, c);
        const flick = 1 + .10 * Math.sin(c * .83) + .06 * Math.sin(c * 2.17 + 1.3);
        W.introFace(local(-2.2, 1.5, 3.9), 3.0 * flick, '#ffe0c4');
      },
      shots: [
        shot(0, cut,
          [V(28, 16.5, 35), V(23, 14, 30), CLOUD, .22, .04, 36],
          [V(34, 21, 30), V(29, 18, 26), CLOUD, 0, .30, 54], { ap: .3, lin: true }),
        shot(cut, len,
          [local(-2.49, 1.22, 5.56), local(-2.29, 1.16, 5.18), local(-.9, .88, 2.62), .05, .14, 33],
          [local(-2.6, 1.45, 6.4), local(-2.4, 1.38, 6.0), local(-.9, .84, 2.62), 0, .02, 37]),
      ],
    };
  },
};
