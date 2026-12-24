export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
const deg = Math.PI / 180;
export function shotAt(act, t) {
  let cur = null;
  for (const [t0, d, name] of act.plan) { if (t < t0) break; const s = act.shots[name](t); if (!cur) { cur = s; continue; } const k = ss(t0, t0 + d, t); const m = {}; for (const key in s) m[key] = lerp(cur[key], s[key], k); m.lift = lerp(cur.lift || 0, s.lift || 0, k); cur = m; }
  return cur;
}
const drag = { az: 0, pitch: 0 }; export { drag };
export function placeCamera(act, t, ctx, shake = 0) {
  const s = shotAt(act, t), f = ctx.frame, ty = Math.tan(f.fovY * deg / 2), tall = f.aspect < 1;
  const w = tall ? s.w * 0.9 : s.w, dist = Math.max(w / 2 / (ty * f.aspect), s.h / 2 / ty / (tall ? 1.6 : 1)), az = s.az + drag.az, pit = Math.min(70, Math.max(20, (tall ? Math.min(56, s.pitch + 7) : s.pitch) + drag.pitch)) * deg;
  ctx.target.set(s.x, s.y, s.z);
  const up = ((s.lift || 0) * (tall ? 0.5 : 1) + (tall ? 0.03 : 0)) * ty * dist, sp = Math.sin(pit);
  ctx.target.x += Math.sin(az) * sp * up; ctx.target.y -= Math.cos(pit) * up; ctx.target.z += Math.cos(az) * sp * up;
  ctx.camera.position.set(ctx.target.x + Math.sin(az) * Math.cos(pit) * dist + shake * Math.sin(t * 83), ctx.target.y + Math.sin(pit) * dist + shake * Math.sin(t * 71 + 1), ctx.target.z + Math.cos(az) * Math.cos(pit) * dist);
  ctx.camera.lookAt(ctx.target); ctx.camera.updateMatrixWorld();          // 名牌要用這一格的鏡頭算位置
  if (ctx.shadowAt.distanceTo(ctx.target) > 2.5) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
  ctx.setFocus(s.x, s.y, s.z);
  return dist;
}
