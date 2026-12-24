import { verses } from '../verses.js';
// 〈朱紅線繩〉約書亞記 2 章：兩個探子、喇合、王派來的人；讀者自己把繩子放下去
import { rahab, greens, homes, riseWorld } from '../scene.js';
import { ss } from '../camera.js';
import { riseWalls, standWalls, hideDebris } from '../walls.js';
import { pose } from '../people.js';
import { smoothPath, stride } from '../path.js';
import { spies, rahabDoll, atWindow, kingsMen, holdTorch } from '../cast.js';
import { gate, gateWall, cover, roof, HATCH, lowering, SILL, hideProps, tents } from '../props.js';

const lerp = (a, b, k) => a + (b - a) * k, cl = (x) => Math.min(1, Math.max(0, x)), PI = Math.PI, deg = PI / 180;
/** 喇合家的座標：lx 往右、lz 往城外 */
const hp = (lx, lz) => [rahab.x + rahab.nz * lx + rahab.nx * lz, rahab.z - rahab.nx * lx + rahab.nz * lz];
const gp = (out, side = 0) => [gateWall.x + gateWall.nx * out + gateWall.nz * side, gateWall.z + gateWall.nz * out - gateWall.nx * side];
const face = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 走的路
const comeIn = smoothPath([[-20, 28], [-14, 23], [-10.8, 18.5], gp(3.2), gp(-1.2)]);
const DOOR = hp(-0.3, -3.35), CALL = hp(-0.5, -5.1);
const toDoor = [[hp(-0.55, -5.0)], [hp(-1.75, -5.4)], [hp(0.2, -6.5), hp(1.75, -5.1)]].map((p) => smoothPath([gp(-4.4), [-2.2, 7.1], [1.6, 6.9], ...p]));
const chase = smoothPath([gp(-1.4), gp(3), [-10.8, 18.5], [-14, 23], [-21, 27.5], [-27, 38], [-26.5, 56]]);
const FOOT = [hp(0.15, 0.62), hp(-0.15, 0.62)], ASIDE = [hp(1.9, 1.7), hp(0.75, 1.5)];
const away = ASIDE.map((p, i) => smoothPath([p, [14.2 + i * 0.5, 13.2 + i], [20.2 + i, 6], [21.8 + i, -8], [18.6 + i, -22], [15 + i, -33], [11.6 + i * 1.3, -44.2 - i * 0.3]]));

export function create(D) {
  const T = { rise: 0.1, send: 2.6 };
  T.come = 3.0; const inA = stride(comeIn.L, T.come, 2.3), inB = stride(comeIn.L, T.come + 0.8, 2.3); T.in = inB.end;
  T.lodge = Math.max(T.send + D('send') + 0.7, T.in - 0.6); T.king = T.lodge + D('lodge') + 0.9;
  const come = toDoor.map((p, i) => stride(p.L, T.king + 0.2 + i * 0.45, 2.7)); T.open = come[0].end - 1.0;
  T.lie = Math.max(T.king + D('king') + 0.7, come[2].end + 0.4); T.leave = T.lie + D('lie') + 0.2; T.hidden = T.leave + 1.1;
  T.out = T.hidden + D('hidden') + 0.9; const run = [0, 1, 2, 3].map((i) => stride(chase.L, T.out + i * 0.42, 5.6)); T.shut = T.out + 2.9;
  T.roof = T.shut + D('shut') + 0.9; T.climb = T.roof + 0.3; T.lift = T.climb + 2.0; T.up = T.lift + 1.3;
  T.heaven = Math.max(T.roof + D('roof') + 0.35, T.up + 1.2); T.oath = T.heaven + D('heaven') + 1.5; T.rope = T.oath + D('oath') + 0.9; T.wait = T.rope + D('rope') + 0.3;
  T.go = T.wait + 0.05; T.down = [T.go + 0.25, T.go + 5.6]; T.flee = T.go + 11.3; T.hills = T.flee + 0.7; T.hide = T.flee + 8.6;
  T.days = T.hide + 0.3; T.daysEnd = T.days + 7.2; T.cord = T.daysEnd + 0.3; T.tie = T.cord + D('cord') * 0.5; T.end = T.cord + D('cord') + 2.0;
  const back = toDoor.map((p, i) => stride(p.L, T.leave + i * 0.25, 5.4));
  const dayAt = (t) => (t - T.days) / (T.daysEnd - T.days) * 3;

  const say = rahab.yaw + PI, hid = greens.filter((h) => (Math.abs(h.x - 6.0) < 0.05 && Math.abs(h.z - 4.6) < 0.05) || (Math.abs(h.x - 5.0) < 0.05 && Math.abs(h.z - 6.0) < 0.05) || (Math.abs(h.x - 1.9) < 0.05 && Math.abs(h.z - 7.1) < 0.05));
  const spin = (t0, k) => (t) => k * (t - t0);
  // 棕樹擋住鏡頭的，這一段不放；從城裡看門口的時候，擋在前面的屋子也拿開
  const palmsOff = greens.filter((h) => h.palm && ((h.z > 15 && Math.hypot(h.x + 16, h.z - 26) < 11) || Math.hypot(h.x - 12, h.z + 40) < 12 || (h.z < -38 && Math.abs(h.x - 11) < 22))), hidden = [...hid, ...palmsOff, ...tents];      // 這時候以色列人還沒過約但河，城外沒有營
  const cam = rahab.yaw + PI - 30 * deg, near = [...homes, ...greens].filter((h) => Math.hypot(h.x, h.z) < 11 && !hid.includes(h) && (h.x - DOOR[0]) * Math.sin(cam) + (h.z - DOOR[1]) * Math.cos(cam) > 0.4);
  const shot = (p, y, az, pitch, w, h, lift = 0) => ({ x: p[0], y, z: p[1], az, pitch, w, h, lift });

  /** 一個探子這一刻在哪裡、在做什麼 */
  function spy(i, t) {
    const a = spies[i], S = i ? inB : inA, L = [roofBed(i), 0];
    if (t < T.in + 0.2) {                                                                                       // 進城
      const m = S.at(t), p = comeIn.at(m.d, i ? 0.55 : -0.35); a.show(t > T.come - 1.3 && m.d < comeIn.L - 0.15).at(p.x, p.z, p.yaw, 0.03).walk(m.d, m.g); a.tilt.rotation.x += -PI / 2 * (1 - ss(T.come - 1.3, T.come - 0.8, t)); return;
    }
    if (t >= T.hidden - 1.6 && t < T.rope - 0.9) {                                                             // 房頂：躺著，喇合來了才起來
      const u = ss(T.up + i * 0.35, T.up + 0.7 + i * 0.35, t), [lx, lz] = roofBed(i), p = hp(lx, lz), look = rahab.yaw + PI + lerp(0, i ? 0.75 : 0.95, u);
      a.show(true).at(p[0], p[1], lerp(rahab.yaw, wrap(look), u), roofY() + lerp(0.2, 0, u)).walk(0, 0); a.group.rotation.y = lerp(rahab.yaw, rahab.yaw + (i ? 2.3 : 2.05), u); a.tilt.rotation.x = -PI / 2 * (1 - u);
      const oath = ss(T.oath + D('oath') * 0.55, T.oath + D('oath') * 0.55 + 0.6, t); a.arms([-0.1 * u, -0.2 * u], [-2.5 * oath - 0.1 * u, -0.25, 0.1]); return;
    }
    const t0 = T.down[i];
    if (t >= t0 && t < T.flee + i * 0.14) {                                                                    // 從窗戶下來：腳先出來，抓著繩子，踩著牆
      const o = ss(t0, t0 + 1.3, t), d = ss(t0 + 1.3, t0 + 4.6, t), s = ss(t0 + 4.8, t0 + 5.6, t), step = d * 7;
      const hipY = lerp(lerp(SILL + 0.55, SILL - 0.35, o), 0.64, d), z = lerp(lerp(-1.75, 0.62, o), 0.62, d), til = lerp(1.35, 0.12, ss(t0 + 0.5, t0 + 1.5, t)) * (1 - s), yaw = rahab.yaw + PI;
      const hx = FOOT[i][0] + rahab.nx * (z - 0.62), hz = FOOT[i][1] + rahab.nz * (z - 0.62), k = 0.64;
      a.show(true); const q = [lerp(hx, ASIDE[i][0], s), lerp(hz, ASIDE[i][1], s)], ty = lerp(yaw, face(FOOT[i], ASIDE[i]), ss(0, 0.25, s) * (1 - ss(0.85, 1, s))) + (s >= 1 ? 0 : 0);
      a.walk(step * 0.6, d > 0 && d < 1 ? 0.8 : s > 0 && s < 1 ? 1 : 0); a.tilt.position.y = 0; a.lean(til);
      a.at(q[0] - Math.sin(yaw) * Math.sin(til) * k, q[1] - Math.cos(yaw) * Math.sin(til) * k, ty, Math.max(0.03, hipY - Math.cos(til) * k));
      const hold = 1 - ss(0, 0.3, s), al = Math.sin(step * PI) * 0.22 * (d < 1 ? 1 : 0); a.arms([(-2.65 + al) * hold - til * hold * 0.4, -0.35 * hold, -0.18 * hold], [(-2.65 - al) * hold - til * hold * 0.4, -0.35 * hold, -0.18 * hold]); return;
    }
    if (t >= T.flee + i * 0.14) {                                                                                // 往山上跑，躲起來
      const u = ss(T.flee + i * 0.14, T.hide - 0.4 + i * 0.14, t), d = away[i].L * u, p = away[i].at(d), g = u > 0 && u < 1 ? Math.min(1, u * 60, (1 - u) * 60) : 0; a.show(t < T.daysEnd + 1).at(p.x, p.z, p.yaw + PI * ss(T.hide, T.hide + 0.6, t) * 0.8, 0.03).walk((t - T.flee) * 3.4, g, true);
      const dn = ss(T.hide + 0.3, T.hide + 0.9, t); if (dn > 0) { a.group.position.y = 0.03 - 0.44 * dn; a.leg.forEach((l) => { l.rotation.x = 1.45 * dn; }); a.lean(0.18 * dn); } return;
    }
    a.show(false);
  }
  const roofBed = (i) => [i ? -0.2 : -1.0, -0.42], roofY = () => rahab.group.position.y + rahab.group.userData.lid.position.y + 0.06;
  const doll = rahabDoll;

  return {
    id: 'spies', title: '朱紅線繩', T, ask: '放繩子',
    says: ['send', 'lodge', 'king', 'lie', 'hidden', 'shut', 'roof', 'heaven', 'oath', 'rope', 'hills', 'cord'].map((id) => [T[id], id]),
    sounds(cue, s) {
      cue(0, () => { if (this.first) riseWorld(0.1); s.loop('wind', 0.9, 2); s.loop('music', 0.9, 4); s.loop('march', 0, 0.5); });
      cue(T.king, () => s.loop('music', 0.45, 2)); cue(T.open - 0.9, () => s.hit('knock', { gain: 0.8 })); cue(T.shut + 0.75, () => s.hit('gate', { gain: 0.9, pan: -0.2 }));
      cue(T.out, () => s.hit('runners', { gain: 0.8 })); cue(T.lift, () => s.hit('straw', { gain: 0.6 })); cue(T.roof, () => s.loop('music', 0.7, 3));
      cue(T.rope, () => s.loop('music', 0.35, 2)); for (const x of T.down) cue(x + 0.9, () => s.hit('rope', { gain: 0.75, pan: 0.15 }));
      cue(T.flee, () => { s.loop('music', 0.9, 3); s.hit('runners', { gain: 0.55, pan: 0.3 }); });
    },
    verses: [
      [T.lie - 0.1, T.leave + 0.6, ...verses.spies[0]],
      [T.heaven - 0.1, T.oath - 0.1, ...verses.spies[1]],
    ],
    plan: [[-9, 1, 'open'], [T.send + 1.6, 3.4, 'arrive'], [T.lodge - 0.6, 3.2, 'house'], [T.king - 0.2, 0.001, 'door'], [T.hidden - 0.5, 2.6, 'bed'], [T.out - 0.25, 0.001, 'gate'], [T.roof - 0.3, 0.001, 'roof'], [T.rope - 0.7, 2.6, 'window'], [T.flee - 0.6, 2.2, 'flee'], [T.hide - 2.6, 3.0, 'hills'], [T.cord - 0.5, 0.001, 'cord']],
    shots: {
      open: () => shot([0, 0.6], 1, -9 * deg, 51, 45, 36),
      arrive: (t) => { const p = comeIn.at(inA.at(t).d), k = ss(T.send + 3, T.in, t); return shot([lerp(p.x, gateWall.x, 0.2 + k * 0.4), lerp(p.z, gateWall.z, 0.14 + k * 0.44)], 1.6, -16 * deg, 35, 19, 12, 0.2); },
      house: (t) => shot(hp(0, 0), 4.7, rahab.yaw - 20 * deg + spin(T.lodge, 0.012)(t), 24, 17, 12.5),
      door: (t) => shot(hp(-0.6, -4.1), 1.7, say - 30 * deg + spin(T.king, 0.012)(t), 27, 11, 7.2, 0.24),
      bed: (t) => shot(hp(-0.1, -1.3), 8.5, say - 38 * deg + spin(T.hidden, 0.014)(t), 42, 8, 5.4),
      gate: (t) => shot(gp(3.4, -1.2), 1.6, Math.atan2(gateWall.nx, gateWall.nz) + 16 * deg + spin(T.out, 0.01)(t), 31, 20, 11.5),
      roof: (t) => shot(hp(0, -1.5), 9.0, rahab.yaw - 14 * deg + spin(T.roof, 0.01)(t), 31, 8.4, 5.4, 0.28),
      window: (t) => { const k = ss(T.go + 1, T.go + 5, t); return shot(hp(0.2, 0.3), lerp(4.6, 3.4, k), rahab.yaw - 30 * deg, 21, lerp(12, 14, k), lerp(8.2, 9.6, k), 0.2 * (1 - k)); },
      flee: (t) => { const p = away[0].at(away[0].L * ss(T.flee, T.hide - 0.4, t)); return shot([p.x - 1.5, p.z - 1], 1.4, 10 * deg, 36, 24, 14); },
      hills: (t) => shot([12.3, -44.6], 1.9, 3 * deg + spin(T.hide, 0.01)(t), 22, 13, 8),
      cord: (t) => shot(hp(0, 0.2), 4.7, rahab.yaw - 17 * deg + spin(T.cord, 0.012)(t), 21, 10.5, 7.8),
    },
    light(t) {
      if (t >= T.days && t < T.daysEnd) { const u = (dayAt(t) % 1) * 4, C = ['moon', 'morning', 'noon', 'dusk', 'moon'], i = Math.floor(u); return [C[i], C[i + 1], ss(0, 1, u - i)]; }
      const K = [[0, 'dusk'], [T.lodge, 'dusk'], [T.king - 0.2, 'dusk'], [T.king - 0.2, 'inner'], [T.out - 0.25, 'inner'], [T.out - 0.25, 'moon'], [T.days, 'moon'], [T.daysEnd + 0.1, 'morning'], [1e5, 'morning']]; let i = 1; while (K[i][0] < t) i++;
      return [K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], t)];
    },
    tag(t) {
      const over = (a, name, dy = 2.25) => ({ name, at: [a.group.position.x, a.group.position.y + dy, a.group.position.z] });
      if (t > T.send + 3.6 && t < T.in - 1.2) return over(spies[0], '兩個探子');
      if (t > T.lodge + 1.4 && t < T.king - 0.4) return { name: '喇合的家', at: [rahab.x, 9.3, rahab.z] };
      if (t > T.open + 0.6 && t < T.lie - 0.3) return over(doll, '喇合');
      if (t > T.hidden + 1.6 && t < T.out - 0.4) { const p = hp(-0.3, -1.4); return { name: '探子藏在這裡', at: [p[0], 10.1, p[1]] }; }
      if (t > T.hide + 0.2 && t < T.daysEnd - 0.2) return null;
      return null;
    },
    badge(t) { if (t < T.days || t > T.daysEnd + 0.1) return null; const n = Math.min(2, Math.floor(dayAt(t))); return { text: `第${'一二三'[n]}天`, n: Math.floor(dayAt(t) + 0.12), total: 3, icon: 'sun' }; },
    note: () => '',
    enter({ first = true } = {}) { this.first = first; hideDebris(); roof.visible = true; for (const h of hidden) h.group.visible = false; for (const h of rahab.flax) h.group.visible = false; if (!first) standWalls(); },
    leave() { hideProps(); for (const h of [...hidden, ...near, ...rahab.flax]) h.group.visible = true; for (const a of [...spies, rahabDoll, atWindow, ...kingsMen]) a.show(false); rahab.cord.scale.y = 1; rahab.cord.visible = true; },
    paint(t, real) {
      pose({ none: true }); if (this.first) riseWalls(t); else standWalls();
      gate(ss(2.2, 3.4, t) * (1 - ss(T.shut, T.shut + 1.0, t)), t > 1.9);
      cover(1 - cl((t - T.lift) / 1.9)); spy(0, t); spy(1, t);
      const indoors = t >= T.king - 0.2 && t < T.out - 0.25; for (const h of near) h.group.visible = !indoors;
      // 王派來的人：來敲門，聽了她的話就跑出城去追
      kingsMen.forEach((m, i) => {
        m.torch.flick(real, i * 2.1); let p, g = null;
        if (t >= T.out) { g = run[i].at(t); p = chase.at(g.d, [0.5, -0.6, 0.7, -0.4][i]); m.show(g.d > 0.1 && g.d < chase.L - 0.5).at(p.x, p.z, p.yaw, 0.03).walk(g.d, g.g, true); holdTorch(m, 1.15); return; }
        if (i === 3 || t < T.king - 0.3) return m.show(false);
        const L = toDoor[i].L;
        if (t < T.leave + i * 0.25) { g = come[i].at(t); p = toDoor[i].at(g.d); const u = ss(L - 0.8, L, g.d), to = face([p.x, p.z], DOOR); m.show(true).at(p.x, p.z, p.yaw + wrap(to - p.yaw) * u, 0.03).walk(g.d, g.g); }
        else { g = back[i].at(t); p = toDoor[i].at(L - g.d); const u = ss(0, 0.5, t - T.leave - i * 0.25); m.show(g.d < L - 0.2 && t < T.out).at(p.x, p.z, lerp(0, 1, u) * PI + p.yaw + (1 - u) * wrap(face([p.x, p.z], DOOR) - p.yaw), 0.03).walk(g.d, g.g, true); }
        holdTorch(m); if (i === 0) { const kn = t > T.open - 1.1 && t < T.open ? Math.sin((t - T.open) * 18) * 0.25 : 0, q = ss(T.king + D('king') * 0.6, T.king + D('king') * 0.6 + 0.5, t) * (1 - ss(T.lie, T.lie + 0.4, t)); if (kn || q) m.arms([-1.25 + kn, -0.5, 0.05], null); }
      });
      // 喇合
      if (t < T.roof - 0.3) {
        const o = ss(T.open, T.open + 0.9, t), p = [lerp(hp(-0.3, -2.6)[0], DOOR[0], o), lerp(hp(-0.3, -2.6)[1], DOOR[1], o)], pt = ss(T.lie + 0.9, T.lie + 1.5, t) * (1 - ss(T.leave, T.leave + 0.5, t)), wave = Math.sin((t - T.lie) * 5) * 0.12 * ss(T.lie + D('lie') * 0.5, T.lie + D('lie') * 0.5 + 0.4, t);
        doll.show(t > T.open && t < T.hidden + 1.4).at(p[0], p[1], rahab.yaw + PI + pt * 0.35, 0.03).walk(o * 0.75, o > 0 && o < 1 ? 1 : 0); doll.arms([-0.25 - 0.35 * (1 - pt) * ss(T.lie, T.lie + 0.5, t), -0.5, 0.05], [-(1.35 + wave) * pt - 0.1, -0.15 * pt - 0.1, 0.75 * pt + 0.04]);
      } else if (t < T.rope - 0.9) {
        const c = ss(T.climb, T.climb + 1.7, t), s = ss(T.climb + 1.6, T.climb + 2.2, t), p = hp(lerp(HATCH[0], 1.12, s), lerp(HATCH[1] + 0.1, -1.1, s)), beg = ss(T.oath + 0.2, T.oath + 0.9, t), say2 = ss(T.heaven, T.heaven + 0.6, t) * (1 - ss(T.oath - 0.6, T.oath, t)), ph = c * 5 * PI;
        doll.show(c > 0.02).at(p[0], p[1], rahab.yaw + lerp(PI, -PI / 2 + 0.35, ss(T.climb + 1.5, T.climb + 2.3, t)), roofY() - 2.0 * (1 - c)).walk(s * 0.9, s > 0 && s < 1 ? 1 : 0);
        if (c < 1) doll.arms([-1.7 + Math.sin(ph) * 0.4, -0.6], [-1.7 - Math.sin(ph) * 0.4, -0.6]); else { doll.arms([-0.35 - 0.75 * beg - 1.5 * say2, -0.7 - 0.45 * beg + 0.55 * say2, -0.2 * beg + 0.1], [-0.35 - 0.75 * beg, -0.7 - 0.45 * beg, -0.2 * beg + 0.1]); doll.lean(0.16 * beg); }
      } else doll.show(false);
      // 窗口和繩子
      const winOn = t > T.king, tie = t > T.cord - 0.5, there = tie || (t > T.rope - 0.6 && t < T.flee + 6);
      const len = Math.max(0, ...T.down.map((x) => (t > x - 0.3 ? lerp(0.3, SILL - 1.75, ss(x + 1.3, x + 4.6, t)) * (1 - ss(x + 4.85, x + 5.35, t) * (x === T.down[0] ? 0.93 : 0)) : 0)), t > T.go ? 0.35 : 0) * (1 - ss(T.flee + 0.5, T.flee + 2, t));
      lowering({ show: winOn, len: tie ? 0 : len, swing: Math.sin(real * 1.7) * 0.02 });
      const back2 = Math.max(0, t < T.rope + 1.6 ? 1 - ss(T.rope + 0.6, T.rope + 1.5, t) : 0, ...T.down.map((x) => ss(x - 0.35, x + 0.25, t) * (1 - ss(x + 2.2, x + 2.8, t)))), busy = T.down.some((x) => t > x + 2.4 && t < x + 4.7), w = busy ? Math.sin(t * 5.2) * 0.32 : 0, reach = tie ? ss(T.tie - 0.9, T.tie, t) * (1 - ss(T.tie + 1.0, T.tie + 1.8, t)) : 0;
      atWindow.show(there && back2 < 0.99).at(back2 ** 2 * 1.15, lerp(0.26, -0.95, ss(0, 0.75, back2)), 0, SILL - 0.86).walk(0, 0); atWindow.lean(0.12 + 0.12 * reach + (busy ? 0.08 : 0));
      if (tie) atWindow.arms([-0.75 - reach * 0.35, -0.55 + reach * 0.35, -0.3 * reach], [-0.75 - reach * 0.35, -0.55 + reach * 0.35, -0.3 * reach]); else atWindow.arms([-0.95 + w, -0.55 - w, -0.22], [-0.95 - w, -0.55 + w, -0.22]);
      const drop = ss(T.tie, T.tie + 1.1, t); rahab.cord.visible = drop > 0; rahab.cord.scale.y = Math.max(0.01, drop); rahab.cord.position.z = tie ? 0.46 : 0.19;
    },
  };
}
