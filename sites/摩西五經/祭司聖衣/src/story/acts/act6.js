// 第六幕　七月初十
import { P, H, Y, SONS, AARON, mix, on, ease, turned, body } from './common.js';

// 會幕裡面看進去，門口和院子的東西都收起來
const INSIDE = ['tent_door_screen', 'tent_door_posts', 'laver', 'laver_water', 'altar', 'fence_posts', 'fence_linen', 'gate_screen', 'camp'];
const HOLIEST = [...INSIDE, 'incense_altar', 'lampstand', 'table', 'ark'];   // 至聖所裡；約櫃改用自己畫的 arkbox
// 手機上鏡頭退得比較遠，會退到會幕的牆外面，只看得到牆。
// sided：橫拿手機（畫面很矮）時，側面的鏡頭改用直拿的角度，low 裡面寫的也換上，讓鏡頭留在牆裡面。
// indoors：往東看的鏡頭沒辦法再近，就把牆和頂收起來；near 是橫拿時已經留在牆裡面，不用收。
const low = () => typeof innerWidth === 'number' && innerWidth >= innerHeight && innerHeight < 720;
export const indoors = (s, near) => { if (typeof innerWidth === 'number' && (innerWidth < innerHeight || low() && !near)) s.hide('tent_walls', 'tent_roof', 'fence_posts', 'fence_linen', 'gate_screen', 'camp'); };
const tall = () => typeof innerWidth === 'number' && innerWidth < innerHeight;   // tall 裡面寫的，直拿的時候換上（鏡頭最遠只看得到 140 公尺）
export const sided = (shot) => shot.map(([t, v, ...cut]) => { const o = { ...v }, short = { yaw: v.pyaw ?? v.yaw, ...v.low }, long = v.tall ?? {}; for (const k of new Set([...Object.keys(short), ...Object.keys(long)])) Object.defineProperty(o, k, { enumerable: true, get: () => (low() && k in short ? short[k] : tall() && k in long ? long[k] : v[k]) }); return [t, o, ...cut]; });
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// ── 手。me 是 body(位置, 面向)，side 是 1 左手、-1 右手，位置都是「身前座標」（右手邊是 -x、前面是 +z）
export const rest = (me, side) => ({ at: me.at([side * .262, .925, .05]), dir: me.dir([0, -1, .15]), palm: me.dir([-side, .1, .05]), curl: .22, thumb: .2 });
export const hmix = (a, b, k) => { const c = (q, i) => (Array.isArray(q.curl) ? q.curl[i] : q.curl ?? .22); return { at: mix3(a.at, b.at, k), dir: mix3(a.dir, b.dir, k), palm: mix3(a.palm, b.palm, k), curl: [0, 1, 2, 3].map((i) => mix(c(a, i), c(b, i), k)), thumb: mix(a.thumb ?? .2, b.thumb ?? .2, k), elbow: k > .5 ? b.elbow : a.elbow }; };
// 握著一根往前伸的柄；p 是握住的那一點
const grip = (me, side, p) => ({ at: me.at([p[0] + side * .012, p[1] - .022, p[2]]), dir: me.dir([-side * .72, -.02, .62]), palm: me.dir([-side * .18, .97, -.05]), curl: [1.0, 1.08, 1.12, 1.15], thumb: .95 });
const pan = (me, face, p, tip = 0) => ({ at: me.at([p[0], p[1] - .046, p[2] + .25]), rot: [0, face - 90, tip] });      // 香爐
const spoon = (me, face, p, tip = 0) => ({ at: me.at([p[0], p[1] - .028, p[2] + .20]), rot: [0, face - 90, tip] });   // 裝香的
// 兩手捧著一個盆：y、z 是盆底中間
export const carry = (me, side, y, z, r) => ({ at: me.at([side * r * .80, y + .012, z - .01]), dir: me.dir([-side * .30, .12, .92]), palm: me.dir([-side * .62, .76, .1]), curl: .3, thumb: .12 });
const clasp = (me, side, y = 1.17, z = .235) => ({ at: me.at([side * .022, y, z]), dir: me.dir([-side * .42, .72, .42]), palm: me.dir([-side, .02, -.25]), curl: side > 0 ? .42 : .5, thumb: .4 });

// 香的煙遮在施恩座上面。k 是多濃：0 沒有、1 完全遮住
const cloud = (s, k, up = 1) => {
  for (let i = 0; i < 9; i++) s.smoke(`cloud${i}`, [-17.98 + .34 * (i % 2), .60, -.56 + i * .14], k > .01 ? 1 : 0, { height: .85 * up, spread: .60, color: '#cbb491', opacity: .62 * k });
  for (let i = 0; i < 8; i++) s.smoke(`rim${i}`, [-17.43, .58, -.66 + i * .19], k > .01 ? 1 : 0, { height: .42 * up, spread: .42, color: '#cbb491', opacity: .5 * k });   // 蓋子的邊
  for (let i = 0; i < 4; i++) s.smoke(`side${i}`, [-17.56 - .16 * i, .60, .66], k > .01 ? 1 : 0, { height: .42 * up, spread: .42, color: '#cbb491', opacity: .5 * k });
};
const step = (t0, t1, walk) => { const out = []; for (let i = 0, d = .26; i <= 400; i++) { const x = i / 400; if (walk(x) > d) { out.push([t0 + (t1 - t0) * x, 'step', { gain: .2 }]); d += .52; } } return out; };
// 起步、停下都慢，中間一樣快
const slow = (x) => { const a = .16, y = Math.max(0, Math.min(1, x)), v = 1 / (1 - a); return y < a ? v * y * y / (2 * a) : y > 1 - a ? 1 - v * (1 - y) ** 2 / (2 * a) : v * (y - a / 2); };

export const CROWN = [0, 1.782, -.008];   // 冠冕中心在身上的位置
// 把一件照身上位置做的小物擺到別處：中心在 c、轉 yaw 度
export const centred = (c, yaw) => { const o = body([0, 0], yaw).at(CROWN); return { at: [c[0] - o[0], c[1] - o[1], c[2] - o[2]], rot: [0, yaw, 0] }; };
export const curve = ([a, b, c, d], t) => a.map((v, i) => v * (1 - t) ** 3 + 3 * b[i] * t * (1 - t) ** 2 + 3 * c[i] * t * t * (1 - t) + d[i] * t ** 3);

// 用指頭彈血：左手托著盆，右手沾一下、舉起來、往前彈。times 是每一次彈出去的秒數
function sprinkle(s, me, times, name, target) {
  const bowl = [.085, 1.045, .315], inBowl = { at: me.at([.015, 1.175, .285]), dir: me.dir([.42, -.86, .28]), palm: me.dir([.35, -.25, -.9]), curl: [.08, .5, .7, .8], thumb: .5 };
  const up = { at: me.at([-.13, 1.30, .27]), dir: me.dir([.12, .55, .72]), palm: me.dir([.25, .30, .75]), curl: [.35, .55, .7, .78], thumb: .75 }, out = { at: me.at([-.05, 1.20, .47]), dir: me.dir([.06, -.22, .97]), palm: me.dir([.1, -.95, -.2]), curl: [.05, .16, .3, .38], thumb: .2 };
  let hand = rest(me, -1), first = times[0];
  hand = hmix(hand, inBowl, s.span(first - 1.5, first - .8));
  times.forEach((t, i) => {
    const gap = i ? t - times[i - 1] : 1.6, d = Math.min(.42, gap * .42);
    if (i) hand = hmix(hand, inBowl, s.span(times[i - 1] + gap * .30, t - d));
    hand = hmix(hand, up, s.span(t - d, t - d * .42)); hand = hmix(hand, out, s.span(t - d * .34, t + .02));
    if (s.t > t - .06 && s.t < t + .62) s.drops(`${name}${i % 3}`, me.at([-.03, 1.18, .60]), target(i), s.lin(t - .06, t + .52), { n: 16, color: '#8c1610' });
  });
  hand = hmix(hand, rest(me, -1), s.span(times.at(-1) + .9, times.at(-1) + 2.2));
  s.prop('bloodbowl', { at: me.at(bowl), scale: .82 });
  return { l: { at: me.at([bowl[0] + .035, bowl[1] - .010, bowl[2] - .02]), dir: me.dir([-.55, .02, .82]), palm: me.dir([-.12, .98, .05]), curl: .28, thumb: .15 }, r: hand };
}

export default {
  // 遠遠看幔子，慢慢靠近；要講難過的事，暗下來
  act6: { set: 'court', mood: [[0, 'inner'], ['@2', 'inner'], ['@2+3.6', 'lamp']], hide: INSIDE, shot: [[0, { x: -13.2, y: 1.95, h: 4.3, w: 4.9, pw: 3.3, yaw: 90, pitch: 1 }], ['@1', { x: -14.2, y: 1.95, h: 4.0, w: 4.5, pw: 3.1, yaw: 90, pitch: 1 }], ['@2-.3', { x: -15.2, y: 1.95, h: 2.9, w: 3.3, pw: 2.5, yaw: 90, pitch: 0 }], [1, { x: -15.3, y: 1.95, h: 2.5, w: 2.9, pw: 2.3, yaw: 90, pitch: 0 }]],
    play(s) { s.dim(.62 * s.span(s.say(2, .2), s.say(2, 3.4))); } },

  // 四個兒子一排。講到兩個人的名字，他們暗下去；再亮起來的時候，只剩兩個空的衣架
  40: { set: 'plain', mood: 'stand', shot: [[0, { x: 0, y: 1.04, h: 2.4, w: 4.5, pw: 4.4, yaw: -10, pitch: 4 }], ['@1', { x: -.35, y: 1.06, h: 2.3, w: 4.1, pw: 4.1, yaw: -6, pitch: 4 }], ['@1+3.4', { x: -1.02, y: 1.10, h: 2.15, w: 2.6, pw: 2.4, yaw: 2, pitch: 4 }], ['@2-.5', { x: -1.02, y: 1.10, h: 2.15, w: 2.6, pw: 2.4, yaw: 4, pitch: 4 }], ['@2-.45', { x: -.1, y: 1.04, h: 2.4, w: 4.5, pw: 4.3, yaw: -4, pitch: 4 }, 'cut'], ['@2+2.2', { x: .55, y: 1.05, h: 2.3, w: 3.8, pw: 3.3, yaw: 4, pitch: 4 }], [1, { x: .85, y: 1.06, h: 2.25, w: 3.2, pw: 2.8, yaw: 7, pitch: 4 }]],
    play(s) {
      const back = s.say(2, -.45), left = s.t >= back, fall = s.span(s.say(1, 3.2), s.say(1, 6.0));
      SONS.forEach((name, i) => {
        const x = (i - 1.5) * 1.02, at = [x, .06 * Math.abs(i - 1.5)];
        if (i < 2 && left) { s.prop(`stand#${i}`, { at: [at[0], 0, at[1]] }); return; }
        const grief = i > 1 ? s.span(s.say(2, .3), s.say(2, 2.4)) : 0;
        s.put(`son${i}`, { at, wear: P, skin: true, face: 0, fade: i < 2 ? 1 - .94 * fall : 1, nod: 5 + 20 * grief });
        if (i < 2 && s.t > s.say(1, .1 + .7 * i) && s.t < s.say(1, 3.6)) s.label(name, [x, 2.03, 0]);
        if (i > 1 && s.t > s.say(2, 1.1)) s.label(name, [x, 2.03, 0]);
      });
      if (!left) for (const i of [0, 1]) s.prop(`stand#${i}`, { at: [0, -9, 0] });   // 先載好
      s.dim(Math.max(s.span(s.say(1, 5.2), s.say(2, -.5)) * (left ? 0 : 1), left ? 1 - s.span(back, s.say(2, .7)) : 0));
    } },

  // 亞倫站在離幔子很遠的地方，沒有往前走
  41: { set: 'court', mood: 'inner', shot: sided([[0, { x: -13.2, y: 1.75, h: 3.7, w: 4.0, pw: 2.9, yaw: 90, pitch: 2 }], ['@0+3.2', { x: -13.6, y: 1.75, h: 3.4, w: 3.8, pw: 2.8, yaw: 90, pitch: 2 }], ['@1-.4', { x: -15.35, y: 1.62, z: .42, h: 1.9, w: 2.2, pw: 1.7, yaw: 90, pitch: 0 }], ['@1', { x: -11.2, y: 1.12, h: 2.6, w: 2.7, pw: 1.9, yaw: -86, pyaw: -88, pitch: 4, low: { y: 1.32, h: 1.75 } }, 'cut'], [1, { x: -11.2, y: 1.14, h: 2.3, w: 2.4, pw: 1.7, yaw: -84, pyaw: -87, pitch: 4, low: { y: 1.34, h: 1.65 } }]]),
    play(s) {
      if (s.t < s.say(1)) s.hide(...INSIDE); else { indoors(s, true); s.hide('veil', 'veil_posts', 'incense_altar', 'ark', 'laver', 'laver_water', 'altar'); }   // 後半從幔子那一邊看他
      const bow = on(s, 1, 2.4, 2.2); s.put('aaron', { ...AARON, hi: true, wear: H, at: [-11.2, -.55], face: -90, nod: 4 + 16 * bow });
      s.dim(Math.max(s.span(s.say(1, -.45), s.say(1, -.02)) * (s.t < s.say(1) ? 1 : 0), s.t >= s.say(1) ? 1 - s.span(s.say(1), s.say(1, .5)) : 0));
    } },

  // 從高處看，大家都停下來；再近看一群人把手上的工作放下，低頭禱告
  42: { set: 'court', mood: 'day', shot: sided([[0, { x: 1, y: 1.4, h: 30, w: 49, pw: 17, yaw: 62, pitch: 41, tall: { h: 17 }, low: { h: 19 } }], ['@1-.05', { x: 3, y: 1.4, h: 26, w: 43, pw: 14.5, yaw: 54, pitch: 36, tall: { h: 14.5 }, low: { h: 17 } }], ['@1', { x: 1.9, y: 1.0, z: 20, h: 2.5, w: 4.3, pw: 3.1, yaw: 192, pitch: 7 }, 'cut'], ['@2', { x: 1.9, y: 1.05, z: 20, h: 2.35, w: 4.0, pw: 2.9, yaw: 184, pitch: 6 }], [1, { x: 1.9, y: 1.12, z: 20, h: 2.05, w: 3.4, pw: 2.6, yaw: 174, pitch: 5 }]]),
    play(s) {
      const near = s.t >= s.say(1, -.01); if (near) s.hide('fence_linen', 'fence_posts', 'altar', 'laver', 'laver_water'); else { s.crowd('court', 1); s.crowd('gate', 1); s.smoke('altar', [8, 1.4, 0], .35, { height: 5, spread: .7 }); }
      const folk = [
        { x: .35, z: 20.25, tint: '#7b5f43', put: .7, old: true }, { x: 1.15, z: 20.0, tint: '#7a4b3c', scarf: '#b08c63', put: 1.5, load: 'basket' }, { x: 2.0, z: 20.3, tint: '#5f6a63', scarf: '#8a4a36', put: 3.1, load: 'jar', guest: true },
        { x: 2.8, z: 19.95, tint: '#8d7b5e', put: 2.0, load: 'tool' }, { x: 3.5, z: 20.35, tint: '#6b5138', put: .7 }];
      folk.forEach((p, i) => {
        const at = [p.x, near ? p.z : p.z + 60], face = 180 + (i - 2) * 5, me = body(at, face), down = on(s, 1, p.put, 1.5), up = on(s, 1, p.put + 1.6, 1.3), bend = down * (1 - up), pray = on(s, 2, .3 + .25 * i, 1.8), woman = !!p.scarf && !p.guest;
        const y0 = p.load === 'tool' ? 1.0 : .98, low = p.load === 'jar' ? .40 : .36, y = mix(y0, low, down), z = mix(.30, .43, down), floor = me.at([p.load === 'tool' ? -.10 : 0, 0, .46]);
        const wide = p.load === 'jar' ? .15 : .19, hold = (q) => p.load === 'tool' ? (q < 0 ? { at: me.at([-.12, mix(1.02, .34, down), mix(.29, .44, down)]), dir: me.dir([.3, -.35 - .5 * down, .85]), palm: me.dir([.3, -.9, -.1]), curl: .55, thumb: .6 } : rest(me, 1))
          : { at: me.at([q * wide, y, z]), dir: me.dir([-q * .25, -.55, .8]), palm: me.dir([-q, .1, .05]), curl: .25, thumb: .15 };
        const free = (q) => hmix(p.load ? hmix(hold(q), rest(me, q), up) : rest(me, q), clasp(me, q), pray);
        s.put(`f${i}`, { wear: p.scarf ? ['tunic', 'scarf'] : ['tunic'], tint: p.tint, scarf: p.scarf, skin: true, old: p.old, beard: woman ? false : undefined, at, face, bend: 42 * bend + 7 * pray, nod: 12 * bend + 6 + 22 * pray, l: free(1), r: free(-1) });
        // 東西放到地上就留在那裡
        const k = down, sit = me.at([0, 0, .46]);
        if (p.load === 'basket') s.prop('basket', { at: mix3(me.at([0, y0 - .14, .33]), sit, k), scale: 1 });
        if (p.load === 'jar') s.prop('jar', { at: mix3(me.at([0, y0 - .24, .31]), sit, k), scale: .78 });
        if (p.load === 'tool') s.prop('knife', { at: mix3(me.at([-.12, 1.0, .37]), [floor[0], .004, floor[2]], k), rot: [0, face - 90, 0], scale: 1.15 });
      });
      if (near && s.t > s.say(1, 3.0) && s.t < s.say(2, -.2)) s.label('寄居的外人', [2.0, 1.98, 20.3]);
    } },

  // 平日最漂亮的那一套只掛在衣架上比較；洗身；四件細麻衣自己一件一件穿上；最後兩套並排
  43: { set: 'plain', mood: 'stand', shot: sided([[0, { x: 0, y: .98, h: 2.2, w: 1.7, pw: 1.35, yaw: -20, pitch: 4 }], ['@0+3.4', { x: 0, y: 1.18, h: 1.45, w: 1.3, pw: 1.0, yaw: -10, pitch: 5 }], ['@1', { x: 0, y: 1.1, h: 1.7, w: 1.4, pw: 1.1, yaw: 4, pitch: 4 }], ['@2-.05', { x: 0, y: 1.02, h: 2.0, w: 1.6, pw: 1.25, yaw: 10, pitch: 4 }], ['@2', { x: .44, y: 1.32, h: 2.0, w: 2.6, pw: 2.7, yaw: 3, pitch: 4, tall: { x: .37 } }, 'cut'], ['@3-.25', { x: .44, y: 1.36, h: 1.9, w: 2.5, pw: 2.7, yaw: 0, pitch: 4, tall: { x: .37 } }], ['@3-.2', { x: .24, y: 1.02, h: 2.2, w: 2.6, pw: 2.6, yaw: 2, pitch: 4, tall: { x: .40 } }, 'cut'], ['@3+1.6', { x: .2, y: 1.10, h: 2.0, w: 2.4, pw: 2.55, yaw: -2, pitch: 4, tall: { x: .40 } }], ['@3+3.85', { x: .2, y: 1.16, h: 2.0, w: 2.4, pw: 2.55, yaw: -4, pitch: 4, tall: { x: .40 } }], ['@3+3.9', { x: 0, y: 1.0, h: 2.35, w: 2.5, pw: 2.0, yaw: -6, pitch: 4 }, 'cut'], [1, { x: 0, y: .98, h: 2.25, w: 2.3, pw: 1.9, yaw: 4, pitch: 4 }]]),
    cues: (D, L) => [[L(2) + 2.7, 'cloth', { gain: .25 }], [L(2) + 4.6, 'cloth', { gain: .28 }], [L(2) + 5.5, 'cloth', { gain: .25 }], [L(3) + .4, 'cloth', { gain: .25 }], [L(3) + 3.0, 'cloth', { gain: .2 }]],
    play(s) {
      const a = s.say(2), b = s.say(2, 2.1), c = s.say(3, -.2), d = s.say(3, 3.9), wash = s.t >= a && s.t < b, dress = s.t >= b && s.t < d, after = s.t >= d;
      // 平日那一套只在衣架上：先看它，反過來就暗下去；他穿衣服的時候，它掛在旁邊暗處
      s.put('high', { wear: H, hi: true, at: after ? [-.55, 0] : s.t < a ? [0, 0] : [1.58, -1.7], face: after ? 14 : s.t < a ? 0 : -14, fade: after ? 1 : s.t < a ? 1 - .55 * s.span(s.say(1, .2), s.say(1, 2.4)) : .10 });
      s.put('yom', { wear: Y, hi: true, at: after ? [.55, 0] : [44, 0], face: -10 });
      if (after && s.t > d + .6) { const lx = low() ? .80 : .55; s.label('平常那一套', [-lx, 2.07, 0]); s.label('這一天的四件', [lx, 2.07, 0]); }
      bathe(s, [0, 0], 0, wash, s.lin(a + .15, s.say(2, 2.3))); fourPieces(s, b, c, wash, dress);
      s.dim(Math.max(.9 * s.span(s.say(2, -.5), a) * (s.t < a ? 1 : 0), wash ? 1 - s.span(a, a + .35) : 0, 1 - Math.abs(s.t - b) / .22, 1 - Math.abs(s.t - c) / .28, 1 - Math.abs(s.t - d) / .35));
    } },

  // 亞倫的手按在公牛頭上（不演宰殺）
  44: { set: 'court', mood: 'day', shot: [[0, { x: 3.35, y: 1.05, z: -1.9, h: 2.6, w: 3.7, pw: 2.9, yaw: 20, pyaw: 30, pitch: 8 }], ['@1-.4', { x: 3.45, y: 1.12, z: -1.9, h: 2.1, w: 2.9, pw: 2.3, yaw: 14, pyaw: 22, pitch: 9 }], ['@1+2.6', { x: 3.45, y: 1.30, z: -1.85, h: 1.2, w: 1.6, pw: 1.25, yaw: 8, pyaw: 14, pitch: 14 }], ['@2', { x: 3.46, y: 1.28, z: -1.85, h: 1.25, w: 1.7, pw: 1.3, yaw: 4, pyaw: 10, pitch: 13 }], ['@3-.6', { x: 3.6, y: 1.05, z: -1.9, h: 2.4, w: 3.4, pw: 2.7, yaw: -2, pyaw: 6, pitch: 8 }], [1, { x: 3.6, y: 1.05, z: -1.9, h: 2.4, w: 3.4, pw: 2.7, yaw: -5, pyaw: 4, pitch: 8 }]],
    play(s) {
      const walk = slow(s.lin(s.say(0, -.7), s.say(0, 3.0))), x = mix(1.50, 3.06, walk), face = 96, me = body([x, -1.72], face), lay = on(s, 0, 2.7, 1.5), breath = .004 * Math.sin(s.clock * 1.7);
      s.prop('bull', { at: [5.05, 0, -2.0], rot: [0, -84, 0] });
      // 利 4:4 說大祭司獻贖罪祭的公牛，要「按手在牛的頭上」：一隻手
      const hand = { at: [3.635, 1.425 + breath, -1.835], dir: me.dir([-.12, -.30, .94]), palm: [.30, -.95, 0], curl: .14, thumb: .1 };
      s.put('aaron', { ...AARON, hi: true, wear: Y, at: [x, -1.72], face, walk: 1.56 * walk, stride: .8, bend: 6 * lay, nod: 8 + 12 * lay, l: hmix(rest(me, 1), hand, lay) });
      s.smoke('altar', [8, 1.4, 0], .3, { height: 5, spread: .7 });
    } },

  // 右手拿香爐到壇上裝火炭；兩手捧香，放進小器皿；最後兩樣都拿在手上
  45: { set: 'court', mood: 'day', loop: { name: 'fire', gain: .08 }, shot: [[0, { x: 6.7, y: 1.36, z: .3, h: 1.5, w: 2.0, pw: 1.95, yaw: 14, pitch: 22 }], ['@0+2.2', { x: 6.95, y: 1.40, z: .3, h: 1.05, w: 1.45, pw: 1.7, yaw: 8, pitch: 31 }], ['@0+4.55', { x: 6.85, y: 1.38, z: .3, h: 1.15, w: 1.5, pw: 1.7, yaw: 2, pitch: 29 }], ['@0+4.6', { x: 5.0, y: .56, z: 1.02, h: .62, w: .86, pw: .74, yaw: 14, pitch: 34 }, 'cut'], ['@1-.1', { x: 5.0, y: .54, z: 1.02, h: .56, w: .78, pw: .7, yaw: 6, pitch: 36 }], ['@1-.05', { x: 4.55, y: 1.12, z: .7, h: .75, w: .95, pw: .8, yaw: -58, pitch: 16 }, 'cut'], ['@1+1.5', { x: 4.5, y: 1.1, z: .7, h: .95, w: 1.2, pw: 1.0, yaw: -54, pitch: 13 }], [1, { x: 3.4, y: 1.02, z: .7, h: 2.3, w: 2.7, pw: 1.9, yaw: -48, pitch: 6 }]],
    play(s) {
      const a = s.say(0), b = s.say(0, 4.6), c = s.say(1, -.05);
      s.flame('altar', [8, 1.28, 0], .36); s.flame('near', [7.86, 1.32, .10], .13, { light: 1.2 }); s.smoke('altar', [8, 1.6, 0], .3, { height: 4.5, spread: .7 });
      s.prop('p6embers', { at: [7.62, 1.328, .25] });
      if (s.t < b) {
        // 香爐伸到火炭裡舀一下，提起來就裝滿了
        const at = [6.28, .55], face = 100, me = body(at, face), go = s.span(a + .5, a + 1.7), dip = s.span(a + 1.7, a + 2.4), out = s.span(a + 2.9, a + 4.3), full = s.lin(a + 2.05, a + 2.75);
        const carryP = [-.17, 1.12, .24], over = [-.15, 1.53, .50], inFire = [-.13, 1.435, .56]; let p = mix3(carryP, over, go); p = mix3(p, inFire, dip); p = mix3(p, over, s.span(a + 2.75, a + 3.3)); p = mix3(p, [-.17, 1.30, .34], out);
        const tip = -9 * dip * (1 - s.span(a + 2.6, a + 3.1));
        s.prop('p6censer', { ...pan(me, face, p, tip), p: full });
        s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, bend: 6 * go * (1 - out), nod: 14, r: grip(me, -1, p), l: rest(me, 1) });
      } else if (s.t < c) {
        // 蹲在矮桌後面，兩手捧起香，倒進小器皿
        const at = [5.0, .50], face = 0, me = body(at, face), y0 = -.40, u = s.t - b, down = s.span(b + .1, b + .75), lift = s.span(b + 1.0, b + 1.7), over = s.span(b + 1.7, b + 2.5), pour = s.span(b + 2.55, b + 3.2), away = s.span(b + 3.3, b + 3.9);
        const bx = 5.17, sx = 4.85, tz = 1.0; let q = mix3([bx - .01, .72, tz - .06], [bx, .545, tz - .045], down); q = mix3(q, [bx - .03, .665, tz - .05], lift); q = mix3(q, [sx + .01, .625, tz - .05], over); q = mix3(q, [sx + .01, .70, tz - .16], away);
        const got = s.lin(b + .75, b + 1.05) * (1 - s.lin(b + 2.6, b + 3.1)), open = pour * (1 - away), cup = (k) => ({ at: [q[0] + k * (.040 + .022 * open), q[1] - .012, q[2]], dir: [-k * .18, -.12 - .45 * open - .35 * (1 - lift), .95], palm: [-k * (.52 - .2 * open), .84, -.05 + .2 * open], curl: .34 - .12 * open, thumb: .15, elbow: [k * .8, -.6, -.4] });
        s.prop('p6bench', { at: [5.0, 0, tz + .02] }); s.prop('p6bowl', { at: [bx, .45, tz], p: 1 - .35 * s.lin(b + .75, b + 1.2) }); s.prop('p6spoon', { at: [sx, .45, tz], rot: [0, 155, 0], p: s.lin(b + 2.65, b + 3.2) });
        s.prop('p6incense', { at: [q[0], q[1] + .020, q[2] + .028], p: got, scale: .92 });
        if (pour > 0 && away < .6) s.stream('fall', [sx, q[1] + .004, tz - .015], [sx, .478, tz], 2 * s.lin(b + 2.6, b + 3.2), { r: .012, arc: 0, color: '#c2a274' });
        s.put('aaron', { ...AARON, hi: true, wear: Y, at: [at[0], y0, at[1]], face, bend: 17, nod: 24, l: cup(1), r: cup(-1) });
        s.prop('p6censer', { at: [5.62, .0, 1.12], rot: [0, 200, 0], p: 1 });
      } else {
        // 右手香爐、左手香，往會幕走
        const walk = slow(s.lin(c + 1.6, s.D + .6)), x = mix(4.75, 2.67, walk), at = [x, .7], face = -90, me = body(at, face), sway = .006 * Math.sin(walk * 11), R = [-.165, 1.09 + sway, .23], L = [.165, 1.09 - sway, .23];
        s.prop('p6censer', { ...pan(me, face, R), p: 1 }); s.prop('p6spoon', { ...spoon(me, face, L), p: 1 });
        s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, walk: 2.08 * walk, stride: .8, nod: 12 - 6 * walk, r: grip(me, -1, R), l: grip(me, 1, L) });
      }
      if (s.t < b) { s.prop('p6bench', { at: [5.0, 0, -9] }); s.prop('p6bowl', { at: [5.2, -9, 0], p: 1 }); s.prop('p6spoon', { at: [5, -9, 0], p: 0 }); s.prop('p6incense', { at: [5, -9, 0], p: 0 }); }   // 先載好
      const cut = Math.min(Math.abs(s.t - b), Math.abs(s.t - c)); s.dim(.85 * Math.max(0, 1 - cut / .3));
    } },

  // 會幕裡只有他一個人，一步一步往裡走；沒有配樂、沒有鈴聲，燈臺沒有點
  46: { set: 'court', music: 0, mood: 'inner', hide: INSIDE, shot: [[0, { x: -9.6, y: 1.75, h: 4.0, w: 4.6, pw: 3.1, yaw: 90, pitch: 3 }], ['@1', { x: -11.0, y: 1.7, h: 3.6, w: 4.2, pw: 2.9, yaw: 90, pitch: 3 }], [1, { x: -13.6, y: 1.55, h: 3.0, w: 3.5, pw: 2.5, yaw: 90, pitch: 3 }]],
    cues: (D) => step(.6, D + 1, (x) => 5.0 * slow(x)).filter(([t]) => t < D - .1),
    play(s) {
      const k = slow(s.lin(.6, s.D + 1)), x = mix(-8.2, -13.2, k), face = -90, at = [x, -.42], me = body(at, face), sway = .005 * Math.sin(k * 30), R = [-.165, 1.09 + sway, .23], L = [.165, 1.09 - sway, .23], pot = pan(me, face, R);
      s.prop('p6censer', { ...pot, p: 1 }); s.prop('p6spoon', { ...spoon(me, face, L), p: 1 }); s.flame('ember', [pot.at[0], pot.at[1] + .045, pot.at[2]], .012, { light: .9, lift: .16 }); s.smoke('coal', [pot.at[0], pot.at[1] + .06, pot.at[2]], .4, { height: .5, spread: .10, opacity: .16 });
      s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, walk: 5.0 * k, stride: .72, nod: 8, r: grip(me, -1, R), l: grip(me, 1, L) });
    } },

  47: { set: 'court', music: 0, mood: 'inner', clip: ['47'], clipLen: [10.625], min: 11, cues: () => [[.95, 'step', { gain: .35 }], [5.8, 'step', { gain: .3 }], [6.72, 'step', { gain: .3 }], [7.64, 'step', { gain: .3 }]] },

  // 先從約櫃這一邊看他（約櫃在鏡頭後面）：把香放在火炭上，煙冒起來；煙夠濃了，才轉過去看，蓋子已經遮住
  48: { set: 'court', music: 0, mood: 'inner', loop: { name: 'fire', gain: .07 }, hide: HOLIEST, shot: sided([[0, { x: -16.35, y: .54, h: 1.5, w: 1.6, pw: 1.2, yaw: -76, pyaw: -84, pitch: 12 }], ['@0+1.3', { x: -16.42, y: .38, h: 1.08, w: 1.25, pw: .95, yaw: -74, pyaw: -84, pitch: 17 }], ['@0+2.9', { x: -16.42, y: .38, h: 1.08, w: 1.25, pw: .95, yaw: -73, pyaw: -84, pitch: 17 }], ['@0+4.6', { x: -16.4, y: .56, h: 1.45, w: 1.55, pw: 1.15, yaw: -72, pyaw: -84, pitch: 12 }], ['@0+4.65', { x: -17.0, y: .74, z: -.05, h: 1.75, w: 2.1, pw: 1.5, yaw: 66, pyaw: 80, pitch: 13 }, 'cut'], [1, { x: -17.0, y: .88, z: -.05, h: 2.0, w: 2.4, pw: 1.7, yaw: 67, pyaw: 80, pitch: 10 }]]),
    play(s) {
      const a = s.say(0), turnAt = s.say(0, 4.65), see = s.t >= turnAt, face = -90, at = [-16.08, see ? -.36 : 0], me = body(at, face), y = -.52, coal = [-16.62, .0, see ? .10 : .03];   // 轉過去以後，他往旁邊一點，香爐才不會被身體擋住
      // 跪著，香爐剛放到地上；左手把裝香的移到火炭上面，轉手腕倒下去
      const free = s.span(.15, a + .5), reach = s.span(a + .1, a + 1.25), pour = s.span(a + 1.4, a + 2.1), done = s.span(a + 2.9, a + 3.8), smokeK = s.lin(a + 2.2, a + 5.2), tip = 80 * pour * (1 - done), rad = tip * Math.PI / 180;
      s.prop('p6censer', { at: coal, rot: [0, -180, 0], p: 1 });
      let L = mix3([.20, .56, .30], [.07, .36, .335], reach); L = mix3(L, [.20, .54, .28], done);
      const sp = me.at([L[0] - .028 * Math.sin(rad), L[1] - .028 * Math.cos(rad), L[2] + .20]), g = grip(me, 1, L), roll = mix3(g.palm, me.dir([-.96, .1, -.05]), Math.sin(rad));
      s.prop('p6spoon', { at: sp, rot: [-tip, -180, 0], p: 1 - s.lin(a + 1.75, a + 2.3) }); s.prop('p6incense', { at: [coal[0], .042, coal[2]], p: .9 * s.lin(a + 1.8, a + 2.35) * (1 - .55 * s.lin(a + 3, a + 8)), scale: 1.05 });
      if (s.t > a + 1.65 && s.t < a + 2.6) s.stream('incense', [sp[0], sp[1] - .02, sp[2] - .045], [coal[0], .055, coal[2]], 2 * s.lin(a + 1.65, a + 2.5), { r: .0065, arc: 0, color: '#a5855a' });
      const onPan = grip(me, -1, [-.03, .046, .29]), lap = { at: me.at([-.15, .52, .245]), dir: me.dir([.42, -.86, .22]), palm: me.dir([.12, -.25, -.95]), curl: .22, thumb: .2 };
      s.put('aaron', { ...AARON, hi: true, wear: Y, at: [at[0], y, at[1]], face, bend: 58 - 22 * free - 20 * done, nod: 6 + 12 * free, l: { ...g, palm: roll }, r: hmix(onPan, lap, free) });
      s.flame('coal', [coal[0], .05, coal[2]], .012, { light: see ? .75 : .8, lift: .3 });
      // 煙從香爐往上，再往約櫃漫過去
      s.smoke('column', [coal[0], .07, coal[2]], .12 + .88 * smokeK, { height: mix(.5, 1.5, smokeK), spread: mix(.12, .50, smokeK), color: '#d2bd9a', opacity: .5 });
      s.prop('arkbox', { at: see ? [-17.8, 0, 0] : [-17.8, -9, 0] });
      if (see) {
        const grow = s.lin(turnAt, turnAt + 3); s.hide('veil', 'veil_posts'); cloud(s, 1, 1 + .35 * s.lin(turnAt, s.D)); s.smoke('spread', [-17.3, 1.0, -.1], grow, { height: 1.1, spread: 1.15, color: '#cbb491', opacity: .34 });
        s.smoke('drift1', [-16.86, .34, .03], 1, { height: .62, spread: .42, color: '#d2bd9a', opacity: .42 }); s.smoke('drift2', [-17.14, .52, .02], 1, { height: .62, spread: .5, color: '#cfb893', opacity: .42 });
      } else { indoors(s); const near = s.lin(a + 3.0, a + 4.6); s.smoke('spread', [-17.0, .35, .05], near, { height: 1.2, spread: .8, color: '#d2bd9a', opacity: .5 }); }
      s.dim(Math.max(0, 1 - Math.abs(s.t - turnAt) / .35));
    } },

  // 指頭沾血：先彈在施恩座的東面，再往前面的地上彈七次。施恩座一直有煙遮著
  49: { set: 'court', music: 0, mood: 'inner', hide: [...HOLIEST, 'veil', 'veil_posts'], shot: sided([[0, { x: -16.9, y: .92, z: -.38, h: 2.3, w: 2.7, pw: 1.8, yaw: 69, pyaw: 80, pitch: 8 }], ['@1+.4', { x: -16.9, y: .98, z: -.42, h: 1.9, w: 2.3, pw: 1.6, yaw: 66, pyaw: 80, pitch: 9 }], ['@1+3.0', { x: -16.9, y: .98, z: -.42, h: 1.9, w: 2.3, pw: 1.6, yaw: 66, pyaw: 80, pitch: 9 }], ['@1+4.3', { x: -16.85, y: .80, z: -.40, h: 2.1, w: 2.4, pw: 1.6, yaw: 66, pyaw: 80, pitch: 15 }], ['@2+2.5', { x: -16.85, y: .80, z: -.40, h: 2.1, w: 2.4, pw: 1.6, yaw: 67, pyaw: 80, pitch: 15 }], [1, { x: -16.9, y: .90, z: -.40, h: 2.35, w: 2.7, pw: 1.8, yaw: 70, pyaw: 81, pitch: 9 }]]),
    play(s) { sevenTimes(s, [s.say(1, 2.6)], Array.from({ length: 7 }, (_, i) => s.say(1, 4.5 + .86 * i)), true, 0); } },

  // 給百姓的公山羊牽到跟前（不演宰殺）；兩手捧著血走進幔子；也是這樣彈
  50: { set: 'court', music: 0, least: 15.2, mood: [[0, 'day'], ['@0+3.99', 'day'], ['@0+4', 'inner']], shot: sided([[0, { x: 3.65, y: .98, z: -1.7, h: 2.35, w: 3.1, pw: 2.3, yaw: 20, pyaw: 24, pitch: 7 }], ['@0+3.9', { x: 3.6, y: .98, z: -1.7, h: 2.0, w: 2.7, pw: 2.0, yaw: 12, pyaw: 16, pitch: 7 }], ['@0+4', { x: -12.6, y: 1.10, z: .55, h: 1.75, w: 2.0, pw: 1.4, yaw: -80, pyaw: -86, pitch: 6, low: { y: 1.2, h: 1.45 } }, 'cut'], ['@0+6.8', { x: -14.1, y: 1.12, z: .55, h: 1.5, w: 1.75, pw: 1.25, yaw: -78, pyaw: -86, pitch: 7, low: { x: -13.7, y: 1.25, h: 1.25 } }], ['@0+6.85', { x: -16.9, y: .98, z: -.42, h: 1.95, w: 2.35, pw: 1.6, yaw: 66, pyaw: 80, pitch: 10 }, 'cut'], ['@1+.5', { x: -16.85, y: .80, z: -.40, h: 2.1, w: 2.5, pw: 1.65, yaw: 66, pyaw: 80, pitch: 14 }], [1, { x: -16.9, y: .94, z: -.40, h: 2.35, w: 2.7, pw: 1.8, yaw: 70, pyaw: 81, pitch: 9 }]]),
    play(s) {
      const a = s.say(0), b = a + 4, c = a + 6.85, F = [-.978, .208], L = [.208, .978], G = [4.12, -1.95];
      const k = slow(s.lin(b - .4, c + .4)), x2 = mix(-12.35, -14.43, k), yb = 1.05 + .004 * Math.sin(k * 16), carryer = body([x2, .62], -90);
      if (s.t < b) {
        const face = 108, at = [3.06, -1.52], me = body(at, face), hand = [G[0] + .965 * F[0] + .57 * L[0], .955, G[1] + .965 * F[1] + .57 * L[1]], sad = s.span(a + 1.2, a + 3.4);
        s.prop('goat', { at: [G[0], 0, G[1]], rot: [0, -78, 0] }); s.prop('p7lead', { at: [G[0], 0, G[1]], rot: [0, 192, 0], scale: [1, 1.055, -1] });
        s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, bend: 4 * sad, nod: 8 + 16 * sad, l: rest(me, 1), r: { at: hand, dir: me.dir([.25, -.35, .85]), palm: me.dir([.75, .35, -.3]), curl: .95, thumb: .8 } }); s.smoke('altar', [8, 1.4, 0], .3, { height: 5, spread: .7 });
      } else if (s.t < c) {
        indoors(s, true); s.hide('veil', 'veil_posts', 'ark', 'laver', 'laver_water', 'altar');   // 從幔子那一邊看他走過來
        s.put('aaron', { ...AARON, hi: true, wear: Y, at: [x2, .62], face: -90, walk: 2.08 * k, stride: .75, nod: 14, l: carry(carryer, 1, yb, .34, .13), r: carry(carryer, -1, yb, .34, .13) });
      } else { s.hide(...HOLIEST, 'veil', 'veil_posts'); sevenTimes(s, [c + .95], Array.from({ length: 7 }, (_, i) => c + 1.95 + .72 * i), false, 7); }
      if (s.t < c) { s.prop('arkbox', { at: [0, -9, 0] }); s.prop('p6drops', { at: [0, -9, 0], p: 7 }); s.prop('bloodbowl', s.t < b ? { at: [0, -9, 0] } : { at: carryer.at([0, yb, .34]) }); }
      const cut = Math.min(Math.abs(s.t - b), Math.abs(s.t - c)); s.dim(Math.max(0, 1 - cut / .4));
    } },
};

// 約櫃前面：站著彈血。top 是彈在施恩座東面的時間，front 是彈在前面的時間
function sevenTimes(s, top, front, count, before) {
  const at = [-16.52, -.72], face = -54, me = body(at, face), all = [...top, ...front], n = top.length, coal = [-16.62, 0, .30];
  s.prop('arkbox', { at: [-17.8, 0, 0] }); cloud(s, 1, 1.25); s.smoke('spread', [-17.5, 1.0, -.05], .8, { height: 1.0, spread: 1.0, color: '#cbb491', opacity: .3 });
  s.prop('p6censer', { at: coal, rot: [0, -60, 0], p: .8 }); s.smoke('column', [coal[0], .07, coal[2]], .55, { height: 1.5, spread: .42, color: '#d2bd9a', opacity: .4 }); s.flame('coal', [coal[0], .05, coal[2]], .012, { light: .75, lift: .3 });
  const hands = sprinkle(s, me, all, 'b', (i) => (i < n ? [-17.45, .70, -.05] : [-16.98 - .02 * ((i - n) % 3), .02, -.10 + (i - n - 3) * .06]));
  const passed = front.filter((t) => s.t > t + .3).length; s.prop('p6drops', { at: [-16.90, .042, -.10], p: Math.max(before, passed) });
  s.put('aaron', { ...AARON, hi: true, wear: Y, at, face, bend: 6, nod: 17, ...hands });
  const now = front.filter((t) => s.t > t - .15).length; if (count && now && s.t < front.at(-1) + 1.5) s.label('第' + '一二三四五六七'[now - 1] + '次', [-16.92, .24, -.12]);
}

// 站在布後面用水洗身：只看得到頭和手。k 是倒了多少
export function bathe(s, [x, z], face, show, k) {
  const y0 = show ? 0 : -20, me = body([x, z], face), pour = ease(Math.min(1, k * 2.2)), lift = [.19, 1.90, .06];
  s.prop('p6screen', { at: [x + turned(face, [0, 0, .34])[0], y0, z + turned(face, [0, 0, .34])[2]], rot: [0, face, 0] });
  const j = me.at([lift[0], lift[1], lift[2]]); s.prop('jug', { at: [j[0], y0 + j[1], j[2]], rot: [0, face, 38 + 40 * pour] });
  s.put('washing', { ...AARON, wear: ['trousers'], at: show ? [x, z] : [x + 60, z], face, nod: 16, l: { at: me.at([.255, 1.90, .07]), dir: me.dir([-.4, .75, .3]), palm: me.dir([-.8, .3, .1]), curl: .35, thumb: .3, elbow: me.dir([1, -.2, .3]) }, r: { at: me.at([.03, 1.965, .10]), dir: me.dir([.75, .5, -.1]), palm: me.dir([.2, -.9, -.2]), curl: .3, thumb: .3, elbow: me.dir([-1, -.1, .3]) } });
  if (show && pour > .3) { const a = me.at([-.02, 1.93, .06]), b = me.at([0, 1.79, .05]); s.stream('wash', a, b, Math.min(1, (pour - .3) * 3), { r: .009, arc: 0 }); s.drops('wash', b, me.at([0, 1.42, .16]), (s.clock * .9) % 1, { n: 26, color: '#c3d4da' }); }
}

// 他自己穿上四件素色的細麻衣。b 起在布後面穿褲子、內袍（衣服先搭在桿子上）；c 起走到前面，繫腰帶、戴冠冕
function fourPieces(s, b, c, wash, dress) {
  const q = (x, y) => s.span(b + x, b + y), away = [0, -20, 0], me0 = body([0, 0], 0), rail = 1.528, behind = wash || dress && s.t < c;
  const pull = (x, k) => [mix(x, x * .3, k), rail + .20 * Math.sin(Math.PI * Math.min(1, k * 1.15)) - .30 * k, mix(.34, .19, k)];
  if (behind) {
    const k1 = dress ? q(.75, 1.2) : 0, k2 = dress ? q(2.35, 2.8) : 0, up = q(2.8, 3.2), low = q(3.2, 3.6), over = mix3(mix3(pull(.50, k2), [0, 2.05, .17], up), [0, 1.66, .15], low);
    s.prop('p6hang#a', { at: k1 < 1 ? pull(-.52, k1) : away, scale: [.72 - .3 * k1, .70 * (1 - .6 * k1), 1] });
    s.prop('p6hang#b', { at: low < 1 ? over : away, scale: [1 - .1 * k2, (1 - .28 * k2) * (1 - .6 * low), 1] });
  } else for (const n of ['a', 'b']) s.prop('p6hang#' + n, { at: away });
  if (!dress) { s.prop('stand', { at: away }); s.prop('p7crown', { at: away }); s.put('dressing', { ...AARON, hi: true, wear: Y, at: [-60, 9], face: 0 }); return; }
  if (behind) {
    s.prop('p6screen', { at: [0, 0, .34] }); s.prop('stand', { at: away }); s.prop('p7crown', { at: away });
    const stoop = q(1.15, 1.5) * (1 - q(1.62, 2.0)), h = (n, p, dir, palm, curl = .5) => ({ at: me0.at([n * p[0], p[1], p[2]]), dir: me0.dir([n * dir[0], dir[1], dir[2]]), palm: me0.dir([n * palm[0], palm[1], palm[2]]), curl, thumb: .5 });
    const waist = (n) => h(n, [.17, 1.06, .17], [-.5, -.3, .8], [-.6, .1, -.8]), knee = (n) => h(n, [.15, .62, .22], [-.2, -.95, .2], [-.9, .1, -.1]), onRail = (n, x) => h(n, [x, rail + .035, .33], [.15, .15, .98], [0, -1, .1], .75);
    const lift = (n, x) => h(n, [x, rail + .17, .22], [-.1, .35, .9], [0, -1, .2], .75);
    const chest = (n) => h(n, [.13, 1.36, .28], [-.3, .5, .8], [-.8, .1, -.3], .6), high = (n) => h(n, [.222, 1.93, .16], [-.12, .95, .2], [-1, .05, .1], .7), sleeve = (n) => h(n, [.31, 1.20, .20], [.25, -.75, .6], [-.8, -.2, -.2], .2);
    let R = hmix(rest(me0, -1), onRail(-1, .50), q(.05, .45)), L = hmix(rest(me0, 1), waist(1), q(.6, 1.15)); R = hmix(hmix(R, lift(-1, .34), q(.72, 1.0)), waist(-1), q(1.0, 1.3));
    R = hmix(hmix(R, knee(-1), q(1.15, 1.5)), waist(-1), q(1.62, 2.0)); L = hmix(hmix(L, knee(1), q(1.15, 1.5)), waist(1), q(1.62, 2.0));
    L = hmix(hmix(hmix(L, onRail(1, .48), q(1.95, 2.33)), lift(1, .32), q(2.34, 2.58)), chest(1), q(2.58, 2.82)); R = hmix(R, chest(-1), q(2.2, 2.8));
    L = hmix(hmix(L, high(1), q(2.8, 3.2)), sleeve(1), q(3.2, 3.8)); R = hmix(hmix(R, high(-1), q(2.8, 3.2)), sleeve(-1), q(3.2, 3.8));
    s.put('dressing', { ...AARON, hi: true, wear: ['trousers', 'tunic'], don: { trousers: s.lin(b + 1.4, b + 2.0), tunic: s.lin(b + 3.2, b + 4.15) }, at: [0, -.24 * stoop, -.04], face: 0, bend: 13 * stoop, nod: 8 + 14 * stoop - 6 * q(2.8, 3.2), l: L, r: R });
    if (s.t > b + .25 && s.t < b + 2.0) s.label('褲子', [-.52, 1.68, .34]); if (s.t > b + 2.05) s.label('內袍', [.52, 1.68, .34]);
    return;
  }
  // 腰帶，再從旁邊的架子上拿冠冕
  const t = (x, y) => s.span(c + x, c + y), post = [-.52, .24], turnTo = t(1.75, 2.25), take = t(2.3, 3.45), face = mix(-62 * turnTo, 0, t(2.45, 3.25)), me = body([0, 0], face), worn = s.t > c + 3.46;
  const start = [post[0], 1.625 * .84, post[1]], c0 = curve([start, [start[0], 1.86, start[2]], me.at([0, 2.16, .24]), me.at(CROWN)], take);
  const back = (n) => ({ at: me.at([n * .245, 1.11, -.02]), dir: me.dir([-n * .1, .05, -1]), palm: me.dir([-n, 0, .1]), curl: .5, thumb: .5, elbow: me.dir([n, -.2, -.4]) });
  const tie = .016 * Math.sin((s.t - c) * 9) * t(1.0, 1.15) * (1 - t(1.6, 1.75)), knot = (n) => ({ at: me.at([n * (.050 + tie), 1.125 + n * tie, .215]), dir: me.dir([-n * .72, .10, .5]), palm: me.dir([-n * .2, .1, -.95]), curl: .6, thumb: .8 });
  const hold = (n) => ({ at: [c0[0] + me.dir([n * .132, 0, .03])[0], c0[1] - .035, c0[2] + me.dir([n * .132, 0, .03])[2]], dir: me.dir([-n * .12, .62, .6]), palm: me.dir([-n, .05, .05]), curl: .24, thumb: .2, elbow: me.dir([n * .9, -.5, .25]) });
  const hand = (n) => { let x = hmix(rest(me, n), back(n), t(.05, .35)); x = hmix(x, knot(n), t(.45, 1.05)); x = hmix(x, hold(n), t(1.75, 2.3)); return hmix(x, rest(me, n), t(3.5, 4.05)); };
  s.prop('p6screen', { at: away }); s.prop('stand', { at: [post[0], 0, post[1]], rot: [0, 28, 0], scale: [1, .84, 1] }); s.prop('p7crown', worn ? { at: away } : centred(c0, face));
  s.put('dressing', { ...AARON, hi: true, wear: Y, don: { ysash: s.lin(c + .4, c + 1.6), crown: worn ? 1 : 0 }, at: [0, 0], face, nod: 6 + 12 * t(.3, .8) * (1 - t(1.6, 2.1)), l: hand(1), r: hand(-1) });
  if (s.t > c + .5) s.label('腰帶', [.46, 1.14, .05]); if (s.t > c + 2.5) s.label('冠冕', [.46, 1.80, .05]);
}
