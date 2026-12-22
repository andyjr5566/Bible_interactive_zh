import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
import { isMain, SITE, writeJson } from './lib.mjs';

const OUTPUT = resolve(SITE, 'src/data/verses.json');
const CHAPTERS = [
  ...Array.from({ length: 21 }, (_, index) => ['士', '士師記', index + 1]),
  ...[13, 22, 23, 24].map((chapter) => ['書', '約書亞記', chapter]),
  ['出', '出埃及記', 20],
  ['出', '出埃及記', 28],
  ['民', '民數記', 3],
  ['申', '申命記', 7],
  ['撒上', '撒母耳記上', 8],
];

export function findRawScripture() {
  const raw = resolve(VAULT_ROOT, 'raw_scripture');
  return IN_VAULT && existsSync(resolve(raw, '士師記')) && existsSync(resolve(raw, '約書亞記'))
    ? raw
    : null;
}

function chapterLines(file, reference) {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  if (!lines.length) throw new Error(`${reference} 沒有經文`);
  const blank = lines.findIndex((line) => line.length === 0);
  if (blank !== -1) throw new Error(`${reference} 第 ${blank + 1} 行是空行；行號必須對應節號`);
  return lines;
}

export function buildVerses(raw = findRawScripture()) {
  if (!raw) return null;
  const verses = {};
  for (const [abbr, book, chapter] of CHAPTERS) {
    const file = resolve(raw, book, `第${chapter}章.txt`);
    const lines = chapterLines(file, `${abbr}${chapter}`);
    lines.forEach((line, index) => {
      verses[`${abbr}${chapter}:${index + 1}`] = line;
    });
  }
  return verses;
}

if (isMain(import.meta.url)) {
  const verses = buildVerses();
  if (verses) {
    writeJson(OUTPUT, verses);
    console.log(`verses.json：${Object.keys(verses).length} 節`);
  } else {
    console.log('知識庫不在，沿用已提交的 verses.json。');
  }
}

