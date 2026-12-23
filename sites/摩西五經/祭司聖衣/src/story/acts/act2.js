// 第二幕　一般祭司的四件
import { P, mix, on, ease, at, W, LOOM, DUMMY } from './common.js';
import { BAND } from './props23.js';

// 全身：腳要在下面那一條（字幕、按鈕）的上面
const FULL = { y: .87, h: 2.24, w: 1.15, yaw: -16, pitch: 4 };
const SHIRT = { y: .80, h: 1.2, w: .8, pitch: 4 };
const clothes = (s, list) => list.map(([i, d]) => [s(i) + d, 'cloth', { gain: .3 }]);
// 一件一件拿下來：從最外面的頭巾開始，最後才是內袍。k 從 0 到 1
const peel = (k) => { const part = (a, b) => 1 - ease(Math.max(0, Math.min(1, (k - a) / (b - a)))); return { cap: part(0, .4), sash: part(.25, .65), tunic: part(.5, 1) }; };

export default {
  act2: { set: 'plain', mood: 'stand', shot: [[0, { x: .48, y: .80, h: 2.95, w: 3.9, pw: 3.9, yaw: -12, pitch: 4 }], ['@2-.2', { x: .48, y: .80, h: 2.9, w: 3.9, pw: 3.9, yaw: -2, pitch: 4 }], ['@2+2.2', FULL], [1, { ...FULL, yaw: -8 }]],
    cues: (D, L) => clothes(L, [[2, 1.7], [2, 4.9], [2, 5.3], [2, 6.0], [2, 6.9]]),
    play(s) {   // 四個兒子一排，亮起來；再只剩一個，講到哪一件就穿上哪一件
      const away = on(s, 2, .2, 2.2), off = s.span(s.say(2, 1.5), s.say(2, 3.7)), names = [['褲子', .49, 4.9], ['內袍', .915, 5.3], ['腰帶', 1.34, 5.95], ['頭巾', 1.77, 7.6]];
      const don = off < 1 ? { trousers: 1 - s.span(s.say(2, 3.2), s.say(2, 4.0)), ...peel(off) } : { trousers: Math.max(1 - s.span(s.say(2, 3.2), s.say(2, 4.0)), on(s, 2, 4.65, .6)), tunic: on(s, 2, 5.2, .8), sash: on(s, 2, 5.85, .8), cap: on(s, 2, 6.8, 1.3) };
      [-.90, 0, .90, 1.80].forEach((x, i) => {
        const lit = .10 + .90 * on(s, 1, -.2 + i * .38, .9), out = i === 1 ? 0 : away;
        if (out < 1) s.put(`d${i}`, { hi: true, at: [x, -9 * out * out], wear: P, fade: lit * (1 - .95 * out), ...(i === 1 ? { don } : {}) });
      });
      for (const [w, y, d] of names.reverse()) if (s.t > s.say(2, d)) s.label(w, [.47, y, .05]);
    } },
  6: { set: 'plain', mood: 'stand', shot: [[0, FULL], ['@0+1.6', { ...FULL, yaw: -18 }], ['@1-.3', { ...SHIRT, y: .82, h: 1.35, yaw: -20 }], ['@2-.4', { ...SHIRT, h: 1.12, yaw: -14 }], [1, { ...SHIRT, h: 1.12, yaw: 20 }]], cues: (D, L) => clothes(L, [[0, .2], [0, 1.1]]),
    play(s) {   // 從外面一件一件拿開，剩下最裡面的褲子
      const k = s.lin(.2, s.say(0, 2.5)); s.put('a', { hi: true, wear: k < 1 ? P : ['trousers'], don: k < 1 ? peel(k) : {} });
      if (s.t > s.say(1, 2.5) && s.t < s.say(2, .4)) { s.label('腰', [0, 1.045, .13]); if (s.t > s.say(1, 3.3)) s.label('大腿', [-.11, .545, .10]); }
    } },
  7: { set: 'shop', mood: 'work', hide: ['clutter', 'poles'], tapCue: 'loom', shot: [[0, at({ ...FULL, yaw: -12 }, ...DUMMY)], ['@1-.1', at({ ...FULL, yaw: -4 }, ...DUMMY)], ['@1', { x: 2.2, y: .86, z: -.5, h: 1.95, w: 1.7, pw: 1.5, yaw: 208, pitch: 4 }, 'cut'], ['@2', { x: 2.2, y: .60, z: -.5, h: 1.35, w: 1.45, pw: 1.35, yaw: 200, pitch: 7 }], ['@3-.6', { x: 2.2, y: .66, z: -.5, h: 1.45, w: 1.5, pw: 1.4, yaw: 190, pitch: 6 }], [1, { x: 2.2, y: .84, z: -.5, h: 2.05, w: 1.6, pw: 1.45, yaw: 194, pitch: 5 }]],
    cues: (D, L) => [[L(0) + 1.7, 'cloth', { gain: .35 }], ...Array.from({ length: Math.floor((L(3) - L(1)) / 1.3) }, (_, i) => [L(1) + .85 + i * 1.3, 'loom', { gain: .16 }])],
    play(s) {   // 從織機背後看：一隻手把梭子交給另一隻手，再兩手把橫木壓下去，布就高一排
      if (s.t < s.say(1)) { s.put('a', { hi: true, at: DUMMY, wear: ['trousers', 'tunic'], don: { tunic: on(s, 0, 1.6, 2.2) } }); return; }
      const asking = s.t >= s.say(3), n = Math.max(0, asking ? s.h : (s.t - s.say(1)) / 1.3), done = asking && s.h >= 5, row = Math.min(Math.floor(n), asking ? 4 : 99), k = done ? 1 : n - row;
      const pass = ease(Math.min(1, k / .55)), press = k > .55 ? Math.sin(Math.PI * Math.min(1, (k - .55) / .45)) : 0, grown = row + ease(Math.max(0, Math.min(1, (k - .6) / .3)));
      const p = asking ? .32 + .098 * grown : .10 + .0265 * grown, y = .2 + 1.48 * p, left = row % 2 ? pass : 1 - pass, sx = mix(-.40, .40, left), z = LOOM[1] + .075, [lx, , lz] = [LOOM[0], 0, LOOM[1]];
      s.prop('p2loom', { at: [lx, 0, lz], p });
      const lift = .085 - .055 * press, low = Math.max(-.62, Math.min(0, y + .06 + .40 - 1.455));   // 織在下面的時候跪著，布高了就慢慢站起來
      s.prop('p2shuttle', { at: [lx + sx, y + .075, z], rot: [0, 0, 0] });
      const from = row % 2 ? -.52 : .52, len = Math.abs(sx - from); if (pass > .02 && k < .9) s.prop('yarn', { at: [lx + Math.min(from, sx), y + .045 - .03 * press, lz + .02], rot: [0, 0, -90], scale: [2, len, 2] });
      // 拿著梭子的那隻手跟著梭子走，另一隻手在中間接；打緊的時候兩手一起壓
      const hand = (side) => { const hold = side < 0 ? Math.min(sx + .02, -.05) : Math.max(sx - .02, .05), x = mix(hold, side * .24, ease(Math.min(1, press * 1.6))); return { at: [lx + x, mix(y + .062, y + lift, press), mix(z + .035, z + .02, press)], dir: [-side * .55, .12, -.8], palm: [-side * .5, -.75, -.35], curl: mix(.62, .5, press), thumb: .6, elbow: [side * .95, -.45, .35] }; };
      s.put('weaver', { wear: ['tunic'], tint: '#80694f', skin: true, hi: true, at: [lx, low, -.06], face: 180, bend: 7, nod: 16 - 8 * p + 5 * press, look: 16 * (.5 - left), l: hand(-1), r: hand(1) });
    } },
  8: { set: 'shop', mood: 'work', shot: [[0, at({ ...FULL, yaw: -14 }, ...DUMMY)], ['@0+1.6', at({ ...FULL, y: .93, h: 1.98, yaw: -12 }, ...DUMMY)], ['@1-.1', at({ ...W.sash, y: .98, yaw: 0 }, ...DUMMY)], ['@1', { x: .04, y: 1.0, z: -.2, h: .98, w: 1.2, yaw: -16, pitch: 14 }, 'cut'], ['@1+3.4', { x: .05, y: .85, z: -.02, h: .46, w: .66, pw: .56, yaw: -8, pitch: 32 }], ['@2-.1', { x: .04, y: .82, z: .01, h: .30, w: .42, pw: .38, yaw: -15, pitch: 40 }], [1, { x: .05, y: .806, z: .03, h: .21, w: .30, pw: .28, yaw: -24, pitch: 46 }]], cues: (D, L) => [[L(0) + 1.6, 'cloth', { gain: .35 }]],
    play(s) {   // 繡花的人：右手的針穿下去、拉上來，左手按著布；花一朵一朵多出來
      if (s.t < s.say(1)) { s.hide('clutter', 'poles'); s.put('a', { hi: true, at: DUMMY, wear: ['trousers', 'tunic', 'sash'], don: { sash: on(s, 0, 1.5, 2) } }); return; }
      const c = s.t - s.say(1), n = (c * .5) % 1, up = Math.sin(Math.PI * n) ** 1.3, p = .40 + .26 * s.lin(s.say(1), s.D), bx = .02, bz = .02, nx = bx - BAND.L / 2 + BAND.L * p, nz = bz - .012 + .014 * Math.sin(Math.floor(c * .5) * 2.1), ny = .824 + .115 * up;
      s.prop('p2sash', { at: [bx, .8015, bz], p });
      s.prop('needle', { at: [nx + .004 * up, ny, nz], rot: [16, 0, -14], scale: 1.3 });
      if (up > .05) s.prop('p2thread', { at: [nx, .803, nz], scale: [1, Math.max(.001, ny - .826 + .02), 1], color: ['#8e2020', '#27367f', '#5b2a6b'][Math.floor(c * .5) % 3] });
      s.put('sew', { wear: ['tunic', 'scarf'], tint: '#74584c', scarf: '#c4ae88', skin: true, beard: false, hi: true, at: [.04, -.36, -.56], bend: 19, nod: 26, look: -6,
        r: { at: [nx - .052, ny + .040, nz - .056], dir: [.45, -.6, .6], palm: [.5, -.6, -.5], curl: [.45, .62, .8, .9], thumb: .85, elbow: [-.9, -.3, -.2] }, l: { at: [nx + .165, .846, bz - .070], dir: [-.6, -.3, .7], palm: [-.1, -1, .1], curl: .18, elbow: [.9, -.35, -.2] } });
      ['#27367f', '#5b2a6b', '#8e2020'].forEach((color, i) => s.prop(`skein#${i}`, { at: [-.30 - .015 * i, .802, -.21 + .065 * i], rot: [0, 10 * i - 8, 0], color, scale: .72 }));
    } },
  9: { set: 'plain', mood: 'stand', shot: [[0, { ...W.head, y: 1.66, h: .66, w: .56 }], ['@0+4.6', { ...W.head, y: 1.68, h: .56, w: .5, yaw: -8 }], ['@1-.5', { ...W.head, y: 1.68, h: .56, w: .5, yaw: 0 }], ['@1+1.6', { x: .36, y: 1.63, h: .72, w: 1.36, pw: 1.34, yaw: 0, pitch: 4 }], [1, { x: .36, y: 1.63, h: .70, w: 1.32, pw: 1.30, yaw: 3, pitch: 4 }]], cues: (D, L) => clothes(L, [[0, 1.8], [0, 4.7]]),
    play(s) {   // 布條從額頭往上，一圈一圈繞
      const k = s.lin(s.say(0, 1.5), s.say(0, 6.8)), q = ease(k); s.put('a', { hi: true, wear: P, parts: { 'cap.cap': ['up', k] } });
      if (k > 0 && k < 1) s.prop('p2wrap', { at: [0, 0, 0], p: q });
      const b = on(s, 1, -.2, 1.1); if (b > 0) s.put('b', { hi: true, at: [.72, 0], wear: ['trousers', 'check', 'crown'], fade: b });
      if (s.t > s.say(1, .7)) s.label('兒子們戴的裹頭巾', [0, 1.90, 0]); if (s.t > s.say(1, 2.4)) s.label('大祭司戴的冠冕', [.72, 1.955, 0]);
    } },
  10: { set: 'plain', mood: 'stand', shot: [[0, { ...FULL, yaw: -20 }], ['@1', { ...FULL, yaw: -14 }], ['@2', { ...FULL, yaw: -6 }], ['@2+1.8', { ...SHIRT, y: .90, h: 1.86, pw: 1, yaw: -2 }], ['@3-.3', { ...SHIRT, y: .90, h: 1.86, pw: 1, yaw: 0 }], ['@3+1.2', { ...FULL, yaw: 4 }], [1, { ...FULL, yaw: 6 }]], tapCue: 'cloth', cues: (D, L) => clothes(L, [[0, 3.4], [1, 1.7], [1, 2.9], [1, 4.1], [2, .1]]),
    play(s) {   // 先照經文的次序穿一次，再換讀者來穿
      const n = Math.min(4, Math.ceil(s.h)), t = (d) => s.say(1, d);
      if (s.t >= s.say(3)) { const last = 1 - on(s, 3, 0, .8); s.put('a', { hi: true, wear: n ? P.slice(0, n) : ['trousers'], don: n ? (s.h < n ? { [P[n - 1]]: s.h - n + 1 } : {}) : { trousers: last } }); return; }
      const don = s.t < s.say(1) ? peel(s.lin(s.say(0, 3.3), s.say(0, 5.5))) : s.t < s.say(2) ? { tunic: s.span(t(1.5), t(2.6)), sash: s.span(t(2.8), t(3.8)), cap: s.span(t(4.0), t(5.2)) } : peel(s.lin(s.say(2, -.1), s.say(2, 1.6)));
      s.put('a', { hi: true, wear: P, don });
      if (s.t < s.say(2)) for (const [w, y, d] of [['內袍', .62, 1.75], ['腰帶', 1.16, 3.0], ['裹頭巾', 1.77, 4.2]]) if (s.t > t(d)) s.label(w, [.46, y, .05]);
      if (s.t > s.say(2, 1.4)) s.label('褲子', [.42, .70, .05]);
    } },
};
