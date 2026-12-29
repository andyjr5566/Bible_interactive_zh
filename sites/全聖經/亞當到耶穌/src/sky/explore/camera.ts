import { WORLD, facingSky, fovFor, isTall } from '../world';

export interface Point { x: number; y: number }
export interface View extends Point { scale: number }
export interface Area {
  width: number; height: number;
  left: number; right: number; top: number; bottom: number;
}

const limit = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const center = (a: Area) => ({ x: (a.left + a.right) / 2, y: (a.top + a.bottom) / 2 });
const width = WORLD.right - WORLD.left;
const height = WORLD.bottom - WORLD.top;

export function clamp(view: View, a: Area): View {
  const minimum = Math.min((a.bottom - a.top) / height, (a.right - a.left) / width);
  return {
    x: limit(view.x, WORLD.left, WORLD.right),
    y: limit(view.y, WORLD.top, WORLD.bottom),
    scale: limit(view.scale, minimum, 16),
  };
}

export function zoom(view: View, a: Area, factor: number, from = center(a), to = from) {
  const c = center(a);
  const { scale } = clamp({ ...view, scale: view.scale * factor }, a);
  return clamp({
    x: view.x + (from.x - c.x) / view.scale - (to.x - c.x) / scale,
    y: view.y + (from.y - c.y) / view.scale - (to.y - c.y) / scale,
    scale,
  }, a);
}

export function frame(points: Point[], a: Area, maxScale = 16): View {
  if (!points.length) return overview(a);
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const p of points) {
    left = Math.min(left, p.x);
    top = Math.min(top, p.y);
    right = Math.max(right, p.x);
    bottom = Math.max(bottom, p.y);
  }
  const scale = Math.min(maxScale, Math.max(1, a.right - a.left - 100) / (right - left),
    Math.max(1, a.bottom - a.top - 100) / (bottom - top));
  return clamp({ x: (left + right) / 2, y: (top + bottom) / 2, scale }, a);
}

export function overview(a: Area) {
  return clamp({ x: (WORLD.left + WORLD.right) / 2, y: (WORLD.top + WORLD.bottom) / 2, scale: 0 }, a);
}

/** 剛打開時的樣子。手機直拿放不下整片，先看右半邊：亞當、大衛、耶穌都在；橫拿先看天上 */
export function opening(a: Area): View {
  if (!isTall(a.width / a.height)) {
    return a.height < 500 ? clamp({ x: 960, y: 450, scale: (a.bottom - a.top) / 900 }, a) : overview(a);
  }
  const scale = (a.bottom - a.top) / height;
  return clamp({ x: 1810 - (a.right - a.left) / 2 / scale, y: (WORLD.top + WORLD.bottom) / 2, scale }, a);
}

export function pose(view: View, a: Area) {
  const c = center(a);
  const fov = fovFor(a.width / a.height);
  const distance = a.height / (2 * Math.tan(fov * Math.PI / 360) * view.scale);
  const { position, rotation } = facingSky(view.x + (a.width / 2 - c.x) / view.scale,
    view.y + (a.height / 2 - c.y) / view.scale, distance);
  return { position: position.toArray(), quaternion: rotation.toArray(), fov };
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const motion = () => document.documentElement.dataset.motion !== 'off';

export function createCamera(canvas: HTMLCanvasElement, tap: (p: Point, touch: boolean) => void,
  hover: (p: Point | null) => void) {
  let area: Area = { width: 1, height: 1, left: 0, top: 0, right: 1, bottom: 1 };
  let view = overview(area);
  let flight: { start: View; end: View; elapsed: number; seconds: number; pull: number } | undefined;
  let vx = 0, vy = 0, time = 0;
  const pointers = new Map<number, Point>();
  let origin: Point | null = null;
  let lastTap: Point | null = null;
  let tappedAt = 0;

  function stop() {
    flight = undefined;
    vx = vy = 0;
  }

  function fly(target: View, seconds = .85) {
    stop();
    const end = clamp(target, area);
    if (!motion() || !seconds) {
      view = end;
      return;
    }
    const trip = distance(view, end) * Math.min(view.scale, end.scale) / area.height;
    flight = { start: view, end, elapsed: 0, seconds, pull: Math.min(.85, Math.max(0, trip - .4) * .35) };
  }

  function tick(dt: number) {
    if (flight) {
      const { start, end, seconds, pull } = flight;
      const t = motion() ? Math.min(1, (flight.elapsed += dt) / seconds) : 1;
      const f = t * t * (3 - 2 * t);
      view = clamp({
        x: start.x + (end.x - start.x) * f,
        y: start.y + (end.y - start.y) * f,
        scale: start.scale * Math.exp(Math.log(end.scale / start.scale) * f - pull * 4 * f * (1 - f)),
      }, area);
      if (t === 1) stop();
    } else if (!pointers.size && (vx || vy)) {
      const decay = Math.exp(-dt * 9);
      view = zoom(view, area, 1, { x: 0, y: 0 }, { x: vx * dt, y: vy * dt });
      vx *= decay;
      vy *= decay;
      if (!motion() || Math.abs(vx) + Math.abs(vy) < 2) stop();
    }
  }

  const point = (event: PointerEvent | WheelEvent) => ({ x: event.clientX, y: event.clientY });
  const active = () => canvas.tabIndex === 0;
  canvas.addEventListener('pointerdown', event => {
    if (!active() || event.button !== 0 || pointers.size >= 2) return;
    stop();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    const p = point(event);
    pointers.set(event.pointerId, p);
    origin = pointers.size === 1 ? p : null;
    time = event.timeStamp;
    hover(null);
  });
  canvas.addEventListener('pointermove', event => {
    if (!active()) return;
    const p = point(event);
    const prev = pointers.get(event.pointerId);
    if (!prev) {
      if (!pointers.size && event.pointerType === 'mouse') hover(p);
      return;
    }
    pointers.set(event.pointerId, p);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(q => q !== p)!;
      view = zoom(view, area, Math.max(1, distance(p, other)) / Math.max(1, distance(prev, other)),
        midpoint(prev, other), midpoint(p, other));
      return;
    }
    if (origin && distance(origin, p) < (event.pointerType === 'touch' ? 10 : 6)) return;
    const from = origin ?? prev;
    origin = null;
    view = zoom(view, area, 1, from, p);
    const dt = Math.max(8, event.timeStamp - time) / 1000;
    vx = limit((p.x - from.x) / dt, -1100, 1100);
    vy = limit((p.y - from.y) / dt, -1100, 1100);
    time = event.timeStamp;
  });
  canvas.addEventListener('pointerup', event => {
    if (!pointers.delete(event.pointerId)) return;
    if (event.timeStamp - time > 70 || !motion()) stop();
    const p = point(event);
    if (!origin || distance(origin, p) >= (event.pointerType === 'touch' ? 10 : 6)) {
      lastTap = origin = null;
      return;
    }
    origin = null;
    if (lastTap && event.timeStamp - tappedAt < 340 && distance(lastTap, p) < 18) {
      lastTap = null;
      view = zoom(view, area, 2, p);
    } else {
      tappedAt = event.timeStamp;
      lastTap = p;
      tap(p, event.pointerType === 'touch');
    }
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (pointers.delete(event.pointerId)) {
      origin = null;
      stop();
    }
  });
  canvas.addEventListener('pointerleave', () => { if (active()) hover(null); });
  canvas.addEventListener('wheel', event => {
    if (!active()) return;
    event.preventDefault();
    stop();
    lastTap = null;
    const delta = event.deltaY * (event.deltaMode ? 18 : 1);
    view = zoom(view, area, Math.exp(-delta * .002), point(event));
  }, { passive: false });

  function key(key: string) {
    const dx = Number(key === 'ArrowLeft') - Number(key === 'ArrowRight');
    const dy = Number(key === 'ArrowUp') - Number(key === 'ArrowDown');
    const base = flight?.end ?? view;
    if (dx || dy) fly(zoom(base, area, 1, { x: 0, y: 0 }, { x: dx * 100, y: dy * 100 }), .2);
    else if (key === '+' || key === '=' || key === '-') fly(zoom(base, area, key === '-' ? .7 : 1.43), .25);
    else if (key === '0') fly(overview(area));
    else return false;
    return true;
  }

  return {
    get view() { return view; }, get area() { return area; },
    resize(next: Area) {
      // 人物卡開關時，天空留在原地，只有中心換了位置
      const from = center(area), to = center(next);
      const same = area.width === next.width && area.height === next.height;
      area = next;
      const shift = (v: View) => clamp(same
        ? { ...v, x: v.x + (to.x - from.x) / v.scale, y: v.y + (to.y - from.y) / v.scale } : v, area);
      view = shift(view);
      if (flight) flight = { ...flight, start: shift(flight.start), end: shift(flight.end) };
    },
    fly, tick, key,
    reset() {
      pointers.clear();
      origin = lastTap = null;
      stop();
    },
    pose: () => pose(view, area),
  };
}
