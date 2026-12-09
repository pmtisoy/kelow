/* One source for the homepage's first answer and the full business scorecard. */
(() => {
  'use strict';
  const pains = [
    { key: 'leads', label: 'Not enough qualified leads', title: 'Lead generation' },
    { key: 'response', label: 'Missed calls or slow replies', title: 'Front desk & speed to lead' },
    { key: 'followup', label: 'Follow-up falls through', title: 'Follow-up & CRM' },
    { key: 'quoting', label: 'Quoting takes too long', title: 'Estimates & quotes' },
    { key: 'admin', label: 'Drowning in admin', title: 'Numbers & operations' },
    { key: 'cash', label: 'Slow payers / cash flow', title: 'Invoicing & payments' },
    { key: 'unsure', label: "I'm not sure — show me", title: 'Find my biggest gap' }
  ].map(Object.freeze);
  window.KELO_BUSINESS_PAINS = Object.freeze(pains);
  window.keloBusinessPain = value => {
    const legacy = { '0': 'leads', '1': 'response', '2': 'admin' };
    const key = Object.hasOwn(legacy, value) ? legacy[value] : value;
    return pains.find(pain => pain.key === key) || null;
  };
  // Canonical question indexes, independent of their displayed position.
  // Keep every diagnostic so routes change the conversation, not its scoring coverage.
  const routes = {
    leads: [8, 1, 2, 7, 3, 9, 10, 6, 4, 5, 13, 11, 12, 14],
    response: [1, 4, 2, 13, 5, 8, 3, 9, 7, 6, 10, 11, 12, 14],
    followup: [2, 3, 8, 7, 1, 9, 4, 5, 13, 6, 10, 11, 12, 14],
    quoting: [3, 13, 10, 2, 5, 9, 1, 8, 4, 6, 7, 11, 12, 14],
    admin: [5, 13, 4, 14, 6, 10, 9, 1, 2, 3, 8, 7, 11, 12],
    cash: [9, 10, 3, 6, 2, 1, 8, 4, 5, 13, 7, 11, 12, 14],
    unsure: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
  };
  const introductions = {
    leads: "We'll start with lead quality, response speed, follow-up and repeat business, then check the rest of the operation.",
    response: "We'll start with response speed, scheduling, follow-up and manual handoffs, then check the wider business.",
    followup: "We'll start with quiet leads, quote timing, lead tracking and customer follow-up, then check the wider business.",
    quoting: "We'll start with quote timing, paperwork, job margins and follow-up, then check the wider business.",
    admin: "We'll start with admin time, paperwork, scheduling and dependence on key people, then check the wider business.",
    cash: "We'll start with invoicing, job margins, quote timing and financial visibility, then check the wider business.",
    unsure: "We'll check the business from first enquiry through delivery, payment and continuity to find the strongest signal."
  };
  window.keloBuildBusinessRoute = (questions, areas, painKey = 'unsure') => {
    const key = Object.hasOwn(routes, painKey) ? painKey : 'unsure';
    const order = [0, ...routes[key]];
    if (questions.length !== order.length || new Set(order).size !== questions.length) throw new Error('Business route does not cover the question bank.');
    return {
      key, introduction: introductions[key],
      questionOrder: order.map(index => 'q' + (index + 1)),
      questions: order.map(index => ({ ...questions[index], id: 'q' + (index + 1), canonicalIndex: index })),
      areas: areas.map(area => ({ ...area, qs: area.qs.map(index => order.indexOf(index)) }))
    };
  };
  window.keloReorderBusinessState = (state, questionOrder) => {
    if (!state || typeof state !== 'object') return state;
    const canonical = questionOrder.map((_, index) => 'q' + (index + 1));
    const previous = state.questionOrder === undefined ? canonical : state.questionOrder;
    if (!Array.isArray(previous) || previous.length !== canonical.length || previous[0] !== 'q1' || new Set(previous).size !== canonical.length || previous.some(id => !canonical.includes(id))) throw new Error('Invalid saved business question order.');
    const answers = {};
    previous.forEach((id, index) => {
      if (state.answers?.[index] !== undefined) answers[questionOrder.indexOf(id)] = state.answers[index];
    });
    const next = { ...state, answers, questionOrder: [...questionOrder] };
    if (state.stage === 'question') {
      const missing = questionOrder.findIndex((_, index) => answers[index] === undefined);
      next.step = missing < 0 ? questionOrder.length - 1 : missing;
    }
    return next;
  };
})();
