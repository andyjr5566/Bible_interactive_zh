import { hebrewNote, places } from '../content/word.js';
import { el, phrases } from './dom.js';

/** 同一句話：金色的字停在原地，點一處，後面的畫就換 */
export function createPlaces({ show }) {
  const quote = el('p', { class: 'quote' }), say = el('p', {}), hebrew = el('p', { class: 'root' });
  const card = el('section', { class: 'place', hidden: true, 'aria-label': '同一句話', 'aria-live': 'polite' }, quote, say, hebrew);
  const buttons = places.map((place, i) => el('button', { type: 'button', onclick: () => select(i), 'aria-label': place.name }, el('span', { class: 'full' }, place.name), el('span', { class: 'short' }, place.short || place.name)));
  let index = 0;
  new ResizeObserver(() => document.documentElement.style.setProperty('--card', card.offsetHeight + 'px')).observe(card); // 直拿手機：金色的字停在卡片上面
  function select(i) {
    index = i; const { quote: verse, ref, say: words, hebrew: letters, gold = '歸耶和華為聖' } = places[i];
    const at = verse.indexOf(gold), rest = verse.slice(at + gold.length) + '」';
    quote.replaceChildren('「' + verse.slice(0, at), el('span', { class: 'keep' }, el('b', {}, gold), rest[0]), rest.slice(1), el('cite', {}, ref));
    say.replaceChildren(...phrases(words));
    hebrew.replaceChildren('原文 ', el('span', { lang: 'he' }, letters), el('button', { type: 'button', class: 'link', 'aria-expanded': 'false', onclick: event => { const open = note.hidden; note.hidden = !open; event.currentTarget.setAttribute('aria-expanded', open); } }, '是同一個字嗎？'));
    const note = el('span', { class: 'explain', hidden: true }, hebrewNote); hebrew.append(note);
    buttons.forEach((button, k) => button.setAttribute('aria-current', k === i));
    show(places[i], gold);
  }
  return { card, buttons, open() { select(index); }, nav: el('nav', { class: 'segments six', 'aria-label': '這句話出現的地方', hidden: true }, buttons) };
}
