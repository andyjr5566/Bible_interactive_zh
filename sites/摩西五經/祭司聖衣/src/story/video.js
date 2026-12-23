import { clamp } from '../three/kit.js';

const POSITIONS = { '36c': [72, 100], '36': [43, 0], '47': [44, 0] };   // [左右, 上下]；太扁時：走路的兩支留頭頂，鈴鐺那支留下襬

export function clipTime(clips, lengths, t) {
  let i = 0;
  while (i < clips.length - 1 && lengths[i] > 0 && t >= lengths[i]) t -= lengths[i++];
  return { clip: clips[i], time: clamp(t, 0, lengths[i] || Infinity), ended: lengths[i] > 0 && t >= lengths[i] };
}

export function createVideo(container, base = './', wake = () => {}) {
  const durations = new Map();
  let current = [], lengths = [], active = false, playing = false, target = 0, rate = 1, disposed = false;
  Object.assign(container.style, { position: 'fixed', inset: '0', width: 'auto', height: 'auto', pointerEvents: 'none', overflow: 'hidden', background: '#120d09' });
  const slots = Array.from({ length: 2 }, () => {
    const element = document.createElement('video');
    element.muted = element.defaultMuted = true;
    element.playsInline = true;
    element.preload = 'auto';
    element.setAttribute('playsinline', '');
    Object.assign(element.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', visibility: 'hidden' });
    container.append(element);
    const slot = { element, clip: null, error: false };
    element.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(element.duration)) durations.set(slot.clip, element.duration);
      wake();
    });
    for (const event of ['loadeddata', 'seeked', 'ended']) element.addEventListener(event, wake);
    element.addEventListener('error', () => { slot.error = true; wake(); });
    return slot;
  });
  container.hidden = true;

  function assign(slot, clip) {
    if (slot.clip === clip) return;
    slot.element.pause();
    slot.clip = clip;
    slot.error = false;
    slot.element.style.objectPosition = (POSITIONS[clip] ?? [50, 0]).map((n) => n + '%').join(' ');
    slot.element.poster = base + 'media/' + clip + '.jpg';
    slot.element.src = base + 'media/' + clip + '.mp4';
  }
  function prepare(clips = []) {
    for (const clip of clips) {
      if (slots.some(s => s.clip === clip)) continue;
      const slot = slots.find(s => !current.includes(s.clip) && !clips.includes(s.clip));
      if (slot) assign(slot, clip);
    }
  }
  function sync() {
    if (disposed || !active || !current.length) return false;
    const known = current.map((clip, i) => lengths[i] || durations.get(clip) || 0);
    const { clip, time, ended } = clipTime(current, known, target);
    let ready = false;
    for (const { element, clip: name, error } of slots) {
      const visible = name === clip;
      element.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) { element.pause(); continue; }
      ready = error || element.readyState >= 1;
      if (element.readyState < 1) continue;
      const end = Math.min(known[current.indexOf(name)] || element.duration, element.duration);
      const atEnd = ended || time >= end;
      const position = atEnd ? Math.max(0, end - .025) : time;
      if (Math.abs(element.currentTime - position) > (playing && !atEnd ? .25 : .012)) {
        try { element.currentTime = position; } catch {}
      }
      if (playing && !atEnd) {
        if (element.playbackRate !== rate) element.playbackRate = rate;
        if (element.paused) element.play().catch(() => {});
      } else element.pause();
    }
    return ready;
  }
  function show(clips, clipLen, t) {
    current = clips;
    lengths = clipLen ?? [];
    target = t;
    active = true;
    container.hidden = false;
    prepare(clips);
    return sync();
  }
  function hide() {
    active = false;
    current = [];
    container.hidden = true;
    for (const { element } of slots) element.pause();
  }
  function frame(edges, width, height) {
    const portrait = width < height;
    // 直拿：伸到文字底下，上下淡掉，不留一條硬邊；手機橫拿：鋪滿；電腦：讓開上面那排按鈕，免得頭被切到
    const top = portrait ? Math.max(0, (edges.top ?? 0) - 26) : height <= 500 ? 0 : edges.top ?? 0, bottom = portrait ? Math.max(0, (edges.bottom ?? 0) - 90) : 0;
    const mask = portrait ? 'linear-gradient(transparent, #000 40px, #000 calc(100% - 100px), transparent)' : 'none';
    Object.assign(container.style, { left: 0, right: 0, top: top + 'px', bottom: bottom + 'px', maskImage: mask, webkitMaskImage: mask });
  }
  function dispose() {
    disposed = true;
    hide();
    for (const { element } of slots) {
      element.removeAttribute('src'); element.load(); element.remove();
    }
  }
  return { show, hide, prepare, playing(value) { if (playing !== value) { playing = value; sync(); } }, frame, dispose, rate(value) { rate = value; },
    failed: () => current.some(clip => slots.find(s => s.clip === clip)?.error) };
}
