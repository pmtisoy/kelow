import test from 'node:test';
import assert from 'node:assert/strict';
import { createReceiver } from './support/apps-script.mjs';
import { createRequestListener } from '../server.mjs';
import { createLocalFetch } from './support/http.mjs';

const payload = { lead_uid: 'q_test_123', event: 'complete', source: 'test-scorecard',
  lead: { first_name: 'Test', email: 'test@example.invalid', company: 'Example', phone: '123456789', message: 'A test enquiry' },
  overall: 85, answers: [{ id: 'q1', answer: 'Test answer' }], scores: { leads: 85 }, utm: { utm_source: 'test' } };
const authenticated = (overrides = {}) => ({ ...payload, secret: 'test-only-secret', ...overrides });

test('receiver authenticates before opening Sheets and rejects malformed identities', () => {
  const receiver = createReceiver();
  for (const body of ['{', {}, authenticated({ secret: 'wrong' }), authenticated({ lead_uid: '../bad' }), authenticated({ event: 'unknown' }), authenticated({ website: 'spam' })]) assert.equal(receiver.post(body).ok, false);
  assert.equal(receiver.state.opens, 0); assert.equal(receiver.state.writes, 0);
  assert.equal(receiver.get().ok, false);
});
test('receiver maps all 18 columns, keeps scores numeric and neutralizes formulas', () => {
  const receiver = createReceiver();
  const response = receiver.post(authenticated({ lead: { ...payload.lead, first_name: '=HYPERLINK("bad")', phone: '+123456789' } }));
  assert.equal(response.ok, true); assert.match(response.id, /^kelo_[a-f0-9]{32}$/);
  const row = receiver.state.rows[0]; assert.equal(row.length, 18); assert.equal(row[1], response.id);
  assert.equal(row[4], '\'=HYPERLINK("bad")'); assert.equal(row[6], "'+123456789");
  assert.equal(row[10], 85); assert.equal(row[14], 'New'); assert.equal(row[15], '');
  assert.equal(JSON.parse(row[16]).answers[0].answer, 'Test answer'); assert.equal(JSON.parse(row[17]).utm_source, 'test');
  assert.equal(receiver.state.locked, false);
});
test('duplicate detection survives receiver restarts and distinguishes partial from complete', () => {
  const first = createReceiver(); const saved = first.post(authenticated());
  first.state.rows[0][14] = 'Contacted'; first.state.rows[0][15] = 'Owner note';
  const restarted = createReceiver({ rows: first.state.rows });
  const repeat = restarted.post(authenticated());
  assert.equal(repeat.id, saved.id); assert.equal(repeat.duplicate, true); assert.equal(restarted.state.writes, 0);
  assert.equal(restarted.state.rows[0][15], 'Owner note');
  assert.notEqual(restarted.post(authenticated({ event: 'partial' })).id, saved.id);
  assert.equal(restarted.state.rows.length, 2);
});
test('a lost acknowledgement can be retried without duplicating the saved row', () => {
  const receiver = createReceiver({ failFlush: true });
  assert.equal(receiver.post(authenticated()).ok, false); assert.equal(receiver.state.rows.length, 1);
  receiver.state.failFlush = false;
  assert.equal(receiver.post(authenticated()).ok, true); assert.equal(receiver.state.rows.length, 1);
  assert.equal(receiver.state.locked, false);
});
test('busy locks and a mismatched sheet schema cannot write or claim success', () => {
  for (const options of [{ busy: true }, { badHeaders: true }]) {
    const receiver = createReceiver(options); assert.equal(receiver.post(authenticated()).ok, false); assert.equal(receiver.state.writes, 0);
  }
});
test('HTTP listener, shared proxy and Apps Script receiver complete capture end to end in process', async () => {
  const receiver = createReceiver();
  const fetchLocal = createLocalFetch(createRequestListener({
    env: { SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/test/exec', SHEETS_SHARED_SECRET: 'test-only-secret' }, allow: () => true,
    fetchImpl: async (_, options) => Response.json(receiver.post(options.body))
  }));
  const send = () => fetchLocal('http://kelo.test/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://kelo.test' }, body: JSON.stringify(payload) });
  const first = await send(); assert.equal(first.status, 200); const receipt = await first.json();
  assert.equal((await (await send()).json()).id, receipt.id); assert.equal(receiver.state.rows.length, 1);
  assert.equal(receiver.state.rows[0][5], payload.lead.email);
});
