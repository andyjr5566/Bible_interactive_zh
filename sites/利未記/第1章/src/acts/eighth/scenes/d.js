import { V, cues, sp, mix } from '../../../film/kit.js';
import { people, priests, walkTo, bless, offering, robes, shot, EAST, WEST } from '../stage.js';

export default {
  id: 'd', name: '火', light: 'day', bed: { wind: 0, fire: .12, bgm: 0 },
  build(D) {
    const q = cues(D, 2); q.say('n5', 2.5); q.say('v3', 2.5); q.say('v4', 2.5);
    const fire = q.wait(4, 'fire')[0]; q.say('v5', 2.5); q.wait(4);
    const S = q.S, len = q.t, glory = S.v3[0], burn = fire + .9, bow = S.v5[0], wide = S.v5[1] + 2.5;
    const faces = glory + 4.1, back = S.v4[0] + 2.2, close = burn + 2.3;
    return {
      S, len, stops: q.stops, shade: [-6, 0],
      // crowd-surge：materials/audio/processed/crowd-surge-processed-1.mp3（CC0）。
      sfx: [{ at: .45, n: 'cloth', v: .3 }, { at: fire, n: 'flare', v: 1 }, { at: burn + .1, n: 'flare', v: .8 }, { at: bow + .2, n: 'crowd-surge', v: .35 }],
      act(t, c, W) {
        const open = sp(0, 1.2, t) * (1 - sp(4.4, 6, t)), g = sp(glory, glory + 4, t);
        W.eighthLean();
        W.eighthCurtain(open, 0, c);
        W.glory({ drop: mix(.9, .972, g), thick: 1, light: .06 + .84 * g, fire: .08 * g, spread: .4 * g });
        // 俯伏的近景不壓那麼暗，臉前再補一點光
        const near = t >= bow && t < wide;
        W.eighthGlory(near ? g * .3 : g); W.eighthSoft(t >= glory && t < len);
        if (near) W.eighthFace(-10.8, 2.3, -4.2, 4);
        if (t >= faces && t < back) W.eighthFace(-10.6, 1.9, -3.9, 4);
        people(W, c, { bow: t - bow, target: V(-15, mix(3, 7, g), 0), wind: 0 });
        // 抬頭看雲裡的光
        const up = sp(glory + .6, glory + 2.6, t) * (1 - sp(bow - .3, bow + .3, t));
        // 下巴只抬十來度，整張臉還看得到
        for (const p of W.eighthFront) if (t < bow) p.p.look[1] = mix(p.p.look[1], -.22, up);
        const A = W.aaron, M = W.moses;
        priests(W, c, V(-15.4, 0, -.45), V(-15.4, 0, .45), EAST, [[-13.3, -4.6], [-13.3, 4.6], [-13.5, -5.7], [-13.5, 5.7]]);
        walkTo(A.p, [[-15.4, -.45], [-13.6, -.7], [-12.8, -2.2], [-12.4, -4.1]], sp(.8, glory - .2, t), EAST, EAST);
        walkTo(M.p, [[-15.4, .45], [-13.6, .7], [-12.8, 2.2], [-12.4, 4.1]], sp(.8, glory - .2, t), EAST, EAST);
        A.root.visible = A.p.x >= -15.1; M.root.visible = M.p.x >= -15.1;
        const raise = sp(glory - 2.4, glory - 1.2, t) * (1 - sp(glory + 1.6, glory + 3, t)); bless(A, raise, c); bless(M, raise, c);
        const k = sp(burn + .3, burn + 2.6, t), peak = sp(burn, burn + .22, t) * (1 - sp(burn + 1.4, burn + 2.7, t));
        // 大火落下以後火先小下來，看得到燒黑塌下的柴；最後的遠景再旺起來
        const low = sp(burn + 1.4, burn + 2.7, t) * (1 - sp(wide - .6, wide, t));
        W.world.altar({ fire: mix(.65, .14, low) + .95 * peak, smoke: .6 - .4 * peak, logs: true, up: 1 });
        offering(W, k >= 1 ? .999 : k); W.eighthBurn(k);
        if (t >= fire && t < burn + .45) W.eighthFire(t - fire);
        W.eighthBlaze(peak, c, t < burn ? .5 : mix(.6, .1, low));
        W.eighthFlash(sp(len - .35, len - .02, t));
      },
      late(t, c, W) { robes(W); },
      shots: [
        // 兩人出來舉手
        shot(0, glory, [[-6.2, 2.5, 1.6], [-14.6, 1.7, 0], 46], [[-6.8, 2.4, 1.5], [-14.6, 1.8, 0], 44], [[-3.5, 3.4, 1.6], [-14.6, 1.7, 0], 62], [[-4, 3.3, 1.5], [-14.6, 1.8, 0], 60]),
        // 雲從裡面亮起來
        shot(glory, faces, [[6.8, 2.3, 4.2], [-13, 3.6, 0], 40], [[5.6, 2.1, 3.6], [-13, 3.8, 0], 40], [[10, 3.6, 4.4], [-13, 3.6, 0], 52], [[9, 3.4, 4], [-13, 3.8, 0], 52]),
        // 臉被照亮
        shot(faces, back, [[-11.3, 1.72, -3.75], [-9.25, 1.42, -5.25], 34], [[-11.15, 1.72, -3.85], [-9.25, 1.43, -5.25], 33], [[-11.8, 1.75, -3.35], [-9.25, 1.35, -5.25], 45], [[-11.65, 1.74, -3.45], [-9.25, 1.37, -5.25], 43]),
        shot(back, fire, [[5.6, 2.7, 5.6], [-9, 2.9, 0], 45], [[5.2, 2.6, 5.2], [-9, 2.8, 0], 45], [[9, 4.6, 6.4], [-8, 2.8, 0], 56], [[8.6, 4.4, 6], [-8, 2.8, 0], 56]),
        // 火衝出來，壇火竄高
        shot(fire, close, [[-3.2, 3.7, 11], [-5.2, 2.25, 0], 43], [[-.8, 3.4, 9.4], [-3.2, 2.4, 0], 41], [[10.5, 6.2, 5.2], [-4, 1.7, .4], 54], [[8.6, 5.2, 4.4], [-2.4, 2.1, .2], 54]),
        shot(close, bow, [[2.9, 3.35, 2.5], [0, 1.45, 0], 36], [[2.55, 3.15, 2.2], [0, 1.4, 0], 36], [[3.6, 4.3, 3.1], [0, 1.45, 0], 44], [[3.3, 4.1, 2.8], [0, 1.4, 0], 44]),
        // 一排一排俯伏
        shot(bow, wide, [[-11.75, 2.15, -3.55], [-8.55, .4, -5.75], 41], [[-11.95, 2.35, -3.4], [-8.4, .35, -5.8], 42], [[-12.3, 3.0, -2.6], [-8.6, .3, -5.75], 52], [[-12.6, 3.3, -2.4], [-8.4, .25, -5.8], 53]),
        shot(wide, len, [[10.5, 9.5, 6.5], [-7.5, .8, 0], 45], [[11, 10, 6.7], [-7.5, .8, 0], 45], [[16, 17, 4], [-7, .8, 0], 52]),
      ],
    };
  },
};
