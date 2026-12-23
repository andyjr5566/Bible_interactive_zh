// 一樣的地方：羊的後面幾步和公牛一樣，三個短鏡頭帶過——草蓆上的肉塊和羊皮、倒水洗腿、壇上全部在燒。
import { V, cues, sp, mix, rnd, H } from '../../../film/kit.js';
import { priestWaits } from './b.js';
import { marks } from './e.js';
import { drape } from './f.js';
import { smokeColumn } from './i.js';
const K = .62, N = 30, MAT = [.55, -3.55], TUB = [5.0, 4.0];   // K 羊的肉塊比牛小多少；N 這裡專用的編號，不會和公牛的弄混
/** 肉塊在草蓆上的位置：[東西, 第幾個, x, z, 轉] */
const CUTS = [['ribs', 0, -.56, -.20, 0], ['ribs', 1, -.56, .22, .04], ['leg', 0, -.27, -.22, 0], ['leg', 1, -.11, -.23, .03], ['leg', 2, .05, -.22, -.03], ['leg', 3, .21, -.23, .02], ['loin', 0, .40, -.21, 0], ['loin', 1, .56, -.20, .05], ['chunk', 0, -.22, .25, .05], ['chunk', 1, .07, .26, -.04], ['chunk', 2, .35, .25, .03], ['fat', 0, .60, .22, .1]];
const small = (W, n, i, k = K) => { const o = W.prop(n, N + i); o.scale.setScalar(k); return o; };
export default {
  id: 'n', name: '一樣的地方', light: 'day', bed: { fire: .3, wind: .24 },
  build(D) {
    const q = cues(D, 1.2); q.say('r6', .9); q.wait(1.9, 'fire'); q.say('r7', 2.6); const S = q.S, len = q.t;
    const cutW = S.r6[0] + 3.3, cutF = S.fire[0], pour = [cutW + .5, cutF + .2]; let at0 = MAT;
    return { S, stops: q.stops, lightAt: (t) => t < cutF ? 'day' : 'dusk',   /* 最後一個鏡頭換成傍晚 */
      len, shade: () => at0,
      sfx: [{ at: .5, n: 'pat', v: .22 }, { at: pour[0] - .1, n: 'pour', v: .45 }, { at: pour[0] + 1.6, n: 'splash', v: .22 }, { at: cutF + .3, n: 'flare', v: .4 }, { at: S.r7[0] + 1.8, n: 'flare', v: .22 }],
      act(t, c, W) {
        const part = this.part = t < cutW ? 0 : t < cutF ? 1 : 2;
        at0 = part === 0 ? MAT : part === 1 ? TUB : [1.6, .2]; marks(W, [.62, .62, .62]);
        if (part === 0) {
          W.world.altar({ fire: .8, smoke: .9 }); const m = W.prop('mat', N); m.position.set(MAT[0], .004, MAT[1]); m.scale.set(.82, 1, .82);
          for (const [n, i, x, z, r] of CUTS) { const o = small(W, n, i); o.position.set(MAT[0] + x, .004, MAT[1] + z); o.rotation.y = r; }
          const f = W.prop('fleece', N); f.position.set(MAT[0] + 1.17, .006, MAT[1] + .02); f.rotation.y = -.14;
        } else if (part === 1) {
          // 木盆、水、羊腿；人在畫面外，只有手和袖口伸進來
          W.world.altar({ fire: .8 }); const P = W.priestB, tilt = sp(pour[0] - .8, pour[0] + .4, t), flow = sp(pour[0], pour[0] + .4, t), fill = sp(pour[0], pour[1] + 1, t); W.show(P);
          const tub = W.prop('tub', N), lv = .185 - .075 * (1 - fill); tub.position.set(TUB[0], 0, TUB[1]); W.part(tub, 'tub_w').position.y = lv - .185;
          const leg = small(W, 'leg', 0, .74); leg.position.set(TUB[0] - .02, .155, TUB[1] - .02); leg.rotation.set(-.30, -1.05, 0, 'YXZ');
          Object.assign(P.p, { x: TUB[0] + 1.02, z: TUB[1] + .22, yaw: -H, lean: .38, bend: .46 }); P.p.kneel = 1; P.p.look = [0, .3];
          const jug = W.prop('jug', N), th = .72 + .50 * tilt + .02 * Math.sin(c * 1.3), lip = V(TUB[0] + .10 + .09 * (1 - tilt), .53 + .12 * (1 - tilt) + .004 * Math.sin(c * 1.7), TUB[1] + .03), R = (x, y) => V(x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th), 0), o = lip.clone().sub(R(-.06, .355));
          jug.position.copy(o); jug.rotation.set(0, 0, th, 'YXZ'); const hd = o.clone().add(R(.150, .27)), under = R(0, -1), fg = V(-.18, -.10, -1).normalize();
          P.p.hands.R = { at: hd.clone().add(V(.055, .03, 0)), f: V(-1, -.35, .15).normalize(), n: V(-.25, -.8, .3).normalize(), pole: V(.5, .2, -.8) }; P.p.curl.R = .72; P.p.hands.L = { at: o.clone().addScaledVector(under, .034).addScaledVector(fg, -.075), f: fg, n: under.clone().negate(), pole: V(.5, -.6, .8) }; P.p.curl.L = .14;
          if (flow > 0) W.spray('water', (i) => {
            const hit = .255, S1 = Math.sqrt((lip.y - hit) / 4.9);
            if (i < 40) { const u = (i / 40 + t * 2.1) % 1, s = u * S1, on = u < sp(pour[0], pour[0] + .35, t) * 1.01 ? 1 : 0; return [lip.x - .32 * s + (rnd(i) - .5) * .005, lip.y - 4.9 * s * s, lip.z + (rnd(i, 1) - .5) * .005, .016 - .002 * u, .8 * on, i]; }
            const u = (rnd(i) + t * 1.9) % 1, a = rnd(i, 2) * 6.283, d = .01 + (.06 + .08 * rnd(i, 3)) * u; return [lip.x - .32 * S1 + Math.cos(a) * d, hit + (.03 + .04 * rnd(i, 4)) * 4 * u * (1 - u) - (hit - lv) * u * u, lip.z + Math.sin(a) * d, .0035 + .003 * rnd(i, 5), .9 * (1 - u * .7) * flow, i]; }, t);
        } else {
          // 傍晚：全部在壇上燒，煙直直往上
          const up = sp(cutF, S.r7[0] + 2, t); W.world.altar({ fire: 1.32 + .08 * Math.sin(c * .9), smoke: mix(2.2, 3.2, up), up: mix(.5, 1, up) }); smokeColumn(W, c, up);
          priestWaits(W, c, -1.15, 2.30, 2.45); W.priest.p.look = [-.05, .02 - .16 * sp(S.r7[0] + .6, S.r7[0] + 3, t)];
          for (const [n, i, x, y, z, r] of ONTOP) { const o = small(W, n, i); o.position.set(x, y, z); o.rotation.y = r; }
        }
      },
      late(t, c, W) { if (this.part === 1) drape(W.priestB); },
      shots: [
        { t: [-9, cutW], from: [[2.35, 1.55, -1.75], [.85, .05, -3.50], 36], to: [[2.05, 1.45, -1.70], [.80, .05, -3.50], 36], focus: [.8, .1, -3.4], tall: { from: [[1.12, 3.75, -1.3], [.91, .0, -3.40], 57], to: [[1.02, 3.62, -1.34], [.91, .0, -3.40], 57] } },
        { t: [cutW, cutF], from: [[4.80, .72, 5.75], [5.02, .33, 4], 28], to: [[4.83, .69, 5.5], [5.02, .33, 4], 28], focus: [5, .3, 4.1], tall: { from: [[4.85, .88, 6.1], [5.04, .36, 4], 42], to: [[4.88, .84, 5.9], [5.04, .36, 4], 42] } },
        { t: [cutF, 99], from: [[3.35, 2.85, 3.15], [-.38, 1.50, .42], 40], to: [[5.3, 1.35, 4.8], [-.35, 2.5, .6], 46], focus: [.3, 1.5, .4], ap: .5, tall: { from: [[5.0, 2.7, 5.0], [-.55, 1.9, .95], 56], to: [[6.2, 1.4, 5.5], [-.4, 2.8, .85], 58] } },
      ] };
  },
};
/** 壇上：[東西, 第幾個, x, 高（底）, z, 轉] */
const ONTOP = [['chunk', 0, .34, 1.40, -.42, 0], ['ribs', 0, -.34, 1.40, -.45, 0], ['loin', 0, .45, 1.452, .45, H], ['fat', 0, .60, 1.452, .12, -H], ['leg', 0, -.10, 1.452, .30, .4], ['leg', 1, -.42, 1.452, .35, -.2]];
