import { pathToFirstAncestor, type PersonGraph } from '../../data/model';
import type { GenealogyData } from '../../data/types';
import { createPersonCard } from '../../ui/card';
import { createDialogs, traceMessage } from '../../ui/dialogs';
import { button, h } from '../../ui/dom';
import { createSearch } from '../../ui/search';
import type { Area } from './camera';
import type { Step } from './relations';

function direction(steps: Step[]) {
  if (!steps.length) return '';
  if (steps.every(s => /^(兒子|女兒|兒女)$/.test(s.word))) return '祖先';
  if (steps.every(s => /^(父親|母親)$/.test(s.word))) return '後代';
  return '';
}

export function foldedCount(steps: Step[]) {
  return steps.length > 12 && direction(steps.slice(6, -6)) ? steps.length - 12 : 0;
}

export function createPanel(host: HTMLElement, top: HTMLElement, data: GenealogyData, graph: PersonGraph,
  actions: {
    choose(id: string | null): void;
    select(id: string | null): void;
    relate(id: string): void;
    trace(ids: string[]): void;
    key(key: string): boolean;
    story(): void;
    resize(area: Area): void;
  }) {
  const dialogs = createDialogs(data, graph, p => actions.select(p.id));
  const card = createPersonCard(data, {
    select: actions.select, tree: actions.select, relate: actions.relate,
    verse: dialogs.openVerse, note: dialogs.openNote,
    trace(id) {
      const path = pathToFirstAncestor(id, data, graph);
      card.setTraceMessage(path ? '' : traceMessage(graph.byId.get(id)!, graph), path?.hasUnknownGenerations);
      if (path) actions.trace(path.ids);
    },
  });
  card.el.querySelector('.ag-card-close')!.addEventListener('click', () => actions.select(null));
  const route = h('section', { className: 'sky-route', hidden: true, 'aria-label': '親屬關係' });
  const sheet = h('div', { className: 'sky-sheet-box', hidden: true }, card.el, route);
  const grip = button('收合', () => {
    const folded = sheet.classList.toggle('folded');
    grip.setAttribute('aria-expanded', String(!folded));
    grip.textContent = folded ? '展開' : '收合';
    resize();
  }, 'sky-grip');
  sheet.prepend(grip);
  const hint = h('div', { className: 'sky-hint' }, '點一顆星，看他的家人');
  const control = (label: string, action: () => void, title = label) => {
    const el = button(label, action, 'sky-button');
    el.setAttribute('aria-label', title);
    return el;
  };
  const bar = h('nav', { className: 'sky-tools', 'aria-label': '星空' }, hint,
    control('看故事', actions.story), control('看全部', () => actions.key('0')),
    control('−', () => actions.key('-'), '縮小'), control('＋', () => actions.key('+'), '放大'));
  const search = createSearch(data, p => {
    closeSearch();
    actions.choose(p.id);
  });
  const input = search.el.querySelector('input')!;
  const results = search.el.querySelector<HTMLElement>('.ag-search-results')!;
  const toggle = control('搜尋', () => {
    if (top.classList.contains('searching')) closeSearch();
    else {
      top.classList.add('searching');
      toggle.textContent = '取消';
      toggle.setAttribute('aria-label', '取消搜尋');
      input.focus({ preventScroll: true });
    }
  });
  toggle.classList.add('sky-search-toggle');
  top.lastElementChild!.before(search.el, toggle);
  const el = h('div', { className: 'sky-panel-ui', hidden: true }, bar, sheet, dialogs.verseLayer);
  host.append(el);

  function closeSearch() {
    top.classList.remove('searching');
    toggle.textContent = '搜尋';
    toggle.setAttribute('aria-label', '搜尋');
    search.close();
    input.value = '';
  }
  function resize() {
    if (el.hidden) return;
    const bounds = top.getBoundingClientRect();
    const tools = bar.getBoundingClientRect();
    const box = sheet.getBoundingClientRect();
    const wide = !sheet.hidden && box.width < host.clientWidth * .65;
    actions.resize({
      width: host.clientWidth, height: host.clientHeight,
      left: bounds.left, right: wide ? box.left - 8 : bounds.right,
      top: bounds.bottom + 8, bottom: !sheet.hidden && !wide ? box.top - 8 : tools.top - 8,
    });
  }
  const observer = new ResizeObserver(resize);
  for (const node of [top, bar, sheet]) observer.observe(node);
  document.addEventListener('keydown', event => {
    if (el.hidden || host.hidden || !dialogs.verseLayer.hidden || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') {
      if (top.classList.contains('searching') || !results.hidden) {
        closeSearch();
        host.querySelector('canvas')!.focus({ preventScroll: true });
      } else if (!route.hidden) actions.select(current);
      else actions.select(null);
    } else if (!(event.target as Element).closest('input,summary,a,.ag-search,.ag-modal-layer') && actions.key(event.key)) {
      event.preventDefault();
    }
  });

  let current: string | null = null;
  const name = (id: string) => graph.byId.get(id)!.name;
  function show(id: string | null, other?: string, steps?: Step[] | null) {
    const keyboard = document.activeElement?.matches(':focus-visible');
    current = id;
    if (id) {
      hint.hidden = true;
      try { localStorage.setItem('adam-jesus:sky-hint', '1'); } catch {}
    }
    sheet.hidden = !id;
    sheet.classList.remove('folded');
    grip.textContent = '收合';
    grip.setAttribute('aria-expanded', 'true');
    route.hidden = steps === undefined;
    card.el.hidden = !route.hidden;
    card.show(id && route.hidden ? graph.byId.get(id)! : null);
    card.el.querySelector('.ag-card-body')?.scrollTo(0, 0);
    route.replaceChildren();
    if (id && !route.hidden) {
      if (!other) {
        route.append(h('h2', {}, '再點一個人，看他和' + name(id) + '的關係'),
          control('取消', () => actions.select(id)));
      } else {
        route.append(h('h2', {}, name(id) + '和' + name(other) + '的關係'),
          control('換一個人', () => actions.relate(id)), control('關閉', () => actions.select(id)));
        if (!steps) route.append(h('p', {}, '聖經沒有寫他們兩人有親屬關係。'));
        else {
          const relation = direction(steps.slice(1));
          if (relation) route.append(h('p', {}, name(id) + '是' + name(other) + '的' + relation));
          const list = h('div', { className: 'sky-steps' });
          const step = (s: Step) => button([s.word, name(s.id)].filter(Boolean).join(' '), () => actions.select(s.id));
          const count = foldedCount(steps);
          steps.forEach((s, i) => {
            if (count && i === 6) {
              const expand = button('展開中間 ' + count + ' 代', () => {
                const middle = steps.slice(6, -6).map(step);
                expand.replaceWith(...middle);
                middle[0].focus();
              });
              list.append(expand);
            }
            if (!count || i < 6 || i >= steps.length - 6) list.append(step(s));
          });
          route.append(list);
        }
      }
      route.scrollTop = 0;
    }
    resize();
    if (keyboard) {
      const target = !id ? host.querySelector('canvas') : sheet.querySelector<HTMLButtonElement>(
        route.hidden ? '.ag-card-close' : '.sky-route button');
      target?.focus({ preventScroll: true });
    }
  }

  return {
    el, show, resize,
    start() {
      el.hidden = false;
      try { hint.hidden = localStorage.getItem('adam-jesus:sky-hint') === '1'; } catch {}
    },
    hide() {
      el.hidden = true;
      closeSearch();
      dialogs.closeDialog();
    },
  };
}
