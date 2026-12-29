import { Euler, Quaternion, Vector3 } from 'three';
import { facingSky, fovFor, isTall, roadPoint, SKY_QUATERNION } from '../world';
import type { CameraPose, Film, FilmBig, FilmShot, Framing, FilmLevels, SkyMap, ShotPath } from '../types';
import { initial, keys, last } from './timeline';

const rad = Math.PI / 180;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const progress = (dt: number, over: number) => (over > 0 ? clamp(dt / over) : 1);
const soft = (x: number) => x * x * x * (10 + x * (-15 + 6 * x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function levelsAt(film: Film, t: number): FilmLevels {
  const levels = { ...initial };
  for (const key of keys) {
    let value = initial[key];
    const moves = film.levels[key];
    for (let i = 0; i < moves.length && moves[i].at <= t; i++) {
      const move = moves[i];
      // 下一次變化接住前一次走到的值。
      const end = Math.min(t, moves[i + 1]?.at ?? t);
      const x = progress(end - move.at, move.over);
      value = mix(value, move.to, move.ease === 'steady' ? x : soft(x));
    }
    levels[key] = value;
  }
  for (const shot of film.shots) {
    if (shot.via === 'dark' && t >= shot.at && t < shot.at + shot.over) {
      levels.light *= soft(Math.abs((2 * (t - shot.at)) / shot.over - 1));
    }
  }
  return levels;
}

export function namesAt(film: Film, t: number) {
  const entry = film.names[last(film.names, t)] ?? { ids: [], tags: [], at: 0 };
  const visible = (id: string) => (film.born.get(id) ?? Infinity) <= t;
  return { at: entry.at, ids: entry.ids.filter(visible), tags: entry.tags.filter((tag) => visible(tag.near) || (!!tag.tall && visible(tag.tall))) };
}

export function bigAt(film: Film, t: number): FilmBig | null {
  const big = film.bigs[last(film.bigs, t)];
  return big && t < big.until ? big : null;
}

export function partAt(film: Film, t: number) {
  return film.parts.find((part) => t < part.to) ?? film.parts.at(-1)!;
}

interface Pose {
  position: Vector3;
  rotation: Quaternion;
  distance?: number;
  fov: number;
}

const back = new Vector3(0, 0, 1);
const normal = back.clone().applyQuaternion(SKY_QUATERNION);

function blend(a: Pose, b: Pose, t: number): Pose {
  const fov = mix(a.fov, b.fov, t);
  const position = a.position.lerp(b.position, t);
  const rotation = a.rotation.slerp(b.rotation, t);
  if (a.distance === undefined || b.distance === undefined) return { position, rotation, fov };
  // 先沿平面移動中心，再按比例推近或拉遠。
  const distance = Math.exp(mix(Math.log(a.distance), Math.log(b.distance), t));
  position.addScaledVector(normal, distance - mix(a.distance, b.distance, t));
  return { position, rotation, distance, fov };
}

function follow(map: SkyMap, on: Exclude<ShotPath['on'], 'road'>, p: number) {
  const ids = map.groups[on];
  const offset = on === 'common' ? 0 : 1;
  const index = Math.floor(p);
  const star = (i: number) => {
    const j = Math.min(ids.length - 1, Math.max(-offset, i - offset));
    return map.stars.get(j < 0 ? map.groups.common.at(-1)! : ids[j])!;
  };
  const a = star(index - 1),
    b = star(index),
    c = star(index + 1),
    d = star(index + 2);
  const x = p - index;
  const curve = (a: number, b: number, c: number, d: number) =>
    b + 0.5 * x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a)));
  return { x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) };
}

function travel(x: number) {
  const edge = 0.15;
  if (x < edge) return (x * x) / (2 * edge * (1 - edge));
  if (x > 1 - edge) return 1 - (1 - x) ** 2 / (2 * edge * (1 - edge));
  return (x - edge / 2) / (1 - edge);
}

export function pathIndex(shot: FilmShot, t: number) {
  const path = shot.path;
  if (!path) return 0;
  const start = shot.at + (path.at ?? 0);
  const x = progress(t - start, path.over ?? shot.until - start);
  return mix(path.from, path.to, travel(x));
}

export function cameraAt(film: Film, t: number, aspect: number, map: SkyMap): CameraPose {
  const fov = fovFor(aspect);
  const height = 2 * Math.tan((fov * rad) / 2);
  const frameFor = (framing: Framing) => isTall(aspect) ? framing.tall ?? framing.wide :
    aspect > 1.95 ? framing.low ?? framing.wide : framing.wide;

  function own(shot: FilmShot): Pose {
    const elapsed = Math.max(0, t - shot.at);
    const length = shot.until - shot.at;
    const path = shot.path;
    const p = pathIndex(shot, t);
    function pose(framing: Framing): Pose {
      const frame = frameFor(framing);
      if (frame.kind === 'ground') {
        const position = new Vector3(...frame.eye);
        if (path?.on === 'road') {
          const point = roadPoint(p);
          point.x *= 0.55;
          position.add(point);
        }
        const rotation = new Quaternion().setFromEuler(new Euler(frame.pitch * rad, -frame.yaw * rad, 0, 'YXZ'));
        return { position, rotation, fov: frame.fov ?? fov };
      }
      const centre = path && path.on !== 'road' ? follow(map, path.on, p) : frame;
      const distance = Math.max(frame.w / aspect, frame.h) / height;
      return { ...facingSky(centre.x, centre.y, distance, frame.roll), distance, fov };
    }
    const first = pose(shot.frame);
    if (!shot.drift || length <= 0) return first;
    // 滑出時延續末段速度，讓下一個鏡頭慢慢接手。
    const x = elapsed / length;
    const drift = x < 1 ? x * x * (2 - x) : x;
    const end = pose(shot.drift);
    return blend(first, end, drift);
  }

  function moving(index: number): Pose {
    const shot = film.shots[index];
    const current = own(shot);
    if (!index || shot.via !== 'glide' || t >= shot.at + shot.over) return current;
    // 上一段還在滑動時，沿用它當下的混合結果。
    return blend(moving(index - 1), current, soft(progress(t - shot.at, shot.over)));
  }

  let index = Math.max(0, last(film.shots, t));
  while (index > 0 && film.shots[index].via === 'dark' && t < film.shots[index].at + film.shots[index].over / 2)
    index--;
  const pose = moving(index);
  return { position: pose.position.toArray(), quaternion: pose.rotation.toArray(), fov: pose.fov };
}
