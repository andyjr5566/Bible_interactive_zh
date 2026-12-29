// 逐句對照星空故事與知識庫經文。
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = fileURLToPath(new URL('..', import.meta.url));
const { IN_VAULT, VAULT_ROOT } = await import(pathToFileURL(resolve(site, '../../../tools/vault.mjs')));
const { story } = await import(pathToFileURL(resolve(site, 'src/sky/content/story.ts')));
if (!IN_VAULT) {
  console.log('找不到知識庫，略過星空故事經文檢查。');
  process.exit(0);
}
const raw = resolve(VAULT_ROOT, 'raw_scripture');
const cache = new Map();
const bad = [];
const chapterRef = /([\u3400-\u9fff]+)\s*(\d+)(?::\s*([\d]+)(?:\s*[–—-]\s*([\d]+))?)?/g;
function chapters(ref) {
  const out = [];
  let book = '';
  for (const match of ref.matchAll(chapterRef)) {
    book = match[1];
    out.push({ book, chapter: Number(match[2]) });
  }
  const tailBook = /([\u3400-\u9fff]+)\s*\d+/g;
  const marks = [...ref.matchAll(tailBook)];
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].index + marks[i][0].length;
    const end = marks[i + 1]?.index ?? ref.length;
    const section = ref.slice(start, end);
    for (const match of section.matchAll(/[、，,]\s*(\d+)(?::[\d]+(?:\s*[–—-]\s*[\d]+)?)?/g)) {
      out.push({ book: marks[i][1], chapter: Number(match[1]) });
    }
  }
  return out;
}
function readChapter(book, chapter) {
  const key = `${book}/${chapter}`;
  if (!cache.has(key)) {
    const file = resolve(raw, book, `第${chapter}章.txt`);
    cache.set(key, existsSync(file) ? readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/) : null);
  }
  return cache.get(key);
}
function verseText(book, chapter, verse) {
  const lines = readChapter(book, chapter);
  return lines && lines[verse - 1];
}
function quoteTrim(text) { return text.replace(/[，。！？；：、」』）】…]+$/u, ''); }
function check(label, ok, detail) {
  console.log(`${ok ? '通過' : '不符'} ${label}${detail ? `：${detail}` : ''}`);
  if (!ok) bad.push(label);
}
let total = 0;
for (const part of story) {
  const refs = chapters(part.ref);
  const pool = refs.map(({ book, chapter }) => readChapter(book, chapter) || []).flat().join('\n');
  for (let i = 0; i < part.beats.length; i++) {
    const beat = part.beats[i], id = `s${part.id}-${i + 1}`;
    const bigs = (Array.isArray(beat.big) ? beat.big : beat.big ? [beat.big] : []).filter(big => big.text && big.ref);
    for (const big of bigs) {
      total++;
      const [ref] = chapters(big.ref);
      const verse = /:\s*(\d+)/.exec(big.ref)?.[1];
      const source = ref && verse ? verseText(ref.book, ref.chapter, Number(verse)) : undefined;
      check(`${id} 大字 ${big.ref}`, !!source && source.includes(big.text), big.text);
    }
    for (const quote of beat.say.matchAll(/「(.+?)」/g)) {
      total++;
      const text = quoteTrim(quote[1]);
      check(`${id} 引句`, pool.includes(text), text);
    }
  }
}
console.log(`檢查 ${total} 項，${bad.length} 項不符`);
if (bad.length) process.exitCode = 1;
