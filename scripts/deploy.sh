#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
npm run check
npm test
npm run build:cloudflare
# Run from the project root so Wrangler bundles functions/ and lib/.
npx wrangler pages deploy dist --project-name kelo-ai --branch main --commit-dirty=true
