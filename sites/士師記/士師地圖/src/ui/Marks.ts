import type { MapScene, Spot } from '../map/MapScene';
import { h } from './dom';

export interface Mark {
  id: string;
  kind: 'lamp' | 'place' | 'area' | 'cold' | 'tribe';
  at: Spot;
  label?: string;
  sub?: string;
  /** 名字底下的一行小字，說明這地方和故事的關係。 */
  gloss?: string;
  title?: string;
  rank: number;
  bright?: boolean;
  /** 在地圖外的地方：名字停在畫面邊上，指出方向。 */
  edge?: boolean;
  onClick?: () => void;
}
interface Live { mark: Mark; node: HTMLElement; label: HTMLElement | null; w: number; h: number; slot: number }
type Box = [number, number, number, number];

/** 標籤可以放的位置：右、左、上、下、四個斜角。 */
const SLOTS: [number, number][] = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -0.85], [1, 0.85], [-1, -0.85], [-1, 0.85], [1, 1.6], [-1, 1.6], [1, -1.6], [-1, -1.6]];

/** 地圖上的燈、地名和支派名。它們是網頁元素，位置每一格跟著鏡頭更新。 */
export class Marks {
  readonly layer = h('div', { class: 'jud-marks' });
  private live = new Map<string, Live>();
  blocked: Box[] = [];
  /** 沒有被文字和工具列蓋住的範圍。 */
  open: Box = [0, 0, innerWidth, innerHeight];

  constructor(private readonly map: () => MapScene | null) {}

  set(marks: Mark[]): void {
    const keep = new Set(marks.map((m) => m.id));
    for (const [id, item] of this.live) if (!keep.has(id)) { item.node.remove(); this.live.delete(id); }
    for (const mark of marks) {
      const old = this.live.get(mark.id);
      const key = JSON.stringify([mark.kind, mark.label, mark.sub, mark.gloss, mark.bright]);
      if (old && old.node.dataset.key === key) { old.mark = mark; continue; }
      const label = mark.label ? h('span', { class: 'jud-mark-label' }, mark.label, mark.sub ? h('small', { class: mark.sub === '被攻打' ? 'is-red' : undefined }, mark.sub) : null, mark.gloss ? h('em', null, mark.gloss) : null) : null;
      const node = mark.onClick
        ? h('button', { type: 'button', title: mark.title, 'aria-label': mark.title ?? mark.label, on: { click: () => this.live.get(mark.id)?.mark.onClick?.() } }, h('i'), label)
        : h('div', null, h('i'), label);
      node.className = `jud-mark jud-mark-${mark.kind}${mark.bright ? ' is-bright' : ''}`;
      node.dataset.key = key;
      old?.node.remove();
      this.layer.append(node);
      this.live.set(mark.id, { mark, node, label, w: label?.offsetWidth ?? 0, h: label?.offsetHeight ?? 0, slot: old?.slot ?? 0 });
    }
    this.place();
  }

  /** 字體大小或字型載入後，重新量標籤。 */
  measure(): void {
    for (const item of this.live.values()) if (item.label) { item.w = item.label.offsetWidth; item.h = item.label.offsetHeight; }
    this.place();
  }

  place(): void {
    const map = this.map();
    if (!map) return;
    const taken: Box[] = [...this.blocked];
    const free = (b: Box) => taken.every((t) => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3]);
    const items = [...this.live.values()].sort((a, b) => a.mark.rank - b.mark.rank);
    const points = new Map(items.map((item) => [item, map.project(item.mark.at.x, item.mark.at.z, 0.4)]));
    for (const item of items) {
      const p = points.get(item)!;
      if (item.mark.edge) {
        const [x0, y0, x1, y1] = this.open, x = Math.min(x1 - 8, Math.max(x0 + 8, p.x)), y = Math.min(y1 - 16, Math.max(y0 + 16, p.y));
        item.node.classList.toggle('is-edge', x !== p.x || y !== p.y);
        p.x = x; p.y = y;
      }
      if (item.mark.kind !== 'tribe') taken.push([p.x - 6, p.y - 6, p.x + 6, p.y + 6]);
    }
    for (const item of items) {
      const p = points.get(item)!;
      const inside = p.shown && p.x > -40 && p.y > -40 && p.x < innerWidth + 40 && p.y < innerHeight + 40;
      item.node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      item.node.style.visibility = inside ? '' : 'hidden';
      if (!item.label) continue;
      let found = -1;
      const order = [item.slot, ...SLOTS.keys()];
      for (const slot of order) {
        const box = this.box(item, p, slot);
        if (box[0] < 4 || box[2] > innerWidth - 4) continue;
        if (free(box)) { found = slot; break; }
      }
      item.label.classList.toggle('is-hidden', found < 0 && item.mark.rank > 1);
      if (found < 0) { if (item.mark.rank > 1) continue; found = item.slot; }
      item.slot = found;
      const box = this.box(item, p, found);
      taken.push(box);
      item.label.style.transform = `translate(${(box[0] - p.x).toFixed(1)}px, ${(box[1] - p.y).toFixed(1)}px)`;
    }
  }

  private box(item: Live, p: { x: number; y: number }, slot: number): Box {
    const [sx, sy] = SLOTS[slot]!, gap = item.mark.kind === 'lamp' ? 11 : 9;
    const x = sx === 0 ? p.x - item.w / 2 : sx > 0 ? p.x + gap : p.x - gap - item.w;
    const y = p.y - item.h / 2 + sy * (item.h / 2 + (sx === 0 ? gap : 3));
    return [x, y, x + item.w, y + item.h];
  }
}
