import { expect, it } from 'vitest';
import { DATA, buildGraph } from '../../data/model';
import { createRelations } from './relations';

const graph = buildGraph(DATA);
const relations = createRelations(DATA, graph);
const words = (id: string) => Object.fromEntries(relations.relativesOf(id).map(r => [r.id, r.word]));

it('稱呼照經文寫的關係', () => {
  expect(words('以撒')).toMatchObject({ 亞伯拉罕: '父親', 撒拉: '母親', 利百加: '妻子', 以掃: '兒子', 以色列: '兒子', 以實瑪利: '兄弟' });
  expect(words('以色列')).toMatchObject({ 拉班: '母舅', 底拿: '女兒', 以掃: '兄弟' });
  expect(words('底拿')).toMatchObject({ 西緬: '哥哥', 利未: '哥哥' });
  expect(words('大衛')).toMatchObject({ 洗魯雅: '姊妹' });
});

it('每一筆關係兩邊都看得到，沒有自己和重複', () => {
  for (const { id } of DATA.persons) {
    const near = relations.relativesOf(id);
    expect(new Set(near.map(r => r.id)).size).toBe(near.length);
    for (const r of near) {
      expect(r.id).not.toBe(id);
      expect(r.word).toBeTruthy();
      expect(relations.relativesOf(r.id).some(back => back.id === id)).toBe(true);
    }
  }
});

it('兩個人之間的路一步一步接得起來', () => {
  const steps = relations.route('大衛', '以撒')!;
  expect(steps.at(0)).toEqual({ id: '大衛', word: '' });
  expect(steps.slice(1).every(s => s.word === '父親')).toBe(true);
  expect(relations.route('以掃', '以色列')!.map(s => s.word)).toEqual(['', '兄弟']);
  expect(relations.route('大衛', '大衛')).toHaveLength(1);
  for (let i = 1; i < steps.length; i++) expect(words(steps[i - 1].id)[steps[i].id]).toBe(steps[i].word);
  expect(relations.route('亞當', '西庇太')).toBeNull();
  // 大衛的兒子拿單一路傳到約瑟，不繞去所羅門那一支
  expect(relations.route('拿單', '約瑟#馬利亞的丈夫')!.slice(1).every(s => /^(兒子|兒女)$/.test(s.word))).toBe(true);
  expect(relations.route('大衛', '掃羅')!.map(s => s.word)).toEqual(['', '妻子', '父親']);
});

it('點一個人，一路亮到亞當', () => {
  const focus = relations.focusOn('大衛');
  expect(focus.stars.get('大衛')).toBe(1);
  expect(focus.stars.get('亞當')).toBeGreaterThan(.5);
  expect(focus.links.filter(l => l.kind === 'up').at(-1)!.b).toBe('亞當');
  for (const { a, b } of focus.links) expect(focus.stars.has(a) && focus.stars.has(b)).toBe(true);
});
