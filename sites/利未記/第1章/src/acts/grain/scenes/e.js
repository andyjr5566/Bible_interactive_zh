import { V, cues, sp, mix, clamp, route, stroll, gaze, rnd, H } from '../../../film/kit.js';
import { family, priestHold, HOLD, hand, flourInPalm, palm, lastView, lastTall } from './d.js';

const path = route([2.75, -.35], [2.32, -.55], [1.48, -.20]);
const resin = ['tear', 'tearb', 'tearc'];

export default {
  id: 'e', name: '馨香的火祭', light: 'morning', join: true, bed: { fire: .10 },
  build(D) {
    const q = cues(D, 3.8); q.say('v4', 1.3); q.say('n6', .75); q.say('n7', 1.5);
    const S = q.S, len = q.t, fall = S.v4[0] + 2.55, endFall = fall + 1.4, smokeAt = fall + .45;
    const side = [[2.52, 1.85, 2.80], [1.30, 1.30, -.19], 40];
    const sideM = [[2.62, 2.05, 3.35], [1.42, 1.28, -.20], 51];
    return { S, stops: q.stops, len, shade: [1.6, 0],
      lightAt: (t) => t < S.v4[0] ? 'morning' : 'day',
      sfx: [{ at: 1.3, n: 'steps', v: .24 }, { at: 2.4, n: 'steps', v: .22 }, { at: fall + .45, n: 'flare', v: .28 }],
      act(t, c, W) {
        const at = family(W);
        W.bowl({ at, yaw: Math.PI, dent: 1, tears: 0 });
        priestHold(W);
        const p = W.priest, move = sp(.35, 1.3, t), lift = sp(3.5, fall - .2, t), open = sp(fall, endFall - .3, t), retreat = sp(endFall + .2, endFall + 1.35, t);
        if (t > .35) {
          stroll(p.p, path, 1.15, 3.45, t, { from: 3 * H, to: -H, stride: .50, turn: .8 });
          if (t < 1.15) p.p.yaw = mix(H, 3 * H, sp(.35, 1.15, t));
          const rw = p.toWorld(HOLD.R[0].clone()), lw = p.toWorld(HOLD.L[0].clone());
          const releaseR = V(.86, 1.59, -.24), releaseL = V(.99, 1.53, -.42);
          rw.lerp(releaseR, lift).lerp(V(1.34, 1.20, .02), retreat);
          lw.lerp(releaseL, lift).lerp(V(1.35, 1.16, -.40), retreat);
          const rF = p.vec(HOLD.R[1].clone()).lerp(V(-.99, -.18, .03), lift);
          const rN = V(0, 1, 0).lerp(V(0, -.75, .5), open);
          hand(p, 'R', rw, rF.toArray(), rN.toArray(), mix(.60, .06, open));
          hand(p, 'L', lw, p.vec(HOLD.L[1].clone()).toArray(), p.vec(V(-.6, .8, 0)).toArray(), mix(.4, .10, open));
          p.p.bend = .07 + .20 * lift - .20 * retreat;
          p.p.look = gaze(p, V(.65, 1.55, -.18));
        }
        if (t > fall) {
          W.dad.p.look = gaze(W.dad, V(0, 2.2 + sp(endFall, len, t) * 3, 0));
          W.boy.p.look = gaze(W.boy, V(0, 2.2 + sp(endFall, len, t) * 3, 0));
        }
        const flash = Math.sin(Math.PI * sp(fall, endFall + .65, t));
        W.world.altar({ fire: .48 + .18 * flash, smoke: mix(.40, .22, sp(fall, endFall, t)), up: .20 * sp(fall, endFall, t) });
        if (t > smokeAt) {
          W.spray('scent', (i, time, n) => {
            const age = ((i * .137 + t - smokeAt) % 7.5);
            const active = age <= t - smokeAt;
            const y = 1.48 + age * .65;
            const spread = .025 + .045 * age;
            return [.56 - .024 * age + (rnd(i, 9) - .5) * spread + .035 * Math.sin(age * 1.6 + i), y, -.24 + (rnd(i, 12) - .5) * spread,
              .08 + age * .04, active ? (1 - age / 8) * .99 : 0, rnd(i, 15) * 6 + age * .12];
          }, t);
        }
      },
      late(t, c, W) {
        const p = W.priest;
        if (t < fall) flourInPalm(W);
        else if (t < endFall + .5) {
          const k = sp(fall, endFall, t), origin = palm(p, 'R');
          if (k < 1) {
            const h = W.prop('handful'); h.position.copy(origin); h.scale.setScalar(Math.max(.01, 1 - k));
            h.quaternion.setFromUnitVectors(V(0, 1, 0), p.palmDir('R'));
          }
          for (let i = 0; i < 6; i++) {
            const age = t - fall - .12 * i;
            if (age < .55) {
              const o = W.prop(resin[i % 3], i);
              o.position.copy(origin).add(V(.02 * Math.cos(i), .035 - Math.max(0, age) ** 2 * 2.2, .02 * Math.sin(i)));
              o.visible = o.position.y > 1.28;
            }
          }
          W.spray('flour', (i) => {
            const age = t - fall - rnd(i, 4) * 1.10;
            const x = .76 - age * .46 + (rnd(i, 7) - .5) * .10;
            const y = 1.65 - 2.8 * age * age;
            const z = -.23 + (rnd(i, 8) - .5) * (.05 + .16 * Math.max(0, age));
            return [x, y, z, .004 + rnd(i, 3) * .006, age >= 0 && y > 1.32 ? .95 : 0, 0];
          }, t);
        }
      },
      shots: [
        { t: [0, S.v4[0]], from: lastView, to: side, focus: [3.4, 1.19, -.32], ap: .55, tall: { from: lastTall, to: sideM } },
        { t: [S.v4[0], S.n6[0] - .2], from: [[1.45, 2.02, 1.76], [.83, 1.57, -.20], 34], to: [[1.32, 2.06, 1.65], [.75, 1.58, -.20], 34], focus: [.85, 1.56, -.2], ap: .22, tall: { from: [[1.46, 2.18, 2.22], [.84, 1.56, -.2], 46], to: [[1.32, 2.18, 2.13], [.78, 1.57, -.2], 46] } },
        { t: [S.n6[0] - .2, S.n7[0] - .25], from: [[2.00, 1.42, 2.35], [3.62, 1.08, -.07], 38], to: [[2.04, 1.46, 2.30], [3.60, 1.12, -.07], 38], focus: 'boy', ap: .8, tall: { from: [[2.0, 1.72, 3.05], [3.60, 1.10, -.12], 48], to: [[1.94, 1.74, 2.95], [3.6, 1.14, -.12], 48] } },
        { t: [S.n7[0] - .25, len], from: [[5.6, 1.85, 3.8], [-3.4, 2.8, -.35], 43], to: [[5.8, 2.15, 3.6], [-5.2, 3.9, -.35], 48], focus: [-4, 3.7, 0], ap: .12, tall: { from: [[6.4, 2.1, 2.9], [-2.5, 3.15, -.25], 52], to: [[6.6, 2.2, 2.6], [-4.4, 4.5, -.25], 56] } },
      ],
    };
  },
};
