import { V, cues, sp, mix, during, gaze } from '../../../film/kit.js';
import { lay } from '../../peace/stage-ab.js';
import { DAD, BOY, person, low, thighs, shot } from '../stage.js';

export default {
  id: 'e', name: '回到現在', light: 'dusk', join: true, bed: { wind: .1, fire: .18, bgm: .28 },
  build(D) {
    const q = cues(D, 2.6); q.say('b2', .8); q.say('f3', 1.3); q.say('b3', .8); q.say('f4', 1.2); q.wait(4);
    const S = q.S, len = q.t, cut = S.b3[0] - .5, back = S.f4[1] + 1.2;
    return {
      S, len, stops: q.stops, shade: [16.5, .3],
      act(t, c, W) {
        W.world.altar({ fire: .95, smoke: .45, logs: false, glow: 1.6 }); W.world.hide('ropes'); W.eighthRamp();
        W.glory({ drop: .9, thick: 1, light: .05, fire: 0, spread: 0 });
        W.eighthGate(t < back ? 0 : 1);
        if (t >= back) W.eighthBlaze(.12, c, .9);
        const { dad, boy } = W; W.show(dad, boy);
        person(dad, DAD, -.5, c, 1); person(boy, BOY, Math.PI + .55, c, 3);
        // 最後一鏡父子往旁邊挪，壇和火才落在院門兩根柱子中間
        if (t >= back) { dad.p.z += 1.1; boy.p.z += 1.1; }
        low(dad, 1); low(boy, 1, .06); dad.p.lean = -.07; dad.p.bend = -.06; boy.p.lean = -.02; dad.p.shift = boy.p.shift = 0;
        // 說話時看著對方（跪坐著，抬頭低頭自己定）；孩子問火的時候轉頭看壇
        const turn = sp(S.b3[0] - .7, S.b3[0] + .5, t) * (1 - sp(S.b3[0] + 1.5, S.b3[0] + 2.6, t));
        dad.p.look = [gaze(dad, V(BOY.x - .5, 0, BOY.z), .7)[0], .1 + .025 * Math.sin((t - S.f3[0]) * 5) * during(S.f3[0], S.f3[1], t, .3, .3)];
        boy.p.look = [mix(gaze(boy, V(DAD.x - .5, 0, DAD.z), .7)[0], gaze(boy, V(0, 0, 0), .8)[0], turn), mix(-.24, -.04, turn)];
        const away = sp(back - .3, back + .6, t);
        dad.p.yaw += (-1.5708 - dad.p.yaw) * away; boy.p.yaw += (-1.5708 + Math.PI * 2 * (boy.p.yaw > 0) - boy.p.yaw) * away;
        dad.p.look = [dad.p.look[0] * (1 - away), dad.p.look[1] * (1 - away)]; boy.p.look = [boy.p.look[0] * (1 - away), boy.p.look[1] * (1 - away) - .08 * away];
        // 摸頭：身子只往前一點點，手臂伸過去
        const touch = during(S.f4[0] - .5, S.f4[1] + .7, t, 1, .8);
        dad.p.lean += .09 * touch;
        thighs(dad, .082); thighs(boy, .055);
        if (touch > 0) {
          boy.p.tilt = .08 * touch; boy.p.look[1] += .08 * touch;
          boy.pose(0, true);
          const top = boy.at('head').add(V(0, .235 * boy.k, 0));
          const from = dad.p.hands.R;
          lay(dad, 'R', from.at.clone().lerp(top, touch), dad.vec(V(0, -.1, 1)).toArray(), [0, -1, 0], .16, 1);
        }
        // 壇火照在臉上
        W.eighthFace(16.3, 1.05, .25, 2.4 * (1 - away) + .5);
        W.eighthFlash(1 - sp(0, .4, t)); W.eighthFade(sp(len - 1.6, len - .05, t));
      },
      shots: [
        shot(0, cut, [[15.4, .98, -.3], [17.66, .72, .27], 32], [[15.55, .96, -.25], [17.66, .72, .27], 32], [[15.0, 1.1, -.3], [17.66, .66, .27], 46], [[15.1, 1.08, -.25], [17.66, .66, .27], 46]),
        shot(cut, back, [[15.45, .98, -.05], [17.66, .72, .27], 33], [[15.65, .96, -.02], [17.66, .72, .27], 32], [[15.0, 1.1, -.1], [17.66, .68, .27], 46]),
        shot(back, len, [[22.3, 1.8, 1.74], [12, .9, .94], 30], [[22.7, 1.85, 1.75], [12, .9, .94], 30], [[23.6, 2.1, 1.84], [12, .95, .94], 40], [[24, 2.15, 1.85], [12, .95, .94], 40]),
      ],
    };
  },
};
