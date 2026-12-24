// 一碗細麵：窮人打開空空的手；旁邊的人提著兩隻鳥；窮人倒出一點細麵，祭司接過去燒在壇上；官長和窮人一樣抬頭。
import { V, cues, sp, lin, mix, route, stroll, gaze, nods, H, rnd } from '../../../film/kit.js';
import { hand, stream } from '../../grain/scenes/a.js';
import { stand, watch, localHand, setProp, shot } from '../stage.js';

const POOR = [4.2, .9], BIRD = [5.25, 1.15];
const go = route([3.05, .9], [2.3, .75], [1.75, .2]);
const UP = V(0, 1, 0);
const BELT = [-.19, .845, .19];                     // 布袋掛在腰帶上的位置（身體座標）
const turned = (p, x, y, z) => V(x, y, z).applyAxisAngle(UP, p.p.yaw);   // 身體座標的小位移（p.vec 會拉成單位長度，不能拿來當位移）

export default {
  id: 'f', name: '帶一點細麵', light: 'day', bed: { wind: .22, bgm: .17, fire: .12 },
  build(D) {
    const q = cues(D, 1); q.say('n6', 2); q.say('n7', 1.5); q.say('n8', 8.3); q.say('v5', 1.1); q.say('b4', .7); q.say('f4', 3.2);
    const S = q.S, len = q.t, cut = S.n7[0] - .2, back = S.n8[0] - .3, pour = S.n8[0] + 3.0, receive = S.n8[1] + 1.3, walk = receive + 2.6, put = walk + 3.6, last = S.b4[0] - .25;
    const hung = (t) => t < back + 1.05 || t >= pour + 3.45;
    return {
      S, stops: q.stops, len, shade: [3.6, 1],
      sfx: [{ at: pour, n: 'pour', v: .22 }, { at: receive, n: 'cloth', v: .2 }, { at: walk + .2, n: 'steps', v: .22 }, { at: put, n: 'flare', v: .3 }],
      late(t, c, W) {   // 身體擺好以後，沒被拿著的布袋跟著腰帶走
        const M = W.poor; if (!M.root.visible || !(t >= last || hung(t))) return;
        const at = M.b.hips.localToWorld(V(...BELT).sub(M.rest.hips)), knot = M.b.hips.localToWorld(V(BELT[0], BELT[1] + .165, BELT[2] - .045).sub(M.rest.hips));
        setProp(W, 'pouch', at).quaternion.setFromAxisAngle(UP, M.p.yaw);
        stream(W, 'tie', knot, at.clone().add(V(0, .12, 0)), .006, '#5e2f1c');
      },
      act(t, c, W) {
        const { poor: M, birdman: B, priest: P, ruler: R, dad, boy } = W;
        W.world.altar({ fire: .6 + .5 * sp(put, put + .7, t) - .2 * sp(put + 2, put + 4, t), smoke: .8 + .9 * sp(put, put + 2, t), up: .9 * sp(put, put + 2, t) });
        if (t >= last) return together(t, c, W);
        W.show(M, B); if (t >= back) W.show(P);
        setProp(W, 'oiljar', V(3.42, 0, .12)); setProp(W, 'tear', V(3.66, .012, .24)); setProp(W, 'tear', V(3.73, .012, .18), 1);

        // ── 窮人 ──
        stroll(M.p, route(POOR, [3.95, .9]), receive - 2.2, receive - .2, t, { stride: .5, from: -1.12, to: -1.25 });
        if (t < receive - 2.2) M.p.yaw = mix(-1.12, -1.25, sp(cut, back, t));
        M.p.breath = Math.sin(c * 1.6); M.p.shift = .008 * Math.sin(c * .6);

        // ── 提籠子的人：介紹鳥的時候把籠子提高給人看 ──
        stand(B, ...BIRD, -1.25, c, 2);
        const lift = sp(cut, cut + 1.1, t) * (1 - sp(back - .2, back + .8, t));
        const cage = B.toWorld(V(mix(.33, .14, lift), mix(.56, .93, lift), mix(.12, .38, lift)));
        setProp(W, 'cage', cage).rotation.y = B.p.yaw;
        hand(B, 'L', cage.clone().add(V(0, .262, 0)), B.vec(V(0, -.55, 1)), B.vec(V(-1, 0, 0)), .85);
        for (let i = 0; i < 2; i++) {
          const peck = Math.max(0, Math.sin(c * 1.9 + i * 2.6)) ** 6;
          const bird = W.dove({ at: cage.clone().add(turned(B, i ? .062 : -.062, .022, i ? -.015 : .02)), yaw: B.p.yaw + (i ? -.9 : 1.0), look: [.55 * Math.sin(c * 1.3 + i * 3), .4 * peck], i });
          bird.scale.setScalar(.56);
        }
        watch(B, t < back ? cage.clone().add(V(-1.4, .1, 1.0)) : V(3.9, 1.0, .9), t);
        if (t < back) B.p.look[1] = mix(B.p.look[1], .42, sp(cut + 1.2, cut + 2.0, t) * (1 - sp(back - 1.4, back - .6, t)));

        // ── 碗：鏡頭看鳥的時候他彎身拿起來 ──
        const squat = sp(cut + .5, cut + 1.6, t) * (1 - sp(cut + 2.6, cut + 3.8, t)), pick = sp(cut + 1.9, cut + 3.6, t);
        const ground = V(3.86, .012, 1.02), mine = M.toWorld(V(.09, 1.00, .34)), share = V(3.50, .98, .92);
        M.p.kneel = squat; M.p.bend += .14 * squat; M.p.lean += .08 * squat; M.p.crouch = .12 * squat;

        // ── 祭司 ──
        if (t < walk) stroll(P.p, route([2.55, .9], [3.05, .9]), receive - 2.4, receive - .3, t, { stride: .5, from: H, to: H });
        else stroll(P.p, go, walk, walk + 2.8, t, { stride: .52, from: H, to: -H });
        P.p.breath = Math.sin(c * 1.35 + 1);
        const bow = sp(receive - .9, receive - .1, t) * (1 - sp(receive + 1.1, receive + 2.2, t));
        const lay = sp(walk + 3.4, put, t) * (1 - sp(put + .7, put + 1.5, t));   // 把手伸到火上時身體往前傾
        P.p.bend = .17 * bow + .22 * lay; P.p.lean = .06 * bow + .12 * lay;
        const pass = sp(receive + .1, receive + 1.1, t), carry = sp(receive + 1.2, receive + 2.2, t);
        const pAt = P.toWorld(V(.05, 1.02, .34));
        const dishAt = ground.clone().lerp(mine, pick).lerp(share, pass).lerp(pAt, carry);
        setProp(W, 'plainbowl', dishAt).rotation.y = -.6;
        const filled = sp(pour + .1, pour + 2.0, t), used = sp(walk + 2.9, walk + 3.2, t);
        if (filled > 0) setProp(W, 'handmeal', dishAt.clone().add(V(0, .026, 0))).scale.set(.45 + .65 * filled, Math.max(.02, filled * 1.7 * (1 - .55 * used)), .45 + .65 * filled);

        // ── 窮人的手 ──
        const palms = (k) => {   // 空空的兩隻手：先併著，慢慢打開
          for (const [n, s] of [['L', 1], ['R', -1]]) localHand(M, n, s * mix(.045, .17, k), mix(1.00, 1.08, k), mix(.25, .33, k), [-s * .12, mix(.45, .05, k), 1], [-s * .2, 1, mix(-.1, .15, k)], mix(.95, .06, k));
        };
        const under = (p, n, k, side = 0) => {   // 手心朝上托在碗底
          const s = n === 'L' ? 1 : -1, at = dishAt.clone().addScaledVector(p.vec(V(1, 0, 0)), s * side).add(V(0, -.004, 0));
          hand(p, n, at, p.vec(V(-s * .25, 0, 1)), V(0, 1, 0), .18); p.p.hands[n].mix = k;
        };
        const tip = sp(pour - .5, pour + .1, t) * (1 - sp(pour + 2.1, pour + 2.6, t));
        const belt = M.toWorld(V(...BELT)), out = M.toWorld(V(-.17, 1.16, .34));
        const th = -1.75 * tip, axis = M.vec(V(0, 0, 1)), up = UP.clone().applyAxisAngle(axis, th);
        const reach = sp(back + .15, back + .95, t), take = sp(back + 1.05, back + 1.85, t), open = t > back + 2.25;
        const overAt = dishAt.clone().add(V(0, .17, 0)).addScaledVector(up, -.125);
        const stow = sp(pour + 2.7, pour + 3.5, t);
        const bagAt = belt.clone().lerp(out, take).lerp(overAt, sp(pour - .95, pour - .35, t) * (1 - sp(pour + 2.2, pour + 2.8, t))).lerp(belt, stow);

        if (t < cut + 1.9) {
          const open2 = sp(.5, 3.0, t), drop = sp(cut + .1, cut + .9, t);
          if (drop < 1) { palms(open2); for (const n of 'LR') M.p.hands[n].mix = 1 - drop; }
          if (t > cut + .8) under(M, 'L', sp(cut + .9, cut + 1.9, t));
        } else if (t < receive + 1.5) under(M, 'L', 1 - sp(receive + .9, receive + 1.5, t));

        if (t > back + .15 && t < pour + 3.9) {
          const grabAt = bagAt.clone().addScaledVector(up, .062).add(turned(M, -.036, 0, 0));
          hand(M, 'R', grabAt, M.vec(V(0, -.15, 1)), M.vec(V(1, 0, 0)).applyAxisAngle(axis, th), .72);
          M.p.hands.R.mix = reach * (1 - sp(pour + 3.4, pour + 3.9, t));
          if (!hung(t)) {
            const bag = setProp(W, open ? 'pouchopen' : 'pouch', bagAt);
            bag.quaternion.setFromAxisAngle(axis, th).multiply(bag.quaternion.clone().setFromAxisAngle(UP, M.p.yaw));
            if (t >= pour && t < pour + 2.0) stream(W, 'meal', bagAt.clone().addScaledVector(up, .128), dishAt.clone().add(V(0, .035, 0)), .011, '#f1e7d0');
          }
        }
        // 倒完，兩隻手一起把碗遞出去
        const both = sp(pour + 3.6, receive - .1, t) * (1 - sp(receive + .9, receive + 1.5, t));
        if (both > 0 && t > pour + 3.9) under(M, 'R', both, .02);

        // ── 祭司的手：兩隻手接，左手托著走，右手抓一把放到火上 ──
        const taking = sp(receive - .8, receive, t);
        if (t > receive - .8) under(P, 'L', taking, .055);
        const rSide = taking * (1 - sp(walk + .1, walk + .8, t));
        if (rSide > 0) under(P, 'R', rSide, .055);
        if (t >= walk + 2.3 && t < put + 1.4) {
          const dip = dishAt.clone().add(V(0, .06, 0)), lifted = P.toWorld(V(-.2, 1.28, .3)), fire = V(1.08, 1.53, .2);
          const g = sp(walk + 2.3, walk + 2.9, t), up2 = sp(walk + 3.1, walk + 3.6, t), ext = sp(walk + 3.5, put, t);
          const at = P.toWorld(V(-.2, 1.02, .3)).lerp(dip, g).lerp(lifted, up2).lerp(fire, ext);
          hand(P, 'R', at, P.vec(V(0, -.45, 1)), V(0, -1, 0), mix(.75, .15, sp(put, put + .35, t)));
          P.p.hands.R.mix = sp(walk + 2.3, walk + 2.7, t) * (1 - sp(put + .7, put + 1.4, t));
          if (t > walk + 2.95 && t < put + .15) {
            const fall = sp(put - .02, put + .15, t);
            setProp(W, 'handmeal', at.clone().add(V(0, -.04 - .1 * fall, 0)), 1).scale.set(.72, 3.2 * (1 - .5 * fall), .72);
          }
        }

        // 抓起來、放下去的路上掉幾粒細麵
        for (let i = 0; i < 14; i++) {
          const born = walk + 3.0 + i * .07, age = t - born; if (age < 0 || age > .55) continue;
          const g = sp(walk + 3.1, walk + 3.6, born), e = sp(walk + 3.5, put, born);
          const from = dishAt.clone().add(V(0, .06, 0)).lerp(P.toWorld(V(-.2, 1.28, .3)), g).lerp(V(1.08, 1.53, .2), e);
          from.add(V((rnd(i, 1) - .5) * .09, -.05 - 1.6 * age * age, (rnd(i, 2) - .5) * .09));
          setProp(W, 'handmeal', from, 10 + i).scale.set(.11, 1.1, .11);
        }
        watch(M, t < back + .1 ? V(2.2, 1.1, 2.6) : dishAt, t);
        if (t < cut) M.p.look = [.05, mix(.45, -.02, sp(2.6, 4.2, t))];
        if (t > receive + 1.6) watch(M, V(.5, 2.1, .2), t);
        if (t < walk + .2) watch(P, t < receive - .2 ? V(3.95, 1.2, .9) : dishAt, t); else if (t > walk + 2) watch(P, V(0, 1.5, .1), t);
      },
      shots: [
        shot(0, cut, [[2.4, 1.62, 2.0], [4.1, 1.3, .94], 41], [[1.75, 1.75, 2.5], [4.12, 1.32, .94], 35], [[2.1, 1.7, 2.7], [4.1, 1.28, .92], 48], [[1.6, 1.9, 3.4], [4.15, 1.3, .92], 46]),
        shot(cut, back, [[3.0, 1.75, 3.45], [4.9, 1.2, 1.25], 33], [[3.9, 1.52, 2.55], [4.97, 1.06, 1.36], 27], [[2.6, 2.0, 4.2], [4.9, 1.15, 1.25], 40], [[3.45, 1.65, 3.2], [4.95, 1.1, 1.35], 34]),
        shot(back, pour - .7, [[2.3, 1.75, 3.55], [3.85, 1.0, .95], 36], [[2.4, 1.7, 3.3], [3.9, 1.04, .95], 34], [[1.7, 2.1, 4.8], [3.9, 1.0, .95], 44]),
        shot(pour - .7, receive - 1.3, [[2.75, 1.72, 2.55], [3.85, 1.2, .93], 28], [[2.85, 1.68, 2.4], [3.83, 1.18, .93], 27], [[2.3, 2.0, 3.6], [3.85, 1.18, .93], 36]),
        shot(receive - 1.3, walk, [[2.9, 1.75, 4.4], [3.3, 1.1, .9], 31], [[3.0, 1.7, 4.25], [3.3, 1.1, .9], 30], [[3.4, 2.1, 6.0], [3.4, 1.05, .9], 43]),
        shot(walk, walk + 2.5, [[1.3, 2.35, 5.0], [1.1, 1.25, .5], 35], [[1.0, 2.3, 4.7], [.6, 1.35, .3], 35], [[2.6, 2.7, 6.4], [1.9, 1.3, .5], 46]),
        shot(walk + 2.5, put + 2.0, [[1.95, 2.2, 2.35], [1.2, 1.34, .24], 34], [[1.85, 2.15, 2.15], [1.18, 1.36, .23], 32], [[2.2, 2.4, 3.2], [1.35, 1.3, .25], 46]),
        shot(put + 2.0, last, [[1.0, 2.35, 5.0], [.25, 1.45, .3], 35], [[.8, 2.3, 4.5], [0, 1.6, .2], 35], [[2.3, 2.7, 6.4], [1.15, 1.5, .3], 46]),
        shot(last, len, [[-1.45, 1.95, -.05], [-5.25, 1.3, -.3], 37], [[-1.75, 1.9, -.05], [-5.25, 1.36, -.3], 36], [[-.6, 2.1, -.25], [-5.25, 1.2, -.3], 56]),
      ],
    };

    // 最後一鏡：官長在左、窮人在右，站在壇西邊面向煙（臉朝太陽那一側），慢慢抬頭；爸爸搭著孩子的肩
    function together(t, c, W) {
      const { poor: M, ruler: R, dad, boy } = W;
      W.show(M, R, dad, boy);
      const east = H - .32;
      stand(R, -5.25, .95, east, c, 3); stand(M, -5.25, -.1, east - .05, c, 0); stand(dad, -5.35, -1.12, east + .05, c, 1); stand(boy, -5.02, -1.55, east, c, 2);
      for (const [i, p] of [R, M].entries()) {
        for (const [n, s] of [['L', 1], ['R', -1]]) localHand(p, n, s * .035, 1.0 + .004 * Math.sin(c * 1.4 + i), .2, [-s * .85, .15, .5], [-s, 0, -.2], .5);
        const rise = sp(last + .5 + i * .35, last + 3.4 + i * .35, t);
        p.p.lean = mix(.07, -.05, rise); p.p.bend = mix(.04, -.04, rise); p.p.look = [.03 * Math.sin(c * .5 + i * 2), mix(.45, -.45, rise) - .02 * Math.sin(c * .8 + i)];
      }
      // 爸爸的左手放在孩子肩上
      hand(dad, 'L', boy.toWorld(V(-.13, boy.rest.upR.y + .045, -.02)), dad.vec(V(1, -.25, .25)), V(0, -1, 0), .4);
      const ask = sp(S.b4[0] - .2, S.b4[0] + .4, t) * (1 - sp(S.f4[0] + .9, S.f4[0] + 1.7, t));
      const toDad = gaze(boy, V(-5.35, 1.65, -1.12)), toBoy = gaze(dad, V(-5.02, 1.0, -1.55));
      boy.p.look = [mix(0, toDad[0] * .75, ask), mix(-.24, toDad[1] * .85, ask) + .06 * nods(t, S.b4)];
      const answer = sp(S.f4[0] - .3, S.f4[0] + .3, t) * (1 - sp(S.f4[1] + .2, S.f4[1] + 1.0, t));
      dad.p.look = [toBoy[0] * .7 * answer, mix(-.2, toBoy[1] * .7, answer) + .06 * nods(t, S.f4)];
    }
  },
};
