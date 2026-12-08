import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../assets/js/enquiries.js', import.meta.url), 'utf8');
function client(fetchImpl, search = '') {
  const window = { KELO_CONFIG: { enquiryEndpoint: '/api/lead' } };
  vm.runInNewContext(source, { window, location: { search }, URLSearchParams, AbortSignal, fetch: fetchImpl });
  return window.keloSubmitEnquiry;
}
test('preview cannot send an enquiry', async () => {
  let calls = 0;
  await assert.rejects(client(async () => { calls++; }, '?kelo_preview')({}), /has not been sent/);
  assert.equal(calls, 0);
});
test('client sends JSON to the configured proxy and requires positive confirmation', async () => {
  let request;
  const submit = client(async (url, options) => { request = { url, ...options }; return Response.json({ ok: true, id: '123' }); });
  const payload = { lead: { email: 'test@example.invalid' } };
  assert.equal((await submit(payload)).id, '123');
  assert.equal(request.url, '/api/lead'); assert.equal(request.method, 'POST');
  assert.deepEqual(JSON.parse(request.body), payload);
  for (const response of [Response.json({ ok: false, error: 'Busy' }, { status: 503 }), Response.json({ ok: false }), new Response('bad json')]) {
    await assert.rejects(client(async () => response)(payload));
  }
});
test('client propagates connection failures instead of claiming delivery', async () => {
  await assert.rejects(client(async () => { throw new Error('offline'); })({}), /offline/);
});
test('identical concurrent submissions share one request; failed requests can be retried', async () => {
  let calls = 0; let resolve;
  const submit = client(async () => { calls++; return new Promise(done => { resolve = done; }); });
  const body = { lead_uid: 'same-request', event: 'complete' };
  const first = submit(body), second = submit(body);
  assert.equal(calls, 1); resolve(Response.json({ ok: true, id: 'saved' }));
  assert.equal((await first).id, 'saved'); assert.equal((await second).id, 'saved');
  const again = submit(body); assert.equal(calls, 2); resolve(Response.json({ ok: false }, { status: 503 }));
  await assert.rejects(again);
  const retry = submit(body); assert.equal(calls, 3); resolve(Response.json({ ok: true, id: 'saved' }));
  assert.equal((await retry).id, 'saved');
});
test('a successful HTTP status without a receipt never claims enquiry capture', async () => {
  for (const response of [Response.json(null), Response.json({ ok: true }), Response.json({ ok: true, id: '' })]) {
    await assert.rejects(client(async () => response)({}));
  }
});
test('changing industry preserves the selected homepage problem', async () => {
  const script = await readFile(new URL('../assets/js/home.js', import.meta.url), 'utf8');
  const element = (dataset = {}) => ({ dataset, events: {}, href: '', value: 'Business', textContent: '',
    addEventListener(event, callback) { this.events[event] = callback; },
    setAttribute(key, value) { this[key] = value; }, getAttribute(key) { return this[key]; },
    classList: { toggle() {}, remove() {} } });
  const industry = element();
  const pains = [0, 1, 2].map(value => element({ pain: String(value) }));
  pains.forEach(item => item['aria-pressed'] = String(item === pains[1]));
  const links = [element(), element()];
  const nodes = new Map(['preview-industry', 'preview-fix'].map(id => [id, element()]));
  const document = {
    querySelector: selector => selector === '[data-pain][aria-pressed="true"]' ? pains.find(item => item['aria-pressed'] === 'true') : null,
    querySelectorAll: selector => ({ '[data-pain]': pains, '[data-score-link]': links, '[data-system]': [] })[selector] || [],
    getElementById: id => id === 'industry' ? industry : nodes.get(id), addEventListener() {}
  };
  vm.runInNewContext(script, { document, URLSearchParams });
  pains[2].events.click(); industry.value = 'HVAC'; industry.events.change();
  for (const link of links) { const url = new URL(link.href, 'http://kelo.test'); assert.equal(url.searchParams.get('industry'), 'HVAC'); assert.equal(url.searchParams.get('pain'), '2'); }
});
