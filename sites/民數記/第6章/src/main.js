import voices from './content/voice.json';
import { people } from './content/people.js';
import { places } from './content/word.js';
import { story } from './content/story.js';
import { createDirector } from './film/director.js';
import { createLayout } from './film/layout.js';
import { createPictures } from './film/pictures.js';
import { createPlayer } from './film/player.js';
import { createFlat, createStage } from './film/stage.js';
import { createFilm, last } from './film/timeline.js';
import { createSound } from './sound.js';
import { createBottom, createTop } from './ui/chrome.js';
import { createCompare } from './ui/compare.js';
import { el, memory, phrases } from './ui/dom.js';
import { createSheets } from './ui/more.js';
import { createPlaces } from './ui/place.js';
import { createSets } from './ui/sets.js';
import { bare, createWords } from './ui/words.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), main = document.querySelector('main'), canvas = document.querySelector('#stage');
const sound = createSound();
const films = { story: { film: createFilm(story, voices), t: 0, begun: false } };
for (const person of people) films[person.id] = { film: createFilm([person], voices), t: 0, person };

let mode = 'film', name = 'story', dirty = true, unlocked = false, resumeAfter = false, arrived = false;
const stage = createStage(canvas, () => { pictures.clear(); dirty = true; }) || createFlat(canvas);
const pictures = createPictures(stage);

const player = createPlayer({
  sound, change: () => { dirty = true; refresh(); },
  ready(film, t, stalled) {
    sound.ahead(film.voices.filter(v => v.at + v.seconds > t && v.at < t + 25).map(v => v.id).concat(film.stops.filter(s => s.at > t && s.at < t + 25).map(s => s.id)));
    const v = film.voices.find(v => v.at < t + .4 && v.at + v.seconds > t);
    return director.ready(film, t) && (!v || sound.ready(v.id) || stalled > 5);
  },
});

/* ---------- 頁面上的東西 ---------- */
const placePage = createPlaces({ show(place, gold) { director.show(place, performance.now() / 1000); words.still({ gold }); dirty = true; } });
const top = createTop({ go, turn: sound.turn, about: () => sheets.about() });
const bottom = createBottom({
  toggle: () => { sound.unlock(); player.playing ? player.pause() : start(); },
  scene: i => { sound.unlock(); player.seek(films.story.film.parts[i].from + .01); start(); },
  person: id => go('p=' + id),
  rate: value => { player.rate = value; sound.speed(value); },
  more: () => { const { id } = player.part, person = films[id]?.person; sheets.more(id, person ? person.full || person.name : bare(story[id - 1].title)); },
  resume: () => go('story'), places: placePage.nav,
});
const layout = createLayout(document.querySelector('#top'), document.querySelector('#bottom'));
const director = createDirector(stage, pictures, layout, calm);
const words = createWords(layout), compare = createCompare(calm);
const sets = createSets({ choose: id => go('p=' + id) });
const sheets = createSheets({
  opened: () => { resumeAfter = player.playing; if (player.playing) player.pause(); },
  closed: () => { if (resumeAfter) player.play(); resumeAfter = false; },
});
const cover = el('section', { class: 'cover', hidden: true }), ask = el('div', { class: 'ask', hidden: true }), veil = el('div', { class: 'veil' });
main.append(el('div', { class: 'foot' }), veil, ...sets.nodes, ...words.nodes, cover, ask, placePage.card, compare.page);
document.body.append(sheets.dialog);

/* ---------- 停下來的時候要按什麼 ---------- */
const button = (label, click, kind = '') => el('button', { type: 'button', class: 'big ' + kind, onclick: click }, label);
const ARROW = '<svg class="point" viewBox="0 0 24 40" aria-hidden="true"><path d="M12 2v32M4 26l8 9 8-9"/></svg>';

function refresh() {
  const { waiting, ended, playing, slow } = player, film = mode === 'film', one = films[name].person;
  const begun = films[name].begun;
  bottom.mode({ film: film && name, word: mode === 'word', more: film, unfinished: !(film && !one) && films.story.begun });
  bottom.playing(playing, slow);
  document.body.dataset.mode = mode; document.body.classList.toggle('slow', slow);

  cover.hidden = !film || begun; veil.classList.toggle('on', !cover.hidden);
  if (!cover.hidden) {
    const part = player.part, first = name === 'story' && part.id === 1;
    cover.replaceChildren(el('h1', {}, one ? one.name : '拿細耳人'), el('p', {}, ...one ? [one.ref] : first ? ['民數記第 6 章'] : [el('span', {}, `第 ${part.id} 幕`), el('span', {}, bare(part.title.split('：')[0]))]),
      button('開始', () => { sound.unlock(); start(); }, 'primary'));
  }
  ask.hidden = !film || !(waiting || ended); ask.className = 'ask';
  if (waiting) {
    const go2 = waiting.go === 'compare' && el('span', { class: 'pointed', html: ARROW });
    if (go2) go2.append(button(waiting.label, () => go(waiting.go), 'primary'));
    ask.replaceChildren(...[go2, button('繼續', start)].filter(Boolean));
  } else if (ended && !one) {
    ask.replaceChildren(button('六組人物', () => go('people'), 'primary'), button('比一比', () => go('compare')), button('同一句話', () => go('word')), button('重看', () => { player.seek(0); start(); }));
  } else if (ended) {
    const next = people[people.indexOf(one) + 1], they = one.id === 'youths' || one.id === 'four' ? '他們' : '他';
    ask.classList.add('person');
    ask.replaceChildren(el('dl', {}, el('div', {},
      el('dt', {}, one.note ? `${they}和拿細耳人有什麼關係` : `為什麼說${they}是拿細耳人`), el('dd', {}, ...phrases(one.why[0]), el('cite', {}, one.why[1])), one.note && el('dd', { class: 'aside' }, ...phrases(one.note))),
      el('div', {}, el('dt', {}, `神要${they}做什麼`), el('dd', {}, ...phrases(one.call[0]), el('cite', {}, one.call[1])))),
      el('div', { class: 'row' }, button('回到六組人物', () => go('people'), next ? '' : 'primary'), next && button('下一位：' + next.name, () => go('p=' + next.id), 'primary')));
    sets.visited(one.id);
  }
  wallSound();
}

/** 牆打開的時候，六個人的聲音一起輕輕地響；指著誰，誰就清楚起來 */
function wallSound(id) {
  const open = mode === 'people' || mode === 'film' && player.waiting?.go === 'people';
  if (open) sound.mix(Object.fromEntries(people.map((p, i) => [p.amb, { g: !id ? .1 : p.id === id ? .45 : .02, pan: i / 2.5 - 1 }])), 0);
}
sets.nodes[1].querySelectorAll('button').forEach((node, i) => {
  for (const type of ['pointerenter', 'focus']) node.addEventListener(type, event => { if (event.pointerType !== 'touch') wallSound(people[i].id); });
  for (const type of ['pointerleave', 'blur']) node.addEventListener(type, () => wallSound());
});

function start() { films[name].begun = unlocked = true; sound.unlock(); player.play(); }

/* ---------- 走到哪一頁 ---------- */
const BOOKS = { 士: 'samson', 撒上: 'samuel', 摩: 'youths', 路: 'john', 民: 'story' };
function find(hash) {
  const [key, value] = decodeURIComponent(hash.slice(1)).split('=');
  if (key === 'ref') { const [, book, chapter] = value.match(/^(\D+)(\d*)/) || []; return find('#' + (book === '徒' ? 'p=' + (chapter === '21' ? 'four' : 'paul') : BOOKS[book] && BOOKS[book] !== 'story' ? 'p=' + BOOKS[book] : 'story')); }
  if (key === 'p' && films[value]?.person) return { mode: 'film', name: value };
  if (key === 's' && story[value - 1]) return { mode: 'film', name: 'story', scene: value - 1 };
  if (['people', 'compare', 'word'].includes(key)) return { mode: key };
  return { mode: 'film', name: 'story' };
}

function open(target, play) {
  if (mode === 'film') films[name].t = player.t + (player.waiting ? .002 : 0);
  if (sheets.dialog.open) { resumeAfter = false; sheets.dialog.close(); }
  mode = target.mode; compare.page.hidden = mode !== 'compare'; placePage.card.hidden = mode !== 'word';
  words.clear(); sets.clear(); dirty = true;
  if (mode === 'film') {
    name = target.name; const item = films[name];
    if (target.scene !== undefined) item.t = item.film.parts[target.scene].from + .01;
    if (item.person || item.t >= item.film.end) item.t = 0;
    if (item.person) item.begun = play && unlocked;
    player.open(item.film, item.t);
    if (play && unlocked) start();
  } else {
    player.pause(); sound.hush();
    if (unlocked) { sound.mix(mode === 'word' ? { wind: .16 } : {}, mode === 'word' ? .4 : 0); sound.resume(); }
    if (mode === 'people') sets.people();
    if (mode === 'word') placePage.open();
  }
  top.current(mode !== 'film' ? mode : name === 'story' ? 'story' : 'people');
  document.title = (mode === 'film' ? films[name].person?.name : { people: '六組人物', compare: '比一比', word: '同一句話' }[mode])?.concat('｜拿細耳人') || '拿細耳人';
  refresh();
}

let wants = false;
function go(where) {
  if (location.hash === '#' + where) return open(find('#' + where), true);
  wants = true; location.hash = where;
}
addEventListener('hashchange', () => { const play = wants; wants = false; open(find(location.hash), play); });

/* ---------- 每一格 ---------- */
let before = performance.now(), scene = 0;
// 還沒按「開始」就停在某一幕的開頭：先看到這一幕自己的第一張畫，不要停在上一幕換過來的半路上
const seen = () => player.t + (cover.hidden || films[name].person || player.part.id === 1 ? 0 : 2.6);
function draw() {
  const { film, t, waiting } = player;
  director.film(film, seen());
  words.film(film, t, waiting && { id: waiting.id, text: waiting.say });
  sets.film(film, seen(), waiting?.go === 'people');
  const part = player.part; bottom.progress(part.id, (t - part.from) / (part.to - part.from));
  if (name === 'story' && films.story.begun && part.id !== scene) { scene = part.id; history.replaceState(null, '', '#s=' + scene); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = (now - before) / 1000; before = now;
  if (!arrived && (mode !== 'film' || !dirty || player.playing)) { arrived = true; document.documentElement.classList.add('ready'); } // 第一張畫出現了，首頁的過場畫面才可以退掉
  if (mode === 'word') return director.hand(now / 1000);
  if (mode !== 'film') return;
  if (player.playing) { player.tick(dt); draw(); }
  else if (dirty || layout.changed) { if (director.ready(player.film, seen())) dirty = layout.changed = false; draw(); }
}

addEventListener('keydown', event => {
  if (sheets.dialog.open || mode !== 'film' || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === ' ' && !event.target.closest('button,a,select,summary')) { event.preventDefault(); player.playing ? player.pause() : start(); }
  if (/^Arrow(Left|Right)$/.test(event.key) && !event.target.closest('select')) {
    const { film, t } = player, i = last(film.voices, t), next = event.key === 'ArrowRight' ? film.voices[i + 1] : t - film.voices[i]?.at > 1.5 ? film.voices[i] : film.voices[i - 1];
    if (next) { event.preventDefault(); const was = player.playing; player.seek(next.at - .05); if (was) player.play(); }
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (player.playing) player.pause(); else sound.pause(); }
  else if (unlocked && !player.playing && (mode !== 'film' || player.waiting)) sound.resume();
});

open(find(location.hash), false);
requestAnimationFrame(frame);
// 檢查畫面用：直接看第幾秒
globalThis.nazirite = { player, films, sound, sheets, open: hash => open(find(hash), false), at(t) { films[name].begun = true; player.pause(); player.seek(t); }, get ready() { return !dirty; } };
