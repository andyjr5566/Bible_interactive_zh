// 衣櫃的使用教學：旁白講，箭頭指著真的按鈕，讀者自己按一次。每一步都等讀者，不自己往下走。
// 教學條和箭頭的樣子用故事那一套（story/shell.css 的 .story-ask、.story-point），這裡只管內容和位置。
import { WARDROBE } from '../data/narration.js';
import { cut } from '../story/say.js';

/** point：箭頭指哪裡。acts、drag：讀者做了什麼算完成。jump：做了就直接到下一步 */
export const TOURS = {
  walk: [
    { say: 'w-hi', main: '好，帶我看', skip: '我自己看' },
    { say: 'w-list', point: 'list', acts: ['step', 'feet'], jump: true },
    { say: 'w-card', point: 'card' },
    { say: 'w-turn', point: 'turn', drag: 40 },
    { say: 'w-view', point: 'view', acts: ['close', 'back'] },
    { say: 'w-play', point: 'play', acts: ['play'] },
    { say: 'w-tabs', point: 'tabs', acts: ['tab'] },
    { say: 'w-back', point: 'back', acts: ['story'], jump: true, main: '知道了' },
  ],
  compare: [{ say: 'w-compare', point: 'pick', main: '知道了', skip: '' }],
};
const KEYS = { walk: 'priestly-garments:wardrobe-guide', compare: 'priestly-garments:compare-guide' };

export const begin = tour => ({ tour, i: 0, done: false });

/** 讀者做了一件事以後，教學走到哪裡。沒有變就回傳原來那一個；看完或不看了是 null */
export function react(state, act, far = 0) {
  if (!state || act === 'tour-skip') return null;
  const steps = TOURS[state.tour], step = steps[state.i];
  const next = () => (state.i + 1 < steps.length ? { ...state, i: state.i + 1, done: false } : null);
  if (act === 'tour-next') return next();
  if (state.done || !(act === 'drag' ? far > step.drag : step.acts?.includes(act))) return state;
  return step.jump ? next() : { ...state, done: true };
}

/** 教學條上寫什麼、放哪些按鈕、箭頭指哪裡、旁白唸哪一段 */
export function view({ tour, i, done }) {
  const steps = TOURS[tour], step = steps[i];
  return {
    count: steps.length > 1 ? `第 ${i + 1} 步／共 ${steps.length} 步` : '',
    text: done ? '對，就是這樣' : WARDROBE[step.say],
    main: step.main ?? '下一個',
    skip: step.skip ?? '不看教學',
    say: done ? null : step.say,
    point: done ? 'main' : step.point ?? null,
    quiet: !done && !step.main && !!(step.acts || step.drag),   // 還有事要讀者做，「下一個」先不搶眼
  };
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const rect = (left, top, right, bottom) => ({ left, top, right, bottom });
const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** 箭頭站在目標的哪一邊：over 上面、below 下面、beside 左邊、after 右邊。box 是它佔的地方，晃動也算進去 */
export function arrowAt(target, side, size, screen) {
  const half = size / 2, long = size + 26;
  const x = clamp((target.left + target.right) / 2, half + 2, screen.width - half - 2);
  const y = clamp((target.top + target.bottom) / 2, half + 2, screen.height - half - 2);
  if (side === 'over') return { side, x, y: target.top, box: rect(x - half, target.top - long, x + half, target.top) };
  if (side === 'below') return { side, x, y: target.bottom, box: rect(x - half, target.bottom, x + half, target.bottom + long) };
  if (side === 'beside') return { side, x: target.left, y, box: rect(target.left - long, y - half, target.left, y + half) };
  return { side, x: target.right, y, box: rect(target.right, y - half, target.right + long, y + half) };
}

/** 教學條靠著這一區的下緣放，碰到不能蓋的東西就往上讓；放不下是 null */
export function barAt(zone, { width, height }, keep = [], gap = 8) {
  const left = (zone.left + zone.right - width) / 2;
  let top = zone.bottom - gap - height;
  for (const box of [...keep].sort((a, b) => b.bottom - a.bottom)) {
    if (hit(rect(left, top, left + width, top + height), box)) top = box.top - gap - height;
  }
  return top < zone.top + 4 ? null : { left, top };
}

const seen = new Set();   // 有些瀏覽器不准記，至少這次打開不再重複
function wasSeen(tour) {
  try { if (localStorage.getItem(KEYS[tour])) return true; } catch {}
  return seen.has(tour);
}
function remember(tour) {
  seen.add(tour);
  try { localStorage.setItem(KEYS[tour], '1'); } catch {}
}

/**
 * onStep(這一步指哪裡, 上一步指哪裡)：換步以前，讓衣櫃把畫面收拾好。onEnd(最後一步指哪裡)。
 * refresh()：請衣櫃重算取景，它會回頭叫 layout()。
 */
export function createTour(app, { audio, mobile, onStep, onEnd, refresh }) {
  const { speech } = audio;
  const $ = selector => app.querySelector(selector);
  const short = matchMedia('(max-height: 499px)');
  const small = matchMedia('(max-width: 899px) and (orientation: portrait), (max-height: 500px)');   // 和 shell.css 縮小箭頭的條件一樣
  app.insertAdjacentHTML('beforeend', `
    <div class="pg-ring" hidden aria-hidden="true"></div>
    <section class="story-ask pg-tour" aria-label="怎麼用" hidden>
      <span class="pg-tour-text"><small></small><p aria-live="polite"></p></span>
      <div><button class="main" data-act="tour-next"></button><button data-act="tour-skip"></button></div>
    </section>
    <div class="story-point" hidden aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 44 V8 M10 22 L24 6 L38 22"/></svg></div>`);
  const bar = $('.pg-tour'), main = bar.querySelector('.main'), skip = bar.querySelector('[data-act="tour-skip"]');
  const ring = $('.pg-ring'), arrow = $('.story-point'), canvas = $('.pg-canvas');
  let state = null, say = null, timer, top = Infinity, wide = 0, spot = 'scene';

  function hush() { say = null; speech.stop(); }
  // 旁白：下載好、可以出聲了才唸；唸過、切走分頁、不能播，都不再唸
  function talk() {
    if (!say) return;
    if (document.hidden) { hush(); return; }
    if (!audio.live()) return;
    if (speech.name !== say) {
      speech.load(say);
      const ready = speech.state(say);
      if (ready === 'failed' || (ready === 'ready' && !speech.start(say))) say = null;
    } else if (speech.time() == null || speech.state(say) === 'failed') hush();
  }

  function show() {
    const now = view(state);
    bar.querySelector('small').textContent = now.count;
    bar.querySelector('small').hidden = !now.count;
    // 一小句一小句包起來，換行才不會把一個詞拆開
    bar.querySelector('p').replaceChildren(...cut(now.text, /[，。、]/g).map(part => Object.assign(document.createElement('span'), { textContent: part })));
    main.textContent = now.main;
    skip.textContent = now.skip;
    skip.hidden = !now.skip;
    bar.classList.toggle('quiet', now.quiet);
    bar.classList.toggle('go', now.point === 'main' || !now.point);
    hush();
    say = now.say;
    const after = TOURS[state.tour][state.i + 1];
    if (say) speech.load(say);
    if (after) speech.load(after.say);
    talk();
  }

  const pointAt = s => (s ? TOURS[s.tour][s.i].point : undefined);
  function go(next) {
    if (next === state) return;
    const before = state;
    state = next;
    if (!next) {
      const focused = bar.contains(document.activeElement);
      clearInterval(timer);
      hush();
      remember(before.tour);
      for (const node of [bar, ring, arrow]) node.hidden = true;
      app.classList.remove('pg-touring', 'pg-tour-play');
      top = Infinity;
      onEnd(pointAt(before));
      if (focused) $('[data-act="guide"]').focus();
      refresh();
      return;
    }
    if (pointAt(before) !== pointAt(next) || before?.tour !== next.tour || !before) onStep(pointAt(next), pointAt(before));
    app.classList.add('pg-touring');
    app.classList.toggle('pg-tour-play', pointAt(next) === 'play');
    bar.hidden = false;
    show();
    refresh();
  }

  function start(tour) {
    clearInterval(timer);
    timer = setInterval(() => { talk(); refresh(); }, 120);
    state = null;
    go(begin(tour));
    main.focus({ preventScroll: true, focusVisible: false });
  }

  // 看得到的元件合起來佔的範圍
  function around(selector) {
    const boxes = [...app.querySelectorAll(selector)].map(node => node.getBoundingClientRect()).filter(box => box.width && box.height);
    return boxes.length ? rect(Math.min(...boxes.map(b => b.left)), Math.min(...boxes.map(b => b.top)),
      Math.max(...boxes.map(b => b.right)), Math.max(...boxes.map(b => b.bottom))) : null;
  }
  function title() {
    const node = $('.pg-card h1');
    if (!node) return null;
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  }

  const phone = () => (short.matches ? 'short' : mobile.matches ? 'tall' : 'wide');
  /** 這一步要圈起來的範圍、箭頭靠著誰、站哪一邊 */
  function aim(point) {
    const how = phone();
    if (point === 'list') { const box = around('.pg-list'); return box && { box, side: how === 'tall' ? 'below' : 'after' }; }
    if (point === 'card') {
      const box = around('.pg-card'), head = title();
      if (!box || !head) return null;
      return how === 'tall' ? { box, at: rect(head.left, head.top, head.right + 6, head.bottom), side: 'after' }
        : { box, at: rect(box.left, head.top, box.right, head.bottom), side: 'beside' };
    }
    if (point === 'view') { const box = around('[data-act="close"], [data-act="back"]'); return box && { box, side: 'over' }; }
    if (point === 'play') { const box = around('[data-act="play"]'); return box && { box, side: how === 'tall' ? 'over' : 'beside' }; }
    if (point === 'tabs') { const box = around('.pg-tabs button'); return box && { box, side: 'below' }; }
    if (point === 'back') {
      const box = around('[data-act="story"]'), tabs = around('.pg-tabs button');
      return { box, side: how !== 'tall' && box.left - tabs.right > 86 ? 'beside' : 'below' };
    }
    if (point === 'pick') {
      const box = around('.pg-compare-head select'), card = around('.pg-card');
      if (!box || box.top < card.top) return null;   // 捲上去看不到了
      return how === 'tall' ? { box, side: 'below' } : { box, at: { ...box, left: card.left }, side: 'beside' };
    }
    return null;
  }

  function layout() {
    if (!state) return;
    const { point } = view(state), how = phone(), screen = { width: innerWidth, height: innerHeight }, size = small.matches ? 44 : 54;
    const target = aim(pointAt(state)), goal = state.done ? null : target;
    let mark = target && arrowAt(target.at ?? target.box, target.side, size, screen);
    // 照做以後位置也不變，按鈕才不會跑掉；小手機上教學條擋著人的，就讓到說明卡那裡去
    const keep = target && !(state.done && how !== 'wide' && spot === 'scene') ? [target.box, mark.box] : [];

    // 手機上，人在畫面上半：教學條平常放在說明卡那裡，講說明卡的時候才移到人這邊
    const card = $('.pg-card'), open = app.classList.contains('pg-expanded');
    const zones = { scene: $('.pg-scene').getBoundingClientRect(), card: card.getBoundingClientRect() };
    zones.card = rect(zones.card.left, zones.card.top, zones.card.right, zones.card.bottom - parseFloat(getComputedStyle(card).paddingBottom));
    const onCard = pointAt(state) === 'card' || (pointAt(state) === 'pick' && how === 'short');
    const order = how === 'wide' ? ['scene'] : open ? ['card'] : onCard ? ['scene', 'card'] : ['card', 'scene'];
    let place, where;
    for (const name of [...order, order[0]]) {   // 都放不下，就回到第一個地方貼著下緣
      const room = zones[name].right - zones[name].left - 16;
      bar.classList.toggle('stacked', room < 420);
      bar.style.maxWidth = room + 'px';
      bar.style.minWidth = state.done && room >= 420 ? Math.min(wide, room) + 'px' : '';
      const sized = { width: bar.offsetWidth, height: bar.offsetHeight };
      // 說明卡展開時整張都是它，只避開標題
      place = barAt(zones[name], sized, open && name === 'card' ? [mark?.box].filter(Boolean) : keep);
      where = name;
      if (place) break;
      place = { left: (zones[name].left + zones[name].right - sized.width) / 2, top: Math.max(4, zones[name].bottom - 8 - sized.height) };
    }
    if (!state.done) { wide = bar.offsetWidth; spot = where; }
    bar.style.left = Math.round(place.left) + 'px';
    bar.style.top = Math.round(place.top) + 'px';
    top = where === 'scene' && place.top - zones.scene.top > 100 ? place.top - 6 : Infinity;   // 剩下太矮就不讓，不然人會縮得很小
    app.style.setProperty('--pg-tour-room', (where === 'card' ? zones.card.bottom - place.top : 0) + 'px');

    if (point === 'turn' && $('.pg-views').offsetParent) {   // 人不是網頁元件，照取景算他站在哪裡
      const { scene } = zones, bottom = Math.min(scene.bottom, top), tall = bottom - scene.top, x = (scene.left + scene.right) / 2;
      mark = arrowAt(rect(x - tall * .22, scene.top + tall * .2, x + tall * .22, scene.top + tall * .7), 'beside', size, screen);
    }
    if (point === 'main') {
      const button = main.getBoundingClientRect(), box = bar.getBoundingClientRect();
      mark = bar.classList.contains('stacked') ? arrowAt(button, 'beside', size, screen) : arrowAt({ ...rect(button.left, box.top, button.right, box.bottom) }, 'over', size, screen);
    }
    arrow.hidden = !mark;
    if (mark) {
      arrow.style.transform = `translate(${Math.round(mark.x)}px, ${Math.round(mark.y)}px)`;
      arrow.className = 'story-point ' + mark.side;
    }
    ring.hidden = !goal;
    if (goal) {
      const { box } = goal, left = Math.max(2, box.left - 4), up = Math.max(2, box.top - 4);
      ring.style.transform = `translate(${left}px, ${up}px)`;
      ring.style.width = Math.min(screen.width - 2, box.right + 4) - left + 'px';
      ring.style.height = Math.min(screen.height - 2, box.bottom + 4) - up + 'px';
    }
  }

  // 按著人拖
  const controller = new AbortController(), signal = controller.signal;
  let from = null;
  canvas.addEventListener('pointerdown', event => { from ??= event; }, { signal });
  canvas.addEventListener('pointermove', event => {
    if (from?.pointerId === event.pointerId) saw('drag', Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY));
  }, { signal });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { from = null; }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }, { signal });

  function saw(act, far) { if (state) go(react(state, act, far)); }

  return {
    start, saw, layout,
    offer(tour) { if (!state && !wasSeen(tour)) start(tour); },
    skip() { saw('tour-skip'); },
    get name() { return state?.tour; },
    /** 教學條的上緣，在它下面的人看不到；沒有擋到人是 Infinity */
    get top() { return top; },
    dispose() { controller.abort(); clearInterval(timer); hush(); state = null; },
  };
}
