import { expect, it } from 'vitest';
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { DATA } from '../../data/model';
import { story } from '../content/story';
import durations from '../content/voice.json';
import { buildSkyMap } from '../map';
import { mapToWorld, TENT, MAN } from '../world';
import { bigAt, cameraAt, levelsAt, namesAt, partAt, pathIndex } from './director';
import { createFilm } from './timeline';
import { linkStart } from '../stage/people';

const map = buildSkyMap(DATA);
const film = createFilm(story, {}, map);
const aspects = [16 / 9, 390 / 844, 844 / 390];

it('故事名單都有星位，支派只收各自的星', () => {
  for (const [key, count] of [['seventy', 83], ['twelve', 878], ['heirs', 721]] as const) {
    const ids = map.groups[key];
    expect(ids).toHaveLength(count);
    expect(new Set(ids).size).toBe(count);
    for (const id of ids) expect(map.stars.has(id)).toBe(true);
  }
  for (const id of map.groups.twelve)
    expect(map.tribes.some(t => t.name === map.stars.get(id)!.place)).toBe(true);
});

it('錄音順序、各幕長度與最後的收光', () => {
  const recorded = createFilm(story, durations, map);
  expect(recorded.parts.map(p => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  expect(recorded.voices.map(v => v.id)).toEqual(story.flatMap(p => p.beats.map((_, i) => `s${p.id}-${i + 1}`)));
  expect(recorded.parts.map(p => +(p.to - p.from).toFixed(2))).toEqual(
    [44.57, 24.03, 30.59, 64.57, 33.54, 51.54, +(35.6154285714 + durations['s7-6'].seconds).toFixed(2), 39.38],
  );
  const birth = (id: string) => recorded.born.get(id)!;
  expect(birth('以撒')).toBeLessThan(birth('以色列'));
  expect(birth('以色列')).toBeLessThan(birth('猶大'));
  expect(birth('猶大')).toBeLessThan(birth('大衛'));
  expect(birth('大衛')).toBeLessThan(birth(map.joseph));
  expect(birth(map.joseph)).toBeLessThan(birth(map.jesus));
  expect(levelsAt(recorded, recorded.end)).toMatchObject({
    maryBeam: 0, reunion: 0, morning: 0, heirs: 0, regions: 0, gather: 0,
  });
});

it('晨星經文依旁白分三段出現，讀完保留五秒再淡出', () => {
  const recorded = createFilm(story, durations, map);
  const voice = recorded.voices.find(v => v.id === 's7-6')!;
  const verse = bigAt(recorded, voice.until)!;
  expect(verse.text).toBe('我是大衛的根，又是他的後裔。我是明亮的晨星。');
  const times = verse.phraseTimes!;
  expect(times).toHaveLength(3);
  expect(times[0]).toBeGreaterThan(voice.at);
  expect(times[1]).toBeGreaterThan(times[0]);
  expect(times[2]).toBeGreaterThan(times[1]);
  expect(times[2] + .55).toBeLessThan(voice.until);
  expect(verse.until - voice.until - .45).toBeCloseTo(5);
});

it('耶穌亮起前，馬利亞的光已經往下走', () => {
  const recorded = createFilm(story, durations, map);
  const start = (id: string) => recorded.voices.find(v => v.id === id)!.at;
  const birth = recorded.born.get(map.jesus)!;
  let previous = 0;
  for (const t of [start('s7-2') + 4.5, start('s7-3') + 2, start('s7-3') + 5]) {
    const levels = levelsAt(recorded, t);
    expect(t).toBeLessThan(birth);
    expect(linkStart(recorded, null)).toBeLessThan(t);
    expect(linkStart(recorded, [map.joseph, map.jesus])).toBe(birth);
    expect(levels.maryGlow).toBeGreaterThan(0);
    expect(levels.maryBeam).toBeGreaterThan(previous);
    expect(levels.maryBeam).toBeLessThan(1);
    previous = levels.maryBeam;
  }
  expect(levelsAt(recorded, birth - .1).maryBeam).toBe(1);
});

it('馬利亞的光留到拉遠，後裔回到星位才接線', () => {
  const recorded = createFilm(story, durations, map);
  const start = (id: string) => recorded.voices.find(v => v.id === id)!.at;
  expect(levelsAt(recorded, start('s7-3')).maryGlow).toBe(1);
  expect(levelsAt(recorded, recorded.born.get(map.jesus)!).maryBeam).toBe(1);
  expect(levelsAt(recorded, start('s7-5')).maryBeam).toBe(0);
  expect(levelsAt(recorded, start('s8-3') + 8).heirs).toBe(1);
  expect(levelsAt(recorded, start('s8-4') + 1.5).heirs).toBe(1);
  const arrival = recorded.levels.returning.at(-1)!.at;
  expect(levelsAt(recorded, arrival).heirs).toBe(0);
  expect(levelsAt(recorded, arrival).returning).toBe(1);
  expect(levelsAt(recorded, start('s8-5')).heirs).toBe(0);
  expect(levelsAt(recorded, start('s8-5')).returning).toBe(0);
  expect(levelsAt(recorded, start('s5-3') + 2).egypt).toBe(1);
  expect(levelsAt(recorded, start('s5-5')).egypt).toBe(0);
});

it.each([1440 / 900, 390 / 844, 844 / 390])('抬頭時帳棚腳留在地平線下，離開地面才移動鏡頭 %f', aspect => {
  const recorded = createFilm(story, durations, map);
  const start = recorded.levels.returning[0].at;
  const leave = recorded.levels.ground.at(-1)!.at;
  const end = recorded.shots.find(s => s.at === leave)!.until;
  const eye = cameraAt(recorded, start, aspect, map).position;
  const camera = new PerspectiveCamera(45, aspect, .05, 15000);
  for (let t = start; t < end; t += 1 / 60) {
    const levels = levelsAt(recorded, t);
    const pose = cameraAt(recorded, t, aspect, map);
    if (levels.ground <= .02) continue;
    expect(pose.position).toEqual(eye);
    expect(levels.heirs).toBe(1);
    camera.position.fromArray(pose.position);
    camera.quaternion.fromArray(pose.quaternion);
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const foot = new Vector3(TENT.x, 0, TENT.z).project(camera);
    const horizon = new Vector3(TENT.x, eye[1], TENT.z).project(camera);
    if (Math.abs(foot.x) <= 1 && Math.abs(foot.y) <= 1) expect(foot.y).toBeLessThan(horizon.y);
  }
  const up = cameraAt(recorded, leave, aspect, map);
  camera.quaternion.fromArray(up.quaternion);
  camera.updateMatrixWorld();
  const roof = TENT.width * TENT.imageHeight / TENT.imageWidth * TENT.groundLine;
  expect(new Vector3(TENT.x, roof, TENT.z).project(camera).y).toBeLessThan(-1);
  expect(new Vector3(MAN.x, MAN.height, MAN.z).project(camera).y).toBeLessThan(-1);
  expect(levelsAt(recorded, leave).ground).toBe(0);
  const settled = cameraAt(recorded, end - .4, aspect, map);
  const next = cameraAt(recorded, end, aspect, map);
  expect(new Vector3(...settled.position).distanceTo(new Vector3(...next.position))).toBeLessThan(1e-6);
  expect(new Quaternion(...settled.quaternion).angleTo(new Quaternion(...next.quaternion))).toBeLessThan(1e-6);
});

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
  expect(film.parts.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  film.voices.forEach((voice, i) => expect(voice.at).toBeGreaterThanOrEqual(film.voices[i - 1]?.until ?? 0));
  const isaac = film.born.get('以撒')!;
  expect(namesAt(film, isaac - 0.01).ids).not.toContain('以撒');
  expect(namesAt(film, isaac).ids).toContain('以撒');
  expect(bigAt(film, film.parts[0].to)).toBeNull();
  expect(partAt(film, film.parts[3].to).id).toBe(5);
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
