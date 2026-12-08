import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import entry from '../api/lead.js';
import { createVercelHandler } from '../lib/vercel.mjs';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const env = { VERCEL: '1', SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/test/exec', SHEETS_SHARED_SECRET: 'test-only' };
const request = (route = '/api/lead', headers = {}) => new Request('https://preview.vercel.app' + route, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://preview.vercel.app', ...headers },
  body: JSON.stringify({ lead_uid: 'test_enquiry', event: 'complete', lead: { email: 'test@example.invalid' } })
});

test('Vercel entry uses the web handler for every method', async () => {
  assert.equal(typeof entry.fetch, 'function');
  const response = await entry.fetch(new Request('https://preview.vercel.app/api/lead'));
  assert.equal(response.status, 405); assert.equal(response.headers.get('allow'), 'POST');
});
test('Vercel adapter sends canonical and legacy enquiries through the shared validator', async () => {
  const run = createVercelHandler({ env, allow: () => true, fetchImpl: async () => Response.json({ ok: true, id: 'saved' }) });
  for (const route of ['/api/lead', '/score/api/lead']) {
    const response = await run(request(route));
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), { ok: true, id: 'saved' });
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const crossOrigin = await run(request('/api/lead', { Origin: 'https://other.invalid' }));
  assert.equal(crossOrigin.status, 403);
});
test('Vercel IP headers are trusted only on the Vercel adapter in its hosted environment', async () => {
  for (const [hosted, expected] of [[true, '192.0.2.20'], [false, 'unknown']]) {
    let client;
    const run = createVercelHandler({ env: hosted ? env : {}, allow: ip => { client = ip; return false; } });
    const response = await run(request('/api/lead', { 'X-Vercel-Forwarded-For': '192.0.2.20, 192.0.2.21', 'X-Forwarded-For': '192.0.2.99' }));
    assert.equal(response.status, 429); assert.equal(client, expected);
  }
});
test('deployment keeps every public page accessible and rewrites the legacy API without redirecting POST', async () => {
  assert.equal(config.framework, null); assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.trailingSlash, false);
  assert.ok(config.functions['api/lead.js'].maxDuration > 12);
  for (const page of ['contact', 'defence', 'front-desk', 'quiz', 'services', 'x-talk']) {
    const rule = config.rewrites.find(item => item.source === '/' + page);
    assert.ok(rule, page); await access(new URL('..' + rule.destination, import.meta.url));
  }
  assert.equal(config.rewrites.find(item => item.source === '/score/api/lead')?.destination, '/api/lead');
  assert.equal(config.redirects.some(item => item.source === '/score/api/lead'), false);
});
test('Vercel redirects preserve every legacy destination and status', async () => {
  const legacy = await readFile(new URL('../_redirects', import.meta.url), 'utf8');
  for (const line of legacy.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'))) {
    const [from, destination, status] = line.split(/\s+/);
    const sample = from.replace('*', 'old/deep').replace(/\/$/, '');
    const rule = config.redirects.find(item => {
      if (!item.source.endsWith('/:path*')) return sample === item.source;
      const base = item.source.slice(0, -7);
      return sample === base || sample.startsWith(base + '/');
    });
    assert.ok(rule, from); assert.equal(rule.destination, destination, from); assert.equal(rule.statusCode, Number(status), from);
  }
});
