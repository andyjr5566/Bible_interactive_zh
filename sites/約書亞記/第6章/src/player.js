export function createPlayer(acts, { enter, sound, still = false, capture = false } = {}) {
  const player = {
    rate: 1, index: 0, t: 0, playing: false, waiting: false, answered: false, ended: false, opacity: 0,
    get act() { return acts[this.index]; },
    jump, advance, seek,
    again() { jump(this.ended ? 0 : this.index); },
    answer() {
      if (this.waiting) {
        this.waiting = false;
        this.answered = true;
      }
    },
  };
  let cues, cursor, fade = null;

  function dispatch() {
    while (cursor < cues.length && cues[cursor][0] <= player.t) {
      const [at, run] = cues[cursor++];
      if (!capture || at === 0) run();
    }
  }

  function jump(index, automatic = false) {
    if (!acts[index]) throw new RangeError(index);
    const previous = cues ? player.act : null;
    Object.assign(player, {
      index, t: 0, playing: true, waiting: false, answered: false, ended: false, opacity: 0,
    });
    fade = null;
    enter?.(player.act, previous, automatic);
    cues = [];
    cursor = 0;
    const cue = (at, run) => cues.push([at, run]);
    for (const [at, id] of player.act.says) cue(at, () => sound.say(id));
    player.act.sounds(cue, sound);
    cues.sort((a, b) => a[0] - b[0]);
    if (automatic) dispatch();
  }

  function seek(t) {
    player.t = t;
    while (cursor < cues.length && cues[cursor][0] <= t) cursor++;
  }

  function advance(dt) {
    if (!player.playing || player.waiting) return;
    if (fade) {
      fade.elapsed += dt;
      const progress = Math.min(1, fade.elapsed / (fade.cover ? 0.45 : 0.6));
      player.opacity = fade.cover ? progress : 1 - progress;
      if (progress === 1) {
        if (fade.cover) {
          jump(player.index + 1, true);
          player.opacity = 1;
          fade = { cover: false, elapsed: 0 };
        } else fade = null;
      }
      return;
    }
    const { T, ask } = player.act;
    player.t += dt * player.rate;
    if (ask && !player.answered && player.t >= T.wait) {
      player.t = T.wait;
      player.waiting = true;
    }
    const next = player.index + 1;
    if (acts[next]) player.t = Math.min(player.t, T.end);
    dispatch();
    if (player.waiting || player.t < T.end) return;
    if (acts[next]) {
      if (still) jump(next, true);
      else fade = { cover: true, elapsed: 0 };
    } else {
      player.ended = true;
      if (player.t >= T.end + 30) player.playing = false;
    }
  }

  jump(0);
  player.playing = false;
  return player;
}
