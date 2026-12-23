import { createBackMenu } from '../../../../../shared/backMenu.ts';
import { ACTS, BEATS, STORY_CREDIT } from '../data/story.js';
import { splitVerse } from '../split.js';
import { createAudio } from '../audio.js';
import { initialState, seek, step, move, tick, tap, hands, crossedCues, storyHash, indexFromHash } from './player.js';
import { guide } from './guide.js';
import { cut, phrases } from './say.js';
import './shell.css';

const base = import.meta.env.BASE_URL;
const modules = import.meta.glob(['./time.js', './stage.js', './beats.js'], { eager: true });
const fallbackItems = ACTS.flatMap(act => [
  { id: 'act' + act.n, kind: 'act', act: act.n, D: 12, src: act },
  ...BEATS.filter(beat => beat.act === act.n).map(beat => ({
    id: String(beat.n), kind: 'beat', act: act.n, D: 12, src: beat,
  })),
]);
const { ITEMS = fallbackItems, windows = item => ({
  verse: item.src.v ? [item.src.lineFirst || 0, item.src.line && !item.src.lineFirst ? 7 : 12] : [0, 0],
  line: item.src.line ? [item.src.lineFirst ? 0 : item.src.v ? 7 : 0, item.src.lineFirst || 12] : [0, 0],
}) } = modules['./time.js'] || {};

function fakeStage({ canvas, onReady }) {
  const ctx = canvas.getContext('2d');
  let id, t, edges = {};
  function draw() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    const { left = 0, right = 0, top = 0, bottom = 0 } = edges;
    ctx.fillStyle = '#20170f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = '24px serif';
    ctx.fillStyle = '#d3a24a';
    ctx.textAlign = 'center';
    ctx.fillText(id + ' · ' + Number(t || 0).toFixed(1), (canvas.width + left - right) / 2, (canvas.height + top - bottom) / 2);
  }
  onReady();
  return { show(next, seconds) { id = next; t = seconds; draw(); }, frame(value) { edges = value; draw(); },
    prepare() {}, playing() {}, resize: draw, setActive() {}, dispose() {} };
}

const createStage = modules['./stage.js']?.createStoryStage && modules['./beats.js']?.STAGE
  ? modules['./stage.js'].createStoryStage : fakeStage;
const numerals = '一二三四五六七';
const actName = act => '第' + numerals[act.n - 1] + '幕　' + act.name;
const citation = text => text.replace(/^出/, '出埃及記 ').replace(/^利/, '利未記 ').replace(/^民/, '民數記 ');
const categories = { a: '照經文', b: '照古人或學者的說法', c: '我們自己選的', d: '從經文推想' };
const within = (t, range) => range && range[1] > range[0] && t >= range[0] && t < range[1];
const unit = value => Math.max(0, Math.min(1, value));

const SPEEDS = [.75, 1, 1.25, 1.5, 2], speedName = value => (value === 1 ? '正常速度' : value + ' 倍');

export function mountStory(root, { onWardrobe }) {
  root.innerHTML = `
    <canvas class="story-canvas"></canvas><div class="story-video" hidden></div><div class="story-labels"></div>
    <div class="story-shade"></div>
    <header class="story-toolbar">
      <div class="story-brand"><span>進幔子以前</span></div>
      <nav class="story-acts" aria-label="七幕故事">${ACTS.map(act => `<button data-go="act${act.n}">${act.name}</button>`).join('')}</nav>
      <button class="story-menu-toggle" aria-expanded="false" aria-controls="story-menu"></button>
      <div class="story-tools"><button data-action="wardrobe">衣櫃</button><button data-action="sound" aria-pressed="true">聲音</button></div>
      <nav id="story-menu" class="story-menu" hidden aria-label="所有幕與拍">${ACTS.map(act => `
        <section><button data-go="act${act.n}">${actName(act)}</button><div>${BEATS.filter(b => b.act === act.n).map(b => `<button data-go="${b.n}">${b.title}</button>`).join('')}</div></section>`).join('')}</nav>
    </header>
    <article class="story-copy"></article>
    <p class="story-sub" hidden></p>
    <aside class="story-card" hidden><h2></h2><p></p><small></small><div><button data-action="spot-next">看下一樣</button><button data-action="card">看好了</button></div></aside>
    <div class="story-ask" hidden><p aria-live="polite"></p><div><button class="main" data-ask="main"></button><button data-ask="other"></button></div></div>
    <div class="story-point" hidden aria-hidden="true"><i></i><svg viewBox="0 0 48 48"><path d="M24 44 V8 M10 22 L24 6 L38 22"/></svg></div>
    <footer class="story-footer">
      <div class="story-progress" aria-label="故事進度">${ACTS.map(act => `
        <div class="story-segment" data-act="${act.n}"><span class="story-fill"></span>${ITEMS.filter(i => i.act === act.n).map(i => `<button data-go="${i.id}" title="${i.src.title || actName(act)}" aria-label="${i.src.title || actName(act)}"></button>`).join('')}</div>`).join('')}</div>
      <div class="story-controls"><button data-action="prev">上一步</button><button data-action="play" aria-pressed="false">播放</button><button data-action="next">下一步</button><div class="story-speed"><button data-action="speed" aria-haspopup="true" aria-expanded="false"></button><div class="story-speeds" hidden role="menu" aria-label="播放速度">${SPEEDS.map(v => `<button data-speed="${v}" role="menuitemradio">${speedName(v)}</button>`).join('')}</div></div><button class="story-fold" data-action="fold"></button><button data-action="basis">根據</button></div>
    </footer>
    <dialog class="story-basis" aria-labelledby="story-basis-title"><header><h2 id="story-basis-title">根據</h2><button data-action="dismiss" aria-label="關閉根據">關閉</button></header><div class="story-evidence"></div><div class="story-legend">${Object.entries(categories).map(([key,title]) => `<span><i class="pg-dot pg-dot-${key}"></i>${title}</span>`).join('')}</div><small>${STORY_CREDIT}</small></dialog>
    <div class="story-status" role="status"></div>`;
  const $ = selector => root.querySelector(selector);
  const action = name => $('[data-action="' + name + '"]');
  const canvas = $('.story-canvas'), copy = $('.story-copy'), dialog = $('.story-basis');
  const bar = $('.story-controls [data-action="play"]');
  const menu = $('.story-menu'), menuToggle = $('.story-menu-toggle');
  $('.story-brand').prepend(createBackMenu());
  const audio = createAudio(base + 'audio/');
  const sounds = ['bell', 'cloth', 'fire', 'hammer', 'cut', 'loom', 'step', 'bgm'];
  audio.load(sounds);
  let sound = true;
  try { sound = localStorage.getItem('priestly-garments:sound') !== '0'; } catch {}
  action('sound').setAttribute('aria-pressed', String(sound));

  let folded = false; try { folded = localStorage.getItem('priestly-garments:text') === '0'; } catch {}   // 手機：文字收起來，只看畫面
  let speed = 1, music, trial = false, resume = null, openSpot = null, voiceWait = 0;
  // ask：故事停下來等讀者，按了繼續才往下走。trial：讀者自己動手中。cue：等的時候要唸的那一句提示
  let ask = null, cue = null, asked = '', stuck = 0, lastSaid = 0, scrubAt = -1e4, wake = 0;
  const heard = new Set();
  try { speed = SPEEDS.find(v => String(v) === localStorage.getItem('priestly-garments:speed')) ?? 1; } catch {}
  const sub = $('.story-sub'), card = $('.story-card'), point = $('.story-point'), askBar = $('.story-ask'), speeds = $('.story-speeds');
  let state = initialState(), h = 0, active = true, previousItem = -1, loop, basisTrigger, ready = false, waited = 0, broken = false, poster = false, shownPoster = false, tallOf = '';   // poster：剛打開，畫面停著，等讀者按開始
  let raf = 0, last = 0, clock = 0, velocity = 0, wheelAt = 0, origin = 0, direction = 1, touch = null, stagePlaying;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = createStage({
    canvas, video: $('.story-video'), labels: $('.story-labels'), base,
    staging: modules['./beats.js']?.STAGE || {},
    onLoad() { if (!ready) $('.story-status').textContent = '正在預備畫面'; },
    onReady() { ready = true; waited = 0; broken = false; $('.story-status').textContent = ''; document.documentElement.dataset.ready = '1'; },
    onError() { broken = true; $('.story-status').textContent = '這個畫面無法顯示，仍可繼續閱讀。'; },
  });

  function setSpeed(value) {
    speed = value; audio.speech.speed(value); stage.rate?.(value);
    const button = action('speed'); button.textContent = value === 1 ? '速度' : value + ' 倍'; button.setAttribute('aria-label', '播放速度，現在是' + speedName(value));
    for (const node of speeds.children) node.setAttribute('aria-checked', String(Number(node.dataset.speed) === value));
    try { localStorage.setItem('priestly-garments:speed', String(value)); } catch {}
  }
  function showSpeeds(open) { speeds.hidden = !open; action('speed').setAttribute('aria-expanded', String(open)); }

  // 旁白照著這一段的時間唸；唸到第幾秒由聲音決定，畫面跟著它
  function speak(item, dt) {
    const { speech } = audio;
    if (!audio.live() || document.hidden) { speech.stop(); return null; }
    if (ask) {   // 等讀者的時候，只唸提示
      if (!cue) { speech.stop(); return null; }
      if (speech.name !== cue) { speech.load(cue); const ready = speech.state(cue); if (ready === 'failed' || (ready === 'ready' && !speech.start(cue))) cue = null; }
      else if (speech.time() == null || speech.state(cue) === 'failed') { speech.stop(); cue = null; }
      return null;
    }
    const on = item.talk && state.mode !== 'hold' && state.t >= item.talk[0] && state.t < item.talk[1] - .05;
    if (!on) { speech.stop(); voiceWait = stuck = 0; return null; }
    if (speech.name !== item.id) {
      speech.load(item.id); stuck = 0;
      if (speech.state(item.id) === 'loading') return 'wait';
      if (speech.state(item.id) !== 'ready' || !speech.start(item.id, state.t - item.talk[0])) return null;
      return 'wait';
    }
    if (speech.state(item.id) === 'failed') return null;
    if (speech.halted()) { speech.stop(); state = { ...state, mode: 'hold' }; return null; }
    const now = speech.time();
    // 聲音卡住超過兩秒，就不等它，讓故事和字幕自己往下走
    stuck = now != null && now === lastSaid ? stuck + dt : 0; lastSaid = now;
    if (stuck > 2) { speech.fail(item.id); return null; }
    return now == null ? null : item.talk[0] + now;
  }
  function hint(name) { if (heard.has(name)) return; heard.add(name); cue = name; audio.speech.load(name); }
  function playMusic(item, talking) {
    if (!audio.live()) return;
    music ??= audio.loop('bgm', { gain: 0, period: 69.5 });
    music.level(state.mode === 'hold' ? 0 : item.music * (talking ? .2 : .42), 1.2);
  }

  // 主角要放在哪一塊：讓開文字和按鈕。手機的文字是疊在畫面上的，只替它留固定一塊，換段時鏡頭才不會跳
  function frame(smooth = false) {
    const rect = copy.getBoundingClientRect(), head = $('.story-toolbar').getBoundingClientRect(), foot = innerHeight - $('.story-footer').getBoundingClientRect().top;
    root.style.setProperty('--foot', foot + 'px');
    const portrait = matchMedia('(max-width: 899px) and (orientation: portrait)').matches, small = portrait || innerHeight <= 500;
    const top = small ? $('.story-tools').getBoundingClientRect().bottom + 4 : head.bottom;
    const bare = folded && !root.classList.contains('story-poster');
    if (portrait) stage.frame({ left: 0, right: 0, top, bottom: foot + (bare ? 96 : 176) }, smooth);
    else stage.frame({ left: small && bare ? 0 : rect.right - (small ? 26 : 0), right: 0, top, bottom: foot + (small ? ITEMS[state.i].src.spots ? 60 : 26 : ITEMS[state.i].say ? 44 : 0) }, smooth);
  }
  function fold(value) {
    folded = value;
    try { localStorage.setItem('priestly-garments:text', value ? '0' : '1'); } catch {}
    showFold(); fitVerse(); frame(true); render();
  }
  function showFold() {
    root.classList.toggle('story-folded', folded);
    const button = action('fold'); button.textContent = folded ? '看經文' : '收起文字'; button.disabled = !ITEMS[state.i].src.v; button.setAttribute('aria-expanded', String(!folded));
  }
  function refreshLoop() {
    loop?.stop(); loop = null;
    const value = ITEMS[state.i].loop;
    if (active && !document.hidden && value && sounds.includes(value.name)) loop = audio.loop(value.name, { gain: value.gain });
  }
  // 經文優先在標點後面換行；有一小句比一行還長、或手機上整段太長，就照平常換行
  function fitVerse() {
    const quote = copy.querySelector('blockquote'), text = quote?.textContent; if (!text) return;
    const box = getComputedStyle(copy), room = copy.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight), size = parseFloat(getComputedStyle(quote).fontSize);
    const longest = Math.max(...cut(text, /[，。、；：？！]/g).map((part) => [...part].length));
    quote.classList.toggle('long', longest * size > room || text.length > 34 && (innerWidth < 900 || innerHeight < 500));
  }
  function enter() {
    const item = ITEMS[state.i], src = item.src, act = ACTS[item.act - 1];
    previousItem = state.i; shownPoster = poster;
    for (const near of [1, 2]) if (ITEMS[state.i + near]) stage.prepare(ITEMS[state.i + near].id);
    for (const near of [item, ITEMS[state.i + 1]]) if (near?.talk) audio.speech.load(near.id);
    root.classList.toggle('story-told', !!item.say);
    if (active) {
      try { history.replaceState(null, '', storyHash(item)); } catch {}
    }
    refreshLoop();
    root.classList.toggle('story-intro', item.kind === 'act'); root.classList.toggle('story-poster', poster && item.kind === 'act' && item.act === 1);
    menuToggle.innerHTML = `<small>第${numerals[act.n - 1]}幕　</small>${act.name}`;
    for (const button of root.querySelectorAll('[data-go]')) {
      if (button.dataset.go === item.id || (button.closest('.story-acts') && button.dataset.go === 'act' + item.act)) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    if (item.kind === 'act') {
      copy.innerHTML = poster && item.act === 1 ? `<h1>進幔子以前</h1><p class="story-why">以前的大祭司，要準備好哪些東西，才可以進到至聖所？</p><button class="story-start" data-action="play">開始</button>`
        : item.say ? `<p class="story-kicker">第${numerals[item.act - 1]}幕</p><h1>${act.name}</h1><button class="story-start" data-action="play" hidden>開始</button>`
        : `<p class="story-kicker">第${numerals[item.act - 1]}幕</p><h1>${act.name}</h1><p class="story-when">${act.when}</p><p class="story-why">${act.why}</p><dl class="story-words">${act.words.slice(0, 4).map(([word, meaning]) => `<div><dt>${word}</dt><dd>${meaning}</dd></div>`).join('')}</dl><button class="story-start" data-action="play" hidden>開始</button>`;
    } else {
      const parts = splitVerse(src.v?.[1], src.solemn);
      copy.innerHTML = `<p class="story-kicker">${src.title}</p><div class="story-verse" hidden><blockquote>${parts.map(part => `<span class="${part.solemn ? 'story-solemn' : ''}">${part.text}</span>`).join('')}</blockquote><small>${src.v ? citation(src.v[0]) : ''}</small></div>
      <div class="story-line" hidden><p>${src.line || ''}</p>${src.guess ? '<button class="story-guess" data-action="basis">從經文推想</button>' : ''}</div>
      <div class="story-extras">${src.hands && !item.say ? `<button class="story-hand" data-action="hand">${src.hands.label}</button>` : ''}${src.open && !item.say ? `<button data-action="open">${src.openText}</button>` : ''}${src.guess && item.say ? '<button class="story-guess" data-action="basis">從經文推想</button>' : ''}${src.link && !item.say ? `<a href="${src.link[1]}" target="_blank" rel="noopener">${src.link[0]}</a>` : ''}</div>
      <div class="story-end" hidden><button data-go="act1">重新看</button><button data-action="wardrobe">打開衣櫃</button></div>`;
    }
    showFold(); fitVerse(); frame(small());
  }
  function render() {
    const item = ITEMS[state.i], src = item.src, t = state.t;
    if (previousItem !== state.i || shownPoster !== poster) enter();
    if (item.kind === 'act') {
      const words = copy.querySelectorAll('.story-words > div');
      words.forEach((word, i) => { word.style.opacity = reduced.matches || poster ? 1 : unit((t - item.D * (.25 + i * .13)) / .55); });
      $('.story-start').hidden = !poster;
    } else {
      const ranges = windows(item);
      const verse = $('.story-verse'), line = $('.story-line');
      const atEnd = t === item.D;
      const visualTime = atEnd ? Math.max(0, t - .001) : t;
      const late = verse.hidden; verse.hidden = !src.v || !within(visualTime, ranges.verse);
      // 經文出來時，標題慢慢讓上去，不要跳一下
      if (late && !verse.hidden && t > ranges.verse[0] && t < ranges.verse[0] + 1 && small() && !folded && !reduced.matches) verse.animate([{ height: 0, overflow: 'hidden' }, { height: verse.offsetHeight + 'px', overflow: 'hidden' }], { duration: 420, easing: 'ease-out' });
      line.hidden = !src.line || !within(visualTime, ranges.line);
      for (const [node, range] of [[verse, ranges.verse], [line, ranges.line]]) {
        if (!node.hidden) node.style.opacity = reduced.matches || poster ? 1 : Math.min(unit((t - range[0]) / .4), range[1] === item.D ? 1 : unit((range[1] - t) / .4));
      }
      if (!verse.hidden) {
        const spans = [...verse.querySelectorAll('blockquote span')];
        const normal = spans.filter(span => !span.classList.contains('story-solemn'));
        const solemn = spans.find(span => span.classList.contains('story-solemn'));
        const spanTime = Math.max(.4, (ranges.verse[1] - ranges.verse[0]) * .62);
        const elapsed = t - ranges.verse[0];
        // 旁白照著唸的經文，唸到哪裡、字就亮到哪裡
        const read = item.say?.filter(x => x.quote) ?? [], from = read[0]?.a, to = read.at(-1)?.b;
        const emphasis = solemn ? unit((elapsed - spanTime) / .45) : 0;
        normal.forEach((span, i) => { span.style.opacity = reduced.matches || poster ? 1 : from != null ? unit((t - from - i * (to - from) / Math.max(1, spans.length)) / .45) : unit((elapsed - i * (item.say ? .35 : spanTime / Math.max(1, normal.length))) / .45) * (1 - .42 * emphasis); });
        if (solemn) solemn.style.opacity = reduced.matches || poster ? 1 : emphasis;
      }
      if (src.hands && !item.say) {
        const control = $('.story-hand'), progress = Math.max(h, state.taps);
        control.hidden = progress >= src.hands.n;
        control.textContent = Array.isArray(src.hands.label)
          ? src.hands.label[Math.min(src.hands.label.length - 1, Math.floor(progress))] : src.hands.label;
      }
      $('.story-end').hidden = !(state.i === ITEMS.length - 1 && atEnd && !item.say);
    }
    renderSay(item, t);
    const moving = state.mode !== 'hold' && !ask;
    bar.textContent = moving ? '暫停' : '播放';   // 故事在走就是「暫停」，停著就是「播放」
    bar.setAttribute('aria-pressed', String(moving));
    action('prev').disabled = state.i === 0 && (poster || t < 1.5);
    action('next').disabled = state.i === ITEMS.length - 1;
    for (const segment of root.querySelectorAll('.story-segment')) {
      const group = ITEMS.filter(i => i.act === Number(segment.dataset.act));
      const index = group.indexOf(item);
      const progress = item.act > Number(segment.dataset.act) ? 1 : index < 0 ? 0 : (index + t / item.D) / group.length;
      segment.style.setProperty('--progress', progress * 100 + '%');
    }
    const playing = state.mode !== 'hold' && active;
    if (playing !== stagePlaying) { stagePlaying = playing; stage.playing(playing); }
    stage.show(item.id, t, { h, clock });
  }
  // 字幕；照經文唸的那幾句，經文已經在畫面上，不重複
  function renderSay(item, t) {
    const line = !poster && item.say?.find(x => t >= x.a && t < x.b), final = state.i === ITEMS.length - 1;
    const now = openSpot || dialog.open ? null : waited > .6 && !broken && state.mode !== 'hold' ? { text: '畫面準備中，等一下就好' }
      : guide({ item, t, mode: state.mode, poster, ask, taps: state.taps, h, line: line && !line.quote && !line.invite ? line.text : '', final });
    askBar.hidden = !now;
    const key = JSON.stringify(now);
    if (now && key !== asked) {
      phrases(askBar.querySelector('p'), now.text ?? ''); askBar.querySelector('p').hidden = !now.text;
      for (const name of ['main', 'other']) { const node = askBar.querySelector(`[data-ask="${name}"]`); node.hidden = !now[name]; if (now[name]) { node.textContent = now[name][0]; node.dataset.action = now[name][1]; } }
      askBar.classList.toggle('quiet', !!now.quiet);
    }
    asked = key;
    const show = line && !now && !openSpot && !(line.quote && item.src.v && !shrunk());
    sub.hidden = !show; if (show && sub.textContent !== line.text) phrases(sub, line.text);
    const said = askBar.hidden ? show ? line.text : '' : key;
    if (said !== tallOf) { tallOf = said; root.style.setProperty('--tall', Math.max(0, (askBar.hidden ? show ? sub.offsetHeight : 0 : askBar.offsetHeight) - 62) + 'px'); }   // 提示框有三行時，直拿的經文往上讓
    for (const node of root.querySelectorAll('.story-spot')) node.classList.toggle('seen', !!ask?.seen.has(node.dataset.spot));
    // 箭頭指著下一步要按的地方
    const main = askBar.querySelector('.main'), spots = now?.point === 'spot' ? [...root.querySelectorAll('.story-spot')].filter(node => !node.hidden) : [], place = placeArrow(spots),
      target = now?.point === 'spot' ? place?.node : now?.point === 'main' ? main : show && line.tip && item.say.find(x => x.tip).i === line.i ? bar : null;
    root.classList.toggle('story-asking', now?.point === 'main'); askBar.classList.toggle('pointed', now?.point === 'main');
    point.hidden = !target;
    if (target) {
      const box = target.getBoundingClientRect(), spot = place && !place.beside, x = box.left + box.width / 2, beside = place?.beside || target === main && small();
      const y = spot ? box.bottom : beside ? box.top + box.height / 2 : (target === main ? askBar : target).getBoundingClientRect().top;
      point.style.transform = `translate(${beside ? box.left : x}px, ${y}px)`;
      point.className = 'story-point ' + (spot ? 'on-spot' : beside ? target === main ? 'beside within' : 'beside' : target === bar ? 'over low' : 'over');
    }
  }
  const small = () => innerHeight <= 500 || matchMedia('(max-width: 899px) and (orientation: portrait)').matches;   // 手機
  const shrunk = () => folded && small();   // 經文收起來了，唸經文時改放在字幕
  // 指圈圈的箭頭：放在圈圈下面，下面有別的圈圈就放左邊，都放不下就換指下一個
  function placeArrow(nodes) {
    const spots = nodes.map(node => { const b = node.getBoundingClientRect(); return { node, x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), [down, side] = nodes[0]?.offsetWidth < 48 ? [95, 105] : [150, 200];
    for (const { node, x, y } of spots) {
      const free = test => !spots.some(o => o.node !== node && test(o.x - x, o.y - y));
      if (free((dx, dy) => Math.abs(dx) < 40 && dy > 0 && dy < down)) return { node };
      if (x > 95 && free((dx, dy) => dx < 0 && dx > -side && Math.abs(dy) < 34)) return { node, beside: true };
    }
    return spots[0];
  }
  // 停下來等讀者。只有按「繼續」才往下走，看多久都可以
  function wait() { if (!ask) { ask = { seen: new Set(), acted: false, done: false }; cue = null; } cancelMotion(); state = { ...state, mode: 'auto' }; }
  function onward() { const next = Math.min(ITEMS.length - 1, state.i + 1); go(ITEMS[next].id, 0, 'auto'); }
  // 去看別的東西，先停住；看完從同一秒接著播
  function pause() { cancelMotion(); resume = state.mode === 'hold' ? null : state.mode; state = { ...state, mode: 'hold' }; }
  function carryOn() { if (resume) state = { ...state, mode: resume }; resume = null; }
  function showSpot(id) {
    const { spots } = ITEMS[state.i].src, got = spots?.[id]; if (!got) return;
    wait(); cue = null; ask.seen.add(id); openSpot = id;
    card.querySelector('h2').textContent = got[0]; card.querySelector('p').textContent = got[1]; card.querySelector('small').textContent = got[2] ? citation(got[2]) : '';
    card.querySelector('[data-action="spot-next"]').hidden = ask.seen.size >= Object.keys(spots).length;
    card.hidden = false; render();
  }
  function nextSpot() { const id = Object.keys(ITEMS[state.i].src.spots).find(x => !ask.seen.has(x)); if (id) showSpot(id); }
  function closeSpot(tell = true) {
    if (!openSpot) return;
    openSpot = null; card.hidden = true;
    if (tell && ask) hint(ask.seen.size < Object.keys(ITEMS[state.i].src.spots).length ? 'g-more' : 'g-back');
    render();
  }
  function settle() { ask = null; cue = null; trial = false; resume = null; openSpot = null; card.hidden = true; }
  function update(next, cues = false, paint = true) {
    if (next.i !== state.i || (next.t === 0 && state.t !== 0)) h = 0;
    if (cues) for (const [, name, options] of crossedCues(ITEMS, state, next)) if (sounds.includes(name)) audio.play(name, options);
    if (next.i !== state.i) settle();
    state = next; poster = false;
    if (paint) render();
  }
  function cancelMotion() { velocity = 0; wheelAt = 0; }
  function go(id, t = 0, mode = 'hold') {
    cancelMotion();
    const i = ITEMS.findIndex(item => item.id === String(id));
    if (i < 0) return;
    h = 0; poster = false; settle();
    state = initialState(i, Math.max(0, Math.min(ITEMS[i].D, t)));
    state.mode = mode;
    h = hands(ITEMS[i], state, 0, 0);
    render();
  }
  function animate(now) {
    if (!active) return;
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    const auto = state.mode === 'auto';
    const item = ITEMS[state.i], scrub = now - scrubAt < 500 || Math.abs(velocity) > .01;   // 正在用滾輪或手指推時間，放開以後接著播
    // 模型還沒下載好就先停在原地等，最多等十五秒；一兩格的切換不算。
    const loading = !broken && stage.settled?.() === false;
    waited = loading ? waited + dt : 0;
    if (wake) { if (audio.live()) wake = 0; else if (now - wake > 1500) { wake = 0; state = { ...state, mode: 'hold' }; } }   // 回到這個分頁，等聲音醒過來；叫不醒就停著等讀者按
    if (scrub || wake) audio.speech.stop();
    const said = scrub || wake ? null : speak(item, dt);
    voiceWait = said === 'wait' ? voiceWait + dt : 0;
    const end = item.D - .03;
    if (ask) { if (state.t < end) state = { ...state, t: Math.min(end, state.t + dt) }; }   // 故事停著，只讓鏡頭走到定位
    else if (state.mode !== 'hold' && !scrub && !wake && !(waited > .1 && waited < 15) && !(said === 'wait' && voiceWait < 5)) {
      const ahead = typeof said === 'number' ? Math.max(0, Math.min(.4, said - state.t)) : dt * speed;
      update(tick(ITEMS, state, item.invite ? Math.max(0, Math.min(ahead, end - state.t)) : ahead), true, false);
      if (item.invite && state.t >= end - .001) wait();
    }
    playMusic(ITEMS[state.i], !!audio.speech.name);
    if (Math.abs(velocity) > .01) {
      update({ ...move(ITEMS, state, velocity * dt, origin, direction), mode: state.mode }, true, false);
      velocity *= Math.exp(-12 * dt);
    }
    h = hands(ITEMS[state.i], state, h, dt, auto, trial);
    if (trial && !ask.done && h >= ITEMS[state.i].src.hands.n) { ask.done = true; const tell = ITEMS[state.i].src.hands.cue?.done; if (tell) hint(tell); }
    render();
    raf = requestAnimationFrame(animate);
  }
  function slide(delta, start) {
    if (ask) return;   // 等讀者的時候，不小心捲到也不會跑掉
    if (start) { origin = state.i; direction = Math.sign(delta); velocity = 0; }
    scrubAt = performance.now();
    update({ ...move(ITEMS, state, delta * .85, origin, direction), mode: state.mode }, true);
    velocity = delta * 1.8;
  }
  function tapHand() {
    const item = ITEMS[state.i];
    if (!item.src.hands) return;
    if (item.say) {
      if (!ask && !(item.invite && state.t >= item.invite[0] && state.mode !== 'hold')) return;
      wait();
      if (!trial) { trial = true; h = 0; state = { ...state, taps: 0 }; }
    }
    if (Math.max(h, state.taps) >= item.src.hands.n) return;
    const cues = modules['./beats.js']?.STAGE[item.id]?.tapCue, name = Array.isArray(cues) ? cues[state.taps] : cues;
    if (name) audio.play(name, { gain: .4 });
    state = tap(item, { ...state, taps: Math.max(state.taps, Math.floor(h)) });
    const tell = item.say && item.src.hands.cue?.[state.taps]; if (tell) hint(tell);
    render();
  }
  function again() { ask.done = false; trial = false; tapHand(); }
  function navigate(direction) {
    cancelMotion(); update(step(ITEMS, state, direction));
  }
  function togglePlay() {
    cancelMotion();
    if (ask) { if (state.i === ITEMS.length - 1) go('act1', 0, 'auto'); else onward(); }
    else if (poster) go(ITEMS[state.i].id, 0, 'auto');
    else if (state.mode !== 'hold') update({ ...state, mode: 'hold' });
    else if (state.i === ITEMS.length - 1 && state.t === ITEMS[state.i].D) go('act1', 0, 'auto');
    else update({ ...state, mode: 'auto' });
  }
  function showMenu(open) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    if (!open) menuToggle.focus();
  }
  function showBasis(trigger) {
    closeSpot(false); pause(); poster = false;
    basisTrigger = trigger;
    const src = ITEMS[state.i].src;
    $('.story-evidence').innerHTML = (src.basis || []).map(([key, title, source]) => `<div><i class="pg-dot pg-dot-${key}"></i><p>${title}<small>${source}</small></p></div>`).join('');
    dialog.showModal();
    action('dismiss').focus();
  }
  dialog.addEventListener('close', () => { basisTrigger?.focus(); carryOn(); });
  root.addEventListener('click', event => {
    if (!active) return;
    audio.unlock();
    const button = event.target.closest('button');
    if (!button) {
      showSpeeds(false);
      if (openSpot && !card.contains(event.target)) { closeSpot(); return; }
      if (event.target !== canvas && event.target !== $('.story-video') && event.target !== $('.story-labels')) return;
      // 沒點準圈圈也算：找最近的那一個
      const near = [...root.querySelectorAll('.story-spot')].filter(node => !node.hidden).map(node => { const b = node.getBoundingClientRect(); return [Math.hypot(b.left + b.width / 2 - event.clientX, b.top + b.height / 2 - event.clientY), node.dataset.spot]; }).sort((a, b) => a[0] - b[0])[0];
      if (near) { if (near[0] < 80) showSpot(near[1]); return; }
      tapHand();
      return;
    }
    if (button === menuToggle) { showMenu(menu.hidden); return; }
    if (button.dataset.spot) { showSpot(button.dataset.spot); return; }
    if (button.dataset.speed) { setSpeed(Number(button.dataset.speed)); showSpeeds(false); return; }
    if (button.dataset.action !== 'speed') showSpeeds(false);
    if (button.dataset.go) { go(button.dataset.go, 0, 'auto'); if (!menu.hidden) showMenu(false); return; }
    switch (button.dataset.action) {
      case 'prev': navigate(-1); break;
      case 'next': navigate(1); break;
      case 'play': togglePlay(); break;
      case 'sound': sound = !sound; audio.setOn(sound); button.setAttribute('aria-pressed', String(sound)); break;
      case 'hand': tapHand(); break;
      case 'card': closeSpot(); break;
      case 'spot-next': nextSpot(); break;
      case 'go': onward(); break;
      case 'again': again(); break;
      case 'speed': showSpeeds(speeds.hidden); break;
      case 'fold': fold(!folded); break;
      case 'basis': showBasis(button); break;
      case 'dismiss': dialog.close(); break;
      case 'open': { const to = ITEMS[state.i].src.open; if (ITEMS[state.i].say) { wait(); ask.acted = true; } pause(); onWardrobe(to.startsWith('compare=') ? '#' + to : '#set=' + to); break; }
      case 'link': wait(); ask.acted = true; window.open(ITEMS[state.i].src.link[1], '_blank', 'noopener'); render(); break;   // 另開一頁；回到這裡，故事還停在原地
      case 'restart': go('act1', 0, 'auto'); break;
      case 'wardrobe': pause(); onWardrobe('#set=high'); break;
    }
  });
  root.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
  root.addEventListener('wheel', event => {
    if (!active || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || event.target.closest('.story-menu, dialog')) return;
    event.preventDefault();
    const now = performance.now();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    slide(event.deltaY * factor * .015, now - wheelAt > 180 || wheelAt === 0);
    wheelAt = now;
  }, { passive: false });
  root.addEventListener('touchstart', event => {
    if (event.touches.length !== 1 || event.target.closest('.story-menu, dialog, button, a, summary')) { touch = null; return; }
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, moved: false };
  }, { passive: true });
  root.addEventListener('touchmove', event => {
    if (!touch || event.touches.length !== 1) return;
    const point = event.touches[0], dy = touch.y - point.clientY;
    if (!touch.moved && Math.abs(dy) < Math.max(5, Math.abs(touch.x - point.clientX))) return;
    event.preventDefault();
    slide(dy * .018, !touch.moved);
    touch.y = point.clientY;
    touch.moved = true;
  }, { passive: false });
  root.addEventListener('touchend', () => { touch = null; });
  window.addEventListener('keydown', event => {
    if (!active || event.defaultPrevented || dialog.open) return;
    if (event.key === 'Escape' && !menu.hidden) { showMenu(false); return; }
    if (event.key === 'Escape' && openSpot) { closeSpot(); return; }
    if (event.key === 'Escape' && !speeds.hidden) { showSpeeds(false); return; }
    if (event.target.closest?.('button, a, summary') && event.code === 'Space') return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') navigate(1);
    else if (event.key === 'ArrowLeft') navigate(-1);
    else if (event.code === 'Space') togglePlay();
    else return;
    audio.unlock(); event.preventDefault();
  });
  window.addEventListener('resize', () => { stage.resize(); fitVerse(); frame(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelMotion(); wake = audio.live() ? -1 : 0; audio.speech.stop(); loop?.stop(); loop = null; music = null; }
    else { last = 0; if (wake) wake = performance.now(); refreshLoop(); }   // 回來以後，從剛才那一秒接著播
  });

  function setActive(value) {
    active = value;
    state = { ...state, mode: 'hold' };
    if (value) carryOn();   // 看完細節回來，從剛才那一秒接著播
    trial = false; audio.speech.stop(); music = null;
    cancelMotion();
    if (value && ask?.acted) hint(state.i === ITEMS.length - 1 ? 'g-end' : 'g-back');
    stagePlaying = false; stage.playing(false);
    root.hidden = !value;   // 先顯示出來，畫面才量得到大小
    stage.setActive(value);
    cancelAnimationFrame(raf);
    if (value) {
      try { sound = localStorage.getItem('priestly-garments:sound') !== '0'; } catch {}
      audio.setOn(sound); action('sound').setAttribute('aria-pressed', String(sound));
      last = 0; refreshLoop(); render(); frame();
      raf = requestAnimationFrame(animate);
    } else { loop?.stop(); loop = null; audio.silence(); }
  }
  // 打開網頁、從網址進來，都先停著，不自己播
  function navigateHash(hash) { const item = ITEMS[indexFromHash(ITEMS, hash)]; go(item.id, item.D * .3); poster = true; render(); }
  setSpeed(speed);
  navigateHash(location.hash);
  raf = requestAnimationFrame(animate);
  window.__story = { go, goAuto: (id, left) => go(id, ITEMS.find(i => i.id === String(id)).lines.at(-1)[1] - left, 'auto'), goF: (id, f) => go(id, f * ITEMS.find(i => i.id === String(id)).D), state: () => ({ ...state }), stage, items: ITEMS,
    goS: (id, i, d = 0) => go(id, ITEMS.find(x => x.id === String(id)).lines[i][0] + d),   // 第幾句旁白開始後幾秒
    goAsk(id, n) { const it = ITEMS.find(x => x.id === String(id)); go(id, it.D - .03, 'auto'); wait(); if (n != null) { trial = n > 0; h = n; state = { ...state, taps: Math.ceil(n) }; } render(); },
    setTaps(n) { state = { ...state, taps: Math.max(0, Math.min(ITEMS[state.i].src.hands?.n || 0, n)) }; h = state.taps; render(); } };
  return { setActive, navigateHash, hash: () => storyHash(ITEMS[state.i]) };
}



