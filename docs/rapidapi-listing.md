# RapidAPI Provider Listing — final copy

Közvetlenül a RapidAPI Provider Dashboard-on (`rapidapi.com/provider`) bemásolandó mezők.

## API name
`md2json`

## Tagline / short description (max 120 chars)
> Convert Markdown into clean structured JSON. GFM tables, tasklists and YAML frontmatter — built for RAG and automation.

## Category
`Tools` (same category as direct competitor `markdown-to-json`)

## Long description (max 4000 chars)

```markdown
# md2json — Markdown to structured JSON

A fast, stateless Markdown parser built for developers who need reliable structured output
in automation pipelines, RAG ingestion, static-site generators, and documentation tooling.

## Why md2json

- **YAML/TOML frontmatter first** — parses metadata blocks into a flat `frontmatter` object,
  no separate `gray-matter` step on your side.
- **GFM by default** — tables are returned as JSON arrays, tasklists include `checked` state,
  strikethrough and autolinks are supported out of the box.
- **Hierarchy-aware sections** — headings are not just a flat list; they are turned into
  a nested `sections` tree ready for RAG chunking and navigation UIs.
- **Edge-native hosting** — runs on Cloudflare Workers, p95 latency under 150 ms, no cold starts.
- **Stable schema** — same Markdown in, same JSON out. Documented in an OpenAPI 3.0 spec.
- **MIT upstream** — built on the `remark` family, the de facto standard for Markdown tooling.

## Endpoint

### `POST /v1/parse`

Accepts Markdown in two ways:

1. **Raw body** (`Content-Type: text/markdown`) — the body IS the Markdown.
2. **JSON body** (`Content-Type: application/json`):
   ```json
   { "markdown": "# Title\n\nBody.", "options": { "gfm": true } }
   ```

Returns a stable JSON envelope:

```json
{
  "success": true,
  "data": {
    "title": "Project Alpha",
    "frontmatter": { "title": "Project Alpha", "status": "shipping" },
    "headings":    [ { "level": 1, "text": "Project Alpha" } ],
    "sections":    [ { "level": 1, "title": "Project Alpha", "children": [...] } ],
    "lists":       [ ... ],
    "tasklists":   [ { "items": [ { "text": "Ship MVP", "checked": true } ] } ],
    "tables":      [ { "headers": ["Module","Status"], "rows": [...] } ],
    "codeBlocks":  [ ... ],
    "links":       [ ... ],
    "paragraphs":  [ ... ]
  }
}
```

## Limits

- Body size: 256 KB (reject > 256 KB with `413 oversized_input`)
- Rate limit: 100 req / day per RapidAPI key (soft cap, returns `429 rate_limited` with `retry_after`)
- Free tier ceiling: 100 000 req / day globally (Cloudflare Workers free)

## Errors

| HTTP | `error` code            | When                                       |
|------|-------------------------|--------------------------------------------|
| 400  | `invalid_input`         | empty body, invalid JSON, non-UTF-8       |
| 400  | `oversized_input`       | body over 256 KB                           |
| 401  | `unauthorized`          | missing or wrong `X-RapidAPI-Proxy-Secret` |
| 429  | `rate_limited`          | per-key or per-IP throttle exceeded        |
| 500  | `internal`              | catch-all (details logged on server side) |

## Auth

RapidAPI proxy secret header: `X-RapidAPI-Proxy-Secret`. Subscribers do not need any
additional credentials beyond their RapidAPI key.

## Stack

Cloudflare Workers + TypeScript + `unified` / `remark-parse` / `remark-gfm` /
`remark-frontmatter` / `gray-matter`. No database, no upstream calls — stateless.
```

## Search tags (RapidAPI allows up to 10)
`markdown`, `json`, `parser`, `gfm`, `frontmatter`, `yaml`, `rag`, `automation`, `documentation`, `converter`

## Pricing tiers (EMBERI DÖNTÉS — 3 opció)

A cél.txt 2. szabály szerint (üzleti döntés, fizetős tier-ek) — emberi választás kell.
Javaslat az alsó sor.

### Option A — direkt komp alatt (ajánlott első iteráció)
| Tier   | Price     | Quota            | Notes |
|--------|-----------|------------------|-------|
| BASIC  | $0 / mo   | 100 req/day      | ingyenes próba |
| PRO    | $9 / mo   | 10 000 req/day   | frontmatter + sections tree |
| ULTRA  | $29 / mo  | 100 000 req/day  | priority + full mdast AST |

**Indoklás**: direkt komp $15/$30, de 1 subscriber — az alacsonyabb ár vonzóbb
próbálkozó fejlesztőknek, $9 PRO sweet spot a $0-$10 Anything-To-Markdown
tartományon. ULTRA $29 a direkt komp ULTRA ($30) alatt, de elég magad hogy
serious users-t szűrjön.

### Option B — direkt komp felett (prémium pozíció)
| Tier   | Price     | Quota            |
|--------|-----------|------------------|
| BASIC  | $0 / mo   | 50 req/day       |
| PRO    | $19 / mo  | 10 000 req/day   |
| ULTRA  | $39 / mo  | 100 000 req/day  |

**Indoklás**: ha a frontmatter + sections differenciátor elég erősnek tűnik, 
prémium ár pozícionál. Kockázat: kevesebb paid conversion a $0-$15 tartományból.

### Option C — flat $5/mo single tier
| Tier   | Price     | Quota            |
|--------|-----------|------------------|
| BASIC  | $0 / mo   | 100 req/day      |
| PRO    | $5 / mo   | 50 000 req/day   |

**Indoklás**: egyetlen paid tier, nagyon alacsony könyvelési mentális barrier.
Kockázat: nem diszkriminál nagy user-eket, akik ULTRA-t fizetnének.

**Javaslat: Option A** — direkt komp alatt, de differenciátorral indokolt ár.
14 nap után felülvizsgálat a subscribers szám alapján (cél: ≥5).

## Endpoint display name (RapidAPI dashboard)
`POST /v1/parse`

## Required headers (RapidAPI display)
- `Content-Type: text/markdown` vagy `application/json`
- `X-RapidAPI-Key` (RapidAPI auto-injects)

## Sample request (RapidAPI "test endpoint" ablak)
```
POST /v1/parse
Content-Type: text/markdown

---
title: Sample
author: RapidAPI demo
---

# Heading

- [x] Done
- [ ] Todo

| Col A | Col B |
|-------|-------|
| 1     | 2     |
```

## Sample response (RapidAPI "test endpoint" ablak)
```json
{
  "success": true,
  "data": {
    "title": "Heading",
    "frontmatter": { "title": "Sample", "author": "RapidAPI demo" },
    "headings":  [{ "level": 1, "text": "Heading" }],
    "sections":  [{ "level": 1, "title": "Heading", "children": [] }],
    "tasklists": [{ "items": [{ "text": "Done", "checked": true }, { "text": "Todo", "checked": false }] }],
    "tables":    [{ "headers": [ "Col A", "Col B" ], "rows": [{ "Col A": "1", "Col B": "2" }] }],
    "codeBlocks": [],
    "links": [],
    "paragraphs": []
  }
}
```

## Provider listing status előfeltételek (ellenőrző lista)
- [ ] Cloudflare production deploy aktív (will be after `wrangler deploy --env production`)
- [ ] `RAPIDAPI_PROXY_SECRET` secret beállítva
- [ ] RapidAPI Provider regisztráció kész
- [ ] `https://md2json-prod.<cf-subdomain>.workers.dev` (vagy custom domain) mint base URL a Provider entry-ben
- [ ] Pricing tier választva (Option A javasolt)
- [ ] Tag, leírás, sample bekopipázva
- [ ] Provider verify / test request RapidAPI oldalról

## Miután published (post-launch mérés – Phase 7)
Naponta Ellenőrizni:
- **`subscribers`** count a RapidAPI provider dashboardon (fő metrika, cél ≥5 a 14. napon)
- **`/healthz`** és `/v1/parse` request count Cloudflare Workers Analytics-ben
- **`error rate`** Workers observability tab-on (cél < 1%)
- **`p95 latency`** Workers Analytics-ben (cél < 150 ms)
- **429** rate_limited számlálás — ha sok, felül kell vizsgálni a 100/nap limitet

Ha < 5 subscribers 14 nap múlva, akkor:
- nem.It a termék, hanem discoverability (rossz RapidAPI SEO / blog Link hiány / Landing SEO gyenge)
- iteráció: RapidAPI listing title+tag finomítás, HN/Reddit r/webdev post, low-effort organic támasz
