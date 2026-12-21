import test from 'node:test';
import assert from 'node:assert/strict';
import { buildManifest, chapterKey, extractDescription, extractTitle, parseChapterRefs, bookByName, formatRanges } from '../registry/registry.mjs';
import { siteConfig } from '../tools/manifest.mjs';

test('讀取標題和描述、書卷章節範圍', () => {
  assert.equal(extractTitle('<title>方舟 &amp; 海浪｜網站</title>'), '方舟 & 海浪');
  assert.equal(extractDescription("<meta content='有 &quot;引號&quot;' NAME=description>"), '有 "引號"');
  assert.deepEqual(parseChapterRefs('第 49–51 章', bookByName('創世記')).map(chapterKey), ['創世記/第49章', '創世記/第50章']);
  assert.deepEqual(parseChapterRefs('未知/第1章'), []);
  assert.equal(formatRanges([5, 3, 2, 3, 1]), '1–3、5');
});

test('區分附錄和補充章節，展開去重並依聖經順序排列', () => {
  const key = '創世記/第6章';
  const { manifest, warnings } = buildManifest([{
    key, indexHtml: '<title>方舟</title><meta name="description" content="導覽">',
    appendixChapters: { toc_only: true, chapters: ['第7-8章', '第6章'] }, hasCover: true
  }], { [key]: { type: '場景導覽', extraChapters: ['出埃及記/第2章', '第7章'] } }, siteConfig.base);
  assert.deepEqual(warnings, []);
  const site = manifest.sites[0];
  assert.equal(site.scope, 'wide');
  assert.equal(site.tocOnly, true);
  assert.equal(site.primary, key);
  assert.deepEqual(site.chapters, [key, '創世記/第7章', '創世記/第8章', '出埃及記/第2章']);
  assert.deepEqual(site.appendixChapters, site.chapters.slice(0, 3));
  assert.equal(site.url, siteConfig.base + '/' + key.split('/').map(encodeURIComponent).join('/') + '/');
  assert.equal(site.cover, siteConfig.base + '/covers/' + encodeURIComponent('創世記-第6章.webp'));
});

test('警告包含描述、封面、分類、章節錯誤與重複網址', () => {
  const file = { key: '創世記/第6章', indexHtml: '<title>方舟</title>', appendixChapters: ['第51章', '第X章'], hasCover: false };
  const { warnings } = buildManifest([file, file], {}, siteConfig.base);
  for (const pattern of [/description/, /封面/, /type/, /章號超出/, /無法辨識章節/, /網址重複/]) {
    assert.ok(warnings.some(warning => pattern.test(warning)), String(pattern));
  }
});
