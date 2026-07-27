import { Errors } from "./errors";

/**
 * Minimal in-runtime rate limiter using CF Workers' global scope.
 * NOT durable across isolate restarts; for soft MVP cap only.
 *
 * Limits:
 *   - per key (X-RapidAPI-User):  100 req / day   (rolling 24h window)
 *   - per IP (CF-Connecting-IP):  10 req / minute (rolling 60s window)
 *
 * The hard backstop is the Cloudflare Workers free tier daily cap of 100k
 * requests globally. To prevent a single abuser from exhausting the global
 * quota we ALSO enable CF's built-in rate limiting rules on the dashboard
 * (recommended: 600 req/min per IP, simply block); that's documented in
 * docs/deploy.md and configured outside the code.
 */

interface Bucket {
  count: number;
  resetAt: number; // epoch ms
}

const KEY_LIMIT = 100; // per key per day
const IP_LIMIT = 10; // per IP per minute

// Two separate maps; for a Workers isolate we can keep these in module scope
// since a given isolate is reused across many requests.
const keyBuckets = new Map<string, Bucket>();
const ipBuckets = new Map<string, Bucket>();

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

// Best-effort cleanup to keep memory bounded: drop expired entries on each run.
function cleanup(map: Map<string, Bucket>, now: number) {
  if (map.size < 200) return; // cheap path; cap memory in MVP
  for (const [k, b] of map) {
    if (b.resetAt <= now) map.delete(k);
  }
}

export interface RateLimitDecision {
  ok: boolean;
  retryAfter?: number; // seconds
}

export function checkRateLimit(key: string | null, ip: string | null): RateLimitDecision {
  const now = Date.now();
  cleanup(ipBuckets, now);
  cleanup(keyBuckets, now);

  // Per-IP minute bucket.
  if (ip) {
    const b = ipBuckets.get(ip);
    if (!b || b.resetAt <= now) {
      ipBuckets.set(ip, { count: 1, resetAt: now + MIN_MS });
    } else {
      b.count += 1;
      if (b.count > IP_LIMIT) {
        return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
      }
    }
  }

  // Per-key daily bucket.
  if (key) {
    const b = keyBuckets.get(key);
    if (!b || b.resetAt <= now) {
      keyBuckets.set(key, { count: 1, resetAt: now + DAY_MS });
    } else {
      b.count += 1;
      if (b.count > KEY_LIMIT) {
        return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
      }
    }
  }

  return { ok: true };
}

export function throwIfRateLimited(headers: Headers): void {
  // X-RapidAPI-User is set by RapidAPI to a per-subscriber id (opaque string).
  const key = headers.get("X-RapidAPI-User");
  const ip = headers.get("CF-Connecting-IP") ?? headers.get("X-Forwarded-For");
  const d = checkRateLimit(key, ip);
  if (!d.ok) {
    throw Errors.rateLimited(d.retryAfter ?? 60);
  }
}
