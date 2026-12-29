import { expect, it } from 'vitest';
import { choose } from './index';
import { fits, type Box } from './labels';
import { foldedCount } from './panel';

it('名字留六像素空隙，避開工具列和人物卡', () => {
  const area = { left: 10, right: 300, top: 70, bottom: 360, width: 390, height: 844 };
  const boxes: Box[] = [];
  for (let y = 60; y < 370; y += 3) {
    for (let x = 0; x < 320; x += 5) {
      const box = { x, y, width: 54, height: 38 };
      if (fits(box, area, boxes)) boxes.push(box);
    }
  }
  expect(boxes.length).toBeGreaterThan(10);
  for (const a of boxes) {
    expect(a.x).toBeGreaterThanOrEqual(area.left);
    expect(a.y).toBeGreaterThanOrEqual(area.top);
    expect(a.x + a.width).toBeLessThanOrEqual(area.right);
    expect(a.y + a.height).toBeLessThanOrEqual(area.bottom);
    for (const b of boxes) {
      if (a === b) continue;
      expect(Math.abs(a.x - b.x) >= 60 || Math.abs(a.y - b.y) >= 44).toBe(true);
    }
  }
});

it('選人、點空白、選第二人，找不到關係時仍可換人', () => {
  const route = () => null;
  const first = choose({ id: null }, '大衛', route);
  expect(first).toEqual({ id: '大衛' });
  expect(choose(first, null, route)).toEqual({ id: null });
  const waiting = { ...first, steps: null };
  expect(choose(waiting, null, route)).toBe(waiting);
  expect(choose(waiting, '大衛', route)).toBe(waiting);
  const result = choose(waiting, '馬利亞', route);
  expect(result).toEqual({ id: '大衛', other: '馬利亞', steps: null });
  expect(choose(result, '拿單', route)).toEqual({ id: '拿單' });
});

it('只收起同方向的中間幾代', () => {
  const steps = Array.from({ length: 26 }, (_, i) => ({ id: String(i), word: i ? '兒子' : '' }));
  expect(foldedCount(steps.slice(0, 12))).toBe(0);
  expect(foldedCount(steps)).toBe(14);
  steps[8].word = '妻子';
  expect(foldedCount(steps)).toBe(0);
  expect(foldedCount(steps.map(s => ({ ...s, word: '母親' })))).toBe(14);
});
