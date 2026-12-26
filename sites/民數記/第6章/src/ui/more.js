import { more } from '../content/more.js';
import { about } from '../content/about.js';
import { el } from './dom.js';

/** 「更多」和「關於」：從旁邊打開的一頁 */
export function createSheets({ opened, closed }) {
  const body = el('div', { class: 'sheet-body' });
  const dialog = el('dialog', { class: 'sheet', onclose: () => closed(), onclick: event => { if (event.target === dialog) dialog.close(); } },
    el('button', { type: 'button', class: 'close', onclick: () => dialog.close() }, '關閉'), body);
  function open(...nodes) { body.replaceChildren(...nodes.filter(Boolean)); dialog.setAttribute('aria-label', body.querySelector('h2').textContent); opened(); dialog.showModal(); body.scrollTop = 0; dialog.scrollTop = 0; }
  return {
    dialog,
    more(id, title) {
      const { cause, notes, hebrew, text, links } = more[id];
      open(el('h2', {}, title), el('h3', {}, '前因後果'), ...cause.map(words => el('p', {}, words)), el('h3', {}, '註釋家怎麼說'),
        ...notes.map(({ quote, zh, by }) => el('blockquote', {}, zh ? el('p', {}, zh) : null, el('p', zh ? { lang: 'en', class: 'original' } : {}, zh ? quote : `「${quote}」`), el('cite', {}, by))),
        hebrew && el('h3', {}, '原文'), hebrew && el('p', { class: 'letters', lang: 'he' }, hebrew.word), hebrew && el('p', {}, hebrew.text), hebrew && el('p', { class: 'source' }, '出處：STEP Bible（CC BY 4.0）'),
        text && el('h3', {}, '補充'), text && el('p', {}, text),
        links.length > 0 && el('h3', {}, '想讀更多'), links.length > 0 && el('ul', {}, links.map(({ href, label }) => el('li', {}, el('a', { href, target: '_blank', rel: 'noopener' }, label + '（聖經研讀知識庫）')))));
    },
    about() { const page = el('div', { html: about }); open(...page.childNodes); },
  };
}
