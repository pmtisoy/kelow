# Kelo AI

Static marketing pages and a small enquiry proxy. No runtime npm dependencies.

This working copy was continued from `../../new-chat/kelo-ai` on December 8, 2026. The original folder was read only in this session and was not modified. Continue development in this folder.

## Run and test

Use Node.js 22 LTS, matching the Vercel runtime pinned in `package.json`.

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

Vercel is the primary target. The repository is `pmtisoy/kelow`, and the public site is `https://kelow.vercel.app/`. Configure the project root as the directory containing `package.json`, `vercel.json`, `api/` and `lib/`.

| Setting | Value |
| --- | --- |
| Framework preset | Other (`framework: null`) |
| Node.js | 22.x |
| Build command | `npm run check && npm test && npm run build` |
| Output directory | `dist` |
| Canonical enquiry endpoint | `/api/lead` |
| Legacy enquiry endpoint | `/score/api/lead`, rewritten internally to `/api/lead` |
| Function duration | 20 seconds; Google fetch timeout is 12 seconds |

`vercel.json` contains these build settings, explicit public-page rewrites, legacy redirects and security/cache headers. Static pages/assets are served without invoking a function. `api/lead.js` exposes Vercel's native web-standard `fetch` handler, sharing validation/delivery logic with local Node. `lib/vercel.mjs` uses Vercel's trusted client IP headers only when running on Vercel. No persistent Node server process is needed in production.

Set `SHEETS_WEB_APP_URL` and `SHEETS_SHARED_SECRET` as Vercel server-side environment variables. The URL must be `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`. Configure Production and, if desired, Preview separately; redeploy after changing environment variables. The Apps Script receiver must verify the shared secret, safely write the enquiry, and respond with JSON `{ "ok": true, "id": "saved-record-id" }` only after storage succeeds. The receiver is included in `integrations/google-sheets/Code.gs`; follow `integrations/google-sheets/SETUP.md` to deploy it from the spreadsheet owner's account. Without the variables the API returns an honest 503, and the frontend keeps the form available.

The current HTML canonical URLs, sitemap and robots sitemap reference `https://kelo-ai.com`. Treat `kelow.vercel.app` as staging until the intended custom domain is attached; update those URLs if the final production domain changes.

Enforce distributed request/IP limits in Vercel's firewall for both enquiry paths before production traffic. The built-in limiter is 10 attempts per minute per client with at most 10,000 active entries, but its counters and eight-call concurrency cap are per instance. Do not assume they provide a global quota. Never put Google credentials in public JavaScript.

Before launch, verify the actual Vercel deployment, both API paths, Apps Script permissions and one controlled spreadsheet delivery. Local adapter tests do not establish Vercel bundling or real delivery success. Do not send real enquiries from preview/test runs unintentionally.

The existing Cloudflare option is retained separately: `npm run build:cloudflare` emits `dist/_headers`, `dist/_redirects` and a two-route `_routes.json` for the root `functions/` adapters. `scripts/deploy.sh` remains the explicit Cloudflare deployment command. These platform metadata files are excluded from the default Vercel build.

References: [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js), [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [Vercel client IP headers](https://vercel.com/docs/headers/request-headers).

For Node hosting, set `HOST=0.0.0.0` in a hosting container, provide secrets through the environment, and serve behind a CDN/reverse proxy with distributed request limits. For local environment files, Node supports `node --env-file=.env server.mjs`; `npm start` otherwise uses the process environment. `/healthz` is a liveness check; it does not verify spreadsheet availability.

The build uses an explicit list of public files. It does not expose tests, local scripts, environment files, source modules, npm dependencies or Git metadata as website files. Vercel separately bundles `api/lead.js` and its imported server modules as a function. `.vercelignore` excludes local environment files and generated output from CLI uploads.

## Scaling boundaries

Pages/assets can be delivered independently by a CDN. The Node alternative streams files rather than loading whole assets into memory per request, and supports ETags/304 responses and HEAD. The API limits input to 60,000 bytes, validates contact fields, restricts upstream URLs, limits upstream responses to 16 KiB, and waits at most 12 seconds for Google. Each process/isolate allows eight simultaneous Google requests and rejects excess demand with a retry hint instead of building an unbounded queue.

Google Sheets remains the throughput and reliability bottleneck. Eight calls per isolate is not a global cap across multiple instances. The application does not guarantee exactly-once delivery: a timeout can happen after Google has saved a record. The included receiver deduplicates by `(lead_uid, event)` using a deterministic receipt ID stored in the sheet, with a script lock around lookup/append, and stores formula-like user text literally. It returns the same receipt after a lost acknowledgement. This protection takes effect only after the receiver is deployed. A contact form keeps its pending ID through same-page retries; changing its contents or reloading a contact page creates a new submission. Partial and complete scorecards are separate records.

When enquiry traffic outgrows the spreadsheet, keep the frontend/API contract and replace the upstream adapter with a durable queue and database. Persist first, return a confirmed receipt, then synchronize to Sheets asynchronously. Add cross-instance rate limiting, durable idempotency, delivery metrics and alerting at that point. Raising local concurrency is not sufficient to increase Sheets capacity.

## Verification on December 8, 2026

- 42 automated tests passed, including homepage pain-point coverage and handoff, real scoring data for business/defence, corrupted-progress recovery, the front desk success/failure/escalation model, delivery receipts, duplicate detection across receiver restarts, formula-safe Sheets mapping, and an in-process HTTP → proxy → Apps Script → simulated-sheet integration. No test wrote to the live spreadsheet.
- 1,000 in-process static requests at 40 concurrent workers: zero failures; one local run took 493 ms, with 28.79 ms p95 latency. These timings exclude sockets, TLS, CDN and external services.
- A simultaneous burst of 100 mocked enquiries admitted eight, rejected 92 as busy, and never exceeded eight upstream calls.
- npm downloads failed because registry DNS was unavailable. Local TCP connections were denied. Tests were adapted to run in process rather than claiming HTTP network coverage.
- Headless Chrome terminated at startup because its crash server could not launch under this environment. Desktop/mobile visual layout and full browser journeys remain unverified; the headless suite is provided for a browser-capable environment.
- Production Sheets delivery, distributed limits and deployment bundling remain unverified. No real enquiry was sent.
- The initial deployment at `https://kelow.vercel.app/` was inspected in a background browser and returned `500 FUNCTION_INVOCATION_FAILED` on both `/` and `/api/lead`, even though GitHub reported a successful Vercel deployment. The Vercel-specific configuration in this increment must be pushed and redeployed, then verified live; the deployed function logs are needed if the failure persists.

## Completed website flows

- Contact enquiries retain a stable ID on same-page retry, prevent overlapping identical requests and display the confirmed receipt.
- Business and defence scorecards restore valid progress for 24 hours, recover damaged state, display scoring results even if delivery fails, allow retrying enquiry delivery, and download a readable text result. Save can be reopened after dismissal.
- The front desk demo qualifies five details, offers labelled sample slots, simulates a calendar failure and retry, displays an event log and a simulated human escalation, and resets fully. It never calls, books, emails or notifies anyone.
- Native phone/email links and the existing X Talk tabs/calculator remain available. Contact forms can preselect a product enquiry through `?interest=front-desk`, `?interest=x-talk` or `?interest=defence`.

Live capture remains pending the Google owner's Apps Script deployment and the matching Vercel server-side environment variables. Browser tests are supplied but cannot run in this restricted environment; complete the controlled live acceptance check in `integrations/google-sheets/SETUP.md` after deployment.
- The homepage lists all seven first-question answers from the same `business-pains.js` data used by the business quiz. Nothing is preselected. Semantic URL keys carry the selected pain point/industry forward; existing `pain=0`, `pain=1` and `pain=2` links retain their original meaning.
- Homepage motion adapts the original project's reveal, kinetic-card and branded-veil patterns using native APIs. It includes scroll progress, section reveals, pointer press/ripple feedback and content transitions, with reduced-motion and coarse-pointer handling. Keyboard activation skips the decorative click/page animations, and browser Back restores the page without leaving the transition veil open.
