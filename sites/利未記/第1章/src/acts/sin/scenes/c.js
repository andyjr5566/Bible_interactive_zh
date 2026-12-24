import { V, cues, sp, lin, mix, route } from '../../../film/kit.js';
import { dab, horn } from '../stage.js';
import { redLine, glow } from '../stage-cd.js';

const labels = ['百姓和官長', '全會眾', '大祭司'], lines = ['oa', 'ob', 'oc'];
const DUR = [2.2, 3.6, 3.6];                 // 紅線走多久
const total = (i) => DUR[i] + 3.6;           // 鏡頭跟出去、停一下、回到原來的位置

// 三種畫面各排一次：p 中間那個人、th 鏡頭在他的哪個方向（0 東、90 南）、s 人和人的間距
const LAYOUT = {
  wide: { p: [7.15, 4.0], th: 55, s: 2.2, yaw: 11, near: [8.2, 2.3, 1.0, 29], stop: [12, 4.5, 1.65, 29.5], follow: [1, -.1, 30] },
  tall: { p: [7.3, 7.3], th: 26, s: 1.6, yaw: 2.5, near: [9.0, 2.9, .55, 38], stop: [13, 4.5, .63, 42.3], follow: [1.45, -1.3, 44] },
  flat: { p: [7.15, 4.0], th: 55, s: 3.2, yaw: 11, near: [8.5, 2.2, .8, 29], stop: [17, 3.2, -1.26, 32.6], follow: [1.15, -1.7, 36] },
};
function plan(L) {
  const c = Math.cos(L.th * Math.PI / 180), n = Math.sin(L.th * Math.PI / 180);
  // 從鏡頭看，由左到右：百姓、長老、大祭司
  const at = [-1, 0, 1].map((k) => [L.p[0] + k * L.s * n, L.p[1] - k * L.s * c]);
  const feet = at.map(([x, z]) => [x - .45 * c, z - .45 * n]);
  const paths = [
    route(feet[0], [(feet[0][0] + 1.35) / 2 + .2, (feet[0][1] + .9) / 2 + .2], [1.35, .9]),
    route(feet[1], [4.0, .2], [3.0, -1.7], [1.2, -2.35], [-2, -2.35], [-7, -2.35], [-11.5, -1.1], [-14.4, -.35], [-18, -.35], [-23.05, -.35]),
    route(feet[2], [4.6, -2.2], [2.0, -2.75], [-2, -2.75], [-7, -2.75], [-11.5, -1.5], [-14.4, -.72], [-18, -.72], [-23.05, -.72]),
  ];
  // yaw：鏡頭往帳幕那邊多轉幾度（三個人跟著偏右），香壇才進得了畫面
  const view = ([d, h, y, fov], yaw = 0) => { const a = (L.th - yaw) * Math.PI / 180, x = L.p[0] + d * c, z = L.p[1] + d * n; return [[x, h, z], [x - d * Math.cos(a), y, z - d * Math.sin(a)], fov]; };
  return { at, paths, yaw: Math.atan2(c, n), near: view(L.near), stop: view(L.stop, L.yaw), follow: L.follow };
}
const PLANS = Object.fromEntries(Object.entries(LAYOUT).map(([k, L]) => [k, plan(L)]));
const layout = () => { const e = document.getElementById('lb-stage'), a = e ? e.clientWidth / e.clientHeight : 2; return a < .8 ? 'tall' : a > 2.7 ? 'flat' : 'wide'; };
const blend = (a, b, k) => [a[0].map((v, i) => mix(v, b[0][i], k)), a[1].map((v, i) => mix(v, b[1][i], k)), mix(a[2], b[2], k)];

/** 鏡頭跟著紅線走：線頭在畫面中間偏上，走到了就看清楚壇的四個角 */
function chase(P, i, d) {
  const k = sp(.3, .3 + DUR[i], d), [x, z] = P.paths[i].at(P.paths[i].L * k), [far, drop, fov] = P.follow;
  const end = sp(.75, 1, k), inc = i > 0;
  const tx = mix(x, inc ? -22.55 : 0, end), tz = mix(z, 0, end);
  // 香壇很小，走到了就靠近一點
  const near = inc ? mix(1, .62, end) : 1, off = (inc ? [2.4, 5.8, 9.8] : [6.2, 4.6, 7.4]).map((v) => v * near);
  return [[tx + off[0] * far, off[1] * far, tz + off[2] * far], [tx, (inc ? .8 : 1.0) + drop, tz], fov];
}

const wide = [[-3.5, 14, 34], [-6.4, .2, 6.5], 29], mobile = [[35.9, 38.6, 31.3], [-.28, 0, 2.95], 36];
const door = [[-5.0, 5.2, 9.5], [-16.2, 1.3, -.4], 36], doorTall = [[-1.5, 8.0, 5.0], [-17, .9, -.45], 44];
const shot = (a, b) => ({ t: [a, b], from: wide, to: wide, focus: [0, 1, 0], ap: 0, tall: { from: mobile, to: mobile } });
/** 直、橫的畫面都用排好的同一組鏡位 */
function aim(s, from, to = from, tallFrom = from, tallTo = to) { s.from = from; s.to = to; s.tall.from = tallFrom; s.tall.to = tallTo; s.focus = from[1]; }

export default {
  id: 'c', name: '血走多遠', light: 'day', bed: { wind: .2, bgm: .15 },
  build(D) {
    let P = PLANS.wide;
    const q = cues(D, 1); q.say('n2', 3.2); q.wait(.6);
    // 鏡頭跟出去的時候，亮圈收起來（放到鏡頭背後）
    let away = false;
    q.stop({ id: 'far', kind: 'each', replay: true, g: 'g1', text: '選一個人，看看血要帶到哪裡', spots: labels.map((label, i) => ({ label, line: lines[i], at: () => (away ? V(P.stop[0][0] * 3, 4, P.stop[0][2] * 3) : V(P.at[i][0], 1.0, P.at[i][1])) })) });
    q.wait(6.0);
    const S = q.S, len = q.t, stop = S.far[0], cut = 4.2, open = stop - .2, close = stop + 1.6;
    const shots = [shot(0, cut), shot(cut, stop + .05), shot(stop + .05, close), shot(close, len)];
    return {
      S, stops: q.stops, len, shade: () => [3, 2], sfx: [{ at: cut + .4, n: 'cloth', v: .25 }],
      act(t, c, W) {
        const form = layout(); P = PLANS[form];
        const people = [W.commoner, W.elder, W.high]; W.show(...people);
        W.world.altar({ fire: .7, smoke: .35 }); W.world.hide('cloud', 'linen', 'posts', 'ropes', 'silver', 'sockets', 'stones');
        W.tent({ flap: sp(cut + .3, open - .6, t), inside: false, bright: 1.6 });

        // 鏡頭
        const picks = [0, 1, 2].map((i) => [i, W.did('far', i)]).filter(([i, d]) => d > 0 && d < total(i)).sort((a, b) => b[1] - a[1]);
        let view = P.stop;
        for (const [i, d] of picks) view = blend(view, chase(P, i, d), sp(0, 1.1, d) * (1 - sp(total(i) - 1.2, total(i), d)));
        away = picks.some(([i, d]) => d > .25 && d < total(i) - .35);
        const tall = form === 'tall';
        aim(shots[0], [[P.near[0][0] + .5, P.near[0][1], P.near[0][2] + .2], P.near[1], P.near[2]], P.near);
        aim(shots[1], t < stop - .001 ? P.near : view, view);
        aim(shots[2], view, tall ? mobile : wide);
        aim(shots[3], tall ? mobile : wide, tall ? doorTall : door);

        people.forEach((p, i) => {
          const [x, z] = P.at[i], d = W.did('far', i), T = total(i);
          // 點到的人往前半步，講完再退回原位
          const go = sp(0, .6, d) * (1 - sp(T - 1.0, T - .3, d)), moving = (d > 0 && d < .6) || (d > T - 1.0 && d < T - .3);
          Object.assign(p.p, { x: x + .35 * go * Math.sin(P.yaw), z: z + .35 * go * Math.cos(P.yaw), yaw: P.yaw + [.1, -.03, -.12][i], walk: moving ? { phase: go * 1.4, stride: .34, amt: Math.sin(go * Math.PI) } : null });
          const glance = sp(1.6 + i * .9, 2.5 + i * .9, t) * (1 - sp(3.4 + i * .9, 4.3 + i * .9, t));
          p.p.look = [-.7 * glance * (1 - go) + .05 * Math.sin(c * .5 + i * 2), .04 + .04 * Math.sin(c * .8 + i) + .10 * Math.sin(Math.PI * lin(.6, 1.6, d))];
          p.p.breath = Math.sin(c * (1.4 + .15 * i) + i * 2); p.p.shift = .012 * Math.sin(c * .6 + i * 2); p.p.roll = .012 * Math.sin(c * .5 + i);
          const k = sp(.3, .3 + DUR[i], d);
          if (k <= 0) return;
          redLine(W, i, P.paths[i], k);
          if (k < 1) { const [px, pz] = P.paths[i].at(P.paths[i].L * k), b = W.prop('bowl', i); b.position.set(px, .03, pz); b.scale.setScalar(2.2); W.part(b, 'bowl_f').visible = true; return; }
          // 走到了：壇角抹上血，亮起來
          const after = d - DUR[i] - .3, pulse = after < 2.2 ? Math.sin(Math.PI * Math.min(1, after / 2.2)) : 0;
          const focus = i ? W.tentAt.incense : V();
          let n = 0;
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            // 院子的壇量模型上角的表面；香壇的角很小，直接抹在角尖
            const spot = i ? { at: V(focus.x + sx * .262, 1.005, sz * .26), out: V(sx * .4, 1, sz * .4).normalize() } : horn(V(), sx, sz, 1.05, 1.55, W.world.set.getObjectByName('horns'));
            if (i < 2) dab(W, spot, (i ? 4 : 0) + n, i ? 1.8 : 3.4);
            glow(W, spot.at.clone().add(V(0, .06, 0)), (i ? .2 : .32) * pulse + (i < 2 ? (i ? .09 : .12) : 0), i * 4 + n); n++;
          }
        });
      },
      shots,
    };
  },
};
