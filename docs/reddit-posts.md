# Reddit post copy — md2json Day 0 marketing

Two posts, one per subreddit. Paste the body verbatim under the title shown.
Follow each sub's rules: r/automation allows text posts any day; r/webdev has a
"Showoff Saturday" / "Promo Wednesday" thread — post in those threads if the
front page rejects direct self-promo.

---

## Post 1 — r/automation

**Title** (max 300 chars):
```
I built a free API that converts Markdown into structured JSON in one call — frontmatter, GFM tables, tasklists and a heading tree, on the edge. Here's why and how I'm using it.
```

**Body**:
```
I kept hitting the same shape of problem in automation pipelines: I had Markdown
coming out of GitHub READMEs, Notion exports, CMS drafts, Obsidian vaults — and
the next tool in the chain wanted JSON, not a big string. I was hand-writing
tiny parsers in Python and JS every time, and every time one of them broke on
edge cases: nested lists, GFM tasklists with [x] state, YAML frontmatter,
tables whose headers had special chars.

So I shipped a single endpoint that does it once and does it properly.

# What it returns

POST a Markdown body, get back:

- `frontmatter` — parsed YAML/TOML metadata block
- `title` — first H1 (or frontmatter title override)
- `headings[]` — flat list with level + text + slug
- `sections[]` — hierarchy-aware tree, ready for RAG chunking
- `lists[]` and `tasklists[]` — tasklists include the `checked: true/false` state
- `tables[]` — GFM tables returned as JSON arrays with header-keyed rows
- `codeBlocks[]`, `links[]`, `paragraphs[]`
- optional `ast` — full mdast if you need it

# Why I built it as an API instead of a library

Two reasons:

1. **Same parser in every tool.** My n8n flow, my Python ingestion script and
   my static-site generator all call one URL with one shape. No three copies of
   the same regex maintenance nightmare.
2. **Zero state to manage.** It's a stateless Cloudflare Workers function.
   Cold start is ~16ms; no DB, no auth server, no proxy to babysit.

# Differentiator vs what already exists

There's one direct competitor on RapidAPI (markdown-to-json), been up for
years, 1 subscriber, no rating. It doesn't do frontmatter, doesn't advertise
GFM, doesn't build a heading tree. The adjacent converter (Anything-to-MD)
goes the other direction — anything -> Markdown — and charges $10-$99/mo.
So there's a gap on the structured-JSON-output side for the Markdown-first
developer, and that's the one I'm trying to fill.

# Stack, since someone always asks

TypeScript + `unified`/`remark-parse`/`remark-gfm`/`remark-frontmatter` +
`gray-matter`. All MIT. Bundled with Wrangler. 31 integration tests via
Vitest's `unstable_dev` pipeline. Repo is open, link at the bottom.

# Free tier shape

- 100 req/day per RapidAPI key, hard-capped, no overage
- p95 latency goal < 150ms
- 256 KB body cap
- That's enough to drive an actual workflow without a credit card

# Where to try it

- API listing (free key, takes 30 seconds): see below
- Open source repo with a full README, OpenAPI spec and deploy notes: see below

I'm in the middle of a 14-day validation cycle, so if something's broken or
the schema's missing a field you need, drop a GitHub issue — I read all of them.

RapidAPI listing: https://rapidapi.com/bodormiki09/api/md2json
GitHub repo: https://github.com/MCgatya09/md2json
```

---

## Post 2 — r/webdev

**Title** (max 300 chars):
```
Open-sourced a small Markdown -> JSON API I kept needing in static-site and docs pipelines. GFM tables, YAML frontmatter, tasklists and a heading tree, free tier on RapidAPI.
```

**Body**:
```
Sharing because I think the shape of the problem is common for web devs who
touch docs, SSG, headless CMS, or anything that ends up reading Markdown.

## The problem

You have Markdown. The next tool in the chain wants JSON. The obvious answers
(remark, gray-matter, marked) are great, but each of them gives you a different
shape — and copying the same frontmatter+headings+tables extraction logic into
three projects gets old.

## What I shipped

A single `POST /v1/parse` endpoint that takes Markdown (raw body or a JSON
envelope with options) and returns a stable JSON envelope:

- frontmatter, title, headings
- hierarchy-aware `sections` tree (good for RAG chunking)
- GFM tables as header-keyed row arrays
- tasklists with the `checked` state preserved
- code blocks, links, paragraphs
- optional full mdast under `ast`

## Where it runs

Stateless on Cloudflare Workers. ~16ms cold start, MIT stack on top of the
`remark` family, no DB, no upstream dependency. Open-sourced.

## Pricing

- Free: 100 calls/day per key, hard-capped. Enough to drive a hobby SSG.
- PRO $9/mo: 10k calls/day
- ULTRA $29/mo: 100k calls/day

## Try it

- Live API (free key, 30 seconds): https://rapidapi.com/bodormiki09/api/md2json
- Source + OpenAPI spec + deploy notes: https://github.com/MCgatya09/md2json

I'm running a 14-day validation. If you find a Markdown edge case the parser
gets wrong, file a GitHub issue — I'll fix it before the cycle ends.
```

---

## Posting order (suggested)

1. Post **r/automation** first. It's smaller and more forgiving to text self-promo.
2. Wait ~24h. If r/automation gets >10 upvotes or any comment, post **r/webdev**
   the next day framed as a follow-up rather than a fresh sell.
3. If r/automation sits at 0-1 score after 24h, the discoverability problem is
   not the post but the sub itself; try r/SideProject or r/InternetIsBeautiful
   instead and skip r/webdev for now.

## Notes

- Both posts link to GitHub *and* RapidAPI. The GitHub link satisfies Reddit's
  preference for "show me the code first, the product second"; the RapidAPI link
  is the actual funnel for the 14-day subscriber count.
- Do **not** use a brand-new Reddit account for these posts, especially in
  r/webdev. The sub auto-filters accounts under ~30 days old and <50 karma.
  If you don't have one, asking a friend with an established account to cross-
  post is more effective than a fresh self-post.
- Reply to every comment within the first 3 hours — early replies dramatically
  help ranking.
