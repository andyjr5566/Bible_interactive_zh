// 第五幕　每天進去以前
import { P, H, AARON, OWN, bells, ring } from './common.js';
import { LAMPS } from '../props.js';
import { track, blend, person, path, inOut, jug, WORLD, add3 } from './act4.js';

const INNER = ['tent_door_screen', 'tent_door_posts', 'laver', 'laver_water', 'altar', 'fence_posts', 'fence_linen'];   // 會幕裡面往外看的時候要拿掉的
const wink = (s, ...at) => Math.max(0, ...at.map((x) => 1 - Math.abs(s.t - x) / .35));   // 換地方的時候暗一下

// 洗濯盆在他的左手邊。五個姿勢：0 拿著水罐，1 右手，2 左手，3 右腳，4 左腳；停在哪一個，水就倒在哪裡
const WASH = [-.14, .42], ME = person(WASH, 0);
const pose = (h) => {
  const inJug = { ...ME.hand(1, [0, 0, 0], [-.5, .12, .85], [-1, 0, .1], { c: .74, th: .6 }) }, open = ME.hand(-1, [-.02, 1.035, .43], [.72, -.10, .70], [.1, 1, .1], { c: .3, th: .2 }), knee = ME.hand(-1, [-.15, .80, .33], [.2, -.75, .6], [.1, -.5, -.85], { c: .25 });
  // jug 是罐身中間，turn 是罐嘴朝哪邊，tilt 倒多斜；這裡先當作水罐在左手，換邊就左右對調
  const hand = { jug: [.15, 1.30, .43], turn: 0, tilt: 70, bend: 9, nod: 16, foot: 0, free: open }, foot = { jug: [.10, .74, .50], turn: 0, tilt: 74, bend: 50, nod: 14, foot: 1, free: knee };
  const S = [{ jug: [.20, 1.20, .36], turn: 0, tilt: 0, bend: 0, nod: 6, foot: 0, free: ME.hand(-1, [-.03, 1.06, .36], [.8, .1, .55], [.2, 1, 0], { c: .35, th: .3 }), left: 1 }, { ...hand, left: 1 }, { ...hand, left: 0 }, { ...foot, left: 1 }, { ...foot, left: 0 }];
  const flip = (p) => (p.left ? p : { ...p, jug: [-p.jug[0], p.jug[1], p.jug[2]], turn: 180, free: p.free });
  const i = Math.max(0, Math.min(3, Math.ceil(h) - 1)), u = h <= 0 ? 0 : h - i, a = flip(S[h <= 0 ? 0 : i]), b = flip(S[h <= 0 ? 0 : i + 1]), k = Math.min(1, u / .62), e = k * k * (3 - 2 * k), mid = Math.sin(Math.PI * e);
  const q = { jug: blend(a.jug, b.jug, e), turn: blend(a.turn, b.turn, e), bend: blend(a.bend, b.bend, e), nod: blend(a.nod, b.nod, e), foot: a.foot && b.foot ? Math.abs(1 - 2 * e) : blend(a.foot, b.foot, e), tilt: a.left === b.left ? blend(a.tilt, b.tilt, e) : e < .5 ? a.tilt * (1 - 2 * e) : b.tilt * (2 * e - 1), side: (e < .5 ? a : b).left, left: blend(a.left, b.left, e) };
  q.jug[1] += a.left === b.left ? 0 : .02 * mid; q.a = a; q.b = b; q.e = e; q.step = i + 1; q.water = Math.max(0, Math.min(1, (u - .62) / .2)); q.inJug = inJug;
  return q;
};
// 鏟子：B 是鏟面的位置，face 朝哪邊，tilt 往下多斜。回傳前手、後手握的地方
const shovel = (s, B, face, tilt, ash) => {
  const a = (face - 90) * Math.PI / 180, t = -tilt * Math.PI / 180, d = [Math.cos(t) * Math.cos(a), Math.sin(t), -Math.cos(t) * Math.sin(a)], K = 1.5, back = (n) => B.map((v, i) => v - d[i] * n);
  s.prop('shovel', { at: add3(back(.17 * K), [0, -.02 * K, 0]), rot: [0, face - 90, -tilt], scale: K }); if (ash > .01) s.prop('p5ashload', { at: add3(B, [0, .012, 0]), rot: [0, face - 90, -tilt], p: ash });
  return { front: back(.05 + .19 * K), rear: back(.05 + .36 * K) };
};
const lampAt = (i) => add3(LAMPS[Math.max(0, Math.min(6, i))], [0, .028, 0]);

export default {
  act5: { set: 'court', mood: [[0, 'dusk'], ['@1-.05', 'dusk'], ['@1', 'morning'], ['@1+1.95', 'morning'], ['@1+2', 'lamp'], ['@2-.05', 'lamp'], ['@2', 'dusk'], [1, 'dusk']],
    shot: [[0, { x: 1, y: 1.8, h: 8, w: 15, pw: 10, yaw: 58, pitch: 12 }], ['@0+4.6', { x: 2, y: 1.6, h: 6.6, w: 12, pw: 8.4, yaw: 54, pitch: 11 }], ['@1', { x: 8.1, y: 1.36, z: .1, h: 1.9, w: 2.7, pw: 2.2, yaw: 36, pitch: 24 }, 'cut'], ['@1+1.95', { x: 8.1, y: 1.4, z: .1, h: 1.7, w: 2.5, pw: 2.0, yaw: 32, pitch: 23 }], ['@1+2', { x: -14.5, y: 1.05, z: 0, h: 1.5, w: 1.9, pw: 1.35, yaw: 66, pyaw: 84, pitch: 8 }, 'cut'], ['@1+3.95', { x: -14.5, y: 1.1, z: 0, h: 1.45, w: 1.8, pw: 1.3, yaw: 70, pyaw: 86, pitch: 8 }], ['@1+4', { x: -12.9, y: .86, z: 1.33, h: 1.2, w: 1.6, pw: 1.25, yaw: 120, pyaw: 118, pitch: 6 }, 'cut'], ['@2-.05', { x: -12.9, y: .88, z: 1.33, h: 1.15, w: 1.5, pw: 1.2, yaw: 122, pyaw: 118, pitch: 6 }], ['@2', { x: -.6, y: 1.3, z: 0, h: 4.4, w: 8, pw: 5.4, yaw: 40, pitch: 9 }, 'cut'], ['@2+4.6', { x: .3, y: 1.0, z: 0, h: 2.7, w: 4.6, pw: 3.1, yaw: 30, pitch: 9 }], [1, { x: .5, y: .95, z: 0, h: 2.4, w: 4.0, pw: 2.7, yaw: 26, pitch: 10 }]],
    cues: (D, L) => bells(D, (L(2) + .4) / D, (L(2) + 5) / D),
    play(s) {   // 收灰、燒香、點燈各看一眼，最後停在洗濯盆
      const t = s.t, one = s.say(1), two = s.say(1, 1.98), three = s.say(1, 3.98), last = s.say(2);
      s.flame('altar', [7.7, 1.36, 0], t < one ? .5 : .3); s.smoke('altar', [7.8, 1.6, 0], .6, { height: 6, spread: .8 }); s.dim(wink(s, 0, one, two, three, last, s.D));
      if (t < one) {   // 大祭司一家在院子裡，各做各的事
        const go = path(t, [[0, [3.2, .9]], [6, [5.5, 1.5]]]), son = path(t, [[0, [-1.4, 1.5]], [6, [-3.6, .9]]]);
        s.put('aaron', { ...AARON, wear: H, at: go.at, face: 75, walk: go.walk, stride: go.stride, bells: .3 * go.stride }); s.put('son2', { skin: true, wear: P, at: son.at, face: -80, walk: son.walk, stride: son.stride }); s.put('son3', { skin: true, wear: P, at: [9.9, .9], face: -100 });
      } else if (t < two) { s.hide('ash_heap'); s.prop('ashpile#top', { at: [8.55, 1.352, .25], scale: [1.7, 1.1, 1.7] }); s.prop('ashpile#top2', { at: [8.3, 1.352, -.42], scale: [1.4, .9, 1.4] }); }
      else if (t < last) { s.hide(INNER); s.lamps(t < three ? 7 : 7 * Math.min(1, (t - three) / .7)); s.smoke('incense', [-14.56, .92, 0], .9, { height: 1.6, spread: .28 }); }
      else { const go = path(t, [[last, [-3.4, .42]], [last + 5, WASH]]); s.put('aaron', { ...AARON, wear: H, at: go.at, face: 90, walk: go.walk, stride: go.stride, bells: .4 * go.stride }); }
    } },
  33: { set: 'court', mood: 'morning', hands: ['@1+.3', '@2+2.4'], shot: [[0, { x: .6, y: 1.5, z: 0, h: 5.0, w: 14, pw: 6.6, yaw: 18, pitch: 15 }], ['@0+3.2', { x: .5, y: 1.0, z: .1, h: 2.6, w: 4.4, pw: 3, yaw: 18, pitch: 9 }], ['@1-.5', { x: .12, y: 1.08, z: .5, h: 1.5, w: 2.0, pw: 1.4, yaw: 20, pitch: 12 }], ['@1+4.3', { x: 0, y: 1.05, z: .6, h: 1.25, w: 1.7, pw: 1.15, yaw: 14, pitch: 12 }], ['@1+5.4', { x: -.05, y: .62, z: .6, h: 1.45, w: 1.9, pw: 1.2, yaw: 16, pitch: 12 }], ['@2+2.4', { x: -.05, y: .62, z: .6, h: 1.45, w: 1.9, pw: 1.2, yaw: 14, pitch: 12 }], ['@3+.2', { x: 0, y: .93, z: .5, h: 2.05, w: 2.3, pw: 1.35, yaw: 14, pitch: 8 }], [1, { x: 0, y: .93, z: .5, h: 2.02, w: 2.2, pw: 1.3, yaw: 14, pitch: 8 }]],
    cues: (D) => bells(D, .05, .2),
    play(s) {
      const t = s.t, a = (d) => s.say(0, d), ask = s.say(3), rest = s.span(s.say(2, 2.5), s.say(2, 3.6)), go = path(t, [[a(.1), [-2.6, .42]], [a(4.0), WASH]]), face = 90 - 90 * s.span(a(3.7), a(4.5)), B = person(go.at, face);
      inOut(s, .45, 0); s.flame('altar', [7.7, 1.36, 0], .4); s.smoke('altar', [7.8, 1.6, 0], .5, { height: 5, spread: .7 });
      const q = pose(s.h), z = pose(0), back = t < ask ? rest : 0, mix = (k) => blend(q[k], z[k], back), G0 = mix('jug'), tilt0 = mix('tilt');
      // 走過來的時候兩手捧著水罐，到了先從盆裡舀水
      const dip = [.44, 1.02, .52], over = [.42, 1.36, .52], G = t < s.say(1, .2) ? track(t, [[a(3.9), B.at([.10, 1.10, .33])], [a(4.7), over], [a(5.2), dip], [a(5.8), dip], [a(6.3), over], [s.say(1, .2), ME.at(G0)]]) : ME.at(G0), dipTilt = track(t, [[a(4.6), 0], [a(5.2), -48], [a(5.7), -40], [a(6.2), 0]]);
      const J = jug(s, 'jug', G, face + (t < s.say(1, .2) ? 180 * s.span(a(4.3), a(4.9)) * (1 - s.span(a(6.3), s.say(1, .1))) : mix('turn')), t < s.say(1, .2) ? -dipTilt : tilt0, .86);
      const L = mix('left'), hold = (n) => { const h = ME.hand(n, [0, 0, 0], [-n * .45, .12, .9], [-n, 0, .1], { c: .74, th: .6, e: [n * .8, -.8, -.4] }); return { ...h, at: add3(J.grip, ME.dir([n * .03, 0, -.01])) }; };
      const under = (n) => ({ ...B.hand(n, [0, 0, 0], [-n * .5, .1, .85], [-n * .5, .85, 0], { c: .35, th: .3 }), at: add3(J.at([0, .03, 0]), B.dir([n * .06, -.02, 0])) }), side = (n) => ({ ...B.hand(n, [0, 0, 0], [-n * .25, .3, .9], [-n, .1, .1], { c: .35, th: .35 }), at: add3(J.at([0, .13, 0]), B.dir([n * .118, 0, .0])) });
      const free = (n) => { const f = (p) => (n < 0 ? p.free : mirror2(p.free)); return blend(blend(f(q.a), f(q.b), q.e), f(z.a), back); };
      const early = s.span(a(6.2), s.say(1, .1)), take = s.span(a(4.0), a(4.7));
      const l = t < s.say(1, .2) ? blend(blend(side(1), hold(1), take), hold(1), early) : blend(free(1), hold(1), L), r = t < s.say(1, .2) ? blend(blend(side(-1), B.rest(-1), take), free(-1), early) : blend(hold(-1), free(-1), L);
      const foot = mix('foot'), lean = track(t, [[a(4.4), 0], [a(5.1), 16], [a(5.8), 16], [a(6.4), 0]]);
      s.put('aaron', { ...AARON, hi: true, wear: H, at: go.at, face, walk: foot > .01 ? (q.side ? .78 : .26) : go.walk, stride: foot > .01 ? foot : go.stride, bells: .4 * go.stride, bend: mix('bend') + lean, nod: mix('nod'), twist: 22 * lean / 16, l, r });
      const pour = back ? 0 : q.water, right = q.side ? -1 : 1, feet = q.step > 2;
      if (pour > 0 && s.h > 0) {
        const to = feet ? ME.at([right * .085, .07, .30]) : ME.at([right * .02, 1.05, .43]);
        s.stream('w', J.lip, to, Math.min(1, pour * 1.6), { color: '#bcd3dc', r: .009, arc: .015 });
        if (!feet) s.stream('w2', add3(to, [0, -.03, .02]), ME.at([right * .03, .02, .50]), Math.min(1, pour * 1.3), { color: '#bcd3dc', r: .005, arc: 0 });
      }
      const wet = t >= ask ? 1 : Math.min(1, s.h / 1.6); if (wet > .02) s.prop('p5wet', { at: ME.at([0, 0, .42]), p: wet });
      if (t > a(1.4) && t < a(6.4)) s.label('洗濯盆', [.89, 1.42, 0]);
    } },
  34: { set: 'court', mood: 'morning', hide: ['ash_heap'], shot: [[0, { x: 8.95, y: 1.36, z: .25, h: 1.0, w: 1.5, pw: 1.1, yaw: 34, pitch: 20 }], ['@0+3.4', { x: 9.1, y: 1.25, z: .25, h: 1.35, w: 1.9, pw: 1.35, yaw: 32, pitch: 15 }], ['@1', { x: 9.5, y: .98, z: .25, h: 2.1, w: 2.8, pw: 1.7, yaw: 30, pitch: 8 }], ['@2-.3', { x: 9.7, y: .95, z: .25, h: 2.1, w: 2.8, pw: 1.8, yaw: 24, pitch: 9 }], ['@2+2.1', { x: 9.95, y: .8, z: .25, h: 1.9, w: 2.5, pw: 1.6, yaw: 18, pitch: 12 }], ['@2+2.4', { x: 19.8, y: 1.3, h: 3.6, w: 6.4, pw: 4.6, yaw: -40, pitch: 8 }, 'cut'], ['@3-.05', { x: 21.6, y: 1.3, h: 3.6, w: 6.4, pw: 4.6, yaw: -48, pitch: 7 }], ['@3', { x: 9.7, y: .95, z: .25, h: 2.15, w: 2.7, pw: 1.5, yaw: 38, pitch: 7 }, 'cut'], [1, { x: 9.75, y: .95, z: .25, h: 2.1, w: 2.5, pw: 1.4, yaw: 42, pitch: 7 }]],
    cues: (D, L) => [.9, 2.7, 5.6].map((d) => [L(0) + d, 'step', { gain: .1 }]),
    play(s) {   // 穿細麻布衣服和褲子收灰，倒在壇的東邊；換了衣服，才拿到營外
      const t = s.t, a = (d) => s.say(0, d), b = (d) => s.say(1, d), c = (d) => s.say(2, d), swap = c(2.4), ask = s.say(3), P0 = [9.86, .25];
      s.flame('altar', [7.5, 1.36, 0], .34); s.smoke('altar', [7.6, 1.5, 0], .4, { height: 4, spread: .6 }); s.dim(wink(s, swap, ask));   // 壇上的火常常燒著（利6:12-13）
      if (t > swap && t < ask) {   // 換了自己的衣服，捧著灰出院子
        s.hide('gate_screen'); const go = path(t, [[swap - .3, [18.0, 0]], [ask + .5, [24.6, 0]]]), M = person(go.at, 90), pan = M.at([0, 1.03, .36]), hold = (q) => M.hand(q, [q * .165, 1.045, .36], [-q * .35, -.1, .9], [-q * .75, .65, 0], { c: .35, th: .5 });
        s.prop('ashpan', { at: pan }); s.prop('ashpile', { at: [10.4, 0, .2], p: .9 }); s.put('p', { skin: true, hi: true, wear: ['tunic'], tint: OWN, at: go.at, face: 90, walk: go.walk, stride: go.stride, l: hold(1), r: hold(-1) }); return;
      }
      const turn = t >= ask ? .74 : s.span(c(-.5), c(.6)), face = -90 + 178 * turn, M = person(P0, face), scoop = [a(.3), a(2.6), b(-.4), b(2.0)];
      const reach = (x, y, tilt) => [x, y, tilt], X = t >= ask ? reach(P0[0] - .66, 1.06, 4) : track(t, [[scoop[0], reach(8.80, 1.385, 6)], [a(1.3), reach(9.04, 1.385, 6)], [a(1.9), reach(8.94, 1.46, 2)], [scoop[1], reach(8.78, 1.385, 6)], [a(3.7), reach(9.05, 1.385, 6)], [a(4.4), reach(9.03, 1.47, 1)], [scoop[2], reach(8.80, 1.385, 6)], [b(.8), reach(9.05, 1.385, 6)], [b(1.6), reach(9.12, 1.49, 0)], [c(-.5), reach(9.16, 1.44, 0)]]);
      const drop = s.span(c(.7), c(1.3)) * (t >= ask ? 0 : 1), blade = blend(M.at([0, X[1], P0[0] - X[0]]), M.at([0, .74, .60]), t >= ask ? 0 : s.span(c(.2), c(1.0))), tilt = blend(X[2], 44, drop), load = t >= ask ? .8 : track(t, [[a(.4), 0], [a(1.4), .55], [a(2.4), .5], [a(3.8), .8], [b(-.3), .75], [b(.9), 1], [c(.9), 1], [c(1.4), 0]]);
      const g = shovel(s, blade, face, tilt, load), grip = (q, p, up) => ({ ...M.hand(q, [0, 0, 0], [-q * .95, 0, .25], [0, up, .1], { c: .78, th: .75, e: [q * .8, -.8, -.3] }), at: add3(p, [0, -.028 * up, 0]) });
      s.put('p', { skin: true, hi: true, wear: ['trousers', 'tunic'], at: P0, face, walk: .52 * 2 * turn, stride: t >= ask ? 0 : .5 * Math.sin(Math.PI * turn), bend: (t >= ask ? 0 : 10) + 24 * s.span(c(.2), c(1.0)) * (t >= ask ? 0 : 1), nod: 14, l: grip(1, g.front, 1), r: grip(-1, g.rear, -1) });
      const left = t >= ask ? .35 : track(t, [[a(.4), 1], [a(1.4), .85], [a(2.6), .85], [a(3.8), .7], [b(-.4), .7], [b(.9), .5]]); s.prop('ashpile#top', { at: [8.72, 1.352, .25], scale: [1.5 * left, 1.1 * left, 1.7 * left] });
      if (t > c(.9) && t < c(2)) s.drops('ash', add3(blade, [.10, -.03, 0]), [10.42, .05, .2], s.lin(c(.9), c(1.6)), { n: 60, color: '#8e8478' });
      const heap = t >= ask ? .9 : s.span(c(1.2), c(1.9)) * .9; if (heap > .01) s.prop('ashpile', { at: [10.4, 0, .2], p: heap });
    } },
  35: { set: 'court', mood: 'morning', shot: [[0, { x: -3.56, y: .55, z: 1.05, h: .52, w: .7, pw: .5, yaw: 50, pitch: 11 }], ['@0+3', { x: -3.56, y: .57, z: 1.0, h: .62, w: .84, pw: .6, yaw: 52, pitch: 10 }], ['@1+.4', { x: -3.9, y: .95, z: .55, h: 2.2, w: 3.0, pw: 2.0, yaw: 58, pyaw: 34, pitch: 7 }], [1, { x: -4.75, y: 1.1, z: .4, h: 2.6, w: 3.8, pw: 2.7, yaw: 36, pyaw: 24, pitch: 6 }]], cues: (D) => bells(D, .1, .82),
    play(s) {   // 凳子上有一杯酒，他沒有拿，走過去
      s.prop('stool', { at: [-3.6, 0, 1.05], rot: [0, 24, 0] }); s.prop('cup', { at: [-3.56, .45, 1.05] });
      const go = path(s.t, [[.6, [-1.3, .08]], [s.D - 1.6, [-5.2, 0]]]); s.put('aaron', { ...AARON, hi: true, wear: H, at: go.at, face: -90, walk: go.walk, stride: go.stride, bells: .45 * go.stride });
    } },
  36: { set: 'court', mood: 'morning', clip: ['36c', '36'], clipLen: [3.667, 6], clipFrom: '@2-.87', loop: { name: 'fire', gain: .05 }, shot: [[0, { x: -5.6, y: 1.7, h: 4.2, w: 6, pw: 3.8, yaw: 66, pitch: 5 }], ['@0+3.2', { x: -5.7, y: 1.3, h: 2.9, w: 4.0, pw: 2.5, yaw: 58, pitch: 6 }], ['@1+.7', { x: -5.92, y: .18, z: .04, h: .5, w: .68, pw: .5, yaw: 46, pitch: 9 }], ['@2-.87', { x: -5.92, y: .17, z: .04, h: .4, w: .55, pw: .42, yaw: 42, pitch: 8 }], [1, { x: -5.92, y: .17, z: .04, h: .4, w: .55, pw: .42, yaw: 42, pitch: 8 }]],
    cues: (D, L) => [...bells(D, .06, (L(1) - .8) / D), ...ring(L(1) + 1.0), ...ring(L(1) + 2.0), ...bells(D, (L(2) - .5) / D, .985)],
    play(s) {   // 走到會幕門口，看那圈鈴鐺；接下來是走進去的影片
      const go = path(s.t, [[.3, [-5.2, 0]], [s.say(1, -.6), [-5.95, 0]]]), sway = Math.max(0, 1 - Math.abs(s.t - s.say(1, 1.3)) / .9) + Math.max(0, 1 - Math.abs(s.t - s.say(1, 2.4)) / .9);
      s.put('aaron', { ...AARON, hi: true, wear: H, at: go.at, face: -90, walk: go.walk, stride: go.stride, bells: Math.max(.45 * go.stride, .5 * sway), twist: 5 * sway * Math.sin(s.t * 6) }); s.prop('stool', { at: [-3.6, 0, 1.05], rot: [0, 24, 0] }); s.prop('cup', { at: [-3.56, .45, 1.05] });
    } },
  37: { set: 'court', mood: [[0, 'lamp'], ['@2-.02', 'lamp'], ['@2', 'inner'], ['@3-.02', 'inner'], ['@3', 'lamp'], [1, 'lamp']], hide: INNER, hands: ['@1+.1', '@1+3.1'], loop: { name: 'fire', gain: .05 }, shot: [[0, { x: -12.95, y: .82, z: 1.4, h: 1.4, w: 1.9, pw: 1.35, yaw: 120, pyaw: 116, pitch: 6 }], ['@1-.4', { x: -12.92, y: 1.2, z: 1.5, h: 1.4, w: 1.75, pw: 1.25, yaw: 122, pyaw: 116, pitch: 7 }], ['@1+3.35', { x: -12.92, y: 1.2, z: 1.5, h: 1.4, w: 1.75, pw: 1.25, yaw: 122, pyaw: 116, pitch: 7 }], ['@1+3.4', { x: -14.15, y: 1.16, z: 0, h: 1.35, w: 1.8, pw: 1.25, yaw: 108, pyaw: 100, pitch: 10 }, 'cut'], ['@2-.02', { x: -14.2, y: 1.2, z: 0, h: 1.35, w: 1.8, pw: 1.25, yaw: 106, pyaw: 98, pitch: 10 }], ['@2', { x: -13.75, y: 1.0, z: .45, h: 2.0, w: 3.0, pw: 1.9, yaw: 102, pyaw: 98, pitch: 7 }, 'cut'], ['@3-.02', { x: -13.75, y: 1.0, z: .45, h: 1.9, w: 2.8, pw: 1.8, yaw: 104, pyaw: 98, pitch: 7 }], ['@3', { x: -12.92, y: 1.2, z: 1.5, h: 1.4, w: 1.75, pw: 1.25, yaw: 122, pyaw: 116, pitch: 7 }, 'cut'], [1, { x: -12.92, y: 1.2, z: 1.5, h: 1.4, w: 1.75, pw: 1.25, yaw: 122, pyaw: 116, pitch: 7 }]],
    play(s) {
      const t = s.t, cut = s.say(1, 3.4), dawn = s.say(2), ask = s.say(3), light = t < cut || t >= ask, h = t < s.say(1) ? 0 : Math.min(7, s.h); s.dim(wink(s, cut, dawn, ask));
      if (light) {   // 站在燈臺後面，拿著小火，一盞一盞點
        const i = Math.max(0, Math.min(6, Math.ceil(h) - 1)), u = h <= 0 ? 0 : h - i, k = Math.min(1, u / .55), e = k * k * (3 - 2 * k), ready = add3(lampAt(0), [-.03, .13, .05]), from = i ? lampAt(i - 1) : ready, tip = h <= 0 ? ready : add3(blend(from, lampAt(i), e), [0, .07 * Math.sin(Math.PI * e), 0]);
        s.lamps(h <= 0 ? 0 : i + Math.max(0, Math.min(1, (u - .5) / .5)));
        const d = [-.10, -.40, -.91], M = person([tip[0] - .13, 1.88], 180), G = tip.map((v, n) => v - d[n] * .235), rise = t < ask ? s.span(s.say(1, -1.4), s.say(1, -.2)) : 1;
        const held = { ...M.hand(-1, [0, 0, 0], [.55, -.1, .83], [.75, -.45, .3], { c: .82, th: .8 }), at: add3(G, M.dir([-.02, .022, -.02])) };
        s.put('aaron', { ...AARON, hi: true, wear: H, at: M.xz, face: 180, nod: 12, bend: 4 * rise, l: M.rest(1), r: held });
        s.prop('p5taper', { at: G, rot: [0, Math.atan2(-d[2], d[0]) * 180 / Math.PI, Math.asin(d[1]) * 180 / Math.PI] }); s.flame('taper', tip, .024);
      } else {   // 在香壇上燒香：黃昏一次，早上一次
        const t0 = t < dawn ? cut : dawn, M = person([-13.94, .34], -90), dusk = t < dawn, reach = track(t - t0, [[-.2, M.hand(-1, [-.24, 1.16, .34], [.3, .1, .9], [.4, -.6, .3], { c: .8, th: .7 })], [.7, M.hand(-1, [-.32, 1.10, .50], [.15, -.15, 1], [.3, -.95, 0], { c: .75, th: .7 })], [1.1, M.hand(-1, [-.32, 1.10, .50], [.15, -.3, 1], [.3, -.95, 0], { c: .25, th: .3 })], [1.8, M.hand(-1, [-.32, 1.10, .50], [.15, -.3, 1], [.3, -.95, 0], { c: .25, th: .3 })], [2.6, M.rest(-1)]]);
        s.lamps(dusk ? 7 : 0); s.put('aaron', { ...AARON, hi: true, wear: H, at: M.xz, face: -90, nod: 12 * (1 - s.span(t0 + 2, t0 + 3)), bend: 7 * (1 - s.span(t0 + 1.8, t0 + 2.7)), l: M.rest(1), r: reach });
        if (t > t0 + 1) s.drops('inc', M.at([-.32, 1.07, .56]), [-14.52, .90, 0], s.lin(t0 + 1, t0 + 1.7), { n: 18, color: '#b59a71' });
        s.smoke('incense', [-14.56, .92, 0], s.span(t0 + 1.5, t0 + 3), { height: 1.7, spread: .28 });
      }
    } },
  38: { set: 'court', mood: 'lamp', hide: ['veil', 'veil_posts', 'incense_altar'], loop: { name: 'fire', gain: .05 }, shot: [[0, { x: -13.65, y: 1.42, z: .02, h: .95, w: 1.15, pw: .8, yaw: -62, pitch: 10 }], ['@0+2', { x: -13.66, y: 1.53, z: .06, h: .44, w: .56, pw: .36, yaw: -64, pitch: 28 }], ['@0+4.4', { x: -13.66, y: 1.52, z: .02, h: .42, w: .54, pw: .36, yaw: -76, pitch: 26 }], ['@0+5.6', { x: -13.75, y: 1.33, z: 0, h: .38, w: .46, pw: .32, yaw: -86, pitch: 4 }], ['@1+.6', { x: -13.75, y: 1.32, z: 0, h: .36, w: .44, pw: .3, yaw: -90, pitch: 3 }], [1, { x: -13.68, y: 1.40, z: 0, h: .74, w: .9, pw: .62, yaw: -94, pitch: 5 }]],
    play(s) { const M = person([-13.6, 0], -90); s.lamps(7); inOut(s, .45, .45); s.put('aaron', { ...AARON, wear: H, hi: true, at: M.xz, face: -90, l: M.rest(1), r: M.rest(-1) }); s.smoke('incense', [-14.6, .98, 0], .25, { height: 1.7, spread: .2 }); s.flame('key', [-14.1, 1.75, .9], .001); } },
  39: { set: 'court', mood: 'lamp', hide: INNER, loop: { name: 'fire', gain: .05 }, shot: [[0, { x: -15.4, y: 1.75, z: .5, h: .9, w: 1.2, pw: .8, yaw: 78, pitch: 0 }], ['@0+3', { x: -15.2, y: 1.5, z: -.3, h: 2.1, w: 2.8, pw: 1.7, yaw: 78, pyaw: 82, pitch: 2 }], ['@1-.2', { x: -15.1, y: 1.45, z: -.5, h: 1.7, w: 2.1, pw: 1.35, yaw: 66, pyaw: 80, pitch: 2 }], ['@1+1.6', { x: -15.0, y: 1.36, z: -.62, h: .92, w: 1.15, pw: .76, yaw: 56, pyaw: 68, pitch: 2 }], ['@2-.6', { x: -15.0, y: 1.36, z: -.62, h: .86, w: 1.08, pw: .72, yaw: 58, pyaw: 68, pitch: 2 }], ['@2+2', { x: -14.8, y: 1.3, z: -.2, h: 2.2, w: 3.0, pw: 1.75, yaw: 81, pyaw: 82, pitch: 2 }], [1, { x: -15.35, y: 1.3, z: 0, h: 2.75, w: 3.9, pw: 2.2, yaw: 85, pyaw: 85, pitch: 3 }]],
    cues: (D, L) => [L(1) - .6, L(2) - .5].flatMap((x) => ring(x).slice(0, 3)),
    play(s) {   // 站在幔子前面；側過身，胸牌和幔子一起看；再轉回去，停在那裡
      const side = s.span(s.say(1, -.9), s.say(1, .5)) * (1 - s.span(s.say(2, -.9), s.say(2, .6))), face = -90 + 132 * side, M = person([-14.92, -.95], face);
      s.lamps(7); inOut(s, .45, 0); s.put('aaron', { ...AARON, wear: H, hi: true, at: M.xz, face, walk: .52 * side, stride: .4 * Math.sin(Math.PI * side), bells: .4 * Math.sin(Math.PI * side), l: M.rest(1), r: M.rest(-1) }); s.smoke('incense', [-14.56, .92, 0], .2, { height: 1.7, spread: .2 });
    } },
};
// 左右對調的手：WASH 那裡面向 +z，場景的 x 對著他的中線翻過去
function mirror2(h) { const m = (v, o = 0) => [2 * o - v[0], v[1], v[2]]; return { ...h, at: m(h.at, WASH[0]), dir: m(h.dir), palm: m(h.palm), elbow: h.elbow && m(h.elbow) }; }
