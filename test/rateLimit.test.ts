import { describe, expect, it } from "vitest";
import { checkRateLimit } from "../src/rateLimit";

// Note: the rate limiter uses module-scope state, so tests must be careful
// about ordering. We use unique keys per test to avoid cross-contamination.

describe("checkRateLimit", () => {
  it("allows first request under per-IP limit", () => {
    const ip = `ip-allow-${Math.random()}`;
    expect(checkRateLimit(null, ip).ok).toBe(true);
  });

  it("blocks the 11th request in a minute for the same IP", () => {
    const ip = `ip-block-${Math.random()}`;
    for (let i = 0; i < 10; i++) checkRateLimit(null, ip);
    const d = checkRateLimit(null, ip);
    expect(d.ok).toBe(false);
    expect(typeof d.retryAfter).toBe("number");
  });

  it("blocks the 101st request in a day for the same key", () => {
    const key = `key-block-${Math.random()}`;
    for (let i = 0; i < 100; i++) checkRateLimit(key, null);
    const d = checkRateLimit(key, null);
    expect(d.ok).toBe(false);
  });

  it("allows independent IP and key counters separately", () => {
    const a = `ind-ip-${Math.random()}`;
    const b = `ind-ip-${Math.random()}`;
    for (let i = 0; i < 9; i++) checkRateLimit(null, a);
    expect(checkRateLimit(null, b).ok).toBe(true); // different IP, unaffected
  });
});
