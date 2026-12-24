import { V, cues, sp } from '../../../film/kit.js';
import { people, priests, look, bless, shot, FRONT } from '../stage.js';

// 摩西站在壇的西邊，面向會眾說話。
const MOSES = V(-2.9, 0, 3.0), CROWD = V(-6.2, 1.5, .9);

export default {
  id: 'a', name: '大家都來了', light: 'morning', bed: { wind: .25, fire: 0 },
  build(D) {
    const q = cues(D, 2); q.say('n1', 5.2); q.say('v1', 1.5); q.say('f1', 2);
    const S = q.S, len = q.t, cut = S.v1[0] - .5, close = S.f1[0] - .3;
    return {
      S, len, stops: q.stops, shade: [-4, 0],
      sfx: [{ at: 1, n: 'steps', v: .22 }],
      act(t, c, W) {
        W.world.altar({ fire: 0, smoke: 0 }); W.eighthCurtain(0, 1, c);
        // 早上的太陽在摩西背後，臉前補一點光
        if (t >= cut && t < close) W.eighthFace(-4.6, 2.1, 1.6, 7);
        W.glory({ drop: .9, thick: 1, light: 0, fire: 0, spread: 0 });
        W.eighthGate(1 - sp(4, 6.5, t));
        priests(W, c, V(-1.7, 0, -1.9), MOSES, Math.atan2(CROWD.x - MOSES.x, CROWD.z - MOSES.z), [[-.4, -2.9], [.7, -3.3], [1.9, -2.3], [1.9, 2.4]]);
        people(W, c, { enter: t * 1.6, target: V(-2.9, 1.5, 3.0) });
        bless(W.moses, sp(S.v1[0] - .5, S.v1[0] + .8, t) * (1 - sp(S.v1[1] + .4, close, t)), c, false);
        look(W.moses, CROWD, c, S.v1, .12);
      },
      shots: [
        shot(0, cut, [[17, 10, 6], [-4, .8, 0], 44], [[10.5, 8, 5], [-5.5, .9, 0], 43], [[21, 16, 6], [-4, .8, 0], 55], [[14, 14, 5], [-5.5, .8, 0], 52]),
        shot(cut, close, [[-6.4, 1.45, -.1], [-2.9, 1.58, 2.3], 34], [[-6.0, 1.46, .15], [-2.9, 1.6, 2.4], 33], [[-7.0, 1.5, -.3], [-2.9, 1.5, 3.0], 40], [[-6.7, 1.5, -.1], [-2.9, 1.5, 3.0], 39]),
        shot(close, len, [[-7.55, 1.55, -3.3], [-9.35, 1.3, -5.1], 37], [[-7.75, 1.55, -3.5], [-9.35, 1.32, -5.1], 35], [[-7.1, 1.6, -2.9], [-9.3, 1.2, -5.05], 44]),
      ],
    };
  },
};
