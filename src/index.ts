import { checkAuth, isPublicPath } from "./auth";
import type { Env } from "./env";
import { ApiError, Errors, errorResponse } from "./errors";
import { landingHtml } from "./landing";
import { openapiYaml } from "./openapi";
import { defaultOptions, type ParseOptions, parseMarkdown } from "./parser";
import { throwIfRateLimited } from "./rateLimit";

const MAX_BODY_BYTES = 256 * 1024; // 256 KB

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    try {
      return await route(request, env);
    } catch (err) {
      if (err instanceof ApiError) return errorResponse(err);
      // Never leak internal details.
      console.error("unhandled", err);
      return errorResponse(Errors.internal());
    }
  },
};

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  // CORS preflight
  if (request.method === "OPTIONS") {
    return cors(new Response(null, { status: 204 }));
  }

  if (request.method === "GET" && pathname === "/") {
    return cors(
      new Response(landingHtml, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=3600, s-maxage=86400",
        },
      }),
    );
  }

  if (request.method === "GET" && pathname === "/robots.txt") {
    // Block bots from indexing authenticated /v1/* paths; allow public paths.
    const body = "User-agent: *\nDisallow: /v1/\nAllow: /\nAllow: /healthz\nAllow: /openapi.yaml\n";
    return new Response(body, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=86400",
      },
    });
  }

  if (request.method === "GET" && pathname === "/healthz") {
    return cors(
      json({ ok: true, version: env.VERSION, time: Date.now() }, 200, {
        "cache-control": "no-store",
      }),
    );
  }

  if (request.method === "GET" && (pathname === "/openapi.yaml" || pathname === "/openapi.json")) {
    return cors(
      new Response(openapiYaml, {
        headers: {
          "content-type": "application/yaml; charset=utf-8",
          "content-disposition": 'inline; filename="openapi.yaml"',
          "cache-control": "public, max-age=3600, s-maxage=86400",
        },
      }),
    );
  }

  if (pathname === "/notify" && request.method === "POST") {
    return cors(await handleNotify(request, env));
  }

  if (pathname === "/v1/parse" && request.method === "POST") {
    if (!isPublicPath(pathname)) checkAuth(request.headers, env);
    throwIfRateLimited(request.headers);
    return cors(await handleParse(request));
  }

  return cors(
    json({ error: "not_found", message: `No route for ${request.method} ${pathname}` }, 404),
  );
}

async function handleParse(request: Request): Promise<Response> {
  // Determine content type and extract markdown + options.
  const ct = request.headers.get("content-type") ?? "";

  let markdown = "";
  let options: ParseOptions = { ...defaultOptions };

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    throw Errors.invalidInput("Body is not valid UTF-8 text");
  }
  if (raw.length === 0) throw Errors.invalidInput("Empty body");
  if (raw.length > MAX_BODY_BYTES) throw Errors.oversized(MAX_BODY_BYTES);

  if (ct.includes("application/json")) {
    let payload: { markdown?: string; options?: Partial<ParseOptions> };
    try {
      payload = JSON.parse(raw) as { markdown?: string; options?: Partial<ParseOptions> };
    } catch {
      throw Errors.invalidInput("Invalid JSON body");
    }
    if (typeof payload.markdown !== "string" || payload.markdown.length === 0) {
      throw Errors.invalidInput("`markdown` field is required and must be a non-empty string");
    }
    if (payload.markdown.length > MAX_BODY_BYTES) throw Errors.oversized(MAX_BODY_BYTES);
    markdown = payload.markdown;
    if (payload.options) {
      options = { ...defaultOptions, ...payload.options };
    }
  } else {
    // text/markdown or anything else: treat body as raw markdown.
    markdown = raw;
  }

  const result = parseMarkdown(markdown, options);
  return json(result);
}

async function handleNotify(request: Request, env: Env): Promise<Response> {
  let payload: { email?: unknown; _subject?: unknown };
  try {
    payload = (await request.json()) as { email?: unknown; _subject?: unknown };
  } catch {
    throw Errors.invalidInput("Invalid JSON body");
  }
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    throw Errors.invalidInput("`email` field is required and must be a valid email");
  }
  const subject = typeof payload._subject === "string" ? payload._subject : "md2json notify";
  const record = { email, subject, ts: Date.now() };
  console.log("notify_signup", record);
  if (env.NOTIFY_KV) {
    const key = `notify:${email.toLowerCase()}`;
    try {
      await env.NOTIFY_KV.put(key, JSON.stringify(record));
    } catch (err) {
      console.error("notify_kv_put_failed", err);
    }
  }
  return json({ ok: true });
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function cors(res: Response): Response {
  res.headers.set("access-control-allow-origin", "*");
  res.headers.set("access-control-allow-methods", "GET,POST,OPTIONS");
  res.headers.set(
    "access-control-allow-headers",
    "Content-Type,X-RapidAPI-Key,X-RapidAPI-Proxy-Secret,X-RapidAPI-User",
  );
  res.headers.set("access-control-max-age", "86400");
  return res;
}
