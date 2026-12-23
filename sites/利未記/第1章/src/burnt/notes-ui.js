// 故事下面的整理：把 notes.js 的內容排成頁面。文字都在 notes.js，這裡只管版面和點開。
import './notes.css';
import VERSES from '../data/verses.json';
import { LEAD, KINDS, ROWS, ASKS, THINGS, READ, SOURCES } from './notes.js';

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls.split(' ').map((c) => (c === 'no' ? c : 'lb-' + c)).join(' '); e.append(...kids.filter((k) => k != null)); return e; };
const parse = (ref) => { const [, x, c, a, z] = ref.match(/^(出)?(\d+):(\d+)(?:-(\d+))?$/); return { x: x ?? '', c: +c, a: +a, z: +(z ?? a) }; };
const full = (ref) => { const p = parse(ref); return `${p.x ? '出埃及記' : '利未記'} ${p.c}:${p.a}${p.z > p.a ? '–' + p.z : ''}`; };
const verse = (key) => VERSES[key.startsWith('出') ? key : '利' + key].trim();
const pic = (n, alt) => Object.assign(el('img'), { src: `./burnt/notes/${n}.webp`, alt, width: 800, height: 600, loading: 'lazy', decoding: 'async' });

/** play(第幾個故事)：由播放器提供 */
export function buildNotes(root, { play, top }) {
  /* 點章節，旁邊出現那一節經文 */
  const card = el('div', 'vcard'); card.hidden = true; card.id = 'lb-vcard'; let from = null;
  const close = (back) => { if (card.hidden) return; card.hidden = true; from?.setAttribute('aria-expanded', 'false'); if (back) from?.focus(); from = null; };
  const show = (b, ref) => {
    if (from === b) return close(); close(); from = b; b.setAttribute('aria-expanded', 'true'); const p = parse(ref), many = p.z > p.a, body = el('p');
    for (let v = p.a; v <= p.z; v++) body.append(...(many ? [el('sup', '', String(v))] : []), verse(`${p.x}${p.c}:${v}`));
    const x = el('button', 'x', '關閉'); x.onclick = () => close(true); card.replaceChildren(el('div', 'vhead', el('strong', '', full(ref)), x), body); b.after(card); card.hidden = false;
    const base = card.offsetParent.getBoundingClientRect(), r = b.getBoundingClientRect(), w = card.offsetWidth, page = document.documentElement.clientWidth;
    card.style.left = Math.max(12, Math.min(page - w - 12, r.left + r.width / 2 - w / 2)) - base.left + 'px'; card.style.top = r.bottom - base.top + 8 + 'px';
  };
  document.addEventListener('pointerdown', (e) => { if (!card.contains(e.target) && !e.target.closest?.('.lb-ref')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(true); }); addEventListener('resize', () => close());
  const refs = (list) => el('span', 'refs', ...list.map((ref) => { const p = parse(ref), b = el('button', 'ref', `${p.x}${p.c}:${p.a}${p.z > p.a ? '–' + p.z : ''}`); b.setAttribute('aria-label', '看經文 ' + full(ref)); b.setAttribute('aria-expanded', 'false'); b.onclick = () => show(b, ref); return b; }));
  const fact = (f, tag = 'p', cls = '') => el(tag, cls, f.text, ' ', refs(f.refs));
  const part = (title, ...kids) => el('section', '', el('h2', '', title), ...kids);

  /* 三種放在一起 */
  const head = el('tr', '', el('td', 'corner'), ...KINDS.map((k) => { const b = el('button', 'play', '看故事'); b.setAttribute('aria-label', `看${k.name}的故事`); b.onclick = () => play(k.film); const h = el('th', '', pic(k.pic, k.alt), el('span', 'kind', k.name), b); h.scope = 'col'; return h; }));
  const rows = ROWS.map((r) => { const h = el('th', '', r.label); h.scope = 'row'; return el('tr', '', h, ...r.cells.map((c) => { const d = fact(c, 'td', c.no ? 'no' : ''); if (r.cells.length === 1) { d.colSpan = 3; d.classList.add('lb-all'); } return d; })); });
  const table = el('table', 'three', el('thead', '', head), el('tbody', '', ...rows));

  /* 各家看法 */
  const asks = ASKS.map((a, i) => { const d = el('details', '', el('summary', '', el('span', '', a.q)), fact(a.say, 'p', 'say1'), el('div', 'views', ...a.views.map((v) => el('div', '', el('b', '', v.head), el('p', '', v.text), v.quote ? el('blockquote', '', `「${v.quote}」`) : null, el('cite', '', v.who))))); d.open = i === 0; return d; });

  const things = el('div', 'things', ...THINGS.map((t) => el('div', '', pic(t.pic, t.alt), el('h3', '', t.name), ...t.facts.map((f) => fact(f)))));
  const read = READ.map((r) => { const p = el('p', 'text'); for (let v = r.from; v <= r.to; v++) p.append(el('sup', '', String(v)), verse(`${r.ch}:${v}`)); return el('details', '', el('summary', '', el('span', '', r.title, el('small', '', `利未記 ${r.ch}:${r.from}–${r.to}`))), p); });

  const up = el('button', 'up', '回到故事'); up.onclick = top;
  root.append(el('div', 'wrap', part('三種燔祭，放在一起看', fact(LEAD, 'p', 'lead'), table), part('經文沒有說清楚的五件事', ...asks), part('院子裡的東西', things), part('讀經文', ...read), el('div', 'src', ...SOURCES.map((s) => el('p', '', s))), up));
}
