import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequestListener } from '../server.mjs';
import { createLocalFetch } from '../tests/support/http.mjs';

const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].filter(Boolean);
let executable;
for (const candidate of candidates) { try { await access(candidate); executable = candidate; break; } catch {} }
if (!executable) throw new Error('No local Chrome/Edge found. Set CHROME_PATH to a Chromium browser.');
const profile = await mkdtemp(path.join(os.tmpdir(), 'kelo-headless-'));
// DevTools uses private pipes, not a listening port. Never attaches to a user browser.
const browser = spawn(executable, ['--headless=new', '--disable-gpu', '--disable-background-networking', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--remote-debugging-pipe', `--user-data-dir=${profile}`], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], windowsHide: true });
let sequence = 0;
let buffer = '';
const pending = new Map();
const listeners = new Map();
let stderr = '';
browser.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++sequence;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`DevTools timed out: ${method}. ${stderr}`)); }, 15_000);
  pending.set(id, { resolve, reject, timer });
  browser.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
});
browser.on('error', error => { for (const task of pending.values()) { clearTimeout(task.timer); task.reject(error); } pending.clear(); });
browser.on('exit', () => {
  for (const task of pending.values()) { clearTimeout(task.timer); task.reject(new Error(`Headless browser exited. ${stderr}`)); }
  pending.clear();
});
browser.stdio[4].on('data', chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf('\0')) >= 0) {
    const message = JSON.parse(buffer.slice(0, end)); buffer = buffer.slice(end + 1);
    if (message.id) {
      const task = pending.get(message.id);
      if (task) { clearTimeout(task.timer); pending.delete(message.id); message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result); }
    } else for (const listener of listeners.get(message.method) || []) listener(message.params, message.sessionId);
  }
});
const on = (event, listener) => { listeners.set(event, [...(listeners.get(event) || []), listener]); };
const localFetch = createLocalFetch(createRequestListener({ env: {}, allow: () => true }));
const errors = [];
const missing = [];
let delivery = 'failure';
const submissions = [];
let session;
let checks = 0;
const evaluate = async expression => {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, session);
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ': ' + result.exceptionDetails.exception?.description);
  return result.result.value;
};
const waitFor = async expression => {
  const start = Date.now();
  while (Date.now() - start < 10_000) { if (await evaluate(expression)) return; await delay(50); }
  throw new Error('Page condition timed out: ' + expression);
};
const navigate = async route => {
  await send('Page.navigate', { url: 'http://kelo.test' + route }, session);
  await waitFor(`document.readyState === 'complete' && location.pathname === ${JSON.stringify(route.split('?')[0])}`);
  await delay(150);
};
try {
  await send('Browser.getVersion');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId: session } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await send('Page.enable', {}, session);
  await send('Runtime.enable', {}, session);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, session);
  on('Runtime.exceptionThrown', params => errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text));
  on('Fetch.requestPaused', async ({ requestId, request }) => {
    try {
      const url = new URL(request.url);
      if (url.origin !== 'http://kelo.test') {
        await send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }, session); return;
      }
      let response;
      if (url.pathname === '/api/lead' && request.method === 'POST') {
        submissions.push(JSON.parse(request.postData));
        response = Response.json(delivery === 'success' ? { ok: true, id: 'browser-test' } : { ok: false, error: 'Test delivery unavailable.' }, { status: delivery === 'success' ? 200 : 503 });
      } else response = await localFetch(request.url, { method: request.method, headers: request.headers, body: request.postData });
      if (response.status === 404) missing.push(url.pathname);
      await send('Fetch.fulfillRequest', { requestId, responseCode: response.status, responseHeaders: [...response.headers].map(([name, value]) => ({ name, value })), body: Buffer.from(await response.arrayBuffer()).toString('base64') }, session);
    } catch (error) { errors.push(error.stack); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }, session).catch(() => {}); }
  });
  // Every request is fulfilled in process. No public site, spreadsheet or TCP connection is used.
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, session);
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 }, session);
    for (const route of ['/', '/contact/', '/services/', '/front-desk/', '/x-talk/', '/defence/', '/quiz/']) {
      await navigate(route);
      assert.ok(await evaluate('!!document.querySelector("main")'), route + ' has a main landmark');
      assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 2'), false, route + ' horizontal overflow at ' + width);
      if (route === '/') {
        assert.equal(await evaluate(`document.querySelectorAll('#quiz [data-intro]').length`), 7, 'All homepage pain points are present');
        assert.equal(await evaluate(`document.querySelector('.hero-actions .btn-primary')?.getAttribute('href')`), '#quiz', 'The primary hero action targets the embedded scorecard');
      }
      if (route === '/quiz/') assert.equal(await evaluate(`document.querySelector('.q-title')?.textContent.includes('{biz}')`), false, 'The business label is interpolated');
      checks++;
    }
  }
  await navigate('/');
  await evaluate(`document.querySelector('#nav-toggle').click()`);
  assert.equal(await evaluate(`document.querySelector('#nav-toggle').getAttribute('aria-expanded')`), 'true');
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  assert.equal(await evaluate(`document.querySelector('#nav-toggle').getAttribute('aria-expanded')`), 'false');
  assert.equal(await evaluate(`(() => { const choice = document.querySelector('[data-intro="0"]'); choice.click(); return choice.getAttribute('aria-pressed'); })()`), 'true', 'The selected pain point is exposed to assistive technology');
  await waitFor(`!!document.querySelector('#q-setup')`);
  assert.equal(await evaluate(`document.body.classList.contains('q-fs')`), true);
  checks++;
  await navigate('/contact/');
  await evaluate(`document.querySelector('#lead-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`);
  assert.equal(submissions.length, 0);
  await evaluate(`document.querySelector('#f-name').value = 'Test Person'; document.querySelector('#f-email').value = 'test@example.invalid'; document.querySelector('#f-slow').value = 'Headless test enquiry'; document.querySelector('#lead-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`);
  await waitFor(`document.querySelector('.enquiry-status')?.textContent.includes('Test delivery unavailable')`);
  assert.equal(await evaluate(`document.querySelector('#lead-form').style.display`), '');
  delivery = 'success';
  await evaluate(`document.querySelector('#lead-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`);
  await waitFor(`document.querySelector('#form-success').classList.contains('on')`);
  assert.equal(submissions.length, 2);
  assert.equal(submissions[1].lead.email, 'test@example.invalid');
  assert.equal(submissions[0].lead_uid, submissions[1].lead_uid, 'Retry retains its original identity');
  assert.ok(await evaluate(`document.querySelector('[data-receipt]').textContent.includes('browser-test')`));
  checks++;
  await evaluate(`localStorage.removeItem('kelo_quiz_v2_business')`);
  await navigate('/quiz/?industry=HVAC&pain=0');
  await waitFor(`document.querySelectorAll('[data-intro]').length === 7`);
  assert.equal(await evaluate(`!!document.querySelector('#q-setup')`), false, 'Ad parameters leave the first question unanswered');
  await evaluate(`document.querySelector('[data-intro="0"]').click()`);
  await waitFor(`!!document.querySelector('#q-setup')`);
  assert.equal(await evaluate(`document.querySelector('[name="industry"]').value`), 'HVAC');
  await evaluate(`document.querySelector('#q-setup [name="name"]').value = 'Tester'; document.querySelector('#q-setup').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`);
  await waitFor(`!!document.querySelector('[data-opt]')`);
  assert.ok((await evaluate(`document.querySelector('.q-title').textContent`)).includes('leads are worth chasing'), 'Lead quality comes first on the leads path');
  await evaluate(`document.querySelector('[data-opt="0"]').click()`);
  await delay(800);
  await navigate('/quiz/');
  assert.ok(await evaluate(`JSON.parse(localStorage.getItem('kelo_quiz_v2_business')).answers[1] !== undefined`));
  checks++;
  for (let step = 0; step < 25; step++) {
    if (await evaluate(`!!document.querySelector('#q-contact')`)) break;
    const title = await evaluate(`document.querySelector('.q-title')?.textContent`);
    await evaluate(`document.querySelector('[data-opt="0"], [data-profile="0"]')?.click()`);
    await waitFor(`document.querySelector('.q-title')?.textContent !== ${JSON.stringify(title)}`);
  }
  await waitFor(`!!document.querySelector('#q-contact')`);
  await evaluate(`const f = document.querySelector('#q-contact'); for (const [name, value] of Object.entries({ name: 'Example', website: 'example.invalid', email: 'invalid@', phone: '123456789' })) f.querySelector('[name="'+name+'"]').value = value; f.requestSubmit();`);
  assert.ok(await evaluate(`document.querySelector('#q-contact [name="email"]').classList.contains('bad')`));
  await evaluate(`document.querySelector('#q-contact [name="email"]').value = 'test@example.invalid'; document.querySelector('#q-contact').requestSubmit();`);
  await waitFor(`document.querySelector('[data-delivery-status]')?.textContent.includes('browser-test')`);
  assert.equal(await evaluate(`document.querySelector('[data-score]').textContent`), '100');
  assert.ok(await evaluate(`!!document.querySelector('[data-download-score]')`));
  await evaluate(`document.querySelector('[data-restart]').click()`);
  await waitFor(`!!document.querySelector('[data-intro]')`);
  checks++;
  await navigate('/front-desk/');
  for (const text of ['Fence quote', 'Example city', 'Wood, 50 feet', 'Next month', 'Example, 123456789']) {
    await evaluate(`document.querySelector('#chat-input').value = ${JSON.stringify(text)}; document.querySelector('#chat-form').requestSubmit();`);
  }
  await evaluate(`document.querySelector('#fail-toggle').checked = true; document.querySelector('#chat-input').value = 'Demo Tuesday at 10:00'; document.querySelector('#chat-form').requestSubmit();`);
  assert.ok(await evaluate(`document.querySelector('#rec-status').textContent.includes('Demo calendar failure')`));
  await evaluate(`document.querySelector('#fail-toggle').checked = false; document.querySelector('#chat-input').value = 'Retry demo booking'; document.querySelector('#chat-form').requestSubmit();`);
  assert.ok(await evaluate(`document.querySelector('#rec-status').textContent.includes('Demo booking confirmed')`));
  await evaluate(`document.querySelector('#demo-reset').click()`);
  assert.equal(await evaluate(`document.querySelector('[data-rec="progress"]').textContent`), '0 / 5');
  checks++;
  assert.deepEqual(missing, [], 'missing local assets');
  assert.deepEqual(errors, [], 'uncaught browser errors');
  console.log(`PASS: ${checks} headless checks: desktop/mobile pages, menu, enquiry validation/retry/receipt, full business scorecard/resume/restart, and demo booking failure/recovery/reset. All delivery mocked; no TCP or real enquiries.`);
} finally {
  if (browser.pid && browser.exitCode === null) {
    const exited = once(browser, 'exit');
    await send('Browser.close').catch(() => {});
    await Promise.race([exited, delay(3_000)]);
    if (browser.exitCode === null) browser.kill();
  }
  for (const task of pending.values()) { clearTimeout(task.timer); task.reject(new Error('Browser closed')); }
  pending.clear();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
