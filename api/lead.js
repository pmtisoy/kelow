import { createVercelHandler } from '../lib/vercel.mjs';

// One function serves the canonical endpoint and its legacy rewrite.
export default { fetch: createVercelHandler() };
