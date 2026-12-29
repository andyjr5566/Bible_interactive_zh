import { expect, it } from 'vitest';
import { LAND_ROAD, WORLD } from './world';
import type { SkyStar } from './types';
import { DATA, buildGraph } from '../data/model';
import { buildSkyMap } from './map';

const map = buildSkyMap(DATA);
const { stars, links, places } = map;
const all = [...stars.values()];
const main = all.filter((s) => !s.place);
const distance = (a: SkyStar, b: SkyStar) => Math.hypot(a.x - b.x, a.y - b.y);

it('兩份家譜都能找到每一代', () => {
  const placed = new Set([...map.stars.keys(), ...map.ancestors.map((a) => a.id)]);
  for (const [name, length] of [
    ['馬太', 64],
    ['路加', 76],
  ] as const) {
    const line = DATA.spine.lines[name];
    expect(line).toHaveLength(length);
    expect(line.filter((id) => !placed.has(id))).toEqual([]);
  }
  expect(map.ancestors.map((a) => a.name)).toEqual(
    '亞當 塞特 以挪士 該南 瑪勒列 雅列 以諾 瑪土撒拉 拉麥 挪亞 閃 亞法撒 沙拉 希伯 法勒 拉吳 西鹿 拿鶴 他拉 亞伯蘭'.split(
      ' ',
    ),
  );
});

it('星位和連線完整，名單各自獨立', () => {
  const { stars, links, groups, joseph, jesus } = map;
  const ids = [
    ...Object.values(groups)
      .filter((group) => group !== groups.sons)
      .flat(),
    joseph,
    jesus,
    ...all.filter((s) => s.line === 'a').map((s) => s.id),
  ];
  expect(ids.length).toBe(stars.size);
  expect(new Set(ids)).toEqual(new Set(stars.keys()));
  for (const { x, y, k, u } of stars.values()) expect([x, y, k, u ?? 0].every(Number.isFinite)).toBe(true);
  for (const { a, b } of links) expect(stars.has(a) && stars.has(b)).toBe(true);
  for (const [id, x, y] of [
    ['以撒', 308, 682],
    ['大衛', 1026, 206],
    ['撒拉鐵', 1457, 378],
    ['耶穌', 1728, 800],
  ] as const) {
    const star = stars.get(id)!;
    expect(Math.hypot(star.x - x, star.y - y)).toBeLessThan(1);
  }
});

it('星圖和畫布的人物完全相同，每人只在一處', () => {
  const ids = DATA.persons.map((p) => p.id);
  expect(stars.size).toBe(ids.length);
  expect(new Set(stars.keys())).toEqual(new Set(ids));
  expect(new Set(main.map((s) => s.id))).toEqual(buildGraph(DATA).spineIds);
  expect(new Set(places.map((p) => p.name)).size).toBe(places.length);
  const members = places.flatMap((p) => p.ids);
  expect(members.length + main.length).toBe(ids.length);
  expect(new Set(members)).toEqual(new Set(all.filter((s) => s.place).map((s) => s.id)));
  for (const p of places) {
    expect(stars.has(p.anchor)).toBe(true);
    for (const id of p.ids) {
      const s = stars.get(id)!;
      expect(s.place).toBe(p.id);
      expect(Math.hypot(s.x - p.x, s.y - p.y)).toBeLessThanOrEqual(p.r);
      if (s.line === 'a') expect(s.y).toBeGreaterThan(WORLD.horizon);
    }
  }
  expect(new Set(map.groups.tribes)).toEqual(
    new Set(all.filter((s) => s.place && s.line === 't').map((s) => s.id)),
  );
  for (const s of all) if (s.line !== 'a') expect(s.y).toBeLessThanOrEqual(WORLD.horizon - 30);
  for (const id of ['該隱', '羅得', '夏甲', '基土拉', '撒拉', '約坍']) expect(stars.get(id)!.line).toBe('a');
  for (const id of ['以實瑪利', '米甸']) expect(stars.get(id)!.line).toBe('t');
  expect(stars.get('暗嫩')!.place).toBe('大衛');
  expect(stars.get('拔示巴')!.place).toBe('大衛');
  expect(stars.get('掃羅')!.place).toBe('大衛的親屬');
  expect(stars.get('米書蘭#所羅巴伯')!.place).toBe('所羅巴伯');
  for (const p of places) {
    if (p.id !== p.anchor || !map.groups.gold.includes(p.id) && !['大衛','所羅巴伯',map.joseph].includes(p.id)) continue;
    if (p.ids.length > 30) continue;
    const a = stars.get(p.anchor)!;
    expect(Math.hypot(a.x-p.x,a.y-p.y)-p.r,p.name).toBeLessThanOrEqual(60);
  }
  expect(stars.get('以利沙伯')!.place).toBe('利未');
});

it('地上的燈沿路排列，路加另經該南', () => {
  const lamps = map.ancestors.map(({ id }) => stars.get(id)!);
  expect([lamps[0].x, lamps[0].y]).toEqual(LAND_ROAD[0]);
  expect([lamps.at(-1)!.x, lamps.at(-1)!.y]).toEqual(LAND_ROAD.at(-1));
  for (const s of lamps) {
    expect(s.line).toBe('a');
    expect(s.k).toBe(['亞當', '挪亞', '亞伯拉罕'].includes(s.id) ? 1.35 : 1.1);
  }
  for (const line of Object.values(DATA.spine.lines)) {
    for (let i = 1; i <= line.indexOf('亞伯拉罕'); i++) {
      expect(links.some((l) => l.a === line[i - 1] && l.b === line[i] && l.line === 'a')).toBe(true);
    }
  }
});

it('每條旁支只接一位父母、祖先或丈夫', () => {
  const graph = buildGraph(DATA);
  const wives = new Map([...graph.wifeSlots.values()].map((v) => [v.wife, v.husband]));
  const incoming = links.filter((l) => stars.get(l.b)!.place);
  expect(new Set(incoming.map((l) => l.b)).size).toBe(incoming.length);
  for (const p of DATA.persons) {
    const star = stars.get(p.id)!;
    if (!star.place) continue;
    const parent =
      p.parents?.find((v) => v.role !== '母' && stars.has(v.id)) ?? p.parents?.find((v) => stars.has(v.id));
    const ancestor = p.descends?.find((v) => stars.has(v.id));
    const expected = parent?.id ?? ancestor?.id ?? wives.get(p.id);
    const edge = incoming.find((l) => l.b === p.id);
    expect(edge?.a).toBe(expected);
    expect(star.loose).toBe(!expected);
    if (!edge) continue;
    expect(!!edge.dashed).toBe(!parent && !!ancestor);
    expect(edge.line).toBe(map.groups.sons.includes(p.id) ? 'h' : star.line);
  }
  for (const [child, parent] of graph.treeParent) {
    if (!stars.has(parent) || !stars.has(child)) continue;
    const edge = links.find((l) => l.a === parent && l.b === child);
    if (!edge) continue;
    const person = graph.byId.get(child)!;
    const recorded = [...(person.parents ?? []), ...(person.descends ?? [])].some((r) => r.id === parent);
    expect(recorded || wives.get(child) === parent, child).toBe(true);
  }
  expect(
    links
      .filter((l) => l.line === 'h')
      .map((l) => l.b)
      .sort(),
  ).toEqual([...map.groups.sons].sort());
});

const segments = links.map((l) => [stars.get(l.a)!, stars.get(l.b)!] as const);
function clearance(p: SkyStar, a: SkyStar, b: SkyStar) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
it('星星、圓區和主線之間留有空間', () => {
  let closest = Infinity,
    mainGap = Infinity;
  for (let i = 0; i < all.length; i++)
    for (let j = 0; j < i; j++) {
      const a = all[i],
        b = all[j];
      const gap = distance(a, b);
      closest = Math.min(closest, gap);
      if (!!a.place !== !!b.place) mainGap = Math.min(mainGap, gap);
    }
  expect(closest).toBeGreaterThanOrEqual(7);
  expect(mainGap).toBeGreaterThanOrEqual(14);
  const spine = segments.filter(([a, b]) => !a.place && !b.place);
  for (const s of all)
    if (s.place) {
      expect(Math.min(...spine.map(([a, b]) => clearance(s, a, b))), s.id).toBeGreaterThanOrEqual(14);
    }
  for (const a of places)
    for (const b of places)
      if (a !== b) {
        expect(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r, a.name + b.name).toBeGreaterThanOrEqual(6);
      }
});

function side(a: SkyStar, b: SkyStar, c: SkyStar) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
it('各群內的連線長度和交叉比例', () => {
  for (const p of places) {
    const edges = segments.filter(([a, b]) => a.place === p.id && b.place === p.id);
    const lengths = edges.map(([a, b]) => distance(a, b)).sort((a, b) => a - b);
    const mid = Math.floor(lengths.length / 2);
    if (lengths.length) {
      const median = (lengths[mid] + lengths[Math.floor((lengths.length - 1) / 2)]) / 2;
      expect(lengths.at(-1), p.name).toBeLessThanOrEqual(4 * median);
    }
    let crossings = 0;
    for (let i = 0; i < edges.length; i++)
      for (let j = 0; j < i; j++) {
        const [a, b] = edges[i],
          [c, d] = edges[j];
        if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) crossings++;
      }
    expect(crossings, p.name).toBeLessThanOrEqual((0.02 * edges.length * (edges.length - 1)) / 2);
  }
});

it('重建星圖結果一致', () => {
  expect(buildSkyMap(DATA)).toEqual(map);
});
