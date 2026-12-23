// 第三幕　大祭司加上去的
import { P, H, upTo, MOSES, mix, on, STONES, turned, place, at, W, ring } from './common.js';
import BELLS from '../../data/bells.json' with { type: 'json' };

// 全身：腳要在下面那一條（字幕、按鈕）的上面
const FULL = { y: .87, h: 2.24, w: 1.15, yaw: -16, pitch: 4 };
const clothes = (L, list) => list.map(([i, d]) => [L(i) + d, 'cloth', { gain: .3 }]);
// 讀者掛的八個：正前方相鄰的，從左到右，一個鈴鐺一個石榴
const HUNG = [27, 28, 29, 30].flatMap((i) => [1, 0].map((kind) => BELLS.filter((r) => r[0] === kind)[i]));
const STONE = (side) => ({ x: side * .108, y: 1.572, z: .004, h: .082, w: .105, yaw: side * 12, pitch: 54 });

export default {
  act3: { set: 'plain', mood: 'stand', shot: [[0, { ...FULL, yaw: -30 }], ['@1', { ...FULL, yaw: -20 }], ['@2', { ...FULL, yaw: -12 }], [1, { ...FULL, yaw: 8 }]], cues: (D, L) => clothes(L, [[2, .8], [2, 2.2], [2, 3.6]]), play(s) { const k = s.lin(s.say(2, .5), s.say(2, 5.6)); s.put('a', { hi: true, wear: H, don: Object.fromEntries(['robe', 'bells', 'ephod', 'band', 'breast', 'crown', 'plate'].map((m, i) => [m, Math.max(0, Math.min(1, k * 7 - i))])) }); } },
  11: { set: 'plain', mood: [[0, 'stand'], ['@1+.5', 'stand'], ['@1+3', 'rake']], shot: [[0, FULL], ['@1+2.6', { ...FULL, y: 1.0, h: 1.7 }], ['@1+5.4', { ...W.check, y: 1.22, h: .40, w: .5 }], ['@2+.6', { ...W.check, y: 1.22, h: .36, w: .46, yaw: -12 }], [1, { ...W.check, y: 1.22, h: .30, w: .38, yaw: -4 }]], cues: () => [[1.4, 'cloth', { gain: .35 }]], play(s) { s.put('a', { hi: true, wear: upTo(H, 'check'), don: { check: on(s, 0, .4, 2.2) } }); } },
  12: { set: 'plain', mood: 'stand', shot: [[0, { ...FULL, yaw: -6 }], ['@0+4.4', { ...FULL, yaw: 2 }], ['@1+2.4', { ...W.collar, y: 1.47, h: .32, yaw: 2 }], [1, { ...W.collar, y: 1.49, h: .27, w: .34, yaw: 16 }]], cues: (D, L) => [[L(0) + 1.7, 'cloth', { gain: .4 }]], play(s) { s.put('a', { hi: true, wear: upTo(H, 'robe'), don: { robe: on(s, 0, 1.6, 2.8) } }); } },
  13: { set: 'plain', mood: 'stand', tapCue: 'bell', shot: [[0, { y: .22, h: .74, w: .95, yaw: -80, pitch: 14 }], ['@0+3.6', { y: .19, h: .50, w: .66, yaw: -16, pitch: 10 }], ['@1+1.6', { ...W.bells, x: -.012, y: .112, h: .115, w: .19, yaw: -6 }], ['@2-.3', { ...W.bells, x: -.012, y: .112, h: .115, w: .19, yaw: 2 }], ['@2+.9', { y: .145, z: .1, h: .34, w: .46, yaw: 4, pitch: 7 }], ['@3+.2', { y: .145, z: .1, h: .36, w: .5, yaw: 8, pitch: 7 }], ['@3+2.8', { ...FULL, yaw: 4 }], ['@4-.3', { ...FULL, yaw: 0 }], ['@4+1.1', { ...W.bells, x: -.012, y: .112, h: .13, w: .19, pw: .17, yaw: 0, pitch: 7 }], [1, { ...W.bells, x: -.012, y: .112, h: .13, w: .19, pw: .17, yaw: 0, pitch: 7 }]], cues: (D, L) => [0, .55, 1.1, 1.65, 2.2, 2.8].flatMap((d) => ring(L(2) + .5 + d)),
    play(s) {
      const asking = s.t >= s.say(4), off = on(s, 4, -.1, .7), rest = Math.max(0, s.h - 7.45) / .55, sway = s.span(s.say(2, .3), s.say(2, .8)) * (1 - s.span(s.say(3), s.say(3, 1.2)));
      s.put('a', { hi: true, wear: upTo(H, 'bells'), don: { bells: s.h > 0 ? rest : 1 - off }, bells: sway, walk: 0 });
      // 一個一個掛上去；整圈都有了，就換成身上那一圈
      if (asking && rest < .5) HUNG.forEach(([bell, x, y, z, angle], i) => { const k = Math.max(0, Math.min(1, s.h - i)); if (k > 0) s.prop(`${bell ? 'p3bell' : 'p3pom'}#${i}`, { at: [x, y - .02 * (1 - k) ** 2, z + .05 * (1 - k) ** 2], rot: [16 * Math.sin(k * 9) * (1 - k), angle * 180 / Math.PI, 0], scale: .4 + .6 * Math.min(1, k * 1.6) }); });
    } },
  14: { set: 'shop', mood: 'work', shot: [[0, { x: .02, y: .81, z: .04, h: .16, w: .24, yaw: -16, pitch: 34 }], ['@2-.1', { x: .04, y: .81, z: .04, h: .2, w: .3, yaw: -10, pitch: 34 }], ['@2', { x: .02, y: 1.0, z: -.2, h: .95, w: 1.2, yaw: -20, pitch: 14 }, 'cut'], ['@2+3', { x: .02, y: .86, z: -.06, h: .46, w: .62, yaw: -8, pitch: 28 }], ['@3', { x: .02, y: .81, z: -.01, h: .34, w: .46, yaw: 2, pitch: 40 }], [1, { x: .02, y: .80, z: -.01, h: .4, w: .56, yaw: 8, pitch: 42 }]],
    play(s) {   // 巧匠把金線放進布裡
      if (s.t < s.say(2)) { s.prop('goldthread', { at: [.02, .803, .02], scale: [.6, 1, .8] }); s.prop('goldthread#1', { at: [.05, .803, .06], rot: [0, 6, 0], scale: [.6, 1, .8] }); s.prop('goldstrips', { at: [0, .802, -.16], p: 1 }); return; }
      const c = s.t, g = (c * .3) % 1, gx = .02 + .15 * Math.cos(Math.PI * g);
      s.put('master', { wear: ['tunic'], tint: '#7d6a4c', skin: true, hi: true, old: true, at: [.04, -.36, -.60], bend: 16, nod: 26,
        r: { at: [gx - .10, .860, -.07], dir: [.5, -.55, .65], palm: [.45, -.75, -.3], curl: [.45, .55, .75, .85], thumb: .8, elbow: [-.9, -.3, -.2] }, l: { at: [.20, .848, -.09], dir: [-.55, -.35, .75], palm: [-.1, -1, .1], curl: .16, elbow: [.9, -.35, -.2] } });
      s.prop('ephodcloth', { at: [.02, .806, -.01], p: .28 + .62 * s.lin(s.say(2), s.D) }); s.prop('goldthread', { at: [gx + .02, .813, -.015], scale: [.5, 1, .5] });
      ['#27367f', '#5b2a6b', '#8e2020', '#e6dcc3'].forEach((color, i) => s.prop(`skein#${i}`, { at: [-.42 - .02 * i, .802, -.16 + .10 * i], rot: [0, 12 * i - 8, 0], color, scale: .8 }));
    } },
  15: { set: 'plain', mood: 'stand', shot: [[0, { ...FULL, yaw: -20 }], ['@0+1.8', { ...FULL, yaw: -30 }], ['@1+1.2', { ...FULL, yaw: -112 }], ['@1+3.8', { ...FULL, yaw: -18 }], ['@1+5.2', { y: 1.18, h: 1.05, w: .9, yaw: -10, pitch: 5 }], ['@2+.4', { ...W.band, y: 1.08 }], ['@3+.2', { ...W.band, y: 1.08, yaw: 6 }], ['@3+2.4', { ...FULL, yaw: 4 }], ['@3+4.2', { ...FULL, yaw: 4 }], ['@3+5.6', { ...FULL, x: .48, y: .98, h: 2.46, w: 1.95, pw: 1.8, yaw: 0 }], [1, { ...FULL, x: .48, y: .98, h: 2.46, w: 1.95, pw: 1.8, yaw: 4 }]], cues: (D, L) => clothes(L, [[1, 1.5], [1, 4.2], [2, 1]]),
    play(s) {   // 從背後圍過來，肩帶搭上去，帶子束緊；講到背心，旁邊才出現另一種
      const bare = { 'ephod.onyx': 0, 'ephod.onyxname': 0 }, k = on(s, 3, 4.5, 1.1), wrap = .517 * s.lin(s.say(1, 1.2), s.say(1, 3.9)) + .483 * s.lin(s.say(1, 4.2), s.say(1, 6));
      s.put('a', { hi: true, wear: upTo(H, 'band'), don: { ephod: wrap, band: on(s, 2, 1.2, 3) }, parts: bare });
      if (k > 0) { s.put('b', { hi: true, at: [.96, 0], wear: upTo(H, 'band'), ephod: 'vest', fade: k, parts: bare }); if (s.t > s.say(3, 5.5)) { s.label('像圍裙', [0, 1.99, 0]); s.label('像背心', [.96, 1.99, 0]); } }
    } },
  16: { set: 'plain', mood: 'stand', shot: [[0, { ...W.shoulders, h: .52, pw: .52 }], ['@1', { ...W.shoulders, y: 1.5, h: .40, w: .46, pw: .42 }], ['@1+2.6', STONE(-1)], ['@1+5.2', { ...STONE(-1), yaw: -6 }], ['@1+6.8', STONE(1)], ['@2-.2', { ...STONE(1), yaw: 7 }], ['@2+2', { ...W.shoulders, y: 1.49, h: .44, w: .52, pw: .42, pitch: 30 }], [1, { ...W.shoulders, y: 1.48, h: .48, w: .56, pw: .42, pitch: 27 }]],
    play(s) { const k = on(s, 0, 2.4, 1.5); s.put('a', { hi: true, wear: upTo(H, 'band'), parts: { 'ephod.onyx': ['set', k], 'ephod.onyxname': k > .98 ? 1 : 0 } }); } },
  17: { set: 'shop', mood: 'work', shot: [[0, { x: .02, y: 1.0, z: -.16, h: .9, w: 1.1, yaw: -14, pitch: 18 }], ['@1', { x: .02, y: .88, z: 0, h: .5, w: .62, yaw: -12, pitch: 30 }], ['@2-.2', { x: .02, y: .84, z: .03, h: .42, w: .52, yaw: -6, pitch: 34 }], ['@2+1.7', { x: .01, y: .80, z: .115, h: .38, w: .42, yaw: 0, pitch: 52 }], [1, { x: .01, y: .80, z: .115, h: .36, w: .40, yaw: 0, pitch: 54 }]],
    play(s) {   // 把布對摺：兩手帶著裡面那一邊翻過來，再把手收回去
      const k = on(s, 1, 2.6, 2.2), a = Math.PI * k, away = on(s, 2, -.2, 1.5), up = .222 * Math.sin(a), z = -.215 * Math.cos(a);
      s.prop('breastfold', { at: [0, .803, 0], p: k });
      s.put('master', { wear: ['tunic'], tint: '#7d6a4c', skin: true, hi: true, old: true, at: [.02, -.36, -.60 - .10 * away], bend: 18 - 14 * away, nod: 24,
        r: { at: [-.06 - .06 * away, .85 + up + .05 * away * (1 - away) - .02 * away, mix(z, -.40, away)], dir: [.3, -.5, .8], palm: [.2, -.9, -.2], curl: .4, thumb: .6, elbow: [-.9, -.3, -.2] }, l: { at: [.10 + .06 * away, .85 + up + .05 * away * (1 - away) - .02 * away, mix(z, -.40, away)], dir: [-.3, -.5, .8], palm: [-.2, -.9, -.2], curl: .4, thumb: .6, elbow: [.9, -.35, -.2] } });
      if (s.t > s.say(2, 1.7)) s.prop('p3span', { at: [0, .806, -.016], p: s.span(s.say(2, 1.8), s.say(2, 4.6)) });
      if (s.t > s.say(2, 7.2)) s.prop('p3span#1', { at: [.128, .806, .111], rot: [0, -90, 0], p: s.span(s.say(2, 7.2), s.say(2, 8.6)) });
      if (s.t > s.say(2, 5)) s.label('大約 22 公分', [0, .806, -.045]);
    } },
  18: { set: 'plain', mood: 'stand', shot: [[0, { ...W.breast, y: 1.31 }], ['@1', { ...W.breast, y: 1.30, h: .33, w: .38, yaw: -4 }], ['@1+1.6', { x: .03, y: 1.36, z: .12, h: .15, w: .18, yaw: -8, pitch: 3 }], ['@2-.2', { x: -.02, y: 1.30, z: .12, h: .16, w: .19, yaw: 4, pitch: 3 }], ['@2+1.8', { ...W.breast, y: 1.30, h: .33, w: .38, yaw: -2 }], ['@3', { ...W.breast, y: 1.302, h: .25, w: .30, pw: .25, yaw: 0, pitch: 1 }], [1, { ...W.breast, y: 1.302, h: .25, w: .30, pw: .25, yaw: 0, pitch: 1 }]],
    play(s) { const parts = { 'breast.gold': 0, 'breast.lace': 0 }; for (let i = 0; i < 12; i++) { const k = s.span(s.say(0, .8 + i * .28), s.say(0, 1.4 + i * .28)); parts[`breast.stone${i}`] = ['set', k]; parts[`breast.name${i}`] = k > .98 ? 1 : 0; } s.put('a', { hi: true, wear: upTo(H, 'breast'), parts }); if (s.t >= s.say(3)) STONES.forEach((p, i) => s.spot(`g${i}`, p)); } },
  19: { set: 'plain', mood: 'stand', shot: [[0, { ...W.breast, y: 1.32, h: .54, w: .6, yaw: -42 }], ['@1', { ...W.breast, y: 1.38, h: .42, w: .5, yaw: -28 }], ['@1+1.2', { x: .02, y: 1.42, z: .1, h: .24, w: .34, yaw: -18, pitch: 6 }], ['@2-.2', { x: .02, y: 1.42, z: .1, h: .24, w: .34, yaw: -8, pitch: 6 }], ['@2+1', { x: -.085, y: 1.215, z: .13, h: .15, w: .2, yaw: -36, pitch: 4 }], ['@3-.3', { x: -.085, y: 1.215, z: .13, h: .15, w: .2, yaw: -30, pitch: 4 }], ['@3+1.2', { ...W.breast, x: -.01, y: 1.29, h: .40, w: .42, pw: .36, yaw: -30 }], [1, { ...W.breast, x: -.01, y: 1.29, h: .40, w: .42, pw: .36, yaw: -28 }]],
    play(s) {
      const asking = s.t >= s.say(3), a = asking ? Math.min(1, s.h) : on(s, 1, .7, 2), b = asking ? Math.max(0, s.h - 1) : on(s, 2, .8, 1.8), sway = asking ? 0 : Math.sin(s.t * 3.4) * 3 * (1 - a);
      s.put('a', { hi: true, wear: upTo(H, 'breast'), parts: { 'breast.gold': ['set', a], 'breast.lace': ['set', b] }, swing: { breast: -11 * (1 - b) - 4 * (1 - a) + sway } });
    } },
  20: { set: 'plain', mood: 'stand', shot: [[0, { ...W.breast, y: 1.31 }], ['@0+3', { ...W.urim, y: 1.34 }], ['@1+1', { ...W.urim, y: 1.36, h: .26, w: .3 }], ['@2+3.4', { ...W.urim, y: 1.37, h: .24, w: .29, yaw: -2, pitch: 46 }], [1, { ...W.urim, y: 1.385, z: .13, h: .17, w: .24, yaw: 2, pitch: 54 }]], play(s) { s.put('a', { hi: true, wear: upTo(H, 'breast'), pocket: on(s, 0, 1.4, 2) }); } },
  21: { set: 'plain', mood: 'stand', shot: [[0, { ...W.head, y: 1.67, h: .68, yaw: -20 }], ['@1', { ...W.head, y: 1.70, h: .60, yaw: -8 }], ['@1+4', { ...W.head, y: 1.72, h: .54, yaw: 2 }], [1, { ...W.head, y: 1.72, h: .54, yaw: 24 }]], cues: (D, L) => clothes(L, [[0, .8], [1, 4.2]]),
    play(s) { const k = s.lin(s.say(0, .6), s.say(1, 7.6)); s.put('a', { hi: true, wear: upTo(H, 'crown'), parts: { 'crown.crown': ['up', k] } }); if (k > 0 && k < 1) s.prop('p3wrap', { at: [0, 0, 0], p: k * k * (3 - 2 * k) }); } },
  22: { set: 'plain', mood: 'stand', shot: [[0, { ...W.plate, y: 1.69, h: .46, w: .46, yaw: -20 }], ['@0+1.6', { ...W.plate, y: 1.69, h: .44, w: .44, yaw: -78 }], ['@0+3.4', { ...W.plate, y: 1.69, h: .42, w: .44, yaw: -58 }], ['@1-.4', { ...W.plate, y: 1.70, h: .34, w: .36, yaw: -10 }], ['@1+2', { y: 1.742, z: .1, h: .14, w: .2, yaw: -4, pitch: 4 }], ['@2+.4', { y: 1.742, z: .1, h: .14, w: .2, yaw: 4, pitch: 4 }], ['@3+.2', { ...W.plate, y: 1.70, h: .40, w: .42, yaw: 8 }], [1, { ...W.plate, y: 1.64, h: .62, w: .62, yaw: 14 }]],
    play(s) { const cord = on(s, 0, 1.5, 1.8), k = on(s, 0, 3.5, 1.4); s.put('a', { hi: true, wear: H, parts: { 'plate.platecord': ['wrap', cord], 'plate.plate': ['set', k], 'plate.platetext': ['set', k] } }); } },
  23: { set: 'plain', mood: 'stand', shot: [[0, { x: 0, y: .87, h: 2.24, w: 2, yaw: -10, pitch: 4 }], ['@1-.4', { x: .02, y: .87, h: 2.3, w: 2.1, pw: 1.9, yaw: -8, pitch: 4 }], ['@1+1.8', { x: .36, y: .87, h: 2.4, w: 2.9, pw: 2.5, yaw: -4, pitch: 4 }], ['@2+.8', { x: .36, y: .87, h: 2.4, w: 2.9, pw: 2.5, yaw: 0, pitch: 4 }], ['@2+3.4', { x: 0, y: .99, h: 2.50, w: 2, pw: 1.75, yaw: 0, pitch: 4 }], [1, { x: 0, y: .99, h: 2.50, w: 2, pw: 1.75, yaw: 0, pitch: 4 }]],
    play(s) {   // 摩西走過來，伸手看衣服，再轉過來舉手祝福大家，然後走開
      s.put('a', { hi: true, at: [-.45, 0], wear: P, face: 8 }); s.put('b', { hi: true, at: [.45, 0], wear: H, face: -4 });
      const come = s.span(s.say(1, -.6), s.say(1, 2.5)), go = s.span(s.say(2, 1.4), s.say(2, 4.2)), x = mix(mix(4, 1.13, come), 4, go), z = mix(.62, .34, come), far = 2.87 * (come + go), stride = s.t < s.say(2) ? 1 - s.lin(s.say(1, 1.8), s.say(1, 2.5)) : s.lin(s.say(2, 1.5), s.say(2, 2.1)) * 1;
      const see = on(s, 1, 2.7, .9) * (1 - on(s, 1, 5.4, .8)), bless = on(s, 1, 6.2, 1) * (1 - on(s, 2, .4, .9)), face = mix(mix(mix(-90, -112, on(s, 1, 2, .8)), -14, on(s, 1, 5.5, 1)), 90, on(s, 2, .9, .9));
      const me = (p) => place([x, z], face, p), to = (d) => turned(face, d), hang = (q) => me([q * .262, .925, .05]), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
      const l = see > 0 ? { at: blend(hang(1), [.735 + .02 * Math.sin(s.t * 1.6), 1.03 + .07 * s.lin(s.say(1, 3), s.say(1, 5)), .17], see), dir: blend(to([0, -1, .15]), [-.95, .1, -.2], see), palm: blend(to([-1, .1, .05]), [-.35, -.2, -.9], see), curl: .3, thumb: .4 } : bless > 0 ? { at: blend(hang(1), me([.27, 1.47, .30]), bless), dir: blend(to([0, -1, .15]), to([.12, .92, .35]), bless), palm: blend(to([-1, .1, .05]), to([-.1, -.35, .9]), bless), curl: .1, thumb: .1 } : undefined;
      const r = bless > 0 ? { at: blend(hang(-1), me([-.27, 1.47, .30]), bless), dir: blend(to([0, -1, .15]), to([-.12, .92, .35]), bless), palm: blend(to([1, .1, .05]), to([.1, -.35, .9]), bless), curl: .1, thumb: .1 } : undefined;
      s.put('moses', { ...MOSES, hi: true, at: [x, z], face, walk: far, stride, nod: 6 + 12 * see - 4 * bless, look: -8 * see, ...(l ? { l } : {}), ...(r ? { r } : {}) });
      if (s.t > s.say(2, .5)) s.label('兒子們', [-.45, 2.02, 0]); if (s.t > s.say(2, 2.5)) s.label('大祭司', [.45, 2.06, 0]);
    } },
};
