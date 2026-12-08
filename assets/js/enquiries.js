(() => {
  'use strict';
  window.keloSubmitEnquiry = async (payload) => {
    if (new URLSearchParams(location.search).has('kelo_preview')) {
      throw new Error('Preview mode: your enquiry has not been sent.');
    }
    const endpoint = window.KELO_CONFIG?.enquiryEndpoint;
    if (!endpoint) throw new Error('Online enquiries are not connected yet. Please contact us by phone or email.');
    const response = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(15000)
    });
    let data;
    try { data = await response.json(); } catch { throw new Error('We could not confirm delivery. Please try again.'); }
    if (!response.ok || data.ok !== true) throw new Error(data.error || 'Your enquiry was not sent. Please try again.');
    return data;
  };
})();
