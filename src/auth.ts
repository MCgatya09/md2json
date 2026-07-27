import type { Env } from "./env";
import { Errors } from "./errors";

/**
 * In MVP, we verify X-RapidAPI-Proxy-Secret against a Workers secret.
 *
 * RapidAPI injects this header on every proxied request after validating the
 * subscriber's X-RapidAPI-Key. By checking it server-side we reject any
 * direct hit to the *.workers.dev URL that bypasses RapidAPI.
 *
 * If RAPIDAPI_PROXY_SECRET is not set, we fail OPEN in local dev only (when
 * ENV != "production") and fail CLOSED in production.
 */
export function checkAuth(headers: Headers, env: Env): void {
  const provided = headers.get("X-RapidAPI-Proxy-Secret");
  const expected = env.RAPIDAPI_PROXY_SECRET;
  const isProd = env.ENV === "production";

  // Public endpoints bypass auth entirely.
  // (handled in router; this fn is only called on protected endpoints.)

  if (!expected) {
    if (isProd) throw Errors.unauthorized();
    return; // local dev: skip
  }
  if (!provided || provided !== expected) {
    throw Errors.unauthorized();
  }
}

/**
 * Determine if the request path is a public endpoint (no auth needed).
 * Used by the router to short-circuit auth for /healthz etc.
 */
export function isPublicPath(path: string): boolean {
  return (
    path === "/healthz" ||
    path === "/" ||
    path === "/notify" ||
    path === "/openapi.yaml" ||
    path === "/openapi.json"
  );
}
