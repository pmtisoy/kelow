/* Restore browser progress defensively; stale or damaged state must not break the scorecard. */
(() => {
  'use strict';
  window.keloRestoreScorecard = (saved, fresh, questions, profiles, now = Date.now()) => {
    const state = fresh();
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !Number.isFinite(saved.updatedAt) || now - saved.updatedAt < 0 || now - saved.updatedAt >= 86400000) return state;
    const text = (value, max = 300) => typeof value === 'string' ? value.slice(0, max) : '';
    if (typeof saved.id === 'string' && /^[A-Za-z0-9_-]{1,120}$/.test(saved.id)) state.id = saved.id;
    for (const key of ['startedAt', 'step', 'profileStep', 'streak', 'maxStreak', 'xpTotal', 'xpRecent']) {
      if (Number.isFinite(saved[key]) && saved[key] >= 0) state[key] = Math.floor(saved[key]);
    }
    state.updatedAt = saved.updatedAt;
    state.stage = ['intro', 'who', 'question', 'profile', 'email', 'result'].includes(saved.stage) ? saved.stage : 'intro';
    questions.forEach((question, index) => {
      const answer = saved.answers?.[index];
      if (Number.isInteger(answer) && answer >= 0 && answer < question.a.length) state.answers[index] = answer;
    });
    profiles.forEach(item => {
      const value = saved.profile?.[item.k];
      if (item.a.some(option => option[1] === value)) state.profile[item.k] = value;
    });
    for (const key of ['name', 'business', 'industry', 'industryKey']) state.person[key] = text(saved.person?.[key], key === 'name' ? 200 : 300) || state.person[key];
    for (const key of ['name', 'website', 'email', 'phone', 'company', 'project']) state.contact[key] = text(saved.contact?.[key], key === 'phone' ? 80 : 300);
    state.email = text(saved.email, 254);
    state.step = Math.min(state.step, questions.length - 1);
    state.profileStep = Math.min(state.profileStep, Math.max(0, profiles.length - 1));
    state.completed = saved.completed === true;
    state.exitShown = saved.exitShown === true;
    state.deliveryId = text(saved.deliveryId, 200);
    state.leadSent = saved.leadSent === true && !!state.deliveryId;
    const missingQuestion = questions.findIndex((_, index) => state.answers[index] === undefined);
    const missingProfile = profiles.findIndex(item => state.profile[item.k] === undefined);
    if (state.stage === 'question' && missingQuestion >= 0) state.step = Math.min(state.step, missingQuestion);
    if (state.stage === 'profile' && missingProfile >= 0) state.profileStep = Math.min(state.profileStep, missingProfile);
    if (['profile', 'email', 'result'].includes(state.stage) && missingQuestion >= 0) {
      state.stage = 'question'; state.step = missingQuestion; state.completed = false; state.leadSent = false;
    } else if (['email', 'result'].includes(state.stage) && missingProfile >= 0) {
      state.stage = 'profile'; state.profileStep = missingProfile; state.completed = false; state.leadSent = false;
    }
    if (state.stage === 'result' && !state.completed) state.stage = 'email';
    return state;
  };
  window.keloComputeScorecard = ({ questions: Q, answers, areas: AREAS, results: RESULTS, mode: MODE, fill = text => String(text) }) => {
    const counts = {};
    let healthy = 0, answered = 0;
    let declared = null, declaredLabel = "";

    // Stable canonical order also keeps tied recommendations independent of route order.
    Q.map((item, i) => ({ item, i })).sort((a, b) => (a.item.canonicalIndex ?? a.i) - (b.item.canonicalIndex ?? b.i)).forEach(({ item, i }) => {
      const pick = answers[i];
      if (pick === undefined) return;

      // question 1 is the declared pain point, not a diagnostic
      if (i === 0) {
        declared = item.a[pick][1];
        declaredLabel = fill(item.a[pick][0]);
        return;
      }

      answered++;
      const cat = item.a[pick][1];
      if (!cat) { healthy++; return; }
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const total = answered || 1;
    const score = Math.round((healthy / total) * 100);

    let top = MODE === "defence" ? "requirements" : "systems", best = -1;
    Object.keys(counts).forEach((k) => { if (counts[k] > best) { best = counts[k]; top = k; } });

    const areas = AREAS.map((a) => {
      const picks = a.qs.filter((i) => answers[i] !== undefined);
      const good = picks.filter((i) => !Q[i].a[answers[i]][1]).length;
      const pct = picks.length ? Math.round((good / picks.length) * 100) : 0;
      return { key: a.key, label: a.label, pct };
    });

    // nothing is broken: surface the weakest area as the next opportunity
    const perfect = best <= 0;
    if (perfect) {
      const weakest = areas.slice().sort((a, b) => a.pct - b.pct)[0];
      if (weakest && RESULTS[weakest.key]) top = weakest.key;
    }

    return { score, top, counts, areas, declared, declaredLabel, perfect };
  };
})();
