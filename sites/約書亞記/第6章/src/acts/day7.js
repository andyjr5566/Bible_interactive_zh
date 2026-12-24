import { verses } from '../verses.js';
// 〈第七天〉約書亞記 6:15–25
import { rahab, road } from '../scene.js';
import { pose, planEntry, GROUPS } from '../people.js';
import { manyLaps } from '../route.js';
import { hideProps } from '../props.js';
import * as camera from '../camera.js';
import { standWalls, fallWalls, debrisAt, hideDebris } from '../walls.js';

const { ss } = camera;

const lerp = (a, b, k) => a + (b - a) * k, mid = (g) => (GROUPS[g][0] + GROUPS[g][1]) / 2;

/** 起點：天還沒亮，隊伍從營裡出來，隊首快到城邊；走完七圈停下時，祭司和約櫃在前方 */
const S0 = -20, LAP0 = mid('guard') - 4;                             // LAP0：從這裡開始算一圈

/** 依旁白長度排出整段時間。D(id)＝那一句幾秒 */
export function timeline(D) {
  const T = { rise: 1.4 };
  T.walk = T.rise + 0.8;
  T.seven = T.rise + D('rise') + 6.6;                                       // 旁白說完，經文浮出來、停一下
  T.lapse = T.seven + D('seven') * 0.6;
  T.fast = T.lapse + 2.2; T.window = T.fast + 17; T.windowEnd = T.window + D('window') + 1.6; T.last = T.windowEnd + 5.6; // 第七圈的末尾，慢下來
  T.stop = T.last + 2.6; T.seventh = T.last - 0.4; T.horn = T.seventh + 0.8; T.turn = T.stop + 0.1;
  T.speak = Math.max(T.seventh + D('seventh') + 0.5, T.turn + 1.4); T.wait = T.speak + D('shout') + 0.5;                       // 在這裡停下來，等讀者按「呼喊」
  T.cry = T.wait + 0.05; T.fall = T.cry + 1.5; T.fallEnd = T.fall + 3.3; T.run = T.fallEnd + 0.5; T.fallen = T.fallEnd + 0.7; T.rahab = T.fallen + D('fallen') + 2.4; T.end = T.rahab + D('rahab') + 1.6;
  // 走路：平常速度 → 快轉 → 經過窗前放慢 → 快轉 → 平常速度 → 停。快轉的那幾段調到剛好走完七圈
  const slow = 1.2, W = slow * 2.6, key = (F) => [[0, 0], [T.walk, 0], [T.walk + 1.4, 2.6], [T.lapse, 2.6], [T.fast, F * 0.72], [T.fast + 5, F], [T.window - 1.4, F], [T.window + 0.4, W], [T.windowEnd - 0.4, W], [T.windowEnd + 1.2, F], [T.last - 2.2, F], [T.last, slow], [T.stop - 0.5, slow], [T.stop, 0], [1e4, 0]];
  const area = (K) => { let a = 0; for (let i = 1; i < K.length; i++) a += (K[i][0] - K[i - 1][0]) * (K[i][1] + K[i - 1][1]) / 2; return a; };
  const goal = road.L * 7 + mid('priests') + 1.5 - S0, a0 = area(key(0)), a1 = area(key(1)); const F = (goal - a0) / (a1 - a0), K = key(F);
  const N = Math.ceil(T.stop * 60) + 2, dist = new Float32Array(N), phase = new Float32Array(N), speed = new Float32Array(N);
  let j = 1; for (let i = 1; i < N; i++) { const x = i / 60; while (K[j][0] < x) j++; const v = lerp(K[j - 1][1], K[j][1], (x - K[j - 1][0]) / (K[j][0] - K[j - 1][0])); speed[i] = v; dist[i] = dist[i - 1] + v / 60; phase[i] = phase[i - 1] + Math.min(v, 3.0 + v * 0.02) / 60 / 0.6 * Math.PI; }
  const at = (arr) => (x) => { const u = Math.min(N - 1, Math.max(0, x * 60)), i = Math.min(N - 2, Math.floor(u)); return lerp(arr[i], arr[i + 1], u - i); };
  T.dist = at(dist); T.phase = at(phase); T.speed = at(speed); T.F = F; T.total = dist[N - 1];
  T.laps = []; for (let k = 1; k < 7; k++) { let i = 0; while (i < N && S0 + dist[i] < LAP0 + road.L * k) i++; T.laps.push(i / 60); }        // 第 k 圈走完的時刻
  return T;
}
export const where = (T, t) => S0 + T.dist(t);

// ---- 光 -----------------------------------------------------------------------------------------------------------
function moodAt(T, t) {
  const K = [[0, 'night'], [T.rise + 0.5, 'night'], [T.seven - 1.5, 'dawn'], [T.lapse, 'dawn'], [T.fast + 5, 'morning'], [T.windowEnd + 2, 'morning'], [T.stop, 'noon'], [1e5, 'noon']];
  let i = 1; while (K[i][0] < t) i++;
  return [K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], t)];
}

const deg = Math.PI / 180, win = [rahab.x + rahab.nx * 0.2, 5.1, rahab.z + rahab.nz * 0.2];
/** 每個鏡位：看哪裡、從哪個方位、多低、要看到多寬多高；lift＝整個畫面往上移多少（半個畫面高的幾成），下面空出來放字 */
const SHOTS = {
  open: (T, t) => { const k = ss(0, T.seven, t); return { x: lerp(-4, 0, k), y: 1, z: lerp(4.5, 0.6, k), az: lerp(-16, -10, k) * deg, pitch: lerp(44, 50, k), w: 48, h: 38, lift: 0.46 * ss(T.rise, T.rise + 3, t) }; },
  lapse: (T, t) => { const k = ss(T.lapse, T.window, t); return { x: 0, y: 1, z: 0.8, az: lerp(-22, 16, k) * deg, pitch: lerp(50, 43, k), w: 44, h: 33 }; },
  window: (T, t) => { const k = ss(T.window - 1, T.windowEnd, t); return { x: win[0], y: win[1], z: win[2], az: rahab.yaw - lerp(18, 6, k) * deg, pitch: 27, w: lerp(16, 14, k), h: 12.5 }; },
  last: () => ({ x: 0.6, y: 1, z: 1.2, az: 6 * deg, pitch: 45, w: 43, h: 32 }),
  low: (T, t) => { const k = ss(T.turn, T.speak + 2, t); return { x: 1.8, y: 2.2, z: 8.6, az: lerp(10, 5, k) * deg, pitch: 32, w: lerp(33, 30, k), h: 20, lift: lerp(0.1, 0.3, ss(T.stop, T.speak, t)) }; },
  fall: (T, t) => { const k = ss(T.fall, T.fallEnd + 2, t); return { x: 0, y: 1, z: 1.2, az: lerp(2, 12, k) * deg, pitch: lerp(44, 49, k), w: lerp(42, 40, k), h: 31, lift: 0.27 * ss(T.fallEnd - 0.8, T.fallEnd + 1.2, t) }; },
  house: (T, t) => { const k = ss(T.rahab - 1, T.end + 4, t); return { x: rahab.x * 0.9, y: 3.1, z: rahab.z * 0.9, az: lerp(26, 18, k) * deg, pitch: 37, w: 26, h: 19, lift: 0.2 }; },
};
export function cameraPlan(T) {                                        // [開始移動的時刻, 移動幾秒, 鏡位]
  return [[-9, 1, 'open'], [T.seven - 0.6, 4.2, 'lapse'], [T.window - 2.2, 3.0, 'window'], [T.windowEnd - 0.6, 2.8, 'last'], [T.last - 0.2, 3.4, 'low'], [T.cry + 0.3, 1.9, 'fall'], [T.rahab - 1.6, 3.4, 'house']];
}
export const hornsAt = (T, t) => { for (const [a, b] of T.blows) if (t > a - 0.6 && t < b + 0.6) return ss(a - 0.6, a, t) * (1 - ss(b, b + 0.6, t)); return 0; };

function cameraFor(T, plan) {
  const shots = Object.fromEntries(Object.entries(SHOTS).map(([name, shot]) => [name, t => shot(T, t)]));
  return { plan, shots };
}

export function create(D, LINES) {
  const T = timeline(D);
  // 角聲：快轉的每一圈吹一次；最後拖長
  T.blows = [...T.laps.map((t) => [t - 0.2, t + 2.2]), [T.horn, T.horn + 7.4]];
  T.vers = [
    [T.rise + D('rise') + 0.2, T.seven - 0.4, ...verses.day7[0]],
    [T.speak - 0.1, T.wait + 0.3, ...verses.day7[1]],
    [T.fallEnd - 0.5, T.rahab - 0.6, ...verses.day7[2]],
  ];
  const says = ['rise', 'seven', 'window', 'seventh', 'fallen', 'rahab'].map(id => [T[id], id]);
  says.push([T.speak, 'shout']);
  return {
    id: 'day7', title: '第七天', T, ask: '呼喊', says, verses: T.vers, ...cameraFor(T, cameraPlan(T)),
    sounds(cue, sound) {
      cue(0, () => { sound.loop('wind', 0.9, 2); sound.loop('music', 0.9, 4); sound.loop('march', 0); sound.rate('march', 1.2); });
      cue(T.walk + 0.3, () => sound.loop('march', 0.9, 1.6));
      cue(T.lapse, () => sound.rate('march', 1.7, 2)); cue(T.window - 1.2, () => sound.rate('march', 1.2, 1)); cue(T.windowEnd, () => sound.rate('march', 1.7, 1)); cue(T.last - 2, () => sound.rate('march', 1, 1.6));
      cue(T.lapse, () => sound.loop('music', 0.45, 3));
      cue(T.stop - 0.6, () => sound.loop('march', 0, 0.8)); cue(T.seventh, () => sound.loop('music', 0, 2));
      T.laps.forEach((x, i) => { cue(x - 0.1, () => sound.hit(`horn-${i % 4 + 1}`, { gain: 0.8, pan: -0.3 })); cue(x + 0.5, () => sound.hit(`horn-${(i + 2) % 4 + 1}`, { gain: 0.65, pan: 0.35 })); });
      cue(T.horn, () => sound.hit('horn-long', { gain: 0.7 }));
      cue(T.cry, () => sound.hit('shout', { gain: 1 })); cue(T.fall + 0.35, () => sound.hit('collapse', { gain: 1 }));
      cue(T.fallEnd + 1.6, () => sound.loop('music', 0.8, 5)); cue(T.run, () => sound.loop('march', 0.8, 0.5)); cue(T.run + 0.05, () => sound.rate('march', 1.45, 0.1)); cue(T.run + 4.2, () => sound.loop('march', 0, 1.4));
    },
    light: t => moodAt(T, t),
    shake: t => t > T.fall && t < T.fallEnd + 0.6 ? 0.11 * ss(T.fall, T.fall + 0.5, t) * (1 - ss(T.fallEnd - 0.3, T.fallEnd + 0.6, t)) : 0,
    tag(t) {
      let tag = null;
      if (t > T.window + 0.3 && t < T.windowEnd - 0.2) tag = { name: '喇合的家', at: [rahab.x, 9.3, rahab.z] };
      if (t > T.rahab + 0.2) tag = { name: '喇合的家', at: [rahab.x, 10.2, rahab.z] };
      return tag;
    },
    badge(t) {
      const n = t > T.seven + 1 && t < T.cry + 0.6 && !(t > T.window - 0.3 && t < T.windowEnd) ? 1 + T.laps.filter((x) => t >= x).length : 0;
      if (!n) return null;
      return { text: `第${'一二三四五六七'[n - 1]}圈`, n: t >= T.stop - 0.6 ? n : n - 1, total: 7, icon: 'horn' };
    },
    note: t => t > T.rahab + 0.8 ? '喇合的家在城牆上（書 2:15）。《雷氏研讀本》認為，她家那一段城牆沒有倒。' : '',
    enter() {
      hideDebris(); hideProps(); rahab.cord.position.z = 0.19;
      planEntry(where(T, T.stop));
      standWalls();
    },
    leave() {
      hideDebris();
      pose({ none: true });
      standWalls();
    },
    paint(t, real) {
      stateAt(T, t, real);
    },
  };
}

function stateAt(T, t, real) {
  const v = T.speed(t), walking = t < T.stop;
  pose({ track: manyLaps, dist: where(T, t), phase: T.phase(t), gait: walking ? Math.min(1, v / 1.0) : 0, stood: 99, turn: t < T.turn ? 0 : Math.min(1, (t - T.turn) / 1.3), shout: ss(T.cry, T.cry + 0.35, t) * (1 - ss(T.fallEnd - 0.6, T.fallEnd + 0.4, t)), run: t - T.run, blow: hornsAt(T, t), t: real });
  fallWalls(T, t);
  debrisAt(T, t);
}
