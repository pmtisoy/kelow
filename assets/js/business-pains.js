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
})();
