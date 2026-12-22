import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
// @ts-expect-error The data generators are plain JavaScript.
import { buildEntries, entryRecord } from './build-entries.mjs';
// @ts-expect-error The data generators are plain JavaScript.
import { buildPlaces } from './build-places.mjs';
// @ts-expect-error The data generators are plain JavaScript.
import { buildVerses } from './build-verses.mjs';
// @ts-expect-error The shared script helpers are plain JavaScript.
import { REPO_ROOT, SITE } from './lib.mjs';

const OPENBIBLE = resolve(REPO_ROOT, 'materials/maps/openbible/ancient.jsonl');

describe.skipIf(!IN_VAULT)('知識庫產生資料', () => {
  it('重新抽出的經文與提交檔相同', () => {
    const submitted = JSON.parse(readFileSync(resolve(SITE, 'src/data/verses.json'), 'utf8'));
    expect(buildVerses()).toEqual(submitted);
  });

  // 知識庫會一直加條目，所以不要求完全相同；要接上新條目就重跑 npm run entries。
  it('提交的條目在知識庫裡都還在', () => {
    const submitted = JSON.parse(readFileSync(resolve(SITE, 'src/data/entries.json'), 'utf8')) as Record<string, { type: string; name: string; url: string }[]>;
    expect(Object.keys(submitted)).toEqual(Object.keys(buildEntries()));
    for (const entry of Object.values(submitted).flat()) {
      expect(existsSync(resolve(VAULT_ROOT, 'link_folder', entry.type, `${entry.name}.md`)), `${entry.type}／${entry.name}`).toBe(true);
      expect(entry).toEqual(entryRecord(entry.type, entry.name));
    }
  });
});

describe.skipIf(!existsSync(OPENBIBLE))('OpenBible 地點資料', () => {
  it('重新整理的地點與提交檔相同', () => {
    const submitted = JSON.parse(readFileSync(resolve(SITE, 'src/data/places.json'), 'utf8'));
    expect(buildPlaces()).toEqual(submitted);
  });
});

