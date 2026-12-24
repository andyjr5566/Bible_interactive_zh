import { V, cues, sp, mix, during } from '../../../film/kit.js';
import { camp, shot, person, look, hand, crowd, SEATS, CLOUD, WEST } from '../stage.js';
import { lay } from '../../peace/stage-ab.js';

const MOSES = V(17.6, 0, .5), DAD = V(23.1, 0, .35), BOY = V(23.14, 0, .93);
export default {
  id: 'a', name: '雲來了', light: 'morning', bed: { wind: .34, fire: 0, bgm: .34 },
  build(D) {
    let shade = [-6, 0];
    const q = cues(D, 1.6); q.say('n1', .8); q.say('v1', .5); q.wait(2, 'hold'); q.wait(5.6, 'moses'); q.say('b1', .9); q.say('f1', 2);
    const S = q.S, len = q.t, cut1 = S.moses[0], cut2 = S.b1[0] - .7;
    return {
      S, len, stops: q.stops,
      sfx: [{ at: S.b1[0] - .3, n: 'cloth', v: .16 }],
      shade: () => shade,
      act(t, c, W) {
        camp(W);
        shade = t < cut1 ? [-6, 0] : [20, 0];
        const drop = mix(.52, 1, sp(-2, S.hold[0] + .6, t)), fill = sp(S.v1[0] + .6, S.v1[1], t);
        W.glory({ drop, thick: 1, light: .16 + .66 * fill, spread: .10 * fill });
        if (t < cut1) { W.introShadow(48); return; }
        W.introShadow(13);
        const { moses, dad, boy } = W; W.show(moses);
        person(moses, MOSES, WEST - .04, c, 4);
        const up = sp(cut1 + .5, cut1 + 2.6, t);
        look(moses, CLOUD.clone().setY(mix(1.4, 7.5, up)), t); moses.p.lean = -.035 * up;
        crowd(W, SEATS, c);
        W.show(dad, boy);
        person(dad, DAD, WEST, c); person(boy, BOY, WEST, c, 2);
        // 孩子伸手拉爸爸左邊的袖子，拉兩下
        const grab = sp(S.b1[0] - 1.0, S.b1[0] - .1, t) * (1 - sp(S.f1[0] + 1.4, S.f1[0] + 2.4, t));
        const tug = during(S.b1[0], S.b1[0] + 1.6, t, .2, .3) * .045 * Math.max(0, Math.sin((t - S.b1[0]) * 7.2));
        // 爸爸的手垂著，袖子被扯得往孩子那邊晃一下；孩子抓的是袖口
        const sleeve = dad.toWorld(V(.245, .93, .05)).add(V(0, -tug * .3, tug));
        if (grab > 0) {
          lay(dad, 'L', dad.toWorld(V(.245, .815, .05)).add(V(0, 0, tug)), [0, -1, .12], [1, 0, 0], .35, grab);
          hand(boy, 'R', sleeve.clone().add(V(0, 0, .052)), grab, .85);
        }
        const toDad = sp(S.b1[0] - .5, S.b1[0] + .3, t), dadDown = sp(S.b1[0] + .5, S.b1[0] + 1.4, t) * (1 - sp(S.f1[1] - .5, S.f1[1] + .5, t));
        look(boy, CLOUD.clone().lerp(V(DAD.x, 1.6, DAD.z), toDad), t, S.b1);
        look(dad, CLOUD.clone().lerp(V(BOY.x, 1.0, BOY.z), dadDown), t, S.f1);
        // 說「神的榮光在裡面」時抬頭望一眼
        dad.p.look[1] = Math.min(.36, dad.p.look[1]); dad.p.tilt = .07 * dadDown; dad.p.lean = .05 * dadDown;
        boy.p.look[1] = Math.max(-.45, boy.p.look[1]);
        W.introFace(V(20.4, 2.0, 2.6), 3.2, '#ffd9ae');
      },
      shots: [
        shot(0, cut1,
          [V(30, 17.5, 37), V(22, 13.5, 29), CLOUD, .22, -.04, 36],
          [V(34, 21, 30), V(27, 17, 24), CLOUD, 0, .30, 54], { ap: .3, lin: true }),
        shot(cut1, cut2,
          [V(22.9, 1.5, 3.3), V(21.9, 1.5, 2.7), V(17.6, 1.2, .5), .26, -.40, 34],
          [V(24.4, 1.65, 1.5), V(23.4, 1.65, 1.35), V(17.6, 1.2, .5), .26, -.34, 46], { ap: .35 }),
        shot(cut2, len,
          [V(20.9, 1.2, 4.5), V(21.2, 1.18, 4.0), V(23.05, 1.05, .65), .14, -.02, 30],
          [V(20.3, 1.25, 4.9), V(20.6, 1.22, 4.5), V(23.05, 1.02, .66), 0, .06, 34]),
      ],
    };
  },
};
