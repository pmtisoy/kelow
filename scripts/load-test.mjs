import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createRequestListener } from '../server.mjs';
import { createLocalFetch } from '../tests/support/http.mjs';
import { createEnquiryHandler } from '../lib/enquiry.mjs';
const fetchLocal = createLocalFetch(createRequestListener({ env: {}, allow: () => true }));
const routes = ['/', '/services/', '/quiz/', '/contact/', '/assets/js/quiz.js', '/assets/css/home.css'];
const latencies = [];
const started = performance.now();
await Promise.all(Array.from({ length: 40 }, async (_, worker) => {
  for (let i = 0; i < 25; i++) {
    const time = performance.now();
    const result = await fetchLocal('http://kelo.test' + routes[(worker + i) % routes.length]);
    assert.equal(result.status, 200); await result.arrayBuffer();
    latencies.push(performance.now() - time);
  }
}));
const durationMs = performance.now() - started;
latencies.sort((a, b) => a - b);
let active = 0, peak = 0;
const handler = createEnquiryHandler({
  env: { SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/test/exec', SHEETS_SHARED_SECRET: 'test-only' },
  allow: () => true, maxConcurrent: 8,
  fetchImpl: async () => {
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, 25));
    active--;
    return Response.json({ ok: true, id: 'mocked' });
  }
});
const replies = await Promise.all(Array.from({ length: 100 }, () => handler(new Request('http://kelo.test/api/lead', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_uid: 'test_enquiry', event: 'complete', lead: { email: 'test@example.invalid' } })
}))));
const accepted = replies.filter(result => result.status === 200).length;
const busy = replies.filter(result => result.status === 503).length;
assert.equal(peak, 8); assert.equal(accepted, 8); assert.equal(busy, 92);
console.log(JSON.stringify({ mode: 'in-process; no TCP, CDN or real Sheets calls', staticRequests: latencies.length, workers: 40, failures: 0,
  durationMs: Math.round(durationMs), p95Ms: Number(latencies[Math.floor(latencies.length * .95)].toFixed(2)),
  enquiryBurst: { requests: 100, accepted, busy, peakUpstream: peak },
  limitation: 'Local handler/stream benchmark only. Does not establish production capacity.' }, null, 2));
