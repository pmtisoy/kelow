import { createEnquiryHandler } from '../../lib/enquiry.mjs';
let handler;
export function onRequest({ request, env }) {
  handler ??= createEnquiryHandler({ env });
  return handler(request, request.headers.get('CF-Connecting-IP') || 'unknown');
}
