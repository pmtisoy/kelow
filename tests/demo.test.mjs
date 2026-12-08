import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const window = {};
vm.runInNewContext(await readFile(new URL('../assets/js/demo-core.js', import.meta.url), 'utf8'), { window });
const qualify = model => { for (const text of ['Fence quote', 'Example city', 'Wood, 50 feet', 'Next month', 'Example, 123456789']) model.send(text); };
test('front desk demo completes five fields before offering only demo slots', () => {
  const model = window.keloCreateFrontDeskDemo(); qualify(model);
  assert.equal(model.snapshot().stage, 'slot'); assert.equal(Object.keys(model.snapshot().fields).length, 5);
  assert.equal(model.send('An invented time').state.stage, 'slot');
  const result = model.send('Demo Tuesday at 10:00'); assert.equal(result.state.outcome, 'Demo booking confirmed'); assert.match(result.reply, /no real appointment/i);
});
test('calendar failure stays unconfirmed and can recover using the same chosen slot', () => {
  const model = window.keloCreateFrontDeskDemo(); qualify(model);
  assert.equal(model.send('Demo Tuesday at 10:00', true).state.stage, 'retry');
  assert.equal(model.send('Retry demo booking', true).state.stage, 'retry');
  assert.equal(model.send('Retry demo booking', false).state.outcome, 'Demo booking confirmed');
});
test('human escalation is explicitly simulated and reset clears every prior field', () => {
  const model = window.keloCreateFrontDeskDemo(); qualify(model);
  assert.equal(model.send('Ask a person (demo)').state.escalation, 'Human review - demo only');
  model.reset(); assert.equal(model.snapshot().stage, 'job'); assert.equal(Object.keys(model.snapshot().fields).length, 0);
  assert.equal(model.snapshot().events.length, 0);
});
