import { V, cues, sp, mix, during, held, nods, rnd } from '../../../film/kit.js';
import { X, Z, BOWL, SALT, HONEY, camp, hand, pinch, fingertip, closeThumb, stream, view, endView, endTall } from './a.js';

const saltAt = V(X + .285, .02, Z - .385);
const honeyOut = V(X + .56, .012, Z + .36);

export default {
  id: 'b', name: '蜜和鹽', light: 'morning', join: true, bed: { wind: .25, fire: .02 },
  build(D) {
    const q = cues(D, .65);
    q.say('b2', .55); q.say('f2', .6); q.say('v1', 1.25); q.say('n1', .65); q.say('f3', .65);
    q.stop({ id: 'salt', kind: 'tap', g: 'g1', text: '點一下鹽，幫孩子撒進去', spots: [{ label: '撒鹽', at: saltAt.clone().add(V(0, .045, 0)).toArray() }] });
    q.wait(.45, 'pinch'); q.say('v2', 1.3); q.say('n2', 1.5);
    const S = q.S, len = q.t, stop = S.salt[0];
    const scatterFrom = stop + 2.4, scatterTo = scatterFrom + 2.9;
    const honeyDown = S.v1[0] + 1.7, honeySet = S.v1[0] + 4.1;
    const saltMove = S.f3[0] + .3;
    const honeyShow = S.b2[0] + 1.25;
    const pinchPoint = (t) => {
      const move = sp(stop + .9, scatterFrom, t), down = sp(stop, stop + .9, t);
      const src = saltAt.clone().add(V(0, .055 + (1 - down) * .15, 0));
      const dst = BOWL.clone().add(V(.075, .35, 0));
      const point = src.lerp(dst, move);
      const scatter = sp(scatterFrom, scatterTo, t);
      point.x -= .10 * scatter; point.z += .03 * Math.sin(scatter * Math.PI * 2);
      return point;
    };
    return {
      S, stops: q.stops, len, shade: [X, Z],
      sfx: [{ at: honeySet, n: 'pat', v: .24 }, { at: saltMove + .9, n: 'pat', v: .2 }, { at: scatterFrom, n: 'splash', v: .22 }],
      act(t, c, W) {
        const salt = sp(scatterFrom + .18, scatterTo + .42, t);
        const { bowl, saltdish, honey, dipper } = camp(W, { salt });
        const dad = W.dad, boy = W.boy;
        const lift = sp(.65, honeyShow, t), grasp = held(.65, honeySet, t, .6, .6), down = sp(honeyDown, honeySet, t);
        const reach = lift * (1 - down), stickUp = during(honeyShow, honeyDown, t, .95, 1.1);
        const jarAt = HONEY.clone().lerp(V(X + .19, .25, Z + .07), lift).lerp(honeyOut, down);
        honey.position.copy(jarAt);
        dipper.position.copy(jarAt).add(V(0, .28 + stickUp * .08, 0));
        dipper.rotation.z = -.13 - .09 * stickUp;
        dipper.updateMatrixWorld(true);
        if (grasp > 0) {
          const turnTo = during(honeyDown - .5, honeySet + 1.3, t, 1.0, 1.1), spin = (v) => v.applyAxisAngle(V(0, 1, 0), 1.15 * turnTo);
          boy.p.yaw += 1.15 * turnTo; boy.p.lean += .04 * reach + .34 * turnTo;
          boy.p.bend += .04 * reach + .22 * turnTo;
          hand(boy, 'L', jarAt.clone().add(spin(V(.007, .044, .052))), spin(V(-.75, -.12, -.65)), spin(V(0, .18, -1)), .62, grasp);
          const stickGrip = sp(honeyShow - .45, honeyShow + .15, t) * (1 - sp(honeyDown - .6, honeyDown + .1, t));
          const jarSide = jarAt.clone().add(spin(V(.007, .040, -.052)));
          const stickHandle = dipper.localToWorld(V(0, -.075, 0));
          hand(boy, 'R', jarSide.lerp(stickHandle, stickGrip), spin(V(-.65, -.58, .35)), spin(V(-.35, .1, .93)), .77, grasp);
        }
        if (stickUp > .28) {
          const tip = dipper.localToWorld(V(0, -.20, 0)), surface = jarAt.clone().add(V(-.012, .09, 0));
          if (tip.y > surface.y) stream(W, 'honey', tip, surface, .0017, '#a25b15');
        }
        const block = during(S.f2[0] - .18, S.f2[1] + .44, t, .7, .7);
        if (block > 0) {
          hand(dad, 'L', V(X + .10, .36, Z - .02), V(.68, -.03, .72), V(.8, -.2, -.65), .08, block);
          dad.p.look = [mix(.1, .75, block) + .17 * Math.sin((t - S.f2[0]) * 3) * block, .35];
        }
        const ask = during(S.b2[0], S.f2[0] + .55, t, .7, .7);
        boy.p.look = [.42 * ask, mix(.43, -.15, ask)];
        const push = sp(saltMove, saltMove + 1.25, t);
        saltdish.position.copy(SALT).lerp(saltAt, push);
        const pushing = during(saltMove - .55, stop - .10, t, .65, .55);
        if (pushing > 0) {
          dad.p.bend += .02 * pushing; dad.p.lean -= .04 * pushing;
          hand(dad, 'L', saltdish.position.clone().add(V(-.055, .028, -.012)), V(.86, -.24, .25), V(.8, -.35, -.22), .20, pushing);
        }
        const saltReach = during(stop, scatterTo + 1.35, t, .7, 1.1);
        if (saltReach > 0) {
          boy.p.lean += .30 * saltReach; boy.p.bend += .16 * saltReach;
          const point = pinchPoint(t);
          point.y += .04 * sp(scatterTo, scatterTo + .65, t);
          pinch(boy, 'R', point, V(-.66, -.74, .10), V(.70, -.62, .25), saltReach);
        }
        const together = sp(S.n2[0], S.n2[0] + 2.5, t);
        dad.p.bend += .28 * together; dad.p.lean += .15 * together;
        boy.p.bend += .24 * together; boy.p.lean += .16 * together;
        dad.p.look = [mix(.1, .28, together), .45 + .025 * nods(t, S.f3)];
      },
      late(t, c, W) {
        if (t <= stop || t >= scatterTo + 1.35) return;
        const boy = W.boy;
        closeThumb(boy, 'R', during(stop, scatterTo + 1.35, t, .7, 1.1));
        if (t < scatterFrom || t > scatterTo + .48) return;
        const tip = fingertip(boy, 'R');
        W.spray('salt', (i, time, n) => {
          const emit = time - ((i / n + time * 2.5) % 1) * .4;
          const age = time - emit, p = pinchPoint(emit), spread = age * .095;
          const x = mix(p.x, tip.x, 1 - age / .4) + (rnd(i, 1) - .5) * spread;
          const z = mix(p.z, tip.z, 1 - age / .4) + (rnd(i, 2) - .5) * spread;
          const y = tip.y - .5 * 5.5 * age * age;
          const visible = emit >= scatterFrom && emit <= scatterTo && y > .163;
          return [x, y, z, .0023 + rnd(i, 3) * .0015, visible ? .95 : 0, rnd(i, 4) * 6.28];
        }, t);
      },
      shots: [
        { t: [0, S.f2[0] - .2], from: endView, to: view([-.42, .96, 1.98], [.27, .35, -.12], 34), focus: 'boy', ap: .45, tall: { from: endTall, to: view([-.5, 1.11, 2.4], [.26, .46, -.13], 46) } },
        { t: [S.f2[0] - .2, S.v1[0] - .25], from: view([.32, .98, 1.98], [.18, .34, -.16], 36), to: view([.38, 1.02, 2.0], [.19, .33, -.14], 36), focus: [.0 + X + .27, .45, Z], ap: .3, tall: { from: view([.32, 1.14, 2.6], [.22, .46, -.15], 47), to: view([.38, 1.18, 2.65], [.22, .46, -.13], 47) } },
        { t: [S.v1[0] - .25, S.n1[0] - .2], from: view([-.62, 1.02, 2.05], [.36, .32, .12], 33), to: view([-.55, 1.06, 2.0], [.34, .28, .16], 34), ap: .4, tall: { from: view([-.62, 1.25, 2.5], [.32, .36, .10], 47), to: view([-.55, 1.28, 2.45], [.32, .32, .14], 48) } },
        { t: [S.n1[0] - .2, S.f3[0] - .20], from: view([-.70, 1.08, 2.75], [.22, .43, -.10], 34), to: view([-.62, 1.04, 2.65], [.21, .42, -.08], 34), ap: .4, tall: { from: endTall, to: view([1.76, 1.32, 3.0], [.22, .52, -.10], 50) } },
        { t: [S.f3[0] - .20, stop + .55], end: stop, from: view([.12, 1.30, 1.12], [.20, .15, -.20], 34), to: view([.14, 1.24, 1.04], [.22, .12, -.19], 34), focus: [X + .3, .1, Z - .3], ap: 0, tall: { from: view([-.28, 1.52, 1.2], [.20, .24, -.12], 46), to: view([-.24, 1.47, 1.15], [.21, .22, -.11], 46) } },
        { t: [stop + .55, S.n2[0] - .25], from: view([-.82, 1.30, 1.02], [.13, .29, .06], 31), to: view([-.76, 1.25, .96], [.07, .29, .04], 31), focus: [X, .25, Z], ap: 0, tall: { from: view([-.83, 1.42, 1.22], [.13, .28, .06], 46), to: view([-.76, 1.37, 1.18], [.08, .28, .04], 45) } },
        { t: [S.n2[0] - .25, len], from: view([.43, 1.55, .85], [.03, .17, 0], 34), to: view([1.0, 2.66, 1.85], [.15, .35, -.15], 39), ap: .1, tall: { from: view([.42, 1.68, .96], [.05, .20, 0], 44), to: view([1.12, 2.85, 2.2], [.18, .42, -.16], 54) } },
      ],
    };
  },
};
