# md2json — project state (POST-PUBLISH + MARKETING-DAY-0)

**Utolsó frissítés:** 2026-07-27 (Day 0 — a 14 napos mérési ciklus első napja)
**Production URL (live):** `https://md2json-prod.md2json-dev.workers.dev`
**RapidAPI listing (PUBLIC):** `https://rapidapi.com/bodormiki09/api/md2json`
**GitHub repo (PUBLIC, MIT):** `https://github.com/MCgatya09/md2json`
**Pricing tiers live:** BASIC $0 (100/req/day, Hard Limit, Recommended) · PRO $9 (10k/day, Hard Limit) · ULTRA $29 (100k/day, Hard Limit)
**Subscribers at Day 0:** 1 (owner's own BASIC subscription — not a real user)
**RapidAPI proxy secret:** live in Cloudflare (`RAPIDAPI_PROXY_SECRET` secret, deployed 2026-07-27)
**Workers version:** `f835fce5-ac7f-4860-b72c-9578c65805c7` (2026-07-27)
**Day 0 snapshot:** `logs/daily-2026-07-27.json` (healthz=47-651ms cold, parse=89-151ms, auth401 OK)

## Mi ez

`md2json` — egy termék: statikus `POST /v1/parse` API, ami **Markdown-ot strukturált JSON-né alakít** (Frontmatter + GFM + heading tree + tables + tasklists + code blocks + links + paragraphs).
- Gyors: p95 < 150 ms cél (Day 0 snapshot: parse 89-151ms — a limitnél, figyeljük), Cloudflare Workers free tier.
- License: MIT stack (`remark` család) — nincs DB, nincs fizetős upstream.
- Teljes önálló ciklus: kutatás → deploy → **publish kész** → **Day 0 marketing kész** → mérés folyamatban (Day 0/14).

## Hol tartunk — a 9 lépéses ciklusból

| Lépés | Állapot |
|---|---|
| 1. Piackutatás (`projects/research.md`) | ✅ Kész — GO döntés 16/20 pont |
| 2. Validáció (42 gyenge eredmény a RapidAPI-n) | ✅ Kész |
| 3. Spec (OpenAPI 3.0, él endpoint-on) | ✅ Kész |
| 4. Implementáció (TypeScript, remark stack) | ✅ Kész |
| 5. Tesztelés (Vitest, `unstable_dev`) | ✅ **31/31 zöld** |
| 6. Deploy (Cloudflare Workers) | ✅ **Production live, smoke zöld** |
| 7. Mérés (subs, latency, errors) | 🔄 **Day 0/14 — mérési ciklus under way** |
| 8. Iteráció | ⏳ A 14. napi döntés alapján |
| 9. Új projekt | ⏳ Csak ha Day-14 <5 subs és a pivot/shutdown döntés megszületik |

## Day 0 — mit csináltunk (publish napja, 2026-07-27)

**Publish-flow (emberi + agent közös):**
1. RapidAPI Provider Dashboard → "Add API Project" → OpenAPI fájl feltöltve (`src/openapi.yaml`)
2. General Information kitöltve (category Tools, long description bemásolva a `docs/rapidapi-listing.md`-ből)
3. Health Check URL javítva `/ping` → `/healthz`
4. Security Scheme `RapidAPIProxy` (X-RapidAPI-Proxy-Secret header) konfigurálva
5. RapidAPI proxy secret **kivéve** a dashboardról és **becserélve** a Cloudflare secret-be:
   - `npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET`
   - `npx wrangler deploy --env production` (deploy `493d3711`)
6. Pricing tier-ek véglegesítve: Option A ($0/$9/$29, Hard Limit, Daily quota)
7. Visibility Private → **Public**, **Publish** gomb megnyomva
8. A `RAPIDAPI_PROXY_SECRET` **sose került git-be vagy chat-record-on túlra** — csak `wrangler secret`-ben és a user session-jében élt

**Post-publish agent automation:**
- Landing CTA link-ek cseréje placeholder `https://rapidapi.com` → live `https://rapidapi.com/bodormiki09/api/md2json` (5 helyen: nav, hero, 3 pricing button)
- Production redeploy (`f835fce5`)
- Smoke test: `/healthz` 200, `/v1/parse` 200 auth-tel, `/v1/parse` 401 auth nélkül ✓
- `docs/launch-checklist.md` frissítve — emberi lépések pipálva

**Day 0 marketing:**
- **GitHub repo publikálva**: https://github.com/MCgatya09/md2json (MIT license, 31/31 teszt)
  - PAT authenticáció Rio `MCgatya09` user-ként
  - `LICENSE` + `README.md` (RapidAPI + Cloudflare backlink)
- **Reddit copy írva** (`docs/reddit-posts.md`): 2 poszt (r/automation + r/webdev), PAS framework
  - **Probléma**: r/automation és r/SideProject **blokkolják <100 karma accountszal** a posztolást
  - **Státusz**: copy kész, posztolás emberi feladat (fiók-karma gyűjtés vagy meglévő >100 karma-s account használata)
- **Dev.to article írva** (`docs/devto-article.md`): ~2500 szavas cikk, kód példákkal, MIT upstream hangsúllyal
  - **Státusz**: copy kész, publikálás emberi feladat (Dev.to nem enged agent-nek posztolni TOS-ok miatt)
- **Monitoring workflow kialakítva**:
  - `scripts/daily-check.ps1` — napi 5 perc snapshot (healthz, parse auth-tel, auth401) → `logs/daily-<date>.json`
  - `scripts/day14-report.ps1` — Day 14 döntési gate summary generator
  - `docs/operations.md` bővítve: `Section 0. Daily 5-minute workflow` + `Section 0.1. Threshold responses` táblázat
- **Day 0 snapshot lefuttatva**: `logs/daily-2026-07-27.json` — healthz OK, parse OK (151ms), auth401 OK

## Emberi lépések — publish után (nem kritikusak a 14 nap alatt, de recommended)

### Azonnal (ezen a héten)
1. **Google account jelszócsere** — a Playwright snapshot-ban a jelszó láthatóvá vált a chat-történetben. https://myaccount.google.com/security
2. **Dev.to article publikálása**:
   - Bejelentkezés → "Create Post" → `docs/devto-article.md` tartalmának bemásolása
   - A frontmatter (`title, published:false, tags`) Dev.to auto-import barát
   - Preview → ha OK, `published: true` → Publish gomb
3. **PAT cseréje** (30 nap múlva lejár) — https://github.com/settings/tokens
4. **Reddit posztolás** — ha van karma accountod vagy ismerős segíthet:
   - `docs/reddit-posts.md` Post 1 → r/SideProject (próbáld először; r/automation is tiltja)
   - 24 óra múlva (vagy ha r/SideProject >10 upvote) → r/webdev

### Napi 5 perc a Day 1-14 ablakban
```powershell
cd C:\Users\bodor\projects\md2json
$env:RAPIDAPI_PROXY_SECRET = "<paste proxy secret once per session>"
.\scripts\daily-check.ps1
# fűzd hozzá: logs/daily-notes.md → "Day N (DATE) — subs: X, calls: Y, p95: Zms, errors: E%, notes: <free text>"
# plus: nyisd meg a RapidAPI dashboardot és écrit le a subscribers count-ot
```

### Day 14 — döntési gate
```powershell
.\scripts\day14-report.ps1
# olvasd el a RapidAPI subscribers count-ot és kezdd a fenti decision gate-et
```

## Day 14 döntési gate

| Subscribers a 14. napon | Akció |
|---|---|
| **≥ 5** | **CONTINUE** — v1.1 implementáció: full mdast AST tier-gating PRO-ra, custom schemas v2, GitHub Actions CI, RAG chunking demo. |
| **2–4** | **ITERATE** — listing copy A/B (title, tags), posztolj r/webdev, "Show HN" poszt HN-en, SEO finomítás, mérés újra 14 napig. |
| **0–1** | **PIVOT/shutdown** — dokumentáld a negatív eredményt a `projects/research.md` folytatásában, cleanup: delete Worker + KV namespace + RapidAPI listing Archive. Következő niche: `find-skills` skill + `market-research` skill + új `projects/<project-name>/` mappa. |

## Fájlok listája (aktuális, Day 0 után)

**Source (`src/`, 12 fájl):** változatlan a publish előttihez képest
- `src/index.ts` — router + endpoint handlers (parse, notify, healthz, landing, openapi)
- `src/parser.ts` — a Markdown → JSON core (278 sor)
- `src/rateLimit.ts` — in-memory per-key token bucket (100/day soft cap)
- `src/auth.ts` — checkAuth + isPublicPath (fail-CLOSED production-ban)
- `src/errors.ts` — ApiError + stabil error kódok (400/401/413/422/429/500)
- `src/env.ts` — Env interface (NOTIFY_KV?: KVNamespace)
- `src/html.d.ts`, `src/yaml.d.ts` — TS module deklarációk
- `src/landing.html` — Wrangler Text module-ként szolgál; **CTA-k a RapidAPI listingre mutatnak** (5 helyen)
- `src/landing.ts`, `src/openapi.ts` — re-exportok
- `src/openapi.yaml` — OpenAPI 3.0 spec

**Scripts (`scripts/`, 2 fájl) — új Day 0-on:**
- `scripts/daily-check.ps1` — napi monitoring snapshot (futtatandó sessions-ben, env-ből olvassa a secretet)
- `scripts/day14-report.ps1` — Day 14 döntési gate summary generator

**Logs (`logs/`):**
- `logs/daily-2026-07-27.json` — Day 0 snapshot (kész)
- `logs/daily-notes.md` — napi emberi notes (user tartja naprakészen)
- `.gitignore` tiltja a `logs/`-t — nem kerül git-be

**Tests (`test/`, 4 fájl):** 31/31 zöld, változatlan

**Docs:**
- `README.md` — fejlesztői doks (endpoints, auth, deploy, project layout, OpenAPI ref, roadmap)
- `projects/research.md` (parent dir) — piackutatás + Phase 5 gate
- `docs/openapi.yaml` — referencia OpenAPI spec
- `docs/rapidapi-listing.md` — RapidAPI Provider listing copy
- `docs/operations.md` — ops runbook (bővítve a Day 0 monitoring workflow-jel)
- `docs/launch-checklist.md` — go-live checklist (emberi lépések pipálva)
- `docs/deploy.md` — phase A/B/C deploy dokumentáció
- `docs/reddit-posts.md` — új, 2 Reddit poszt copy (r/automation + r/webdev, PAS framework)
- `docs/devto-article.md` — új, ~2500 szavas Dev.to article

**Config:**
- `wrangler.toml`, `biome.json`, `tsconfig.json`, `vitest.config.ts`, `package.json` — változatlan
- `.gitignore` — bővítve `logs/`, `.dev.vars.*`, session fájlokkal

**Skill-ek (telepítve, elérhető):**
- `~/.agents/skills/copywriting` — PAS/AIDA framework (használtuk a reddit-posts.md-nél)
- `~/.agents/skills/market-research` — RapidAPI-Marketplace kutatási workflow (használtuk a `research.md`-hez)
- `~/.agents/skills/cloudflare-workers`, `rapidapi` — Wrangler alapú (Membrane CLI nem használt)

## Mit NE nyúlj hozzá / fontos invariánsok

- **`RAPIDAPI_PROXY_SECRET` soha ne kerüljön gitbe** — csak `wrangler secret put` környezetben
- **PAT (`ghp_...`) sose kerüljön git-be vagy ideális esetben chat-be sem** — 30 nap múlva lejár, cseréld le korábban
- **`src/landing.html` Wrangler Text module** — NE használj `?raw` suffixot (Wrangler bundle-hiba)
- **`src/openapi.yaml` ↔ `docs/openapi.yaml` szinkron** — ha bármelyiket módosítod, a másikat is
- **`notFound` route (catch-all 404) ne tűnjön el** az `index.ts` végéről
- **A landing Wrangler Text module-on keresztül szolgál, nem Pages-en** — NE migráld
- **KV namespace ID**: `3196dff92fb04bcb87d64a47f49783e0` (`production-NOTIFY`). Ha kitörlik és újracsinálják, frissíteni kell a `wrangler.toml`-ban.
- **`biome.json` `!src/*.html` exclude** maradjon — különben a Biome HTML-t lintel, és a `<script>` blokk belső JS-re `useArrowFunction` hibát dob
- **Reddit-bot posztolás TILOS** — TOS-kockázat; a copy emberi posztolása kötelező
- **Dev.to-bot posztolás TILOS** — TOS-kockázat; a copy emberi posztolása kötelező

## Leggyakoribb hibaforrások (ha bejönnek)

- **`/v1/parse` 401 a production-ből RapidAPI-ról** → proxy secret nem egyezik. `wrangler secret list --env production` ellenőriz. Újra `wrangler secret put` → `wrangler deploy`.
- **`/v1/parse` 401 a workers.dev direkt URL-ről** → helyes; auth fail-CLOSED protože `ENV=production`.
- **`scripts/daily-check.ps1` parse error** → `Join-Path` csak 2 argumentumot fogad PS 5.1-ben. Javítva: `Split-Path -Parent $PSScriptRoot` a project root-hoz.
- **`/openapi.yaml` 404 deploy után** → edge cache; várj 5s vagy `?cb=1` query-vel próba.
- **KV `wrangler kv key list` nem listáz** → ismert Wrangler 4.x eventual-consistency race; `console.log` a Worker-ben bizonyítja a put-ot.
- **Biome `lint/complexity/useArrowFunction` a landing.html-en** → `biome.json` `!src/*.html` exclude kimaradt, pótold.
- **Reddit "less than 100 karma" blokkolás** → fiók karma gyűjtendő, vagy `r/SideProject` próbálása, vagy crosspost meglévő >100 karma-s ismerőssel.

## Fegyvertár parancsok (gyors referenciaként)

```powershell
# Lokális dev
cd C:\Users\bodor\projects\md2json
npm run dev                # wrangler dev on localhost:8787

# Quality gate
npm run check              # typecheck + lint + test (31/31 zöld kell)

# Deploy élesbe
npx wrangler deploy --env production

# Secret rotation
npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET
# paste a RapidAPI dashboardról kapott secretet
npx wrangler deploy --env production

# Tail live logs
npx wrangler tail md2json-prod

# Napi monitoring snapshot
$env:RAPIDAPI_PROXY_SECRET = "<secret>"
.\scripts\daily-check.ps1

# Day 14 döntési gate report
.\scripts\day14-report.ps1

# KV inspect
npx wrangler kv namespace list
```

## Azonnal self-context restore (a következő agent-nek)

Ha a jövő session-ben visszatér valaki (Day 1-13 között, vagy Day 14-en):

1. Ezt a fájlt olvasd (fent a state summary).
2. `npm run check` — 31/31 zöld kell legyen.
3. `https://md2json-prod.md2json-dev.workers.dev/healthz` — 200 OK.
4. `npx wrangler whoami` — autentikálva kell lennie.
5. `Test-Path logs/daily-<latest-date>.json` — ha van mai napi snapshot, a mérési ciklus under way. Ha nincs, futtasd `scripts\daily-check.ps1` (miután beállítottad `$env:RAPIDAPI_PROXY_SECRET`-et).
6. Kérdezd meg a usertől a RapidAPI subscriber count-ot a mai napon (a döntési gate metrikája).
7. Day 14-en futtasd `scripts\day14-report.ps1` és alkalmazd a Day 14 döntési gate-et (fent).
8. Ha Day 14 <5 subs és a user pivot/shutdown döntést hoz, indíthatod a következő API-ciklust: `~/.agents/skills/market-research` skill + új `projects/<project-name>/` mappa.
