#!/usr/bin/env node
/**
 * 零依赖静态文件服务器（仅用于本地预览，GitHub Pages 不需要它）。
 * 用法：node tools/serve.mjs [端口]   默认 5173，也可用环境变量 PORT。
 */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.argv[2] || process.env.PORT || 5173);
const HOST = process.env.HOST || '127.0.0.1';
const LOG = process.env.LOG_REQUESTS === '1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

function log(status, pathname) {
  if (LOG) console.log(`${status} ${pathname}`);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const filePath = normalize(join(ROOT, pathname));
    if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
      log(403, pathname);
      return send(res, 403, '403 Forbidden');
    }
    const info = await stat(filePath);
    if (info.isDirectory()) {
      log(404, pathname);
      return send(res, 404, '404 Not Found');
    }
    log(200, pathname);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    createReadStream(filePath).pipe(res);
  } catch {
    log(404, req.url);
    send(res, 404, '404 Not Found');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`algo-visualizer 已启动: http://${HOST}:${PORT}/`);
  console.log('按 Ctrl+C 结束。');
});
