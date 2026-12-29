import type { Film } from '../types';
import { last } from './timeline';

export interface PlayerSound {
  ahead(ids: string[]): void;
  ready(id: string): boolean;
  say(id: string, offset: number): void;
  mix(ambient: Record<string, number>, music: number): void;
  hush(): void;
  pause(): void;
  resume(): void;
  setRate(rate: number): void;
}

export const RATES = [0.75, 1, 1.25, 1.5, 2] as const;

export function createPlayer(film: Film, sound: PlayerSound) {
  let stalled = 0;
  let silent = '';
  let rate = 1;
  try {
    const saved = localStorage.getItem('adam-jesus:speed');
    if (RATES.some(value => String(value) === saved)) rate = Number(saved);
  } catch { /* 儲存空間可能不可用 */ }
  sound.setRate(rate);
  const player = {
    film, t: 0, playing: false, ended: false,
    get rate() { return rate; },
    set rate(value: number) {
      if (!RATES.includes(value as typeof RATES[number])) return;
      rate = value;
      sound.setRate(rate);
      try { localStorage.setItem('adam-jesus:speed', String(rate)); } catch { /* 儲存空間可能不可用 */ }
    },
    play, pause, seek, tick,
  };

  function pause() {
    player.playing = false;
    sound.pause();
  }

  function seek(time: number) {
    sound.hush();
    player.t = Math.max(0, Math.min(film.end, Number.isFinite(time) ? time : 0));
    player.ended = player.t === film.end;
    stalled = 0;
    silent = '';
    if (player.ended) pause();
  }

  function play() {
    if (player.ended) seek(0);
    player.playing = true;
    sound.resume();
  }

  function tick(dt: number) {
    if (!player.playing) return;
    const start = player.t;
    const next = Math.min(start + Math.min(dt, .25) * rate, film.end);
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
    const index = last(film.musics, next);
    const cue = film.musics[index];
    const previous = film.musics[index - 1]?.level ?? 0;
    const progress = cue?.over ? Math.min(1, (next - cue.at) / cue.over) : 1;
    const music = previous + ((cue?.level ?? 0) - previous) * progress;
    sound.mix(film.ambs[last(film.ambs, next)]?.mix ?? {}, music);
    if (next === film.end) {
      player.ended = true;
      pause();
    }
  }
  return player;
}

export type Player = ReturnType<typeof createPlayer>;
