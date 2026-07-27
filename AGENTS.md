# md2json — project state (POST-PUBLISH, day 0)

**Utolsó frissítés:** 2026-07-27 (publish napja — Day 0 of 14)
**Production URL (live):** `https://md2json-prod.md2json-dev.workers.dev`
**RapidAPI listing:** `https://rapidapi.com/bodormiki09/api/md2json` (PUBLIC on the Hub)
**Pricing tiers live:** BASIC $0 (100/req/day, Hard Limit, Recommended) · PRO $9 (10k/day, Hard Limit) · ULTRA $29 (100k/day, Hard Limit)
**Subscribers at publish:** 1 (owner's own BASIC subscription — not a real user)
**RapidAPI proxy secret:** set in Cloudflare (`RAPIDAPI_PROXY_SECRET` secret, deployed 2026-07-27)

## Mi ez

`md2json` — egy termék: statikus `POST /v1/parse` API, ami **Markdown-ot strukturált JSON-né alakít** (Frontmatter + GFM + heading tree + tables + tasklists + code blocks + links + paragraphs).
- Gyors: p95 < 150 ms, Cloudflare Workers free tier.
- License: MIT stack (`remark` család) — nincs DB, nincs fizetős upstream.
- Teljes önálló ciklus: kutatás → deploy → **publish kész** → mérés folyamatban (Day 0/14).

## Hol tartunk

| Lépés | Állapot |
|---|---|
| 1. Piackutatás (`research.md`) | ✅ Kész — GO döntés 16/20 pont |
| 2. Validáció (42 gyenge eredmény a RapidAPI-n) | ✅ Kész |
| 3. Spec (OpenAPI 3.0 most él endpoint-on) | ✅ Kész |
| 4. Implementáció (TypeScript, remark stack) | ✅ Kész |
| 5. Tesztelés (Vitest, `unstable_dev`) | ✅ **31/31 zöld** |
| 6. Deploy (Cloudflare Workers) | ✅ **Production live, smoke zöld** |
| 7. Mérés (subs, latency, errors) | ⏳ *Nem indult — publish-től 14 nap* |
| 8. Iteráció | ⏳ *A 14 napos mérés alapján* |
| 9. Új projekt | ⏳ *Pivot csak akkor, ha <5 subs 14 nap után* |

## Fájlok listája (aktuális)

**Source (`src/`, 12 fájl):**
- `src/index.ts` — router + endpoint handlers (parse, notify, healthz, landing, openapi)
- `src/parser.ts` — a Markdown → JSON core (278 sor)
- `src/rateLimit.ts` — in-memory per-key token bucket (100/day soft cap)
- `src/auth.ts` — checkAuth + isPublicPath (fail-CLOSED production-ban)
- `src/errors.ts` — ApiError + stabil error kódok (400/401/413/422/429/500)
- `src/env.ts` — Env interface (NOTIFY_KV?: KVNamespace)
- `src/html.d.ts` — TS module deklaráció a `*.html` Text importokhoz
- `src/yaml.d.ts` — TS module deklaráció a `*.yaml`/`*.yml` importokhoz
- `src/landing.html` — Wrangler Text module-szolgáltatott majestic dark landing (12186 byte, particle canvas, gold accents, Playfair Display serif h1, glass-morphism, scroll-reveal)
- `src/landing.ts` — re-export `import landingHtml from "./landing.html"`
- `src/openapi.yaml` — OpenAPI 3.0 spec, Wrangler Text module-ként publikálva (`/openapi.yaml` endpoint)
- `src/openapi.ts` — re-export

**Tests (`test/`, 4 fájl):**
- 31/31 zöld (parser, rateLimit, router, integration)
- `unstable_dev` Wrangler pipeline (`vitest.config.ts`)

**Config:**
- `wrangler.toml` — `[env.production]` blokk, `[[rules]] type="Text" globs=["**/*.yaml"]` a YAML Text-module-hez
- `biome.json` — `!src/*.html` exclude (különben a HTML `<script>` blockra `useArrowFunction` hibát jelez)
- `tsconfig.json` — strict mode, `noUncheckedIndexedAccess: true`
- `vitest.config.ts` — Wrangler pipeline
- `package.json` — MIT, type=module, scripts (`dev / deploy / test / typecheck / lint / format / check`)

**Docs:**
- `README.md` — fejlesztői doks (endpoints, auth, deploy, project layout, OpenAPI ref, roadmap)
- `research.md` (parent dir) — piackutatás
- `docs/openapi.yaml` — referencia OpenAPI spec (validálva js-yaml-lal)
- `docs/rapidapi-listing.md` — copy-paste copy a RapidAPI Provider dashboardra (title, description, tags, pricing 3 opció), Option A javasolt ($0/$9/$29)
- `docs/operations.md` — ops runbook (monitoring, alerting, error triázás, admin/teardown lépések)
- `docs/launch-checklist.md` — go-live checklist + day-14 decision gate
- `docs/deploy.md` — phase A/B/C deploy dokumentáció

**Skill-ek (telepítve, elérhető):**
- `~/.agents/skills/copywriting` — PAS/AIDA copywriting framework (3K installs) — landing copy tovább boostolásához
- `~/.agents/skills/cloudflare-workers` + `rapidapi` — Membrane CLI alapú (most nem használjuk, Wrangler önmagában jobban megy)

## Konkretizáció (amit azonnal látsz, ha belép)

1. **A Working tree clean** — minden önálló lépés kész és tesztelve.
2. **Production live-on, de publish-előtt** — az URL a `md2json-dev.workers.dev` Workers aldomainen él, de még **nincs a RapidAPI Hub-on**. Tehát a befejezéshez emberi lépés kell.

## Emberi lépések a publish-ig (egyetlen flow)

1. **RapidAPI provider account** létrehozása (vagy belépés) — `https://rapidapi.com/auth/login`
2. **Új API regisztrálása**: `https://rapidapi.com/provider` → "Add new API"
   - Title: `md2json` (a `docs/rapidapi-listing.md` elején lévő hosszú leírás copy-paste)
   - Description, tags, sample req/res bemásolva a fájlból
   - Base URL: `https://md2json-prod.md2json-dev.workers.dev`
3. **RapidAPI ad egy Proxy Secretet** a provider dashboardon. Ennek értékét a Cloudflare-on is beállítjuk:
   ```powershell
   cd C:\Users\bodor\projects\md2json
   npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET
   # paste a RapidAPI-tól kapott secretet a prompt-ba
   npx wrangler deploy --env production
   ```
   **FONTOS:** Jelenleg egy saját generált 64-char hex placeholder van a `RAPIDAPI_PROXY_SECRET` helyén. A RapidAPI-tól kapott sajátjával kell kicserélni a 401-ek elkerüléséhez.
4. **Pricing tier véglegesítés**: 3 opció közül választás (Option A javasolt: BASIC $0 / PRO $9 / ULTRA $29)
5. **Listing publikálás**: "Publish" gomb a RapidAPI oldalán
6. Opuscionálisan custom domain (majd később)

## Day 0 → Day 14 döntési gate (mit teszünk a jövő session-ben)

A `research.md` Phase 5-ös gate: 14 nap múlva a RapidAPI subscribers szám dönt:
- **`>= 5 subscribers`** → continue: v1.1 implementáció (full `ast` Pro tier-re, custom schemas v2, organic marketing)
- **`2-4 subscribers`** → listing copy polish, Reddit/HN post (`/docs/operations.md` "weekly review" szekció)
- **`0-1 subscribers`** → pivot: új piackutatás, új niche

## Mit NE nyúlj hozzá / fontos invariánsok

- **`src/landing.html` formátuma**: Wrangler Text module-ként `import landingHtml from "./landing.html"` tölti be — NE használj `?raw` suffixot (Wrangler bundle-hiba).
- **`RAPIDAPI_PROXY_SECRET` soha ne kerüljön gitbe** — csak `wrangler secret put` vagy `wrangler kv key get` környezetben.
- **`biome.json` `!src/*.html` exclude** maradjon — különben a Biome HTML-t lintel, és a `<script>` blokk belső JS-re `useArrowFunction` hibát dob.
- **`src/openapi.yaml` ↔ `docs/openapi.yaml` szinkron** — a `src/`-ben user bundle, a `docs/` elérhető referencia. Ha bármelyiket módosítod, a másikat is frissítsd.
- **`notFound` route (catch-all 404) ne tűnjön el** az `index.ts` végéről.
- **A landing a Wrangler Text module-on keresztül szolgál, nem Pages-en** — NE migráld Pages-re, mert a Workers `Text` rule olcsóbb és egyszerűbb.
- **KV namespace ID**: `3196dff92fb04bcb87d64a47f49783e0` (`production-NOTIFY`). Ha bárki kitörli és újracsinálja, frissíteni kell a `wrangler.toml`-ban.

## Fegyvertár parancsok (gyors referenciaként)

```bash
# Lokaliz dev
cd C:\Users\bodor\projects\md2json
npm run dev                # wrangler dev on localhost:8787

# Teljes quality gate
npm run check              # typecheck + lint + test

# Deploy élesbe (KV binding + rules + secret mind a wrangler.toml-ból jön)
npx wrangler deploy --env production

# Secret rotation / beállítás
npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET

# Tail
npx wrangler tail md2json-prod

# KV inspect (a Wrangler CLI néha nem listáz — Worker runtime felőli nézet megbízhatóbb)
npx wrangler kv namespace list
```

## Leggyakoribb hibaforrások (ha bejönnek)

- **`/v1/parse` 401-et ad a productionön, de nem RapidAPI-ról jön a hívás** → a placehorder secret miatt van, nincs összevetve a RapidAPI-éval → publish előtt a cserét mindenképp el kell végezni.
- **`/openapi.yaml` 404 deployment thre részről** → edge cache-előfordul. Cache-bustoló query (`?cb=1`) vagy 5s várakozás megoldja.
- **KV `wrangler kv key list` nem listáz** → ismert Wrangler 4.x eventual-consistency race; a Workers `self.get` megnyugtatóbb, és a `console.log` is bizonyítja a put-ot.
- **Biome `lint/complexity/useArrowFunction` hibát jelez a landing.html-en** → `biome.json` `!src/*.html` exclude kimaradt, pótold.

## Azonnal self-context restore

Ha a jövő session-ben visszatér valaki:
1. Ezt a fájlt olvasd.
2. `npm run check` — zöld kell legyen.
3. `npx wrangler whoami` — autentikálva kell lennie.
4. `https://md2json-prod.md2json-dev.workers.dev/healthz` — zöld.
5. Az emberi lépések a vízvonal felett vannak — a publish még nem történt meg, szóval a 14 napos mérés nem indult. Kérd meg a usert a **publish-ig hátralévő** emberi lépésekre (fent részletezve).
