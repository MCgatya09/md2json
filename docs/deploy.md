# Deploy plan — md2json

Target: ship the MVP to Cloudflare Workers free tier, then publish on RapidAPI as a Provider. $0 total cost.

## Phase A — Local verification (DONE)

- [x] `npm run typecheck` passes
- [x] `npm test` passes (27 tests across parser, auth, rateLimit, router)
- [x] Worker boots locally via `wrangler dev`
- [x] Endpoints: `GET /healthz`, `POST /v1/parse`, `OPTIONS *`

## Phase B — Cloudflare account & first deploy

This step is **automated** with `wrangler` IF the operator is already logged in. If not, `wrangler login` opens a browser OAuth flow.

```bash
wrangler deploy
```

This produces a URL like `https://md2json.<account-subdomain>.workers.dev`. Test:

```bash
curl https://md2json.<sub>.workers.dev/healthz   # should return {"ok":true,"version":"0.1.0"}
curl -X POST https://md2json.<sub>.workers.dev/v1/parse \
  -H "content-type: text/markdown" \
  --data "# Hello\n\nWorld"
# In dev mode (ENV=development) the proxy secret check is OPEN, so this works without
# X-RapidAPI-Proxy-Secret headers. Once ENV=production + RAPIDAPI_PROXY_SECRET set,
# direct workers.dev hits will 401 — only RapidAPI proxy will succeed.
```

### Make it production

1. Set the proxy secret (random 32-byte hex):
   ```bash
   wrangler secret put RAPIDAPI_PROXY_SECRET
   ```
   Paste a value like `openssl rand -hex 32`. Save it somewhere safe for Phase C.

2. Override the ENV var via a separate `[env.production]` block in `wrangler.toml` (to be added) OR via dashboard Workers > Settings > Variables. Recommended: dashboard, since this commit documents development config.

3. Redeploy. Direct hits to `/v1/parse` should now return 401.

## Phase C — RapidAPI Provider activation (HUMAN APPROVAL REQUIRED)

This step requires:

1. Register a RapidAPI Provider account (free).
2. Create an API named `md2json` on the RapidAPI Provider dashboard.
3. Point the API's base URL at the Cloudflare Worker URL.
4. Set the RapidAPI proxy secret to the SAME value as `RAPIDAPI_PROXY_SECRET` configured in Phase B.
5. Define pricing tiers (recommended: BASIC free / PRO $9/mo / ULTRA $29/mo — pegged slightly below the direct comp's $15/$30).
6. Publish the API listing (title, description, tags: `markdown`, `parser`, `tools`, `json`, `documentation`).

**This step requires human approval per build-cycle rules** because it involves:

- a contract/agreement with RapidAPI (RapidAPI takes a revenue share)
- public listing of the product
- potential filing of business/identity information

Once approved by the human operator, this is a ~10 minute manual task.

## Security checklist

- [x] `RAPIDAPI_PROXY_SECRET` stored as Workers secret (not in toml)
- [x] Direct workers.dev URL rejects unauthenticated `/v1/parse` in production
- [x] Body size limit (256 KB) to bound CPU and memory under free tier
- [x] Per-IP rate limit prevents single abuser from exhausting global 100k/day via CF built-in rules

## Monitoring (MVP)

MVP uses Cloudflare's built-in free dashboards, no Grafana/Datadog spend:

- **Workers Analytics** — invocation count, error rate, CPU time per request, wall time p50/p99. Free, automatic, no instrumentation.
- **Workers Logs** — flip on dashboard "Real-time Logs" with a 24h tail filter for `error` console messages from `src/index.ts`.
- **Optional Logpush** to free R2 bucket if we want longer retention — defer to Phase D.

Key SLO thresholds (alert via CF dashboard email if breached):

- error rate > 1% over 5 min window
- p95 latency > 200ms
- daily request count > 80k (approaching free tier cap)

## Phase D — go-to-market & instrument

Once published on RapidAPI, the 14-day metric (per `research.md`) is the **number of RapidAPI subscribed users** at day 14. Target = 5.

Marketing ($0 budget) for first 14 days:

- Landing page on CF Pages (one HTML file describing the frontmatter+GFM differentiator + the RapidAPI link). Free.
- One HN/Reddit comment in r/webdev or r/automation showing the frontmatter extraction use case (not "promote the API" — show the value)
- One micro-post on the RapidAPI learning center if accepted (free)
- Repo README + GitHub topics
