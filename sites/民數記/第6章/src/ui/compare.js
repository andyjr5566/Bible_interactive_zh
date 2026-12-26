import { topics, who } from '../content/compare.js';
import { el, phrases } from './dom.js';

/** 比一比：點一件事，守同樣規矩的人會站到一起 */
export function createCompare(calm) {
  const tabs = topics.map((topic, i) => el('button', { type: 'button', role: 'tab', id: 'tab-' + topic.id, 'aria-controls': 'answers', onclick: () => select(i) }, topic.name));
  const figures = [...'abcn'].map((id, i) => el('div', { class: 'figure' + (id === 'n' ? ' his' : ''), style: `--i:${i}` }));
  const answers = el('div', { class: 'answers', 'aria-live': 'polite' }), why = el('p', { class: 'why' });
  const panel = el('div', { class: 'panel', role: 'tabpanel', id: 'answers', tabindex: 0 }, el('div', { class: 'figures', 'aria-hidden': 'true' }, figures), answers, why);
  const list = el('div', { role: 'tablist', class: 'topics', 'aria-label': '比哪一件事', onkeydown: event => {
    const i = tabs.indexOf(document.activeElement), next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault(); const tab = tabs.at(next % tabs.length); tab.focus({ preventScroll: true }); select(tabs.indexOf(tab));
  } }, tabs);
  const page = el('section', { class: 'page compare', hidden: true, 'aria-label': '比一比' }, el('div', { class: 'inner' }, el('h2', {}, '拿細耳人和別人，哪裡不一樣？'), list, panel));
  let selected = -1;

  function select(index) {
    if (selected === index) return;
    const { id, groups, why: reason } = topics[index], before = figures.map(f => f.getBoundingClientRect().left);
    figures.forEach(f => f.getAnimations().forEach(a => a.cancel()));
    const first = groups.slice(1).map(group => group.of[0]);
    panel.style.setProperty('--gaps', groups.length - 1);
    figures.forEach((f, i) => f.classList.toggle('apart', first.includes('abcn'[i])));
    if (selected >= 0 && !calm.matches) {
      const after = figures.map(f => f.getBoundingClientRect().left);
      figures.forEach((f, i) => f.animate([{ transform: `translateX(${before[i] - after[i]}px)` }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' }));
    }
    selected = index;
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', i === index); tab.tabIndex = i === index ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'tab-' + id);
    answers.style.gridTemplateColumns = groups.map(group => `calc(var(--w) * ${group.of.length})`).join(' ');
    answers.replaceChildren(...groups.map(({ of, say, refs }) => el('div', { class: 'answer' + (of.includes('n') ? ' his' : '') },
      el('p', {}, say.split(/(?<=，)|\|/).map(part => el('span', {}, part))), el('dl', { style: `--count:${of.length}` }, [...of].map((id, i) => el('div', {}, el('dt', {}, who[id]), el('dd', {}, refs[i])))))));
    why.replaceChildren(...phrases(reason));
  }
  select(0);
  return { page };
}
