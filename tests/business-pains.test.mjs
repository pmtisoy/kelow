import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../assets/js/business-pains.js', import.meta.url), 'utf8');
const window = {};
vm.runInNewContext(source, { window });

test('all seven business pain points appear on the homepage without a preselected answer', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const choices = [...html.matchAll(/data-pain="([^"]+)" aria-pressed="([^"]+)"/g)];
  assert.equal(choices.length, 7);
  assert.deepEqual(choices.map(match => match[1]), Array.from(window.KELO_BUSINESS_PAINS, pain => pain.key));
  assert.ok(choices.every(match => match[2] === 'false'));
  for (const pain of window.KELO_BUSINESS_PAINS) assert.ok(html.includes(pain.label.replaceAll('&', '&amp;')), pain.label);
});
test('semantic choices and legacy homepage links resolve to the intended pain point', () => {
  for (const pain of window.KELO_BUSINESS_PAINS) assert.equal(window.keloBusinessPain(pain.key).label, pain.label);
  assert.equal(window.keloBusinessPain('0').key, 'leads');
  assert.equal(window.keloBusinessPain('1').key, 'response');
  assert.equal(window.keloBusinessPain('2').key, 'admin');
  assert.equal(window.keloBusinessPain('unsure').key, 'unsure');
  assert.equal(window.keloBusinessPain('unknown'), null);
});
