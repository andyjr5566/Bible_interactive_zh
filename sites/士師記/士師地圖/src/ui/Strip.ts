import { parts, stories } from '../data';
import { h } from './dom';
import { open, state, visited } from './store';

/** 最下面的章節列：照書的順序排，分成四部分，每一格是一個故事。 */
export class Strip {
  readonly root: HTMLElement;
  private readonly track = h('div', { class: 'jud-strip-track' });
  private readonly items = new Map<string, HTMLButtonElement>();
  private readonly groups = new Map<number, HTMLElement>();

  constructor() {
    for (const part of parts) {
      const row = h('div', { class: 'jud-strip-row' });
      for (const story of stories.filter((s) => s.part === part.id)) {
        const button = h('button', { class: `jud-strip-item is-${story.kind}`, type: 'button', on: { click: () => open(story.id) } },
          h('span', null, story.title), h('small', null, story.span), h('i'));
        this.items.set(story.id, button);
        row.append(button);
      }
      const group = h('div', { class: 'jud-strip-part', role: 'group', 'aria-label': part.title }, h('b', null, part.title), row);
      this.groups.set(part.id, group);
      this.track.append(group);
    }
    this.root = h('nav', { class: 'jud-strip', 'aria-label': '照章節選故事' }, this.track);
  }

  update(): void {
    const now = stories.find((s) => s.id === state.story);
    for (const [id, group] of this.groups) group.classList.toggle('is-current', now?.part === id);
    for (const [id, button] of this.items) {
      const current = id === state.story;
      button.classList.toggle('is-read', visited.has(id));
      if (current) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
      button.style.setProperty('--jud-part', current ? String((state.beat + 1) / now!.beats.length) : '0');
      // 只捲這一列，不動整個頁面
      if (current) {
        const at = button.getBoundingClientRect(), track = this.track.getBoundingClientRect();
        this.track.scrollTo({ left: this.track.scrollLeft + at.left - track.left - (track.width - at.width) / 2, behavior: 'smooth' });
      }
    }
  }
}
