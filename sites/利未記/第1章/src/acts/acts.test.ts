import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IN_VAULT as IN_KNOWLEDGE_BASE, VAULT_ROOT } from '../../../../../tools/vault.mjs';
import { inCommentary } from '../../../../../tools/quotes.mjs';
import VERSES from '../data/verses.json';
import { BOOKS, parse, key } from '../film/refs.js';
import { KIT_FILES } from '../film/kit-names.js';

const acts = import.meta.glob('./*/act.js', { eager: true, import: 'default' });
const notes = import.meta.glob('./*/notes.js', { eager: true, import: 'default' });
const sceneFiles = import.meta.glob('./*/scenes/?.js');

const V = VERSES as Record<string, string>;
const IN_VAULT = IN_KNOWLEDGE_BASE && existsSync(resolve(VAULT_ROOT, 'raw_data'));

interface Fact { text: string; refs: string[]; q?: string[]; no?: number }
interface View { who: string; quote?: string; en?: string }
interface Line { id: string; s: string; text: string; verse?: string }
interface Act {
  id: string; title: string; chapters: (number | [string, number])[]; kits: string[]; ownKits?: Record<string, unknown>;
  scenes: { id: string }[]; films: { of: string }[]; lines: Line[];
  dur: Record<string, number>; voices: Record<string, Record<string, number[]>>;
}
interface Notes {
  lead?: Fact; table?: { cols: unknown[]; rows: { cells: Fact[] }[] };
  asks?: { list: { say: Fact; views: View[] }[] }; things?: { list: { facts: Fact[] }[] };
  read?: { book?: string; ch: number; from: number; to: number }[];
}

/** '1:3' 是利未記，'出27:1' 是出埃及記 */
function refText(ref: string): string {
  const p = parse(ref);
  const out: string[] = [];
  for (let v = p.a; v <= p.z; v++) {
    const t = V[key(`${p.x}${p.c}:${v}`)];
    if (!t) throw new Error(`沒有這一節：${ref}`);
    out.push(t);
  }
  return out.join('');
}

for (const [path, value] of Object.entries(acts)) {
const act = value as Act;
const data = notes[path.replace('act.js', 'notes.js')] as Notes | undefined;
const rows = data?.table?.rows ?? [], cols = data?.table?.cols ?? [], asks = data?.asks?.list ?? [], things = data?.things?.list ?? [], read = data?.read ?? [];
const cells = rows.flatMap((r) => r.cells);
const facts: Fact[] = [...(data?.lead ? [data.lead] : []), ...cells, ...asks.map((a) => a.say), ...things.flatMap((t) => t.facts)];

describe(`${act.title}：故事下面的整理`, () => {
  it('每一句都有出處，附的原句和「」裡的字逐字在經文裡', () => {
    const bad: string[] = [];
    for (const f of facts) {
      const t = f.refs.map(refText).join('\n');
      for (const q of [...(f.q ?? []), ...[...f.text.matchAll(/「([^」]+)」/g)].map((m) => m[1])]) if (!t.includes(q)) bad.push(`${q}（${f.refs.join('、')}）`);
      if (!f.q && !f.no) bad.push(`沒有附原句：${f.text}`);
    }
    expect(bad).toEqual([]);
  });

  it('對照表每一列格數等於欄數，或一格通全部', () => {
    expect(rows.every((r) => [1, cols.length].includes(r.cells.length))).toBe(true);
  });

  it('要讀的經文都在', () => {
    for (const r of read) expect(refText(`${r.book ?? ''}${r.ch}:${r.from}-${r.to}`).length).toBeGreaterThan(0);
  });

  it.skipIf(!IN_VAULT)('註釋家的原話逐字在原始註釋檔裡', () => {
    const views = asks.flatMap((a) => a.views);
    expect(views.filter((v) => { const q = v.en ?? v.quote; return v.quote && q && !act.chapters.some((ch) => (Array.isArray(ch) ? inCommentary(ch[0], ch[1], q) : inCommentary('leviticus', ch, q))); }).map((v) => `${v.who}：${v.quote}`)).toEqual([]);
  });
});

describe(`${act.title}：故事的台詞`, () => {
  const lines = act.lines;

  it('畫面上的經文逐字取自和合本', () => {
    const bad = lines.filter((l) => l.verse).filter((l) => {
      const m = /^(\S+) (\d+):(\d+)$/.exec(l.verse!);
      const book = m && Object.entries(BOOKS).find(([, name]) => name === m[1])?.[0];
      return !m || !book || !V[`${book}${m[2]}:${m[3]}`]?.includes(l.text.replace(/[「」]/g, ''));
    }).map((l) => l.id);
    expect(bad).toEqual([]);
  });

  it('每一句都有三種速度的錄音和長度', () => {
    const maps = act.voices;
    const bad = lines.flatMap((l) => [...['voice', 'voice125', 'voice150'].filter((k) => !maps[k]?.[l.id]).map((k) => `${l.id} ${k}`), ...(act.dur[l.id] ? [] : [`${l.id} 沒有長度`])]);
    expect(bad).toEqual([]);
  });
  it('故事涵蓋每個場景檔', () => {
    const files = Object.keys(sceneFiles).filter((p) => p.startsWith(`./${act.id}/scenes/`)).map((p) => p.slice(-4, -3)).sort();
    expect([...act.films.map((f) => f.of).join('')].sort()).toEqual(files);
    expect(act.scenes.map((s) => s.id).sort()).toEqual(files);
  });
  it('台詞都有對應場景', () => {
    expect(lines.filter((l) => !act.scenes.some((s) => s.id === l.s))).toEqual([]);
  });
  it('需要的模型組都存在', () => {
    expect(act.kits.filter((k) => !(k in KIT_FILES) && !(k in (act.ownKits ?? {})))).toEqual([]);
  });
});
}

describe('複習', () => {
  const r = notes['./review/notes.js'] as Notes & { court: { list: { facts: Fact[] }[] }; quiz: { to: number; pic: string; say: Fact }[] };
  const facts = [...r.table!.rows.flatMap((x) => x.cells), ...r.asks!.list.map((a) => a.say), ...r.court.list.flatMap((s) => s.facts), ...r.quiz.map((x) => x.say)];
  it('每一句附的原句都逐字在經文裡', () => {
    const bad = facts.flatMap((f) => { const t = f.refs.map(refText).join('\n'); return !f.q && !f.no ? [f.text] : (f.q ?? []).filter((q) => !t.includes(q)); });
    expect(bad).toEqual([]);
  });
  it('答案和圖都在', () => {
    expect(r.quiz.every((x) => [0, 1, 2].includes(x.to))).toBe(true);
    const pics = [...r.quiz.map((x) => x.pic), ...(r.table!.cols as { pic: string }[]).map((c) => c.pic)];
    expect(pics.filter((p) => !existsSync(resolve('public/film', p.replace('/', '/notes/') + '.webp')))).toEqual([]);
  });
});
