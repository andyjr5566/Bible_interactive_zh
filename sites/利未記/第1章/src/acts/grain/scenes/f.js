import { V, cues, sp, mix, gaze, nods, H } from '../../../film/kit.js';
import { kneel, drape } from '../../burnt/scenes/f.js';
import { hand, palm } from './d.js';

const M = V(-9.2, .015, 4.2);

function seats(W, t, S) {
  const { priest: p, priest2: r } = W;
  W.show(p, r);
  W.prop('mat').position.copy(M);
  Object.assign(p.p, { x: M.x - .57, z: M.z - .12, yaw: 1.02, bend: .13 });
  Object.assign(r.p, { x: M.x + .61, z: M.z - .10, yaw: -1.02, bend: .12 });
  for (const who of [p, r]) { kneel(who, 1); who.p.look = gaze(who, V(M.x, .27, M.z + .16)); }
  const plate = W.prop('platter'); plate.position.set(M.x, .04, M.z + .18);
  W.prop('cake', 0).position.set(M.x - .08, .06, M.z + .22);
  W.prop('wafer', 0).position.set(M.x + .085, .06, M.z + .16);
  W.prop('cake', 1).position.set(M.x + .06, .066, M.z + .26);
}

function meal(W, t, S) {
  const { priest: p, priest2: r } = W;
  const share = S.n8[0] + .25, eating = S.v5[0] + .20;
  const take = sp(share, share + .8, t), split = sp(share + .8, share + 1.65, t), give = sp(share + 1.65, share + 2.4, t);
  const a = sp(eating, eating + 1.25, t) * (1 - sp(eating + 2.50, eating + 3.7, t));
  const b = sp(eating + .55, eating + 1.8, t) * (1 - sp(eating + 3.10, eating + 4.2, t));
  const source = V(M.x - .07, .12, M.z + .24);
  const right = p.toWorld(V(-.13, .59, .28)), left = p.toWorld(V(.13, .59, .28));
  const receiving = r.toWorld(V(.12, .58, .29));
  const meet = V(M.x, .66, M.z + .10);
  const go = sp(share - 1.0, share - .1, t);
  const pr = right.clone().lerp(source, go).lerp(right, take).lerp(p.toWorld(V(-.09, .62, .29)), split);
  const pl = left.clone().lerp(source.clone().add(V(.07, 0, 0)), go).lerp(left, take).lerp(meet, give);
  const rl = receiving.clone().lerp(meet.clone().add(V(.04, -.025, .01)), give);
  const exchange = sp(share + 2.45, share + 3.05, t);
  pl.lerp(left, exchange); rl.lerp(receiving, exchange);
  p.p.look = [mix(.12, -.08, a), mix(.30, -.12, a)];
  r.p.look = [mix(-.12, .08, b), mix(.30, -.12, b)];
  p.pose(0, true); r.pose(0, true);
  const eatPose = (who, n, wrist, bite) => {
    const s = n === 'L' ? 1 : -1, f = who.vec(V(-s * .42, .86, -.28)), normal = who.vec(V(-s * .10, .30, -.95));
    const mouth = who.at('head', V(0, .045, .17));
    const target = mouth.addScaledVector(f, -.165).addScaledVector(normal, -.035).addScaledVector(who.vec(V(0, -.6, .8)), .035);
    hand(who, n, wrist.lerp(target, bite), who.vec(V(0, .1, 1)).lerp(f, bite).toArray(), V(0, 1, 0).lerp(normal, bite).toArray(), .38);
  };
  eatPose(p, 'R', pr, a);
  hand(p, 'L', pl, p.vec(V(-.22, .10, .98)).toArray(), [0, 1, 0], .35);
  eatPose(r, 'L', rl, b);
  if (take > .08) W.prop('cake', 0).visible = false;
}

function breadInHands(W, t, S) {
  const share = S.n8[0] + .25, eating = S.v5[0] + .20;
  const p = W.priest, r = W.priest2;
  if (t < share + .2) return;
  const split = sp(share + .8, share + 1.65, t), transfer = t >= share + 2.45;
  const a = W.prop('flatq', 0), b = W.prop('flatq', 1);
  const inHand = (o, who, n, scale, turn, bite = 0) => {
    const normal = who.palmDir(n);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), normal);
    o.rotateY(turn);
    o.scale.setScalar(scale);
    o.position.copy(palm(who, n, .020)).add(V(-.06, 0, .06).multiplyScalar(scale).applyQuaternion(o.quaternion)).addScaledVector(who.handDir(n), .055 * bite);
  };
  const ba = sp(eating, eating + 1.25, t) * (1 - sp(eating + 2.5, eating + 3.7, t)), bb = sp(eating + .55, eating + 1.8, t) * (1 - sp(eating + 3.1, eating + 4.2, t));
  inHand(a, p, 'R', mix(.92, .50, sp(eating + 2.45, eating + 2.75, t)), -1.1, ba);
  if (split > .10) {
    inHand(b, transfer ? r : p, 'L', mix(.92, .50, sp(eating + 3.1, eating + 3.4, t)), 1.9, transfer ? bb : 0);
  } else b.visible = false;
}

export default {
  id: 'f', name: '剩下的', light: 'day', bed: { fire: .06 },
  build(D) {
    const q = cues(D, .8); q.say('n8', 1.0); q.say('v5', 1.25); q.say('b4', .55); q.say('f5', .8); q.say('n9', 1.5);
    const S = q.S, len = q.t, cut = S.n9[0] - .3, bite = S.v5[0] - .25, talk = S.b4[0] - .3, answer = S.f5[0] - .25;
    const pour = S.n9[0] + 1.6;
    const near = [[2.69, 2.00, 1.51], [1.04, 1.52, -.22], 35];
    const nearM = [[2.80, 2.18, 2.31], [1.04, 1.48, -.22], 48];
    return { S, stops: q.stops, len, shade: [M.x, M.z],
      sfx: [{ at: S.n8[0] + 1.4, n: 'cloth', v: .20 }, { at: pour + .95, n: 'flare', v: .22 }],
      act(t, c, W) {
        W.world.altar({ fire: .48, smoke: .40 });
        if (t < cut) {
          seats(W, t, S); meal(W, t, S);
          if (t >= talk) {
            const { dad, boy } = W; W.show(dad, boy);
            Object.assign(dad.p, { x: 3.7, z: 2.0, yaw: -.35, bend: .10 });
            Object.assign(boy.p, { x: 3.50, z: 2.54, yaw: -2.85, bend: .035 });
            boy.p.look = gaze(boy, V(dad.p.x, 1.58, dad.p.z));
            boy.p.look[1] += .04 * nods(t, S.b4);
            dad.p.look = gaze(dad, V(boy.p.x, 1.0, boy.p.z));
            dad.p.look[0] += .15 * Math.sin((t - S.f5[0]) * 4.1) * sp(S.f5[0], S.f5[0] + .5, t);
            const touch = sp(answer, answer + .8, t);
            if (touch > 0) {
              const at = boy.toWorld(V(-.13, .885, -.01)).add(V(0, .03, -.06));
              hand(dad, 'R', at, [-.12, -.15, .98], [0, -1, 0], .15);
              dad.p.hands.R.mix = touch;
            }
          }
        } else {
          const p = W.priest; W.show(p);
          Object.assign(p.p, { x: 1.63, z: -.25, yaw: -H, bend: .12, look: [0, .28] });
          const tip = sp(pour, pour + 1.9, t), flip = sp(pour + 2.3, pour + 3.3, t);
          const angle = 1.1 * tip - 2.05 * flip, center = V(mix(1.16, .91, tip) + .19 * flip, mix(1.43, 1.50, tip), -.25);
          const plate = W.prop('platter');
          plate.position.copy(center); plate.rotation.set(0, 0, angle); plate.updateMatrixWorld(true);
          for (const [n, s] of [['L', -1], ['R', 1]]) {
            const at = plate.localToWorld(V(.079, .015, s * .13)).add(V(.11, -.045, 0));
            hand(p, n, at, [-.94, .08, -s * .26], [0, 1, 0], .4);
          }
          for (let i = 0; i < 4; i++) {
            const a = Math.PI * i / 2, delay = pour + .52 + i * .29, k = sp(delay, delay + .65, t);
            const piece = W.prop('flatq', i);
            piece.position.copy(plate.localToWorld(V(.024 * Math.cos(a + .78) - .11 * k, .025, -.024 * Math.sin(a + .78))));
            piece.position.x -= .24 * k;
            piece.position.y -= .46 * k * k;
            piece.quaternion.copy(plate.quaternion);
            piece.rotateY(a);
            piece.scale.setScalar(.78);
            piece.visible = k < .95;
          }
          W.world.altar({ fire: .48 + .20 * Math.sin(Math.PI * tip), smoke: .45 });
        }
      },
      late(t, c, W) {
        if (t < cut) {
          drape(W.priest, .24); drape(W.priest2, .24);
          breadInHands(W, t, S);
        }
      },
      shots: [
        { t: [0, bite], from: [[M.x + .70, 1.57, M.z + 3.05], [M.x, .54, M.z], 42], to: [[M.x + .58, 1.50, M.z + 2.96], [M.x, .54, M.z], 42], focus: [M.x, .65, M.z], ap: .55, tall: { from: [[M.x + .31, 1.7, M.z + 3.65], [M.x, .58, M.z], 50], to: [[M.x + .25, 1.62, M.z + 3.55], [M.x, .58, M.z], 50] } },
        { t: [bite, talk], from: [[M.x + .4, 1.21, M.z + 2.45], [M.x - .28, .82, M.z], 33], to: [[M.x + .33, 1.21, M.z + 2.35], [M.x - .28, .83, M.z], 33], focus: [M.x, .83, M.z], ap: .5, tall: { from: [[M.x + .12, 1.4, M.z + 3.4], [M.x, .80, M.z], 49], to: [[M.x, 1.36, M.z + 3.3], [M.x, .82, M.z], 49] } },
        { t: [talk, answer], from: [[6.0, 1.31, 2.05], [3.60, 1.13, 2.38], 39], to: [[5.92, 1.32, 2.06], [3.6, 1.14, 2.38], 39], focus: 'boy', ap: 1.1, shade: [3.7, 2.3], tall: { from: [[6.30, 1.4, 2.04], [3.60, 1.1, 2.38], 48], to: [[6.22, 1.42, 2.05], [3.6, 1.14, 2.38], 48] } },
        { t: [answer, cut], from: [[6.1, 1.48, 2.09], [3.60, 1.26, 2.34], 39], to: [[6.03, 1.49, 2.09], [3.6, 1.26, 2.34], 39], focus: 'dad', ap: 1.1, shade: [3.7, 2.3], tall: { from: [[6.30, 1.51, 2.04], [3.60, 1.25, 2.38], 48], to: [[6.23, 1.53, 2.05], [3.6, 1.25, 2.38], 48] } },
        { t: [cut, len], from: near, to: [[2.61, 2.04, 1.49], [1.10, 1.51, -.22], 35], focus: [1.10, 1.50, -.25], ap: .45, shade: [1.5, 0], tall: { from: nearM, to: [[2.76, 2.17, 2.24], [1.10, 1.48, -.22], 48] } },
      ],
    };
  },
};
