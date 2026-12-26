// 取景：see 是一定要看得到的範圍。先讓它剛好放進沒被文字和按鈕蓋住的地方（safe），再確保畫蓋滿該蓋的地方（frame）。
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);
export const step = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

/** 回傳畫在螢幕上的位置（像素）{ x, y, w, h } */
export function solve(see, aspect, frame, safe, { zoom = 1, limit = 3.2, align = .5, words = false, free = false } = {}) {
  const cover = Math.max(frame.w, frame.h * aspect);
  const fit = Math.min(safe.w / (see[2] - see[0]), safe.h * aspect / (see[3] - see[1]));
  const w = clamp(fit, cover, cover * limit) * zoom, h = w / aspect;
  const wide = w * (see[2] - see[0]);
  // 旁邊有大字而範圍又放不下時，保住左邊（人都在左邊）
  const x = words && wide > safe.w ? safe.x - w * see[0] : safe.x + safe.w / 2 - w * (see[0] + see[2]) / 2;
  const room = safe.h - h * (see[3] - see[1]);
  const y = safe.y + (room > 0 ? room * align : room * .12) - h * see[1];
  return { x: clamp(x, frame.x + frame.w - w, frame.x), y: clamp(y, frame.y + frame.h - h, frame.y + (free ? safe.y : 0)), w, h };
}

/** 兩個取景之間：大小用比例走，中心照畫面走，看起來才像鏡頭在動 */
export function between(a, b, t) {
  const w = Math.exp(mix(Math.log(a.w), Math.log(b.w), t));
  const k = Math.abs(b.w - a.w) < 1 ? t : (w - a.w) / (b.w - a.w);
  const h = w * a.h / a.w;
  return { w, h, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) };
}
