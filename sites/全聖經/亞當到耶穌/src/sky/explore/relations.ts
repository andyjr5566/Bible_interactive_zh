import { childrenOf, pathToFirstAncestor, type PersonGraph } from '../../data/model';
import type { GenealogyData, Person } from '../../data/types';
import type { Focus, RelationKind, Relative } from '../types';

// 誰和誰是什麼關係。稱呼只用資料裡寫明的；看不出男女就用「兒女」「兄弟姊妹」，不猜。

// 找路時，一代一代寫明的先走；只說是「後裔」的跳過好幾代（太 1:1 耶穌是大衛的後裔），沒有別的路才走
const COST: Record<RelationKind, number> = { parent: 1, child: 1, spouse: 1, sibling: 1.2, kin: 1.5, descends: 100, up: 0, route: 0 };

export interface Step { id: string; /** 是前一個人的什麼人 */ word: string }

export function createRelations(data: GenealogyData, graph: PersonGraph) {
  const people = data.persons;
  const person = (id: string) => graph.byId.get(id)!;
  const incoming = { spouses: new Map<string, string[]>(), siblings: new Map<string, string[]>(), kin: new Map<string, string[]>(), descends: new Map<string, string[]>() };
  const keys = Object.keys(incoming) as (keyof typeof incoming)[];
  const mothers = new Set<string>();
  for (const p of people) {
    for (const key of keys) for (const { id } of p[key] ?? []) incoming[key].set(id, [...(incoming[key].get(id) ?? []), p.id]);
    for (const parent of p.parents ?? []) if (parent.role === '母') mothers.add(parent.id);
  }
  // 男女也可以從經文的稱呼看出來：「妹子」「岳母」「哥哥」「外甥」
  const called = (p: Person, word: RegExp) => [...p.parents ?? [], ...p.siblings ?? [], ...p.kin ?? []].some(r => word.test(r.rel ?? ''));
  const female = (p: Person) => p.sex === 'f' || mothers.has(p.id) || called(p, /女$|女兒$|[姊妹母婦]|妹子/);
  const male = (p: Person) => !female(p) && (p.sex === 'm' || !!p.lines?.length || called(p, /^子$|兒子$|[叔舅父兄哥弟甥孫姪]|外祖/));
  const bySex = (p: Person, m: string, f: string, unknown: string) => female(p) ? f : male(p) ? m : unknown;
  const parentIds = (p: Person) => [...new Set((p.parents ?? []).map(r => r.id))];
  const cache = new Map<string, Relative[]>();

  function relativesOf(id: string): Relative[] {
    const saved = cache.get(id);
    if (saved) return saved;
    const me = person(id), found = new Map<string, Relative>();
    const add = (other: string, kind: RelationKind, word: string) => {
      if (other !== id && graph.byId.has(other) && !found.has(other)) found.set(other, { id: other, kind, word });
    };
    const parents = parentIds(me);
    for (const other of parents) add(other, 'parent', female(person(other)) ? '母親' : '父親');
    const married = (me.spouses ?? []).map(r => r.id).concat(incoming.spouses.get(id) ?? []);
    for (const other of married) add(other, 'spouse', bySex(person(other), '丈夫', '妻子', female(me) ? '丈夫' : '配偶'));
    const children = childrenOf(id, graph);
    for (const child of children) add(child.id, 'child', bySex(child, '兒子', '女兒', '兒女'));
    // 一起生了孩子、經文沒有寫成夫妻的，照實寫是誰的父母
    for (const child of children) for (const other of parentIds(child)) {
      add(other, 'spouse', child.name + (female(person(other)) ? '的母親' : '的父親'));
    }
    // siblings、kin 寫的是「這個人是對方的什麼人」，所以稱呼要從對方那一筆拿
    for (const other of incoming.siblings.get(id) ?? []) {
      const word = person(other).siblings!.find(r => r.id === id && r.rel)?.rel;
      add(other, 'sibling', word ?? bySex(person(other), '兄弟', '姊妹', '兄弟姊妹'));
    }
    for (const r of me.siblings ?? []) add(r.id, 'sibling', bySex(person(r.id), '兄弟', '姊妹', '兄弟姊妹'));
    for (const other of incoming.kin.get(id) ?? []) {
      const word = person(other).kin!.find(r => r.id === id && r.rel)?.rel;
      add(other, 'kin', word ?? '親戚');
    }
    // 同父或同母的是一家人；經文另外寫了「哥哥」「妹子」就留著那個稱呼
    for (const parent of parents) for (const other of childrenOf(parent, graph)) {
      const known = found.get(other.id);
      if (known?.kind === 'kin') known.kind = 'sibling';
      else add(other.id, 'sibling', bySex(other, '兄弟', '姊妹', '兄弟姊妹'));
    }
    for (const r of me.kin ?? []) add(r.id, 'kin', '親戚');
    for (const r of me.descends ?? []) add(r.id, 'descends', '祖先');
    for (const other of incoming.descends.get(id) ?? []) add(other, 'descends', '後裔');
    const list = [...found.values()];
    cache.set(id, list);
    return list;
  }

  /** 往上到亞當的一路；經文沒有把他接上去就是空的 */
  const lineage = (id: string) => pathToFirstAncestor(id, data, graph)?.ids ?? [];

  /** 一個人：直接親屬最亮，再遠一層一層暗下去 */
  function focusOn(id: string): Focus {
    const stars = new Map([[id, 1]]);
    const links: Focus['links'] = [];
    const up = lineage(id);
    up.forEach((other, i) => {
      if (!i) return;
      stars.set(other, .8);
      links.push({ a: up[i - 1], b: other, kind: 'up' });
    });
    const near = relativesOf(id), parents = new Set(near.filter(r => r.kind === 'parent').map(r => r.id));
    for (const { id: other, kind } of near) {
      stars.set(other, 1);
      // 兄弟姊妹從共同的父母連過去，看得出是同一家
      const shared = kind === 'sibling' ? parentIds(person(other)).find(p => parents.has(p)) : undefined;
      if (up[1] !== other) links.push({ a: shared ?? id, b: other, kind });
    }
    let layer = near.map(r => r.id);
    for (const light of [.5, .32]) {
      const next: string[] = [];
      for (const a of layer) for (const { id: b } of relativesOf(a)) if (!stars.has(b)) { stars.set(b, light); next.push(b); }
      layer = next;
    }
    return { ids: [id], stars, links };
  }

  /** 兩個人之間最近的一條路；經文沒有寫他們有關係就是 null。
      一個是另一個的祖先（或祖先的配偶）時，一代一代直接走，不抄別支的近路 */
  function route(from: string, to: string): Step[] | null {
    for (const way of ['child', 'parent'] as const) {
      const steps = walk(from, to, [way, 'spouse']);
      if (steps && steps.filter((s, i) => i && spouse(steps[i - 1].id, s.id)).length < 2) return steps;
    }
    return walk(from, to);
  }
  const spouse = (a: string, b: string) => relativesOf(a).some(r => r.id === b && r.kind === 'spouse');

  function walk(from: string, to: string, only?: RelationKind[]): Step[] | null {
    const best = new Map([[from, 0]]), before = new Map<string, Step>(), open = new Set([from]);
    while (open.size) {
      let at = '';
      for (const id of open) if (!at || best.get(id)! < best.get(at)!) at = id;
      open.delete(at);
      if (at === to) {
        const steps: Step[] = [];
        for (let id = to; id !== from; id = before.get(id)!.id) steps.unshift({ id, word: before.get(id)!.word });
        return [{ id: from, word: '' }, ...steps];
      }
      for (const { id, kind, word } of relativesOf(at)) {
        if (only && !only.includes(kind)) continue;
        const cost = best.get(at)! + COST[kind];
        if (cost >= (best.get(id) ?? Infinity)) continue;
        best.set(id, cost);
        before.set(id, { id: at, word });
        open.add(id);
      }
    }
    return null;
  }

  function focusRoute(steps: Step[]): Focus {
    return {
      ids: [steps[0].id, steps.at(-1)!.id],
      stars: new Map(steps.map(s => [s.id, 1])),
      links: steps.slice(1).map((s, i) => ({ a: steps[i].id, b: s.id, kind: 'route' })),
    };
  }

  return { relativesOf, lineage, focusOn, route, focusRoute };
}
export type Relations = ReturnType<typeof createRelations>;
