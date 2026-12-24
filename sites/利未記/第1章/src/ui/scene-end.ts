import { filmMeta, filmNotes } from '../acts';
import REVIEW from '../acts/review/notes.js';
import { buildNotes } from '../film/notes-ui.js';
import './scene-end.css';
import { SCENES, type SceneId } from '../data/story';
import { h } from './dom';
import { sceneHref, sceneNav } from './shell';

interface Fact { text: string; refs: string[] }
interface Item { name: string; pic: string; alt: string; to: number; say: Fact }
interface Spot { name: string; at: [number, number]; facts: Fact[] }
interface Tools {
  pic(name: string, alt?: string): HTMLElement;
  fact(f: Fact, tag?: string, cls?: string): HTMLElement;
  part(title: string, ...kids: Node[]): HTMLElement;
}

const TO = ['燒在壇上', '歸給祭司', '歸給獻祭的人'];

/** 院子的圖：點名字，下面換成那一樣的說明 */
function court({ pic, fact }: Tools): HTMLElement {
  const spec = REVIEW.court as unknown as { pic: string; alt: string; list: Spot[] };
  const say = h('div', { class: 'end-say', 'aria-live': 'polite' });
  const names = spec.list.map((s) => h('button', { type: 'button', style: `left:${s.at[0]}%;top:${s.at[1]}%`, onclick: () => pick(s) }, s.name));
  function pick(s: Spot) {
    names.forEach((b, i) => b.setAttribute('aria-pressed', String(spec.list[i] === s)));
    say.replaceChildren(h('h3', null, s.name), ...s.facts.map((f) => fact(f)));
  }
  pick(spec.list[1]);
  return h('div', { class: 'end-court' }, h('div', { class: 'end-map' }, pic(spec.pic, spec.alt), ...names), say);
}

/** 這一份歸誰：一次一樣，選了就看經文怎麼說 */
function quiz({ pic, fact }: Tools): HTMLElement {
  const list = REVIEW.quiz as unknown as Item[];
  const box = h('div', { class: 'end-quiz' });
  let at = 0, right = 0;
  function show() {
    const item = list[at];
    const say = h('div', { class: 'end-answer', 'aria-live': 'polite' });
    const next = h('button', { type: 'button', class: 'end-next', hidden: true, onclick: () => { at++; if (at < list.length) show(); else done(); } }, at + 1 < list.length ? '下一樣' : '看結果');
    const picks = TO.map((name, i) => h('button', { type: 'button', onclick: () => {
      if (!next.hidden) return;
      const ok = i === item.to;
      if (ok) right++;
      picks.forEach((b, j) => { b.disabled = true; if (j === item.to) b.classList.add('yes'); else if (j === i) b.classList.add('no'); });
      say.replaceChildren(h('b', null, ok ? '答對了。' : '不是。'), fact(item.say, 'span'));
      next.hidden = false;
    } }, name));
    box.replaceChildren(pic(item.pic, item.alt), h('div', null,
      h('p', { class: 'end-count' }, `${at + 1}／${list.length}`), h('h3', null, item.name),
      h('div', { class: 'end-picks' }, ...picks), say, next));
  }
  function done() {
    box.replaceChildren(pic('peace/poster'), h('div', null,
      h('h3', null, `${list.length} 樣答對 ${right} 樣`),
      h('button', { type: 'button', class: 'end-next', onclick: () => { at = right = 0; show(); } }, '再玩一次')));
  }
  show();
  return box;
}

export function buildReview(): HTMLElement {
  const notes = h('div', { class: 'lb-notes end-page' });
  buildNotes(notes, REVIEW, 'review', { before: (t: Tools) => [
    h('h1', null, '複習'),
    t.part(REVIEW.court.title, court(t)),
    t.part('這一份歸誰？', quiz(t)),
  ] });
  return h('article', { class: 'scene' }, notes, h('div', { class: 'wrap' }, sceneNav('review')));
}

/** 各家怎麼讀：每一幕的問題列在一起，點了就到那一幕、打開那一題 */
export function buildVoices(): HTMLElement {
  const parts = SCENES.filter((s) => filmMeta(s.id)).map((s) => {
    const list = (filmNotes(s.id) as { asks?: { list: { q: string }[] } } | undefined)?.asks?.list ?? [];
    return list.length ? h('section', null, h('h2', null, s.short, h('small', null, s.range)),
      h('ul', null, ...list.map((a, i) => h('li', null, h('a', { href: `${sceneHref(s.id as SceneId)}/${i + 1}` }, a.q))))) : null;
  });
  return h('article', { class: 'scene' },
    h('div', { class: 'lb-notes end-page end-asks' }, h('div', { class: 'lb-wrap' }, h('h1', null, '各家怎麼讀'),
      h('p', { class: 'lb-lead' }, '經文沒有說清楚的地方，註釋書的看法不一樣。點一個問題，看各家怎麼說。'),
      h('div', { class: 'end-cols' }, ...parts))),
    h('div', { class: 'wrap' }, sceneNav('voices')));
}
