import { expect, it } from 'vitest';
import { createFilm, REST, VOICE } from './timeline';
import type { Part } from '../types';

const parts: Part[] = [{ id: 1, title: '', ref: '', beats: [
  { say: '第一句比較長', lead: 2, rest: 7, shot: { frame: { wide: { kind: 'sky', x: 0, y: 0, w: 10, h: 10 } }, at: 1, over: 5 }, set: { light: { to: 1, at: 3, over: 4 } }, big: { text: '引句', at: 2 }, light: [{ who: 'pair', at: 11, step: 2 }] },
  { say: '第二句', lead: 1, rest: 4 },
] }];
const map = { stars: new Map([['a', {}], ['b', {}]]), groups: { pair: ['a', 'b'] } } as never;

it('維持事件次序、句內相對位置，並縮短整體時間', () => {
  const film = createFilm(parts, { 's1-1': { seconds: 8, text: '' }, 's1-2': { seconds: 4, text: '' } }, map);
  const first = film.voices[0];
  expect(film.bigs[0].at - first.at).toBeCloseTo(2 / VOICE);
  expect(film.shots[0].at).toBeCloseTo(1 / REST);
  expect(film.shots[0].at).toBeLessThan(first.at);
  expect(first.at).toBeLessThan(film.levels.light[0].at);
  expect(film.levels.light[0].at).toBeLessThan(film.bigs[0].at);
  expect(film.shots[0].over).toBeCloseTo(1 / REST + 4 / VOICE);
  expect(film.born.get('b')! - film.born.get('a')!).toBeCloseTo(2 / REST);
  expect(film.voices[1].at).toBeGreaterThan(first.until);
  const unwarped = parts[0].beats.reduce((sum, beat, i) => sum + (beat.lead ?? .3)
    + ({ 0: 8, 1: 4 }[i] ?? beat.say.length * .24) + (beat.rest ?? .55), 0);
  expect(film.end / unwarped).toBeGreaterThan(.75);
  expect(film.end / unwarped).toBeLessThan(.85);
});
