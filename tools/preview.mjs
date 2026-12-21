import http from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { join, resolve, relative, isAbsolute, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from './vault.mjs';
import { siteConfig } from './manifest.mjs';

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json'
};
const contained = (root, target) => {
  const rel = relative(root, target);
  return rel !== '..' && !rel.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) && !isAbsolute(rel);
};

export function createPreviewServer({ root = join(REPO_ROOT, 'dist'), basePath = new URL(siteConfig.base).pathname } = {}) {
  const dist = realpathSync(root);
  const prefix = basePath.replace(/\/+$/, '');
  return http.createServer((req, res) => {
    const reply = (status, message = '') => { res.writeHead(status); res.end(message); };
    if (!['GET', 'HEAD'].includes(req.method)) return reply(405);
    const [rawPath, ...query] = req.url.split('?');
    const suffix = query.length ? '?' + query.join('?') : '';
    let pathname;
    try { pathname = decodeURIComponent(rawPath); } catch { return reply(400); }
    if (pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(part => part === '..' || part === '.')) return reply(403);
    if (pathname === prefix) {
      res.writeHead(308, { Location: rawPath + '/' + suffix }); return res.end();
    }
    if (!pathname.startsWith(prefix + '/')) return reply(404);
    try {
      let target = resolve(dist, '.' + pathname.slice(prefix.length));
      if (!contained(dist, target)) return reply(403);
      target = realpathSync(target);
      if (!contained(dist, target)) return reply(403);
      if (statSync(target).isDirectory()) {
        if (!rawPath.endsWith('/')) {
          res.writeHead(308, { Location: rawPath + '/' + suffix }); return res.end();
        }
        target = realpathSync(join(target, 'index.html'));
      }
      if (!contained(dist, target)) return reply(403);
      const stat = statSync(target);
      if (!stat.isFile()) return reply(404);
      let start = 0, end = stat.size - 1, status = 200;
      const headers = { 'Content-Type': mime[extname(target).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
      if (req.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if (match && (match[1] || match[2])) {
          start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
          end = match[1] && match[2] ? Math.min(end, Number(match[2])) : end;
        }
        if (!match || (!match[1] && !match[2]) || start >= stat.size || end < start) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size }); return res.end();
        }
        status = 206;
        headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
      }
      headers['Content-Length'] = end - start + 1;
      res.writeHead(status, headers);
      if (req.method === 'HEAD' || stat.size === 0) return res.end();
      const stream = createReadStream(target, { start, end });
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch (error) {
      reply(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.argv[2] || process.env.PORT || 4300);
  createPreviewServer().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + new URL(siteConfig.base).pathname + '/'));
}
