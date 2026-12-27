import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, SITES_ROOT } from './vault.mjs';
import { discoverSites, writeManifest, siteConfig, manifestPath } from './manifest.mjs';
import { injectPassage, passageFor } from './passage.mjs';
import { injectVisitCount } from './visitCount.mjs';

const outDir = join(REPO_ROOT, 'dist');
const homeModule = join(REPO_ROOT, 'home', 'build.mjs');

// 不用 cpSync：Windows 上的 Node 22 遇到中文路徑會直接當掉，沒有錯誤訊息。
function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else copyFileSync(source, target);
  }
}

export function runNpm(cwd, args) {
  return new Promise(resolve => {
    const windows = process.platform === 'win32';
    const child = spawn(windows ? 'npm.cmd' : 'npm', args, {
      cwd, shell: windows, stdio: ['ignore', 'pipe', 'pipe']
    });
    const chunks = [];
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.stderr.on('data', chunk => chunks.push(chunk));
    child.on('error', error => chunks.push(Buffer.from(error.message)));
    child.on('close', code => resolve({ ok: code === 0, output: Buffer.concat(chunks).toString('utf8') }));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const homeOnly = args.includes('--home');
  const install = args.includes('--install');
  const keys = args.filter(arg => !['--home', '--install'].includes(arg));
  const all = discoverSites();
  const unknown = keys.filter(key => !all.includes(key));
  if (unknown.length) throw new Error('找不到網站：' + unknown.join('、'));
  if (!existsSync(homeModule)) throw new Error('首頁建置模組 home/build.mjs 尚未建立。');
  const { buildHome } = await import(pathToFileURL(homeModule));
  if (typeof buildHome !== 'function') throw new Error('home/build.mjs 必須匯出 buildHome 函式。');
  const targets = [...new Set(keys.length ? keys : all)];
  const failed = [];
  if (!homeOnly) {
    if (!keys.length) rmSync(outDir, { recursive: true, force: true });
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(3, targets.length) }, async () => {
      while (next < targets.length) {
        const key = targets[next++];
        const cwd = join(SITES_ROOT, key);
        let result = { ok: true, output: '' };
        if (install) result = await runNpm(cwd, ['ci']);
        if (result.ok) {
          const build = await runNpm(cwd, ['run', 'build']);
          result = { ok: build.ok, output: result.output + build.output };
        }
        if (result.ok && !existsSync(join(cwd, 'dist', 'index.html'))) {
          result.ok = false;
          result.output += '\n缺少 dist/index.html';
        }
        if (result.ok) {
          try {
            const destination = join(outDir, key);
            rmSync(destination, { recursive: true, force: true });
            copyTree(join(cwd, 'dist'), destination);
            const index = join(destination, 'index.html');
            const passage = passageFor(key);
            if (passage) writeFileSync(index, injectPassage(readFileSync(index, 'utf8'), passage));
            // 每個網站都算瀏覽次數，不需登記
            writeFileSync(index, injectVisitCount(readFileSync(index, 'utf8'), key));
            console.log('完成 ' + key);
          } catch (error) {
            result.ok = false;
            result.output += '\n' + error.stack;
          }
        }
        if (!result.ok) {
          failed.push(key);
          console.error('\n' + key + '\n' + result.output);
        }
      }
    }));
    if (failed.length) {
      throw new Error('建置失敗：' + failed.join('、'));
    }
  }
  const manifest = writeManifest();
  mkdirSync(outDir, { recursive: true });
  await buildHome({ manifest, siteConfig, outDir });
  const home = join(outDir, 'index.html');
  writeFileSync(home, injectVisitCount(readFileSync(home, 'utf8'), 'home'));
  copyTree(join(REPO_ROOT, 'covers'), join(outDir, 'covers'));
  copyFileSync(manifestPath, join(outDir, 'sites.json'));
  writeFileSync(join(outDir, '.nojekyll'), '');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
