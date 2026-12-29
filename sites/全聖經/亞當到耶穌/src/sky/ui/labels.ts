import { h } from '../../ui/dom';
import { namesAt } from '../film/director';
import type { Anchor, Film, FilmLevels, SkyMap, SkyTag, Stage } from '../types';

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
type Point = { x: number; y: number };
const overlaps = (a: Box, b: Box, gap: number) =>
  a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;

export function createLabels(host: HTMLElement, map: SkyMap, film: Film, stage: Stage) {
  const layer = h('div', { className: 'sky-labels', 'aria-hidden': 'true' });
  host.append(layer);
  const nodes = new Map<string, HTMLElement>();
  const directions = new Map<string, Point>();
  const visible = new Set<string>();
  const tagSpots = new Map<string, string>();
  const middle = new Set([...map.groups.middle, map.joseph, map.jesus]);
  const highlights = new Set(['亞當', '挪亞', '閃', '亞伯蘭']);

  // 同一個版面只選一次方向，鏡頭掠過星線時名字就不會跳到另一邊。
  function normal(id: string, tall: boolean) {
    const key = id + ':' + tall;
    const saved = directions.get(key);
    if (saved) return saved;
    const star = map.stars.get(id)!;
    if (map.groups.sons.includes(id)) {
      if (tall) {
        if (id === '拿弗他利') return { x: 0, y: -1 };
        if (id === '但' || id === '流便') return { x: 1, y: 0 };
        if (id === '西布倫') return { x: -1, y: 0 };
        if (id === '便雅憫') return { x: 1, y: 0 };
      }
      if (id === '西布倫') return { x: 0, y: 1 };
      if (id === '但') return { x: -1, y: 1 };
      if (id === '迦得') return { x: -1, y: 1 };
      if (id === '便雅憫') return { x: -1, y: 1 };
      if (id === '流便') return { x: 0, y: 1 };
      if (id === '以薩迦') return { x: 0, y: -1 };
      if (id === '利未') return { x: 0, y: 1 };
      return { x: star.x < 350 ? -1 : 1, y: 0 };
    }
    if (id === '耶穌') return { x: -1, y: 0 };
    if (id === map.joseph) return { x: 1, y: 1 };
    if (id === '希里') return { x: -1, y: 0 };
    if (id === '馬利亞#耶穌的母親') return { x: 1, y: 0 };
    const links = map.links.filter(link => link.line === star.line);
    const prev = links.find(link => link.b === id)?.a ?? id;
    const next = links.find(link => link.a === id)?.b ?? id;
    const a = stage.star(prev), b = stage.star(next);
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    // 橫的畫面一代一代很擠，路加這條的名字輪流放兩邊
    const turn = star.line === 'c' ? map.groups.common.indexOf(id) % 2 === 0 : star.line === 'l' && !tall ? map.groups.cyan.indexOf(id) % 2 === 1 : star.line === 'm';
    const side = turn ? -1 : 1;
    const point = length > .01 ? { x: -dy * side / length, y: dx * side / length } : { x: 0, y: -1 };
    directions.set(key, point);
    return point;
  }

  // 線的名字。橫的畫面排在人名之後，從指定的那一代往兩頭找第一個不壓到線和人名的空位；
  // 直拿手機放不下，就放在線頭那個人名的位置，人名讓開。
  function placeTags(tags: SkyTag[], t: number, light: number, tall: boolean, size: number,
    width: number, height: number, blocked: Box[], kept: Set<string>) {
    if (!tags.length) return;
    const stars = [...map.stars.values()].filter(star => star.line === 'm' || star.line === 'l' || star.line === 'c')
      .map(star => stage.star(star.id)).filter(at => at.visible);
    for (const tag of tags) {
      const head = tall ? tag.tall : undefined;
      const since = t - (film.born.get(head ?? tag.near) ?? t + 1);
      if (since < 0) continue;
      const key = 'tag:' + tag.near + ':' + tall;
      const line = tag.tone === 'gold' ? map.groups.gold : map.groups.cyan;
      const from = line.indexOf(tag.near);
      const spots = head ? [{ id: head, gap: .8, name: head }] : line.map((id, i) => ({ id, far: Math.abs(i - from) }))
        .sort((a, b) => a.far - b.far).flatMap(({ id }) => [2.2, 3].map(gap => ({ id, gap, name: id + ':' + gap })));
      const last = tagSpots.get(key);
      if (last) spots.sort((a, b) => +(b.name === last) - +(a.name === last));
      const w = size * tag.text.length * 1.12, tallOfText = size * 1.25;
      for (const spot of spots) {
        const anchor = stage.star(spot.id);
        if (!anchor.visible) continue;
        const dir = head ? { x: Math.sign(normal(head, tall).x), y: 0 } : normal(spot.id, tall);
        const x = anchor.x + dir.x * size * spot.gap - (.5 - .5 * dir.x) * w;
        const y = anchor.y + dir.y * size * spot.gap - (.5 - .5 * dir.y) * tallOfText;
        const box = { left: x, top: y, right: x + w, bottom: y + tallOfText };
        if (x < 8 || y < 8 || box.right > width - 8 || box.bottom > height - 8) continue;
        if (blocked.some(other => overlaps(other, box, 12))) continue;
        if (stars.some(at => overlaps({ left: at.x, right: at.x, top: at.y, bottom: at.y }, box, head ? 3 : 14))) continue;
        let node = nodes.get(key);
        if (!node) {
          node = h('span', { className: 'sky-label sky-tag' }, h('span', {}, tag.text));
          layer.append(node);
          nodes.set(key, node);
        }
        node.style.color = tag.tone === 'gold' ? '#ffd78f' : '#a5eef8';
        node.style.fontSize = size + 'px';
        node.style.transform = `translate(${x}px,${y}px)`;
        node.style.opacity = '1';
        node.firstElementChild!.setAttribute('style', 'opacity:' + Math.min(1, since / .4) * light);
        blocked.push(box);
        kept.add(key);
        tagSpots.set(key, spot.name);
        break;
      }
    }
  }

  function draw(t: number, levels: FilmLevels, tall: boolean, width: number, height: number, blocked: Box[]) {
    const items: { key: string; box: Box; rank: number; distance: number; opacity: number }[] = [];
    const phone = width < 700 || height < 500;
    const names = namesAt(film, t);
    const dawn = names.ids.includes(map.jesus) && names.ids.includes(map.groups.goldLate[0]);
    const small = Math.min(24, Math.max(16, width * .0136)), big = Math.min(46, Math.max(30, width * .026));

    function add(key: string, text: string, anchor: Anchor, dir: Point, size: number,
      color: string, rank: number, opacity: number) {
      if (!anchor.visible || opacity <= 0) return;
      let node = nodes.get(key);
      if (!node) {
        node = h('span', { className: 'sky-label' }, h('span', {}, text));
        layer.append(node);
        nodes.set(key, node);
      }
      const gap = key === '耶穌' ? 16 + 34 * levels.morning : Math.max(8, size * .55);
      const x = anchor.x + dir.x * gap, y = anchor.y + dir.y * gap;
      const w = size * text.length, heightOfText = size * 1.25;
      const left = x - (.5 - .5 * dir.x) * w, top = y - (.5 - .5 * dir.y) * heightOfText;
      const box = { left, top, right: left + w, bottom: top + heightOfText };
      if (left < 2 || top < 2 || box.right > width - 2 || box.bottom > height - 2) return;
      node.style.color = color;
      node.style.fontSize = size + 'px';
      node.style.transform = `translate(${x}px,${y}px) translate(${(dir.x - 1) * 50}%,${(dir.y - 1) * 50}%)`;
      const distance = rank === 0 ? anchor.depth : Math.hypot(anchor.x - width / 2, anchor.y - height / 2);
      items.push({ key, box, rank, distance, opacity });
    }

    for (const id of names.ids) {
      const star = map.stars.get(id)!;
      const anchor = stage.star(id);
      if (!anchor.visible || anchor.y >= blocked.at(-1)!.top) continue;
      const rank = id === '大衛' || id === '耶穌' ? 6 : id === '以撒' ? 5 : middle.has(id) ? 4 :
        star.line === 'm' || star.line === 'l' ? 3 : star.line === 'c' ? 2 : 1;
      const color = star.line === 'm' ? '#ffd78f' : star.line === 'l' ? '#a5eef8' :
        star.line === 'c' ? '#fff0cf' : '#dfe6ff';
      const size = dawn && id === map.jesus ? (phone ? 30 : 46) :
        dawn && id === map.joseph ? (phone ? 19 : 25) :
        rank >= 5 ? (phone ? 28 : big) : (phone ? 15.5 : small);
      const opacity = Math.min(1, (t - (film.born.get(id) ?? t)) / .4);
      const direction = dawn && id === map.jesus ? { x: 1, y: -1 } :
        dawn && (id === map.joseph || star.line === 'l') ? { x: -1, y: 0 } :
        dawn && star.line === 'm' ? { x: 1, y: 0 } :
        id === '猶大' && tall && names.ids.includes('利未') ? { x: 1, y: 0 } :
        id === '以色列' && names.ids.includes('猶大') ? { x: -1, y: 0 } :
        id === '大衛' && tall && names.ids.includes('耶穌') ? { x: -1, y: 1 } : normal(id, tall);
      add(id, star.name === '以色列' ? '雅各' : star.name, anchor, direction, size, color, rank, opacity);
    }
    const ending = t >= film.parts.at(-1)!.from;
    if (levels.lamps > 0 && (!ending || t >= film.voices.at(-5)!.at)) map.ancestors.forEach(({ name }, i) => {
      if (ending && (levels.nations > .25 || i > 0 && levels.nations > 0)) return;
      if (levels.lamps <= i + .3 || (levels.ark > .5 && name !== '挪亞')) return;
      const lamp = stage.lamp(i);
      if (lamp.depth > 45 || ending && i > 0 && lamp.depth > 24) return;
      const size = Math.max(14, Math.min(30, 30 - (lamp.depth - 7) * 15 / 23));
      // 挪亞一家是八盞燈，名字放在這一群的上面
      const above = levels.ark * size * 1.5;
      add('lamp:' + i, name, { ...lamp, y: lamp.y - above }, { x: 0, y: -1 }, size, highlights.has(name) ? '#ffe2a0' : '#f6dcb4', 0, ending ? Math.max(0, 1 - levels.nations * 4) : 1);
    });

    // 已經能讀的名字要讓出一點空間，才放回被擋住的名字。
    const kept = new Set<string>();
    const setTags = () => placeTags(names.tags, t, levels.light, tall, phone ? 19 : 26, width, height, blocked, kept);
    if (tall) setTags();
    items.sort((a, b) => b.rank - a.rank || a.distance - b.distance);
    for (const item of items) {
      if (blocked.some(box => overlaps(box, item.box, map.groups.sons.includes(item.key) ? 2 : 10))) continue;
      blocked.push(item.box);
      kept.add(item.key);
      const node = nodes.get(item.key)!;
      node.style.opacity = '1';
      node.firstElementChild!.setAttribute('style', 'opacity:' + item.opacity * levels.light);
    }
    if (!tall) setTags();
    for (const key of visible) if (!kept.has(key)) nodes.get(key)!.style.opacity = '0';
    visible.clear();
    kept.forEach(key => visible.add(key));
  }
  return { draw };
}
