import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Unstable_DevWorker } from "wrangler";
import { unstable_dev } from "wrangler";

type Json = Record<string, unknown>;

async function json(res: { json: () => Promise<unknown> }): Promise<Json> {
  return (await res.json()) as Json;
}

describe("router (dev worker — auth OPEN, ENV=development)", () => {
  let worker: Unstable_DevWorker;
  beforeAll(async () => {
    worker = (await unstable_dev("src/index.ts", {
      config: "wrangler.toml",
      experimental: { disableExperimentalWarning: true },
    })) as Unstable_DevWorker;
  });
  afterAll(async () => {
    await worker.stop();
  });

  it("/healthz returns ok without auth", async () => {
    const res = await worker.fetch("http://localhost/healthz", { method: "GET" });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.ok).toBe(true);
    expect(body.version).toBeDefined();
  });

  it("/v1/parse returns 200 for valid md (auth OPEN in dev)", async () => {
    const res = await worker.fetch("http://localhost/v1/parse", {
      method: "POST",
      headers: { "content-type": "text/markdown" },
      body: "# Hello World\n\nSome text here.",
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.success).toBe(true);
    const data = body.data as Record<string, unknown>;
    expect(data.title).toBe("Hello World");
  });

  it("/v1/parse rejects empty body (input validation before auth logic)", async () => {
    const res = await worker.fetch("http://localhost/v1/parse", {
      method: "POST",
      body: "",
    });
    expect(res.status).toBe(400);
    const body = await json(res);
    expect(body.error).toBe("invalid_input");
  });

  it("/v1/parse accepts application/json body shape", async () => {
    const res = await worker.fetch("http://localhost/v1/parse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ markdown: "# Json Mode", options: { gfm: true } }),
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    const data = body.data as Record<string, unknown>;
    expect(data.title).toBe("Json Mode");
  });

  it("/unknown returns 404", async () => {
    const res = await worker.fetch("http://localhost/nope", { method: "GET" });
    expect(res.status).toBe(404);
  });

  it("/openapi.yaml returns the OpenAPI spec as YAML", async () => {
    const res = await worker.fetch("http://localhost/openapi.yaml", { method: "GET" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")?.includes("yaml")).toBe(true);
    const body = await res.text();
    expect(body).toContain("openapi: 3.0.3");
    expect(body).toContain("/v1/parse");
  });

  it("OPTIONS returns 204 with CORS headers", async () => {
    const res = await worker.fetch("http://localhost/v1/parse", { method: "OPTIONS" });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("/notify records a valid email signup (200)", async () => {
    const res = await worker.fetch("http://localhost/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "tester@example.com", _subject: "md2json launch interest" }),
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.ok).toBe(true);
  });

  it("/notify rejects an invalid email (400)", async () => {
    const res = await worker.fetch("http://localhost/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email" }),
    });
    expect(res.status).toBe(400);
    const body = await json(res);
    expect(body.error).toBe("invalid_input");
  });

  it("/notify ignores auth (public path, no RapidAPI headers required)", async () => {
    const res = await worker.fetch("http://localhost/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "open@example.com" }),
    });
    expect(res.status).toBe(200);
  });
});
