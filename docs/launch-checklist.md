# md2json launch checklist

Steps before and immediately after publishing on RapidAPI.

## Pre-launch (autonomous, ready to ship)

- [x] Production deploy live: `https://md2json-prod.md2json-dev.workers.dev`
- [x] `RAPIDAPI_PROXY_SECRET` secret set with **live RapidAPI value** (deployed 2026-07-27)
- [x] KV namespace `NOTIFY` bound to `NOTIFY_KV` in production environment
- [x] `/notify` endpoint verified: writes to KV (self-tested via probe), responds 200/400
- [x] Landing page (`/`) deployed with majestic design + email capture + CTAs to RapidAPI
- [x] `/healthz` and `/v1/parse` smoke tested on production URL
- [x] `/v1/parse` returns 401 in production (fail-CLOSED auth)
- [x] 30/30 unit + integration tests green
- [x] `npm run check` (typecheck + lint + test) clean, no warnings
- [x] `README.md`, `docs/rapidapi-listing.md`, `docs/operations.md` written
- [x] Pricing copy in `docs/rapidapi-listing.md` (Option A: $0/$9/$29)
- [x] Favicon (SVG data URI), meta description, `<title>` SEO-friendly

## Human steps at publish time

### ✅ DONE — 2026-07-27

- [x] RapidAPI provider account active
- [x] API Project "md2json" created with OpenAPI import
- [x] Base URL set to `https://md2json-prod.md2json-dev.workers.dev`
- [x] Health check URL set to `/healthz` (note: dashboard default was `/ping`, fixed)
- [x] RapidAPIProxy security scheme (X-RapidAPI-Proxy-Secret header) configured
- [x] 3 pricing tiers live: BASIC $0 (100/day, Hard Limit, Recommended) · PRO $9 (10k/day) · ULTRA $29 (100k/day)
- [x] RapidAPI proxy secret copied from dashboard and pushed to Cloudflare secret + redeployed
- [x] Visibility switched Private → **Public** (published on Hub)
- [x] Listing URL: `https://rapidapi.com/bodormiki09/api/md2json`
- [x] Landing page CTAs updated to point to the live listing URL and redeployed (see deploy below)

### Optional / future

- [ ] Subscribe the owner account to BASIC for self-testing (already auto-subscribed)
- [ ] Custom domain (`md2json.com` or similar) — deferred
- [ ] Add API Documentation / Spotlights on the RapidAPI overview tab (low-priority polish)

## Day 0 — go-live metrics snapshot

Capture these values right after publishing (they appear in dashboards):

- Workers Analytics: `requests / min`, `errors`, `p95 latency` (baseline pre-launch)
- RapidAPI subscribers count: 0 (baseline)

## Day 14 — decision gate (per `research.md`)

Run the day-14 check from `docs/operations.md`:

- Reach `>= 5 RapidAPI subscribers` → continue iterating (build v1.1: full AST tier, custom schemas)
- `2-4 subscribers` → fix discoverability: tweak listing copy, post on Reddit r/webdev, refresh title/tags
- `0-1 subscribers` after 14 days → pivot or sunset (next project per cycle 9)

## Templates to fail fast on

- High 429 rate from many users → bump per-key cap from 100 → 250 req/day on Pro
- High 401 across all RapidAPI subscribers → proxy secret mismatch, regenerate and re-deploy
- High 500 errors → wrangler tail, look at `unhandled` log entries; most likely a `gray-matter` crash on a specific YAML shape, wrap with try/catch in `parser.ts` (already done for frontmatter, check sections/tree path)
- `/notify` → 500s → check KV binding still active in dashboard
