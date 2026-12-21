// 註釋引句的出處核對：註釋家原話以知識庫的原始註釋檔（raw_data）為準。
// 章節主檔會改版，只拿它核對，改一次就會誤報一次。
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VAULT_ROOT } from './vault.mjs';

const SOURCES = ['ccbiblestudy_CT', 'ccbiblestudy_GT', 'kingcomments', 'biblehub_study'];
/** 只比字：原始檔的標點全形半形不一，換行也會斷在句中，標點與空白不列入比對 */
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const cache = new Map();

/** text 是否逐字出現在某一家的本章註釋裡；book 用英文小寫書卷名，例如 genesis */
export function inCommentary(book, chapter, text) {
  const key = `${book}_${chapter}`;
  if (!cache.has(key)) {
    cache.set(key, SOURCES
      .map((s) => resolve(VAULT_ROOT, 'raw_data', `${s}_${key}.txt`))
      .filter((p) => existsSync(p))
      .map((p) => norm(readFileSync(p, 'utf8'))));
  }
  // 「……」是省略：每一段都要在同一家裡找得到
  const parts = text.split('……').map(norm).filter(Boolean);
  return parts.length > 0 && cache.get(key).some((s) => parts.every((part) => s.includes(part)));
}
