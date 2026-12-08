# Connect enquiry delivery

The website code and Google receiver are separate deployments. Connecting the repository to Vercel alone does not authorize writing to Google Sheets.

## Google side (spreadsheet owner)

1. Open the existing enquiry spreadsheet, then **Extensions → Apps Script**. Paste `Code.gs` into that project. Do not replace any unrelated script project. If a script already exists, add this code as a separate file and resolve duplicate `doGet`/`doPost` entry points before deploying.
2. In **Project Settings → Script properties**, configure:

   | Property | Value |
   | --- | --- |
   | `SPREADSHEET_ID` | `1g9XCF9knXSo_hL70eqaNIgOYEsxqhSSw4wKqidUjFYA` |
   | `SHEET_NAME` | `Enquiries` |
   | `SHEETS_SHARED_SECRET` | A randomly generated secret of at least 32 bytes; use the same value on Vercel |

   Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it in Script properties and Vercel environment variables. Do not commit or paste it into chat.

3. The `Enquiries` header row must match `KELO_HEADERS` exactly. The supplied receiver matches the existing 18 columns verified on December 8, 2026. It never edits headers, other tabs, status or notes on previously saved rows.
4. Use **Deploy → New deployment → Web app**. Execute as the spreadsheet owner, and allow **Anyone** so Vercel can reach it without an interactive Google sign-in. Authorize spreadsheet access in your Google account. The receiver still requires the server-side shared secret for every write.
5. Copy the deployment URL ending in `/exec`, not the editor URL or `/dev` test URL. After editing the receiver, deploy a new version through **Manage deployments**.

The included `appsscript.json` shows the intended runtime and scope for CLI-managed projects. UI-based deployment can use the same settings; no email or Calendar scopes are needed.

## Vercel side

Add `SHEETS_WEB_APP_URL` (the `/exec` URL) and `SHEETS_SHARED_SECRET` to the `kelow` project's **Production** environment variables. Use a separate test spreadsheet/deployment for Preview if you enable Preview writes. Redeploy after saving the environment variables. Existing requests continue to return 503 until those values are configured.

## Verify

1. Submit one clearly labelled test enquiry through `/contact`. A success notice must include a receipt ID.
2. Verify one new row appears in `Enquiries`, with status `New` and the same ID.
3. Retrying the identical request with the same `lead_uid` and `event` must return the same ID without adding a second row. Partial and completed scorecards intentionally have separate receipt IDs. Do not manually delete receipt IDs if you need retries to stay deduplicated.
4. Complete both business and defence scorecards and verify answers, scores and attribution are preserved. A spreadsheet receipt confirms capture, not email delivery or appointment booking.

The receiver uses a script lock around durable ID lookup and row creation, and prefixes formula-like user text so it is stored literally. Lookup cost grows with the spreadsheet; use a queue/database when enquiry volume exceeds this low-volume destination.

References: https://developers.google.com/apps-script/guides/web and https://developers.google.com/apps-script/guides/content.
