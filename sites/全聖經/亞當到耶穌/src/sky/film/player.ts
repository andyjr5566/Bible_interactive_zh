import type { Film, FilmStop } from '../types';
import { last } from './timeline';

export interface PlayerSound {
  ahead(ids: string[]): void;
  ready(id: string): boolean;
  say(id: string, offset: number): void;
  mix(ambient: Record<string, number>, music: number): void;
  hush(): void;
  pause(): void;
  resume(): void;
}

export function createPlayer(film: Film, sound: PlayerSound) {
  let passed: FilmStop | null = null;
  let stalled = 0;
  let silent = '';
  const player = {
    film, t: 0, playing: false, waiting: null as FilmStop | null, ended: false,
    play, pause, seek, tick,
  };

  function pause() {
    player.playing = false;
    sound.pause();
  }

  function seek(time: number) {
    sound.hush();
    if (player.waiting) sound.pause();
    player.t = Math.max(0, Math.min(film.end, Number.isFinite(time) ? time : 0));
    player.waiting = passed = null;
    player.ended = player.t === film.end;
    stalled = 0;
    silent = '';
    if (player.ended) pause();
  }

  function play() {
    if (player.ended) seek(0);
    if (player.waiting) {
      passed = player.waiting;
      player.waiting = null;
    }
    player.playing = true;
    sound.resume();
  }

  function tick(dt: number) {
    if (!player.playing) return;
    const start = player.t;
    const stop = film.stops.find(s => s.at >= start && s !== passed);
    const next = Math.min(start + Math.min(dt, .25), stop?.at ?? film.end, film.end);
    const voice = film.voices[last(film.voices, next)];
    sound.ahead(film.voices.filter(v => v.until > start && v.at < start + 25).map(v => v.id));
    if (voice && next < voice.until && voice.id !== silent) {
      if (sound.ready(voice.id)) sound.say(voice.id, next - voice.at);
      else {
        stalled += dt;
        if (stalled < 4) return;
        // 遲到的錄音留到下次重播，這一句照原來的時間走。
        silent = voice.id;
      }
    }
    stalled = 0;
    player.t = next;
    sound.mix(film.ambs[last(film.ambs, next)]?.mix ?? {}, film.musics[last(film.musics, next)]?.level ?? 0);
    if (stop && next === stop.at) {
      player.waiting = stop;
      player.playing = false;
      sound.hush();
    } else if (next === film.end) {
      player.ended = true;
      pause();
    }
  }
  return player;
}

export type Player = ReturnType<typeof createPlayer>;
