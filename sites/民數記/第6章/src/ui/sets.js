import { last } from '../film/timeline.js';
import { gifts } from '../content/pictures.js';
import { people } from '../content/people.js';
import { el, memory } from './dom.js';

const picture = (name, attributes = {}) => el('img', { src: `./pictures/${name}.webp`, alt: '', loading: 'lazy', decoding: 'async', ...attributes });

/** 臉一定要在框裡：把臉的中心放到框的這個高度，算出 object-position */
export function facing([left, top, right, bottom], frame, aspect = 2 / 3) {
  const wide = frame > aspect; // 框比畫寬：左右剛好，上下裁掉
  const shown = wide ? aspect / frame : frame / aspect, center = wide ? (top + bottom) / 2 : (left + right) / 2;
  const start = Math.min(1 - shown, Math.max(0, center - shown * (wide ? .36 : .5)));
  return shown >= 1 ? .5 : start / (1 - shown);
}

/** 五件恩典、六組人物的長牆 */
export function createSets({ choose }) {
  const row = el('ol', { class: 'gifts', hidden: true }, gifts.map(({ pic, at, name }) => el('li', {}, picture(pic, { style: `object-position:${at * 100}% 50%` }), el('span', {}, name))));
  const seen = new Set((memory.read('seen') || '').split(',').filter(Boolean));
  const cards = people.map(person => el('li', {}, el('button', { type: 'button', onclick: () => choose(person.id) },
    picture(person.wall), el('span', { class: 'name' }, person.name), el('small', { class: 'tag' }, person.tag), el('small', { class: 'time' }, person.time), el('small', { class: 'seen' }, '看過了'))));
  const wall = el('ol', { class: 'wall', hidden: true, 'aria-label': '六組人物' }, cards);
  let current;

  function fit() {
    people.forEach((person, i) => {
      const img = cards[i].querySelector('img'), { clientWidth, clientHeight } = img; if (!clientHeight) return;
      const k = facing(person.face, clientWidth / clientHeight) * 100;
      img.style.objectPosition = clientWidth / clientHeight > 2 / 3 ? `50% ${k}%` : `${k}% 50%`;
    });
  }
  const watch = new ResizeObserver(fit); for (const card of cards) watch.observe(card);
  const mark = () => people.forEach((person, i) => cards[i].classList.toggle('done', seen.has(person.id)));
  mark();

  function show(set, open) {
    const key = JSON.stringify([set, open]); if (key === current) return; current = key;
    row.hidden = !set?.gifts; wall.hidden = !set?.people;
    if (set?.gifts) [...row.children].forEach((item, i) => { item.classList.toggle('lit', i < set.gifts); item.classList.toggle('newest', i === set.gifts - 1); });
    if (set?.people) {
      const lit = [].concat(set.people);
      cards.forEach((card, i) => { card.classList.toggle('lit', open || lit.includes('all') || lit.includes(people[i].id)); card.classList.toggle('out', !!set.of && !set.of.includes(people[i].id)); card.firstChild.disabled = !open; });
      wall.classList.toggle('few', !!set.of);
      people.forEach((person, i) => { cards[i].querySelector('.time').textContent = set.of && person.when || person.time; }); // 故事裡三個人排在一起時，講誰先誰後
      wall.classList.toggle('open', open); fit();
    }
  }
  return {
    nodes: [row, wall],
    film(film, t, open) { const i = last(film.sets, t); show(i < 0 ? null : film.sets[i].set, open); },
    people() { show({ people: 'all' }, true); },
    clear() { show(null, false); },
    visited(id) { seen.add(id); memory.save('seen', [...seen]); mark(); },
  };
}
