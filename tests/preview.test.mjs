import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import http from 'node:http';
import { createPreviewServer } from '../tools/preview.mjs';
import { siteConfig } from '../tools/manifest.mjs';

test('預覽支援中文、目錄轉址、音檔範圍並阻擋路徑跳脫', async t => {
  const root = mkdtempSync(join(tmpdir(), 'bible-preview-'));
  const key = '創世記/第6章';
  mkdirSync(join(root, key), { recursive: true });
  writeFileSync(join(root, key, 'index.html'), '<h1>方舟</h1>');
  writeFileSync(join(root, key, 'audio.mp3'), '0123456789');
  const server = createPreviewServer({ root });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    rmSync(root, { recursive: true, force: true });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const prefix = new URL(siteConfig.base).pathname;
  const url = base + prefix + '/' + key.split('/').map(encodeURIComponent).join('/');
  let res = await fetch(url + '?x=1', { redirect: 'manual' });
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), new URL(url).pathname + '/?x=1');
  res = await fetch(url + '/');
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '<h1>方舟</h1>');
  res = await fetch(url + '/audio.mp3', { headers: { Range: 'bytes=2-5' } });
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal(await res.text(), '2345');
  res = await fetch(url + '/audio.mp3', { headers: { Range: 'bytes=-3' } });
  assert.equal(await res.text(), '789');
  res = await fetch(url + '/audio.mp3', { headers: { Range: 'bytes=99-' } });
  assert.equal(res.status, 416);
  assert.equal((await fetch(base + '/')).status, 404);
  const status = await new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: server.address().port, path: prefix + '/%2e%2e%2fpackage.json' }, response => {
      response.resume();
      resolve(response.statusCode);
    }).on('error', reject);
  });
  assert.equal(status, 403);
});
