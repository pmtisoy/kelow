(() => {
  'use strict';
  const active = new Map();
  window.keloSubmitEnquiry = async (payload) => {
    if (new URLSearchParams(location.search).has('kelo_preview')) {
      throw new Error('Preview mode: your enquiry has not been sent.');
    }
    const endpoint = window.KELO_CONFIG?.enquiryEndpoint;
    if (!endpoint) throw new Error('Online enquiries are not connected yet. Please contact us by phone or email.');
    const body = JSON.stringify(payload);
    if (active.has(body)) return active.get(body);
    const task = (async () => {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body, signal: AbortSignal.timeout(15000)
      });
      let data;
      try { data = await response.json(); } catch { throw new Error('We could not confirm delivery. Please try again.'); }
      if (!response.ok || data?.ok !== true || typeof data.id !== 'string' || !data.id) {
        const error = new Error(data?.error || 'We could not confirm delivery. Please try again.');
        error.status = response.status;
        throw error;
      }
      return data;
    })();
    active.set(body, task);
    try { return await task; } finally { active.delete(body); }
  };
})();
