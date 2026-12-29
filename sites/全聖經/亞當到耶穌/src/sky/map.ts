import type { GenealogyData } from '../data/types';
import type { SkyMap, LineKind } from './types';
type Point = [number, number];
type Circle = [number, number, number];
// 示意圖用的排版：真的人物資料 → 天上的位置（世界座標 1920×1080）
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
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
function arch(u: number) {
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
}
const TRIBES: Record<string, Circle> = {
  利未: [880, 585, 190],
  約瑟: [1210, 560, 92],
  便雅憫: [1385, 720, 92],
  亞設: [205, 330, 80],
  以薩迦: [605, 640, 48],
  西緬: [455, 250, 62],
  迦得: [1075, 820, 52],
  流便: [700, 840, 44],
  但: [505, 800, 26],
  拿弗他利: [1215, 400, 30],
  西布倫: [470, 665, 26],
  猶大: [715, 165, 112],
};
export function buildSkyMap(d: GenealogyData): SkyMap {
  const by = new Map(d.persons.map((p) => [p.id, p])),
    spine = new Set(Object.values(d.spine.lines).flat());
  const kids = new Map<string, string[]>();
  for (const p of d.persons) {
    const ps = p.parents || [];
    const f =
      ps.find((r) => r.role !== '母' && by.has(r.id)) ||
      ps.find((r) => by.has(r.id)) ||
      (p.descends || []).find((r) => by.has(r.id));
    if (f && f.id !== p.id) {
      if (!kids.has(f.id)) kids.set(f.id, []);
      kids.get(f.id)!.push(p.id);
    }
  }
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
      put(id, u0 + (u1 - u0) * t, sgn * Math.sin(Math.PI * t) ** 0.62 * amp + (i % 2 ? -3.5 : 3.5), 0.72, line);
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
  const R = rng(77);
  const place = (roots: string[], extra: string[], cx: number, cy: number, rad: number, tag: string) => {
    // 一個支派一個星座：形狀由父子關係長出來
    const ids: string[] = [],
      ed: [string, string][] = [];
    const seen = new Set<string>();
    const go = (i: string) => {
      if (seen.has(i) || stars.has(i) || spine.has(i)) return;
      seen.add(i);
      ids.push(i);
      for (const k of kids.get(i) || [])
        if (!stars.has(k) && !spine.has(k) && !seen.has(k)) {
          ed.push([i, k]);
          go(k);
        }
    };
    roots.forEach(go);
    extra.forEach(go);
    const n = ids.length;
    if (!n) return;
    const ix = new Map(ids.map((v, i) => [v, i]));
    const P = ids.map<Point>((_, i) => {
      const a = i * 2.399,
        r = Math.sqrt((i + 0.5) / n);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    const E = ed.map<Point>(([a, b]) => [ix.get(a)!, ix.get(b)!]);
    const deg = new Array(n).fill(0);
    E.forEach(([a, b]) => {
      deg[a]++;
      deg[b]++;
    });
    const l0 = 1.15 / Math.sqrt(n);
    const F = P.map<Point>(() => [0, 0]);
    for (let it = 0; it < 420; it++) {
      const T = 0.09 * (1 - it / 420) + 0.004;
      for (const force of F) force[0] = force[1] = 0;
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = P[i][0] - P[j][0],
            dy = P[i][1] - P[j][1],
            q = dx * dx + dy * dy + 1e-5;
          const f = (l0 * l0 * 0.55) / q;
          F[i][0] += dx * f;
          F[i][1] += dy * f;
          F[j][0] -= dx * f;
          F[j][1] -= dy * f;
        }
      for (const [a, b] of E) {
        const dx = P[b][0] - P[a][0],
          dy = P[b][1] - P[a][1],
          q = Math.hypot(dx, dy) + 1e-6,
          f = (q - l0) * 1.6;
        F[a][0] += (dx / q) * f;
        F[a][1] += (dy / q) * f;
        F[b][0] -= (dx / q) * f;
        F[b][1] -= (dy / q) * f;
      }
      for (let i = 0; i < n; i++) {
        F[i][0] -= P[i][0] * 0.5;
        F[i][1] -= P[i][1] * 0.5;
        const m = Math.hypot(...F[i]) || 1,
          s = Math.min(T, m * 0.12) / m;
        P[i][0] += F[i][0] * s;
        P[i][1] += F[i][1] * s;
      }
    }
    let mx = 0;
    for (const p of P) mx = Math.max(mx, Math.hypot(...p));
    ids.forEach((id, i) =>
      stars.set(id, {
        id,
        name: by.get(id)!.name,
        x: cx + (P[i][0] / mx) * rad * 1.12,
        y: cy + (P[i][1] / mx) * rad * 0.95,
        k: id === roots[0] ? 0.85 : deg[i] > 2 ? 0.5 : 0.26 + R() * 0.14,
        line: 't',
        tag,
        loose: deg[i] === 0,
      }),
    );
    for (const [a, b] of ed) links.push({ a, b, line: 't' });
  };
  const placements = d.placements ?? { nodes: [], items: [] };
  const lists: Record<string, string[]> = {};
  for (const it of placements.items) {
    (lists[it.under] ??= []).push(it.root);
  }
  const under: Record<string, string[]> = {};
  for (const n of placements.nodes) (under[n.under] ??= []).push(n.id);
  const extraOf = (ids: string[]) => ids.flatMap((i) => (under[i] || []).flatMap((n) => lists[n] || []));
  const sons = kids.get('以色列');
  const heads: string[] = [];
  for (const [t, [x, y, r]] of Object.entries(TRIBES)) {
    if (t === '猶大') {
      const roots = [
        ...(kids.get('猶大') || []),
        ...(kids.get('法勒斯') || []),
        ...(kids.get('希斯崙') || []),
      ].filter((i) => !spine.has(i));
      place(roots, extraOf(['猶大', '基路拜']), x, y, r, t);
      continue;
    }
    const id = sons?.find((i) => by.get(i)!.name === t);
    if (!id) continue;
    const ex = extraOf([id, ...(t === '利未' ? ['亞倫'] : []), ...(t === '約瑟' ? ['瑪拿西#支派'] : [])]);
    place([id], ex, x, y, r, t);
    if (stars.has(id)) {
      heads.push(id);
      links.push({ a: '以色列', b: id, line: 'h' });
    }
  }
  place(
    (kids.get('大衛') || []).filter((i) => !spine.has(i)),
    [],
    1090,
    95,
    50,
    '大衛的兒女',
  );
  place(
    (kids.get(Z) || []).filter((i) => !spine.has(i)),
    [],
    1590,
    330,
    42,
    '所羅巴伯的兒女',
  );
  place(['以實瑪利'], [], 90, 705, 42, '以實瑪利');
  place(['以掃'], extraOf(['以掃']), 150, 560, 46, '以掃');
  place(
    (kids.get('亞伯拉罕') || []).filter((i) => !spine.has(i) && i !== '以實瑪利'),
    [],
    70,
    850,
    30,
    '基土拉',
  );
  const reg = placements.nodes.filter((n) => n.kind === 'region');
  for (const n of reg) {
    const own = [...(lists[n.id] || []), ...(under[n.id] || []).flatMap((q) => lists[q] || [])];
    const c: Circle | undefined = (
      {
        被擄和歸回時期的人: [1665, 300, 60],
        北國以色列的王: [1300, 105, 46],
        猶大亡國前的先知: [1470, 170, 40],
        新約時代的家庭: [1590, 790, 66],
      } as Record<string, Circle>
    )[n.title];
    if (c) place([], own, ...c, n.title);
  }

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
  const used = new Set([...Object.values(groups).flat(), J, X]);
  groups.tribes = Array.from(stars.keys()).filter((id) => !used.has(id));
  const ancestors = M.slice(0, 20).map((id) => ({ id, name: id === '亞伯拉罕' ? '亞伯蘭' : by.get(id)!.name }));
  const tribes = Object.entries(TRIBES).map(([name, [x, y, r]]) => ({ name, x, y, r }));
  return { stars, links, groups, ancestors, tribes, joseph: J, jesus: X };
}
