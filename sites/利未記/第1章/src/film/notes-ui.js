// 故事下面的整理：把 notes.js 的內容排成頁面。文字都在 notes.js，這裡只管版面和點開。
import './notes.css';
import VERSES from '../data/verses.json';
import { parse, full, key } from './refs.js';

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls.split(' ').map((c) => (c === 'no' ? c : 'lb-' + c)).join(' '); e.append(...kids.filter((k) => k != null)); return e; };
const verse = (ref) => VERSES[key(ref)].trim();
let opened = null;
// 整個網站只需要一組關閉經文卡的監聽。
document.addEventListener('pointerdown', (e) => { if (opened && !opened.card.contains(e.target) && !e.target.closest?.('.lb-ref')) opened.close(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') opened?.close(true); });
addEventListener('resize', () => opened?.close());
document.addEventListener('scroll', (e) => { if (e.target.closest?.('.lb-table-scroll')) opened?.close(); }, true);

/** play(第幾個故事)、top（回到故事）由播放器提供；before 可以在最前面多放幾區（複習頁用） */
export function buildNotes(root, data, id, /** @type {any} */ { play, top, before } = {}) {
  if (!data) return;
  const { lead, table: spec, asks: questions, things: objects, read: reading, sources, more } = data;
  const pic = (n, alt) => n ? Object.assign(el('img'), { src: `./film/${n.includes('/') ? n.replace('/', '/notes/') : `${id}/notes/${n}`}.webp`, alt: alt ?? '', width: 800, height: 600, loading: 'lazy', decoding: 'async' }) : null;
  /* 點章節，旁邊出現那一節經文 */
  const card = el('div', 'vcard'); card.hidden = true; card.id = `lb-vcard-${id}`; let from = null;
  const close = (back) => { if (card.hidden) return; card.hidden = true; from?.setAttribute('aria-expanded', 'false'); if (back) from?.focus(); from = null; if (opened?.card === card) opened = null; };
  const show = (b, ref) => {
    if (from === b) return close(); opened?.close(); from = b; b.setAttribute('aria-expanded', 'true'); const p = parse(ref), many = p.z > p.a, body = el('p');
    for (let v = p.a; v <= p.z; v++) body.append(...(many ? [el('sup', '', String(v))] : []), verse(`${p.x}${p.c}:${v}`));
    const x = el('button', 'x', '關閉'); x.onclick = () => close(true); card.replaceChildren(el('div', 'vhead', el('strong', '', full(ref)), x), body); root.querySelector('.lb-wrap').append(card); card.hidden = false; opened = { card, close };
    const base = card.offsetParent.getBoundingClientRect(), r = b.getBoundingClientRect(), w = card.offsetWidth, page = document.documentElement.clientWidth;
    card.style.left = Math.max(12, Math.min(page - w - 12, r.left + r.width / 2 - w / 2)) - base.left + 'px'; card.style.top = r.bottom - base.top + 8 + 'px';
  };
  const refs = (list = []) => el('span', 'refs', ...list.map((ref) => { const p = parse(ref), b = el('button', 'ref', `${p.x}${p.c}:${p.a}${p.z > p.a ? '–' + p.z : ''}`); b.setAttribute('aria-label', '看經文 ' + full(ref)); b.setAttribute('aria-expanded', 'false'); b.onclick = () => show(b, ref); return b; }));
  const fact = (f, tag = 'p', cls = '') => el(tag, cls, f.text, ' ', refs(f.refs));
  const part = (title, ...kids) => el('section', '', el('h2', '', title), ...kids);

  /* 三種放在一起 */
  let table;
  if (spec) {
    const head = el('tr', '', el('td', 'corner'), ...spec.cols.map((k) => { const b = k.film == null ? null : el('button', 'play', '看故事'); if (b) { b.setAttribute('aria-label', `看${k.name}的故事`); b.onclick = () => play(k.film); } const h = el('th', '', pic(k.pic, k.alt), el('span', 'kind', k.name), b); h.scope = 'col'; return h; }));
    const rows = spec.rows.map((r) => { const h = el('th', '', r.label); h.scope = 'row'; return el('tr', '', h, ...r.cells.map((c) => { const d = fact(c, 'td', c.no ? 'no' : ''); if (r.cells.length === 1) { d.colSpan = spec.cols.length; d.classList.add('lb-all'); } return d; })); });
    table = el('table', 'three', el('thead', '', head), el('tbody', '', ...rows)); table.style.setProperty('--cols', spec.cols.length); if (spec.cols.length > 3) table.style.setProperty('--min-col', '145px');
    table = el('div', 'table-scroll', table);
  }

  /* 各家看法 */
  const asks = (questions?.list ?? []).map((a, i) => { const d = el('details', '', el('summary', '', el('span', '', a.q)), fact(a.say, 'p', 'say1'), !a.views.length ? null : el('div', 'views', ...a.views.map((v) => el('div', '', el('b', '', v.head), el('p', '', v.text), v.quote ? el('blockquote', '', `「${v.quote}」`) : null, el('cite', '', v.who))))); d.open = i === 0 && !questions.closed; d.dataset.ask = i + 1; return d; });

  const things = el('div', 'things', ...(objects?.list ?? []).map((t) => el('div', '', pic(t.pic, t.alt), el('h3', '', t.name), ...t.facts.map((f) => fact(f)))));
  const read = (reading ?? []).map((r) => { const p = el('p', 'text'); for (let v = r.from; v <= r.to; v++) p.append(el('sup', '', String(v)), verse(`${r.book ?? ''}${r.ch}:${v}`)); return el('details', '', el('summary', '', el('span', '', r.title, el('small', '', full(`${r.book ?? ''}${r.ch}:${r.from}-${r.to}`)))), p); });

  const up = top ? el('button', 'up', '回到故事') : null; if (up) up.onclick = top;
  root.append(el('div', 'wrap', ...(before?.({ el, pic, fact, part }) ?? []), spec ? part(spec.title, lead ? fact(lead, 'p', 'lead') : null, table) : lead ? fact(lead, 'p', 'lead') : null,
    questions ? part(questions.title, ...asks) : null, objects ? part(objects.title, things) : null, reading?.length ? part('讀經文', ...read) : null,
    ...(more ?? []).map((m) => el('p', '', Object.assign(el('a', '', m.text), { href: m.href }), m.note ? ' ' + m.note : null)),
    sources?.length ? el('div', 'src', ...sources.map((s) => el('p', '', s))) : null, up));
}
