import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { REPO_ROOT } from './vault.mjs';
import { discoverSites, readJson, siteConfig } from './manifest.mjs';
import { encodeKey } from '../registry/registry.mjs';
import { passageFor } from './passage.mjs';
import { VISIT_MARK } from './visitCount.mjs';

const dist = join(REPO_ROOT, 'dist');
const errors = [];
const manifest = readJson(join(dist, 'sites.json'));
const base = new URL(siteConfig.base + '/');
const prefix = base.pathname;
let size = 0;
const forbidden = /\/dist\/index\.html|static\/website|C:\\+Obsidian/i;
const siteKeys = manifest.sites.map(site => site.key);
const backMenuLabels = ['互動網站總覽', 'https://andyjr5566.github.io/Bible_wiki_zh_website/'];
const backMenuFound = new Map(siteKeys.map(key => [key, new Set()]));

function checkLinks(source, content) {
  const sourcePath = relative(dist, source).replaceAll('\\', '/');
  const sourceKey = siteKeys.find(key => sourcePath.startsWith(key + '/'));
  // 網站程式設定的相對網址由文件的位置解析，並非 JS bundle 的位置。
  const pageUrl = new URL(encodeKey(sourceKey ? sourceKey + '/index.html' : sourcePath), base);
  const links = content.matchAll(/(?<=["'\x60])[^"'\x60\s<>]*\/[^"'\x60\s<>]*/gi);
  const groups = new Set(siteKeys.map(key => key.split('/')[0]));
  for (const [raw] of links) {
    let target;
    try { target = new URL(raw, pageUrl); } catch { continue; }
    if (target.origin !== base.origin || !target.pathname.startsWith(prefix)) continue;
    let path;
    try { path = decodeURIComponent(target.pathname.slice(prefix.length)); } catch { continue; }
    const key = siteKeys.find(key => path === key || path.startsWith(key + '/'));
    if (key === sourceKey && key) continue;
    // 已知網站群組下的網址，以及明確指向本專案的網址，都要能找到目標。
    if (!key && !groups.has(path.split('/')[0]) && !raw.includes(prefix)) continue;
    // JS 裡的圖檔路徑（例如 import.meta.glob 的鍵）不是連結，只查通往網頁的網址。
    if (!key && /\.(?!html$)[a-z0-9]+$/i.test(path) || path.includes('${')) continue;
    const file = join(dist, path);
    if (!existsSync(file) || (statSync(file).isDirectory() && !existsSync(join(file, 'index.html')))) {
      errors.push(source + '：找不到連結目標 ' + raw);
    }
  }
}
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) { walk(file); continue; }
    if (!entry.isFile()) continue;
    size += statSync(file).size;
    if (/\.(html|m?js)$/i.test(entry.name)) {
      const text = readFileSync(file, 'utf8');
      if (forbidden.test(text)) errors.push(file + '：包含舊網址或本機路徑');
      checkLinks(file, text);
      const siteKey = siteKeys.find(key => relative(dist, file).replaceAll('\\', '/').startsWith(key + '/'));
      if (siteKey && (/\.m?js$/i.test(entry.name) || file === join(dist, siteKey, 'index.html'))) {
        for (const label of backMenuLabels) {
          if (text.includes(label)) backMenuFound.get(siteKey).add(label);
        }
      }
    }
  }
}
for (const site of manifest.sites) {
  if (!existsSync(join(dist, site.key, 'index.html'))) errors.push('缺少 ' + site.key + '/index.html');
  const passage = passageFor(site.key);
  if (passage) {
    const index = join(dist, site.key, 'index.html');
    if (!existsSync(index) || !readFileSync(index, 'utf8').includes('<script id="bi-passage-script">')) errors.push(site.key + '：缺少跨頁轉場程式');
    for (const file of [passage.still, passage.stillTall]) {
      if (!existsSync(join(dist, site.key, file))) errors.push(site.key + '：缺少轉場圖片 ' + file);
    }
  }
}
// 瀏覽計數：總覽首頁和每一個網站（含沒列進清單的）都要有
for (const key of ['', ...discoverSites()]) {
  const index = join(dist, key, 'index.html');
  if (!existsSync(index) || !readFileSync(index, 'utf8').includes(VISIT_MARK)) errors.push((key || '總覽首頁') + '：缺少瀏覽計數程式');
}
walk(dist);
for (const [key, found] of backMenuFound) {
  for (const label of backMenuLabels) {
    if (!found.has(label)) errors.push(key + '：成品缺少返回選單內容 ' + label);
  }
}
console.log('dist 總大小：' + (size / 1e6).toFixed(2) + ' MB');
if (size > 900e6) errors.push('dist 超過 900 MB');
if (errors.length) {
  [...new Set(errors)].forEach(error => console.error(error));
  process.exitCode = 1;
}
