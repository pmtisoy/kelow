import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestListener } from '../server.mjs';
import { createLocalFetch } from './support/http.mjs';
const fetch = createLocalFetch(createRequestListener({ env: {}, allow: () => true }));

async function withApp(run) {
  await run('http://kelo.test');
}
test('all seven public pages, assets and health endpoint work', () => withApp(async base => {
  for (const page of ['/', '/contact/', '/defence/', '/front-desk/', '/quiz/', '/services/', '/x-talk/', '/assets/js/home.js', '/robots.txt', '/healthz']) {
    const response = await fetch(base + page); assert.equal(response.status, 200, page);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff'); await response.arrayBuffer();
  }
}));
test('source, private directories and malformed paths are never public', () => withApp(async base => {
  for (const route of ['/package.json', '/server.mjs', '/vercel.json', '/api/lead.js', '/integrations/google-sheets/Code.gs', '/lib/enquiry.mjs', '/functions/api/lead.js', '/scripts/check.mjs', '/tests/server.test.mjs', '/.env', '/.git/config', '/assets/%5csecret.txt', '/missing']) {
    const response = await fetch(base + route); assert.equal(response.status, 404, route); await response.arrayBuffer();
  }
  assert.equal((await fetch(base + '/%ZZ')).status, 400);
}));
test('HEAD avoids bodies and matching ETag gives a 304', () => withApp(async base => {
  const response = await fetch(base + '/assets/js/home.js'); const etag = response.headers.get('etag'); await response.arrayBuffer();
  assert.ok(etag);
  const cached = await fetch(base + '/assets/js/home.js', { headers: { 'If-None-Match': etag } });
  assert.equal(cached.status, 304); assert.equal(await cached.text(), '');
  const head = await fetch(base + '/', { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(await head.text(), '');
}));
test('legacy redirects and both enquiry routes retain expected behavior', () => withApp(async base => {
  const redirect = await fetch(base + '/business/old', { redirect: 'manual' }); assert.equal(redirect.status, 301); assert.equal(redirect.headers.get('location'), '/');
  for (const route of ['/api/lead', '/score/api/lead']) {
    const response = await fetch(base + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_uid: 'test_enquiry', event: 'complete', lead: { email: 'test@example.invalid' } }) });
    assert.equal(response.status, 503); assert.equal((await response.json()).ok, false);
  }
}));
