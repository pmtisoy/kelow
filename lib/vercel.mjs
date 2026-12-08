import { createEnquiryHandler } from './enquiry.mjs';

export function createVercelHandler({ env = process.env, ...options } = {}) {
  const enquiry = createEnquiryHandler({ env, ...options });
  return request => {
    // Vercel overwrites these headers at its edge. Do not trust them in local Node hosting.
    const forwarded = env.VERCEL === '1'
      ? request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for')
      : null;
    const clientIp = forwarded?.split(',')[0].trim() || 'unknown';
    return enquiry(request, clientIp);
  };
}
