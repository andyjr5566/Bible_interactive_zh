import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IN_VAULT as IN_KNOWLEDGE_BASE, VAULT_ROOT } from '../../../../../tools/vault.mjs';
import { inCommentary } from '../../../../../tools/quotes.mjs';
import VERSES from '../data/verses.json';
import { ASKS, KINDS, LEAD, READ, ROWS, THINGS } from './notes.js';
import { LINES } from './script.js';
import DUR from './voice.json';
import VOICES from './voices.json';

const V = VERSES as Record<string, string>;
const IN_VAULT = IN_KNOWLEDGE_BASE && existsSync(resolve(VAULT_ROOT, 'raw_data'));

interface Fact { text: string; refs: string[]; q?: string[]; no?: number }
interface View { who: string; quote?: string; en?: string }
interface Line { id: string; text: string; verse?: string }

/** '1:3' 是利未記，'出27:1' 是出埃及記 */
function refText(ref: string): string {
  const m = /^(出)?(\d+):(\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) throw new Error(`無法解析的出處：${ref}`);
  const out: string[] = [];
  for (let v = +m[3]; v <= +(m[4] ?? m[3]); v++) {
    const t = V[`${m[1] ?? '利'}${m[2]}:${v}`];
    if (!t) throw new Error(`沒有這一節：${ref}`);
    out.push(t);
  }
  return out.join('');
}

const cells = ROWS.flatMap((r) => r.cells as Fact[]);
const facts: Fact[] = [LEAD, ...cells, ...ASKS.map((a) => a.say as Fact), ...THINGS.flatMap((t) => t.facts as Fact[])];

describe('燔祭：故事下面的整理', () => {
  it('每一句都有出處，附的原句和「」裡的字逐字在經文裡', () => {
    const bad: string[] = [];
    for (const f of facts) {
      const t = f.refs.map(refText).join('\n');
      for (const q of [...(f.q ?? []), ...[...f.text.matchAll(/「([^」]+)」/g)].map((m) => m[1])]) if (!t.includes(q)) bad.push(`${q}（${f.refs.join('、')}）`);
      if (!f.q && !f.no) bad.push(`沒有附原句：${f.text}`);
    }
    expect(bad).toEqual([]);
  });

  it('對照表每一列都是三格，或一格通三種', () => {
    expect(ROWS.every((r) => [1, KINDS.length].includes(r.cells.length))).toBe(true);
  });

  it('要讀的經文都在', () => {
    for (const r of READ) expect(refText(`${r.ch}:${r.from}-${r.to}`).length).toBeGreaterThan(50);
  });

  it.skipIf(!IN_VAULT)('註釋家的原話逐字在原始註釋檔裡', () => {
    const views = ASKS.flatMap((a) => a.views) as View[];
    expect(views.filter((v) => v.quote && !inCommentary('leviticus', 1, v.en ?? v.quote)).map((v) => `${v.who}：${v.quote}`)).toEqual([]);
  });
});

describe('燔祭：故事的台詞', () => {
  const lines = LINES as Line[];

  it('畫面上的經文逐字取自和合本', () => {
    const bad = lines.filter((l) => l.verse).filter((l) => {
      const m = /^(\S+) (\d+):(\d+)$/.exec(l.verse!);
      return !m || !V[`${m[1] === '出埃及記' ? '出' : '利'}${m[2]}:${m[3]}`]?.includes(l.text.replace(/[「」]/g, ''));
    }).map((l) => l.id);
    expect(bad).toEqual([]);
  });

  it('每一句都有三種速度的錄音和長度', () => {
    const maps = VOICES as Record<string, Record<string, number[]>>;
    const bad = lines.flatMap((l) => [...Object.keys(maps).filter((k) => !maps[k][l.id]).map((k) => `${l.id} ${k}`), ...((DUR as Record<string, number>)[l.id] ? [] : [`${l.id} 沒有長度`])]);
    expect(bad).toEqual([]);
  });
});
