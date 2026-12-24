import { stretch } from './stretch.js';
import durations from './voice.json';

// 聲音：旁白、角聲、呼喊、倒塌（放一次）；風、腳步、配樂（一直循環）。
// 接法：循環聲 → 自己的音量 → 讓路（旁白時一起變小）→ 總音量。讓路和各自的音量分開，兩邊同時改也不會互相蓋掉。
const SHOTS = ['horn-1', 'horn-2', 'horn-3', 'horn-4', 'horn-long', 'shout', 'collapse', 'knock', 'gate', 'runners', 'straw', 'rope'], LOOPS = ['wind', 'march', 'music'];

export function createSound() {
  let ctx = null, master = null, duck = null, volume = 1, loading = null, decoding = null, voice = null;
  let speed = 1, timer;
  const stretched = new Map();
  const bytes = new Map(), buffers = new Map(), wanted = new Map(), playing = new Map(), shots = new Set();

  const ramp = (p, v, s = 0.05) => { const now = ctx.currentTime; p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(v, now + Math.max(0.01, s)); };
  const fadeOut = (n, s = 0.12) => { try { ramp(n.gain.gain, 0, s); n.source.stop(ctx.currentTime + s + 0.02); } catch { /* 已經停了 */ } };

  /** 先把檔案抓下來（還不需要讀者按任何東西） */
  function load() {
    return loading ??= (async () => {
      const ids = Object.keys(durations);
      await Promise.all([...SHOTS, ...LOOPS, ...ids.map((id) => `voice/${id}`)].map(async (name) => {
        const base = name.startsWith('voice/') ? './' : './audio/';
        try { const r = await fetch(`${base}${name}.mp3`); if (r.ok) bytes.set(name, await r.arrayBuffer()); } catch { /* 少一個聲音，其他照放 */ }
      }));
    })();
  }

  /** 要在讀者按下按鈕的當下呼叫。回傳：全部解好、可以馬上放 */
  function unlock() {
    if (!ctx) {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Ctx) return Promise.resolve();
      ctx = new Ctx(); master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
      duck = ctx.createGain(); duck.connect(master);
    }
    ctx.resume().catch(() => {});
    return decoding ??= load().then(() => Promise.all([...bytes].map(async ([name, b]) => { try { buffers.set(name, await ctx.decodeAudioData(b)); } catch { /* 略過這一個 */ } }))).then(() => { bytes.clear(); prepare(); for (const name of wanted.keys()) apply(name, 1); });
  }

  function buffer(name) {
    const original = buffers.get(name);
    if (speed === 1) return original;
    if (!stretched.has(name)) {
      const channels = Array.from({ length: original.numberOfChannels }, (_, i) => original.getChannelData(i));
      const samples = stretch(channels, original.sampleRate, speed);
      const result = ctx.createBuffer(samples.length, samples[0].length, original.sampleRate);
      samples.forEach((data, i) => result.getChannelData(i).set(data));
      stretched.set(name, result);
    }
    return stretched.get(name);
  }

  function prepare() {
    clearTimeout(timer);
    if (speed === 1) return;
    const names = [...buffers.keys()].filter(name => name.startsWith('voice/')).concat(SHOTS);
    function next() {
      const name = names.shift();
      if (buffers.has(name)) buffer(name);
      if (names.length) timer = setTimeout(next, 20);
    }
    timer = setTimeout(next, 20);
  }

  const position = () => voice.at + (ctx.currentTime - voice.started) * voice.speed;
  const pace = (name, rate) => name === 'march' ? rate * Math.sqrt(speed) : rate;

  function setSpeed(v) {
    if (speed === v) return;
    speed = v;
    stretched.clear();
    if (voice) {
      const { id } = voice;
      buffer(`voice/${id}`);
      const at = position();
      fadeOut(voice, 0.04);
      speak(id, at, true);
    }
    if (wanted.has('march')) rate('march', wanted.get('march').rate, 0.04);
    prepare();
  }

  function start(name, out, { gain = 1, pan = 0, rate = 1, loop = false, offset = 0 } = {}) {
    const source = ctx.createBufferSource(), g = ctx.createGain(); source.buffer = loop ? buffers.get(name) : buffer(name); source.loop = loop; source.playbackRate.value = pace(name, rate); g.gain.value = gain; source.connect(g);
    let last = g; if (pan && ctx.createStereoPanner) { last = ctx.createStereoPanner(); last.pan.value = pan; g.connect(last); }
    last.connect(out); source.start(0, offset);
    return { source, gain: g, last };
  }

  function hit(name, { gain = 1, pan = 0 } = {}) {
    if (!ctx || !buffers.has(name)) return;
    const n = start(name, master, { gain, pan }); shots.add(n); n.source.onended = () => { shots.delete(n); n.last.disconnect(); };
  }

  /** 旁白：前一句還沒完就收掉，配樂和腳步讓路 */
  function say(id) {
    const name = `voice/${id}`; if (!ctx || !buffers.has(name)) return;
    if (voice) fadeOut(voice, 0.08);
    speak(id, 0, false);
    ramp(duck.gain, 0.5, 0.12);
  }

  function speak(id, at, crossfade) {
    const n = voice = start(`voice/${id}`, master, { offset: at / speed, gain: crossfade ? 0 : 1 });
    Object.assign(n, { id, at, speed, started: ctx.currentTime });
    if (crossfade) ramp(n.gain.gain, 1, 0.04);
    n.source.onended = () => { n.last.disconnect(); if (voice === n) { voice = null; ramp(duck.gain, 1, 0.4); } };
  }

  /** 循環聲要多大聲（0＝停）。還沒載好就先記著，載好再放 */
  function loop(name, gain, seconds = 1.2) { wanted.set(name, { rate: 1, ...wanted.get(name), gain }); apply(name, seconds); }
  function rate(name, r, seconds = 0.4) { const w = wanted.get(name); if (!w) return; w.rate = r; const n = playing.get(name); if (n) ramp(n.source.playbackRate, pace(name, r), seconds); }
  function apply(name, seconds) {
    const w = wanted.get(name); let n = playing.get(name); if (!ctx || !buffers.has(name)) return;
    if (!n) { if (!w.gain) return; n = start(name, duck, { gain: 0, rate: w.rate, loop: true }); playing.set(name, n); }
    ramp(n.gain.gain, w.gain, seconds);                               // 變成 0 也留著轉，之後可以再淡入
  }

  /** 換段：旁白和放一次的聲音收掉，循環聲留著 */
  function hush() { if (!ctx) return; if (voice) fadeOut(voice, 0.2); for (const n of shots) fadeOut(n, 0.35); ramp(duck.gain, 1, 0.3); voice = null; shots.clear(); }

  /** 從頭看：全部收掉 */
  function stop() {
    if (ctx) { ctx.resume().catch(() => {}); if (voice) fadeOut(voice); for (const n of shots) fadeOut(n); for (const n of playing.values()) fadeOut(n); ramp(duck.gain, 1, 0.1); }
    voice = null; shots.clear(); playing.clear(); wanted.clear();
  }
  return {
    load, unlock, setSpeed, hit, loop, rate, say, hush, stop,
    pause: () => ctx?.suspend().catch(() => {}), resume: () => ctx?.resume().catch(() => {}),
    setVolume(v) { volume = Math.min(1, Math.max(0, +v || 0)); if (ctx) ramp(master.gain, volume, 0.05); },
    get volume() { return volume; }, get state() { return { speed, voice: voice ? { id: voice.id, at: position() } : null, ctx: ctx?.state, ready: buffers.size, loops: [...playing].map(([k, n]) => [k, +n.gain.gain.value.toFixed(2)]), duck: duck?.gain.value }; },
  };
}
