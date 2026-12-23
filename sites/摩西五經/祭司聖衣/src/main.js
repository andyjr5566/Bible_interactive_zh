import { createBackMenu } from '../../../../shared/backMenu.ts';
import { createWardrobe } from './three/wardrobe.js';
import { createAudio } from './audio.js';
import { SETS, PIECES } from './data/pieces.js';
import { outfit, whole, dress, parseHash, writeHash, selectStep, moveStep, playStep } from './ui/state.js';
import { pieceCard, wholeCard, compareCard, numberedSteps } from './ui/cards.js';
import { createTour } from './ui/tour.js';
import './style.css';

const base = import.meta.env.BASE_URL;
let wardrobeAudio, wardrobeBack;
export function mountWardrobe(app, { hash = location.hash, onClose = () => {} } = {}) {
app.classList.add('pg-wardrobe');
const controller = new AbortController();
const signal = controller.signal;
app.innerHTML = `
  <canvas class="pg-canvas"></canvas>
  <header class="pg-toolbar">
    <div class="pg-brand"><span>進幔子以前</span></div>
    <nav class="pg-tabs">${SETS.map(set => `<button data-act="tab" data-value="${set.id}">${set.name}</button>`).join('')}</nav>
    <div class="pg-tools">
      <button data-act="story">回到故事</button><button data-act="compare">兩套一起看</button><button data-act="guide">怎麼用</button>
      <button data-act="sound" aria-label="聲音" aria-pressed="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z"/><path class="pg-waves" d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/><path class="pg-mute" d="m16 9 5 6m0-6-5 6"/>
        </svg><span>聲音</span>
      </button>
    </div>
  </header>
  <aside class="pg-rail"><p class="pg-who"></p><nav class="pg-list"></nav></aside>
  <div class="pg-stage">
    <div class="pg-scene"><div class="pg-status" role="status">
      <span>正在拿衣服</span><progress max="1" value="0"></progress>
    </div></div>
    <div class="pg-views">
      <button data-act="solo" aria-pressed="false">單獨看</button>
      <button data-act="close" aria-pressed="false">看織紋</button>
      <button data-act="back" aria-pressed="false">看背面</button>
    </div>
  </div>
  <aside class="pg-card">
    <button class="pg-expand" data-act="expand" aria-expanded="false">展開</button>
    <div class="pg-card-body"></div>
  </aside>
  <div class="pg-playbar">
    <button data-act="prev">上一件</button>
    <button class="pg-primary" data-act="play">穿給我看</button>
    <button data-act="next">下一件</button>
  </div>`;

const $ = selector => app.querySelector(selector);
const buttons = action => app.querySelectorAll(`button[data-act="${action}"]`);
const button = action => buttons(action)[0];
wardrobeBack ??= createBackMenu();
wardrobeBack.open = false;
$('.pg-brand').prepend(wardrobeBack);
const mobile = matchMedia('(max-width: 899px) and (min-height: 500px)');
const rail = $('.pg-list');
const card = $('.pg-card-body');
const scene = $('.pg-scene');
const status = $('.pg-status');
const audio = wardrobeAudio ??= createAudio(base + 'audio/');
audio.load(['cloth', 'bell']);

let sound = true;
try { sound = localStorage.getItem('priestly-garments:sound') !== '0'; } catch {}
audio.setOn(sound);
let state = parseHash(hash);
let expanded = false, playing = false, failed = false;
const REST = 700;   // 穿好一件，停這麼久就換下一件；想細看的人會按暫停
let timer, remaining = 0, started = 0, arrived = false;
let cardKey, railKey, frameKey, stage, tour, greeted;
let lift = 0, lifting = 0;   // 教學條擋到人多高，取景慢慢往上讓，人才不會跳一下

function pressed(element, on) {
  element.setAttribute('aria-pressed', String(on));
}

function current(element, on) {
  if (on) element.setAttribute('aria-current', 'true');
  else element.removeAttribute('aria-current');
}

function renderRail() {
  const set = outfit(state.set);
  const key = set.id + mobile.matches;
  if (key !== railKey) {
    railKey = key;
    $('.pg-who').textContent = set.who;
    const row = (index, name, thumb, number = '') => `<button class="pg-row ${number === '' && index < set.steps.length ? 'pg-sub' : ''}"
      data-act="step" data-value="${index}"><span class="pg-thumb"><img src="${base}thumbs/${thumb}.webp" alt="" width="40" height="40"></span>
      <span class="pg-number">${number}</span><span class="pg-row-name">${name}</span></button>`;
    const rows = numberedSteps(set).map((step, i) => row(i, PIECES[step.p].name, step.m[0] || 'urim', step.number)).join('');
    const all = row(set.steps.length, '整套', 'set-' + set.id);
    rail.innerHTML = (mobile.matches ? all + rows : rows + all) + '<button class="pg-feet" data-act="feet">鞋子呢？</button>';
  }
  for (const item of rail.querySelectorAll('.pg-row')) {
    const index = Number(item.dataset.value);
    item.classList.toggle('pg-worn', index <= state.step);
    current(item, !state.feet && index === state.step);
  }
  current(rail.querySelector('.pg-feet'), state.feet);
  if (mobile.matches && state.view === 'dress') {
    const current = rail.querySelector('[aria-current]');
    const a = current.getBoundingClientRect(), b = rail.getBoundingClientRect();
    if (a.left < b.left) rail.scrollLeft += a.left - b.left;
    else if (a.right > b.right) rail.scrollLeft += a.right - b.right;
  }
}

function render() {
  const comparing = state.view === 'compare';
  const set = outfit(state.set);
  const id = state.feet ? 'feet' : set.steps[state.step]?.p;
  app.classList.toggle('pg-comparing', comparing);
  app.classList.toggle('pg-expanded', expanded && !comparing);
  for (const tab of buttons('tab')) current(tab, !comparing && tab.dataset.value === state.set);
  button('compare').textContent = comparing ? '回到一套' : '兩套一起看';
  pressed(button('sound'), sound);
  if (!comparing) renderRail();

  const key = comparing ? `compare/${state.left}/${state.right}` : `${set.id}/${id || 'all'}`;
  if (key !== cardKey) {
    cardKey = key;
    card.innerHTML = comparing ? compareCard(state) : id ? pieceCard(id) : wholeCard(set);
    card.scrollTop = 0;
  }
  button('expand').textContent = expanded ? '收起' : '展開';
  button('expand').setAttribute('aria-expanded', String(expanded));
  for (const gem of buttons('gem')) pressed(gem, Number(gem.dataset.value) === state.gem);
  for (const option of buttons('ephod')) pressed(option, option.dataset.value === state.ephod);
  if (id === 'ephod' && !comparing) $('#pg-variant-by').textContent = PIECES.ephod.variants.find(v => v.id === state.ephod).by;
  for (const row of buttons('slot')) pressed(row, row.dataset.value === state.slot);

  button('solo').hidden = !id || state.feet;
  button('back').hidden = state.feet || id === 'urim';
  for (const [action, off, on] of [['solo', '單獨看', '穿在身上'], ['close', '看織紋', '拉遠'], ['back', '看背面', '看正面']]) {
    const control = button(action);
    control.textContent = state[action] ? on : off;
    pressed(control, state[action]);
  }
  button('prev').disabled = state.step === 0;
  button('next').disabled = !state.feet && state.step === whole(state.set);
  button('play').textContent = playing ? '暫停' : '穿給我看';
}

function frame() {
  tour?.layout();
  const rect = scene.getBoundingClientRect(), canvas = $('.pg-canvas').getBoundingClientRect();
  app.style.setProperty('--pg-header-height', $('.pg-toolbar').getBoundingClientRect().height + 'px');
  app.style.setProperty('--pg-footer-height', $('.pg-playbar').getBoundingClientRect().height + 'px');
  const want = Math.max(0, rect.bottom - (tour?.top ?? Infinity));
  if (Math.abs(want - lift) < 1) lift = want;
  else lifting ||= requestAnimationFrame(() => { lifting = 0; lift += (want - lift) * .2; frame(); });
  const edges = { left: rect.left - canvas.left, top: rect.top - canvas.top,
    right: canvas.right - rect.right, bottom: canvas.bottom - rect.bottom + lift };
  const key = Object.values(edges).join(',');
  if (stage && rect.width && rect.height && key !== frameKey) {
    frameKey = key;
    stage.frame(edges);
  }
}

function change(next, animate = false) {
  state = next;
  if (state.view !== 'compare' && tour?.name === 'compare') tour.skip();
  if (playing) arrived = failed;
  render();
  frame();
  try { history.replaceState(null, '', writeHash(state)); } catch {}   // 有些內嵌的畫面不准改網址
  stage?.set(state, { animate });
}

function stop() {
  playing = false;
  clearTimeout(timer);
  timer = undefined;
  button('play').textContent = '穿給我看';
}

function advance() {
  if (!playing || document.hidden || remaining > 0 || !arrived) return;
  showPlaying(playStep(state));
}

function schedule() {
  if (!playing || document.hidden || !arrived) return;
  clearTimeout(timer);
  if (remaining <= 0) { advance(); return; }
  started = performance.now();
  timer = setTimeout(() => {
    timer = undefined;
    remaining = 0;
    advance();
  }, remaining);
}

function showPlaying(next) {
  clearTimeout(timer);
  timer = undefined;
  if (next.step === whole(next.set)) {
    stop();
    change(next, false);
    return;
  }
  remaining = failed ? 2500 : REST;
  arrived = failed;
  change(next, true);
  schedule();
}

function play() {
  if (playing) { stop(); return; }
  playing = true;
  showPlaying(playStep(state, true));
}

function manual(next, animate = true) {
  stop();
  change(next, animate);
}

function compare(pair = false) {
  expanded = false;
  if (state.view === 'compare') manual({ ...state, view: 'dress', slot: null }, false);
  else manual({ ...state, view: 'compare', left: pair ? 'high' : state.set,
    right: pair || state.set !== 'yom' ? 'yom' : 'high', slot: null }, false);
}

// 教學換到下一步以前，把畫面收拾到看得到要指的東西
function beforeStep(point, last) {
  const halfway = last === 'play' || playing;   // 播到一半就往下走，人會只穿一半：穿回整套
  if (point === undefined || point === 'play' || last === 'play') stop();
  if (point !== 'card') expanded = false;
  let next = state;
  if (point !== 'pick' && state.view === 'compare') next = { ...next, view: 'dress', slot: null };
  if ((point === 'view' || last === 'view') && (state.close || state.back)) next = { ...next, close: false, back: false };
  if (next !== state) change(next); else render();
  // 等旁白先開口再穿：整套還沒下載過的話，同時抓會讓旁白晚好幾秒
  const half = state;
  if (halfway && !playing && half.step !== whole(half.set)) {
    setTimeout(() => { if (state === half && !playing) change(selectStep(half, whole(half.set))); }, 300);
  }
}

function onError(kind) {
  failed = true;
  status.hidden = false;
  status.querySelector('span').textContent = kind === 'load' ? '有些衣服沒有拿到，請重新整理。' : '這台裝置顯示不出立體畫面，文字還是可以看。';
  status.querySelector('progress').hidden = true;
  arrived = true;
  schedule();
}

const random = (a, b) => a + Math.random() * (b - a);
stage = createWardrobe($('.pg-canvas'), {
  base,
  onLoad(ratio) {
    if (failed) return;
    status.hidden = false;
    status.querySelector('progress').value = ratio;
  },
  onReady() {
    document.documentElement.dataset.ready = '1';
    failed = false;
    status.hidden = true;
    status.querySelector('span').textContent = '正在拿衣服';
    status.querySelector('progress').hidden = false;
    if (greeted !== state.view) { greeted = state.view; tour.offer(greeted === 'compare' ? 'compare' : 'walk'); }   // 第一次打開才帶
  },
  onError,
  onArrive() { arrived = true; schedule(); },
  onSound(name) {
    if (name === 'cloth') audio.play(name, { gain: .35, rate: random(.9, 1.1) });
    if (name === 'bell') for (let i = 0; i < 7; i++) audio.play(name, {
      gain: random(.08, .22), rate: random(1.5, 2.1), pan: random(-.5, .5), when: random(0, .5),
    });
  },
});

tour = createTour(app, { audio, mobile, refresh: frame, onStep: beforeStep,
  onEnd(point) { if (point === 'view' && (state.close || state.back)) change({ ...state, close: false, back: false }); } });

app.addEventListener('error', event => {
  if (event.target.matches('img')) event.target.style.visibility = 'hidden';
}, true);

app.addEventListener('click', event => {
  const target = event.target.closest('button[data-act]');
  if (!target) return;
  const { act, value } = target.dataset;
  tour.saw(act);
  switch (act) {
    case 'guide': tour.start(state.view === 'compare' ? 'compare' : 'walk'); break;
    case 'story': onClose(); break;
    case 'tab': expanded = false; manual(dress(value), false); break;
    case 'step': manual(selectStep(state, Number(value))); break;
    case 'feet': manual(selectStep(state, whole(state.set), true)); break;
    case 'prev': manual(moveStep(state, -1)); break;
    case 'next': manual(moveStep(state, 1)); break;
    case 'play': play(); break;
    case 'compare': compare(); break;
    case 'pair': compare(true); break;
    case 'solo': case 'close': case 'back': change({ ...state, [act]: !state[act] }); break;
    case 'ephod': change({ ...state, ephod: value }); break;
    case 'gem': change({ ...state, gem: state.gem === Number(value) ? null : Number(value) }); break;
    case 'slot': change({ ...state, slot: state.slot === value ? null : value }); break;
    case 'expand': expanded = !expanded; render(); frame(); break;
    case 'sound': sound = !sound; audio.setOn(sound); pressed(target, sound); break;
    case 'reference': {
      const open = target.getAttribute('aria-expanded') === 'true';
      target.setAttribute('aria-expanded', String(!open));
      target.nextElementSibling.hidden = open;
      break;
    }
  }
});

card.addEventListener('change', event => {
  const side = event.target.dataset.side;
  if (side) change({ ...state, [side]: event.target.value, slot: null });
});

const unlock = () => audio.unlock();
if (navigator.userActivation?.hasBeenActive) unlock();   // 從故事點進來的，旁白可以直接開口
window.addEventListener('pointerdown', unlock, { capture: true, signal });
window.addEventListener('keydown', unlock, { capture: true, signal });
window.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') { if (tour.name) tour.skip(); else onClose(); } else if (state.view === 'dress') {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (event.target.closest?.('select')) return;
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      if (button(direction === -1 ? 'prev' : 'next').disabled) return;
      manual(moveStep(state, direction));
    } else if (event.code === 'Space') {
      if (event.target.closest?.('button, a, select, summary')) return;
      play();
    } else return;
  } else return;
  event.preventDefault();
}, { signal });

document.addEventListener('visibilitychange', () => {
  if (!playing) return;
  if (document.hidden) {
    if (timer !== undefined) remaining = Math.max(0, remaining - (performance.now() - started));
    clearTimeout(timer);
    timer = undefined;
  } else schedule();
}, { signal });

mobile.addEventListener('change', () => { expanded = false; render(); frame(); }, { signal });
window.addEventListener('resize', () => { stage?.resize(); frame(); }, { signal });
const observer = new ResizeObserver(frame); observer.observe(scene);

if (import.meta.env.DEV) window.__stage = stage;   // 做縮圖用
change(state, false);

return {
  navigate(hash) { expanded = false; manual(parseHash(hash), false); },
  dispose() {
    stop();
    cancelAnimationFrame(lifting);
    tour.dispose();
    controller.abort();
    observer.disconnect();
    audio.silence();
    stage.dispose();
    if (import.meta.env.DEV) delete window.__stage;
    app.replaceChildren();
    app.classList.remove('pg-wardrobe', 'pg-comparing', 'pg-expanded', 'pg-touring', 'pg-tour-play');
  },
};
}
