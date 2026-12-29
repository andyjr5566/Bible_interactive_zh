import './view-switch.css';
import { button, h } from './dom';

/** 「星空｜畫布」：兩邊用同一個 */
export function createViewSwitch(now: 'sky' | 'canvas', go: () => void) {
  const item = (id: typeof now, label: string) => {
    const el = button(label, () => { if (id !== now) go(); }, '');
    el.setAttribute('aria-pressed', String(id === now));
    return el;
  };
  return h('div', { className: 'view-switch', role: 'group', 'aria-label': '換一種看法' }, item('sky', '星空'), item('canvas', '畫布'));
}
