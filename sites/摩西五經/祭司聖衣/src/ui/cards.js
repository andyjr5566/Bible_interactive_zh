import { PIECES, SETS, BASIS, CREDITS } from '../data/pieces.js';
import { parseRefs, keyOf } from '../data/refs.js';
import verses from '../data/verses.json';
import { GEMS } from '../three/kit.js';
import { compareRows, outfit } from './state.js';

export function reference(ref) {
  if (!ref) return '';
  return `<button class="pg-ref" type="button" aria-expanded="false" data-act="reference">${ref}</button>
    <div class="pg-verses" hidden>${verseText(ref)}</div>`;
}

function details(title, items) {
  if (!items.length) return '';
  return `<details class="pg-details"><summary>${title}</summary><ul>${items.map(item =>
    `<li>${item.t}${item.by ? `<small>${item.url
      ? `<a href="${item.url}" target="_blank" rel="noopener">${item.by}</a>` : item.by}</small>` : ''}</li>`
  ).join('')}</ul></details>`;
}

function gems() {
  return `<section class="pg-section">
    <h2>十二顆寶石</h2>
    <p class="pg-small">名字照和合本；下面的小字，是近年研究認為的寶石；最後是支派。</p>
    <div class="pg-gems">${GEMS.map((gem, i) => `<button data-act="gem" data-value="${i}" aria-pressed="false">
      <span class="pg-stone" style="background:${gem.c}"></span>
      <span>${gem.zh}</span><small>${gem.now || '還不知道'}</small><small>${gem.tribe}</small>
    </button>`).join('')}</div>
  </section>`;
}

export function pieceCard(id) {
  const piece = PIECES[id];
  return `<h1>${piece.name}</h1>
    ${piece.variants ? `<div class="pg-variants">${piece.variants.map(v =>
      `<button data-act="ephod" data-value="${v.id}" aria-pressed="false">${v.name}</button>`
    ).join('')}</div><p class="pg-small" id="pg-variant-by"></p>` : ''}
    <p class="pg-line">${piece.line}</p>
    <blockquote>「${piece.verse[1]}」</blockquote>
    <div class="pg-citation">${reference(piece.verse[0])}</div>
    <dl class="pg-facts">${piece.facts.map(([label, body, ref]) => `<div><dt>${label}</dt><dd>${body} ${reference(ref)}</dd></div>`).join('')}</dl>
    ${piece.gems ? gems() : ''}
    <section class="pg-section"><h2>經文沒說的</h2>
      ${piece.unsaid.map(item => `<div class="pg-unsaid"><span class="pg-dot pg-dot-${item.k}" aria-hidden="true"></span>
        <div><small>${item.q}</small><p>${item.pick}</p><small>${BASIS[item.k]}${item.by ? '：' + item.by : ''}</small></div>
      </div>`).join('')}
    </section>
    ${details('各家說法', piece.views)}
    ${details('同一個時代的東西', piece.old)}`;
}

export function numberedSteps(set) {
  let number = 0;
  return set.steps.map(step => ({ ...step, number: step.slot ? ++number : '' }));
}

const verseText = ref => parseRefs(ref).map(keyOf).map(key => `<p><small>${key}</small> ${verses[key]}</p>`).join('');

export function wholeCard(set) {
  return `<h1>${set.name}</h1><p class="pg-line">${set.who}。${set.count}。</p>
    <blockquote>${verseText(set.ref)}</blockquote>
    <p>${set.note}</p>
    ${set.id === 'high' || set.id === 'yom' ? `<button class="pg-wide" data-act="pair">${set.id === 'high' ? '和進幔子那天比一比' : '和平日的大祭司比一比'}</button>` : ''}
    ${details('出處', CREDITS)}`;
}

export function compareCard(state) {
  const select = (side, label) => `<label>${label}<select data-side="${side}">
    ${SETS.map(set => `<option value="${set.id}" ${state[side] === set.id ? 'selected' : ''}>${set.name}</option>`).join('')}
    </select></label>`;
  return `<div class="pg-compare-head">${select('left', '左邊')}${select('right', '右邊')}</div>
    <div class="pg-compare-rows">${compareRows(state.left, state.right).map(row =>
      `<button class="pg-compare-row" data-act="slot" data-value="${row.slot}" aria-pressed="false">
        <span class="${row.leftAbsent ? 'pg-absent' : ''}">${row.left}</span><strong>${row.slot}</strong>
        <span class="${row.rightAbsent ? 'pg-absent' : ''}">${row.right}</span>
      </button>`
    ).join('')}</div>
    <div class="pg-compare-who"><p>${outfit(state.left).who}</p><p>${outfit(state.right).who}</p></div>
    ${[state.left, state.right].includes('yom') ? `<div class="pg-small">經文只列這四件。也有古人認為，外面那幾件還穿著。 ${reference('利16:4')}</div>` : ''}`;
}
