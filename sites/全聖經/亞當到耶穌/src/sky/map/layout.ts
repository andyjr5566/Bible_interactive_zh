import type { SkyPlace } from '../types';

export function layout(place: SkyPlace, parents: Map<string, string>) {
  const { ids, r } = place;
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const parent = Int32Array.from(ids, (id) => index.get(parents.get(id)!) ?? -1);
  const children = ids.map(() => [] as number[]);
  const roots: number[] = [];
  parent.forEach((p, i) => (p < 0 ? roots : children[p]).push(i));
  const size = new Int32Array(n);
  function count(i: number): number {
    return (size[i] = 1 + children[i].reduce((sum, j) => sum + count(j), 0));
  }
  roots.forEach(count);
  roots.sort((a, b) => size[b] - size[a]);
  const x = new Float64Array(n),
    y = new Float64Array(n);
  const dx = new Float64Array(n),
    dy = new Float64Array(n);
  const radius = r - 2;
  const seed = ids.map(id => [...id].reduce((h,c)=>Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261));
  const spacing = Math.min(23, (1.75 * radius) / Math.sqrt(n));
  // 每個分支按後代數分到一段角度，再讓相鄰的星互相推開。
  function fan(i: number, start: number, width: number, depth: number) {
    const angle = start + width / 2 + 0.15 * Math.cos(seed[i]);
    const distance = Math.min(radius, depth * spacing) * (0.96 + 0.04 * Math.sin(i * 31));
    x[i] = Math.cos(angle) * distance;
    y[i] = Math.sin(angle) * distance;
    for (const j of children[i]) {
      const span = (width * size[j]) / (size[i] - 1);
      fan(j, start, span, depth + 1);
      start += span;
    }
  }
  let start = 0;
  for (const i of roots) {
    const span = (2 * Math.PI * size[i]) / n;
    fan(i, start, span, i === roots[0] ? 0 : 1 + Math.sqrt(n) * 0.16);
    start += span;
  }
  for (let step = 0; step < 60; step++) {
    dx.fill(0);
    dy.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        const a = x[i] - x[j],
          b = y[i] - y[j],
          q = a * a + b * b + 0.001;
        if (q > spacing * spacing * 64) continue;
        const distance = Math.sqrt(q);
        const force = (spacing * spacing) / (q * distance) + (q < 81 ? 4 * (9 / distance - 1) : 0);
        dx[i] += a * force;
        dy[i] += b * force;
        dx[j] -= a * force;
        dy[j] -= b * force;
      }
      const p = parent[i];
      if (p < 0) continue;
      const a = x[i] - x[p],
        b = y[i] - y[p];
      const force = 1.6 * (1 - (spacing * (1 + 0.43 * Math.sin(seed[i]))) / Math.sqrt(a * a + b * b + 0.001));
      dx[i] -= a * force;
      dy[i] -= b * force;
      dx[p] += a * force;
      dy[p] += b * force;
    }
    for (let i = 0; i < n; i++) {
      const pull = i === roots[0] ? 0.4 : 0.015;
      const a = dx[i] - pull * x[i],
        b = dy[i] - pull * y[i];
      const scale = Math.min(0.12, (4 - step * 0.063) / Math.sqrt(a * a + b * b));
      x[i] += a * scale;
      y[i] += b * scale;
      const distance = Math.sqrt(x[i] * x[i] + y[i] * y[i]);
      if (distance > radius) {
        x[i] *= radius / distance;
        y[i] *= radius / distance;
      }
    }
  }
  for (let step = 0; step < 32; step++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        const a = x[i] - x[j],
          b = y[i] - y[j],
          q = a * a + b * b;
        if (q >= 53) continue;
        moved = true;
        const push = (7.28 / Math.sqrt(q) - 1) * 0.5;
        x[i] += a * push;
        y[i] += b * push;
        x[j] -= a * push;
        y[j] -= b * push;
      }
    }
    if (!moved) break;
  }
  // 交叉的線段只移動端點，保留已經分開的枝條。
  const edges = Array.from(parent.keys()).filter((i) => parent[i] >= 0);
  const side = (a: number, b: number, c: number) =>
    (x[b] - x[a]) * (y[c] - y[a]) - (y[b] - y[a]) * (x[c] - x[a]);
  const crosses = (i: number, j: number) => {
    const a = parent[i],
      b = parent[j];
    return side(a, i, b) * side(a, i, j) < 0 && side(b, j, a) * side(b, j, i) < 0;
  };
  const affected = new Set<number>();
  for (const i of edges)
    for (const j of edges) {
      if (crosses(i, j)) {
        affected.add(i);
        affected.add(parent[i]);
      }
    }
  for (const i of affected) {
    const incident = edges.filter((j) => j === i || parent[j] === i);
    const countCrossings = () => {
      let count = 0;
      for (const j of incident) for (const k of edges) if (crosses(j, k)) count++;
      return count;
    };
    let best = countCrossings();
    if (!best) continue;
    const ox = x[i],
      oy = y[i];
    let bx = ox,
      by = oy;
    for (let j = 1; j <= 125 && best; j++) {
      const distance = spacing * Math.sqrt(j / 18);
      x[i] = ox + distance * Math.cos(j * 2.4);
      y[i] = oy + distance * Math.sin(j * 2.4);
      if (x[i] * x[i] + y[i] * y[i] > radius * radius) continue;
      if (x.some((v, k) => k !== i && (v - x[i]) ** 2 + (y[k] - y[i]) ** 2 < 53)) continue;
      if (incident.some((k) => Math.hypot(x[k] - x[parent[k]], y[k] - y[parent[k]]) > spacing * 2.3))
        continue;
      const count = countCrossings();
      if (count < best) {
        best = count;
        bx = x[i];
        by = y[i];
      }
    }
    x[i] = bx;
    y[i] = by;
  }
  return ids.map((_, i) => [
    place.x + x[i],
    place.y + y[i],
    i === roots[0] ? 0.85 : children[i].length > 1 ? 0.5 : 0.26 + ((i * 0.073) % 0.14),
  ]);
}
