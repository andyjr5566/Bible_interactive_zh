import { V, cues, sp, mix, during, route, stroll } from '../../../film/kit.js';
import { camp, shot, homes, person, look, low, fold, CLOUD, WEST } from '../stage.js';
import { lay } from '../../peace/stage-ab.js';

// 摩西走到門的右前方停下，身子朝著簾子（稍微轉向鏡頭這邊，看得到側臉）
const COME = route([-11.65, -.78], [-12.05, -.93], [-12.4, -1.0]);
const HEAD = V(-12.4, 1.5, -1.0), DOOR_YAW = Math.atan2(-2.3, 1.3);
const DZ = .35, BZ = .97;   // 爸爸、孩子並肩（爸爸的左手、孩子的右手在中間）
const DADGO = route([20.3, DZ], [18.2, DZ], [15.9, DZ]), BOYGO = route([20.3, BZ], [18.2, BZ], [15.9, BZ]);
/** 跪坐時兩手平貼在自己的大腿上：照擺好姿勢後的大腿位置放手，手一定構得到，身子就不會歪。up 是布面高出腿骨多少 */
function thighs(p, up, k) {
  if (k <= 0) return;
  p.p.hands = {}; p.pose(0);
  for (const n of 'LR') {
    const hip = p.at('leg' + n), knee = p.at('shin' + n), dir = knee.clone().sub(hip).setY(0).normalize();
    const at = hip.clone().lerp(knee, .62); at.y += up;
    lay(p, n, at, [dir.x, -.16, dir.z], [0, -1, 0], .16, k);
  }
}
export default {
  id: 'c', name: '呼叫', light: 'morning', bed: { wind: .26, fire: 0, bgm: .38 },
  build(D) {
    let shade = [-11, 0];
    const q = cues(D, 2.8); q.say('v2', 2.6); q.say('n3', 2.4); q.say('b3', .9); q.say('f3', .9); q.wait(2.4, 'rise'); q.wait(6.6, 'go');
    const S = q.S, len = q.t, cut1 = S.n3[0] - .7, cut2 = S.b3[0] - 1.1, cut3 = S.go[0] + .2;
    const arrive = 5.0, up = S.rise[0], go = S.go[0] + .1, stop = len - 1.0;
    return {
      S, len, stops: q.stops,
      sfx: [{ at: .8, n: 'steps', v: .22 }, { at: up + .2, n: 'cloth', v: .2 }, { at: go + .6, n: 'steps', v: .2 }],
      shade: () => shade,
      act(t, c, W) {
        W.world.altar({ fire: 0, smoke: 0, logs: false });
        shade = t < cut2 ? [-11, 0] : [t < cut3 ? 20 : 17, 0];
        const call = sp(S.v2[0] - .5, S.v2[0] + 1.6, t);
        if (t < cut2) {
          // 直拿看得到的天比較多，雲抬高一點，只在上緣露一點
          W.glory({ drop: innerWidth < innerHeight * .8 ? .88 : .975, thick: 1, light: .55 + .35 * call, spread: .05 * call });
          W.introShadow(8);
          const { moses } = W; W.show(moses);
          person(moses, V(-11.65, 0, -.78), WEST, c, 4);
          stroll(moses.p, COME, .4, arrive, t, { from: WEST, to: DOOR_YAW, stride: .42 });
          const bow = sp(S.v2[0] + .2, S.v2[0] + 2.0, t);
          const near = t >= cut1 ? 1 : 0;
          moses.p.look = [near * .24, mix(-.08, near ? .30 : .44, bow) + .012 * Math.sin(c * .7)]; moses.p.lean = .05 * bow; moses.p.bend = .09 * bow;
          fold(moses, sp(arrive - .2, arrive + 1.2, t));
          W.introFace(V(-13.4, 1.9, .2), 1.6 + 1.2 * call, '#ffd08a');
          return;
        }
        W.rings(); homes(W);
        W.glory({ drop: 1, thick: 1, light: .66, spread: .05 });
        W.introShadow(t < cut3 ? 8 : 20);
        const { dad, boy } = W; W.show(dad, boy);
        // 坐著看 → 孩子先起來，爸爸跟著起來 → 牽手 → 往前走
        const kd = 1 - sp(up + .5, up + 2.1, t), kb = 1 - sp(up, up + 1.4, t);
        person(dad, V(20.3, 0, DZ), WEST, c); person(boy, V(20.3, 0, BZ), WEST, c, 2);
        low(dad, kd); low(boy, kb, .06);
        // 坐著的時候上身坐正
        dad.p.lean += .26 * Math.sin(Math.PI * (1 - kd)) - .14 * kd; boy.p.lean += .2 * Math.sin(Math.PI * (1 - kb)) - .10 * kb;
        dad.p.bend -= .08 * kd;
        stroll(dad.p, DADGO, go, stop, t, { from: WEST, to: WEST, stride: .50 });
        stroll(boy.p, BOYGO, go, stop, t, { from: WEST, to: WEST, stride: .34 });
        const ask = during(S.b3[0] - .4, S.f3[0] - .1, t, .6, .6), ans = during(S.f3[0] - .2, S.f3[1] + .8, t, .8, .8);
        const walkLook = during(go + 1.8, go + 4.3, t, .9, .9);
        look(boy, CLOUD.clone().lerp(V(dad.p.x, 1.6, dad.p.z), Math.max(ask, ans, walkLook)), t, S.b3);
        look(dad, CLOUD.clone().lerp(V(boy.p.x, 1.0, boy.p.z), Math.max(during(S.b3[0] + .3, S.f3[1] + .9, t, .8, .8), walkLook * .9)), t, S.f3);
        dad.p.look[1] = Math.min(.28, Math.max(-.3, dad.p.look[1])); boy.p.look[1] = Math.max(-.45, boy.p.look[1]);
        // 牽手：兩隻手在兩人中間同一點，走起來跟著一起上下
        const k = sp(up + 2.0, up + 3.0, t);
        // 頭和身子都定了，才照大腿的位置放手
        thighs(dad, .082, sp(.45, 1, kd)); thighs(boy, .055, sp(0, .6, kb));
        if (k > 0) {
          const x = (dad.p.x + boy.p.x) / 2 - .04, step = dad.p.walk ? Math.abs(Math.sin(dad.p.walk.phase * Math.PI)) * dad.p.walk.amt : 0;
          const swing = dad.p.walk ? Math.sin(dad.p.walk.phase * Math.PI) * .045 * dad.p.walk.amt : 0;
          const hold = V(x - swing, .815 + .014 * step, DZ + .30);
          lay(dad, 'L', hold.clone().add(V(0, .006, -.012)), [-.25, -1, .12], [0, -.1, 1], [.75, .8, .85, .9, .35], k);
          lay(boy, 'R', hold.clone().add(V(0, -.006, .012)), [-.45, -.25, -1], [.1, .9, -.45], [.75, .8, .85, .9, .35], k);
        }
        W.introFace(V(dad.p.x - 2.2, 2.0, 2.8), 3.2, '#ffd9ae');
        W.introFade(.9 * sp(len - 1.5, len - .05, t));
      },
      shots: [
        shot(0, cut1,
          [V(-10.9, 1.25, 3.75), V(-10.9, 1.25, 3.4), V(-12.4, 1.0, -1.0), .52, -.16, 30],
          [V(-10.35, 1.2, 4.0), V(-10.45, 1.2, 3.7), V(-12.4, 1.0, -1.0), .48, -.10, 48], { lin: true, ap: .35 }),
        shot(cut1, cut2,
          [V(-11.2, 1.42, 1.7), V(-11.3, 1.42, 1.45), HEAD, .30, -.04, 30],
          [V(-11.0, 1.42, 2.2), V(-11.1, 1.42, 1.95), HEAD, .48, .06, 46]),
        shot(cut2, cut3,
          [V(17.8, 1.05, 3.7), V(18.0, 1.05, 3.4), V(20.3, .82, .66), .08, -.06, 31],
          [V(17.2, 1.15, 4.3), V(17.4, 1.12, 4.0), V(20.3, .8, .66), 0, .04, 36]),
        shot(cut3, len,
          [V(24.2, 1.75, 1.0), V(21.4, 2.05, .85), CLOUD, -.02, .26, 38],
          [V(25.0, 1.9, .8), V(22.2, 2.25, .75), CLOUD, 0, .34, 54], { ap: .25, end: stop }),
      ],
    };
  },
};
