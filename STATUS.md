# md2json — Project Status Report

Generated: 2026-07-25

## Goal

Ship a **$0-infrastructure**, RapidAPI-sellable **Markdown -> structured JSON converter API** that beats the existing 1-subscriber direct competitor on differentiating features (frontmatter extraction, GFM, hierarchy-aware sections) and validate paying demand within 14 days of going live on the marketplace.

## One-paragraph pitch

`md2json` is a stateless Cloudflare Workers endpoint (`POST /v1/parse`) that takes raw Markdown in the body and returns structured JSON containing frontmatter, heading hierarchy, GFM tables, tasklists with checked state, code blocks, links, and an optional mdast. The direct RapidAPI incumbent (`markdown-to-json` by RMHighlander) has been live for years with 1 subscriber and zero rating; `md2json` wins with explicit frontmatter handling (the strongest GitHub-derived demand signal), GFM by default, and a hierarchy-aware sections tree. Upstream stack is 100% MIT (`remark` family + `gray-matter`), host is CF Workers free tier (100k req/day), compliance surface is empty.

## Decision log

| Decision | Date | Status |
|----------|------|--------|
| Build on marketplace model (RapidAPI), not own Stripe billing | 2026-07-25 | Approved by user |
| Cost ceiling: $0 free tier only | 2026-07-25 | Approved by user |
| Domain: open, research will pick | 2026-07-25 | Resolved -> Markdown / JSON |
| Decision frequency: rare, only critical | 2026-07-25 | Approved by user |
| Niche: Markdown -> structured JSON converter | 2026-07-25 | GO (score 16/20) |
| Deploy path A (Cloudflare) + Provider path D (RapidAPI) | 2026-07-25 | Approved by user |
| Stack: TypeScript + Workers + remark/remark-gfm/gray-matter | 2026-07-25 | Implemented |
| Test stack: Vitest 2 + Vite 5 (Vitest 4 had a Windows ESM bug) | 2026-07-25 | Working |

## What is built and verified

### Code (`C:\Users\bodor\projects\md2json\`)

```
src/
  index.ts        router, CORS, body-cap, input-shape detection
  parser.ts       remark + gray-matter extraction
  auth.ts         X-RapidAPI-Proxy-Secret, fail-open dev / fail-close prod
  rateLimit.ts    per-key (100/day) + per-IP (10/min) in-memory token bucket
  errors.ts       stable error codes
  env.ts          shared Env interface
docs/
  openapi.yaml    OpenAPI 3.0 spec
  deploy.md       Phase A/B/C/D deploy plan
biome.json        lint + format (v2.5.5)
wrangler.toml     dev (auth OPEN) + env.production (secret-closed)
package.json      scripts: dev, deploy, test, typecheck, lint, check
README.md, .gitignore
landing/          static landing page (HTML, ~4 KB; pending Worker embed)
```

### Tests (27 / 27 passing)

| File | Cases |
|------|-------|
| `parser.test.ts` | 10 (headings, GFM tables, tasklists, lists, code blocks, links, sections tree, frontmatter, 422 boundary) |
| `auth.test.ts` | 7 (fail-open / fail-close logic, secret match / mismatch, header missing) |
| `rateLimit.test.ts` | 4 (per-IP and per-key counter isolation) |
| `router.test.ts` | 6 (integration via `unstable_dev`: healthz, parse raw, parse JSON envelope, options, 404) |

Run: `npm run check` (typecheck + lint + tests) -- all clean.

### Live deploy (temporary)

URL: `https://md2json.invincible-coelurus.workers.dev` -- expires 60 minutes after deploy, intended only as smoke-test evidence before doing a permanent deploy.

Verified endpoints:

- `GET /healthz` -> `{"ok":true,"version":"0.1.0",...}`
- `POST /v1/parse` (raw markdown) -> title, headings, sections, tables, lists, links
- `POST /v1/parse` with YAML frontmatter -> `frontmatter` object extracted (title, author, tags)
- `POST /v1/parse` with JSON envelope `{markdown, options}` -> respects `options.gfm`, etc.
- `POST /v1/parse` with GFM tasklists `[x] / [ ]` -> `tasklists[].items[].checked: true | false`
- `POST /v1/parse` (empty body) -> 400 `invalid_input`
- `OPTIONS *` -> 204 with CORS headers

### Bundle and infra

- Worker bundle: 513.00 KiB (gzip: 101.97 KiB)
- Worker startup: 19 ms
- Cold start surface: minimal (stateless, no DB, no warmup logic)
- Free-tier monthly bill: $0 (within 100k req/day and 10 ms CPU per request)

## Competitor snapshot (from `research.md`)

| Name | Subscribers | Pricing | Notes |
|------|-------------|---------|-------|
| `markdown-to-json` (RMHighlander) | 1 | BASIC $0 / PRO $15 / ULTRA $30 | 0 rating, 5-month freshness, Go+Goldmark |
| `Anything To Markdown` (Climactic) | 14 | BASIC $0 / PRO $10 / ULTRA $48 / MEGA $99 | 9.5 popularity, much broader scope |
| `Kanna`, `mdparse`, `Web-to-MD/JSON`, etc. | 1-10ea | varies | adjacent scopes |

### Our differentiators (per `research.md` comparison)

- YAML / TOML frontmatter extraction (competitor does not have this)
- GFM tables -> JSON arrays with header-keyed rows
- GFM tasklists with explicit `checked` state
- Hierarchy-aware `sections[]` tree (not flat lists)
- GFM strikethrough and autolinks on by default
- MIT upstream (`remark`)
- Edge-native (no cold starts)

## Quality tooling in place

- `@biomejs/biome@2.5.5` (lint + format, single tool, fast). Config: `"recommended"` rules minus `noNonNullAssertion` and `noShadowRestrictedNames`.
- `tsc --noEmit` strict with `noUncheckedIndexedAccess`.
- All text files written BOM-free via `[System.IO.File]::WriteAllText` (PowerShell `Set-Content -Encoding UTF8` was producing a BOM that broke Vite).
- Vitest 2.1.x pinned for Windows reliability (Vitest 3.x and 4.x had `resolveCustomPool` Windows bugs).

## Research baseline

Document: `C:\Users\bodor\research.md`. Contains full phase-by-phase evidence with RapidAPI snapshot file references and gh_grep query citations. Go / No-go gate score: 16 / 20 -- GO.

## What still needs human action

These two pipelines were approved earlier in this session, but only the human can execute the OAuth and form-filling steps:

### Phase B -- permanent Cloudflare deploy

1. In a terminal at `C:\Users\bodor\projects\md2json`, run `npx wrangler login` (browser OAuth).
2. Run `npx wrangler deploy --env production`.
3. Set the production proxy secret:
   ```bash
   openssl rand -hex 32
   npx wrangler secret put RAPIDAPI_PROXY_SECRET --env production
   ```
   Paste the hex string. Save it -- it is needed in Phase C.
4. Smoke-test the new permanent URL:
   - `curl https://<your-subdomain>.workers.dev/healthz` -> expect 200
   - `curl -X POST https://<your-subdomain>.workers.dev/v1/parse -H "X-RapidAPI-Proxy-Secret: <hex>" -d "# Hello"` -> expect 200 JSON with `data.title: "Hello"`. Without the proxy secret header, must 401 (because production ENV is set).

### Phase C -- RapidAPI Provider activation

5. Register at `rapidapi.com` as a Provider. Personal info, banking, possibly VAT ID will be requested; this is a real commercial contract.
6. Create a new API named `md2json`. Base URL = the permanent Workers URL from step 2. Proxy secret = the hex from step 3.
7. Define pricing tiers: BASIC free (100 req/day), PRO $9/mo (10k req/day), ULTRA $29/mo (100k req/day). These are pegged slightly below the RMHighlander price ceiling.
8. Publish the listing. Recommended title: "md2json - Markdown to Structured JSON API (with Frontmatter and GFM)". Recommended tags: `markdown`, `parser`, `tools`, `json`, `documentation`.
9. Once published, share the RapidAPI API slug back to me (e.g. `md2json-default/api/md2json`) so I can update the landing-page CTA.

The two phases above require the human because they involve: an OAuth browser flow, a real commercial agreement with RapidAPI, and personal information entry. None of these can be safely automated.

## What I will do as soon as those two phases are done

- Embed the landing page (`landing/index.html`) into the Worker `/` endpoint, deploy, smoke-test it.
- Wire the email-capture form (`#notify`) to a free form-provider (Formspree or similar) once a destination URL is provided.
- Turn on CF Workers Analytics + Real-time Logs monitoring.
- Start the 14-day measurement clock (signup count, p95 latency, error rate, free-tier quota consumption).
- Recompute the Go / No-go score on day 14 against actual numbers; propose continue / improve / pivot / shutdown.

## Decisions the operator should be ready to make on day 14

Based on the day-14 metric, the three plausible outcomes and the actions they should trigger:

| 14-day outcome | Recommended action |
|----------------|--------------------|
| >= 5 paid or free subscribers | Continue iteration, add 1-2 documented use cases, consider PR outreach |
| 1-4 subscribers | Improve: tighten listing copy, post to r/webdev + automation subs, A/B test the pricing tiers |
| 0 subscribers | Shutdown: delete the Worker, archive the repo, document the negative result in research.md and pick the next niche |

## Risks and limits (already known)

| Risk | Mitigation in place | Residual exposure |
|------|---------------------|-------------------|
| RapidAPI discovery is poor for new APIs | Landing page + manual outreach (Phase D) | Still 0 -> 5 subscribers at 14 days is uncertain |
| CF free-tier daily quota is global (100k req/day) | Per-IP rate limit + per-key soft cap | One aggressive abuser could exhaust the global quota; that's why Phase B step "monitor quota at 80%" matters |
| Pure converter APIs monetize weakly | Differentiator feature gap, free tier as funnel | Hard ceiling on revenue per device if no RAG / chunking angle is added |
| Maintaining two environment configs (dev + prod) | `[env.production]` block in `wrangler.toml` documented, `ENV` var switch in auth.ts | If operator forgets to switch ENV in the dashboard, dev leave-on could expose `/v1/parse` to anyone |

## Cost so far

$0 fixed, $0 variable. No paid upstream dependency, no Stripe account, no infra beyond CF free tier.

## Files referenced

| Path | Purpose |
|------|---------|
| `C:\Users\bodor\projects\md2json\README.md` | Public-facing project description |
| `C:\Users\bodor\projects\md2json\STATUS.md` | This file -- current build state |
| `C:\Users\bodor\projects\md2json\docs\openapi.yaml` | OpenAPI 3.0 contract |
| `C:\Users\bodor\projects\md2json\docs\deploy.md` | Phase A/B/C/D deploy plan |
| `C:\Users\bodor\research.md` | Market-research baseline with full evidence trail |
