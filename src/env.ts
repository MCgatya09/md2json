/**
 * Cloudflare Worker bindings + env vars, shared between modules.
 */
export interface Env {
  ENV: string;
  VERSION: string;
  RAPIDAPI_PROXY_SECRET?: string;
  NOTIFY_KV?: KVNamespace;
}
