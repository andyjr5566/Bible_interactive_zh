// 各幕共用的播放器。畫面只由「第幾段、第幾秒」算出來。
import * as T from 'three';
import './play.css';
import { makeStage } from './stage.js';
import { Post } from './post.js';
import { camera, sp } from './kit.js';
import { Sound } from './sound.js';

let singleton;
export function mountPlayer(root, actions) { return singleton ??= makePlayer(root, actions); }
function makePlayer(root, { toNotes, nextAct }) {
const $ = (id) => root.querySelector('#lb-' + id), stage = $('stage'), small = Math.min(innerWidth, innerHeight) < 600;
const r = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.AgXToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.fog = new T.Fog('#cdb79f', 26, 190); const cam = new T.PerspectiveCamera(35, 1, .1, 700), post = new Post(r, small ? 2 : 4), sound = new Sound();

/* 每一段：{ id, name, light, join, bed, build(D) → { S, stops, len, act, late, shots, sfx } } */
const W = makeStage(r, scene), saved = new Map(), warmed = new Set();
let compiling = Promise.resolve();
let act, FILM = [], FILMS = [], TOTAL = 0, LINE = {}, ticket = 0, active = false;
let si = 0, t = 0, clock = 0, running = false, started = false, ended = false, stop = null, passed = new Set(), lastShot = '', focus = 5, ap = 1, quality = 1, ready = false, speed = 1; const view = { k: 0, on: false, at: null };
let clicks = new Map(), skipped = new Set(), picked = new Set(), answer = '', correct = false, lastPick = -1, tapAt = 0, backAt = 0;
const key = (id, i = si) => `${i}:${id}`;
function skipBefore(i) { FILM.forEach((f, j) => { if (j < i && f.film === FILM[i].film) for (const s of f.stops) skipped.add(key(s.id, j)); }); }
W.did = (id, n) => {
  const i = FILM[si].stops.some((s) => s.id === id) ? si : FILM.findIndex((f) => f.film === FILM[si].film && f.stops.some((s) => s.id === id));
  const k = key(id, i), at = clicks.get(k)?.get(n);
  return skipped.has(k) ? 1e6 : at != null ? Math.max(.001, clock - at) : 0;
};
/** 讀者現在正靠近看哪一個：[第幾個, 看了幾秒]；沒有就是 null */
W.near = (id) => (stop?.id === id && view.on && lastPick >= 0 ? [lastPick, Math.max(.001, clock - tapAt)] : null);
function pause() { if (running) state(false); else sound.pause(); }
function close() {
  if (active && ready) saved.set(act.id, { si, t, clock, started, ended, stop, passed, seen, clicks, skipped, picked, answer, correct, lastPick, view: { ...view } });
  active = ready = false; ticket++; pause(); sound.stopAll();
  delete window.__lev;
  root.classList.remove('ready');
}
async function open(a, slot) {
  close(); const mine = ++ticket; act = a; active = true; slot.append(root); sound.use(a);
  FILMS = a.films; FILM = a.scenes.map((d) => { const b = d.build(a.dur); return { ...d, ...b, film: Math.max(0, FILMS.findIndex((q) => q.of.includes(d.id))), lines: a.lines.filter((l) => l.s === d.id && !l.side && b.S[l.id]) }; });
  TOTAL = FILM.reduce((n, f) => (f.from = n, n + f.len), 0); LINE = Object.fromEntries(a.lines.map((l) => [l.id, l]));
  root.classList.remove('ready', 'going', 'ended', 'asking', 'tapping', 'looking', 'each', 'choosing');
  $('start').disabled = true; $('start').textContent = '載入中…'; $('orbox').hidden = true;
  root.querySelector('.lb-open h1').textContent = a.title;
  root.style.setProperty('--lb-poster', `url(${new URL(`film/${a.id}/notes/poster.webp`, document.baseURI).href})`);
  for (const id of ['films', 'more', 'or', 'bar', 'spots', 'picks', 'tags', 'verse']) $(id).replaceChildren();
  $('films').hidden = $('more').hidden = FILMS.length < 2;
  const next = nextAct(a.id); $('next-act').hidden = !next; if (next) $('next-act').textContent = '下一幕：' + next.short;
  const old = saved.get(a.id); si = 0; t = clock = 0; started = ended = false; seen = new Set(); clicks = new Map(); skipped = new Set(); barOf = -1; verseId = null; lastShot = ''; window.__hold = false; line = null;
  filmButtons(); enter(0);
  window.__lev = inspector();
  try {
    await W.need(a.kits, (k) => { if (mine === ticket) $('start').textContent = `載入中 ${Math.round(k * 100)}%`; }, a.ownKits, a.id);
    await compiling;
    if (mine === ticket && !warmed.has(a.id)) $('start').textContent = '快好了…';
    if (mine !== ticket) return;
    if (!warmed.has(a.id)) {
      W.reset(); for (const n of a.lights) W.world.light(n); for (const p of a.warm) W.prop(p); resize(); W.show(...W.people, ...W.bulls);
      const compile = Promise.race([r.compileAsync(scene, cam), new Promise((q) => setTimeout(q, 12000))]); compiling = compile.catch(() => {}); await compile;
      if (mine !== ticket) return; warmed.add(a.id);
      if (stage.clientWidth && stage.clientHeight) draw();
    }
    if (old) {
      enter(old.si, old.t); ({ clock, started, ended, passed, seen, clicks, skipped } = old); Object.assign(view, old.view);
      if (old.stop) { halt(old.stop, true); picked = old.picked; answer = old.answer; correct = old.correct; lastPick = old.lastPick; restorePicks(); if (view.on && canBack(stop)) backAt = clock + 3; }
      root.classList.toggle('going', started); root.classList.toggle('ended', ended); marks();
    }
    if (!stop) speak(); verse();
    measure(); resize(); if (stage.clientWidth && stage.clientHeight) { step(0); pose(0, true); draw(); }
    ready = true; root.classList.add('ready'); $('start').disabled = false; $('start').textContent = '開始'; $('orbox').hidden = FILMS.length < 2; prev = performance.now();
  } catch (e) { if (mine === ticket) { console.error(e); $('start').textContent = '故事載入失敗，請重新整理'; } }
}
function pose(dt, snap) {
  const f = FILM[si]; W.reset(); W.world.light(f.lightAt?.(t) ?? f.light); r.toneMappingExposure = W.world.exp; f.act(t, clock, W, f.S);
  for (const p of W.people) if (p.root.visible) p.pose(dt, snap); else p.was = null; f.late?.(t, clock, W, f.S); W.world.tick(clock);
  view.k += ((view.on ? 1 : 0) - view.k) * (dt ? 1 - Math.exp(-dt * 2.6) : 0); const c = camera(f.shots, t, f.len, cam, stage.clientWidth / stage.clientHeight, W, view.at && { ...view.at, k: view.k }), id = si + ':' + c.shot; ap = c.ap; if (id !== lastShot || snap) { focus = c.focus; lastShot = id; } else focus += (c.focus - focus) * Math.min(1, dt * 4);
  const sh = c.shade ?? f.shade ?? [4.2, 0]; W.world.shade(...(typeof sh === 'function' ? sh() : sh));
  const next = after(si); $('veil').style.opacity = Math.max(f.join || (!FILM[si - 1] && !started) ? 0 : 1 - sp(0, .7, t), next?.join ? 0 : sp(f.len - .7, f.len - .05, t) * (next ? 1 : 0));
}
function draw() { post.render(scene, cam, focus, ap * (small ? .8 : 1), clock); }
function resize() { if (!stage.clientWidth || !stage.clientHeight) return; const w = stage.clientWidth, h = stage.clientHeight, d = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5) * quality; r.setPixelRatio(1); r.setSize(Math.round(w * d), Math.round(h * d), false); post.size(Math.round(w * d), Math.round(h * d)); }
let was = ''; const fit = () => { if (!stage.clientWidth || !stage.clientHeight) return; const now = [stage.clientWidth, stage.clientHeight, devicePixelRatio].join(); if (now === was) return; was = now; resize(); if (ready) { pose(0, true); draw(); } }; new ResizeObserver(fit).observe(stage); addEventListener('resize', fit);

/* ------------------------------------------------ 字幕和經文 */
/** 同一個故事的下一段 */
function after(i) { return FILM[i + 1]?.film === FILM[i].film ? FILM[i + 1] : undefined; }
const NAME = { b: '孩子', f: '爸爸' }; let line = null, verseId = null, barOf = -1, fills = [];
function caption(l) { const say = $('say'); if (!l || l.verse) say.classList.remove('on'); else { say.replaceChildren(...(NAME[l.who] ? [Object.assign(document.createElement('b'), { textContent: NAME[l.who] })] : []), l.text); say.classList.add('on'); } }
function speak() {
  const f = FILM[si]; if (stop) return; const l = f.lines.find((q) => t >= f.S[q.id][0] && t < f.S[q.id][1] + .45) ?? null; if (l === line) return; line = l; caption(l); if (l && running) sound.say(l.id, t - f.S[l.id][0]);
}
function verse() {
  const f = FILM[si], v = f.lines.find((l) => l.verse && t > f.S[l.id][0] - .1 && t < f.S[l.id][1] + 1), box = $('verse'); if (v && v.id !== verseId) { verseId = v.id; box.replaceChildren(...v.text.split(/(?<=[，；])/).map((b) => { const e = document.createElement('span'); e.append(...(b.length > 12 ? b.split(/(?<=、)/) : [b]).map((x) => Object.assign(document.createElement('i'), { textContent: x }))); return e; }), Object.assign(document.createElement('span'), { innerHTML: `<small>${v.verse}</small>` })); box._on = null; }
  if (!v) { [...box.children].forEach((e) => e.classList.remove('on')); return; } const [a, b] = f.S[v.id]; let n = 0; [...box.children].forEach((e) => { e.classList.toggle('on', t >= a + (b - a) * (n / v.text.length) * .96); n += e.querySelector('small') ? 0 : e.textContent.length; });
}

/* ------------------------------------------------ 播放 */
function state(run) { running = run; $('play').textContent = run ? '暫停' : '播放'; if (run) sound.resume(); else sound.pause(); }
function start() { if (!ready || !active) return; started = true; root.classList.add('going'); sound.open(); sound.level(FILM[si].bed ?? {}); warm(); state(true); }
const warm = () => sound.warm([...FILM[si].lines, ...(after(si)?.lines ?? [])].map((l) => l.id).concat(FILM[si].stops.flatMap((s) => [s.g, ...(s.spots ?? s.options ?? []).map((p) => p.line)]).filter(Boolean)));
function enter(i, at = 0) { si = i; t = at; line = null; passed = new Set(FILM[i].stops.filter((s) => s.at < at).map((s) => s.id)); for (const s of FILM[i].stops) if (s.at < at) skipped.add(key(s.id, i)); halt(null); view.on = false; view.k = 0; view.at = null; caption(null); $('name').textContent = FILM[i].name; $('prev').disabled = FILM[i - 1]?.film !== FILM[i].film; $('next').disabled = !after(i); bars(); marks(); sound.level({ wind: .32, fire: .1, bgm: .3, ...FILM[i].bed }); if (started) warm(); }
/** 停下來等讀者：點亮圈，或按繼續 */
function halt(s, silent = false) {
  stop = s; root.classList.toggle('asking', !!s); root.classList.toggle('tapping', s?.kind === 'tap'); $('spots').replaceChildren(); $('picks').replaceChildren(); root.classList.toggle('looking', s?.kind === 'look'); root.classList.toggle('each', s?.kind === 'each'); root.classList.toggle('choosing', s?.kind === 'choice'); root.classList.toggle('seq', !!s?.seq); root.classList.remove('picked'); picked = new Set(); answer = ''; correct = false; lastPick = -1; backAt = 0; if (!s) return;
  passed.add(s.id); $('skip').classList.remove('hot'); line = null; caption(null); $('askt').textContent = s.text; if (!silent) sound.say(s.g, 0);
  if (s.kind === 'choice') {
    s.options.forEach((p, i) => { const b = document.createElement('button'); b.textContent = p.text; b.onclick = () => tap(p, i); $('picks').append(b); }); return;
  }
  s.spots.forEach((p, i) => { const b = document.createElement('button'); b.className = 'lb-spot'; b.setAttribute('aria-label', p.label); b.innerHTML = '<i></i>' + (s.kind === 'tap' ? '' : `<span>${p.label}</span>`); b.onclick = () => tap(p, i); $('spots').append(b); if (s.kind !== 'tap') { const k = document.createElement('button'); k.textContent = p.label; k.onclick = b.onclick; $('picks').append(k); } if (i === 0) { const a = document.createElement('div'); a.className = 'lb-arrow'; a.innerHTML = '<svg viewBox="0 0 40 56"><path d="M20 3v44M5 32l15 16 15-16"/></svg>'; $('spots').append(a); } });
}
function restorePicks() {
  if (!stop) return;
  for (const id of ['spots', 'picks']) $(id).querySelectorAll('button').forEach((b, i) => { b.classList.toggle('seen', picked.has(i)); b.classList.toggle('now', lastPick === i); b.classList.toggle('hot', !!(stop.kind === 'choice' && correct && stop.options[i]?.ok && picked.has(i))); });
  if (picked.size) $('spots').querySelector('.lb-arrow')?.remove();
  root.classList.toggle('picked', !!(stop.seq && picked.size)); // seq：照順序點的停點，點過第一個就只留「繼續」
  if (answer) $('askt').textContent = answer;
  $('skip').classList.toggle('hot', stop.kind === 'choice' ? correct : picked.size === stop.spots.length);
}
/** 一個一個點的停點：講完就回到可以點選的畫面（照順序點的 seq 自己有安排） */
const canBack = (s) => (s.kind === 'each' || s.kind === 'look') && !s.seq;
function goBack() { backAt = 0; view.on = false; lastPick = -1; answer = ''; $('askt').textContent = stop.text; restorePicks(); }
function tap(p, i) {
  if (!ready || !stop) return; const s = stop;
  const again = picked.has(i); if (s.seq && again) return;
  // 再點一次同一個：再看一次、再聽一次；已經做過的動作不重來（要重來的停點寫 replay）
  const k = key(s.id); if (!clicks.has(k)) clicks.set(k, new Map()); if (!again || !canBack(s) || s.replay) clicks.get(k).set(i, clock);
  tapAt = clock; backAt = 0;
  if (s.kind === 'tap') return go(false);
  picked.add(i); lastPick = i; if (s.kind === 'choice' && p.ok) correct = true;
  if (p.view) { view.at = p.view; view.on = true; }
  answer = LINE[p.line]?.text ?? s.text; restorePicks(); sound.resume();
  const all = s.kind === 'each' && picked.size === s.spots.length;
  const at = tapAt, back = () => { if (ready && active && stop === s && tapAt === at) backAt = Math.max(clock + .7, at + (p.hold ?? 3)); };
  sound.say(p.line, 0, all ? () => { if (ready && active && stop === s) go(false); } : canBack(s) ? back : undefined);
}
function go(skip = true) { if (!stop || !ready) return; if (skip && (stop.kind === 'choice' ? !correct : picked.size < stop.spots.length)) skipped.add(key(stop.id)); const s = stop, k = key(s.id); t = s.at + .051 + (s.resume?.((i) => clicks.get(k)?.has(i) ? clock - clicks.get(k).get(i) : 0) ?? 0); halt(null); view.on = false; sound.stop(); state(true); }
function jump(i, at = 0) { if (!ready || !active || i < 0) return; clicks = new Map(); skipped = new Set(); skipBefore(i); ended = false; root.classList.remove('ended'); sound.stop(); enter(i, at); if (stage.clientWidth && stage.clientHeight) pose(0, true); if (!started) root.classList.add('going'); start(); }
$('start').onclick = start; $('skip').onclick = () => go(); $('again').onclick = $('top').onclick = () => jump(head()); $('prev').onclick = () => jump(Math.max(head(), t < 3 ? si - 1 : si)); $('next').onclick = () => { if (ready && after(si)) jump(si + 1); };
$('play').onclick = () => { if (!ready) return; if (ended) return jump(head()); if (!started) return start(); if (stop) return go(); state(!running); if (running && line) sound.say(line.id, t - FILM[si].S[line.id][0]); };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); sound.mute(!on); };
$('speed').onclick = () => { if (!ready) return; speed = { 1: 1.25, 1.25: 1.5, 1.5: 1 }[speed]; $('speed').textContent = speed + ' 倍'; sound.speed = speed; warm(); if (running && line) sound.say(line.id, t - FILM[si].S[line.id][0]); };
addEventListener('keydown', (e) => { if (active && ready && e.code === 'Space' && inView && root.isConnected && !e.target.closest('button,summary,a')) { e.preventDefault(); $('play').click(); } });
/* 往下看整理的時候，故事停下來；回來再按播放 */
let inView = true;
function measure() { const b = stage.getBoundingClientRect(), now = active && !!b.height && Math.min(b.bottom, innerHeight) - Math.max(b.top, 0) > b.height * .3; if (now === inView) return; inView = now; if (!now) pause(); else if (ready && stop) sound.resume(); }
new IntersectionObserver(measure, { threshold: [.3] }).observe(stage);
$('peek').onclick = $('tonotes').onclick = () => toNotes(act?.id);
$('next-act').onclick = () => { if (act) { const n = nextAct(act.id); if (n) location.hash = '#/' + n.id; } };
document.addEventListener('visibilitychange', () => { if (document.hidden && running) state(false); });
/* 三個故事：上面一直可以切換；下面的格子只放現在這個故事的段落 */
function filmButtons() { FILMS.forEach((q, n) => { const first = FILM.findIndex((f) => f.film === n); if (first < 0) return; for (const box of ['films', 'more', 'or']) { const b = document.createElement('button'); b.textContent = box === 'more' ? '看' + q.name : q.name; b.dataset.film = n; b.onclick = () => { if (ready) jump(first); }; $(box).append(b); } }); }

let prev = 0, slow = 0, seen = new Set(); const box = new T.Vector3();
function step(dt) {
  clock += dt; const f = FILM[si]; if (stop && backAt && clock >= backAt) goBack();
  if (running) {
    const t0 = t; t += dt * speed; const s = f.stops.find((q) => !passed.has(q.id) && t >= q.at); for (const q of f.sfx ?? []) if (q.at > t0 && q.at <= t) sound.hit(q.n, q.v);
    if (s) { t = s.at; running = false; $('play').textContent = '播放'; halt(s); } else if (t >= f.len) { if (after(si)) { const over = t - f.len; enter(si + 1); t = over; } else if (!ended) { ended = true; seen.add(FILM[si].film); marks(); t = f.len; root.classList.add('ended'); running = false; $('play').textContent = '播放'; sound.stop(); } }
  }
  pose(dt); if (running) speak(); verse(); fills.forEach(([i, u]) => { u.style.width = i < si ? '100%' : i > si ? '0' : Math.min(100, t / FILM[si].len * 100) + '%'; }); tags();
  if (stop) { const b = [...$('spots').querySelectorAll('.lb-spot')], w = stage.clientWidth, h = stage.clientHeight; const near = view.on && lastPick >= 0 || view.k > .4, A = root.querySelector('.lb-ask'), top = A.offsetTop, half = A.offsetWidth / 2; (stop.spots ?? []).forEach((p, i) => { box.copy(typeof p.at === 'function' ? p.at(W) : new T.Vector3(...p.at)).project(cam); const x = Math.max(44, Math.min(w - 44, (box.x * .5 + .5) * w)), y = Math.max(50, Math.min(h - 120, (-box.y * .5 + .5) * h)), under = !stop.seq && Math.abs(x - w / 2) < half + 36, off = box.z > 1 || Math.abs(box.x) > 1.25 || !stop.seq && near && i !== lastPick || under && y + 34 > top; b[i].classList.toggle('up', under && y + 68 > top); const n = b[i].querySelector('span'), nw = n ? n.offsetWidth / 2 + 6 : 0, dx = w < h || h < 420 ? p.dx ?? 0 : 0; if (n) n.style.setProperty('--dx', Math.max(nw - x, Math.min(w - nw - x, dx)) + 'px'); b[i].style.left = x + 'px'; b[i].style.top = y + 'px'; b[i].style.visibility = off || stop.seq && i !== picked.size ? 'hidden' : ''; if (i === 0) { const a = $('spots').querySelector('.lb-arrow'); if (a) { a.style.left = x + 'px'; a.style.top = y + 'px'; } } }); }
}
function frame(now) {
  requestAnimationFrame(frame); if (!ready || !active || window.__hold) return; const raw = (now - prev) / 1000, dt = Math.max(0, Math.min(.1, raw)); prev = now; if (document.hidden || !inView || !stage.clientWidth || !stage.clientHeight) return; step(dt); draw();
  if (raw < .5) { slow = slow * .95 + raw * .05; if (slow > .040 && quality > .55 && clock > 2) { quality *= .85; slow = .02; resize(); draw(); } }
}
function head() { return FILM.findIndex((f) => f.film === FILM[si].film); }
function bars() { if (barOf === FILM[si].film) return; barOf = FILM[si].film; $('bar').replaceChildren(); fills = []; FILM.forEach((f, i) => { if (f.film !== barOf) return; const b = document.createElement('button'); b.style.flexGrow = f.len; b.setAttribute('aria-label', f.name); b.title = f.name; b.innerHTML = '<i><u></u></i>'; b.onclick = () => jump(i); $('bar').append(b); fills.push([i, b.querySelector('u')]); }); }
/** 現在是哪個故事；看完的時候，還沒看過的放前面 */
function marks() { const n = FILM[si].film; for (const b of $('films').children) b.setAttribute('aria-current', +b.dataset.film === n); for (const b of $('more').children) { b.hidden = +b.dataset.film === n; b.classList.toggle('hot', !seen.has(+b.dataset.film)); } $('next-act').classList.toggle('hot', seen.size === FILMS.length); }
/** 浮在地上的字，例如「北」。段落裡寫 labels: [{ text, at: [x, y, z], t: [開始, 結束] }] */
function tags() { const L = FILM[si].labels ?? [], w = stage.clientWidth, h = stage.clientHeight; L.forEach((l, i) => { const e = $('tags').children[i] ?? $('tags').appendChild(document.createElement('span')); e.textContent = l.text; e.className = l.small ? 'small' : ''; box.set(...l.at).project(cam); e.style.left = (box.x * .5 + .5) * w + 'px'; e.style.top = (-box.y * .5 + .5) * h + 'px'; e.style.opacity = box.z > 1 ? 0 : sp(l.t[0], l.t[0] + .8, t) * (1 - sp(l.t[1] - .6, l.t[1], t)); }); [...$('tags').children].slice(L.length).forEach((e) => { e.style.opacity = 0; }); }
/* 檢查用：seek('c', 秒 或 'press+2') */
function inspector() { return { act: act.id, FILM, W: () => ready ? W : undefined, sound, cam, seek(id, q = 0) { if (!ready) return; window.__hold = true; clicks = new Map(); skipped = new Set(); const i = FILM.findIndex((f) => f.id === id), f = FILM[i]; let x = q; if (typeof q === 'string' && /^[a-z]/i.test(q)) { const [, k, d] = q.match(/^(\w+?)([+-][\d.]+)?$/); if (!f.S[k]) return '沒有 ' + k; x = f.S[k][0] + +(d || 0); } x = +x; skipBefore(i); started = true; ended = false; root.classList.add('going'); root.classList.remove('ended'); sound.stop(); running = false; enter(i, x); clock = f.from + x + 20; const s = f.stops.find((s) => Math.abs(s.at - x) < .001); if (s) halt(s, true); else { speak(); } if (stage.clientWidth && stage.clientHeight) { for (let n = 0; n < 2; n++) step(0); pose(0, true); verse(); draw(); } return x.toFixed(2); }, play() { window.__hold = false; prev = performance.now(); start(); }, get at() { return [FILM[si].id, +t.toFixed(2)]; }, get q() { return quality; }, get stop() { return stop?.id; }, total: TOTAL }; }
requestAnimationFrame(frame);
return { open, close, play(n) { if (ready) jump(FILM.findIndex((f) => f.film === n || FILMS[f.film].id === n)); }, pause };
}
