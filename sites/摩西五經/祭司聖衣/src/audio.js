// Web Audio 音訊管理，全部經過單一總 GainNode（不用 <audio>.volume）。
const STORAGE_KEY = 'priestly-garments:sound';

function readSavedSound() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === '0') return false;
  } catch {
    // 忽略儲存空間錯誤
  }
  return true;
}

function writeSavedSound(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  } catch {
    // 忽略儲存空間錯誤
  }
}

export function createAudio(base = './audio/') {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  let ctx = null;
  let masterGain = null;
  let unlocked = false;
  let soundOn = readSavedSound();

  const rawBuffers = new Map();
  const decodedBuffers = new Map();
  const loadingNames = new Map();
  const active = new Set();
  const loops = new Set();
  const decoding = new Map();

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = soundOn ? 1 : 0;
      masterGain.connect(ctx.destination);
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'running') {
          for (const request of loops) startLoop(request);
        } else {
          for (const entry of active) stopEntry(entry, 0);
          for (const request of loops) request.entry = null;
        }
      });
    } catch {
      ctx = null;
      masterGain = null;
    }
    return ctx;
  }

  function decodeRaw(name) {
    if (!ctx || decodedBuffers.has(name) || !rawBuffers.has(name)) return;
    if (decoding.has(name)) return decoding.get(name);
    const promise = ctx.decodeAudioData(rawBuffers.get(name).slice(0))
      .then(buf => {
        decodedBuffers.set(name, buf);
        for (const request of loops) startLoop(request);
      })
      .catch(() => {})
      .finally(() => { decoding.delete(name); rawBuffers.delete(name); });
    decoding.set(name, promise);
    return promise;
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    unlocked = true;
    if (c.state !== 'running') {
      c.resume().then(() => {
        for (const request of loops) startLoop(request);
      }).catch(() => {});
    }
    for (const name of rawBuffers.keys()) decodeRaw(name);
    for (const request of loops) startLoop(request);
    prime();
  }

  function setOn(on) {
    soundOn = Boolean(on);
    writeSavedSound(soundOn);
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(soundOn ? 1 : 0, now + 0.05);
    }
  }

  function loadOne(name) {
    if (decodedBuffers.has(name) || rawBuffers.has(name)) {
      return ctx ? decodeRaw(name) : Promise.resolve();
    }
    if (loadingNames.has(name)) return loadingNames.get(name);

    const p = fetch(`${prefix}${name}.mp3`)
      .then((res) => {
        if (!res.ok) return null;
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (!buf) return;
        rawBuffers.set(name, buf);
        if (ctx) return decodeRaw(name);
      })
      .catch(() => {
        // 載入失敗安靜略過
      })
      .finally(() => {
        loadingNames.delete(name);
      });

    loadingNames.set(name, p);
    return p;
  }

  function load(names = []) {
    return Promise.all(names.map(loadOne));
  }

  function disposeEntry(entry) {
    active.delete(entry);
    entry.source.disconnect();
    entry.gainNode.disconnect();
    entry.panner?.disconnect();
  }

  function stopEntry(entry, fade = .2) {
    if (entry.stopped && fade > 0) return;
    entry.stopped = true;
    const now = ctx.currentTime;
    try {
      entry.gainNode.gain.cancelScheduledValues(now);
      if (fade <= 0 || ctx.state !== 'running') {
        entry.gainNode.gain.setValueAtTime(0, now);
        entry.source.stop();
        disposeEntry(entry);
      } else {
        entry.gainNode.gain.setValueAtTime(entry.gainNode.gain.value, now);
        entry.gainNode.gain.linearRampToValueAtTime(0, now + fade);
        entry.source.stop(now + fade);
      }
    } catch { disposeEntry(entry); }
  }

  // offset：從第幾秒開始。回傳的 time() 是唸到第幾秒，畫面照著它走。
  function play(name, { gain = 1, rate = 1, pan = 0, when = 0, offset = 0 } = {}) {
    if (!unlocked || !ctx || ctx.state !== 'running' || document.hidden) return;
    const buffer = decodedBuffers.get(name);
    if (!buffer) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;

    const gainNode = ctx.createGain();
    gainNode.gain.value = gain;

    let panner;
    if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
      panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(panner);
      panner.connect(gainNode);
    } else {
      source.connect(gainNode);
    }
    gainNode.connect(masterGain);

    const entry = { source, gainNode, panner, stopped: false };
    active.add(entry);
    source.onended = () => {
      entry.stopped = true;
      disposeEntry(entry);
    };

    const startAt = ctx.currentTime + Math.max(0, when);
    try {
      source.start(startAt, Math.min(offset, buffer.duration));
    } catch {
      disposeEntry(entry);
      return;
    }
    return {
      time: () => (entry.stopped ? null : offset + (ctx.currentTime - startAt) * rate),
      stop: (fade = .12) => stopEntry(entry, fade),
    };
  }

  function startLoop(request) {
    if (request.entry || !unlocked || !ctx || ctx.state !== 'running' || document.hidden) return;
    const buffer = decodedBuffers.get(request.name);
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    if (request.period) { source.loopStart = .1; source.loopEnd = .1 + request.period; }
    const gainNode = ctx.createGain();
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(request.gain, now + Math.max(.01, request.fade));
    source.connect(gainNode);
    gainNode.connect(masterGain);
    const entry = { source, gainNode, stopped: false };
    request.entry = entry;
    active.add(entry);
    source.onended = () => disposeEntry(entry);
    try { source.start(now); } catch { disposeEntry(entry); request.entry = null; }
  }

  function loop(name, { gain = 1, fade = 1, period = 0 } = {}) {
    const request = { name, gain, fade, period, entry: null };
    loops.add(request);
    startLoop(request);
    return {
      level(value, seconds = .8) {
        if (request.gain === value) return;
        request.gain = value;
        if (!request.entry || request.entry.stopped) return;
        const now = ctx.currentTime, { gain: g } = request.entry.gainNode;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(value, now + seconds);
      },
      stop(stopFade = .4) {
        loops.delete(request);
        if (request.entry) stopEntry(request.entry, stopFade);
      },
    };
  }

  function silence(fade = .4) {
    loops.clear();
    for (const entry of active) stopEntry(entry, fade);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { silence(0); voice?.pause(); }
    else if (unlocked) unlock();
  });
  window.addEventListener('pagehide', () => silence(0));
  window.addEventListener('pageshow', () => { if (unlocked) unlock(); });

  // 旁白用一個 <audio>：調快時音調不變。同一個元件一直重用，iPhone 才肯在下一段自己接著播。
  let voice = null, primed = false, speed = 1, speaking = null;
  const clips = new Map();
  function prime() {
    if (primed || !ctx) return;
    if (!voice) {
      voice = new Audio(); voice.preload = 'auto'; voice.preservesPitch = voice.webkitPreservesPitch = true;
      try { ctx.createMediaElementSource(voice).connect(masterGain); } catch {}
    }
    if (speaking) return;
    voice.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    voice.play().then(() => { primed = true; }, (e) => { if (e.name !== 'NotAllowedError') primed = true; });
  }
  const speech = {
    // 下載好放著；只留最近幾段
    load(name) {
      if (clips.has(name)) return;
      const clip = { url: null, failed: false }; clips.set(name, clip);
      fetch(`${prefix}../voice/${name}.mp3`).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { clip.url = URL.createObjectURL(b); }).catch(() => { clip.failed = true; });
      for (const [old, c] of clips) { if (clips.size <= 5) break; if (old !== name && old !== speaking) { if (c.url) URL.revokeObjectURL(c.url); clips.delete(old); } }
    },
    state: (name) => { const c = clips.get(name); return !c ? 'none' : c.failed ? 'failed' : c.url ? 'ready' : 'loading'; },
    start(name, offset = 0) {
      const url = clips.get(name)?.url; if (!voice || !url) return false;
      speaking = name; voice.src = url; voice.currentTime = offset; voice.playbackRate = voice.defaultPlaybackRate = speed;
      voice.play().then(() => { primed = true; }, (e) => { if (e.name !== 'AbortError' && clips.has(name)) clips.get(name).failed = true; });
      return true;
    },
    stop() { if (speaking) { speaking = null; voice.pause(); } },
    get name() { return speaking; },
    time: () => (speaking && !voice.ended ? voice.currentTime : null),
    halted: () => !!speaking && voice.paused && !voice.ended && voice.currentTime > 0,   // 不是我們停的：拔耳機、按了鍵盤上的暫停、來電話
    fail(name) { const c = clips.get(name); if (c) c.failed = true; },
    speed(value) { speed = value; if (voice) voice.playbackRate = voice.defaultPlaybackRate = value; },
  };
  const live = () => unlocked && ctx?.state === 'running';
  return { unlock, setOn, load, play, loop, silence, speech, live };
}
