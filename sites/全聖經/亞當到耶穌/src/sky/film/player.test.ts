import { expect, it, vi } from 'vitest';
import { createPlayer } from './player';
import { createFilm } from './timeline';
import type { SkyMap } from '../types';

function setup(ready = true) {
  const film = createFilm([{ id: 1, title: '', ref: '', beats: [
    { say: '一', lead: 0, rest: 0, stop: 'count', amb: { night: 1 }, music: .5 },
    { say: '二', lead: 0, rest: 0 },
  ] }], { 's1-1': { seconds: 1, text: '一' }, 's1-2': { seconds: 1, text: '二' } }, {} as SkyMap);
  const sound = {
    ready: () => ready, ahead: vi.fn(), say: vi.fn(), mix: vi.fn(),
    hush: vi.fn(), pause: vi.fn(), resume: vi.fn(),
  };
  const player = createPlayer(film, sound);
  player.play();
  return { player, sound };
}

it('數星星時停住，環境聲繼續，按播放才過停點', () => {
  const { player, sound } = setup();
  for (let i = 0; i < 5; i++) player.tick(.25);
  expect(player.t).toBe(1);
  expect(player.waiting?.kind).toBe('count');
  expect(sound.mix).toHaveBeenLastCalledWith({ night: 1 }, .5);
  expect(sound.pause).not.toHaveBeenCalled();
  player.play();
  player.tick(.25);
  expect(player.t).toBe(1.25);
  expect(player.waiting).toBeNull();
  player.pause();
  expect(sound.pause).toHaveBeenCalled();
});

it('直接跳過停點，從指定的時間接著唸', () => {
  const { player, sound } = setup();
  player.seek(1.25);
  player.tick(.25);
  expect(player.waiting).toBeNull();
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
