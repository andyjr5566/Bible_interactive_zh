import { step } from '../film/camera.js';
import { chunks, last } from '../film/timeline.js';
import { el, phrases, text } from './dom.js';

const plain = value => value.replace(/[\p{P}\p{S}\s]/gu, '');
const main = big => big.title || big.verse || big.gold || big.line || big.word;
export const bare = value => value.replaceAll('|', '');

/** 照標點和 | 分行，每行不超過 max 個字；整句放得下就不分 */
export function lines(value, max) {
  if ([...bare(value)].length <= max) return [bare(value)];
  return value.split(/(?<=[，。；：、！？])|\|/).filter(Boolean).reduce((list, piece) => {
    const previous = list.at(-1);
    if (previous && (previous + piece).length <= max && !/[，。；：！？]$/.test(previous)) list[list.length - 1] += piece; else list.push(piece);
    return list;
  }, []);
}
/** 字一個一個出來；整句最多花 1.7 秒 */
function letters(value, max) {
  const all = [...bare(value)].length, gap = Math.min(.09, 1.7 / all); let i = 0;
  return lines(value, max).map(line => el('span', { class: 'phrase' }, [...line].map(letter => { const span = el('span', {}, letter); span.dataset.at = (i++ * gap).toFixed(3); return span; })));
}

/** 畫面上的大字和字幕 */
export function createWords(layout) {
  const words = el('div', { class: 'words' }), caption = el('p', { class: 'caption', 'aria-hidden': 'true' }), live = el('p', { class: 'hidden', 'aria-live': 'polite' }), shade = el('div', { class: 'shade' });
  let shown = null, spans = [], done = false, spoken = '', fitted = '', written = '';
  const cuts = new Map();

  function build(big) {
    words.replaceChildren(); spans = []; done = false; shown = big;
    if (!main(big)) return;
    const kind = big.title ? 'title' : big.verse ? 'verse' : big.gold ? 'gold' : big.line ? 'line' : 'word';
    const [head, tail] = big.title ? big.title.split('：') : [main(big)];
    const block = el(big.title ? 'h2' : 'p', { class: kind + ([...bare(main(big))].length > 18 ? ' long' : ''), lang: big.word ? 'he' : null });
    words.append(block);
    const size = parseFloat(getComputedStyle(block).fontSize), space = parseFloat(getComputedStyle(block).letterSpacing) || 0;
    const room = layout.tall ? words.clientWidth : words.clientHeight - (layout.height < 500 ? 0 : 48), max = Math.floor((room + space) / (size + space));
    if (big.word) block.append(big.word); else block.append(...letters(head, max), ...(tail ? [el('span', { class: 'tail' }, letters(tail, Math.floor(max / .6)))] : []));
    const longest = Math.max(0, ...[...block.querySelectorAll(':scope > .phrase')].map(line => line.childElementCount)) * (size + space);
    if (longest > room) block.style.fontSize = size * room / longest + 'px'; // 橫拿手機很矮，字要縮到放得下
    if (big.note) words.append(el('p', { class: 'note' }, big.note));
    if (big.ref) words.append(el('cite', {}, big.ref));
    spans = [...block.querySelectorAll('[data-at]')];
  }

  function big(film, t) {
    const i = last(film.bigs, t), now = i < 0 ? {} : film.bigs[i], next = film.bigs[i + 1];
    const fits = layout.width + '×' + layout.height; if (fits !== fitted) { fitted = fits; if (shown) build(now); }
    if (now !== shown) {
      // 金色的那句話：字不動，只換出處和後面的畫
      if (now.gold && shown?.gold === now.gold) { shown = now; let cite = words.querySelector('cite'); if (now.ref) { cite ||= words.appendChild(el('cite')); text(cite, now.ref); } else cite?.remove(); } else build(now);
    }
    if (!main(now)) { shade.style.opacity = 0; return; }
    let since = now.at, k = i;
    while (now.gold && film.bigs[k - 1]?.gold === now.gold) since = film.bigs[--k].at;
    const stays = now.gold && next?.gold === now.gold, leave = next && !stays ? 1 - step(t, next.at - .45, next.at) : 1;
    words.style.opacity = leave; shade.style.opacity = Math.min(leave, step(t, since - .1, since + .7));
    const age = t - since;
    if (age < 2.6 || !done) { for (const span of spans) { const k = step(age, +span.dataset.at, +span.dataset.at + .55); span.style.opacity = k; } done = age >= 2.6; }
    if (now.word) words.firstChild.style.opacity = step(age, 0, .8);
    const cite = words.querySelector('cite'), note = words.querySelector('.note');
    if (cite) cite.style.opacity = step(t, now.at + (now.at === since ? 1 : 0), now.at + (now.at === since ? 1.6 : .8));
    if (note) note.style.opacity = step(age, .5, 1.1);
  }

  function say(film, t, extra) {
    const v = extra || film.voices[last(film.voices, t)];
    let line = '';
    if (v && (extra || t < v.until)) {
      const limit = layout.tall ? 30 : layout.height < 500 ? 34 : 28, key = v.id + limit;
      if (!cuts.has(key)) cuts.set(key, chunks(v.text, limit));
      const part = extra ? 1 : (t - v.at) / v.seconds; line = cuts.get(key).findLast(cut => cut.from <= part)?.text || '';
      if (extra) line = v.text;
      const on = shown && main(shown); // 大字已經是同一句，就不重複
      if (on && plain(v.text) === plain(on)) line = '';
      if (spoken !== v.id) { spoken = v.id; text(live, v.text); }
    }
    write(line);
  }
  /** 字幕照標點分段，換行時不會把一個詞拆成兩半 */
  function write(line) {
    if (line === written) return; written = line;
    caption.replaceChildren(...phrases(line));
    document.documentElement.style.setProperty('--say', (line ? caption.offsetHeight : 0) + 'px');
  }

  return {
    nodes: [shade, words, caption, live],
    film(film, t, extra) { big(film, t); say(film, t, extra); },
    /** 不走時間軸時直接指定：「同一句話」那一頁和結尾用 */
    still(now) { if (now.gold !== shown?.gold || !words.childElementCount) build(now); else shown = now; words.style.opacity = 1; shade.style.opacity = 1; spans.forEach(span => { span.style.opacity = 1; }); write(''); },
    clear() { shown = null; words.replaceChildren(); write(''); shade.style.opacity = 0; },
  };
}
