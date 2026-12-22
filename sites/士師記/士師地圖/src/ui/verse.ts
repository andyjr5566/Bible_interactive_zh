import { verses, wholeVerse } from '../data';
import { h, icon, ICONS } from './dom';

const BOOKS: Record<string, string> = { 士: '士師記', 書: '約書亞記', 出: '出埃及記', 民: '民數記', 申: '申命記', 撒上: '撒母耳記上' };
let card: HTMLElement | null = null;
let opener: HTMLElement | null = null;

export function closeVerse(): boolean {
  if (!card) return false;
  card.remove();
  card = null;
  opener?.focus({ preventScroll: true });
  opener = null;
  return true;
}

/** 「士20:27」寫成「20:27」；併在一起的節寫成「20:27–28」。 */
function numbers(ref: string): string {
  const { ref: first, last } = wholeVerse(ref);
  const text = first.replace(/^\D+/, '');
  return text.endsWith(':' + last) ? text : `${text}–${last}`;
}

function show(asked: string): void {
  const { ref, last } = wholeVerse(asked);
  const [, book, chapter, verse] = /^(\D+)(\d+):(\d+)$/.exec(ref)!;
  const near = (by: number) => `${book}${chapter}:${by < 0 ? Number(verse) + by : last + by}`;
  const turn = (by: number, label: string, path: string) =>
    h('button', { class: 'jud-round', type: 'button', disabled: !verses[near(by)], 'aria-label': label, title: label, on: { click: () => show(near(by)) } }, icon(path));
  const body = h('div', { class: 'jud-verse', role: 'dialog', 'aria-label': `${BOOKS[book!]} ${numbers(ref)}`, tabIndex: -1 },
    h('div', { class: 'jud-verse-head' }, h('b', null, `${BOOKS[book!]} ${numbers(ref)}`),
      turn(-1, '上一節', ICONS.prev), turn(1, '下一節', ICONS.next),
      h('button', { class: 'jud-round', type: 'button', 'aria-label': '關閉', title: '關閉', on: { click: () => closeVerse() } }, icon(ICONS.close))),
    h('p', null, verses[ref]!));
  if (card) card.replaceWith(body); else document.getElementById('jud-app')!.append(body);
  card = body;
  body.focus({ preventScroll: true });
}

/** 說明後面的經節：同一卷書只寫一次書名，連著的節合成一個按鈕，例如「士 2:7–9　2:11」。 */
export function refList(refs: string[]): HTMLButtonElement[] {
  const groups: { first: string; book: string; chapter: string; from: number; to: number }[] = [];
  for (const ref of refs) {
    const [, book, chapter, verse] = /^(\D+)(\d+):(\d+)$/.exec(ref)!;
    const now = groups.at(-1), to = wholeVerse(ref).last;
    if (now && now.book === book && now.chapter === chapter && now.to + 1 === Number(verse)) now.to = to;
    else groups.push({ first: ref, book: book!, chapter: chapter!, from: Number(verse), to });
  }
  return groups.map((g, i) => refButton(g.first, `${g.book === groups[i - 1]?.book ? '' : g.book + ' '}${g.chapter}:${g.from}${g.to > g.from ? '–' + g.to : ''}`));
}

/** 經節按鈕：在原地打開那一節的完整經文，可以往前往後翻。 */
export function refButton(ref: string, label?: string): HTMLButtonElement {
  const button = h('button', { class: 'jud-ref', type: 'button', on: { click: () => { opener = button; show(ref); } } }, label ?? `${ref.replace(/\d.*/, '')} ${numbers(ref)}`);
  return button;
}
