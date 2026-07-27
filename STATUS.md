# md2json — Project Status Report

Generated: 2026-07-25 (initial) → updated 2026-07-27 (Post-publish Day 0)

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
| Pricing: Option A ($0/$9/$29) | 2026-07-27 | **Live on Hub** |
| RapidAPI proxy secret deployed to Cloudflare | 2026-07-27 | **Done** |
| Visibility Private -> Public | 2026-07-27 | **Published** |
| GitHub repo public (MIT, MCgatya09/md2json) | 2026-07-27 | **Done** |
| Day 0 marketing copy (Reddit + Dev.to) | 2026-07-27 | Copy ready, posting is user task |
| Day 0 monitoring workflow (scripts/daily-check.ps1) | 2026-07-27 | **Done**; first snapshot logged |

## Current state — 2026-07-27 (Day 0 of 14-day validation)

| Step | Status |
|------|--------|
| 1. Piackutatás | ✅ Kész — GO 16/20 |
| 2. Validáció | ✅ Kész |
| 3. Spec (OpenAPI 3.0) | ✅ Kész |
| 4. Implementáció | ✅ Kész |
| 5. Tesztelés | ✅ 31/31 zöld |
| 6. Deploy (Cloudflare Workers) | ✅ Production live (Workers version `f835fce5`) |
| 7. Mérés (subs, latency, errors) | 🔄 Day 0/14 — under way |
| 8. Iteráció | ⏳ Day 14 döntés alapján |
| 9. Új projekt | ⏳ Csak pivot/shutdown esetén |

## Live URLs

- **Production Worker**: https://md2json-prod.md2json-dev.workers.dev
- **RapidAPI listing (public)**: https://rapidapi.com/bodormiki09/api/md2json
- **GitHub repo (public)**: https://github.com/MCgatya09/md2json
- **Live API key signup**: https://rapidapi.com/bodormiki09/api/md2json (BASIC free, ~30 sec)

## What still needs human action

### Now / this week (recommended, not blocking the cycle)

1. **Google account password rotation** — a Playwright snapshot leaked the user's password into the conversation log on Day 0. Source: `myaccount.google.com/security`. Не necessary for the API, but mandatory for personal security.
2. **Dev.to article publish** — copy is in `docs/devto-article.md`. Paste into dev.to "Create Post" UI, set `published: true`, publish.
3. **GitHub PAT rotation** — the current PAT (`ghp_YN4k...`) expires in 30 days. Rotate at `https://github.com/settings/tokens` before that. The PAT was used to create the repo and push; it is not used by the Worker.
4. **Reddit posting** — copy is in `docs/reddit-posts.md`. r/automation and r/SideProject **blocked by <100 karma account filter**. Either accumulate karma on the target account, ask a friend with an established account to crosspost, or try `/r/webdev` directly (also karma-gated, but less strictly).

### Daily (Day 1–13)

```powershell
cd C:\Users\bodor\projects\md2json
$env:RAPIDAPI_PROXY_SECRET = "<paste proxy secret>"
.\scripts\daily-check.ps1
# append to logs/daily-notes.md: "Day N (DATE) - subs: X, calls: Y, p95: Zms, errors: E%, notes: ..."
```

Plus open the RapidAPI provider dashboard and read the subscriber count.

### Day 14 — decision

```powershell
.\scripts\day14-report.ps1
# read RapidAPI subscribers, apply the Day 14 decision gate (below)
```

## Day 14 decision gate

| 14-day outcome | Recommended action |
|----------------|--------------------|
| ≥ 5 RapidAPI subscribers | Continue: v1.1 (full mdast AST tier-gating, custom schemas, GitHub Actions CI, organic marketing v2) |
| 2-4 subscribers | Iterate: polish listing copy, post r/webdev + HN Show HN, refresh title/tags; re-measure 14 days |
| 0-1 subscribers | Pivot or sunset: document negative result in `projects/research.md`, archive the RapidAPI listing, delete the Worker + KV namespace; next niche via `~/.agents/skills/market-research` workflow |

## Quality tooling in place

- `@biomejs/biome@2.5.5` (lint + format). Config: `"recommended"` rules minus `noNonNullAssertion` and `noShadowRestrictedNames`. `!src/*.html` exclude for Wrangler Text module HTML.
- `tsc --noEmit` strict with `noUncheckedIndexedAccess`.
- Vitest 2.1.x pinned for Windows reliability (Vitest 3.x and 4.x had `resolveCustomPool` Windows bugs).
- All text files written BOM-free via `[System.IO.File]::WriteAllText`.

## Code files (current)

```
C:\Users\bodor\projects\md2json\
├─ AGENTS.md          # current project state (this file's sibling)
├─ STATUS.md          # this file
├─ README.md
├─ biome.json
├─ tsconfig.json
├─ vitest.config.ts
├─ wrangler.toml      # production env with secret + KV + Text rules
├─ package.json       # MIT, type=module
├─ .gitignore         # +logs/, +.dev.vars.*, +session files
├─ docs/
│  ├─ rapidapi-listing.md
│  ├─ operations.md   # expanded with Daily 5-min workflow + Threshold table
│  ├─ launch-checklist.md   # publish steps piped DONE
│  ├─ deploy.md
│  ├─ openapi.yaml    # reference spec
│  ├─ reddit-posts.md # NEW — 2 Reddit post copies (r/automation + r/webdev)
│  └─ devto-article.md # NEW — ~2500-word Dev.to article
├─ scripts/          # NEW dir
│  ├─ daily-check.ps1  # daily monitoring snapshot -> logs/daily-<date>.json
│  └─ day14-report.ps1 # decision gate summary from logs/*
├─ src/              # 12 files (unchanged)
│  ├─ index.ts, parser.ts, auth.ts, rateLimit.ts, errors.ts, env.ts
│  ├─ html.d.ts, yaml.d.ts
│  ├─ landing.html, landing.ts
│  ├─ openapi.yaml, openapi.ts
├─ test/             # 4 files, 31/31 green
│  ├─ auth.test.ts, parser.test.ts, rateLimit.test.ts, router.test.ts
└─ logs/             # gitignored; user-maintained
   ├─ daily-2026-07-27.json   # Day 0 snapshot (present)
   └─ daily-notes.md          # user-maintained narrative log
```

## Cost so far

$0 fixed, $0 variable. CF Workers free tier; RapidAPI free provider account; GitHub free; no paid upstream.

## Cross-references

- `projects/research.md` — Market-research baseline with full evidence trail.
- `AGENTS.md` — Sit-on-the-toilet state recovery document for the next agent.
- `docs/operations.md` — Daily routine + alert thresholds + admin/teardown.
