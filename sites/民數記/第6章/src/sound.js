import { stretch } from './stretch.js';

// 聲音：旁白、放一次的聲音、一直循環的環境聲、配樂。
// 接法：環境聲各自的音量、遠近、左右 → 讓路（有旁白時變小）→ 總音量。iPhone 不能改 <audio> 的音量，所以全部走 Web Audio。
const AMBIENT = 1.5, MUSIC = .55;

export function createSound() {
  let ctx, master, ambience, music, on = true, speed = 1, voice = null, wanted = {}, level = 0, song = null;
  const files = new Map(), tracks = new Map(), shots = new Set(), fast = new Map();
  const slide = (param, value, time = .25) => param.setTargetAtTime(value, ctx.currentTime, time);

  function file(path) {
    if (!files.has(path)) files.set(path, fetch(`./${path}.mp3`).then(r => { if (!r.ok) throw new Error(path); return r.arrayBuffer(); }).then(bytes => ({ bytes })).catch(() => { files.delete(path); return null; }));
    return files.get(path);
  }
  async function decode(path) {
    const entry = await file(path);
    if (!entry || !ctx) return null;
    return entry.buffer ??= ctx.decodeAudioData(entry.bytes.slice(0)).then(buffer => { entry.bytes = null; entry.ready = buffer; return buffer; });
  }
  const loaded = new Map(); // 已經解好、可以馬上放的旁白
  function prepare(id) { if (!loaded.has(id)) { loaded.set(id, null); decode('voice/' + id).then(buffer => buffer ? loaded.set(id, buffer) : loaded.delete(id)); } return !!loaded.get(id); }

  function paced(id) {
    const buffer = loaded.get(id);
    if (speed === 1 || !buffer) return buffer;
    const key = id + speed;
    if (!fast.has(key)) {
      const [samples] = stretch([buffer.getChannelData(0)], buffer.sampleRate, speed), out = ctx.createBuffer(1, samples.length, buffer.sampleRate);
      out.getChannelData(0).set(samples); fast.set(key, out);
      if (fast.size > 12) fast.delete(fast.keys().next().value);
    }
    return fast.get(key);
  }

  /** 循環：先排好下一輪，兩輪頭尾疊在一起，聽不出接縫 */
  function loop(buffer, output) {
    const fade = Math.min(.5, buffer.duration / 3), sources = new Set(); let next = ctx.currentTime;
    function schedule() {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer; source.connect(gain).connect(output);
      gain.gain.setValueAtTime(0, next); gain.gain.linearRampToValueAtTime(1, next + fade);
      gain.gain.setValueAtTime(1, next + buffer.duration - fade); gain.gain.linearRampToValueAtTime(0, next + buffer.duration);
      source.start(next); sources.add(source); next += buffer.duration - fade;
      source.onended = () => { if (sources.delete(source)) schedule(); };
    }
    schedule(); schedule();
    return () => { const all = [...sources]; sources.clear(); all.forEach(source => source.stop()); };
  }

  function track(id, { g, lp = 16000, pan = 0 }) {
    let item = tracks.get(id);
    if (!item) {
      const gain = ctx.createGain(), filter = ctx.createBiquadFilter(), side = ctx.createStereoPanner?.() || ctx.createGain();
      gain.gain.value = 0; filter.type = 'lowpass'; gain.connect(filter).connect(side).connect(ambience);
      tracks.set(id, item = { gain, filter, side });
      decode('audio/' + id).then(buffer => { if (buffer && tracks.get(id) === item) item.stop = loop(buffer, gain); });
    }
    clearTimeout(item.timer); item.timer = 0;
    slide(item.gain.gain, g, .5); slide(item.filter.frequency, lp, .3); if (item.side.pan) slide(item.side.pan, pan);
  }
  function apply() {
    for (const [id, item] of tracks) if (!(id in wanted) && !item.timer) {
      slide(item.gain.gain, 0, .4);
      item.timer = setTimeout(() => { item.stop?.(); tracks.delete(id); }, 2200);
    }
    for (const [id, value] of Object.entries(wanted)) track(id, typeof value === 'number' ? { g: value } : value);
    if (level && !song) { song = {}; decode('audio/music').then(buffer => { if (buffer) song.stop = loop(buffer, music); }); }
    slide(music.gain, level * MUSIC, .8);
  }

  function silence(node, time = .06) { try { node.gain.gain.cancelScheduledValues(ctx.currentTime); slide(node.gain.gain, 0, time); node.source.stop(ctx.currentTime + time * 5); } catch { /* 已經停了 */ } }
  function start(buffer, { offset = 0, gain: g = 1 } = {}) {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer; gain.gain.value = g; source.connect(gain).connect(master); source.start(0, offset);
    return { source, gain };
  }

  const sound = {
    get on() { return on; },
    get state() { return { ctx: ctx?.state, voice: voice?.id, loops: [...tracks.keys()], level, on, speed }; },
    /** 讀者第一次按按鈕時呼叫，瀏覽器才准出聲 */
    unlock() {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Audio) return;
        ctx = new Audio(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
        ambience = ctx.createGain(); ambience.gain.value = AMBIENT; ambience.connect(master);
        music = ctx.createGain(); music.gain.value = 0; music.connect(ambience);
      }
      ctx.resume().catch(() => {});
    },
    /** 這幾句旁白先抓好、解好 */
    ahead(ids) { if (ctx) ids.forEach(prepare); else ids.forEach(id => file('voice/' + id)); },
    ready: id => !ctx || prepare(id),
    say(id, offset) {
      if (!ctx || voice?.id === id) return;
      const buffer = paced(id); if (!buffer) return;
      if (voice) silence(voice);
      const node = voice = { id, ...start(buffer, { offset: Math.max(0, offset / speed) }) };
      slide(ambience.gain, AMBIENT * .5, .12);
      node.source.onended = () => { if (voice === node) { voice = { id }; slide(ambience.gain, AMBIENT, .5); } };
    },
    hit(id) { if (ctx) decode('audio/' + id).then(buffer => { if (!buffer || ctx.state !== 'running') return; const node = start(buffer, { gain: .8 }); shots.add(node); node.source.onended = () => shots.delete(node); }); },
    mix(next, amount) { if (!ctx || next === wanted && amount === level) return; wanted = next; level = amount; apply(); },
    /** 收掉旁白和放一次的聲音；環境聲不動 */
    hush() { if (!ctx) return; if (voice?.source) silence(voice); shots.forEach(node => silence(node)); shots.clear(); voice = null; slide(ambience.gain, AMBIENT, .3); },
    quiet() { sound.hush(); sound.mix({}, 0); },
    speed(value) { if (speed === value) return; speed = value; if (voice?.source) { silence(voice); voice = null; } },
    pause() { ctx?.suspend().catch(() => {}); },
    resume() { ctx?.resume().catch(() => {}); },
    turn(value) { on = value; if (ctx) slide(master.gain, on ? 1 : 0, .05); },
  };
  return sound;
}
