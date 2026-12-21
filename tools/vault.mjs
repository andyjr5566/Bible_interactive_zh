// 知識庫（經文、註釋、條目）的位置只在這裡決定，各網站的腳本與測試一律從這裡取。
// 順序：環境變數 BIBLE_VAULT → 專案根目錄的 vault.local.json（{"vault": "路徑"}，不進 git）→ 預設的相鄰位置。
// 找不到時 IN_VAULT 是 false：建置照常進行，需要對照知識庫的檢查會跳過。
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SITES_ROOT = resolve(REPO_ROOT, 'sites');

function locate() {
  if (process.env.BIBLE_VAULT) return resolve(process.env.BIBLE_VAULT);
  const local = resolve(REPO_ROOT, 'vault.local.json');
  if (existsSync(local)) {
    const { vault } = JSON.parse(readFileSync(local, 'utf8').replace(/^\uFEFF/, ''));
    if (vault) return resolve(REPO_ROOT, vault);
  }
  return resolve(REPO_ROOT, '../Hermes/scripture');
}

export const VAULT_ROOT = locate();
export const IN_VAULT = existsSync(resolve(VAULT_ROOT, 'raw_scripture')) && existsSync(resolve(VAULT_ROOT, 'link_folder'));

/** 指定了 BIBLE_VAULT 卻找不到，多半是路徑打錯：直接報錯，不要默默跳過檢查。 */
if (process.env.BIBLE_VAULT && !IN_VAULT) {
  throw new Error(`BIBLE_VAULT 指到的資料夾沒有 raw_scripture 與 link_folder：${VAULT_ROOT}`);
}
