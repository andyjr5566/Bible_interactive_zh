// 第七幕　留下，傳下去
import { H, Y, MOSES, AARON, mix, on, body, bells, ring } from './common.js';
import { CROWN, centred, curve, rest, hmix, carry, bathe, sided } from './act6.js';

// 何珥山的山坡有多高：山頂是平的（高度 0），往 +x 有一條緩的路，其他方向比較陡。人的腳照這個高度走。
const bump = (x, z) => .5 * Math.sin(x * .7 + 1.3 * Math.sin(z * .45)) * Math.cos(z * .6 + .4) + .22 * Math.sin(x * 1.9 + z * 1.4) * Math.sin(z * 1.7 - x * .6);
export function hillY(x, z) {
  const t = Math.max(0, Math.hypot(x, z) - 2.35), side = Math.abs(z + .15), path = x > 0 ? Math.exp(-((Math.max(0, side - .5) / 1.5) ** 2)) : 0;
  return -(path * .20 * t + (1 - path) * (.60 * t * t / (t + .8))) + (1 - path) * bump(x, z) * Math.min(1, t / 3);
}
const INSIDE = ['tent_door_screen', 'tent_door_posts', 'laver', 'laver_water', 'altar', 'fence_posts', 'fence_linen', 'gate_screen', 'camp'];
const wearE = ['trousers', 'tunic', 'sash', 'robe', 'bells', 'ephod', 'band', 'breast', 'crown', 'plate'];   // 以利亞撒：自己的內袍外面，穿上亞倫的那幾件
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const slow = (x) => { const a = .16, y = Math.max(0, Math.min(1, x)), v = 1 / (1 - a); return y < a ? v * y * y / (2 * a) : y > 1 - a ? 1 - v * (1 - y) ** 2 / (2 * a) : v * (y - a / 2); };
const cutDim = (s, times, w = .35) => Math.max(0, ...times.map((t) => 1 - Math.abs(s.t - t) / w));

export default {
  // 他出來，為壇贖罪；遠遠看有人牽著另一隻公山羊走出院門；最後看他身上這四件
  act7: { set: 'court', music: 0, mood: 'day', shot: [[0, { x: -4.6, y: 1.35, h: 3.1, w: 4.2, pw: 2.7, yaw: 66, pitch: 6 }], ['@1-.1', { x: -4.0, y: 1.25, h: 2.6, w: 3.6, pw: 2.4, yaw: 60, pitch: 6 }], ['@1', { x: 6.6, y: 1.35, z: 1.55, h: 1.6, w: 2.1, pw: 1.6, yaw: 4, pitch: 10 }, 'cut'], ['@1+2.6', { x: 6.65, y: 1.4, z: 1.55, h: 1.35, w: 1.8, pw: 1.45, yaw: -4, pitch: 11 }], ['@1+2.65', { x: 19.4, y: 1.3, h: 4.6, w: 7.5, pw: 4.4, yaw: -66, pitch: 9 }, 'cut'], ['@2-.05', { x: 21.6, y: 1.3, h: 4.2, w: 6.8, pw: 4.0, yaw: -72, pitch: 8 }], ['@2', { x: 3.8, y: 1.28, z: 1.2, h: 1.25, w: 1.6, pw: 1.25, yaw: -52, pitch: 5 }, 'cut'], ['@2+3.2', { x: 3.8, y: 1.08, z: 1.2, h: 1.75, w: 2.1, pw: 1.55, yaw: -58, pitch: 5 }], [1, { x: 3.8, y: .95, z: 1.2, h: 2.3, w: 2.7, pw: 1.8, yaw: -62, pitch: 5 }]],
    play(s) {
      const a = s.say(1), b = s.say(1, 2.65), c = s.say(2); s.smoke('altar', [8, 1.4, 0], .4, { height: 5, spread: .8 }); s.flame('altar', [8, 1.28, 0], .36);
      if (s.t < a) {
        const k = slow(s.lin(0, a + .4)), x = mix(-6.05, -3.5, k), me = body([x, 0], 90), y = 1.05 + .004 * Math.sin(k * 16);
        s.prop('bloodbowl', { at: me.at([0, y, .34]) }); s.put('aaron', { ...AARON, hi: true, wear: Y, at: [x, 0], face: 90, walk: 2.55 * k, stride: .8, nod: 8, l: carry(me, 1, y, .34, .13), r: carry(me, -1, y, .34, .13) });
      } else if (s.t < b) {
        // 利 16:18：把血抹在壇的角上
        const at = [6.42, 1.74], face = 128, me = body(at, face), dip = [.02, 1.19, .28], horn = [6.985, 1.555, 1.335], go = s.span(a + .1, a + .9), rub = .022 * Math.sin((s.t - a) * 4.2) * go, bowl = [.10, 1.05, .30];
        s.prop('bloodbowl', { at: me.at(bowl), scale: .82 }); const start = { at: me.at(dip), dir: me.dir([.4, -.85, .3]), palm: me.dir([.35, -.25, -.9]), curl: [.08, .5, .7, .8], thumb: .5 };
        const end = { at: [horn[0] - .06, horn[1] + .03 + rub, horn[2] + .055], dir: me.dir([.05, .12, .98]), palm: me.dir([.25, -.9, .2]), curl: [.06, .4, .62, .7], thumb: .5 };
        s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, bend: 5, nod: 8, l: { at: me.at([bowl[0] + .035, bowl[1] - .01, bowl[2] - .02]), dir: me.dir([-.55, .02, .82]), palm: me.dir([-.12, .98, .05]), curl: .28, thumb: .15 }, r: hmix(start, end, go) });
      } else if (s.t < c) {
        s.hide('gate_screen'); const k = s.lin(b - .6, c + .6), x = mix(16.6, 24.2, k), z = .3, me = body([x + 1.02, z + .30], 90), hand = me.at([-.27, .93, -.06]);
        s.prop('goat', { at: [x, .012 * Math.abs(Math.sin(k * 34)), z], rot: [0, 90, 0] }); s.put('man', { wear: ['tunic'], tint: '#7b5f43', skin: true, at: [x + 1.02, z + .30], face: 90, walk: 7.6 * k, r: { at: hand, dir: me.dir([.1, -.85, -.4]), palm: me.dir([1, .1, 0]), curl: .8, thumb: .7 } });
        s.prop('p7lead', { at: [x, 0, z] });
      } else s.put('aaron', { ...AARON, hi: true, wear: Y, at: [3.8, 1.2], face: -72, nod: 6 + 10 * on(s, 2, 1.5, 2) });
      if (s.t < b || s.t >= c) { s.prop('goat', { at: [0, -9, 0] }); s.prop('p7lead', { at: [0, -9, 0] }); }
      s.dim(cutDim(s, [a, b, c]));
    } },

  // 回到會幕裡，拿下冠冕、解開帶子；暗下來；四件摺好，放在那裡
  51: { set: 'court', music: 0, mood: 'inner', least: 12, hide: INSIDE, shot: sided([[0, { x: -9.4, y: 1.2, z: 0, h: 2.6, w: 2.9, pw: 1.9, yaw: 77, pyaw: 85, pitch: 5 }], ['@0+1.9', { x: -10.1, y: 1.22, z: 0, h: 1.75, w: 2.1, pw: 1.5, yaw: 73, pyaw: 84, pitch: 5 }], ['@0+4.75', { x: -10.1, y: 1.2, z: 0, h: 1.55, w: 1.9, pw: 1.4, yaw: 71, pyaw: 83, pitch: 5 }], ['@0+4.8', { x: -10.5, y: .62, z: -.05, h: 1.75, w: 2.2, pw: 1.5, yaw: 72, pyaw: 83, pitch: 13 }, 'cut'], ['@0+6.6', { x: -10.4, y: .52, z: 0, h: 1.5, w: 1.9, pw: 1.35, yaw: 70, pyaw: 83, pitch: 14 }], [1, { x: -10.25, y: .36, z: .05, h: 1.1, w: 1.4, pw: 1.1, yaw: 66, pyaw: 82, pitch: 16 }]]),
    play(s) {
      const a = s.say(0), cut = a + 4.8;
      if (s.t < cut) {
        const k = slow(s.lin(-.4, a + 1.3)), x = mix(-8.6, -10.2, k), face = mix(-90, 58, s.span(a + .6, a + 1.7)), at = [x, .1], me = body(at, face);
        const up = s.span(a + 1.4, a + 2.1), off = s.span(a + 2.2, a + 3.1), took = s.t > a + 2.15, untie = s.span(a + 3.1, a + 3.6), loose = s.lin(a + 3.55, a + 4.6);
        const c = me.at(curve([[0, CROWN[1], -.008], [0, 2.14, .0], [.05, 1.92, .58], [.13, 1.17, .30]], off));   // 先往上拿起來，再往前放下
        const side = (q) => ({ at: [c[0] + (me.at([q * .132, 0, .045])[0] - at[0]), c[1] - .035, c[2] + (me.at([q * .132, 0, .045])[2] - at[1])], dir: me.dir([-q * .12, .62 - .5 * off, .55 + .3 * off]), palm: me.dir([-q, .05 + .5 * off, .05]), curl: .24, thumb: .2, elbow: me.dir([q * .9, -.5, .25]) });
        const knot = { at: me.at([-.06 + .02 * Math.sin(s.t * 7), 1.13, .205]), dir: me.dir([.62, .12, .5]), palm: me.dir([.2, .1, -.95]), curl: .55, thumb: .8 }, pulled = { at: me.at([-.30, 1.04, .22]), dir: me.dir([.1, -.5, .8]), palm: me.dir([.9, .1, -.1]), curl: .85, thumb: .8 };
        const L = hmix(rest(me, 1), side(1), up), under = { at: [c[0], c[1] - .125, c[2]], dir: me.dir([-.55, .05, .8]), palm: me.dir([-.1, .98, 0]), curl: .22, thumb: .1 };
        const R = hmix(hmix(hmix(rest(me, -1), side(-1), up), knot, untie), pulled, s.span(a + 3.65, a + 4.5));
        s.put('aaron', { ...AARON, wear: Y, hi: true, at, face, walk: 1.6 * k, stride: 1 - s.lin(a + .6, a + 1.3), nod: took ? 14 * off : 0, l: hmix(L, under, off), r: R, don: { crown: took ? 0 : 1, ysash: 1 - loose } });
        s.prop('p7crown', took ? centred(c, face) : { at: [0, -9, 0] }); s.prop('p7sash', loose > .55 ? { at: me.at([-.30, .84, .24]), rot: [0, face, 0] } : { at: [0, -9, 0] }); s.prop('p7four', { at: [0, -9, 0] });
      } else s.prop('p7four', { at: [-10.1, .0452, .1], rot: [0, 66, 0] });
      s.dim(cutDim(s, [cut], .5));
    }, cues: () => [[3.0, 'cloth', { gain: .25 }], [4.5, 'cloth', { gain: .25 }]] },

  // 再洗一次；穿著平常那一套站在會幕門口；一走動，鈴聲又回來了
  52: { set: 'court', mood: 'day', shot: [[0, { x: -4.6, y: 1.32, z: -3.4, h: 1.9, w: 2.3, pw: 1.8, yaw: 66, pitch: 5 }], ['@0+3.7', { x: -4.6, y: 1.34, z: -3.4, h: 1.75, w: 2.1, pw: 1.7, yaw: 62, pitch: 5 }], ['@0+3.75', { x: -5.3, y: 1.1, h: 2.7, w: 3.3, pw: 2.2, yaw: 74, pitch: 5 }, 'cut'], ['@1-.2', { x: -5.3, y: 1.05, h: 2.35, w: 2.7, pw: 1.9, yaw: 68, pitch: 4 }], ['@1+2', { x: -5.3, y: 1.42, h: .95, w: 1.2, pw: .95, yaw: 74, pitch: 5 }], ['@1+5.2', { x: -5.3, y: .62, h: 1.05, w: 1.3, pw: 1.05, yaw: 78, pitch: 5 }], ['@2+.2', { x: -5.2, y: .24, h: .62, w: .8, pw: .7, yaw: 76, pitch: 6 }], ['@2+1.7', { x: -4.3, y: .28, h: .7, w: .9, pw: .8, yaw: 72, pitch: 6 }], [1, { x: -2.7, y: 1.02, h: 2.4, w: 2.9, pw: 1.95, yaw: 64, pitch: 5 }]],
    cues: (D, L) => [[.9, 'cloth', { gain: .2 }], [4.9, 'cloth', { gain: .3 }], ...ring(L(2) + .25), ...bells(D, (L(2) + .75) / D, 1)],
    play(s) {
      const cut = s.say(0, 3.75), wash = s.t < cut, walk = slow(s.lin(s.say(2, .15), s.D + .5)), x = mix(-5.3, -2.45, walk), go = s.span(s.say(2, .15), s.say(2, .7));
      bathe(s, [-4.6, -3.4], 74, wash, s.lin(.7, 3.6));
      s.put('aaron', { ...AARON, wear: H, hi: true, at: wash ? [-60, 40] : [x, 0], face: 90, walk: 2.85 * walk, stride: .9, nod: 5, bells: .62 * go });
      s.dim(cutDim(s, [cut], .45));
    } },

  // 唸經文的時候，從壇拉遠，看到整個營地
  53: { set: 'court', mood: [[0, 'day'], ['@2+2', 'day'], [1, 'morning']], shot: sided([[0, { x: 7.0, y: 1.6, z: .2, h: 3.3, w: 4.6, pw: 3.4, yaw: -18, pitch: 9 }], ['@1', { x: 7.2, y: 1.8, h: 4.3, w: 6.2, pw: 4.0, yaw: -6, pitch: 12 }], ['@1+3.2', { x: 6.8, y: 1.8, h: 6.2, w: 9, pw: 5.6, yaw: 8, pitch: 17 }], ['@1+3.25', { x: 3, y: 1.6, h: 25, w: 41, pw: 13.5, yaw: 40, pitch: 30, tall: { h: 13.5 }, low: { h: 17 } }, 'cut'], [1, { x: 1, y: 1.6, h: 30, w: 49, pw: 17, yaw: 58, pitch: 40, tall: { h: 17 }, low: { h: 19 } }]]),
    play(s) {
      // 近的時候只有他和壇；拉到高處，才看得到整個營地的人
      const far = s.say(1, 3.22); if (s.t >= far) { s.crowd('court', 1); s.crowd('gate', 1); } s.flame('altar', [8, 1.3, 0], .62); s.smoke('altar', [8, 1.6, 0], .9, { height: s.t >= far ? 12 : 9, spread: s.t >= far ? 1.6 : 1.2 });
      const at = [5.75, .55], face = 100, me = body(at, face), up = on(s, 0, .4, 2.6), open = (q) => ({ at: me.at([q * .24, 1.16, .30]), dir: me.dir([q * .1, .25, .95]), palm: me.dir([-q * .25, .96, .05]), curl: .16, thumb: .1 });
      s.put('aaron', { ...AARON, hi: true, wear: H, at, face, nod: 8, l: hmix(rest(me, 1), open(1), up), r: hmix(rest(me, -1), open(-1), up) });
      s.dim(cutDim(s, [far], .5));
    } },

  // 三個人上山；摩西把亞倫的聖衣一件一件脫下來，給以利亞撒穿上。兩個人自己的內袍都留著
  54: { set: 'hor', mood: [[0, 'hor'], ['@3', 'hor'], ['@3+3.2', 'dusk']], least: 29, shot: sided([[0, { x: 7.5, y: -1.0, z: 0, h: 9, w: 14, pw: 7.5, yaw: 34, pitch: 14 }], ['@1', { x: 5.6, y: -.2, z: 0, h: 5.6, w: 8.4, pw: 5.2, yaw: 40, pitch: 10 }], ['@2-.45', { x: 3.3, y: .55, z: 0, h: 3.6, w: 5.4, pw: 3.8, yaw: 46, pitch: 7 }], ['@2-.4', { x: .02, y: 1.05, h: 2.35, w: 2.9, pw: 2.2, yaw: -8, pitch: 4 }, 'cut'], ['@2+2.6', { x: -.12, y: 1.12, h: 2.15, w: 2.6, pw: 2.0, yaw: -4, pitch: 4 }], ['@2+4', { x: .12, y: 1.12, h: 2.15, w: 2.6, pw: 2.0, yaw: 4, pitch: 4 }], ['@3+.5', { x: .10, y: 1.08, h: 2.3, w: 2.8, pw: 2.1, yaw: 6, pitch: 4 }], ['@3+2.95', { x: .05, y: 1.1, h: 2.5, w: 3.0, pw: 2.3, yaw: 4, pitch: 4 }], ['@3+3', { x: -.1, y: 1.5, h: 4.4, w: 6.2, pw: 4.0, yaw: -14, pitch: 6 }, 'cut'], [1, { x: -.1, y: 2.3, h: 7.6, w: 11, pw: 4.9, yaw: -22, pitch: 6, tall: { y: 1.8, h: 5.1 }, low: { y: 1.8, h: 5.4 } }]]),
    cues: (D, L) => [...ring(L(2) + 2.3), ...ring(L(2) + 3.9), ...[.5, 1.5, 2.7, 4.7, 5.5].map((d) => [L(2) + d, 'cloth', { gain: .28 }])],
    play(s) {
      s.prop('p7hill', { at: [0, 0, 0] }); const cut = s.say(2, -.4);
      const none = { robe: 0, bells: 0, ephod: 0, band: 0, breast: 0, crown: 0, plate: 0 };
      if (s.t < cut) {
        const go = s.lin(-.5, cut + .8), w = (name, lag, z, o) => { const x = mix(11.2, 1.9, go) + lag, d = 9.3 * go; s.put(name, { skin: true, at: [x, hillY(x, z), z], face: -90, walk: d, stride: .85, lean: 0, bend: 5, ...o }); };
        w('moses', 0, -.05, MOSES); w('aaron', 1.15, -.25, { ...AARON, wear: H, hi: true, bells: .4 }); w('eleazar', 2.3, -.05, { wear: wearE, hi: true, don: none });
        for (const n of ['p7mitre', 'p7robe', 'p7ephod']) s.prop(n, { at: [0, -30, 0] });
      } else if (s.t < s.say(3, 3)) handOver(s, s.say(2));
      else farewell(s);
      s.dim(Math.max(cutDim(s, [cut], .4), s.t < s.say(3, 3) ? s.span(s.say(3, 1.9), s.say(3, 2.95)) : 1 - s.span(s.say(3, 3), s.say(3, 4.4))));
    } },

  // 以利亞撒和摩西下山，鈴鐺響；最後停在他穿著整套的樣子
  55: { set: 'hor', mood: 'dusk', shot: [[0, { x: .95, y: 1.1, z: .05, h: 2.4, w: 2.9, pw: 2.1, yaw: 66, pitch: 4 }], ['@1-.3', { x: 1.25, y: 1.05, z: .08, h: 2.6, w: 3.2, pw: 2.2, yaw: 70, pitch: 4 }], ['@1+4', { x: 4.0, y: .5, z: .08, h: 3.2, w: 4.4, pw: 2.7, yaw: 72, pitch: 5 }], ['@2+.8', { x: 6.25, y: .15, z: .06, h: 2.7, w: 3.5, pw: 2.3, yaw: 58, pitch: 4 }], ['@3+.8', { x: 6.32, y: .16, z: .05, h: 2.5, w: 3.1, pw: 2.25, yaw: 34, pitch: 5 }], [1, { x: 6.30, y: .18, z: .05, h: 2.6, w: 3.2, pw: 2.35, yaw: 20, pitch: 6 }]],
    cues: (D, L) => bells(D, (L(1) - .1) / D, (L(2) + 1.1) / D),
    play(s) {
      s.prop('p7hill', { at: [0, 0, 0] }); const a = s.say(1, -.3), b = s.say(2, 1.6), k = slow(s.lin(a, b)), x = mix(1.15, 6.75, k), z = -.1, moving = s.span(a, a + .5) * (1 - s.span(b - .8, b)), turn = s.span(b - .6, b + .8);
      s.put('eleazar', { skin: true, hi: true, wear: wearE, at: [x, hillY(x, z), z], face: mix(90, 38, turn), walk: 5.6 * k, stride: .85, nod: 4, bells: .5 * moving });
      const mx = x - .90, mz = z + .42;   // 走在他左後方，鏡頭轉過來也不會被擋住
      s.put('moses', { ...MOSES, hi: true, at: [mx, hillY(mx, mz), mz], face: mix(88, 62, s.span(b, b + 1.6)), walk: 5.5 * k, stride: .85, nod: 6, look: 12 * s.span(b, b + 1.4) });
    } },
};

// 天快黑了，山頂上只剩摩西和以利亞撒，低著頭站著（規格：不演亞倫的死）
function farewell(s) {
  const M = [-.52, -.05], E = [.40, -.10], fm = 20, fe = -14, m = body(M, fm), e = body(E, fe), hold = (b, n) => ({ at: b.at([n * .035, 1.0 + .02 * n, .235 + .012 * n]), dir: b.dir([-n * .85, -.25, .25]), palm: b.dir([-n * .1, -.1, -1]), curl: .3, thumb: .3 });
  s.put('moses', { ...MOSES, hi: true, at: M, face: fm, bend: 5, nod: 28, l: hold(m, 1), r: hold(m, -1) }); s.put('eleazar', { skin: true, hi: true, wear: wearE, at: E, face: fe, bend: 4, nod: 26, l: rest(e, 1), r: rest(e, -1), bells: 0 });
}

// 山頂上：摩西站在兩個人中間偏後，先轉向亞倫，再轉向以利亞撒
function handOver(s, t0) {
  const A = [-.56, .05], E = [.58, .05], fa = 18, fe = -18, M = [.0, -.31], q = (a, b) => s.span(t0 + a, t0 + b), turn = q(3.2, 3.95), away = q(6.6, 7.8), face = mix(mix(-54, 56, turn), 0, away), me = body(M, face);
  const a = body(A, fa), e = body(E, fe), bow = q(6.5, 8.2);
  // 脫：冠冕和金牌 → 以弗得、帶子、胸牌 → 藍外袍
  const crownOff = q(.35, 1.15), ephOff = s.lin(t0 + 1.35, t0 + 2.1), robeOff = s.lin(t0 + 2.3, t0 + 3.05), robeOn = s.lin(t0 + 4.0, t0 + 4.7), ephOn = s.lin(t0 + 4.8, t0 + 5.45), crownOn = q(5.5, 6.25), took = s.t > t0 + .33, given = s.t > t0 + 6.27;
  const open = (b, k) => (n) => ({ at: b.at([n * (.262 + .07 * k), .935, .06 + .04 * k]), dir: b.dir([n * .12 * k, -1, .18]), palm: b.dir([-n, .1, .25 * k]), curl: .2 });
  const oa = open(a, q(-.2, .4) * (1 - bow)), oe = open(e, q(3.4, 3.9) * (1 - bow));
  s.put('aaron', { ...AARON, hi: true, wear: H, at: A, face: fa, nod: 26 * bow, l: oa(1), r: oa(-1), don: { plate: took ? 0 : 1, crown: took ? 0 : 1, breast: 1 - s.lin(t0 + 1.35, t0 + 1.7), band: 1 - s.lin(t0 + 1.45, t0 + 1.8), ephod: 1 - ephOff, robe: 1 - robeOff, bells: 1 - s.lin(t0 + 2.3, t0 + 2.45) } });
  s.put('eleazar', { skin: true, hi: true, wear: wearE, at: E, face: fe - 20 * bow, nod: 20 * bow, l: oe(1), r: oe(-1), don: { robe: robeOn, bells: s.lin(t0 + 4.55, t0 + 4.8), ephod: s.lin(t0 + 4.8, t0 + 5.25), band: s.lin(t0 + 5.0, t0 + 5.35), breast: s.lin(t0 + 5.1, t0 + 5.45), crown: given ? 1 : 0, plate: given ? 1 : 0 }, bells: 0 });
  // 冠冕：亞倫頭上 → 摩西左手 → 以利亞撒頭上
  const held = me.at([.10, 1.20, .33]), ca = a.at(CROWN), ce = e.at(CROWN); const upOf = (p, y, z = 0) => [p[0], p[1] + y, p[2] + z];
  const c = crownOn > 0 ? curve([held, upOf(held, .62, .10), upOf(ce, .26, .10), ce], crownOn) : curve([ca, upOf(ca, .24, .04), upOf(held, .55, .12), held], crownOff); const yaw = mix(mix(fa, face, crownOff), fe, crownOn);
  s.prop('p7mitre', took && !given ? centred(c, yaw) : { at: [0, -30, 0] });
  // 布搭在左前臂上
  const arm = me.at([.215, 1.085, .13]), chestA = a.at([.10, 1.30, .10]), chestE = e.at([-.10, 1.30, .10]);
  const lay = (name, off, on_, dy) => { const p = mix3(mix3(chestA, [arm[0], arm[1] + dy, arm[2]], off), chestE, on_), k = Math.max(.001, Math.min(1, off * 1.6) * (1 - on_)); s.prop(name, { at: k > .02 ? p : [0, -30, 0], rot: [0, face + 63, 0], scale: k }); };
  lay('p7ephod', q(1.55, 2.25), q(4.75, 5.3), .0); lay('p7robe', q(2.5, 3.2), q(3.95, 4.55), .012);
  // 手
  const grab = (n, k0) => ({ at: [c[0] + me.dir([n * .118, 0, .0])[0], c[1] - .045, c[2] + me.dir([n * .118, 0, 0])[2]], dir: me.dir([-n * .12, .35, .8]), palm: me.dir([-n, .15, 0]), curl: .24, thumb: .2, elbow: me.dir([n * .9, -.6, .1]) });
  const under = { at: [c[0], c[1] - .125, c[2]], dir: me.dir([-.55, .05, .8]), palm: me.dir([-.1, .98, 0]), curl: .22, thumb: .1 }, touch = (p, d = [.1, .1, .95]) => ({ at: p, dir: me.dir(d), palm: me.dir([.55, -.5, .3]), curl: .35, thumb: .4 }), onArm = touch(me.at([.12, 1.16, .20]), [.75, .1, .55]);
  const reach = q(-.35, .3); let L = hmix(hmix(rest(me, 1), grab(1), reach), under, crownOff); L = hmix(L, grab(1), q(5.45, 5.75)); L = hmix(L, rest(me, 1), q(6.35, 7.4));
  let R = hmix(rest(me, -1), grab(-1), reach); R = hmix(R, touch(a.at([.12, 1.22, .17])), q(1.05, 1.45)); R = hmix(R, onArm, q(1.7, 2.2)); R = hmix(R, touch(a.at([.17, 1.42, .06])), q(2.25, 2.6)); R = hmix(R, onArm, q(2.75, 3.2));
  R = hmix(R, touch(e.at([-.17, 1.42, .06])), q(3.85, 4.2)); R = hmix(R, touch(e.at([-.12, 1.18, .19])), q(4.6, 5.0)); R = hmix(R, grab(-1), q(5.3, 5.6)); R = hmix(R, rest(me, -1), q(6.35, 7.4));
  s.put('moses', { ...MOSES, hi: true, at: M, face, bend: 7 * reach * (1 - away), nod: 8 + 16 * bow, l: L, r: R });
}
