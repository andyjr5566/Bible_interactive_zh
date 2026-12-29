import { buildGraph } from '../data/model';
import { LAND_ROAD } from './world';
import { layout } from './map/layout';
import type { GenealogyData } from '../data/types';
import type { SkyMap, LineKind, SkyPlace } from './types';
type Point = [number, number];
type Circle = [number, number, number];
const CTRL: Point[] = [
  [236, 842],
  [282, 742],
  [330, 640],
  [420, 515],
  [560, 395],
  [760, 275],
  [1010, 208],
  [1190, 214],
  [1360, 290],
  [1470, 392],
  [1590, 540],
  [1680, 690],
  [1728, 800],
];
function cr(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t,
    t3 = t2 * t;
  return (
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}
function curve(CTRL: Point[]) {
  const LUT: Point[] = [];
  for (let i = 0; i < CTRL.length - 1; i++) {
    const a = CTRL[Math.max(0, i - 1)],
      b = CTRL[i],
      c = CTRL[i + 1],
      d = CTRL[Math.min(CTRL.length - 1, i + 2)];
    for (let k = 0; k < 60; k++) {
      const t = k / 60;
      LUT.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]);
    }
  }
  LUT.push(CTRL.at(-1)!);
  const LEN = [0];
  for (let i = 1; i < LUT.length; i++)
    LEN.push(LEN[i - 1] + Math.hypot(LUT[i][0] - LUT[i - 1][0], LUT[i][1] - LUT[i - 1][1]));
  return (u: number) => {
    const L = u * LEN.at(-1)!;
    let i = LEN.findIndex((v) => v >= L);
    if (i < 1) i = 1;
    const f = (L - LEN[i - 1]) / (LEN[i] - LEN[i - 1]);
    const p = LUT[i - 1],
      q = LUT[i];
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      n = Math.hypot(dx, dy) || 1;
    return { x: p[0] + dx * f, y: p[1] + dy * f, nx: -dy / n, ny: dx / n };
  };
}
const arch = curve(CTRL);
const road = curve(LAND_ROAD);
const TRIBES: Record<string, Circle> = {
  利未: [880, 585, 190],
  約瑟: [1210, 560, 92],
  便雅憫: [1385, 720, 105],
  亞設: [205, 330, 80],
  以薩迦: [605, 640, 48],
  西緬: [455, 250, 62],
  迦得: [1075, 820, 52],
  流便: [700, 840, 44],
  但: [505, 800, 26],
  拿弗他利: [1215, 400, 30],
  西布倫: [470, 665, 26],
  猶大: [703, 135, 138],
};
const anchors: Record<string, string> = { 大衛的親屬:'大衛', 以掃: '以撒', 以實瑪利: '亞伯拉罕', 基土拉的後代: '亞伯拉罕' };
const names: Record<string, string> = {
  約瑟: '約瑟的兩個支派',
  亞當: '該隱一家',
  挪亞: '挪亞的後代',
  閃: '閃的後代',
  希伯: '約坍一家',
  他拉: '他拉一家',
  大衛: '大衛的兒女',
  大衛的親屬: '大衛的親屬',
  以實瑪利: '以實瑪利一家',
  以掃: '以掃一家',
  基土拉的後代: '基土拉的後代',
};
const circles: Record<string, Circle> = {
  亞當: [1730, 1540, 48],
  挪亞: [810, 1530, 73],
  閃: [995, 1490, 34],
  希伯: [1420, 1260, 54],
  他拉: [330, 1320, 61],
  亞伯拉罕: [155, 1190, 22],
  以色列: [280, 575, 19],
  撒門: [730, 352, 10],
  波阿斯: [868, 296, 19],
  所羅門: [989, 154, 22],
  羅波安: [1129, 113, 26],
  亞撒: [1144, 151, 8],
  亞哈謝: [1220, 112, 21],
  約阿施: [1248, 145, 10],
  亞瑪謝: [1275, 168, 10],
  '亞撒利雅#猶大王': [1326, 172, 14],
  亞哈斯: [1374, 182, 14],
  希西家: [1406, 205, 10],
  '瑪拿西#猶大王': [1433, 229, 12],
  亞們: [1455, 251, 9],
  約西亞: [1490, 272, 24],
  約雅敬: [1498, 317, 15],
  法勒斯: [510, 510, 26],
  '約瑟#馬利亞的丈夫': [1760, 674, 24],
  大衛的親屬: [915, 77, 68],
  大衛: [1052, 116, 43],
  約沙法: [1144, 204, 22],
  約蘭: [1176, 129, 12],
  所羅巴伯: [1574, 366, 42],
  耶哥尼雅: [1399, 417, 31],
  以實瑪利: [90, 705, 42],
  以掃: [145, 545, 68],
  基土拉的後代: [70, 850, 34],
  '區域:被擄和歸回時期的人': [1680, 260, 60],
  '區域:北國以色列的王': [1312, 91, 46],
  '區域:猶大亡國前的先知': [1470, 170, 40],
  '區域:新約時代的家庭': [1590, 790, 66],
};
export function buildSkyMap(d: GenealogyData): SkyMap {
  const graph = buildGraph(d);
  const by = new Map(d.persons.map((p) => [p.id, p]));
  const stars: SkyMap['stars'] = new Map(),
    links: SkyMap['links'] = [];
  const M = d.spine.lines['馬太'],
    L = d.spine.lines['路加'];
  const iA = M.indexOf('亞伯拉罕'),
    iD = M.indexOf('大衛');
  const S = M.find((i) => by.get(i)!.name === '撒拉鐵')!,
    Z = M[M.indexOf(S) + 1],
    J = M.at(-2)!,
    X = M.at(-1)!;
  const uD = 0.52,
    uS = 0.755,
    uZ = 0.785,
    uJ = 0.955;
  const put = (id: string, u: number, off: number, k: number, line: LineKind) => {
    const a = arch(u);
    stars.set(id, { id, name: by.get(id)!.name, x: a.x + a.nx * off, y: a.y + a.ny * off, k, line, u });
  };
  const com = M.slice(iA + 1, iD + 1);
  com.forEach((id, i) =>
    put(
      id,
      0.085 + (uD - 0.085) * (i / (com.length - 1)),
      (i % 2 ? -1 : 1) * (i && i < com.length - 1 ? 7 : 0),
      id === '大衛' ? 1.35 : 1.05,
      'c',
    ),
  );
  const seg = (arr: string[], u0: number, u1: number, sgn: number, amp: number, line: LineKind) =>
    arr.forEach((id, i) => {
      const t = (i + 1) / (arr.length + 1);
      put(
        id,
        u0 + (u1 - u0) * t,
        sgn * Math.sin(Math.PI * t) ** 0.62 * amp + (i % 2 ? -3.5 : 3.5),
        0.72,
        line,
      );
    });
  const m1 = M.slice(iD + 1, M.indexOf(S)),
    l1 = L.slice(L.indexOf('大衛') + 1, L.indexOf(S)),
    m2 = M.slice(M.indexOf(Z) + 1, M.indexOf(J)),
    l2 = L.slice(L.indexOf(Z) + 1, L.indexOf(J));
  seg(m1, uD, uS, -1, 46, 'm');
  seg(l1, uD, uS, 1, 46, 'l');
  put(S, uS, 0, 1, 'c');
  put(Z, uZ, 0, 1, 'c');
  seg(m2, uZ, uJ, -1, 40, 'm');
  seg(l2, uZ, uJ, 1, 40, 'l');
  put(J, uJ, 0, 1, 'c');
  put(X, 1, 0, 2.6, 'x');
  const chain = (a: string[], line: LineKind) => {
    for (let i = 1; i < a.length; i++) links.push({ a: a[i - 1], b: a[i], line });
  };
  chain(com, 'c');
  chain(['大衛', ...m1, S], 'm');
  chain(['大衛', ...l1, S], 'l');
  chain([S, Z], 'c');
  chain([Z, ...m2, J], 'm');
  chain([Z, ...l2, J], 'l');
  links.push({ a: J, b: X, line: 'x' });
  const ancestors = M.slice(0, iA + 1).map((id) => ({
    id,
    name: id === '亞伯拉罕' ? '亞伯蘭' : by.get(id)!.name,
  }));
  const land = new Set(L.slice(0, L.indexOf('亞伯拉罕') + 1));
  ancestors.forEach(({ id }, i) => {
    const { x, y } = road(i / (ancestors.length - 1));
    stars.set(id, {
      id,
      name: by.get(id)!.name,
      x,
      y,
      line: 'a',
      k: ['亞當', '挪亞', '亞伯拉罕'].includes(id) ? 1.35 : 1.1,
    });
  });
  const detour = '該南#亞法撒';
  const a = stars.get('亞法撒')!,
    b = stars.get('沙拉')!;
  stars.set(detour, {
    id: detour,
    name: by.get(detour)!.name,
    x: (a.x + b.x) / 2 + 11,
    y: (a.y + b.y) / 2 - 24,
    k: 1.1,
    line: 'a',
  });
  chain(
    ancestors.map((v) => v.id),
    'a',
  );
  chain(['亞法撒', detour, '沙拉'], 'a');
  const heads = Object.keys(TRIBES).filter((id) => id !== '猶大');
  const groups = {
    common: com,
    gold: m1,
    cyan: l1,
    middle: [S, Z],
    goldLate: m2,
    cyanLate: l2,
    sons: heads,
    tribes: [] as string[],
  };
  const nodes = new Map(d.placements?.nodes.map((n) => [n.id, n]));
  const wives = new Map([...graph.wifeSlots.values()].map((v) => [v.wife, v.husband]));
  const fathers = new Map<string, string>();
  const parents = new Map<string, string>();
  for (const p of d.persons) {
    const father = p.parents?.find((r) => r.role !== '母' && by.has(r.id));
    const mother = p.parents?.find((r) => by.has(r.id));
    const descendant = p.descends?.find((r) => by.has(r.id));
    const ancestor = father ?? descendant;
    if (ancestor) fathers.set(p.id, ancestor.id);
    const parent = (father ?? mother ?? descendant)?.id ?? wives.get(p.id);
    if (parent) parents.set(p.id, parent);
  }
  // 父系優先。名單裡的人再沿畫布上的掛接位置找支派或同時代的區域。
  const kings = new Set([...M.slice(iD), ...L.slice(L.indexOf('大衛'))]);
  const family = (id: string) => {
    for (let cur: string | undefined = id; cur; cur = fathers.get(cur)) {
      if (Object.hasOwn(TRIBES, cur)) return cur;
      if (kings.has(cur)) return cur;
      if (fathers.get(cur) === '亞伯拉罕' && cur !== '以撒') return cur === '以實瑪利' ? cur : '基土拉的後代';
    }
  };
  const locate = (id: string) => {
    let child = id;
    for (
      let cur: string | undefined = id;
      cur;
      cur = graph.wifeSlots.get(cur)?.husband ?? graph.treeParent.get(cur)
    ) {
      const node = nodes.get(cur);
      if (node?.kind === 'region') return cur;
      if (stars.has(cur)) {
        if (cur === '大衛' && !wives.has(id)) return '大衛的親屬';
        if (cur === '以撒' && child === '以掃') return child;
        return cur;
      }
      const branch = family(cur);
      if (branch) return branch;
      if (by.has(cur)) child = cur;
    }
    throw Error(id);
  };
  const places = new Map<string, SkyPlace>();
  for (const p of d.persons) {
    if (stars.has(p.id)) continue;
    const id = locate(p.id);
    const ground = land.has(id);
    const line = ground ? 'a' : 't';
    if (!ground) groups.tribes.push(p.id);
    if (!places.has(id)) {
      const isTribe = Object.hasOwn(TRIBES, id);
      const anchor = nodes.get(id)?.under ?? (isTribe ? '以色列' : (anchors[id] ?? id));
      const name = nodes.get(id)?.title ?? names[id] ?? (isTribe ? id + '支派' : by.get(id)!.name + '的家人');
      const [x, y, r] = TRIBES[id] ?? circles[id];
      places.set(id, { id, anchor, name, x, y, r, ids: [] });
    }
    places.get(id)!.ids.push(p.id);
    const parent = parents.get(p.id);
    if (parent) {
      const link: SkyMap['links'][number] = { a: parent, b: p.id, line: heads.includes(p.id) ? 'h' : line };
      if (!p.parents?.length && p.descends?.some((v) => v.id === parent)) link.dashed = true;
      links.push(link);
    }
  }
  for (const place of places.values()) {
    if (kings.has(place.id) && place.ids.every(id => family(id) === place.id))
      place.name = by.get(place.id)!.name + '的兒女';
    const positions = layout(place, parents);
    place.ids.forEach((id, i) => {
      const [x, y, k] = positions[i];
      stars.set(id, {
        id,
        name: by.get(id)!.name,
        x,
        y,
        k,
        line: land.has(place.id) ? 'a' : 't',
        tag: Object.hasOwn(TRIBES, place.id) ? place.id : place.name,
        place: place.id,
        loose: !parents.has(id),
      });
    });
  }
  const tribes = Object.keys(TRIBES).map((name) => {
    const { x, y, r } = places.get(name)!;
    return { name, x, y, r };
  });
  const descendants = new Set(['亞伯拉罕']);
  for (const id of descendants) {
    for (const p of d.persons) {
      if (p.parents?.some(r => r.id === id) || p.descends?.some(r => r.id === id)) descendants.add(p.id);
    }
  }
  descendants.delete('亞伯拉罕');
  const twelve = tribes.flatMap(t => places.get(t.name)!.ids);
  const cited = d.persons.filter(p => descendants.has(p.id) &&
    [...p.parents ?? [], ...p.descends ?? [], ...p.names ?? []].some(r => r.ref?.startsWith('創46:')));
  const seventy = cited.length >= 60 && cited.length <= 70 ? cited.map(p => p.id) :
    [...heads, '猶大', ...d.persons.filter(p => p.parents?.some(r => heads.includes(r.id) || r.id === '猶大')).map(p => p.id)];
  // 故事名單會重疊，逐群列舉整張星圖時只算原來的分區。
  const storyGroups = {
    seventy, twelve, judah: com.slice(3),
    later: groups.tribes.filter(id => !twelve.includes(id) && !seventy.includes(id) && id !== '馬利亞#耶穌的母親'),
  };
  for (const [key, value] of Object.entries(storyGroups)) Object.defineProperty(groups, key, { value });
  return { stars, links, groups: groups as typeof groups & typeof storyGroups, ancestors, tribes, places: [...places.values()], joseph: J, jesus: X };
}
