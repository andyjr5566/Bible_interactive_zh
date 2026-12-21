import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(ROOT, 'materials/README.md'), 'utf8');

test('素材目錄列出的說明檔與可借用成品都存在', () => {
  const links = [...readme.matchAll(/\]\((?!https?:)([^)]+)\)/g)].map(m => join('materials', m[1]));
  const sites = [...readme.matchAll(/`(sites\/[^`…]+)`/g)].map(m => m[1]);
  assert.ok(links.length > 5 && sites.length > 5);
  assert.deepEqual([...links, ...sites].filter(p => !existsSync(join(ROOT, p))), []);
});

test('網站程式不直接引用素材包', () => {
  const files = execFileSync('git', ['ls-files', '-z', 'sites'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\0').filter(f => /^sites\/[^/]+\/[^/]+\/(src\/.*|index\.html|vite\.config\.ts)$/.test(f) && /\.(ts|js|mjs|css|html)$/.test(f));
  assert.ok(files.length > 100);
  const bad = files.filter(f => existsSync(join(ROOT, f)) && /(from|import|url)\s*\(?\s*['"]?[^'"\n]*materials\//.test(readFileSync(join(ROOT, f), 'utf8')));
  assert.deepEqual(bad, []);
});
