const AMBIENT = 1.5;

export function createSound() {
  let ctx: AudioContext | undefined;
  let master: GainNode, ambience: GainNode;
  let on = true;
  let voice: { id: string; source: AudioBufferSourceNode; gain: GainNode } | undefined;
  const buffers = new Map<string, AudioBuffer | null>();
  const tracks = new Map<string, GainNode>();
  let wanted: Record<string, number> | undefined;
  let level = 0;

  function slide(param: AudioParam, value: number, time: number) {
    param.setTargetAtTime(value, ctx!.currentTime, time);
  }

  // 沒載到就隔一下再要一次；網路偶爾斷一下，不能讓那一句或整段音樂從此沒聲音。
  function load(path: string, ready?: (buffer: AudioBuffer) => void, wait = 300) {
    const audio = ctx;
    if (!audio || buffers.has(path)) return;
    buffers.set(path, null);
    fetch('./sky/' + path + '.mp3').then(response => {
      if (!response.ok) throw new Error();
      return response.arrayBuffer();
    }).then(bytes => audio.decodeAudioData(bytes)).then(buffer => {
      if (!buffers.has(path)) return;
      buffers.set(path, buffer);
      ready?.(buffer);
    }).catch(() => setTimeout(() => {
      if (buffers.get(path) !== null) return;
      buffers.delete(path);
      load(path, ready, Math.min(wait * 2, 8000));
    }, wait));
  }

  // 兩輪頭尾疊在一起，環境聲才不會在接縫處突然斷掉。
  function loop(buffer: AudioBuffer, output: GainNode) {
    const audio = ctx!;
    const fade = Math.min(.5, buffer.duration / 3);
    let next = audio.currentTime;
    function schedule() {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(output);
      gain.gain.setValueAtTime(0, next);
      gain.gain.linearRampToValueAtTime(1, next + fade);
      gain.gain.setValueAtTime(1, next + buffer.duration - fade);
      gain.gain.linearRampToValueAtTime(0, next + buffer.duration);
      source.start(next);
      next += buffer.duration - fade;
      source.onended = schedule;
    }
    schedule();
    schedule();
  }

  function hush() {
    if (!voice) return;
    slide(voice.gain.gain, 0, .02);
    voice.source.stop(ctx!.currentTime + .1);
    voice = undefined;
    slide(ambience.gain, AMBIENT, .3);
  }

  return {
    get on() { return on; },
    unlock() {
      if (!ctx) {
        const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = on ? 1 : 0;
        master.connect(ctx.destination);
        ambience = ctx.createGain();
        ambience.gain.value = AMBIENT;
        ambience.connect(master);
      }
      void ctx.resume().catch(() => {});
    },
    ahead(ids: string[]) {
      const paths = ids.map(id => 'voice/' + id);
      for (const key of buffers.keys()) {
        if (key.startsWith('voice/') && !paths.includes(key)) buffers.delete(key);
      }
      paths.forEach(path => load(path));
    },
    ready(id: string) { return !ctx || !on || !!buffers.get('voice/' + id); },
    say(id: string, offset: number) {
      const buffer = buffers.get('voice/' + id);
      if (!ctx || !buffer || voice?.id === id || offset >= buffer.duration) return;
      hush();
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(master);
      const current = voice = { id, source, gain };
      source.start(0, offset);
      slide(ambience.gain, AMBIENT * .5, .12);
      source.onended = () => {
        if (voice === current) {
          voice = undefined;
          slide(ambience.gain, AMBIENT, .5);
        }
      };
    },
    mix(next: Record<string, number>, music: number) {
      if (!ctx || (next === wanted && level === music)) return;
      wanted = next;
      level = music;
      const gains: Record<string, number> = { ...next, music: music * .55 };
      for (const key of Object.keys(gains)) {
        if (tracks.has(key)) continue;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ambience);
        tracks.set(key, gain);
        load('audio/' + key, buffer => loop(buffer, gain));
      }
      for (const [key, gain] of tracks) slide(gain.gain, gains[key] ?? 0, key === 'music' ? .8 : .5);
    },
    hush,
    pause() { void ctx?.suspend().catch(() => {}); },
    resume() { void ctx?.resume().catch(() => {}); },
    turn(value: boolean) {
      on = value;
      if (ctx) slide(master.gain, on ? 1 : 0, .05);
    },
  };
}
