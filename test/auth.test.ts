import { describe, expect, it } from "vitest";
import { checkAuth } from "../src/auth";
import { ApiError } from "../src/errors";

function makeHeaders(extra: Record<string, string> = {}): Headers {
  return new Headers(extra);
}

describe("checkAuth", () => {
  it("fails OPEN when not production and no secret set", () => {
    const env = { ENV: "development", VERSION: "test" };
    expect(() => checkAuth(makeHeaders(), env)).not.toThrow();
  });

  it("fails CLOSED (401) when production and no secret set", () => {
    const env = { ENV: "production", VERSION: "test" };
    expect(() => checkAuth(makeHeaders(), env)).toThrow(ApiError);
    let thrown: unknown;
    try {
      checkAuth(makeHeaders(), env);
    } catch (e) {
      thrown = e;
    }
    expect((thrown as ApiError).status).toBe(401);
    expect((thrown as ApiError).code).toBe("unauthorized");
  });

  it("fails CLOSED (401) when production secret set but header missing", () => {
    const env = { ENV: "production", VERSION: "test", RAPIDAPI_PROXY_SECRET: "s" };
    expect(() => checkAuth(makeHeaders(), env)).toThrow(ApiError);
  });

  it("fails CLOSED (401) when secret mismatch", () => {
    const env = { ENV: "production", VERSION: "test", RAPIDAPI_PROXY_SECRET: "s" };
    expect(() => checkAuth(makeHeaders({ "X-RapidAPI-Proxy-Secret": "wrong" }), env)).toThrow(
      ApiError,
    );
  });

  it("succeeds when secret matches in production", () => {
    const env = { ENV: "production", VERSION: "test", RAPIDAPI_PROXY_SECRET: "s" };
    expect(() => checkAuth(makeHeaders({ "X-RapidAPI-Proxy-Secret": "s" }), env)).not.toThrow();
  });

  it("fails OPEN when secret is unset in non-production even if header provided", () => {
    const env = { ENV: "development", VERSION: "test" };
    expect(() =>
      checkAuth(makeHeaders({ "X-RapidAPI-Proxy-Secret": "anything" }), env),
    ).not.toThrow();
  });
});

describe("isPublicPath", () => {
  it("returns true for /healthz and /", async () => {
    const mod = await import("../src/auth");
    expect(mod.isPublicPath("/healthz")).toBe(true);
    expect(mod.isPublicPath("/")).toBe(true);
    expect(mod.isPublicPath("/v1/parse")).toBe(false);
  });
});
