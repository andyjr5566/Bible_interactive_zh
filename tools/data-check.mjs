import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { discoverSites, readJson } from './manifest.mjs';
import { SITES_ROOT } from './vault.mjs';
import { runNpm } from './build.mjs';

const results = ['## 知識庫資料檢查', '', '| 網站 | 結果 |', '| --- | --- |'];
let failures = 0;
for (const key of discoverSites()) {
  const cwd = join(SITES_ROOT, key);
  let result = await runNpm(cwd, ['ci']);
  if (result.ok) {
    const scripts = readJson(join(cwd, 'package.json')).scripts;
    result = await runNpm(cwd, ['run', scripts.verify ? 'verify' : 'test']);
  }
  console.log(key + '\n' + result.output);
  results.push('| ' + key + ' | ' + (result.ok ? '通過' : '失敗') + ' |');
  if (!result.ok) failures++;
}
const summary = results.join('\n') + '\n';
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
if (failures) process.exitCode = 1;
