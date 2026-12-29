import './explore.css';
import '../../styles.css';
import { buildGraph } from '../../data/model';
import type { GenealogyData } from '../../data/types';
import type { SkyMap, SkyPlace, SkyStar, Stage } from '../types';
import { center, createCamera, frame, opening, type Point, type View } from './camera';
import { createLabels } from './labels';
import { createPanel } from './panel';
import { createRelations, type Step } from './relations';

export interface Selection {
  id: string | null;
  other?: string;
  steps?: Step[] | null;
}

export function choose(state: Selection, id: string | null, route: (a: string, b: string) => Step[] | null): Selection {
  if (state.id && state.steps === null && !state.other) {
    if (!id || state.id === id) return state;
    return { id: state.id, other: id, steps: route(state.id, id) };
  }
  return { id };
}

export function createExplorer(host: HTMLElement, top: HTMLElement, map: SkyMap, data: GenealogyData,
  stage: Stage, story: () => void) {
  const graph = buildGraph(data);
  const relations = createRelations(data, graph);
  const canvas = host.querySelector('canvas')!;
  const camera = createCamera(canvas, (p, touch) => {
    const hit = under(p, touch);
    if (hit && typeof hit !== 'string') visit(hit);
    else pick(hit);
  }, hover);
  let state: Selection = { id: null };
  let hovered: string | null = null;
  let dirty = true, skip = false, ready = false;
  let pointer: Point | null = null;
  let lastView = camera.view;

  function nearest(p: Point, radius: number) {
    const area = camera.area;
    if (p.x < area.left || p.x > area.right || p.y < area.top || p.y > area.bottom) return null;
    let id = null, best = radius * radius;
    const c = center(area);
    const { x, y, scale } = camera.view;
    const mx = x + (p.x - c.x) / scale, my = y + (p.y - c.y) / scale;
    best /= scale ** 2;
    for (const star of map.stars.values()) {
      const d = (mx - star.x) ** 2 + (my - star.y) ** 2;
      if (d <= best) {
        best = d;
        id = star.id;
      }
    }
    return id;
  }

  /** 滑鼠正指著星就算那顆星；不然看是不是點到名字，再不然找附近的星。手指沒那麼準，以名字為先 */
  const under = (p: Point, touch: boolean) => (touch ? null : nearest(p, 5)) ?? labels.at(p) ?? nearest(p, touch ? 32 : 24);

  function hover(p: Point | null) {
    pointer = p;
    const hit = p && ready ? under(p, false) : null;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    const id = typeof hit === 'string' ? hit : null;
    if (hovered === id) return;
    hovered = id;
    stage.setHover(id);
    dirty = true;
  }

  function visit(place: SkyPlace) {
    select(null);
    camera.fly(frame([{ x: place.x - place.r, y: place.y - place.r },
      { x: place.x + place.r, y: place.y + place.r }], camera.area, 6));
  }
  const labels = createLabels(map, graph, stage, relations, pick, visit);
  labels.el.hidden = true;
  host.append(labels.el);
  const panel = createPanel(host, top, data, graph, {
    choose: pick, select, story,
    key: camera.key,
    relate: id => update({ id, steps: null }),
    trace: ids => camera.fly(frame(points(ids), camera.area)),
    resize(area) {
      const old = camera.area;
      if (old.width === area.width && old.height === area.height && old.left === area.left &&
        old.right === area.right && old.top === area.top && old.bottom === area.bottom) return;
      camera.resize(area);
      dirty = true;
      // 只有高度變，多半是手機的鍵盤或網址列，不動讀者正在看的地方
      if (ready && old.width !== area.width) fit(0);
    },
  });

  function points(ids: string[]) {
    return ids.map(id => map.stars.get(id)).filter((p): p is SkyStar => !!p);
  }

  function fit(seconds: number) {
    const { id, steps, other } = state;
    if (!id) return camera.fly(opening(camera.area), seconds);
    if (other) {
      const ids = steps?.map(s => s.id) ?? [id, other];
      return camera.fly(frame(points(ids), camera.area, 9), seconds);
    }
    const me = map.stars.get(id)!;
    const relatives = relations.relativesOf(id);
    const distance = (p: Point) => Math.hypot(p.x - me.x, p.y - me.y);
    const group: Point[] = [me];
    let target: View | undefined;
    // 先照顧自己的妻兒，再加父母、兄弟；太遠的不勉強，畫面邊上有名字可以點過去
    for (const [kinds, least] of [[['spouse', 'child'], 0], [['parent'], .45], [['sibling'], .6]] as const) {
      const limit = Math.max(1.2, (target?.scale ?? 0) * least);
      const near = points(relatives.filter(r => (kinds as readonly string[]).includes(r.kind)).map(r => r.id));
      near.sort((a, b) => distance(a) - distance(b));
      for (const star of near) {
        group.push(star);
        const next = frame(group, camera.area, 9);
        if (next.scale < limit) group.pop();
        else target = next;
      }
    }
    camera.fly(target ?? frame(group, camera.area, 5), seconds);
  }

  function update(next: Selection, seconds = .85) {
    state = next;
    const { id, steps, other } = state;
    hover(null);
    const focus = steps ? relations.focusRoute(steps) : id ? relations.focusOn(id) : null;
    if (focus && other && !steps) {
      focus.ids.push(other);
      focus.stars.set(other, 1);
    }
    stage.setFocus(focus);
    labels.focus(id, steps, other);
    panel.show(id, other, steps);
    dirty = true;
    if (id) fit(seconds);
    const hash = id ? '#star=' + encodeURIComponent(id) : '';
    if (location.hash !== hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
  }

  function select(id: string | null, seconds = .85) {
    update({ id: id && map.stars.has(id) ? id : null }, seconds);
  }
  function pick(id: string | null) {
    const next = choose(state, id, relations.route);
    if (next !== state) update(next);
  }

  return {
    el: labels.el,
    get selected() { return state.id; },
    get scale() { return camera.view.scale; },
    show(id: string | null) {
      host.classList.add('sky-exploring');
      labels.el.hidden = false;
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', '家譜星空，方向鍵移動，加減鍵縮放，零鍵看全部');
      canvas.style.cursor = 'grab';
      panel.start();
      select(id, 0);
      if (!state.id) camera.fly(opening(camera.area), 0);
      ready = true;
    },
    hide() {
      ready = false;
      hover(null);
      camera.reset();
      canvas.removeAttribute('tabindex');
      canvas.style.cursor = '';
      panel.hide();
      labels.el.hidden = true;
      host.classList.remove('sky-exploring');
      stage.setFocus(null);
      state = { id: null };
    },
    resize: panel.resize,
    tick: camera.tick,
    pose: camera.pose,
    draw() {
      const moving = camera.view !== lastView;
      lastView = camera.view;
      if (moving && skip && !dirty) {
        skip = false;
        return;
      }
      if (moving && pointer) hover(pointer);
      if (dirty || moving || skip) labels.draw(camera.view, camera.area, hovered);
      skip = moving;
      dirty = false;
    },
  };
}
