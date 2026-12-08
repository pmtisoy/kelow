# Kelo AI

Static marketing pages and a small enquiry proxy. No runtime npm dependencies.

This working copy was continued from `../../new-chat/kelo-ai` on December 8, 2026. The original folder was read only in this session and was not modified. Continue development in this folder.

## Run and test

Use a supported Node.js LTS release, version 22 or later.

```sh
npm start
npm run check
npm test
npm run test:load
npm run test:browser
npm run build
```

The local server defaults to `http://127.0.0.1:4173`. Tests do not need npm packages, Google access or a visible browser. `test:browser` needs a locally installed Chrome/Edge/Chromium executable; use `CHROME_PATH` if it is elsewhere. It launches a separate headless profile, uses private DevTools pipes, intercepts all network requests and fulfils them using the actual local request handler. It never attaches to your open browser or sends real enquiries. On systems that restrict child browser processes, it fails visibly rather than falling back to your screen.

`npm test` exercises the actual HTTP request listener through in-memory readable/writable streams, plus API validation, mocked upstream failures, public-file boundaries, build isolation and browser-side enquiry logic. It does not open a TCP port. `test:load` measures the same handler/stream path with 40 workers and a mocked enquiry burst. This is a local stress check, not a production capacity estimate.

## Deployment

Cloudflare Pages is the intended deployment target, based on the existing deploy script:

1. Run `npm run build`; set Pages build output to `dist` and build command to `npm run build`.
2. Keep `functions/` at the repository root. Its two routes share `lib/enquiry.mjs`. The generated `dist/_routes.json` invokes Functions only for `/api/lead` and `/score/api/lead`; other requests stay static.
3. Set `SHEETS_WEB_APP_URL` and `SHEETS_SHARED_SECRET` as server-side deployment secrets. The URL must be `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`. The Apps Script receiver must verify the shared secret, safely write the enquiry, and respond with JSON `{ "ok": true, "id": "saved-record-id" }` only after storage succeeds. That receiver is not included in the supplied source.
4. Keep the existing spreadsheet as the low-volume enquiry destination. Do not put Google credentials in public JavaScript. If an existing Worker owns `/score/*`, the frontend uses the canonical `/api/lead` route; verify any legacy consumers separately.
5. Enforce a distributed IP/request limit at the edge for both enquiry routes. The built-in limiter is 10 attempts per minute per client, capped at 10,000 active client entries, but its state is local to a process/isolate. Cloudflare supplies the trusted client address; Node deliberately ignores untrusted `X-Forwarded-For`.
6. Test the actual Pages deployment, secrets, Apps Script permissions and delivery with controlled test data before launch. Wrangler bundling and real spreadsheet delivery have not been verified in this session.

For Node hosting, set `HOST=0.0.0.0` in a hosting container, provide secrets through the environment, and serve behind a CDN/reverse proxy with distributed request limits. For local environment files, Node supports `node --env-file=.env server.mjs`; `npm start` otherwise uses the process environment. `/healthz` is a liveness check; it does not verify spreadsheet availability.

The deploy script builds from an explicit list of public files. It does not upload tests, local scripts, environment files, source modules, npm dependencies or Git metadata as website files. No deployment was performed during this work.

## Scaling boundaries

Pages/assets can be delivered independently by a CDN. The Node alternative streams files rather than loading whole assets into memory per request, and supports ETags/304 responses and HEAD. The API limits input to 60,000 bytes, validates contact fields, restricts upstream URLs, limits upstream responses to 16 KiB, and waits at most 12 seconds for Google. Each process/isolate allows eight simultaneous Google requests and rejects excess demand with a retry hint instead of building an unbounded queue.

Google Sheets remains the throughput and reliability bottleneck. Eight calls per isolate is not a global cap across multiple instances. The application does not guarantee exactly-once delivery: a timeout can happen after Google has saved a record. The receiver should deduplicate by `(lead_uid, event)` using durable storage and protect spreadsheet cells against formula interpretation. Do not add automatic retries until durable deduplication is implemented. The current quiz can resend an unconfirmed result when restored, so duplicate protection is required before production use.

When enquiry traffic outgrows the spreadsheet, keep the frontend/API contract and replace the upstream adapter with a durable queue and database. Persist first, return a confirmed receipt, then synchronize to Sheets asynchronously. Add cross-instance rate limiting, durable idempotency, delivery metrics and alerting at that point. Raising local concurrency is not sufficient to increase Sheets capacity.

## Verification on December 8, 2026

- 18 automated tests passed; all JavaScript parsed and 246 local HTML references resolved.
- 1,000 in-process static requests at 40 concurrent workers: zero failures; one local run took 493 ms, with 28.79 ms p95 latency. These timings exclude sockets, TLS, CDN and external services.
- A simultaneous burst of 100 mocked enquiries admitted eight, rejected 92 as busy, and never exceeded eight upstream calls.
- npm downloads failed because registry DNS was unavailable. Local TCP connections were denied. Tests were adapted to run in process rather than claiming HTTP network coverage.
- Headless Chrome terminated at startup because its crash server could not launch under this environment. Desktop/mobile visual layout and full browser journeys remain unverified; the headless suite is provided for a browser-capable environment.
- Production Sheets delivery, distributed limits and deployment bundling remain unverified. No real enquiry was sent.
