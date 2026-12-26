import { createBackMenu } from '../../../../../shared/backMenu.ts';
import { people } from '../content/people.js';
import { story } from '../content/story.js';
import { el, memory, text } from './dom.js';
import { bare } from './words.js';

const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path class="on" d="M15 9.200a4 4 0 0 1 0 5.600M17.600 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="off" d="m15.500 9.500 5 5m0-5-5 5"/></svg>';
export const TABS = [['story', '故事'], ['people', '六組人物'], ['compare', '比一比'], ['word', '同一句話']];

/** 上面的工具列：到哪裡都一樣 */
export function createTop({ go, turn, about }) {
  const tabs = TABS.map(([id, name]) => el('a', { href: '#' + id, onclick: event => { event.preventDefault(); go(id); } }, name));
  const sound = el('button', { type: 'button', class: 'sound', html: SPEAKER + '<span>聲音</span>', onclick: () => set(sound.getAttribute('aria-pressed') !== 'true') });
  const info = el('button', { type: 'button', class: 'info', onclick: about }, '關於');
  document.querySelector('#top').append(createBackMenu(), el('nav', { 'aria-label': '網站內容' }, tabs), el('div', { class: 'tools' }, sound, info));
  function set(on) { sound.setAttribute('aria-pressed', on); sound.title = on ? '聲音開著，按一下關掉' : '聲音關著，按一下打開'; memory.save('sound', on ? 'on' : 'off'); turn(on); }
  set(memory.read('sound') !== 'off');
  return { current(id) { tabs.forEach((tab, i) => TABS[i][0] === id ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current')); } };
}

/** 下面的播放列 */
export function createBottom({ toggle, scene, person, rate, more, resume, places }) {
  const play = el('button', { type: 'button', class: 'play', onclick: toggle }, '播放');
  const part = (label, click, title) => el('button', { type: 'button', onclick: click, title }, el('i'), el('span', {}, label));
  const scenes = story.map((s, i) => part(s.short, () => scene(i), `第 ${s.id} 幕　${bare(s.title)}`)), persons = people.map(p => part(p.name, () => person(p.id)));
  const eight = el('nav', { class: 'segments', 'aria-label': '故事的八幕' }, scenes), six = el('nav', { class: 'segments six', 'aria-label': '六組人物' }, persons);
  const now = el('p', { class: 'where' });
  const speed = el('select', { 'aria-label': '播放速度', onchange: () => choose(+speed.value) }, [.75, 1, 1.25, 1.5].map(v => el('option', { value: v }, v + ' 倍')));
  const extra = el('button', { type: 'button', class: 'more', onclick: more }, '更多'), back = el('button', { type: 'button', class: 'resume', onclick: resume }, '繼續故事');
  const bar = document.querySelector('#bottom');
  bar.append(play, now, eight, six, places, el('label', { class: 'speed' }, el('span', {}, '速度'), speed), extra, back);
  function choose(v) { speed.value = v; memory.save('speed', v); rate(v); }
  choose([.75, 1, 1.25, 1.5].includes(+memory.read('speed')) ? +memory.read('speed') : 1);
  return {
    /** 哪一種頁面、哪些按鈕要出現 */
    mode({ film, word, more: hasMore, unfinished }) {
      eight.hidden = film !== 'story'; six.hidden = !film || film === 'story'; places.hidden = !word;
      play.hidden = speed.parentNode.hidden = !film; extra.hidden = !hasMore; back.hidden = !unfinished; now.hidden = !film;
      bar.hidden = !film && !word && !unfinished;
      bar.dataset.mode = film ? 'film' : word ? 'word' : 'page';
    },
    playing(state, slow) { text(play, state ? '暫停' : '播放'); play.classList.toggle('on', state); bar.classList.toggle('slow', slow); },
    progress(id, k) {
      const list = typeof id === 'number' ? scenes : persons, at = typeof id === 'number' ? id - 1 : people.findIndex(p => p.id === id);
      list.forEach((button, i) => {
        const value = i < at && list === scenes ? 1 : i === at ? k : 0;
        if (button.k !== value) { button.k = value; button.firstChild.style.transform = `scaleX(${value})`; }
        if ((i === at) !== (button.getAttribute('aria-current') === 'true')) i === at ? button.setAttribute('aria-current', 'true') : button.removeAttribute('aria-current');
      });
      text(now, list === scenes ? `第 ${id} 幕　${story[at].short}` : people[at].full || people[at].name);
    },
  };
}
