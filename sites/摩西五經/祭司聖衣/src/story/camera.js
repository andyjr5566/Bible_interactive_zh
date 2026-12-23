import { cameraPose } from '../three/orbit.js';
import { clamp, ease } from '../three/kit.js';
import { WHOLE } from '../three/views.js';

const lerp = (a, b, p) => a + (b - a) * p;
const angle = (a, b, p) => a + (((b - a + 180) % 360 + 360) % 360 - 180) * p;

export function mixPose(a, b, p) {
  return {
    x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p),
    yaw: angle(a.yaw, b.yaw, p), pitch: lerp(a.pitch, b.pitch, p),
    distance: Math.exp(lerp(Math.log(a.distance), Math.log(b.distance), p)),
  };
}

export function shotPose(shot, t, D, h, width, height, edges) {
  // pw、pyaw：直拿手機用的寬度和方向，室內鏡頭才不會退到牆外
  const pose = view => {
    const v = { ...WHOLE, ...view };
    if (width < height) { v.w = v.pw ?? v.w; v.yaw = v.pyaw ?? v.yaw; }
    return cameraPose(v, width, height, edges);
  };
  if (typeof shot === 'function') return pose(shot(t, D, h));
  if (!Array.isArray(shot) || !shot.length) return pose(Array.isArray(shot) ? undefined : shot);
  let i = 0;
  while (i + 1 < shot.length && t >= shot[i + 1][0]) i++;
  const [at, view] = shot[i], next = shot[i + 1], a = pose(view);
  if (!next || next[2] === 'cut') return a;
  return mixPose(a, pose(next[1]), ease((t - at) / (next[0] - at)));
}

export function darkJoin(a, b, end, start) {
  if (!a || !b) return false;
  return a.set !== b.set || !!a.clip !== !!b.clip ||
    Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z) > 2;
}

export function joinFrame({ t, D, pose, before, darkBefore, darkAfter }) {
  const dim = Math.max(darkBefore ? 1 - ease(t / .45) : 0,
    darkAfter ? 1 - ease((D - t) / .45) : 0);
  return {
    pose: before && !darkBefore ? mixPose(before, pose, ease(clamp(t / .8))) : pose,
    dim,
  };
}
