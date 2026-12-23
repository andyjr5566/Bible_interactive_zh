import * as T from 'three';
import { clamp, ease } from './kit.js';

const RAD = Math.PI / 180;
const lerp = T.MathUtils.lerp;

export function cameraPose(view, width, height, edges = {}) {
  const { left = 0, top = 0, right = 0, bottom = 0 } = edges;
  const w = Math.max(1, width - left - right), h = Math.max(1, height - top - bottom);
  return { x: view.x ?? 0, y: view.y, z: view.z ?? 0, yaw: view.yaw, pitch: view.pitch,
    distance: Math.max(view.h * height / h, view.w * height / w) / (2 * Math.tan(13 * RAD)) };
}

export function positionCamera(camera, pose, yaw = 0, pitch = 0, zoom = 1) {
  const a = (pose.yaw + yaw) * RAD, b = clamp(pose.pitch + pitch, -25, 70) * RAD;
  const d = pose.distance / zoom;
  camera.position.set(pose.x + d * Math.cos(b) * Math.sin(a), pose.y + d * Math.sin(b), pose.z + d * Math.cos(b) * Math.cos(a));
  camera.lookAt(pose.x, pose.y, pose.z);
}

export function createOrbit(canvas, camera, wake, released) {
  let pose, from, target, start = 0, last = 0;
  let yaw = 0, pitch = 0, zoom = 1, vx = 0, vy = 0, movedAt = 0;
  let dragging = false;
  const points = new Map();
  const previousTouchAction = canvas.style.touchAction;
  canvas.style.touchAction = 'none';

  function move(next, reset = false) {
    if (reset) {
      if (pose) pose = { ...pose, yaw: pose.yaw + yaw, pitch: clamp(pose.pitch + pitch, -25, 70), distance: pose.distance / zoom };
      yaw = pitch = vx = vy = 0;
      zoom = 1;
    }
    if (target && !reset && Object.keys(next).every(k => k === 'yaw' ? (next[k] - target[k]) % 360 === 0 : next[k] === target[k])) return;
    from = { ...(pose ?? next) };
    next = { ...next, yaw: from.yaw + T.MathUtils.euclideanModulo(next.yaw - from.yaw + 180, 360) - 180 };
    target = next;
    // 初次開啟直接停在定位；後續換件才有鏡頭移動。
    if (!pose) pose = next;
    start = performance.now();
    wake();
  }

  function update(now) {
    if (!target) return false;
    const t = ease((now - start) / 900);
    pose = Object.fromEntries(Object.keys(target).map(k => [k, lerp(from[k], target[k], t)]));
    const dt = Math.min(32, Math.max(0, now - (last || now)));
    last = now;
    if (!dragging) {
      yaw += vx * dt;
      pitch += vy * dt;
      const decay = Math.exp(-dt / 110);
      vx *= decay; vy *= decay;
      if (Math.hypot(vx, vy) < .008) vx = vy = 0;
    }
    pitch = clamp(pitch, -25 - pose.pitch, 70 - pose.pitch);
    positionCamera(camera, pose, yaw, pitch, zoom);
    return t < 1 || vx !== 0 || vy !== 0;
  }

  const point = e => new T.Vector2(e.clientX, e.clientY);
  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, point(e));
    dragging = true;
    vx = vy = 0;
    movedAt = performance.now();
    wake();
  }
  function drag(e) {
    const old = points.get(e.pointerId);
    if (!old) return;
    const p = point(e), now = performance.now();
    if (points.size === 1) {
      const dx = (old.x - p.x) * .35, dy = (p.y - old.y) * .3;
      const dt = Math.max(8, now - movedAt);
      yaw += dx; pitch += dy;
      vx = clamp(dx / dt, -.45, .45); vy = clamp(dy / dt, -.3, .3);
    } else if (points.size === 2) {
      const other = [...points.entries()].find(([id]) => id !== e.pointerId)[1];
      zoom = clamp(zoom * p.distanceTo(other) / Math.max(1, old.distanceTo(other)), .6, 4);
      vx = vy = 0;
    }
    points.set(e.pointerId, p);
    movedAt = now;
    wake();
  }
  function up(e) {
    if (!points.delete(e.pointerId)) return;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (points.size) { vx = vy = 0; return; }
    dragging = false;
    if (e.type !== 'pointerup' || performance.now() - movedAt > 100) vx = vy = 0;
    released(Math.hypot(vx, vy));
    wake();
  }
  function wheel(e) {
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(-e.deltaY * (e.deltaMode === 1 ? .04 : .0015)), .6, 4);
    wake();
  }
  const listeners = { pointerdown: down, pointermove: drag, pointerup: up, pointercancel: up, lostpointercapture: up, wheel };
  for (const [name, fn] of Object.entries(listeners)) canvas.addEventListener(name, fn, { passive: false });

  return { move, update, yaw: () => ((pose?.yaw ?? 0) + yaw) * RAD, dispose() {
    for (const [name, fn] of Object.entries(listeners)) canvas.removeEventListener(name, fn);
    for (const id of points.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.touchAction = previousTouchAction;
    points.clear();
  } };
}
