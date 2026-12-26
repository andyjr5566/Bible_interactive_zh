import { last } from './timeline.js';

/** 時間往前走、暫停、跳到別處。旁白、環境聲都由「現在是第幾秒」決定，所以跳到哪裡都接得上。 */
export function createPlayer({ sound, ready, change }) {
  const player = {
    film: null, t: 0, playing: false, waiting: null, ended: false, rate: 1, slow: false,
    get part() { return this.film && this.film.parts[Math.max(0, last(this.film.parts.map(p => ({ at: p.from })), this.t + .001))]; },
    open, play, pause, seek, tick, toggle() { player.playing ? pause() : play(); },
  };
  let passed = new Set(), hit = 0, stalled = 0;

  function open(film, t = 0) {
    sound.hush();
    Object.assign(player, { film, playing: false, waiting: null, ended: false });
    seek(t);
  }
  function seek(t) {
    const { film } = player;
    player.t = Math.min(Math.max(0, t), film.end); player.ended = false; player.waiting = null;
    passed = new Set(film.stops.filter(stop => stop.at < player.t - .001));
    hit = last(film.hits, player.t) + 1;
    sound.hush(); change();
  }
  function play() {
    if (player.ended) seek(0);
    if (player.waiting) { passed.add(player.waiting); player.waiting = null; sound.hush(); }
    player.playing = true; stalled = 0;
    sound.resume(); change();
  }
  function pause() { player.playing = false; sound.pause(); change(); }

  function tick(dt) {
    const { film } = player;
    if (!player.playing) return;
    if (!ready(film, player.t, stalled)) { // 網路慢：停在原地等，不跳過
      if ((stalled += dt) > .6 && !player.slow) { player.slow = true; sound.pause(); change(); }
      return;
    }
    if (player.slow) { player.slow = false; sound.resume(); change(); }
    stalled = 0;
    const before = player.part, t = player.t + Math.min(dt, .25) * player.rate;
    const stop = film.stops.find(stop => stop.at <= t && !passed.has(stop));
    player.t = stop ? stop.at : Math.min(t, film.end);
    while (film.hits[hit]?.at <= player.t) sound.hit(film.hits[hit++].id);
    const v = film.voices[last(film.voices, player.t)];
    if (v && player.t < v.at + v.seconds) sound.say(v.id, player.t - v.at);
    sound.mix(film.ambs[last(film.ambs, player.t)]?.mix || {}, film.musics[last(film.musics, player.t)]?.level || 0);
    if (stop) { player.waiting = stop; player.playing = false; sound.say(stop.id, 0); change(); }
    else if (player.t >= film.end) { player.ended = true; player.playing = false; change(); }
    else if (before !== player.part) change();
  }
  return player;
}
