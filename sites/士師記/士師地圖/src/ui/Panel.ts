import { entries, parts, places, stories, storyById, verses } from '../data';
import { TRIBES, type Beat, type Story, type TribeId } from '../data/types';
import { h, icon, ICONS } from './dom';
import { open, setPlaying, setSheet, state, step } from './store';
import { refButton, refList } from './verse';

const SITE_ROOT = '../../';
const PATTERN = ['拜別的神', '受欺壓', '呼求', '得救', '太平'];
const names = (ids: TribeId[], story: Story): string => ids.map((id) => [...(story.came ?? []), ...(story.absent ?? [])].find((t) => t.tribe === id)?.as ?? TRIBES[id]).join('、');

/** 文字那一側：總覽的開場，或故事的一拍。 */
export class Panel {
  readonly root = h('section', { class: 'jud-panel', 'aria-label': '故事' });
  private more = false;
  private shown = '';
  private cue = (): void => {};
  private readonly sizes = new ResizeObserver(() => this.cue());

  render(change: 'story' | 'beat'): void {
    const story = state.story ? storyById.get(state.story) : undefined;
    this.root.classList.toggle('is-home', !story);
    if (change === 'story') this.more = false;
    // 同一步重畫（按播放、暫停）時，讀者滑到哪裡就留在哪裡
    const key = story ? `${story.id}/${state.beat}` : '';
    const at = key === this.shown ? this.root.querySelector('.jud-scroll')?.scrollTop ?? 0 : 0;
    this.shown = key;
    const view = story ? this.story(story, story.beats[state.beat]!) : this.home();
    this.root.replaceChildren(view);
    this.root.scrollTop = 0;
    this.watch(view, at);
  }

  /** 手機上文字自己上下滑；下面還有字時，底部淡出並出現向下的箭頭。 */
  private watch(view: HTMLElement, at: number): void {
    const scroller = view.querySelector<HTMLElement>('.jud-scroll')!;
    this.cue = () => view.classList.toggle('has-more', scroller.clientHeight > 0 && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 6);
    scroller.addEventListener('scroll', this.cue, { passive: true });
    // 文字浮上來的動畫會暫時撐高內容，動完要再量一次
    scroller.addEventListener('animationend', () => this.cue());
    this.sizes.disconnect();
    for (const el of [scroller, ...scroller.children]) this.sizes.observe(el);
    scroller.scrollTop = at;
    this.cue();
  }

  private home(): HTMLElement {
    return h('div', { class: 'jud-home' }, h('div', { class: 'jud-scroll' },
      h('p', { class: 'jud-kicker' }, '士師記 1–21 章'),
      h('h1', null, h('span', null, '各人'), h('span', null, '任意而行')),
      h('blockquote', { class: 'jud-lead' }, verses['士21:25']!, refButton('士21:25')),
      h('ol', { class: 'jud-parts' }, ...parts.map((part) => h('li', null,
        h('button', { type: 'button', on: { click: () => open(stories.find((s) => s.part === part.id)!.id) } },
          h('b', null, part.title), h('small', null, part.span), h('span', null, part.text)))))),
      h('button', { class: 'jud-main', type: 'button', on: { click: () => open(stories[0]!.id) } }, '從第 1 章開始'));
  }

  private story(story: Story, beat: Beat): HTMLElement {
    const last = state.beat === story.beats.length - 1;
    const next = stories[stories.indexOf(story) + 1];
    const long = (beat.quote?.text.length ?? 0) > 44;
    const light = (label: string, kind: string, value: string | null) => value === null ? null : h('p', { class: 'jud-light is-' + kind }, h('i'), h('b', null, label), value);
    const tribes = (ids?: TribeId[]) => (ids?.length ? names(ids, story) : null);
    const more = this.details(story);
    const toggle = h('button', { class: 'jud-moretoggle', type: 'button', on: { click: () => {
      this.more = !this.more;
      show();
      toggle.dispatchEvent(new CustomEvent('jud-resize', { bubbles: true }));
    } } }, '更多');
    const show = () => { more.hidden = !this.more; toggle.setAttribute('aria-expanded', String(this.more)); };
    show();
    return h('article', { class: 'jud-story' },
      h('header', null,
        h('p', { class: 'jud-kicker' }, h('span', null, parts.find((p) => p.id === story.part)!.title), h('i', null, '士師記 '), story.span),
        h('h2', null, story.title)),
      story.beats.length > 1 ? h('ol', { class: 'jud-steps', 'aria-label': '故事經過' }, ...story.beats.map((b, i) => h('li', null,
        h('button', { type: 'button', class: i < state.beat ? 'is-done' : undefined, title: b.head, 'aria-label': `${i + 1}. ${b.head}`, 'aria-current': i === state.beat ? 'step' : undefined, on: { click: () => { setPlaying(false); open(story.id, i, false); } } })))) : null,
      h('div', { class: 'jud-scroll' }, h('div', { class: 'jud-beat', 'aria-live': 'polite' },
        h('div', { class: 'jud-tell' }, h('h3', null, beat.head), h('p', null, beat.say, ...refList(beat.refs ?? []))),
        beat.pattern ? h('ol', { class: 'jud-pattern' }, ...PATTERN.map((name) => h('li', null, name))) : null,
        state.beat === 0 && story.who ? h('dl', { class: 'jud-who' }, ...story.who.map((w) => h('div', null, h('dt', null, w.name), h('dd', null, w.text)))) : null,
        beat.echo ? h('blockquote', { class: 'jud-echo' }, beat.echo.text, refButton(beat.echo.ref)) : null,
        beat.quote ? h('blockquote', { class: 'jud-quote' + (long ? ' is-long' : '') }, beat.quote.text, refButton(beat.quote.ref)) : null,
        light('上陣', 'came', beat.whole ? null : tribes(beat.came)),
        light('沒有來', 'absent', tribes(beat.absent)),
        light('被攻打', 'target', tribes(beat.target)),
        light('還住著原來的居民', 'cold', beat.cold?.length ? '' : null)), more),
      h('div', { class: 'jud-nav' },
        h('button', { class: 'jud-round', type: 'button', 'aria-label': '上一步', title: '上一步', on: { click: () => { setPlaying(false); step(-1); } } }, icon(ICONS.prev)),
        h('button', { class: 'jud-main' + (last ? ' is-next' : ''), type: 'button', on: { click: () => { setPlaying(false); if (last && !next) open(null); else step(1); } } },
          last ? (next ? `下一個：${next.title}` : '回到整張地圖') : '下一步'),
        h('button', { class: 'jud-round', type: 'button', 'aria-label': state.playing ? '暫停' : '自動播放', title: state.playing ? '暫停' : '自動播放', 'aria-pressed': String(state.playing), on: { click: () => setPlaying(!state.playing) } }, icon(state.playing ? ICONS.pause : ICONS.play)),
        toggle));
  }

  private details(story: Story): HTMLElement {
    const row = (label: string, ...value: (Node | string | null)[]) => h('div', { class: 'jud-row' }, h('dt', null, label), h('dd', null, ...value));
    const tribes = (list?: Story['came']) => (list ?? []).map((t) => h('span', { class: 'jud-pair' }, t.as ?? TRIBES[t.tribe], refButton(t.ref)));
    // 只列畫面上標出來的地點；單純用來取景的不算
    const used = new Set(story.beats.flatMap((b) => [...(b.mark ?? b.at), ...(b.own ?? []).flat(), ...(b.foe ?? []).flat()]).concat(story.lamp));
    const notes = [...used].map((id) => places[id]!).filter((p) => p.note);
    return h('div', { class: 'jud-more' },
      h('dl', null,
        story.beats.length > 1 ? row('經過', h('ol', { class: 'jud-outline' }, ...story.beats.map((b, i) => h('li', null,
          h('button', { type: 'button', 'aria-current': i === state.beat ? 'step' : undefined, on: { click: () => { setPlaying(false); open(story.id, i, false); } } }, b.head))))) : null,
        ...(state.beat ? story.who ?? [] : []).map((w) => row(w.name, w.text)),
        row('在哪裡', story.where),
        story.foe ? row('對手', story.foe.name, refButton(story.foe.ref)) : null,
        story.came?.length ? row('上陣的支派', ...tribes(story.came)) : null,
        story.absent?.length ? row('沒有來的', ...tribes(story.absent)) : null,
        ...notes.map((p) => row(p.name, p.note!)),
        story.links?.length ? row('相關網站', ...story.links.map((l) => h('a', { href: new URL(SITE_ROOT + l.path, document.baseURI).href }, l.label))) : null,
        entries[story.id]?.length ? row('知識庫條目', h('span', { class: 'jud-entries' }, ...entries[story.id]!.map((e) => h('a', { href: e.url, target: '_blank', rel: 'noopener' }, e.name)))) : null),
      story.cycle ? h('button', { class: 'jud-link', type: 'button', on: { click: () => setSheet('cycle') } }, '和其他士師的循環對照') : null);
  }
}
