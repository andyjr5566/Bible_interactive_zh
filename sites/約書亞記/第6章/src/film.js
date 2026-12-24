import { H, worldFlat, worldUp } from './scene.js';
import { ACTS } from './acts/index.js';
import { drag, placeCamera } from './camera.js';
import { createPlayer } from './player.js';
import { createSound } from './sound.js';
import { createUI } from './ui.js';
import { LINES } from './lines.js';
import durations from './voice.json';
import { finishPrints } from './doll.js';
import { printed } from './progress.js';
const Q = new URLSearchParams(location.search), CAPTURE = Q.has('capture');
const sound = createSound();
const D = (id) => Math.max(durations[id]?.duration || 0, [...LINES[id].text].length * 0.2);
if (CAPTURE) document.documentElement.classList.add('still');
const acts = ACTS.map(create => create(D, LINES));
function destination() {
  const hash = location.hash.slice(1);
  const id = hash === 'ch=2' ? 'spies' : hash === 'ch=6' ? 'sixdays' : hash;
  return acts.findIndex(act => act.id === id);
}
let real = 0, started = false, runs = 0;
const ui = createUI({
  acts, onJump: jump, onStart: () => {
    const index = destination();
    if (index > 0) player.jump(index);
    go();
  }, onToggle: toggle, onAgain: again, onShout: shout,
  onSpeed(v) { player.rate = v; sound.setSpeed(v); },
  onVolume(v) {
    sound.setVolume(v);
    if (H.sound) {
      H.sound.volume = v;
      if (H.sound.ctx) H.sound.chain.master.gain.value = 0.855 * 2 * v * 0.8;
    }
  },
});

const player = createPlayer(acts, {
  capture: CAPTURE, still: document.documentElement.classList.contains('still'), sound,
  enter(act, previous, automatic) {
    if (previous) {
      sound.hush();                                                    // 旁白和音效收掉，風聲配樂留著
      if (!automatic) sound.resume();
      previous.leave();
    }
    const first = act === acts[0];
    if (first) worldFlat();
    else worldUp();
    act.enter({ first });
    drag.az = drag.pitch = 0;
    ui.current(act.id);
    ui.ask(false, act.ask);
    ui.end(false);
    ui.fade(0);
  },
});

const v = new H.THREE.Vector3();
const project = (x, y, z) => { v.set(x, y, z).project(H.camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, on: Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97 }; };
function paint(ctx) {
  const { act, t } = player;
  act.paint(t, real);
  H.mixMood(...act.light(t));
  placeCamera(act, t, ctx, act.shake?.(t));
  const tag = act.tag(t);
  ui.tag(tag && { ...tag, ...project(...tag.at) });
  ui.badge(act.badge(t));
  ui.verse(act.verses.find(([a, b]) => t >= a && t < b) || null, t);
  ui.note(started ? act.note(t) : '');
  ui.fade(player.opacity);
}
H.setCameraController((time, dt, ctx) => {
  real += dt;
  const { waiting, ended } = player;
  player.advance(dt);
  if (!waiting && player.waiting) ui.ask(true, player.act.ask);
  if (!ended && player.ended) ui.end(true);
  paint(ctx);
});
let dragging = null;
H.renderer.domElement.addEventListener('pointerdown', (e) => { dragging = [e.clientX, e.clientY, drag.az, drag.pitch]; });
addEventListener('pointermove', (e) => { if (!dragging) return; drag.az = Math.max(-0.7, Math.min(0.7, dragging[2] - (e.clientX - dragging[0]) * 0.0035)); drag.pitch = Math.max(-9, Math.min(14, dragging[3] + (e.clientY - dragging[1]) * 0.06)); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { dragging = null; });

/** 聲音載好才開始走；網路慢也最多等三秒 */
function go() {
  const run = ++runs;
  player.playing = false;
  H.sound?.unlock();
  Promise.race([sound.unlock(), new Promise(resolve => setTimeout(resolve, 3000))]).then(() => {
    if (run === runs) player.playing = true;
  });
  started = true;
  ui.playing(true);
}
function toggle() {
  if (!started || player.waiting) return;
  player.playing = !player.playing;
  runs++;
  sound[player.playing ? 'resume' : 'pause']();
  ui.playing(player.playing);
}
function shout() {
  if (!player.waiting) return;
  player.answer();
  ui.ask(false, player.act.ask);
}
function jump(index) {
  player.jump(index);
  go();
}
function again() {
  sound.stop();
  player.again();
  go();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && player.playing && !player.waiting) toggle();
});

await printed(0.9);
H.start();
finishPrints();
sound.load();
const pc = window.__papercraft;
window.__film = {
  H, ui, sound, acts,
  get T() { return player.act.T; },
  get act() { return player.act.id; },
  get speed() { return player.rate; },
  set speed(v) { ui.speed(v); },
  get t() { return player.t; },
  seek(x, actId = player.act.id) {
    runs++;
    started = true;
    ui.started();
    player.jump(acts.findIndex(act => act.id === actId));
    player.answered = x > player.act.T.wait;
    pc.restart();
    // 第一段開頭紙還在豎起來，要一格一格走；其他時刻直接跳過去
    const rate = player.rate;
    player.rate = 1;
    if (player.index || x > 6) { worldUp(); player.seek(Math.max(0, x - 0.2)); for (let k = 0; k < 6; k++) pc.step(1 / 30, 30); }
    else for (let k = 0; k < Math.round(x * 30); k++) pc.step(1 / 30, 30);
    player.rate = rate;
  },
  info: () => ({ t: +player.t.toFixed(2), ms: pc.buildMs, F: +player.act.T.F?.toFixed(1) }),
};
ui.ready();
const still = location.hash.match(/^#still=(spies|sixdays|day7)\/(\d+(?:\.\d+)?)$/);
if (still && Number.isFinite(+still[2])) {
  document.body.classList.add('cover-shot');
  const act = acts.find(act => act.id === still[1]);
  const time = Math.min(+still[2], act.T.end);
  window.__film.seek(time, act.id);
  player.playing = false;
  player.seek(time);
  pc.step(0);
  pc.step(0);
}
addEventListener('hashchange', () => {
  const index = destination();
  if (started && index >= 0) {
    if (document.body.classList.contains('cover-shot')) {
      document.body.classList.remove('cover-shot');
      pc.resume();
    }
    jump(index);
  }
});
