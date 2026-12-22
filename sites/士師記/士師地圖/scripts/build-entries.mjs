import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
import { parse } from 'yaml';
import { isMain, SITE, writeJson } from './lib.mjs';

export const WIKI_BASE = 'https://andyjr5566.github.io/Bible_wiki_zh_website';
export const ENTRY_TYPES = ['人物', '事件', '地點', '主題', '解經爭議'];
const PLACE_TYPE = '地點';
const OUTPUT = resolve(SITE, 'src/data/entries.json');
const SPEC = resolve(SITE, 'spec/places.yaml');
const STORIES = resolve(SITE, 'content/stories');

export function findEntryVault() {
  return IN_VAULT ? VAULT_ROOT : null;
}

export function entryRecord(type, name) {
  const path = `/link_folder/${encodeURIComponent(type)}/${encodeURIComponent(name.replace(/\s/g, '-'))}`;
  return { type, name, url: `${WIKI_BASE}${path}` };
}

function uniquePlaceIds(story) {
  const ids = new Set();
  for (const beat of story.beats ?? []) {
    // 和畫面上標出地名的規則相同：有寫 mark 就用 mark，單純用來取景的 at 不算
    for (const id of [...(beat.mark ?? beat.at), ...(beat.cold ?? [])]) ids.add(id);
    for (const routes of [beat.own, beat.foe]) {
      for (const route of routes ?? []) for (const id of route) ids.add(id);
    }
  }
  return [...ids];
}

function matchingFiles(vault, type, name, allowPlaceSuffix = false) {
  const directory = resolve(vault, 'link_folder', type);
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name.slice(0, -3))
    .filter((filename) => filename === name
      || (allowPlaceSuffix && filename.startsWith(`${name}（`) && filename.endsWith('）')))
    .sort((a, b) => a.localeCompare(b, 'zh-Hant'));
}

function entriesForName(vault, name, placeName = false) {
  const found = [];
  if (placeName) {
    const matches = matchingFiles(vault, PLACE_TYPE, name, true);
    if (matches.length === 1) found.push(entryRecord(PLACE_TYPE, matches[0]));
  } else {
    for (const type of ENTRY_TYPES) {
      for (const match of matchingFiles(vault, type, name)) found.push(entryRecord(type, match));
    }
  }
  return found;
}

export function buildEntries(vault = findEntryVault()) {
  if (!vault) return null;
  const { places = [] } = parse(readFileSync(SPEC, 'utf8'));
  const placeById = new Map(places.map((place) => [place.id, place.name]));
  const entries = {};
  const storyFiles = readdirSync(STORIES)
    .filter((file) => file.endsWith('.yaml'))
    .sort((a, b) => a.localeCompare(b, 'en'));

  for (const file of storyFiles) {
    const story = parse(readFileSync(resolve(STORIES, file), 'utf8'));
    const found = [
      ...entriesForName(vault, story.title),
      ...uniquePlaceIds(story).flatMap((id) => {
        const name = placeById.get(id);
        return name ? entriesForName(vault, name, true) : [];
      }),
    ];
    const unique = new Map(found.map((entry) => [`${entry.type}\0${entry.name}`, entry]));
    entries[story.id] = [...unique.values()];
  }
  return entries;
}

if (isMain(import.meta.url)) {
  const entries = buildEntries();
  if (entries) {
    writeJson(OUTPUT, entries);
    const count = Object.values(entries).reduce((sum, storyEntries) => sum + storyEntries.length, 0);
    console.log(`entries.json：${Object.keys(entries).length} 個故事、${count} 筆條目`);
  } else if (existsSync(OUTPUT)) {
    console.log('知識庫不在，沿用已提交的 entries.json。');
  } else {
    console.log('知識庫不在，沒有可沿用的 entries.json。');
  }
}

