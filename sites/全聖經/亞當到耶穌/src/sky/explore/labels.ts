import { descendantCount, type PersonGraph } from '../../data/model';
import { button, h } from '../../ui/dom';
import type { SkyMap, SkyPlace, SkyStar, Stage } from '../types';
import { center, type Area, type Point, type View } from './camera';
import type { Relations, Step } from './relations';

export interface Box extends Point { width: number; height: number }
export function fits(box: Box, area: Area, used: Box[]) {
  if (box.x < area.left || box.y < area.top || box.x + box.width > area.right ||
    box.y + box.height > area.bottom) return false;
  for (const other of used) {
    if (box.x < other.x + other.width + 6 && box.x + box.width + 6 > other.x &&
      box.y < other.y + other.height + 6 && box.y + box.height + 6 > other.y) return false;
  }
  return true;
}

const colors = { m: '#ffd78f', l: '#a5eef8', c: '#fff0cf', x: '#fff0cf', t: '#dfe6ff', a: '#f6dcb4' };
const main = new Set(['亞當', '挪亞', '亞伯拉罕', '以撒', '以色列', '猶大', '大衛', '所羅巴伯', '約瑟', '耶穌']);
const inside = (x: number, y: number, a: Area) => x >= a.left && x <= a.right && y >= a.top && y <= a.bottom;

interface Label extends Box {
  star: SkyStar;
  node?: HTMLButtonElement;
  slot: number;
  word: string;
  large: boolean;
  path: boolean;
  shown: boolean;
}

function label(star: SkyStar): Label {
  return { star, x: 0, y: 0, width: 0, height: 0, slot: 0, word: '',
    large: false, path: false, shown: false };
}

export function createLabels(map: SkyMap, graph: PersonGraph, stage: Stage, relations: Relations,
  choose: (id: string) => void, visit: (place: SkyPlace) => void) {
  const el = h('div', { className: 'sky-names' });
  const byId = new Map<string, Label>();
  const rank = new Map<string, number>();
  const spacing = new Map<string, number>();
  for (const star of map.stars.values()) {
    byId.set(star.id, label(star));
    const important = main.has(star.name) && ['a', 'c', 'x'].includes(star.line);
    rank.set(star.id, important ? Infinity : descendantCount(star.id, graph));
    let nearest = Infinity;
    for (const other of map.stars.values()) {
      if (star === other) continue;
      const d = (star.x - other.x) ** 2 + (star.y - other.y) ** 2;
      if (d < nearest) nearest = d;
    }
    spacing.set(star.id, Math.sqrt(nearest));
  }
  const all = [...byId.values()].sort((a, b) => rank.get(b.star.id)! - rank.get(a.star.id)!);
  // 大的先排；人少的拉近了才寫
  const places = [...map.places].sort((a, b) => b.ids.length - a.ids.length).map(place => {
    const node = button(place.name, () => visit(place), 'sky-place');
    el.append(node);
    return { place, node, small: place.ids.length < 14 && !place.name.endsWith('支派'), x: 0, y: 0, width: 0, height: 0 };
  });
  const used: Box[] = [];
  let visible: Label[] = [], next: Label[] = [];
  let selected: string | null = null;
  let group: Label[] = [];

  function focus(id: string | null, steps?: Step[] | null, other?: string) {
    selected = id;
    for (const item of group) {
      item.word = '';
      item.large = item.path = false;
    }
    group = [];
    if (!id) return;
    const add = (key: string, word = '') => {
      const item = byId.get(key);
      if (!item || group.includes(item)) return;
      item.word = word;
      item.large = key === id;
      item.path = !!steps;
      group.push(item);
    };
    add(id);
    if (steps) {
      for (const step of steps) add(step.id, step.word);
    } else if (other) add(other);
    else {
      for (const r of relations.relativesOf(id)) add(r.id, r.word);
      for (const ancestor of relations.lineage(id)) add(ancestor);
    }
  }

  /** 這一點上寫的是誰，或哪一群 */
  function at(p: Point): string | SkyPlace | null {
    const on = (box: Box) => p.x >= box.x - 3 && p.x <= box.x + box.width + 3 && p.y >= box.y - 3 && p.y <= box.y + box.height + 3;
    return visible.find(on)?.star.id ?? places.find(box => !box.node.hidden && on(box))?.place ?? null;
  }

  function draw(view: View, area: Area, hovered: string | null) {
    const phone = area.width < 700;
    const size = phone ? 16 : 17;
    const count = phone ? 60 : 140;
    const c = center(area);
    const scale = view.scale;
    const left = view.x + (area.left - c.x) / scale, right = view.x + (area.right - c.x) / scale;
    const top = view.y + (area.top - c.y) / scale, bottom = view.y + (area.bottom - c.y) / scale;
    used.length = next.length = 0;
    let edges = 0, lost = false;

    function place(item: Label) {
      if (item.shown || used.length >= count) return;
      const { star, word, large, path } = item;
      if (!word && !lost && (star.x < left || star.x > right || star.y < top || star.y > bottom)) return;
      const px = c.x + (star.x - view.x) * scale;
      const py = c.y + (star.y - view.y) * scale;
      const edge = !inside(px, py, area);
      if (edge && !lost && (!word || path || edges >= 5)) return;
      const font = large ? (phone ? 28 : 32) : size;
      const inline = path || edge;
      const nameWidth = star.name.length * font;
      const wordWidth = word.length * 13;
      item.width = Math.ceil((inline ? nameWidth + wordWidth + (word ? 6 : 0) : Math.max(nameWidth, wordWidth)) + (edge ? 35 : 4));
      item.height = edge ? 32 : font + 5 + (word && !inline ? 17 : 0);
      let angle = 0;
      if (edge) {
        const dx = px - c.x, dy = py - c.y;
        const reach = Math.min((area.right - c.x - item.width / 2) / Math.abs(dx),
          (area.bottom - c.y - item.height / 2) / Math.abs(dy));
        item.x = Math.round(c.x + dx * reach - item.width / 2);
        item.y = Math.round(c.y + dy * reach - item.height / 2);
        item.x = Math.max(area.left, Math.min(area.right - item.width, item.x));
        item.y = Math.max(area.top, Math.min(area.bottom - item.height, item.y));
        angle = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
        if (!fits(item, area, used)) return;
        edges++;
      } else {
        let found = false;
        for (let n = 0; n < 8; n++) {
          const slot = (item.slot + n) % 8;
          item.x = Math.round(px - item.width / 2);
          item.y = Math.round(py - item.height / 2);
          const gap = large ? 18 : 9;
          if (slot === 0 || slot === 4 || slot === 5) item.y = Math.round(py + gap);
          if (slot === 1 || slot === 6 || slot === 7) item.y = Math.round(py - gap - item.height);
          if (slot === 2 || slot === 4 || slot === 6) item.x = Math.round(px + gap);
          if (slot === 3 || slot === 5 || slot === 7) item.x = Math.round(px - gap - item.width);
          if (!fits(item, area, used)) continue;
          item.slot = slot;
          found = true;
          break;
        }
        if (!found) return;
      }
      if (!item.node) {
        item.node = button('', () => choose(star.id), 'sky-name');
        item.node.style.color = colors[star.line];
        el.append(item.node);
      }
      const node = item.node;
      const key = word + ':' + font + ':' + inline + ':' + edge;
      if (node.dataset.key !== key) {
        node.dataset.key = key;
        node.classList.toggle('edge', edge);
        node.classList.toggle('inline', inline);
        node.style.fontSize = font + 'px';
        node.style.width = item.width + 'px';
        node.style.height = item.height + 'px';
        const relation = word ? h('small', {}, word) : null;
        node.replaceChildren(...(inline && relation ? [relation, star.name] : [star.name, ...(relation ? [relation] : [])]));
        if (edge) node.append(h('span', { className: 'sky-arrow', 'aria-hidden': 'true' }));
      }
      if (edge) node.lastElementChild!.setAttribute('style', 'transform:rotate(' + angle + 'deg)');
      node.hidden = false;
      const anchor = stage.star(star.id);
      const x = edge ? item.x : item.x + Math.round(anchor.x - px);
      const y = edge ? item.y : item.y + Math.round(anchor.y - py);
      node.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      item.shown = true;
      next.push(item);
      used.push(item);
    }

    if (selected) {
      const me = byId.get(selected)!;
      place(me);
      // 選中的那顆星和它的圈，別的名字不要蓋上去
      used.push({ x: c.x + (me.star.x - view.x) * scale - 16, y: c.y + (me.star.y - view.y) * scale - 16, width: 32, height: 32 });
    }
    if (hovered) place(byId.get(hovered)!);
    if (!selected) {
      for (const item of visible) {
        if (rank.get(item.star.id) === Infinity) place(item);
      }
      for (const item of all) {
        if (rank.get(item.star.id) !== Infinity) break;
        place(item);
      }
    }
    for (const box of places) {
      const { place: p, node } = box;
      const alpha = selected ? 0 : Math.min(1, (2.1 - scale) / 1.3);
      node.hidden = true;
      if (alpha <= 0 || used.length >= count || (box.small && p.r * scale < 40)) continue;
      box.width = p.name.length * (phone ? 20 : 26) + 4;
      box.height = 32;
      box.x = Math.round(c.x + (p.x - view.x) * scale - box.width / 2);
      const middle = c.y + (p.y - view.y) * scale - 16, reach = p.r * scale + 12;
      // 名字寫在那群星的下面或上面，不壓在星星上
      const spot = [middle + reach, middle - reach, middle].find(y => fits({ ...box, y: box.y = Math.round(y) }, area, used));
      if (spot === undefined) continue;
      node.hidden = false;
      node.style.opacity = String(alpha * .85);
      node.style.transform = 'translate(' + box.x + 'px,' + box.y + 'px)';
      used.push(box);
    }
    if (selected) {
      for (const item of group) place(item);
    } else {
      const roomy = (item: Label, slack = 1) => spacing.get(item.star.id)! * scale >= (rank.get(item.star.id) ? 10 : 35) * slack;
      for (const item of visible) if (roomy(item, .8)) place(item);
      for (const item of all) {
        if (used.length >= count) break;
        if (roomy(item)) place(item);
      }
      if (!next.length) {
        // 放大到沒有星的地方，指出最近的一個人在哪個方向
        let near = all[0], best = Infinity;
        for (const item of all) {
          const d = (item.star.x - view.x) ** 2 + (item.star.y - view.y) ** 2;
          if (d < best) { best = d; near = item; }
        }
        lost = true;
        place(near);
      }
    }
    for (const item of visible) if (!item.shown) item.node!.hidden = true;
    for (const item of next) item.shown = false;
    const previous = visible;
    visible = next;
    next = previous;
  }
  return { el, focus, draw, at };
}
