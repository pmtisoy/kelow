import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const window = {};
vm.runInNewContext(await readFile(new URL('../assets/js/scorecard-core.js', import.meta.url), 'utf8'), { window });
const questions = [{ a: [['Option A', 'leads'], ['Option B', null]] }, { a: [['Healthy', null], ['Problem', 'leads']] }];
const profiles = [{ k: 'size', a: [['Small', 'small'], ['Large', 'large']] }];
const fresh = () => ({ id: 'new', startedAt: 0, stage: 'intro', step: 0, profileStep: 0, answers: {}, profile: {}, person: { name: '', business: '', industry: '', industryKey: 'generic' }, contact: {}, email: '', completed: false });
const saved = () => ({ id: 'existing', updatedAt: 1000, stage: 'result', answers: { 0: 0, 1: 0 }, profile: { size: 'small' }, completed: true, person: { name: 'Test' }, email: 'test@example.invalid', deliveryId: 'saved-id', leadSent: true });
test('valid scorecard progress and confirmed receipts survive a reload', () => {
  const state = window.keloRestoreScorecard(saved(), fresh, questions, profiles, 2000);
  assert.equal(state.stage, 'result'); assert.equal(state.person.name, 'Test'); assert.equal(state.id, 'existing');
  assert.equal(state.leadSent, true); assert.equal(state.deliveryId, 'saved-id');
});
test('expired, future and malformed progress starts a fresh scorecard', () => {
  for (const value of [null, [], { ...saved(), updatedAt: 3000 }, { ...saved(), updatedAt: -86400000 }]) {
    assert.equal(window.keloRestoreScorecard(value, fresh, questions, profiles, 2000).stage, 'intro');
  }
});
test('damaged answers recover at the missing question instead of crashing results', () => {
  const value = saved(); value.answers[1] = 99; value.person.name = {}; value.contact = { phone: ['bad'] };
  const state = window.keloRestoreScorecard(value, fresh, questions, profiles, 2000);
  assert.equal(state.stage, 'question'); assert.equal(state.step, 1); assert.equal(state.completed, false);
  assert.equal(state.leadSent, false); assert.equal(state.person.name, ''); assert.equal(state.contact.phone, '');
});
test('invalid profile options recover at the profile stage', () => {
  const value = saved(); value.profile.size = 'unknown';
  const state = window.keloRestoreScorecard(value, fresh, questions, profiles, 2000);
  assert.equal(state.stage, 'profile'); assert.equal(state.profileStep, 0); assert.equal(state.completed, false);
});

// Use the production question datasets, without booting or mocking the visual quiz.
const quizSource = await readFile(new URL('../assets/js/quiz.js', import.meta.url), 'utf8');
const businessPainSource = await readFile(new URL('../assets/js/business-pains.js', import.meta.url), 'utf8');
function dataset(mode) {
  const scope = { window: { matchMedia: () => ({ matches: true }) }, document: { getElementById: () => ({ dataset: { quiz: mode } }) } };
  vm.runInNewContext(businessPainSource, scope);
  const prefix = quizSource.slice(0, quizSource.indexOf('  const pad2 ='));
  vm.runInNewContext(prefix + '\nwindow.dataset = { Q, AREAS, RESULTS };\n})();', scope);
  return scope.window.dataset;
}
for (const mode of ['business', 'defence']) {
  test(mode + ' scorecard produces 100 for healthy answers and 0 for problem answers', () => {
    const { Q, AREAS, RESULTS } = dataset(mode);
    for (const healthy of [true, false]) {
      const answers = {};
      Q.forEach((question, index) => {
        answers[index] = index === 0 ? 0 : question.a.findIndex(option => healthy ? !option[1] : !!option[1]);
        assert.ok(answers[index] >= 0, 'Every diagnostic question has healthy and problem answers');
      });
      const result = window.keloComputeScorecard({ questions: Q, answers, areas: AREAS, results: RESULTS, mode });
      assert.equal(result.score, healthy ? 100 : 0);
      assert.equal(result.perfect, healthy);
      assert.ok(RESULTS[result.top], 'Recommendation exists');
      assert.ok(result.areas.every(area => area.pct >= 0 && area.pct <= 100));
      const altered = { ...answers, 0: Q[0].a.length - 1 };
      assert.equal(window.keloComputeScorecard({ questions: Q, answers: altered, areas: AREAS, results: RESULTS, mode }).score, result.score, 'Declared pain does not change diagnostic score');
    }
  });
}
