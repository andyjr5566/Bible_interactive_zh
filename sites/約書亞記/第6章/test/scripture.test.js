import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
import { LINES } from '../src/lines.js';
import { verses } from '../src/verses.js';
import { about } from '../src/about.js';
import durations from '../src/voice.json';

const plain = text => text.replace(/[\p{P}\p{S}\s]/gu, '');
const read = path => readFileSync(path, 'utf8');
const chapter = n => read(resolve(VAULT_ROOT, 'raw_scripture', '約書亞記', `第${n}章.txt`)).split(/\r?\n/).map(plain);
const quotes = Object.values(verses).flat();

describe('約書亞記', () => {
  it.skipIf(!IN_VAULT)('經文與出處逐節相符', () => {
    const books = { 2: chapter(2), 6: chapter(6) };
    for (const [lines, ref] of quotes) {
      const match = ref.match(/^約書亞記 ([26]):([1-9]\d*)$/);
      expect(match, ref).not.toBeNull();
      const words = plain(lines.join(''));
      expect(words, ref).not.toBe('');
      expect(books[match[1]][match[2] - 1], ref).toContain(words);
    }
  });

  it.skipIf(!IN_VAULT)('約書亞和喇合的話各自出自一節', () => {
    const scripture = [...chapter(2), ...chapter(6)];
    for (const { voice, text } of Object.values(LINES)) {
      if (voice === 'j' || voice === 'r') {
        expect(plain(text)).not.toBe('');
        expect(scripture.some(line => line.includes(plain(text))), text).toBe(true);
      }
    }
  });

  it('旁白、錄音和秒數一一對應', () => {
    const ids = Object.keys(LINES).sort();
    expect(Object.keys(durations).sort()).toEqual(ids);
    expect(readdirSync('public/voice').sort()).toEqual(ids.map(id => id + '.mp3').sort());
    for (const id of ids) {
      expect(statSync(`public/voice/${id}.mp3`).size).toBeGreaterThan(0);
      expect(Number.isFinite(durations[id].duration)).toBe(true);
      expect(durations[id].duration).toBeGreaterThan(0);
    }
  });

  it('讀者看到的文字沒有內部用語', () => {
    const visible = html => html.replace(/<[^>]*>/g, '');
    const text = [visible(read('index.html')).replace('JavaScript', ''), ...quotes.flat(2), ...Object.values(LINES).map(line => line.text)];
    for (const file of ['ui', 'main', 'about', 'acts/spies', 'acts/sixdays', 'acts/day7']) {
      const source = read(`src/${file}.js`).replace(/^\s*\/\/.*$/gm, '');
      const labels = /(?:title:|ask:|name:|text:|textContent =|note: t => .*?\?|over\(\w+(?:\[\d\])?,|el\([^,]+, 'btn',|aria-label',)\s*(['"`])([^\n]*?)\1/g;
      for (const [, , value] of source.matchAll(labels)) {
        text.push(visible(value.replace(/\$\{[^}]*\}/g, '')));
      }
      for (const [, , value] of source.matchAll(/(['"`])([^\n]*?)\1/g)) {
        if (/[\u3400-\u9fff]|\?\?/.test(value)) text.push(visible(value.replace(/\$\{[^}]*\}/g, '')));
      }
      for (const [, value] of source.matchAll(/\['(?:guard|priests|ark|rear)', '([^']+)'/g)) text.push(value);
      for (const [, value] of source.matchAll(/\['ark', [^\]]+, '([^']+)'\]/g)) text.push(value);
    }
    const names = /Sonicsheep|Sauron974|Freesound|Umplix|Ruins of an Ancient Culture|CC0|Kokoro|papercraft|Shikhar|MIT|three\.js/g;
    text.push(visible(about).replace(names, ''));
    for (const value of text) expect(value).not.toMatch(/[a-z]{3,}|\?\?/i);
  });
});
