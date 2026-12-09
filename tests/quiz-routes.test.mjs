import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const window = { matchMedia: () => ({ matches:true }) };
for (const file of ['business-pains.js', 'scorecard-core.js']) vm.runInNewContext(await readFile(new URL('../assets/js/' + file, import.meta.url), 'utf8'), { window });
const source = await readFile(new URL('../assets/js/quiz.js', import.meta.url), 'utf8');
const scope = { window, document: { getElementById: () => ({ dataset: {} }) } };
vm.runInNewContext(source.slice(0, source.indexOf('  const pad2 =')) + '\nwindow.dataset = { Q, AREAS, RESULTS };\n})();', scope);
const { Q, AREAS, RESULTS } = window.dataset;
const route = key => window.keloBuildBusinessRoute(Q, AREAS, key);
const score = (r, answers) => window.keloComputeScorecard({ questions: r.questions, areas: r.areas, answers, results: RESULTS, mode: 'business' });
const canonical = Array.from(Q, (_, index) => 'q' + (index + 1));

test('seven distinct manual routes cover every diagnostic exactly once and start with the selected problem', () => {
  const starts = { leads:'q9', response:'q2', followup:'q3', quoting:'q4', admin:'q6', cash:'q10', unsure:'q2' };
  const orders = new Set();
  for (const pain of window.KELO_BUSINESS_PAINS) {
    const r = route(pain.key);
    assert.equal(r.questionOrder[0], 'q1');
    assert.equal(r.questionOrder[1], starts[pain.key]);
    assert.deepEqual(Array.from(r.questionOrder).sort(), canonical.slice().sort());
    assert.equal(new Set(r.questionOrder).size, Q.length);
    assert.ok(r.introduction.length > 20);
    orders.add(r.questionOrder.join(','));
    const covered = new Set(r.areas.flatMap(area => Array.from(area.qs)));
    assert.deepEqual([...covered].sort((a,b)=>a-b), Array.from({length:14},(_,index)=>index+1));
  }
  assert.equal(orders.size, 7);
});

test('route order cannot change total score, area scores or tied recommendations for identical answers', () => {
  const baselineAnswers = Object.fromEntries(Q.map((q,index)=>[index, index===0 ? 0 : (index%3===0 ? 0 : 1)]));
  const baseline = score(route('unsure'), baselineAnswers);
  for (const pain of window.KELO_BUSINESS_PAINS) {
    const r = route(pain.key);
    const migrated = window.keloReorderBusinessState({ answers:baselineAnswers }, r.questionOrder);
    const result = score(r, migrated.answers);
    assert.equal(result.score, baseline.score);
    assert.equal(result.top, baseline.top);
    assert.equal(JSON.stringify(result.areas), JSON.stringify(baseline.areas));
    assert.equal(JSON.stringify(result.counts), JSON.stringify(baseline.counts));
  }
});

test('legacy progress, reload and changing paths retain answers by question identity', () => {
  const original = { stage:'question', step:4, answers:{0:3,1:2,2:1,3:3}, person:{name:'Test'}, deliveryId:'receipt' };
  const quoting = window.keloReorderBusinessState(original, route('quoting').questionOrder);
  assert.equal(quoting.answers[1], 3, 'Quote timing answer stays on quote timing');
  const cash = window.keloReorderBusinessState(quoting, route('cash').questionOrder);
  const restored = window.keloReorderBusinessState(cash, canonical);
  assert.equal(JSON.stringify(restored.answers), JSON.stringify(original.answers));
  assert.equal(restored.person.name, 'Test');
  assert.equal(restored.deliveryId, 'receipt');
  assert.equal(cash.step, 1, 'Resume at the first unanswered question on the new path');
  assert.throws(()=>window.keloReorderBusinessState({...original, questionOrder:['q1','q1']}, canonical), /Invalid saved/);
});

test('a fresh route leaves the opening choice unanswered, including an unknown campaign category', () => {
  for (const key of [undefined, 'unknown-campaign']) {
    const r = route(key);
    const state = window.keloReorderBusinessState({ stage:'intro', answers:{} }, r.questionOrder);
    assert.equal(r.key, 'unsure');
    assert.equal(state.stage, 'intro');
    assert.equal(state.answers[0], undefined);
  }
});

test('production startup migrates legacy progress and reloads a routed quiz without moving answers to different questions', () => {
  const boot = saved => {
    const scope = {
      window, document: { getElementById: () => ({ dataset:{} }) },
      localStorage: { getItem: () => saved ? JSON.stringify(saved) : null }
    };
    vm.runInNewContext(source.slice(0, source.indexOf('  const incoming =')) + '\nwindow.booted = { S, Q, AREAS };\n})();', scope);
    return window.booted;
  };
  const fresh = boot(null);
  assert.equal(fresh.S.answers[0], undefined);
  assert.equal(fresh.S.stage, 'intro');
  const legacy = { updatedAt:Date.now(), stage:'question', step:4, answers:{0:0,1:2,2:1,3:3} };
  const migrated = boot(legacy);
  assert.equal(migrated.Q[1].id, 'q9');
  assert.equal(migrated.S.answers[migrated.Q.findIndex(q=>q.id==='q2')], 2);
  migrated.S.answers[1] = 3;
  const reloaded = boot(migrated.S);
  assert.equal(reloaded.Q[1].id, 'q9');
  assert.equal(reloaded.S.answers[1], 3);
  assert.equal(reloaded.S.answers[reloaded.Q.findIndex(q=>q.id==='q2')], 2);
  assert.equal(reloaded.S.step, 4, 'Continue at post-job follow-up after lead quality, response and follow-up');
});
