// 走的路：把幾個點連成順的曲線，照走了多遠給位置和方向。off 正的在右手邊（和繞城的路一樣，右手邊是外側）
export function smoothPath(pts, gap = 0.2) {
  const P = [], n = pts.length, at = (i) => pts[Math.min(n - 1, Math.max(0, i))];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / gap));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; P.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  P.push(at(n - 1));
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = S[S.length - 1];
  const seg = (s) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return lo; };
  const pos = (s) => { s = Math.min(L, Math.max(0, s)); const i = seg(s), k = (s - S[i]) / (S[i + 1] - S[i] || 1); return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; };
  return { L, at(s, off = 0) { const [x, z] = pos(s), a = pos(s - 0.35), b = pos(s + 0.35), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l; return { x: x - fz * off, z: z + fx * off, nx: -fz, nz: fx, yaw: Math.atan2(fx, fz) }; } };
}
/** 走一段：t0 起步，v 是平常速度，起步和停下各 0.5 秒。回傳 { d 走了多遠, g 走動程度 0..1, end 幾秒到 } */
export function stride(L, t0, v) {
  const a = 0.5, T = L / v + a;
  return { end: t0 + T, at(t) { const u = t - t0; if (u <= 0) return { d: 0, g: 0 }; if (u >= T) return { d: L, g: 0 }; const d = u < a ? v * u * u / (2 * a) : u > T - a ? L - v * (T - u) ** 2 / (2 * a) : v * (u - a / 2); return { d, g: Math.min(1, u / 0.3, (T - u) / 0.3) }; } };
}
