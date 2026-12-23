// 手臂的算法：手肘自己找最自然的位置，手腕和前臂不會轉過頭。
// 手掌（或捏東西的指尖）要碰到哪裡由那一段決定；做不到的角度就改用最接近、人做得到的。
import * as T from 'three';
const RAD = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
/** 人的活動範圍（度）：手腕往手心彎、往手背翹、往拇指側、往小指側、前臂翻轉、手肘彎 */
export const LIMIT = { curl: 62, back: 58, thumb: 18, little: 28, turn: 90, elbow: 142 };
const N = 40, COS = Array.from({ length: N }, (_, i) => Math.cos(i / N * Math.PI * 2)), SIN = Array.from({ length: N }, (_, i) => Math.sin(i / N * Math.PI * 2));
/** 靠近極限時慢慢停下來，不會突然卡住 */
const soft = (x, m) => { const k = .72 * m, a = Math.abs(x); return a <= k ? x : Math.sign(x) * (k + (m - k) * Math.tanh((a - k) / (m - k))); };
const basis = (x0, y0) => { const x = x0.clone().normalize(), z = x.clone().cross(y0).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z)); };

export function armFrame(s, arm) {
  const d = V(s * Math.sin(arm), -Math.cos(arm), 0), out = V(0, 0, 1).cross(d).multiplyScalar(s); if (out.x * s < 0) out.negate();
  const palm = out.clone().negate(); return { s, d, palm, curl: d.clone().cross(palm).normalize(), dev: d.clone().cross(V(0, 0, 1)).normalize(), upInv: basis(d, V(0, 0, 1)).invert(), handInv: basis(d, palm).invert() };
}
/** 手相對前臂的轉動，拆成 [翻轉, 往手心, 往拇指]（弧度） */
export function wrist(q, F, out = []) {
  let w = q.w, x = q.x, y = q.y, z = q.z; if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
  const p = x * F.d.x + y * F.d.y + z * F.d.z, tw = 2 * Math.atan2(p, w), t = Q().setFromAxisAngle(F.d, tw), sw = Q().set(x, y, z, w).multiply(t.invert()); if (sw.w < 0) sw.set(-sw.x, -sw.y, -sw.z, -sw.w);
  const m = Math.hypot(sw.x, sw.y, sw.z), k = m > 1e-6 ? 2 * Math.atan2(m, sw.w) / m : 2, r = V(sw.x, sw.y, sw.z).multiplyScalar(k);
  out[0] = tw > Math.PI ? tw - 2 * Math.PI : tw; out[1] = r.dot(F.curl); out[2] = r.dot(F.dev); return out;
}
const limitWrist = (a, F) => { const t = soft(a[0], LIMIT.turn * RAD), c = soft(a[1], (a[1] > 0 ? LIMIT.curl : LIMIT.back) * RAD), v = soft(a[2], (a[2] > 0 ? LIMIT.thumb : LIMIT.little) * RAD), r = F.curl.clone().multiplyScalar(c).addScaledVector(F.dev, v), l = r.length(); return Q().setFromAxisAngle(l > 1e-6 ? r.multiplyScalar(1 / l) : F.curl, l).multiply(Q().setFromAxisAngle(F.d, t)); };

/**
 * @param S 肩膀 @param want { at 手腕, f 指尖方向, n 手心方向, pole 手肘大概往哪 } @param chest 上身的轉動
 * @param grab 手上碰東西的那一點（手自己的座標） @returns 上臂、前臂、手的世界轉動，和 miss（那一點差了多少）
 */
export function solveArm(S, want, chest, l1, l2, F, grab) {
  const Rd = basis(want.f, want.n).multiply(F.handInv), goal = want.at.clone().add(grab.clone().applyQuaternion(Rd)), W = want.at.clone(), inv = chest.clone().invert(), s = F.s, hint = want.pole.clone().normalize();
  const down = V(s * .30, -.86, -.42).normalize().applyQuaternion(chest), side = V(s, 0, 0).applyQuaternion(chest), a = [];
  const near = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(LIMIT.elbow * RAD)), far = (l1 + l2) * .995; let up, fore, hand, w = W;
  for (let it = 0; it < 5; it++) {
    const D = W.clone().sub(S), raw = D.length(), L = Math.max(near, Math.min(far, raw)); D.divideScalar(raw || 1); w = S.clone().addScaledVector(D, L);
    const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), h = Math.sqrt(Math.max(0, 1 - c * c)), X = down.clone().addScaledVector(D, -down.dot(D)); if (X.lengthSq() < 1e-5) X.copy(side).addScaledVector(D, -side.dot(D)); X.normalize(); const Y = D.clone().cross(X), sum = V(), cost = []; let best = 1e9;
    for (let i = 0; i < N; i++) {
      const P = X.clone().multiplyScalar(COS[i]).addScaledVector(Y, SIN[i]), u = D.clone().multiplyScalar(c).addScaledVector(P, h), f = w.clone().sub(S).addScaledVector(u, -l1).normalize(), qf = basis(f, P.clone().negate()).multiply(F.upInv);
      wrist(qf.invert().multiply(Rd), F, a); const e = u.clone().applyQuaternion(inv);
      const over = (x, m) => { const k = Math.abs(x) / (m * RAD); return k * k * .55 + Math.max(0, k - .75) ** 2 * 9; };
      let q = over(a[0], LIMIT.turn + 14) * .6 + over(a[1], a[1] > 0 ? LIMIT.curl : LIMIT.back) + over(a[2], a[2] > 0 ? LIMIT.thumb + 6 : LIMIT.little + 4);
      q += Math.max(0, .02 - e.x * s) ** 2 * 26 + Math.max(0, e.y + .45) ** 2 * 9 + Math.max(0, e.x * s - .45) ** 2 * 8 + Math.max(0, -.62 - e.z) ** 2 * 30 + (1 - P.dot(down)) * .55 * h + (1 - P.dot(hint)) * .30 * h;
      cost.push([q, P]); if (q < best) best = q;
    }
    for (const [q, P] of cost) sum.addScaledVector(P, Math.exp(-(q - best) / .10)); const P = sum.addScaledVector(D, -sum.dot(D)).normalize();
    const u = D.clone().multiplyScalar(c).addScaledVector(P, h), f = w.clone().sub(S).addScaledVector(u, -l1).normalize(), back = P.clone().negate();
    up = basis(u, back).multiply(F.upInv); fore = basis(f, back).multiply(F.upInv); wrist(fore.clone().invert().multiply(Rd), F, a); hand = fore.clone().multiply(limitWrist(a, F));
    const miss = goal.clone().sub(w).sub(grab.clone().applyQuaternion(hand)); if (it === 4 || miss.length() < .0008) return { up, fore, hand, miss: miss.negate() }; W.copy(w).add(miss);
  }
}
