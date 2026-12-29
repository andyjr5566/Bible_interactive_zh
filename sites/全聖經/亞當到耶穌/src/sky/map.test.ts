import { expect, it } from 'vitest';
import { DATA } from '../data/model';
import { buildSkyMap } from './map';

const map = buildSkyMap(DATA);

it('兩份家譜都能找到每一代', () => {
  const placed = new Set([...map.stars.keys(), ...map.ancestors.map((a) => a.id)]);
  for (const [name, length] of [
    ['馬太', 64],
    ['路加', 76],
  ] as const) {
    const line = DATA.spine.lines[name];
    expect(line).toHaveLength(length);
    expect(line.filter((id) => !placed.has(id) && id !== '該南#亞法撒')).toEqual([]);
  }
  expect(map.ancestors.map((a) => a.name)).toEqual(
    '亞當 塞特 以挪士 該南 瑪勒列 雅列 以諾 瑪土撒拉 拉麥 挪亞 閃 亞法撒 沙拉 希伯 法勒 拉吳 西鹿 拿鶴 他拉 亞伯蘭'.split(
      ' ',
    ),
  );
});

it('星位和連線完整，名單各自獨立', () => {
  const { stars, links, groups, joseph, jesus } = map;
  const ids = [...Object.values(groups).flat(), joseph, jesus];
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
