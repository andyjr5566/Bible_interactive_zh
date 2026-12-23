// 燔祭故事的播放器。畫面只由「第幾段、第幾秒」算出來。mountPlayer(容器, { toNotes }) → { play(第幾個故事), pause() }
import * as T from 'three';
import './play.css';
import { makeStage } from './stage.js';
import { Post } from './post.js';
import { camera, sp } from './kit.js';
import { LINES } from './script.js';
import DUR from './voice.json';
import { Sound } from './sound.js';
import { SCENES, FILMS } from './scenes/index.js';


export function mountPlayer(root, { toNotes }) {
const $ = (id) => root.querySelector('#lb-' + id), stage = $('stage'), small = Math.min(innerWidth, innerHeight) < 600;
const r = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.AgXToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.fog = new T.Fog('#cdb79f', 26, 190); const cam = new T.PerspectiveCamera(35, 1, .1, 700), post = new Post(r, small ? 2 : 4), sound = new Sound();

/* 每一段：{ id, name, light, join, bed, build(D) → { S, stops, len, act, late, shots, sfx } } */
let W; const FILM = SCENES.map((d) => { const b = d.build(DUR); return { ...d, ...b, film: Math.max(0, FILMS.findIndex((q) => q.of.includes(d.id))), lines: LINES.filter((l) => l.s === d.id && !l.side && b.S[l.id]) }; }), TOTAL = FILM.reduce((n, f) => (f.from = n, n + f.len), 0), LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));
let si = 0, t = 0, clock = 0, running = false, started = false, ended = false, stop = null, passed = new Set(), lastShot = '', focus = 5, ap = 1, quality = 1, ready = false, speed = 1; const view = { k: 0, on: false, at: null };
async function load() {
  W = await makeStage(r, scene, (k) => { $('start').textContent = `載入中 ${Math.round(k * 100)}%`; });
  for (const n of ['dusk', 'day', 'morning', 'dawn']) W.world.light(n);
  for (const p of ['log', 'basin', 'hide', 'leg', 'home', 'tub', 'ashpile', 'jug', 'pail', 'mat', 'dove', 'crop', 'fleece']) W.prop(p); resize(); W.show(...W.people, ...W.bulls); await Promise.race([r.compileAsync(scene, cam), new Promise((q) => setTimeout(q, 12000))]); pose(0, true); draw(); ready = true; root.classList.add('ready'); $('start').disabled = false; $('start').textContent = '開始'; $('orbox').hidden = FILMS.length < 2;
}
function pose(dt, snap) {
  const f = FILM[si]; W.reset(); W.world.light(f.lightAt?.(t) ?? f.light); r.toneMappingExposure = W.world.exp; f.act(t, clock, W, f.S);
  for (const p of W.people) if (p.root.visible) p.pose(dt, snap); f.late?.(t, clock, W, f.S); W.world.tick(clock);
  view.k += ((view.on ? 1 : 0) - view.k) * (dt ? 1 - Math.exp(-dt * 2.6) : 0); const c = camera(f.shots, t, f.len, cam, stage.clientWidth / stage.clientHeight, W, view.at && { ...view.at, k: view.k }), id = si + ':' + c.shot; ap = c.ap; if (id !== lastShot || snap) { focus = c.focus; lastShot = id; } else focus += (c.focus - focus) * Math.min(1, dt * 4);
  const sh = c.shade ?? f.shade ?? [4.2, 0]; W.world.shade(...(typeof sh === 'function' ? sh() : sh));
  const next = after(si); $('veil').style.opacity = Math.max(f.join || (!FILM[si - 1] && !started) ? 0 : 1 - sp(0, .7, t), next?.join ? 0 : sp(f.len - .7, f.len - .05, t) * (next ? 1 : 0));
}
function draw() { post.render(scene, cam, focus, ap * (small ? .8 : 1), clock); }
function resize() { if (!stage.clientWidth) return; const w = stage.clientWidth, h = stage.clientHeight, d = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5) * quality; r.setPixelRatio(1); r.setSize(Math.round(w * d), Math.round(h * d), false); post.size(Math.round(w * d), Math.round(h * d)); }
let was = ''; const fit = () => { if (!stage.clientWidth) return; const now = [stage.clientWidth, stage.clientHeight, devicePixelRatio].join(); if (now === was) return; was = now; resize(); if (ready) { pose(0, true); draw(); } }; new ResizeObserver(fit).observe(stage); addEventListener('resize', fit);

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
function start() { if (!ready) return; started = true; root.classList.add('going'); sound.open(); sound.level(FILM[si].bed ?? {}); warm(); state(true); }
const warm = () => sound.warm([...FILM[si].lines, ...(after(si)?.lines ?? [])].map((l) => l.id).concat(FILM[si].stops.flatMap((s) => [s.g, ...s.spots.map((p) => p.line)]).filter(Boolean)));
function enter(i, at = 0) { si = i; t = at; line = null; passed = new Set(FILM[i].stops.filter((s) => s.at < at).map((s) => s.id)); halt(null); view.on = false; view.k = 0; view.at = null; caption(null); $('name').textContent = FILM[i].name; $('prev').disabled = FILM[i - 1]?.film !== FILM[i].film; $('next').disabled = !after(i); bars(); marks(); sound.level({ wind: .32, fire: .1, bgm: .3, ...FILM[i].bed }); if (started) warm(); }
/** 停下來等讀者：點亮圈，或按繼續 */
function halt(s) {
  stop = s; root.classList.toggle('asking', !!s); root.classList.toggle('tapping', s?.kind === 'tap'); $('spots').replaceChildren(); $('picks').replaceChildren(); root.classList.toggle('looking', s?.kind === 'look'); if (!s) return; passed.add(s.id); $('skip').classList.remove('hot'); line = null; caption(null); $('askt').textContent = s.text; sound.say(s.g, 0);
  s.spots.forEach((p, i) => { const b = document.createElement('button'); b.className = 'lb-spot'; b.setAttribute('aria-label', p.label); b.innerHTML = '<i></i>' + (s.kind === 'tap' ? '' : `<span>${p.label}</span>`); b.onclick = () => tap(p, i); $('spots').append(b); if (s.kind === 'look') { const k = document.createElement('button'); k.textContent = p.label; k.onclick = b.onclick; $('picks').append(k); } if (i === 0) { const a = document.createElement('div'); a.className = 'lb-arrow'; a.innerHTML = '<svg viewBox="0 0 40 56"><path d="M20 3v44M5 32l15 16 15-16"/></svg>'; $('spots').append(a); } });
}
/** 鏡頭拉近以後，別的亮圈可能在畫面外，所以下面也有同樣的按鈕 */
function tap(p, i) { if (stop.kind === 'tap') return go(); for (const id of ['spots', 'picks']) { const q = $(id).querySelectorAll('button'); q[i].classList.add('seen'); q.forEach((e, n) => e.classList.toggle('now', n === i)); } $('spots').querySelector('.lb-arrow')?.remove(); view.at = p.view; view.on = true; $('askt').textContent = LINE[p.line].text; sound.resume(); sound.say(p.line, 0); if ([...$('spots').querySelectorAll('.lb-spot')].every((e) => e.classList.contains('seen'))) $('skip').classList.add('hot'); }
function go() { if (!stop) return; t = stop.at + .051; halt(null); view.on = false; sound.stop(); state(true); }
function jump(i, at = 0) { ended = false; root.classList.remove('ended'); sound.stop(); enter(i, at); pose(0, true); if (!started) root.classList.add('going'); start(); }
$('start').onclick = start; $('skip').onclick = go; $('again').onclick = $('top').onclick = () => jump(head()); $('prev').onclick = () => jump(Math.max(head(), t < 3 ? si - 1 : si)); $('next').onclick = () => { if (after(si)) jump(si + 1); };
$('play').onclick = () => { if (ended) return jump(head()); if (!started) return start(); if (stop) return go(); state(!running); if (running && line) sound.say(line.id, t - FILM[si].S[line.id][0]); };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); sound.mute(!on); };
$('speed').onclick = () => { speed = { 1: 1.25, 1.25: 1.5, 1.5: 1 }[speed]; $('speed').textContent = speed + ' 倍'; sound.speed = speed; warm(); if (running && line) sound.say(line.id, t - FILM[si].S[line.id][0]); };
addEventListener('keydown', (e) => { if (e.code === 'Space' && inView && root.isConnected && !e.target.closest('button,summary,a')) { e.preventDefault(); $('play').click(); } });
/* 往下看整理的時候，故事停下來；回來再按播放 */
let inView = true; new IntersectionObserver(() => { const b = stage.getBoundingClientRect(), now = Math.min(b.bottom, innerHeight) - Math.max(b.top, 0) > b.height * .3; if (now === inView) return; inView = now; if (!now) { if (running) state(false); else sound.pause(); } else if (stop) sound.resume(); }, { threshold: [.3] }).observe(stage);
$('peek').onclick = $('tonotes').onclick = toNotes;
document.addEventListener('visibilitychange', () => { if (document.hidden && running) state(false); });
/* 三個故事：上面一直可以切換；下面的格子只放現在這個故事的段落 */
FILMS.forEach((q, n) => { const first = FILM.findIndex((f) => f.film === n); if (first < 0) return; for (const box of ['films', 'more', 'or']) { const b = document.createElement('button'); b.textContent = box === 'more' ? '看' + q.name : q.name; b.dataset.film = n; b.onclick = () => { if (ready) jump(first); }; $(box).append(b); } });

let prev = 0, slow = 0, seen = new Set(); const box = new T.Vector3();
function step(dt) {
  clock += dt; const f = FILM[si];
  if (running) {
    const t0 = t; t += dt * speed; const s = f.stops.find((q) => !passed.has(q.id) && t >= q.at); for (const q of f.sfx ?? []) if (q.at > t0 && q.at <= t) sound.hit(q.n, q.v);
    if (s) { t = s.at; running = false; $('play').textContent = '播放'; halt(s); } else if (t >= f.len) { if (after(si)) { const over = t - f.len; enter(si + 1); t = over; } else if (!ended) { ended = true; seen.add(FILM[si].film); marks(); t = f.len; root.classList.add('ended'); running = false; $('play').textContent = '播放'; sound.stop(); } }
  }
  pose(dt); if (running) speak(); verse(); fills.forEach(([i, u]) => { u.style.width = i < si ? '100%' : i > si ? '0' : Math.min(100, t / FILM[si].len * 100) + '%'; }); tags();
  if (stop) { const b = [...$('spots').querySelectorAll('.lb-spot')], w = stage.clientWidth, h = stage.clientHeight; stop.spots.forEach((p, i) => { box.copy(typeof p.at === 'function' ? p.at(W) : new T.Vector3(...p.at)).project(cam); const x = Math.max(44, Math.min(w - 44, (box.x * .5 + .5) * w)), y = Math.max(50, Math.min(h - 120, (-box.y * .5 + .5) * h)), off = box.z > 1 || Math.abs(box.x) > 1.25; b[i].style.left = x + 'px'; b[i].style.top = y + 'px'; b[i].style.visibility = off ? 'hidden' : ''; if (i === 0) { const a = $('spots').querySelector('.lb-arrow'); if (a) { a.style.left = x + 'px'; a.style.top = y + 'px'; } } }); }
}
function frame(now) {
  requestAnimationFrame(frame); if (!ready || window.__hold) return; const raw = (now - prev) / 1000, dt = Math.min(.1, raw); prev = now; if (document.hidden || !inView || !stage.clientWidth) return; step(dt); draw();
  if (raw < .5) { slow = slow * .95 + raw * .05; if (slow > .040 && quality > .55 && clock > 2) { quality *= .85; slow = .02; resize(); draw(); } }
}
function head() { return FILM.findIndex((f) => f.film === FILM[si].film); }
function bars() { if (barOf === FILM[si].film) return; barOf = FILM[si].film; $('bar').replaceChildren(); fills = []; FILM.forEach((f, i) => { if (f.film !== barOf) return; const b = document.createElement('button'); b.style.flexGrow = f.len; b.setAttribute('aria-label', f.name); b.title = f.name; b.innerHTML = '<i><u></u></i>'; b.onclick = () => jump(i); $('bar').append(b); fills.push([i, b.querySelector('u')]); }); }
/** 現在是哪個故事；看完的時候，還沒看過的放前面 */
function marks() { const n = FILM[si].film; for (const b of $('films').children) b.setAttribute('aria-current', +b.dataset.film === n); for (const b of $('more').children) { b.hidden = +b.dataset.film === n; b.classList.toggle('hot', !seen.has(+b.dataset.film)); } }
/** 浮在地上的字，例如「北」。段落裡寫 labels: [{ text, at: [x, y, z], t: [開始, 結束] }] */
function tags() { const L = FILM[si].labels ?? [], w = stage.clientWidth, h = stage.clientHeight; L.forEach((l, i) => { const e = $('tags').children[i] ?? $('tags').appendChild(document.createElement('span')); e.textContent = l.text; box.set(...l.at).project(cam); e.style.left = (box.x * .5 + .5) * w + 'px'; e.style.top = (-box.y * .5 + .5) * h + 'px'; e.style.opacity = box.z > 1 ? 0 : sp(l.t[0], l.t[0] + .8, t) * (1 - sp(l.t[1] - .6, l.t[1], t)); }); [...$('tags').children].slice(L.length).forEach((e) => { e.style.opacity = 0; }); }
/* 檢查用：seek('c', 秒 或 'press+2') */
window.__lev = { FILM, W: () => W, sound, cam, seek(id, q = 0) { window.__hold = true; const i = FILM.findIndex((f) => f.id === id), f = FILM[i]; let x = q; if (typeof q === 'string' && /^[a-z]/i.test(q)) { const [, k, d] = q.match(/^(\w+?)([+-][\d.]+)?$/); if (!f.S[k]) return '沒有 ' + k; x = f.S[k][0] + +(d || 0); } x = +x; started = true; root.classList.add('going'); running = false; enter(i, x); clock = f.from + x + 20; const say = sound.say; sound.say = () => {}; const s = f.stops.find((s) => Math.abs(s.at - x) < .001); if (s) halt(s); else { speak(); } for (let n = 0; n < 2; n++) step(0); pose(0, true); sound.say = say; verse(); draw(); return x.toFixed(2); }, play() { window.__hold = false; prev = performance.now(); start(); }, get at() { return [FILM[si].id, +t.toFixed(2)]; }, get q() { return quality; }, get stop() { return stop?.id; }, total: TOTAL };
enter(0); load().catch((e) => { console.error(e); $('start').textContent = '這台裝置打不開立體畫面'; });
 requestAnimationFrame(frame);
return { play(n) { if (ready) jump(FILM.findIndex((f) => f.film === n)); }, pause() { if (running) state(false); else sound.pause(); } };
}
