import { h, svgEl } from '../../ui/dom';
import type { Levels, Stage } from '../types';

export function createCounter(host: HTMLElement, stage: Stage) {
  const layer = h('div', { className: 'sky-marks', 'aria-hidden': 'true' });
  host.append(layer);
  const rings: { node: HTMLElement; circle: SVGCircleElement; born: number }[] = [];
  let clock = 0, release = -1, added = 0, target = 0, raised = 0, start = 0, peak = 0;

  function clear() {
    stage.clearMarks();
    layer.replaceChildren();
    rings.length = 0;
    release = -1;
  }

  function touch(x?: number, y?: number) {
    const i = rings.length;
    const angle = i * 2.4;
    const radius = .32 * Math.sqrt((i % 23) / 23);
    const px = x ?? host.clientWidth * (.45 + radius * Math.cos(angle));
    const py = y ?? host.clientHeight * (.35 + radius * Math.sin(angle));
    stage.touch(px, py, 44);
    // 鍵盤選到已經數過的星，改在旁邊點亮一顆。
    if (x === undefined && stage.marks().length === i) stage.touch(px, py, 0);
    if (stage.marks().length <= i) return;
    const circle = svgEl('circle', { cx: 18, cy: 18, r: 17, pathLength: 1 });
    const svg = svgEl('svg', { width: 36, height: 36 });
    svg.append(circle);
    const node = h('span', { className: 'sky-mark' }, svg, String(i + 1));
    layer.append(node);
    rings.push({ node, circle, born: clock });
    start = added;
    raised = clock;
    target = Math.min(.55, rings.length * .035);
  }

  function update(levels: Levels, now: number, waiting: boolean) {
    clock = now;
    if (!target) return;
    const k = Math.min(1, (clock - raised) / .8);
    added = start + (target - start) * k * k * (3 - 2 * k);
    if (waiting) peak = levels.density + added;
    if (!waiting && release < 0) release = clock;
    if (waiting || levels.density < peak) levels.density = Math.min(1, levels.density + added);
    else target = added = 0;
  }

  function draw() {
    if (!rings.length) return;
    const opacity = release < 0 ? 1 : 1 - (clock - release) / .6;
    if (opacity <= 0) return clear();
    stage.marks().forEach((anchor, i) => {
      const { node, born, circle } = rings[i];
      node.hidden = !anchor.visible;
      node.style.transform = `translate(${anchor.x}px,${anchor.y}px)`;
      node.style.opacity = String(opacity);
      circle.style.strokeDashoffset = String(Math.max(0, 1 - (clock - born) / .3));
      node.classList.toggle('sky-old', i < rings.length - 7);
    });
  }

  return { touch, update, draw, reset() { clear(); added = target = peak = 0; } };
}
