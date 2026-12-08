import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { onRequest } from '../functions/api/lead.js';
import { onRequest as legacy } from '../functions/score/api/lead.js';

test('both platform builds keep private files out and emit only their own routing files', async () => {
  for (const cloudflare of [true, false]) {
    const result = spawnSync(process.execPath, ['scripts/build.mjs', ...(cloudflare ? ['--cloudflare'] : [])], { cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    const names = await readdir(new URL('../dist/', import.meta.url));
    for (const name of ['api', 'integrations', 'server.mjs', 'vercel.json', 'package.json', 'node_modules', 'lib', 'functions', 'scripts', 'tests', '.env', '.git']) assert.equal(names.includes(name), false, name);
    assert.ok(names.includes('index.html'));
    for (const name of ['_routes.json', '_redirects', '_headers']) assert.equal(names.includes(name), cloudflare, name);
    if (cloudflare) {
      const routes = JSON.parse(await readFile(new URL('../dist/_routes.json', import.meta.url), 'utf8'));
      assert.deepEqual(routes.include, ['/api/lead', '/score/api/lead']);
    }
  }
});
test('Pages and legacy adapters share the handler and fail honestly without secrets', async () => {
  assert.equal(onRequest, legacy);
  const response = await onRequest({ env: {}, request: new Request('https://kelo.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
    body: JSON.stringify({ lead_uid: 'test_enquiry', event: 'complete', lead: { email: 'test@example.invalid' } })
  }) });
  assert.equal(response.status, 503); assert.equal((await response.json()).ok, false);
});
