import { existsSync, readFileSync, writeFileSync, readdirSync, copyFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, SITES_ROOT, VAULT_ROOT, IN_VAULT } from './vault.mjs';
import { buildManifest, coverFileName } from '../registry/registry.mjs';
import { BIBLE_BOOKS, folderName } from '../registry/bibleBooks.mjs';

export const readJson = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
export const siteConfig = readJson(join(REPO_ROOT, 'site.config.json'));
export const manifestPath = join(REPO_ROOT, 'sites.json');

export function discoverSites() {
  const directories = root => readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== '__pycache__' && !entry.name.includes('_backup_'));
  return directories(SITES_ROOT).flatMap(group =>
    directories(join(SITES_ROOT, group.name)).map(site => group.name + '/' + site.name)
  ).filter(key => existsSync(join(SITES_ROOT, key, 'index.html')) || existsSync(join(SITES_ROOT, key, 'package.json')))
    .sort((a, b) => a.localeCompare(b, 'zh-Hant'));
}

export function generateManifest() {
  const prior = existsSync(manifestPath) ? readJson(manifestPath) : { sites: [] };
  const previous = new Map(prior.sites.map(site => [site.key, site.readAt]));
  const warnings = [];
  const files = discoverSites().map(key => {
    const index = join(SITES_ROOT, key, 'index.html');
    const appendix = join(SITES_ROOT, key, 'appendix-chapters.json');
    let appendixChapters;
    try {
      if (existsSync(appendix)) appendixChapters = readJson(appendix);
    } catch (error) {
      warnings.push(key + '：' + error.message);
    }
    return { key, indexHtml: existsSync(index) ? readFileSync(index, 'utf8') : null,
      appendixChapters, hasCover: existsSync(join(REPO_ROOT, 'covers', coverFileName(key))) };
  });
  const readAtFor = site => {
    if (!IN_VAULT) return previous.get(site.key) ?? {};
    const readAt = {};
    for (const ref of site.chapters) {
      const book = BIBLE_BOOKS.find(book => book.num === ref.book);
      if (!(book.name in readAt) && existsSync(join(VAULT_ROOT, folderName(book), '第' + ref.chapter + '章.md'))) {
        readAt[book.name] = ref.chapter;
      }
    }
    return readAt;
  };
  const result = buildManifest(files, readJson(join(REPO_ROOT, 'registry', 'overrides.json')), siteConfig.base, readAtFor);
  return { manifest: result.manifest, warnings: [...warnings, ...result.warnings] };
}

const serialize = value => JSON.stringify(value, null, 2) + '\n';
export function writeManifest() {
  const { manifest, warnings } = generateManifest();
  warnings.forEach(warning => console.warn(warning));
  writeFileSync(manifestPath, serialize(manifest));
  return manifest;
}

export function checkManifest() {
  const { manifest, warnings } = generateManifest();
  const omitReadAt = value => ({ ...value, sites: value.sites.map(({ readAt, ...site }) => site) });
  const comparable = IN_VAULT ? value => value : omitReadAt;
  const current = existsSync(manifestPath) && serialize(comparable(readJson(manifestPath))) === serialize(comparable(manifest));
  if (!current) warnings.push('sites.json 已過期，請執行 npm run manifest。');
  warnings.forEach(warning => console.error(warning));
  return warnings.length === 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const mode = process.argv[2];
  if (mode === '--check' || mode === '--publish') {
    if (!checkManifest()) process.exitCode = 1;
    else if (mode === '--publish') {
      const destination = join(VAULT_ROOT, 'appendix', 'website');
      if (!existsSync(destination) || !statSync(destination).isDirectory()) throw new Error('目的資料夾不存在：' + destination);
      copyFileSync(manifestPath, join(destination, 'sites.json'));
      console.log('已發布清單：' + destination);
    } else console.log('sites.json 最新，檢查通過。');
  } else {
    console.log('已產生 ' + writeManifest().sites.length + ' 個網站的清單。');
  }
}
