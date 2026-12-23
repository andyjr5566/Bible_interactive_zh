// 七幕共用的服裝清單、常用鏡位和小工具。時間寫成 0～1（這一段的幾成）或 '@第幾句+幾秒'，time.js 會換成秒。座標是公尺。
// 院子裡：+x 是東（院門），-x 是西（會幕裡面），+z 是南。人面向東時，右手在南邊。
export const P = ['trousers', 'tunic', 'sash', 'cap'];
export const H = ['trousers', 'check', 'sash', 'robe', 'bells', 'ephod', 'band', 'breast', 'crown', 'plate'];
export const Y = ['trousers', 'tunic', 'ysash', 'crown'];
export const upTo = (list, last) => list.slice(0, list.indexOf(last) + 1);
export const SONS = ['拿答', '亞比戶', '以利亞撒', '以他瑪'];
export const MOSES = { wear: ['tunic'], tint: '#6d5640', skin: true, old: true };
export const AARON = { skin: true, old: true };
export const OWN = '#a08a6c';   // 還沒穿聖衣以前自己的衣服
export const f = (s, a, b) => s.span(a * s.D, b * s.D);
export const l = (s, a, b) => s.lin(a * s.D, b * s.D);
export const mix = (a, b, k) => a + (b - a) * k;
export const on = (s, i, d, len) => s.span(s.say(i, d), s.say(i, d) + len);   // 第 i 句開始後 d 秒起，做 len 秒
export const STONES = Array.from({ length: 12 }, (_, i) => [.06 - .06 * (i % 3), 1.384 - .047 * Math.floor(i / 3), .17]);
// 長一點的路：起步和到達照平常的速度，中間快。
export const stride = (s, a, b) => { const x = l(s, a, b); return x * x * x * (x * (6 * x - 15) + 10); };
export const ease = (t) => t * t * (3 - 2 * t);
// 站在 [x,z]、面向 face 的人，身前某個位置（右手邊是 -x）換成場景裡的座標；turned 只轉方向
export const turned = (face, [x, y, z]) => { const a = face * Math.PI / 180; return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]; };
export const place = ([x, z], face, p) => { const q = turned(face, p); return [x + q[0], q[1], z + q[2]]; };
export const at = (v, x, z = 0) => ({ ...v, x: (v.x ?? 0) + x, z: (v.z ?? 0) + z });

// 木頭衣架上的近景（和衣櫃同一套尺寸）
export const W = {
  whole: { y: .95, h: 2.1, w: 1.1, yaw: -16, pitch: 4 }, trousers: { y: .80, h: 1.1, w: .8, yaw: -20, pitch: 4 },
  sash: { y: 1.02, h: .72, w: .7, yaw: -12, pitch: 3 }, head: { y: 1.67, h: .58, w: .56, yaw: -24, pitch: 6 },
  collar: { y: 1.46, z: .06, h: .34, w: .4, yaw: -12, pitch: 16 }, bells: { y: .15, z: .2, h: .12, w: .21, yaw: -5, pitch: 6 },
  check: { y: 1.24, z: .12, h: .34, w: .4, yaw: -22, pitch: 2 }, band: { y: 1.12, h: .62, w: .66, yaw: -14, pitch: 4 },
  shoulder: { x: .17, y: 1.5, h: .2, w: .24, yaw: 16, pitch: 46 }, shoulders: { y: 1.46, h: .5, w: .62, yaw: 0, pitch: 34 },
  breast: { y: 1.33, z: .1, h: .4, w: .46, yaw: -10, pitch: 3 }, urim: { y: 1.36, z: .1, h: .3, w: .34, yaw: -8, pitch: 40 },
  plate: { y: 1.7, h: .4, w: .42, yaw: -8, pitch: 3 },
};
export const TABLE = { x: 0, y: .82, z: .1 };
export const LOOM = [2.2, -.55], DUMMY = [3.5, -.35];
export const DOOR = -4.4;   // 會幕門口，禮儀在這裡行
export const bells = (D, from, to, gap = .92) => Array.from({ length: Math.max(1, Math.floor((to - from) * D / gap)) }, (_, i) => i).flatMap((i) => [0, .05, .11].map((d) => [from * D + i * gap + d, 'bell', { gain: .2, rate: 1.5 + ((i * 7 + d * 90) % 6) / 10, pan: ((i * 3) % 5) / 10 - .2 }]));
export const ring = (at) => [0, .07, .16, .3].map((d, i) => [at + d, 'bell', { gain: .26 - i * .04, rate: 1.55 + i * .13 }]);
export const five = (s, son, aaron, more = {}) => {   // 亞倫在前，四個兒子在後面排開
  s.put('aaron', { ...AARON, at: [DOOR, 0], face: 90, ...aaron });
  SONS.forEach((name, i) => s.put(`son${i}`, { skin: true, at: [DOOR - 1, (i - 1.5) * 1.15], face: 90, ...son, ...more[i] }));
};
// 工坊裡的雜物
export function table(s) { s.prop('cloth', { at: [.5, .803, 0], rot: [0, 10, 0] }); ['#27367f', '#5b2a6b', '#8e2020', '#e6dcc3'].forEach((color, i) => s.prop(`hank#${i}`, { at: [-1.8 + i * .28, 1.07, -.7], color, scale: [1.5, 1, 2.4] })); s.prop('goldstrips', { at: [-.2, .802, .1], p: 1 }); s.prop('loom', { at: [LOOM[0], 0, LOOM[1]], p: .3 }); }
// 站在 p0（[x,z]）、面向 face 的人：my.at 把「身前的位置」換成場景座標，my.dir 換方向。人自己的右手邊是 -x、前面是 +z。
export const body = (p0, face) => ({ at: (p) => place(p0, face, p), dir: (d) => turned(face, d) });
