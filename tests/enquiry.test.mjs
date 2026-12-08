import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnquiryHandler, createRateLimiter } from '../lib/enquiry.mjs';
const env = { SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/test/exec', SHEETS_SHARED_SECRET: 'test-only-secret' };
const payload = { lead_uid: 'test_enquiry', lead: { email: 'test@example.invalid', first_name: 'Test' }, event: 'complete' };
const request = (body = payload, options = {}) => new Request('http://localhost/api/lead', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...options
});
const handler = (options = {}) => createEnquiryHandler({ env, allow: () => true, fetchImpl: async () => Response.json({ ok: true, id: 'test-id' }), ...options });

test('confirmed success forwards payload and server-owned secret', async () => {
  let sent;
  const result = await handler({ fetchImpl: async (_, options) => { sent = JSON.parse(options.body); return Response.json({ ok: true, id: '123', secret: 'never-return-this' }); } })(request({ ...payload, secret: 'attacker' }));
  assert.equal(result.status, 200);
  assert.equal(sent.secret, env.SHEETS_SHARED_SECRET);
  assert.deepEqual(await result.json(), { ok: true, id: '123' });
  assert.equal(result.headers.get('cache-control'), 'no-store');
});
test('methods, origin and content type are checked', async () => {
  const run = handler();
  const get = await run(new Request('http://localhost/api/lead'));
  assert.equal(get.status, 405); assert.equal(get.headers.get('allow'), 'POST');
  assert.equal((await run(request(payload, { headers: { 'Content-Type': 'application/json', Origin: 'https://evil.invalid' } }))).status, 403);
  assert.equal((await run(request(payload, { headers: { 'Content-Type': 'text/plain' } }))).status, 415);
});
test('malformed JSON, non-objects, honeypot and invalid field types never reach Sheets', async () => {
  const run = handler({ fetchImpl: () => { throw new Error('must not call upstream'); } });
  for (const value of [null, [], 1, { website: 'spam', ...payload }, { ...payload, lead_uid: '' }, { ...payload, event: 'unknown' }, { ...payload, lead: { email: ['a@b.com'] } }, { ...payload, lead: { email: 'bad' } }, { ...payload, lead: { email: 'a@b.com', message: {} } }, { ...payload, lead: { email: 'a@b.com', first_name: 'x'.repeat(201) } }]) {
    assert.equal((await run(request(value))).status, 400);
  }
  assert.equal((await run(request(payload, { body: '{' }))).status, 400);
});
test('byte limits apply to chunked Unicode bodies and declared lengths', async () => {
  const run = handler();
  assert.equal((await run(request({ ...payload, summary: 'é'.repeat(31_000) }))).status, 413);
  assert.equal((await run(request(payload, { headers: { 'Content-Type': 'application/json', 'Content-Length': '60001' } }))).status, 413);
});
test('missing and invalid configuration fail honestly', async () => {
  for (const config of [{}, { ...env, SHEETS_WEB_APP_URL: 'https://evil.invalid/' }, { ...env, SHEETS_WEB_APP_URL: env.SHEETS_WEB_APP_URL + '?redirect=evil' }]) {
    assert.equal((await handler({ env: config })(request())).status, 503);
  }
});
test('upstream errors, false confirmations, oversized responses and timeouts fail closed', async () => {
  const scenarios = [async () => Response.json({ ok: false }), async () => Response.json({ ok: true }, { status: 500 }),
    async () => new Response('not json'), async () => new Response('x'.repeat(17_000)), async () => { throw new Error('network'); },
    async (_, { signal }) => new Promise((_, reject) => { const timer = setTimeout(() => reject(new Error('test timeout')), 200); signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); }, { once: true }); })];
  for (const fetchImpl of scenarios) assert.equal((await handler({ fetchImpl, timeoutMs: 10 })(request())).status, 502);
});
test('concurrency is bounded and slots are released after success and failure', async () => {
  let release;
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const run = handler({ maxConcurrent: 1, fetchImpl: async () => { entered(); return new Promise(resolve => { release = resolve; }); } });
  const first = run(request()); await started;
  const busy = await run(request()); assert.equal(busy.status, 503); assert.equal(busy.headers.get('retry-after'), '5');
  release(Response.json({ ok: true, id: 'test-id' })); assert.equal((await first).status, 200);
  const again = run(request()); await new Promise(resolve => setImmediate(resolve)); release(Response.json({ ok: false }));
  assert.equal((await again).status, 502);
  const afterFailure = run(request()); await new Promise(resolve => setImmediate(resolve)); release(Response.json({ ok: true, id: 'test-id' }));
  assert.equal((await afterFailure).status, 200);
});
test('rate limiter has bounded storage, separate clients and window recovery', async () => {
  let time = 0;
  const allow = createRateLimiter({ limit: 2, maxKeys: 2, windowMs: 100, now: () => time });
  assert.equal(allow('a'), true); assert.equal(allow('a'), true); assert.equal(allow('a'), false);
  assert.equal(allow('b'), true); assert.equal(allow('c'), false);
  time = 101; assert.equal(allow('c'), true); assert.equal(allow('a'), true);
  const result = await handler({ allow: () => false })(request());
  assert.equal(result.status, 429); assert.equal(result.headers.get('retry-after'), '60');
});
