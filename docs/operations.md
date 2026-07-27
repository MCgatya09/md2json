# Operations runbook

Post-launch doki: mit mérj, mit figyelj, mit amikor hiba történik.

## 1. Napi monitoring (1 perc)

### RapidAPI provider dashboard
- `https://rapidapi.com/dashboard` -> md2json -> Analytics
- Subscribers count trend (fő KPI cél ≥5 a 14. napon)
- Recent API calls és success rate
- Pricing-tier migration count (BASIC -> PRO)

### Cloudflare Workers Analytics
- `https://dash.cloudflare.com` -> md2json-prod -> Analytics
- Per-endpoint request count és p95 latency
- Error rate cél < 1%
- p95 latency cél < 150 ms

### Cloudflare Workers Observability logs
- `npx wrangler tail --env production` (live stream)
- vagy dashboard `Real-time Logs` ablak
- Keresendő patternek:
  - `notify_signup` -> a `/notify` POST szignupok száma (kůzül `env.NOTIFY_KV` már létezik)
  - `notify_kv_put_failed` -> KV write hiba, ellenőrizni a binding-et
  - `unhandled` -> aggasztó, cast retry-ol nagyon kell
  - `rate_limited` -> 429 count, ha sokkal növelni a kvóta-t

## 2. Heti review

Minden héten egyszer:
- Subscribers delta (ennyi új feliratkozó)
- Paid vs free tier ratio
- Top error codes count
- p95 latency trend
-_third party discovery (Google "markdown to json" + RapidAPI search rank)

Ha subscribers nő: nincs teendő, folytatás.
Ha subscribers stagnál (`0` 7 napig):
  1. listing copy A/B finomítás
  2. organic post (Reddit r/webdev, HN "Show HN", dev.to) — 3-4 óra
  3. SEO: md2json `<title>`, meta description tuning

## 3. Alerting setup (opcionális, post-launch)

Cloudflare Workers `Cron Triggers` + egyéni validator Worker:
- Napi 1x meghívja a `/healthz` és `/v1/parse` és ha nincs 200, email-t küld (KV-ba loggal).
- Legegyszerűbb: Cloudflare `Workers Analytics Alerts` API (ingyenes) -> webhook email-re.

Ezt az M2-ben tesszük be (egyezős statikus pénzügyi döntést nem igényel).

## 4. Súlyos hibás esetek

### 429 rate_limited hirtelen megugrás
- KV-nézd meg: `npx wrangler kv key list --binding=NOTIFY_KV --env production`
- Ha egy kulcs密集 -> egy user abúzus. Abstract-kulcs rate limit szigoritása. A `rateLimit.ts` `100 req/day per-key` szükséges lehet csökkenteni.
- Másrészt: ha mindenkinek 429-at küldünk, lehet a Workers free tier globális kvótája (100k/day) elfogyott.

### 500 internal hiba
- `wrangler tail --env production` és look for `unhandled` console error
- Legvalószínűbb okok:
  - parser edge case (pl. hatalmas deeply-nested MD, vagy nagyon besar MD) — limitáljuk a body méretét (256 KB OK)
  - `gray-matter` szintaktikai hiba egy YAML frontmatter-ben — jelenleg可能导致 crash
  - Wrangler env-kulcs hiány: `RAPIDAPI_PROXY_SECRET` nincs beállítva -> 401 helyett 500 lehet, ha env=production

### 401 unauthorized hirtelen megugrás
- RapidAPI proxy secret mismatch: biztos, hogy a `RAPIDAPI_PROXY_SECRET` secret nem változott-e.
- Másrészt: RapidAPI test mode direct hit a workers.dev URL-re (ha a RapidAPI Provider config-ben lévő base URL rossz).

### DNS / workers.dev elérés
- Ha Cloudflare partial outage van: RapidAPI subscribers számára az API down jelent (és a RapidAPI dashboardon error rate ugrik).
- Megoldás: várj (Cloudflare státusz: `https://www.cloudflarestatus.com/`).

## 5. Admin lépések

### KV írás törlése (GDPR / cleanup)
```bash
# Minta: egy bizonyos email teljes eltávolítása
npx wrangler kv key delete --binding=NOTIFY_KV --env production "notify:user@example.com"
# Vagy teljes törlés (DESTRUCTIVE):
# npx wrangler kv namespace delete --env production <namespace_id>
```

### Secret rotation
```bash
# Új RapidAPI proxy secret generálása (RapidAPI Provider dashboardon)
npx wrangler secret put --env production RAPIDAPI_PROXY_SECRET
# Wrangler kérdezni fogja a value-t, paste stdin-ről
npx wrangler deploy --env production
```

### Redirect / útvonal megváltoztatás
- `src/index.ts` `route()` függvényben módosítsd az endpoint route match-et.
- Pl. ha `v1/parse` helyett jövőre `v2/parse` lesz: add hozzá Ugyanúgy v1-et egyelökre backward compat-kel (vagy `301` új verzióra deprecate üzenettel).

## 6. Skálázás (ha 5+ subscribers és megtérülés látszik)

- **Workers Paid ($5/mo)** — 10M req/day limit + 30s CPU (a 10ms helyett). Költség alacsony, megéri ha >1000 req/day stabilize.
- **KV write-noise cache**: Cloudflare cache-on `/v1/parse` response 60s expire-vel egy `Cache-Control` headerrel. De ez felülírja az `options`-öket, óvatosan.

## 7. Iteration láncolat

```
ship MVP ─┬─ milyen 14 nap múlva?
          ├─ >=5 subs ─> iteráció v1.1: full AST tier + custom schemas
          ├─ <5 subs ─> listing/SEO fix, then mérés újra 14 napig
          └─ 0 subs ─> pivot vagy váltás (ld. következő projekt kategória)
```
