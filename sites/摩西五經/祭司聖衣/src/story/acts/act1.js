// 第一幕　材料從哪裡來
import { l, mix, stride, ease, turned, place, at, TABLE, LOOM, table } from './common.js';

export default {
  act1: { set: 'court', mood: 'lamp', hide: ['tent_door_screen', 'tent_door_posts', 'laver', 'laver_water', 'altar', 'fence_posts', 'fence_linen'], shot: [[0, { x: -15.4, y: 1.9, h: 4.6, w: 5, pw: 5.4, yaw: 90, pitch: 1 }], [1, { x: -15.4, y: 1.9, h: 3.2, w: 3.6, pw: 4.2, yaw: 90, pitch: 1 }]], play(s) { s.lamps(7); } },
  1: { set: 'shop', mood: [[0, 'dark'], ['@1', 'dark'], ['@2+1', 'work']], shot: [[0, { ...TABLE, h: .05, w: .08, yaw: -28, pitch: 16 }], ['@1', { ...TABLE, h: .24, w: .36, yaw: -22, pitch: 22 }], ['@2-1', { ...TABLE, h: .30, w: .44, yaw: -16, pitch: 24 }], [1, { x: .16, y: .84, z: .08, h: .8, w: 1.3, yaw: -10, pitch: 20 }]],
    play(s) { s.prop('goldthread', { at: [0, .803, .1] }); s.prop('cloth', { at: [.52, .803, .02], rot: [0, 12, 0] }); s.prop('goldstrips', { at: [.12, .802, -.18], p: 1 }); } },
  2: { set: 'shop', mood: 'work', shot: [[0, { x: -.1, y: 1.12, z: -.4, h: 1.7, w: 3.1, yaw: -12, pitch: 6 }], ['@1', { x: -.5, y: 1.12, z: -.4, h: 1.5, w: 2.1, yaw: -8, pitch: 8 }], ['@2', { x: -.2, y: 1.12, z: -.4, h: 1.5, w: 2.2, yaw: -2, pitch: 8 }], ['@3', { x: .35, y: 1.12, z: -.4, h: 1.5, w: 2.3, yaw: 4, pitch: 8 }], ['@4-.6', { x: .1, y: 1.1, z: -.4, h: 1.6, w: 2.6, yaw: 0, pitch: 9 }], ['@4+1.2', { x: .02, y: .82, z: .04, h: .8, w: 2.06, pw: 2.12, yaw: 0, pitch: 44 }]],
    play(s) {
      // 四個人先後走到桌子後面，彎腰把東西放下
      const who = [
        { x: -.86, from: -3.1, go: s.say(0, .1), put: s.say(1, .6), wear: ['tunic'], tint: '#8d6a4b' },
        { x: -.32, from: -3.3, go: s.say(0, 1.6), put: s.say(2, .7), wear: ['tunic', 'scarf'], tint: '#7a4b3c', scarf: '#a9825c', beard: false },
        { x: .30, from: 3.1, go: s.say(0, .8), put: s.say(2, 3.6), wear: ['tunic', 'scarf'], tint: '#8d7b5e', scarf: '#6b5a4e', beard: false },
        { x: .88, from: 3.3, go: s.say(1, 1.4), put: s.say(3, .4), wear: ['tunic'], tint: '#5d5a58', old: true },
      ];
      who.forEach((p, i) => {
        const walk = s.lin(p.go, p.go + 4.4), k = walk * walk * (3 - 2 * walk), x = mix(p.from, p.x, k), turn = s.span(p.go + 3.4, p.go + 4.6), side = p.from < 0 ? 90 : -90;
        const down = s.span(p.put - .9, p.put), up = s.span(p.put + .5, p.put + 1.5), bend = down * (1 - up), face = mix(side, 0, turn), z = -.66;
        // 東西捧在胸前；放下的時候手伸到桌上
        const hold = place([x, z], face, [0, 1.03 + .008 * Math.sin(x * 12), .27]), table = [p.x + (i === 0 ? .06 : i === 3 ? -.02 : 0), .885, -.22], palm = hold.map((v, n) => mix(v, table[n], down)), wide = [.055, .10, .15, .07][i], dir = [0, -.25 - .45 * down, .9];
        const reach = (sign) => ({ at: [palm[0] + sign * wide * Math.cos(face * Math.PI / 180), palm[1] - .012, palm[2] - sign * wide * Math.sin(face * Math.PI / 180)], dir: turned(face, [-sign * .35, dir[1], dir[2]]), palm: turned(face, [-sign * .55, .8, .2]), curl: .34, thumb: .25 });
        const rest = up > .02 ? up : 0, back = (sign) => { const q = reach(sign), r = place([x, z], face, [sign * .262, .925, .05]); return { ...q, at: q.at.map((v, n) => mix(v, r[n], rest)), dir: q.dir.map((v, n) => mix(v, [0, -1, .15][n], rest)), palm: turned(face, [-sign * 1, .1 + .7 * (1 - rest), .05]), curl: mix(.34, .22, rest) }; };
        const look = i < 2 ? 1 : -1;
        s.put(`p${i}`, { wear: p.wear, tint: p.tint, scarf: p.scarf, old: p.old, beard: p.beard, skin: true, at: [x, z], face, walk: Math.abs(x - p.from), stride: 1 - s.lin(p.go + 3.4, p.go + 4.4), bend: 27 * bend, nod: 14 * down + 6 * bend, look: look * 14 * s.span(p.put + 1.6, p.put + 2.6), l: back(1), r: back(-1) });
        p.at = (dx, dz, y) => { const k2 = down, h = place([x, z], face, [dx, 1.035, .285 + dz * .4]); return [mix(h[0], p.x + dx * (i ? 1.6 : 3.4) + (i ? 0 : .10), k2), mix(h[1], y, k2), mix(h[2], -.12 + dz, k2)]; };
        p.turn = face * (1 - down);
      });
      const [a, b, c, d] = who;
      s.prop('brooch', { at: a.at(-.05, .21, .803), scale: 1.35 }); s.prop('bracelet', { at: a.at(.05, .22, .803), scale: 1.35 }); s.prop('earring', { at: a.at(.045, -.02, .803), scale: 1.5 }); s.prop('signet', { at: a.at(-.05, -.03, .803), scale: 1.7 });
      [['#27367f', -.075], ['#5b2a6b', 0], ['#8e2020', .075]].forEach(([color, x], i) => s.prop(`skein#${i + 1}`, { at: b.at(x * .2, .06 + x * 1.0, .802), color, rot: [0, b.turn + 6 * i, 0], scale: 1.1 }));
      s.prop('cloth', { at: c.at(0, .10, .803), rot: [0, c.turn + 4, 0], scale: .8 }); s.prop('gemraw', { at: d.at(0, .12, .803), scale: 1.15 });
      if (s.t > s.say(4)) { const spot = (id, p, x, z) => s.spot(id, [p.x + x, .82, -.12 + z]); s.hide('roof'); spot('brooch', a, -.07, .21); spot('bracelet', a, .27, .22); spot('earring', a, .253, -.02); spot('signet', a, -.07, -.03); spot('hank', b, 0, .06); s.spot('cloth', [c.x, .87, -.02]); spot('gemraw', d, 0, .12); }
    } },
  3: { set: 'shop', mood: 'work', hide: ['table'], shot: [[0, { x: -.42, y: 1.22, z: -.62, h: .9, w: 1, yaw: 12, pitch: 2 }], ['@1', { x: -.45, y: 1.12, z: -.7, h: 1.35, w: 1.5, yaw: 6, pitch: 3 }], ['@2', { x: -.36, y: 1.02, z: -.62, h: .8, w: .8, yaw: 16, pitch: 3 }], ['@3-.3', { x: -.36, y: .96, z: -.62, h: .86, w: .86, yaw: 22, pitch: 4 }], ['@3', { x: -.45, y: 1.18, z: -.8, h: 1.25, w: 1.4, yaw: -14, pitch: 4 }, 'cut'], [1, { x: -.45, y: 1.16, z: -.8, h: 1.1, w: 1.2, yaw: -6, pitch: 5 }]],
    play(s) {
      const at = [-.45, -.95], face = 14, give = s.t >= s.say(3);
      const woman = { wear: ['tunic', 'scarf'], tint: '#7a4b3c', scarf: '#b08c63', skin: true, beard: false, at, face };
      if (give) {   // 紡好了，捧著線走過來
        const k = s.span(s.say(3), s.say(3, 3)), z = mix(-1.35, -.95, k), p = [at[0], z];
        const arm = (q) => ({ at: place(p, face, [q * .12, 1.05, .28]), dir: turned(face, [-q * .4, -.1, .9]), palm: turned(face, [-q * .2, 1, .1]), curl: .3 });
        s.put('w', { ...woman, at: p, walk: .4 * k, stride: .7 * (1 - k), nod: 10, l: arm(1), r: arm(-1) });
        [['#27367f', -.10], ['#5b2a6b', -.035], ['#8e2020', .035], ['#e6dcc3', .10]].forEach(([color, x], i) => s.prop(`skein#${i + 1}`, { at: place(p, face, [0, 1.068 + .03 * (i % 2), .30 + x * .62]), color, rot: [0, face + 4 * i, 0], scale: 1.15 }));
        return;
      }
      // 左手拿著還沒紡的毛，右手把線拉出來；紡錘吊在下面一直轉，線越來越長
      const beat = (s.t % 5) / 5, long = beat < .82 ? beat / .82 : 1 - (beat - .82) / .18, top = place(at, face, [.03, 1.27, .33]), pull = Math.sin(s.t * 2.2);
      const y = top[1] - .10 - .20 * long;
      s.put('w', { ...woman, nod: 13, bend: 4, l: { at: place(at, face, [.09, 1.33, .27]), dir: turned(face, [-.55, .25, .8]), palm: turned(face, [-.7, -.35, -.2]), curl: .62, thumb: .7 }, r: { at: place(at, face, [-.035, 1.215 + .018 * pull, .315]), dir: turned(face, [.62, -.1, .75]), palm: turned(face, [.55, -.2, -.6]), curl: [.42, .6, .75, .8], thumb: .85, elbow: turned(face, [-.8, -.8, -.1]) } });
      s.prop('wool', { at: place(at, face, [.045, 1.335, .335]), rot: [0, face, -20] });
      s.prop('yarn', { at: [top[0], y, top[2]], scale: [1, top[1] + .05 - y, 1], rot: [0, s.t * 500, 0] });
      s.prop('spindle', { at: [top[0], y + .02, top[2]], rot: [0, s.t * 700, 0], color: '#e6dcc3' });
    } },
  4: { set: 'shop', mood: 'work', tapCue: [...Array(5).fill('hammer'), ...Array(3).fill('cut')], hands: ['@1+.6', '@2-.1'], shot: [[0, { x: .02, y: 1.0, z: -.2, h: .95, w: 1.2, yaw: -20, pitch: 14 }], ['@1', { x: 0, y: .87, z: -.06, h: .5, w: .66, yaw: -14, pitch: 26 }], ['@2-.2', { x: .02, y: .84, z: -.04, h: .36, w: .5, yaw: -8, pitch: 36 }], ['@2', { x: 0, y: .806, z: .22, h: .055, w: .085, yaw: -14, pitch: 26 }, 'cut'], ['@3-.1', { x: 0, y: .806, z: .22, h: .048, w: .075, yaw: 10, pitch: 30 }], ['@3', { x: .02, y: .92, z: -.12, h: .62, w: .84, yaw: -14, pitch: 22 }, 'cut'], [1, { x: .02, y: .92, z: -.12, h: .62, w: .84, yaw: -12, pitch: 22 }]],
    cues: (D, L) => Array.from({ length: 8 }, (_, i) => [L(1) + .6 + (L(2) - L(1) - .7) * (i < 5 ? i + 1 : i + .3) / 8, i < 5 ? 'hammer' : 'cut', { gain: .3 }]),
    play(s) {
      // 工匠跪坐在桌子後面：右手敲，左手扶著；敲薄了再一條一條剪下來
      const h = s.h, wz = -.06, hit = h < 5 ? h % 1 : 0, lift = h >= 5 ? 0 : h === 0 ? .55 : hit < .75 ? Math.sin(Math.PI * hit / .75 * .5 + 0) : Math.cos(Math.PI * .5 * (hit - .75) / .25), at = [0, -.36, -.64];
      const cut = Math.max(0, h - 5), stone = [.015, .815 + .022 * (1 - Math.min(1, h / 5)) + .15 * lift, wz + .01], cx = mix(-.10, .12, (cut % 1)), cz = wz - .05 + .035 * Math.floor(Math.min(2.99, cut));
      const tool = h < 5 ? [stone[0] - .004, stone[1] + .090, stone[2] - .022] : [cx - .085, .862, cz - .045];
      s.put('smith', { wear: ['tunic'], tint: '#6b5138', skin: true, hi: true, at, bend: 17 + 3 * (1 - lift), nod: 24, look: -4,
        r: { at: tool, dir: h < 5 ? [.10, -.38, .92] : [.5, -.5, .7], palm: h < 5 ? [0, -1, -.1] : [.45, -.85, -.1], curl: h < 5 ? .6 : .82, thumb: h < 5 ? .5 : .8, elbow: [-.9, -.35, -.3] },
        l: { at: [.155 + .02 * Math.min(1, h / 5), .845, wz - .02], dir: [-.55, -.35, .75], palm: [-.1, -1, .1], curl: .16, thumb: .1, elbow: [.9, -.35, -.3] } });
      if (h < 5) { s.prop('goldlump', { at: [0, .802, wz], p: h / 5 }); s.prop('hammerstone', { at: stone, rot: [0, 20, 6 * lift] }); }
      else { s.prop('goldstrips', { at: [0, .802, wz], p: cut / 3 }); s.prop('knife', { at: [cx, .822, cz], rot: [0, 8, 0] }); }
      if (s.t >= s.say(2) && s.t < s.say(3)) { s.prop('ribbon', { at: [0, .804, .208] }); s.prop('sewing', { at: [0, .8045, .232] }); s.label('剪下來的金線，扁的', [-.004, .8135, .203]); if (s.t > s.say(2, 2.4)) s.label('縫衣服的線，圓的', [.006, .798, .243]); }
    } },
  5: { set: 'shop', mood: 'work', shot: [[0, { x: .2, y: 1.05, z: -.4, h: 1.8, w: 3.2, yaw: -14, pitch: 8 }], ['@1', { x: -.05, y: 1.2, z: -.7, h: 1.2, w: 1.7, yaw: -8, pitch: 7 }], ['@2-.1', { x: 0, y: 1.15, z: -.6, h: 1.25, w: 1.9, yaw: -4, pitch: 7 }], ['@2', { x: 2.12, y: 1.12, z: -.35, h: 1.45, w: 1.55, yaw: -50, pitch: 5 }, 'cut'], ['@2+2.3', { x: 2.12, y: 1.12, z: -.35, h: 1.35, w: 1.4, yaw: -58, pitch: 5 }], ['@2+2.4', { x: -.6, y: .92, z: -.2, h: .66, w: .88, yaw: -14, pitch: 19 }, 'cut'], ['@3-.1', { x: -.6, y: .92, z: -.2, h: .56, w: .76, yaw: -6, pitch: 21 }], ['@3+1.3', { x: .5, y: .92, z: -.2, h: .62, w: .84, yaw: 10, pitch: 20 }], ['@4-.4', { x: .5, y: .88, z: -.14, h: .4, w: .56, yaw: 4, pitch: 30 }], ['@4+1.6', { x: .1, y: 1.08, z: -.4, h: 1.75, w: 3, yaw: -6, pitch: 9 }], [1, { x: .1, y: 1.08, z: -.4, h: 1.7, w: 2.9, yaw: 0, pitch: 9 }]], loop: { name: 'loom', gain: .06 },
    play(s) {
      const c = s.t;
      // 比撒列站在後面看大家做
      s.put('chief', { wear: ['tunic'], tint: '#6a6350', skin: true, at: [-.05, -1.12], face: 0, look: 24 * Math.sin(c * .42), nod: 13, l: { x: .06, y: 1.10, z: .19, dir: turned(0, [-.9, -.1, .3]), palm: [0, .2, -1], curl: .5 }, r: { x: .02, y: 1.03, z: .20, dir: turned(0, [.9, .05, .3]), palm: [0, .1, -1], curl: .4 } });
      if (c > s.say(1, .4) && c < s.say(2)) s.label('比撒列', [-.05, 1.98, -1.12]);
      // 繡花：拿針的手上來下去
      const n = (c * .55) % 1, up = Math.sin(Math.PI * n), nx = -.60 + .03 * Math.floor(c * .55 % 5);
      s.put('sew', { wear: ['tunic', 'scarf'], tint: '#74584c', scarf: '#c4ae88', skin: true, beard: false, hi: true, at: [-.58, -.36, -.64], bend: 15, nod: 26,
        r: { at: [nx - .05, .865 + .12 * up, -.17], dir: [.45, -.6, .6], palm: [.5, -.6, -.5], curl: [.45, .62, .8, .9], thumb: .85, elbow: [-.9, -.3, -.2] }, l: { at: [-.43, .845, -.17], dir: [-.6, -.3, .7], palm: [-.1, -1, .1], curl: .18, elbow: [.9, -.35, -.2] } });
      s.prop('sashcloth', { at: [-.60, .806, -.10], p: .35 + .4 * s.lin(0, s.D), scale: .8 }); s.prop('needle', { at: [nx, .835 + .12 * up, -.115], rot: [0, 0, -18] });
      if (c > s.say(2, 2.6) && c < s.say(3, .4)) s.label('腰帶', [-.60, .80, .09]);
      // 巧匠：把金線放進布裡
      const g = (c * .3) % 1, gx = .5 + .15 * Math.cos(Math.PI * g);
      if (c < s.say(2) || c > s.say(2, 2.4)) s.put('master', { wear: ['tunic'], tint: '#7d6a4c', skin: true, hi: true, old: true, at: [.52, -.36, -.64], bend: 16, nod: 26,
        r: { at: [gx - .10, .858, -.16], dir: [.5, -.55, .65], palm: [.45, -.75, -.3], curl: [.45, .55, .75, .85], thumb: .8, elbow: [-.9, -.3, -.2] }, l: { at: [.665, .846, -.17], dir: [-.55, -.35, .75], palm: [-.1, -1, .1], curl: .16, elbow: [.9, -.35, -.2] } });
      s.prop('ephodcloth', { at: [.5, .806, -.10], p: .4 + .4 * s.lin(0, s.D), scale: .8 }); s.prop('goldthread', { at: [gx + .02, .812, -.105], scale: [.5, 1, .5] });
      if (c > s.say(3, 1.6) && c < s.say(4)) s.label('以弗得', [.5, .80, .09]);
      // 織工站在織機前面，一隻手把線穿過去，一隻手打緊
      const w = (c * .45) % 2, go = w < 1 ? ease(w) : 1 - ease(w - 1), beat = Math.abs(Math.sin(c * 2.8));
      s.prop('loom', { at: [LOOM[0], 0, LOOM[1]], p: .45 + .25 * s.lin(0, s.D) });
      s.put('weaver', { wear: ['tunic'], tint: '#80694f', skin: true, at: [LOOM[0] - .02, -.05], face: 180, bend: 5, nod: 6, look: 12 * (go - .5),
        l: { at: [LOOM[0] - .12 - .1 * go, 1.12, LOOM[1] + .10], dir: [.15, .35, -.9], palm: [.2, -.4, -.9], curl: .4 }, r: { at: [LOOM[0] + .22 - .24 * go, 1.16 + .03 * beat, LOOM[1] + .11], dir: [-.3, .3, -.9], palm: [-.2, -.5, -.85], curl: .55, thumb: .6 } });
      if (c > s.say(2, .2) && c < s.say(2, 2.3)) s.label('內袍', [LOOM[0], .62, LOOM[1] + .1]);
    } },
};
