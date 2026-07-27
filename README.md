# md2json

> Markdown -> structured JSON. RapidAPI provider on Cloudflare Workers.

A stateless Markdown parser tuned for automation pipelines, RAG ingestion, static-site generators and documentation tooling. Differentiator vs. the lone direct competitor (`markdown-to-json`): **YAML/TOML frontmatter extraction**, **GFM tasklists with `checked` state** and **hierarchy-aware `sections`** — all standard, no opt-in.

## Endpoints

### `GET /`
Static HTML landing page (served as a Wrangler Text module, see `src/landing.html`).

### `GET /healthz`
Public health check. Returns `{ ok: true, version: "...", time: <ms> }`.

### `POST /notify`
Public landing email capture. Body:
```json
{ "email": "you@example.com", "_subject": "md2json launch interest" }
```
Returns `{ ok: true }` (200) or `400 invalid_input` on bad email. Currently logs to Workers observability; Workers KV TODO.

### `POST /v1/parse` (auth required)
Convert Markdown into structured JSON.

**Request** — two content types:

`text/markdown` — body IS the Markdown:
```bash
curl -X POST https://md2json.p.rapidapi.com/v1/parse \
  -H "content-type: text/markdown" \
  -H "X-RapidAPI-Key: YOUR_KEY" \
  --data '---
title: Project Alpha
---
# Title
- [x] done'
```

`application/json` — for options:
```json
{ "markdown": "# Title", "options": { "gfm": true, "sections": true } }
```

**Response** envelope:
```json
{
  "success": true,
  "data": {
    "title":       "Project Alpha",
    "frontmatter": { "title": "Project Alpha" },
    "headings":    [ { "level": 1, "text": "Project Alpha", "id": "project-alpha" } ],
    "sections":    [ { "heading": { "level": 1, "text": "Project Alpha", "id": "project-alpha" }, "children": [], "content": [...] } ],
    "lists":       [ { "ordered": false, "items": ["..."] } ],
    "tasklists":   [ { "items": [ { "text": "done", "checked": true } ] } ],
    "tables":      [ { "headers": ["Module","Status"], "rows": [{"Module":"API","Status":"Done"}] } ],
    "codeBlocks":  [ { "lang": "js", "value": "..." } ],
    "links":       [ { "text": "...", "url": "https://..." } ],
    "paragraphs":  ["..."],
    "ast":         null
  }
}
```

### Options (`ParseOptions`)

| Field        | Type    | Default | Meaning |
|--------------|---------|---------|---------|
| `gfm`        | boolean | `true`  | Enables GFM tables, tasklists, strikethrough, autolinks |
| `frontmatter`| boolean | `true`  | Parse YAML/TOML `---` block via `gray-matter` |
| `sections`   | boolean | `true`  | Build hierarchy-aware `sections` tree from heading depth |
| `includeAst` | boolean | `false` | Include full mdast `ast` field in response |

## Error model

Every error response is shaped:
```json
{ "error": "<code>", "message": "...", "retryAfter": 60 }
```
`retryAfter` only present on `rate_limited`.

| HTTP | `error` code       | When                                                |
|------|--------------------|-----------------------------------------------------|
| 400  | `invalid_input`    | empty body, invalid JSON, non-UTF-8, bad notify email |
| 400  | `oversized_input`  | body over 256 KB                                    |
| 401  | `unauthorized`     | missing/wrong `X-RapidAPI-Proxy-Secret` (prod only) |
| 422  | `unprocessable`    | Markdown parsed, no recognizable elements           |
| 429  | `rate_limited`     | per-key/per-IP throttle exceeded                   |
| 500  | `internal`         | unhandled catch-all (logged server-side)           |

## Auth

RapidAPI injects `X-RapidAPI-Proxy-Secret` on every proxied request after validating the subscriber's `X-RapidAPI-Key`. The Worker compares it to the `RAPIDAPI_PROXY_SECRET` Cloudflare secret.

- **Dev (`ENV != "production"`)**: if `RAPIDAPI_PROXY_SECRET` is unset, auth is skipped (fail-OPEN).
- **Production**: fail-CLOSED. Missing secret or no header => `401 unauthorized`.

Set the secret:
```bash
npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET
```

## Rate limits

- **Per-key**: 100 req/day, keyed by `X-RapidAPI-User` (RapidAPI injects it).
- **Per-IP**: hard cap at the Cloudflare Workers free-tier global ceiling of 100 000 req/day.
- On exceed: `429 rate_limited` with `retryAfter` (seconds, default 60).
- Body cap: 256 KB.

## Stack

- **Runtime**: Cloudflare Workers (stateless, free tier 100k req/day).
- **Bundle**: Wrangler 4.x native module rules (`*.html` as Text module).
- **Parser**: `unified` + `remark-parse` + `remark-gfm` + `remark-frontmatter` (`gray-matter` for YAML/TOML).
- **Tooling**: TypeScript 5.6 strict, Biome 2.5.5 (lint+format), Vitest 2.1 + Wrangler `unstable_dev` integration tests.

## Local develop

```bash
npm install
npm run dev          # wrangler dev — local worker on http://localhost:8787
npm run test         # vitest run — all integration tests via unstable_dev
npm run typecheck    # tsc --noEmit
npm run lint         # biome check src test
npm run format        # biome format --write src test
npm run check        # typecheck + lint + test — full quality gate
```

## Deploy

### Production (manual, requires Cloudflare account)
```bash
npx wrangler login
npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET
npx wrangler deploy --env production
```

The `[env.production]` block in `wrangler.toml` sets `ENV=production` so auth fail-CLOSED kicks in.

### Validate a temporary preview without authenticating
```bash
npx wrangler deploy --temporary
```
Returns a 60-minute preview URL for smoke testing.

## Project layout

```
md2json/
├─ AGENTS.md          # project state (next-session continuity)
├─ biome.json         # linter — `!src/*.html` exclude Text module files
├─ docs/
│  └─ rapidapi-listing.md   # copy-paste-able RapidAPI provider listing
├─ research.md        (.parent) market research backup
├─ src/
│  ├─ auth.ts         # checkAuth + isPublicPath
│  ├─ env.ts          # Env interface (bindings + vars)
│  ├─ errors.ts       # ApiError + stable error codes
│  ├─ html.d.ts       # TS module declaration for *.html Text imports
│  ├─ index.ts        # router + handlers (parse, notify, healthz, landing)
│  ├─ landing.html    # landing page served at `/`
│  ├─ landing.ts      # re-exports landing.html default content
│  ├─ parser.ts      # the Markdown -> JSON core (288 lines)
│  └─ rateLimit.ts    # in-memory per-key token bucket
├─ test/
│  └─ *.test.ts       # 30 vitest integration tests via Wrangler
├─ tsconfig.json      # strict, `noUncheckedIndexedAccess`
├─ vitest.config.ts   # node env, includes test/**
├─ wrangler.toml      # Worker config + [env.production]
└─ package.json       # MIT, name="md2json", type="module"
```

## Roadmap (post-MVP)

- KV-backed `/notify` persistence ✓ (live)
- Optional `ast` for full mdast output (gated to PRO tier)
- Custom output schemas (`jq`-style projections) — v2
- URL input (deferred due to puppeteer infra cost)

## OpenAPI spec

- `docs/openapi.yaml` — OpenAPI 3.0 spec covering `/v1/parse`, `/healthz`, `/notify`. Validated with `js-yaml`.
- Use for RapidAPI Provider listing import or client codegen.

## License

MIT. Upstream (`remark`, `remark-gfm`, `gray-matter`) all MIT.
