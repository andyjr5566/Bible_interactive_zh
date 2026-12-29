import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { DATA } from '../../data/model';
import { story } from '../content/story';
import durations from '../content/voice.json';
import { buildSkyMap } from '../map';
import { mapToWorld } from '../world';
import { bigAt, cameraAt, levelsAt, namesAt, partAt, pathIndex } from './director';
import { createFilm } from './timeline';
import { linkStart } from '../stage/people';

const map = buildSkyMap(DATA);
const film = createFilm(story, {}, map);
const aspects = [1440 / 900, 390 / 844, 844 / 390];

it('故事名單都有星位，支派只收各自的星', () => {
  for (const [key, count] of [['seventy', 83], ['twelve', 878]] as const) {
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
    [44.57, 24.03, 30.59, 64.57, 33.54, 51.54, +(35.6154285714 + durations['s7-6'].seconds).toFixed(2),
      +(43.4 + durations['s8-1'].seconds + durations['s8-2'].seconds + durations['s8-3'].seconds
        + durations['s8-4'].seconds + durations['s8-5'].seconds).toFixed(2)],
  );
  const birth = (id: string) => recorded.born.get(id)!;
  expect(birth('以撒')).toBeLessThan(birth('以色列'));
  expect(birth('以色列')).toBeLessThan(birth('猶大'));
  expect(birth('猶大')).toBeLessThan(birth('大衛'));
  expect(birth('大衛')).toBeLessThan(birth(map.joseph));
  expect(birth(map.joseph)).toBeLessThan(birth(map.jesus));
  expect(levelsAt(recorded, recorded.end)).toMatchObject({
    maryBeam: 0, reunion: 0, hideChart: 0, nations: 0, blessing: 0, rise: 0, withdraw: 0, ground: 0, gather: 0,
    man: 0, fire: 0, lamps: 0,
  });
});

it('末幕的燈、祝福、升起與兩句星字依序接上', () => {
  const recorded = createFilm(story, durations, map);
  const part = recorded.parts.at(-1)!;
  expect(part.to - part.from).toBeLessThanOrEqual(80);
  const voices = recorded.voices.slice(-5);
  for (let i = 1; i < 5; i++) expect(voices[i].at - voices[i - 1].until).toBeLessThanOrEqual(3);
  const cues = ['reverse', 'nations', 'blessing', 'rise', 'gather', 'withdraw'] as const;
  let previous = part.from;
  for (const key of cues) {
    const cue = recorded.levels[key].find(c => c.at >= part.from)!;
    expect(cue.at).toBeGreaterThanOrEqual(previous);
    previous = cue.at + cue.over;
    expect(levelsAt(recorded, previous)[key]).toBeCloseTo(1);
    expect(levelsAt(recorded, recorded.end)[key]).toBe(0);
  }
  expect(levelsAt(recorded, voices[3].until)).toMatchObject({ rise: 1, lamps: 0, density: 1 });
  const last = voices.at(-1)!;
  expect(last.id).toBe('s8-5');
  expect(recorded.voices.at(-1)).toBe(last);
  expect(levelsAt(recorded, last.until + 5.5)).toMatchObject({ gather: 0, man: 1 });
  expect(levelsAt(recorded, last.until + 10)).toMatchObject({ gather: 1, man: 1 });
  expect(levelsAt(recorded, recorded.end + 1)).toEqual(levelsAt(recorded, recorded.end));
  expect(recorded.musics.slice(-3).map(c => c.level)).toEqual([2, 5.5, 0]);
  expect(recorded.ambs.at(-1)!.mix).toEqual({});
});

it.each(aspects)('末幕回到仰望星空的鏡位，帳棚一路縮小 %f', aspect => {
  const recorded = createFilm(story, durations, map);
  const pose = (t: number) => cameraAt(recorded, t, aspect, map);
  const last = recorded.voices.at(-1)!;
  const opening = recorded.shots.find(s => s.at === recorded.parts[1].from)!;
  expect(pose(last.until + 5.5)).toEqual(pose(opening.until));
  const pull = recorded.shots.at(-3)!;
  let width = Infinity;
  for (let i = 0; i <= 480; i++) {
    const camera = pose(pull.at + pull.over * i / 480);
    const q = new Quaternion(...camera.quaternion).invert();
    const eye = new Vector3(...camera.position);
    const horizon = new Vector3(0, 0, -1).applyQuaternion(q);
    const foot = new Vector3(0, 0, -15).sub(eye).applyQuaternion(q);
    expect(foot.y / -foot.z).toBeLessThan(horizon.y / -horizon.z);
    const next = 7.2 / (-foot.z * Math.tan(camera.fov * Math.PI / 360) * 2 * aspect);
    expect(next).toBeLessThan(width);
    width = next;
  }
  expect(width).toBeLessThan(.08);
  const [lift, travel] = recorded.shots.slice(-2);
  expect(levelsAt(recorded, travel.at - .01).ground).toBe(1);
  expect(levelsAt(recorded, travel.at).ground).toBe(0);
  for (let t = lift.at; t <= travel.at; t += 1 / 60) {
    const camera = pose(t);
    const q = new Quaternion(...camera.quaternion).invert();
    const foot = new Vector3(0, 0, -15).sub(new Vector3(...camera.position)).applyQuaternion(q);
    const horizon = new Vector3(0, 0, -1).applyQuaternion(q);
    expect(foot.y / -foot.z).toBeLessThan(horizon.y / -horizon.z);
  }
  const raised = pose(travel.at);
  const bottom = new Vector3(0, -Math.tan(raised.fov * Math.PI / 360), -1)
    .normalize().applyQuaternion(new Quaternion(...raised.quaternion));
  expect(bottom.y).toBeGreaterThan(.065);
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

it('馬利亞的光留到拉遠', () => {
  const recorded = createFilm(story, durations, map);
  const start = (id: string) => recorded.voices.find(v => v.id === id)!.at;
  expect(levelsAt(recorded, start('s7-3')).maryGlow).toBe(1);
  expect(levelsAt(recorded, recorded.born.get(map.jesus)!).maryBeam).toBe(1);
  expect(levelsAt(recorded, start('s7-5')).maryBeam).toBe(0);
  expect(levelsAt(recorded, start('s5-3') + 2).egypt).toBe(1);
  expect(levelsAt(recorded, start('s5-5')).egypt).toBe(0);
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
