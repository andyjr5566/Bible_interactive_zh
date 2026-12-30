import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const artifact = path.join(root, '.scratch', 'artifact');

try {
  await stat(dist);
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error('找不到 dist/，請先執行 npm run build。');
    process.exitCode = 1;
  } else throw error;
}
if (process.exitCode) process.exit();

await rm(artifact, { recursive: true, force: true });
await mkdir(artifact, { recursive: true });
await cp(dist, artifact, {
  recursive: true,
  filter: (source) => path.basename(source) !== 'cases.json',
});

const lawLink = '../律法地圖/#/law/';
const lawUrl = 'https://andyjr5566.github.io/Bible_interactive_zh/%E6%91%A9%E8%A5%BF%E4%BA%94%E7%B6%93/%E5%BE%8B%E6%B3%95%E5%9C%B0%E5%9C%96/#/law/';
const overviewCall = 'new URL("../../",document.URL).href';
const overviewUrl = '"https://andyjr5566.github.io/Bible_interactive_zh/"';
let lawCount = 0;
let overviewCount = 0;

async function patchJavaScript(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await patchJavaScript(file);
    else if (entry.isFile() && entry.name.endsWith('.js')) {
      let source = await readFile(file, 'utf8');
      const laws = source.split(lawLink).length - 1;
      const overviews = source.split(overviewCall).length - 1;
      lawCount += laws;
      overviewCount += overviews;
      source = source.replaceAll(lawLink, lawUrl).replaceAll(overviewCall, overviewUrl);
      await writeFile(file, source);
    }
  }
}

await patchJavaScript(artifact);
if (lawCount !== 1 || overviewCount !== 1) {
  await rm(artifact, { recursive: true, force: true });
  throw new Error(`連結數量不符（律法 ${lawCount}，總覽 ${overviewCount}；各需 1），已停止並清除產物。`);
}

const indexPath = path.join(artifact, 'index.html');
let html = await readFile(indexPath, 'utf8');
const title = /<title>[\s\S]*?<\/title>/i;
if (!title.test(html)) throw new Error('dist/index.html 找不到 title，無法加入搜尋說明。');
const meta = '<meta name="lab" content="on">\n  <meta name="claude:search" content="曠野斷案人：聖經審案小遊戲。玩家扮演摩西，看、問、摸、追問證人，用字卡查明經過、選出埃及記的律法，拼出判決。低多邊形 3D 曠野營地，類似 Papers, Please 的推理遊戲。第一案：牛頂死了牛。">';
html = html.replace(title, (match) => `${match}\n  ${meta}`);
await writeFile(indexPath, html);

let fileCount = 0;
let totalBytes = 0;
async function measure(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await measure(file);
    else if (entry.isFile()) {
      fileCount++;
      totalBytes += (await stat(file)).size;
    }
  }
}
await measure(artifact);
console.log(`已打包 ${fileCount} 個檔案，總大小 ${totalBytes} bytes。`);
