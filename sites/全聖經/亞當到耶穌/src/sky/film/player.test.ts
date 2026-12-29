import { expect, it, vi } from 'vitest';
import { createPlayer } from './player';
import { createFilm } from './timeline';
import type { SkyMap } from '../types';

function setup(ready = true) {
  const film = createFilm([{ id: 1, title: '', ref: '', beats: [
    { say: '一', lead: 0, rest: 0, amb: { night: 1 }, music: .5 },
    { say: '二', lead: 0, rest: 0 },
  ] }], { 's1-1': { seconds: 1, text: '一' }, 's1-2': { seconds: 1, text: '二' } }, {} as SkyMap);
  const sound = {
    ready: () => ready, ahead: vi.fn(), say: vi.fn(), mix: vi.fn(),
    hush: vi.fn(), pause: vi.fn(), resume: vi.fn(), setRate: vi.fn(),
  };
  const player = createPlayer(film, sound);
  player.play();
  return { player, sound };
}

it('從頭播到尾，中間不停下來', () => {
  const { player, sound } = setup();
  for (let i = 0; i < 5; i++) player.tick(.25);
  expect(player.t).toBe(1.25);
  expect(player.playing).toBe(true);
  expect(sound.mix).toHaveBeenLastCalledWith({ night: 1 }, .5);
  expect(sound.pause).not.toHaveBeenCalled();
  for (let i = 0; i < 5; i++) player.tick(.25);
  expect(player.ended).toBe(true);
  expect(sound.pause).toHaveBeenCalled();
});

it('依播放速度推進故事時間，載入逾時仍按真實時間計算', () => {
  const { player } = setup();
  player.rate = 1.5;
  player.tick(.2);
  expect(player.t).toBeCloseTo(.3);
});

it('缺少錄音時仍等四秒真實時間', () => {
  const { player } = setup(false);
  player.rate = 2;
  for (let i = 0; i < 15; i++) player.tick(.25);
  expect(player.t).toBe(0);
  player.tick(.25);
  expect(player.t).toBeCloseTo(.5);
});

it('跳到中間，從指定的時間接著唸', () => {
  const { player, sound } = setup();
  player.seek(1.25);
  player.tick(.25);
  expect(sound.say).toHaveBeenCalledWith('s1-2', .5);
});

it('缺錄音時只等四秒，這一句繼續走', () => {
  const { player, sound } = setup(false);
  for (let i = 0; i < 15; i++) player.tick(.25);
  expect(player.t).toBe(0);
  player.tick(.25);
  player.tick(.25);
  expect(player.t).toBe(.5);
  expect(sound.say).not.toHaveBeenCalled();
});
