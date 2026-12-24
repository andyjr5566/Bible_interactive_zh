import * as T from 'three';
import { V, cues, sp, lin, mix, route, stroll, rnd, H } from '../../../film/kit.js';
import { stand, face, bowl, dab, point, fingerBlood, longWalk } from '../stage.js';
import { fill, daub } from '../stage-cd.js';

// 鏡頭進門以後都在北邊；大祭司站在香壇北邊彈血，臉和右手朝著鏡頭
const BY = [-22.2, -.75];
const walk = route([-14, -.55], [-17, -.55], [-20, -.45], [-21.5, -.55], BY);
const flicks = [10.4, 11.15, 11.9, 12.9, 13.9, 14.9, 15.9];
const signs = [[1, -1], [1, 1], [-1, 1], [-1, -1]], positions = [[-22.3, -.66], [-22.04, .52], [-23.04, .5], [-23.04, -.5]];
const starts = [18.3, 21.6, 24.6, 27.6], dur = 1.7;
const paths = [route(positions[0], [-21.9, -.3], positions[1]), route(positions[1], [-22.55, .72], positions[2]), route(positions[2], [-23.14, 0], positions[3])];
const yaws = positions.map((p, i) => (i ? face(...p, -22.55, 0) : 0));   // 第一個角側身抹，手和角都看得到
const shot = (a, b, from, to, tallFrom, tallTo, ap = .25) => ({ t: [a, b], from, to, tall: { from: tallFrom, to: tallTo }, focus: from[1], ap });

export default {
  id: 'd', name: '走進會幕', light: 'tent', bed: { wind: .025, fire: .06, bgm: 0 },
  build(D) {
    const q = cues(D, .8); q.say('n3', .9); q.say('v3', 1.3); q.say('n4', 10); const S = q.S, len = q.t;
    let now = 0;
    return {
      S, stops: q.stops, len, shade: () => (now >= 17 && now < 20.9 ? [60, 0] : [-21, 0]), sfx: [{ at: 1, n: 'steps', v: .20 }, { at: 5, n: 'steps', v: .17 }, ...flicks.map((at) => ({ at, n: 'pat', v: .2 }))],
      act(t, c, W) {
        now = t; const P = W.high; W.show(P); const tent = W.tent({ inside: true }); W.world.altar({ fire: 0, smoke: 0 }); W.world.hide('cloud');
        if (t < 9.5) longWalk(P.p, walk, .2, 9.0, t, { stride: .55, to: -H });
        else if (t < 17) stand(P, ...BY, -H, c, 2);
        else if (t < starts[0]) { const k = sp(17, 18, t); stand(P, mix(BY[0], positions[0][0], k), BY[1], mix(-H, 0, k), c, 2); P.p.walk = k > 0 && k < 1 ? { phase: k * 1.6, stride: .3, amt: Math.sin(k * Math.PI) } : null; }
        else {
          let j = 0; while (j < 3 && t >= starts[j + 1]) j++;
          if (j < 3 && t > starts[j] + dur) stroll(P.p, paths[j], starts[j] + dur, starts[j + 1], t, { stride: .46, from: yaws[j], to: yaws[j + 1], turn: .6 });
          else stand(P, ...positions[j], yaws[j], c, 2);
        }
        // 補光：讓鏡頭這一邊的臉和白衣服看得見
        fill(W, V(Math.max(-22.4, P.p.x - .5), 2.15, -1.75), t < 4.8 ? .25 * sp(2.5, 4.8, t) : t < 9.5 ? .55 : t < 17 ? .5 : .32);
        const at = bowl(W, P, c), hs = signs.map(([x, z]) => ({ at: V(W.tentAt.incense.x + x * .262, 1.0, z * .26), out: V(x, .5, z).normalize() }));
        // 第一個角抹在朝著鏡頭的那一面，量模型上角的表面
        const hit = new T.Raycaster(V(W.tentAt.incense.x, .975, -.255), V(1, 0, 0), 0, .5).intersectObject(tent.getObjectByName('incense'), true)[0];
        if (hit) hs[0] = { at: hit.point, out: V(-1, .25, -.35).normalize() };
        if (t < 17) {
          const i = flicks.findIndex((a) => t >= a - .55 && t < a + .2);
          if (i >= 0) {
            const f = flicks[i], dip = at.clone().add(V(0, .065, 0)), ready = P.toWorld(V(-.2, 1.21, .31)), end = P.toWorld(V(-.18, 1.3, .48));
            const tip = t < f - .28 ? ready.clone().lerp(dip, sp(f - .55, f - .28, t)) : t < f - .13 ? dip.clone().lerp(ready, sp(f - .28, f - .13, t)) : t < f + .06 ? ready.clone().lerp(end, sp(f - .13, f + .02, t)) : end.clone().lerp(ready, sp(f + .06, f + .2, t));
            const out = sp(f - .12, f + .02, t) * (1 - sp(f + .06, f + .2, t)), dipping = sp(f - .5, f - .3, t) * (1 - sp(f - .24, f - .13, t));
            point(P, tip, P.vec(V(0, mix(mix(.45, -.15, out), -.8, dipping), 1)), P.vec(V(1, 0, 0)));
          } else point(P, P.toWorld(V(-.2, 1.21, .31)), P.vec(V(0, .45, 1)), P.vec(V(1, 0, 0)));
          if (t < 9.5) delete P.p.hands.R;
          else if (t < 9.9) P.p.hands.R.mix = sp(9.5, 9.9, t);
          P.p.look = [0, .12 + .2 * sp(12.6, 13.2, t)];
          // 彈出去的小點落在幔子前的地上，留著
          if (t >= flicks[0]) {
            W.spray('drops', (n) => {
              const j = Math.floor(n / 5), m = n % 5; if (j >= flicks.length || t < flicks[j]) return [0, -9, 0, 0, 0, 0];
              const a = flicks[j], u = lin(a + m * .018, a + .42 + m * .018, t), from = V(-22.68, 1.3, -.95);
              const to = V(-23.02 - .22 * rnd(n, 2), .016, -.95 + .46 * (rnd(n, 5) - .5)), p = from.lerp(to, u); p.y += .16 * Math.sin(Math.PI * u);
              return [p.x, p.y, p.z, .017 + .01 * rnd(n, 7), 1, n];
            }, t);
          }
        } else {
          if (t < 17.6) { point(P, P.toWorld(V(-.2, 1.21, .31)), P.vec(V(0, .45, 1)), P.vec(V(1, 0, 0))); }
          const i = starts.findIndex((a) => t >= a && t < a + dur);
          if (i >= 0) { const u = (t - starts[i]) / dur, lean = sp(0, .25, u) * (1 - sp(.82, 1, u)); P.p.bend = .3 * lean; P.p.lean = .12 * lean; daub(P, at, hs[i], t - starts[i], dur); P.p.look = [0, .35]; }
          // 香壇的角上一小抹
          hs.forEach((h, i) => { if (t >= starts[i] + dur * .72) dab(W, h, i, 1.8); });
        }
      },
      late(t, c, W) { if (flicks.some((a) => t >= a - .34 && t < a + .02) || starts.some((a) => t >= a + dur * .22 && t < a + dur * .8)) fingerBlood(W, W.high); },
      shots: [
        shot(0, 4.8, [[-12.8, 1.85, -.55], [-15, 1, -.55], 48], [[-15, 1.85, -.55], [-18, 1, 0], 41], [[-11.8, 2.3, -.55], [-15, 1, -.55], 54], [[-14.3, 2.25, -.55], [-18, 1, 0], 52]),
        shot(4.8, 9.5, [[-23.15, 1.85, -1.75], [-19.6, 1.1, -.35], 42], [[-23.15, 1.8, -1.95], [-21.4, 1.15, -.55], 42], [[-23.2, 2.0, -1.5], [-19.6, 1.0, -.4], 56], [[-23.2, 1.95, -1.9], [-21.6, 1.05, -.6], 58]),
        shot(9.5, 17, [[-22.3, 1.75, -2.08], [-21.95, 1.04, -.75], 68], [[-22.15, 1.95, -2.08], [-22.15, .84, -.8], 68], [[-22.6, 2.0, -2.08], [-22.55, 1.0, -.75], 80], [[-22.75, 2.15, -2.08], [-22.7, .82, -.75], 80]),
        shot(17, 20.9, [[-23.12, 2.02, .08], [-22.26, 1.17, -.48], 56], [[-23.05, 1.95, .1], [-22.31, 1.08, -.42], 50], [[-23.15, 2.15, .4], [-22.28, 1.12, -.46], 62], [[-23.12, 2.08, .34], [-22.32, 1.06, -.42], 57]),
        shot(20.9, len, [[-20.55, 2.45, -1.95], [-22.5, .8, 0], 46], [[-20.75, 2.35, -1.85], [-22.55, .85, 0], 43], [[-19.7, 3.3, -2.1], [-22.55, .75, .05], 52], [[-19.9, 3.2, -2.05], [-22.55, .75, .05], 50]),
      ],
    };
  },
};
