// 每一段都用得到的小工具：排時間、走路、拿東西。
import * as T from 'three';
import { ease, clamp, V } from './rig.js';
export { V, clamp, ease };
export const lin = (a, b, t) => clamp((t - a) / (b - a)), sp = (a, b, t) => ease(lin(a, b, t)), mix = (a, b, k) => a + (b - a) * k, H = Math.PI / 2;
/** 一段時間裡慢慢出現、再慢慢收掉 */
export const during = (a, b, t, i = .6, o = .6) => sp(a, a + i, t) * (1 - sp(b - o, b, t));
/** 手握著東西的程度：東西在 from–to 之間移動，手要先到、最後才放（不然東西會自己飛起來） */
export const held = (from, to, t, i = .55, o = .5) => sp(from - i, from, t) * (1 - sp(to, to + o, t));
/** 說話時輕輕點頭 */
export const nods = (t, c) => c && t > c[0] && t < c[1] ? Math.sin((t - c[0]) * 5.2) * Math.sin((t - c[0]) / (c[1] - c[0]) * Math.PI) : 0;

/** 排時間：say(台詞, 後面停多久)、wait(秒, 名字)、stop(名字) 停下來等讀者 */
export function cues(D, start = .8) {
  let t = start; const S = {}, stops = [];
  return { S, stops, get t() { return t; }, say(id, gap = .7) { if (!(id in D)) throw new Error('沒有這句台詞 ' + id); S[id] = [t, t + D[id]]; t += D[id] + gap; return S[id]; }, wait(d, id) { const a = t; t += d; if (id) S[id] = [a, t]; return [a, t]; }, stop(o) { if (o.g in S) throw new Error('停下來時會自己唸這句，前面不要再 say：' + o.g); S[o.id] = [t, t]; stops.push({ ...o, at: t }); t += .05; return t; } };
}

/** 一條路：pts 是 [x, z]，轉彎會走成圓弧 */
export function route(...pts) {
  const c = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), L = c.getLength(); c.arcLengthDivisions = 240; c.updateArcLengths();
  return { L, at(d) { const u = clamp(d / L), p = c.getPointAt(u), q = c.getTangentAt(clamp(u, .002, .998)); const e = d < 0 ? d : d > L ? d - L : 0; return [p.x + q.x * e, p.z + q.z * e, Math.atan2(q.x, q.z)]; } };
}
const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
/** 走到路上的第幾公尺：起步、停下來都放慢。回傳 [公尺, 步伐大小] */
export function pace(L, a, b, t, soft = .9) { const T0 = b - a, v = L / (T0 - soft), x = clamp(t - a, 0, T0); const s = x < soft ? v * x * x / (2 * soft) : x > T0 - soft ? L - v * (T0 - x) ** 2 / (2 * soft) : v * (x - soft / 2); return [s, clamp(Math.min(x, T0 - x) / soft * 1.6) * (t > a && t < b ? 1 : 0)]; }
/** 讓木偶沿路走。lag：跟在後面幾公尺；from／to：起點、終點要面向哪裡 */
export function stroll(p, r, a, b, t, { from, to, stride = .56, lag = 0, turn = .8 } = {}) {
  const [d, amt] = pace(r.L, a, b, t), [x, z, y] = r.at(d - lag); p.x = x; p.z = z; let yaw = y, k = 0;
  if (from != null) { k = 1 - sp(a - turn * .6, a + turn * .7, t); yaw = mix(yaw, near(yaw, from), k); }
  if (to != null) { const e = sp(b - turn * .7, b + turn * .8, t); yaw = mix(yaw, near(yaw, to), e); k = Math.max(k, e); }
  p.yaw = yaw; const tw = Math.sin(k * Math.PI) * .32, m = Math.max(amt, tw); p.walk = m > .004 ? { phase: d / stride + k, stride, amt: m } : null; return d;
}
/** 牛沿路走 */
export function graze(bull, r, a, b, t, { from, to, lag = 0, turn = 1.2 } = {}) {
  const [d, amt] = pace(r.L, a, b, t, 1.1), [x, z, y] = r.at(d - lag); let yaw = y; if (from != null) yaw = mix(yaw, near(yaw, from), 1 - sp(a - .3, a + turn, t)); if (to != null) yaw = mix(yaw, near(yaw, to), sp(b - turn, b + .2, t));
  bull.put(x, z, yaw); bull.walk = amt; bull.dist = d; return d;
}
/** 看向某一點：回傳 look 用的 [左右, 上下] */
export function gaze(pup, pt, max = 1.05) { const h = pup.rest.head.y + .12, dx = pt.x - pup.p.x, dz = pt.z - pup.p.z, y = near(0, Math.atan2(dx, dz) - pup.p.yaw); return [clamp(y, -max, max), clamp(-Math.atan2(pt.y - h - pup.p.y, Math.hypot(dx, dz)), -.6, .75)]; }
/** 兩隻手一起捧著東西。at 是木偶身體前面的位置 [左右, 高, 前]，w 是東西的半寬；東西擺在 prop */
export function carry(pup, prop, at, { w = .17, mixK = 1, palm = 'side', tilt = 0, dy = 0 } = {}) {
  const c = V(...at); for (const [n, s] of [['L', 1], ['R', -1]]) { pup.p.hands[n] = { at: pup.toWorld(V(at[0] + s * w, at[1], at[2] - .05)), f: pup.vec(V(-s * .25, palm === 'under' ? .05 : .1, 1)), n: palm === 'under' ? pup.vec(V(-s * .2, 1, 0)) : pup.vec(V(-s, .35, .1)), pole: pup.vec(V(s * .8, -.6, -.6)), mix: mixK }; pup.p.curl[n] = palm === 'under' ? .18 : .42; }
  if (prop) { prop.visible = true; prop.position.copy(pup.toWorld(c)); prop.position.y += dy; prop.rotation.set(tilt, pup.p.yaw, 0, 'YXZ'); }
}
/** 一隻手伸到某個世界座標 */
export function reach(pup, n, at, { f = [0, -.3, 1], n: nn, pole, mixK = 1, curl = .3 } = {}) { const s = n === 'L' ? 1 : -1; pup.p.hands[n] = { at: at.clone(), f: pup.vec(V(...f)), n: pup.vec(V(...(nn ?? [-s * .4, -1, 0]))), pole: pup.vec(V(...(pole ?? [s * .8, -.4, -.6]))), mix: mixK }; pup.p.curl[n] = curl; }
/** 把東西放進手裡（要在木偶擺好姿勢以後，也就是 late 裡用）。rot 是東西自己的轉法 */
export function grip(pup, n, prop, off = [0, -.07, .02], rot = [0, 0, 0]) { prop.visible = true; const b = pup.b['hand' + n]; prop.position.copy(b.localToWorld(V(...off))); prop.quaternion.copy(b.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromEuler(new T.Euler(...rot))); }
/** 亂數，但每次都一樣 */
export const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** 鏡頭：這一段的 shots 裡挑現在這一個，橫的直的各有構圖。點是 [相機, 看哪裡, 視角] */
export function camera(list, t, len, cam, aspect, W, view) {
  const i = Math.max(0, list.findIndex((q, j) => t >= q.t[0] && (t < q.t[1] || j === list.length - 1))), s = list[i], tall = aspect < .8, v = tall && s.tall ? s.tall : s, a = Math.max(s.t[0], 0), b = Math.min(s.t[1], s.end ?? len), kk = s.lin ? lin(a, b, t) : sp(a, b, t), L = (n) => V(...v.from[n]).lerp(V(...(v.to ?? v.from)[n]), kk);
  const pos = L(0), look = L(1); let fov = mix(v.from[2], (v.to ?? v.from)[2], kk); if (tall && !s.tall) fov *= 1.38; else if (aspect < 1.5 && !tall) fov *= 1.12; if (aspect > 2) fov *= .92;
  if (view?.k > 0) { const e = ease(view.k), q = tall && view.tall ? view.tall : view.at; pos.lerp(V(...q[0]), e); look.lerp(V(...q[1]), e); fov = mix(fov, q[2] * (tall && !view.tall ? 1.3 : 1), e); }
  cam.position.copy(pos); cam.fov = fov; cam.aspect = aspect; cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const f = view?.k > .5 ? look : s.focus == null ? look : typeof s.focus === 'function' ? s.focus() : s.focus === 'top' ? W.bull.top() : Array.isArray(s.focus) ? V(...s.focus) : W[s.focus].at('head');
  return { shot: i, focus: Math.max(.4, f.clone().sub(cam.position).dot(cam.getWorldDirection(V()))), ap: s.ap ?? 1, shade: s.shade };
}
