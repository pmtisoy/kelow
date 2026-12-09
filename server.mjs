import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEnquiryHandler } from './lib/enquiry.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const publicFiles = new Set(['index.html', '404.html', 'favicon.svg', 'sitemap.xml', 'llms.txt', 'robots.txt',
  ...['contact', 'defence', 'front-desk', 'quiz', 'services', 'x-talk'].map(page => `${page}/index.html`)]);
const redirects = (await readFile(path.join(root, '_redirects'), 'utf8')).split(/\r?\n/)
  .map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
const security = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };

export function createRequestListener(options = {}) {
  const enquiry = createEnquiryHandler({ env: process.env, ...options });
  return async (req, res) => {
    const json = (status, data) => { res.writeHead(status, { ...security, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
      if (url.pathname === '/healthz') return json(200, { ok: true });
      if (url.pathname === '/api/lead' || url.pathname === '/score/api/lead') {
        const request = new Request(url, { method: req.method, headers: req.headers,
          ...(!['GET', 'HEAD'].includes(req.method) ? { body: Readable.toWeb(req), duplex: 'half' } : {}) });
        // Untrusted X-Forwarded-For is deliberately ignored. Set global limits at the edge.
        const result = await enquiry(request, req.socket.remoteAddress);
        res.writeHead(result.status, { ...security, ...Object.fromEntries(result.headers) });
        res.end(req.method === 'HEAD' ? undefined : await result.text());
        return;
      }
      if (!['GET', 'HEAD'].includes(req.method)) return json(405, { ok: false, error: 'Method not allowed.' });
      let requested;
      try { requested = decodeURIComponent(url.pathname); } catch { return json(400, { ok: false }); }
      if (requested.includes('\\') || requested.includes('\0') || requested.split('/').some(part => part.startsWith('.'))) return json(404, { ok: false });
      for (const [from, to, status] of redirects) {
        if (from === requested || (from.endsWith('*') && requested.startsWith(from.slice(0, -1)))) {
          res.writeHead(Number(status), { ...security, Location: to, 'Cache-Control': 'no-cache' }); res.end(); return;
        }
      }
      let relative = requested.replace(/^\/+/, '') || 'index.html';
      if (!path.extname(relative)) relative = relative.replace(/\/$/, '') + '/index.html';
      let exists = publicFiles.has(relative) || (relative.startsWith('assets/') && !!mime[path.extname(relative)]);
      let target = path.resolve(root, exists ? relative : '404.html');
      let info;
      try {
        const resolved = await realpath(target);
        if (!resolved.startsWith(root + path.sep)) throw new Error('Outside public root');
        info = await stat(target);
        if (!info.isFile()) throw new Error('Not a file');
      } catch { exists = false; target = path.join(root, '404.html'); info = await stat(target); }
      const etag = `W/"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`;
      const headers = { ...security, 'Content-Type': mime[path.extname(target)], ETag: etag,
        'Cache-Control': exists && relative.startsWith('assets/') ? 'public, max-age=0, must-revalidate' : 'no-cache' };
      if (exists && req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return; }
      res.writeHead(exists ? 200 : 404, { ...headers, 'Content-Length': info.size });
      if (req.method === 'HEAD') { res.end(); return; }
      await pipeline(createReadStream(target), res);
    } catch {
      if (!res.headersSent) json(500, { ok: false, error: 'The request could not be completed.' });
      else res.destroy();
    }
  };
}

export function createApp(options = {}) {
  const app = createServer({ requestTimeout: 15_000, headersTimeout: 10_000, maxHeaderSize: 16_384 }, createRequestListener(options));
  app.keepAliveTimeout = 5_000;
  app.maxRequestsPerSocket = 1_000;
  return app;
}

export const server = createApp();
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let port = Number(process.env.PORT || 4173);
  const host = process.env.HOST || '127.0.0.1';
  server.on('error', error => {
    if (error.code === 'EADDRINUSE' && !process.env.PORT && port < 4183) {
      console.log(`Port ${port} is busy; trying ${port + 1}.`);
      server.listen(++port, host);
      return;
    }
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is busy. Set PORT to an available port and run again.`
      : `Could not start Kelo AI: ${error.message}`);
    process.exitCode = 1;
  });
  server.on('listening', () => console.log(`Kelo AI: http://${host}:${server.address().port}`));
  server.listen(port, host);
  const stop = () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(1), 15_000).unref(); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
