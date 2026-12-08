// Shared by local Node, Vercel and Cloudflare Pages. No credentials or user data are stored here.
export const MAX_BODY_BYTES = 60_000;
const json = (status, data, headers = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers }
});
const invalid = () => json(400, { ok: false, error: 'Invalid enquiry.' });

async function readLimited(stream, limit) {
  if (!stream) return '';
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new RangeError('Body too large');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// Process-local protection; global limits belong at the reverse proxy/edge.
export function createRateLimiter({ limit = 10, windowMs = 60_000, maxKeys = 10_000, now = Date.now } = {}) {
  const clients = new Map();
  return (key) => {
    const time = now();
    let entry = clients.get(key);
    if (!entry || entry.until <= time) {
      if (clients.size >= maxKeys) {
        for (const [ip, value] of clients) if (value.until <= time) clients.delete(ip);
        if (clients.size >= maxKeys && !clients.has(key)) return false;
      }
      entry = { count: 0, until: time + windowMs };
      clients.set(key, entry);
    }
    return ++entry.count <= limit;
  };
}

export function createEnquiryHandler({ env = {}, fetchImpl = fetch, allow = createRateLimiter(), maxConcurrent = 8, timeoutMs = 12_000 } = {}) {
  let inFlight = 0;
  return async (request, clientIp = 'unknown') => {
    if (request.method !== 'POST') return json(405, { ok: false, error: 'Use POST.' }, { Allow: 'POST' });
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return json(403, { ok: false, error: 'Invalid origin.' });
    if (!allow(clientIp)) return json(429, { ok: false, error: 'Too many enquiries. Please try again in a minute.' }, { 'Retry-After': '60' });
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415, { ok: false, error: 'Use application/json.' });
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return json(413, { ok: false, error: 'Your enquiry is too long.' });
    let body;
    try { body = JSON.parse(await readLimited(request.body, MAX_BODY_BYTES)); }
    catch (error) { return error instanceof RangeError ? json(413, { ok: false, error: 'Your enquiry is too long.' }) : invalid(); }
    if (!body || typeof body !== 'object' || Array.isArray(body) || body.website) return invalid();
    if (typeof body.lead_uid !== 'string' || !/^[A-Za-z0-9_-]{1,120}$/.test(body.lead_uid) || !['partial', 'complete'].includes(body.event)) return invalid();
    const lead = body.lead;
    if (!lead || typeof lead !== 'object' || Array.isArray(lead) || typeof lead.email !== 'string' ||
        lead.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())) {
      return json(400, { ok: false, error: 'Please enter a valid email address.' });
    }
    for (const [field, max] of Object.entries({ first_name: 200, phone: 80, company: 300, message: 10_000 })) {
      if (lead[field] !== undefined && (typeof lead[field] !== 'string' || lead[field].length > max)) return invalid();
    }
    const endpoint = env.SHEETS_WEB_APP_URL;
    const secret = env.SHEETS_SHARED_SECRET;
    if (!endpoint || !secret) return json(503, { ok: false, error: 'Online enquiries are not connected yet. Please email growth@ai-kelo.com or call 778-760-9650. Your message has not been sent.' });
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)) return json(503, { ok: false, error: 'Enquiry delivery is temporarily unavailable.' });
    if (inFlight >= maxConcurrent) return json(503, { ok: false, error: 'Enquiry delivery is busy. Please try again shortly.' }, { 'Retry-After': '5' });
    inFlight++;
    try {
      const upstream = await fetchImpl(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, lead: { ...lead, email: lead.email.trim() }, secret }), signal: AbortSignal.timeout(timeoutMs)
      });
      const result = JSON.parse(await readLimited(upstream.body, 16_384));
      if (result?.code === 'BUSY') return json(503, { ok: false, error: 'Enquiry delivery is busy. Please try again shortly.' }, { 'Retry-After': '5' });
      if (!upstream.ok || result?.ok !== true || typeof result.id !== 'string' || !result.id || result.id.length > 200) throw new Error('Unconfirmed delivery');
      return json(200, { ok: true, id: result.id });
    } catch { return json(502, { ok: false, error: 'We could not confirm delivery. Please try again.' }); }
    finally { inFlight--; }
  };
}
