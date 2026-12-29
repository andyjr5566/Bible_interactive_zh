import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { DATA } from '../../data/model';
import { story } from '../content/story';
import { buildSkyMap } from '../map';
import { mapToWorld } from '../world';
import { bigAt, cameraAt, levelsAt, namesAt, partAt, pathIndex } from './director';
import { createFilm } from './timeline';

const map = buildSkyMap(DATA);
const film = createFilm(story, {}, map);
const aspects = [16 / 9, 390 / 844, 844 / 390];

function project(t: number, aspect: number, point: Vector3) {
  const { position, quaternion, fov } = cameraAt(film, t, aspect, map);
  const local = point
    .clone()
    .sub(new Vector3(...position))
    .applyQuaternion(new Quaternion(...quaternion).invert());
  const half = -local.z * Math.tan((fov * Math.PI) / 360);
  return Math.max(Math.abs(local.x / half / aspect), Math.abs(local.y / half));
}

it('人物都有星位，旁白依序播放', () => {
  for (const id of film.born.keys()) expect(map.stars.has(id)).toBe(true);
  for (const { ids, tags } of film.names) {
    for (const id of [...ids, ...tags.map((tag) => tag.near)]) expect(map.stars.has(id)).toBe(true);
  }
  film.voices.forEach((voice, i) => expect(voice.at).toBeGreaterThanOrEqual(film.voices[i - 1]?.until ?? 0));
  const isaac = film.born.get('以撒')!;
  expect(namesAt(film, isaac - 0.01).ids).not.toContain('以撒');
  expect(namesAt(film, isaac).ids).toContain('以撒');
  expect(bigAt(film, film.parts[0].to)).toBeNull();
  expect(partAt(film, film.parts[3].to).id).toBe(6);
});

it('任意跳回同一秒，場面都一樣', () => {
  const times = film.shots.flatMap((s) => [s.at, s.at + s.over / 2, s.until - 0.01]);
  const values = times.map((t) => levelsAt(film, t));
  for (let i = times.length - 1; i >= 0; i--) expect(levelsAt(film, times[i])).toEqual(values[i]);
  expect(levelsAt(film, 0.8).light).toBe(0);
});

it.each(aspects)('逐格檢查鏡頭與移動幅度 %f', (aspect) => {
  const switches = film.shots
    .filter((s) => s.via !== 'glide')
    .map((s) => s.at + (s.via === 'dark' ? s.over / 2 : 0));
  const steps: number[] = [];
  let previous: Vector3 | undefined;
  for (let i = 0; i <= film.end * 30; i++) {
    const pose = cameraAt(film, i / 30, aspect, map);
    if (![...pose.position, ...pose.quaternion, pose.fov].every(Number.isFinite)) throw new Error('鏡頭異常 ' + i);
    const point = new Vector3(...pose.position);
    if (previous)
      steps.push(switches.some((t) => t > (i - 1) / 30 && t <= i / 30) ? NaN : point.distanceTo(previous));
    previous = point;
  }
  for (let i = 1; i < steps.length - 1; i++) {
    const adjacent = Math.max(steps[i - 1], steps[i + 1]);
    if (steps[i] > adjacent * 1.5 + 0.01)
      throw new Error('鏡頭跳動 ' + (i + 1) / 30 + ' ' + steps[i] + ' ' + adjacent);
  }
  for (const shot of film.shots) {
    const pose = cameraAt(film, shot.at, aspect, map);
    expect([...pose.position, ...pose.quaternion, pose.fov].every(Number.isFinite)).toBe(true);
  }
});

it('第四幕結尾同時看見以撒和帳棚', () => {
  const t = film.parts.find((p) => p.id === 4)!.to;
  const star = map.stars.get('以撒')!;
  for (const aspect of aspects.slice(0, 2)) {
    for (const point of [mapToWorld(star.x, star.y), new Vector3(0, 0, -15)]) {
      expect(project(t, aspect, point)).toBeLessThan(1);
    }
  }
});

it.each(aspects)('跟著王的星走，星星留在中央六成 %f', (aspect) => {
  const shot = film.shots.find((s) => s.path?.on === 'gold')!;
  expect(pathIndex(shot, shot.at)).toBeCloseTo(0.4);
  expect(pathIndex(shot, shot.until)).toBeCloseTo(11.5);
  const points = [map.groups.common.at(-1)!, ...map.groups.gold].map((id) => {
    const star = map.stars.get(id)!;
    return mapToWorld(star.x, star.y);
  });
  let worst = 0;
  // 依照走到的代數，檢查當下最近的那一顆星。
  for (let t = shot.at + shot.over; t < shot.until; t += 1 / 30) {
    const index = Math.round(pathIndex(shot, t));
    worst = Math.max(worst, project(t, aspect, points[index]));
  }
  expect(worst).toBeLessThan(0.6);
});
