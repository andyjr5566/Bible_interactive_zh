// 上壇、洗：兩位祭司一前一後把肉塊、脂油擺到柴上；再來是一雙手倒水洗腿，只看得到手，不說是誰。
import { V, cues, sp, mix, stroll, route, carry, clamp, rnd, H } from '../../../film/kit.js';
import { marks } from './e.js';
import { drape, spread } from './f.js';
const EAST = [1.56, .20], NORTH = [.32, -1.62], NORTH2 = [-.36, -1.62], TUB = [5.0, 4.0];
/** 肉塊在柴上的位置：[x, 高（底）, z, 轉] */
const ON = { chunk0: [.32, 1.372, -.66, 0], fat0: [.66, 1.452, .20, 0], loin0: [.42, 1.452, .52, H], ribs0: [-.36, 1.352, -.62, 0] };
export default {
  id: 'h', name: '上壇、洗', light: 'day', bed: { fire: .3 },
  build(D) {
    const q = cues(D, 3.3); q.say('p1', 0); const S = q.S, put1 = 6.3, put2 = 8.2, cut1 = 4.3, cut2 = 9.9, put3 = 11.6, wash = 13.4; q.wait(wash + .9 - q.t, 'place'); q.say('p2', 1.9); const len = q.t, pour = [wash + 1.1, wash + 6.2], cut3 = wash + 4.0; let at0 = [1.5, 0];
    const north = route([4.6, -.95], [3.2, -1.25], [2.0, -1.85], NORTH), east = route([5.0, -.85], [3.7, -.42], [2.6, .10], EAST);
    /** 捧著東西走到壇邊以後：抬過壇的邊，往前送，放在柴上，手再收回來 */
    const offer = (W, pup, key, t, T, w, arr = T - 1.35) => {
      const p = pup.p, n = key.slice(0, -1), o = W.prop(n, 0), [x, y, z] = ON[key], lift = sp(arr - 1.1, arr, t), out = sp(T - 1.1, T - .15, t), down = sp(T - .45, T, t), push = sp(T - .15, T + .25, t), back = sp(T + .3, T + 1.2, t), k = 1 - sp(T + .95, T + 1.6, t), e = out * (1 - back);
      p.lean = .24 * e; p.bend = .05 + .40 * e; p.y = .03 * e; p.look = [0, .26]; const c = pup.toWorld(V(0, mix(.98, 1.465, lift), mix(.40, .77, out))); c.y = mix(c.y, y, down); const hand = c.y + .075 + .10 * sp(T + .05, T + .35, t) + .02 * back - p.y;
      const open = sp(T + .05, T + .35, t); carry(pup, null, [0, hand, mix(.40, .77, out) + .04 * push - .46 * back], { w: w + .06 * open, mixK: k }); for (const m of ['L', 'R']) p.hands[m].pole = pup.vec(V(m === 'L' ? 1 : -1, mix(-.6, .9, lift), mix(-.6, .1, lift)));
      c.x = mix(c.x, x, push); c.z = mix(c.z, z, push); o.position.copy(c); o.rotation.y = p.yaw;
    };
    return { S, stops: q.stops, len, shade: () => at0,
      sfx: [{ at: .5, n: 'steps', v: .3 }, { at: put1, n: 'log', v: .3 }, { at: put1 + .3, n: 'flare', v: .25 }, { at: put2, n: 'log', v: .25 }, { at: put2 + .3, n: 'flare', v: .35 }, { at: put3, n: 'log', v: .3 }, { at: pour[0], n: 'pour', v: .5 }, { at: cut3 + .2, n: 'splash', v: .25 }],
      act(t, c, W) {
        const { priest: A, priest2: B } = W; this.wash = t >= wash; at0 = this.wash ? TUB : [1.5, 0]; const hot = [put1, put2, put3].reduce((s, d) => s + Math.exp(-(((t - d - .6) / .5) ** 2)) * .14, 0);
        marks(W); W.world.altar({ fire: 1.0 + hot, smoke: 1.1, logs: true });
        if (!this.wash) {
          W.show(A, B); for (const p of [A, B]) p.p.breath = Math.sin(c * 1.4 + (p === B ? 2 : 0));
          spread(W, t < cut2 ? ['chunk0', 'fat0'] : ['chunk0', 'fat0', 'loin0', 'ribs0']);
          if (t < cut2) {
            stroll(A.p, north, -1.6, put1 - 1.55, t, { to: 0, stride: .54 }); offer(W, A, 'chunk0', t, put1, .225, put1 - 1.75);
            stroll(B.p, east, -.9, put2 - 1.5, t, { to: -H, stride: .54 }); offer(W, B, 'fat0', t, put2, .19, put2 - 1.75);
          } else {
            for (const k of ['chunk0', 'fat0', 'loin0']) { const o = W.prop(k.slice(0, -1), 0), [x, y, z, r] = ON[k]; o.position.set(x, y, z); o.rotation.y = r; } W.prop('fat', 0).rotation.y = -H;
            Object.assign(A.p, { x: NORTH2[0], z: NORTH2[1], yaw: 0 }); offer(W, A, 'ribs0', t, put3, .275, cut2); Object.assign(B.p, { x: 2.3, z: .3, yaw: -H }); B.p.look = [0, .2];
          }
        } else {
          // 木盆、水、木雕的腿；人在畫面外，只有手和袖口伸進來
          const P = W.priestB, tilt = sp(pour[0] - .7, pour[0] + .5, t) * (1 - sp(pour[1], pour[1] + 1.1, t)), flow = sp(pour[0], pour[0] + .5, t) * (1 - sp(pour[1] + .1, pour[1] + .5, t)), fill = sp(pour[0], pour[1] + .5, t); W.show(P);
          const tub = W.prop('tub', 7), lv = .185 - .075 * (1 - fill); tub.position.set(TUB[0], 0, TUB[1]); W.part(tub, 'tub_w').position.y = lv - .185;
          const leg = W.prop('leg', 0); leg.position.set(TUB[0] - .03, .13, TUB[1] - .02); leg.rotation.set(-.30, -1.05, 0, 'YXZ');
          Object.assign(P.p, { x: TUB[0] + 1.02, z: TUB[1] + .22, yaw: -H, lean: .38, bend: .46 }); P.p.kneel = 1; P.p.look = [0, .3];
          const jug = W.prop('jug', 7), th = .72 + .50 * tilt + .02 * Math.sin(c * 1.3), lip = V(TUB[0] + .10 + .09 * (1 - tilt), .53 + .12 * (1 - tilt) + .004 * Math.sin(c * 1.7), TUB[1] + .03), R = (x, y) => V(x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th), 0), o = lip.clone().sub(R(-.06, .355));
          jug.position.copy(o); jug.rotation.set(0, 0, th, 'YXZ'); this.jug = { o, R };
          const hd = o.clone().add(R(.150, .27)), under = R(0, -1), fg = V(-.18, -.10, -1).normalize();
          P.p.hands.R = { at: hd.clone().add(V(.055, .03, 0)), f: V(-1, -.35, .15).normalize(), n: V(-.25, -.8, .3).normalize(), pole: V(.5, .2, -.8) }; P.p.curl.R = .72; P.p.hands.L = { at: o.clone().addScaledVector(under, .034).addScaledVector(fg, -.075), f: fg, n: under.clone().negate(), pole: V(.5, -.6, .8) }; P.p.curl.L = .14;
          if (flow > 0) W.spray('water', (i) => {
            const hit = .268, S1 = Math.sqrt((lip.y - hit) / 4.9);   // 水落在腿上，再濺開、流進盆裡
            if (i < 40) { const u = (i / 40 + t * 2.1) % 1, s = u * S1, on = u < sp(pour[0], pour[0] + .35, t) * 1.01 && u > sp(pour[1] + .1, pour[1] + .4, t) - .001 ? 1 : 0; return [lip.x - .32 * s + (rnd(i) - .5) * .005, lip.y - 4.9 * s * s, lip.z + (rnd(i, 1) - .5) * .005, .016 - .002 * u, .8 * on, i]; }
            const u = (rnd(i) + t * 1.9) % 1, a = rnd(i, 2) * 6.283, d = .01 + (.06 + .08 * rnd(i, 3)) * u; return [lip.x - .32 * S1 + Math.cos(a) * d, hit + (.03 + .04 * rnd(i, 4)) * 4 * u * (1 - u) - (hit - lv) * u * u, lip.z + Math.sin(a) * d, .0035 + .003 * rnd(i, 5), .9 * (1 - u * .7) * flow, i]; }, t);
        }
      },
      late(t, c, W) { if (this.wash) return drape(W.priestB); for (const p of [W.priest, W.priest2]) { const k = clamp(p.p.lean * 12); if (k > 0) drape(p, .03, k); } },
      shots: [
        { t: [-9, cut1], from: [[.9, 1.75, 5.0], [2.3, 1.0, -.4], 38], to: [[1.1, 1.8, 4.7], [1.5, 1.05, -.4], 38], focus: 'priest', tall: { from: [[1.7, 1.8, 5.8], [3.05, 1.0, -.4], 50], to: [[1.7, 1.85, 5.5], [2.1, 1.05, -.4], 50] } },
        { t: [cut1, cut2], from: [[1.75, 2.25, 3.6], [.75, 1.18, -.3], 37], to: [[1.45, 2.25, 3.3], [.6, 1.22, -.3], 37], focus: [.3, 1.35, 0], tall: { from: [[1.5, 2.3, 4.2], [.75, 1.15, -.3], 48], to: [[1.3, 2.3, 3.9], [.6, 1.15, -.3], 48] } },
        { t: [cut2, wash], from: [[.55, 2.1, 2.3], [0, 1.32, -.45], 34], to: [[.4, 2.05, 2.1], [0, 1.32, -.45], 34], focus: [0, 1.4, -.4], tall: { from: [[.4, 2.2, 2.9], [0, 1.28, -.45], 46], to: [[.3, 2.15, 2.7], [0, 1.28, -.45], 46] } },
        { t: [wash, cut3], from: [[4.80, .72, 5.75], [5.02, .33, 4], 28], to: [[4.82, .70, 5.6], [5.02, .33, 4], 28], focus: [5, .3, 4.1], tall: { from: [[4.85, .88, 6.1], [5.04, .36, 4], 42], to: [[4.87, .85, 6.0], [5.04, .36, 4], 42] } },
        { t: [cut3, 99], from: [[4.35, .86, 5.15], [5.0, .33, 4], 30], to: [[4.42, .82, 5.1], [5.0, .33, 4], 30], focus: [4.95, .2, 4], tall: { from: [[4.40, .95, 5.6], [5.04, .34, 4], 42], to: [[4.47, .91, 5.5], [5.04, .34, 4], 42] } },
      ] };
  },
};
