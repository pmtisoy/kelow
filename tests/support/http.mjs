import { Readable, Writable } from 'node:stream';
import { once } from 'node:events';

// Exercise the real request listener/streaming code without opening a TCP socket.
export function createLocalFetch(listener) {
  return async (url, options = {}) => {
    const parsed = new URL(url);
    const req = Readable.from(options.body ? [Buffer.from(options.body)] : []);
    req.url = parsed.pathname + parsed.search;
    req.method = options.method || 'GET';
    req.headers = Object.fromEntries(new Headers(options.headers));
    req.headers.host = parsed.host;
    req.socket = { remoteAddress: '127.0.0.1' };
    const chunks = [];
    const res = new Writable({ write(chunk, _, next) { chunks.push(Buffer.from(chunk)); next(); } });
    let status;
    let headers;
    res.writeHead = (code, values) => { status = code; headers = values; res.headersSent = true; };
    const done = once(res, 'finish');
    await listener(req, res);
    await done;
    return new Response(['HEAD'].includes(req.method) || [204, 304].includes(status) ? null : Buffer.concat(chunks), { status, headers });
  };
}
