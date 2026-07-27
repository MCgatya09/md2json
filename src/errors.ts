/**
 * Stable error codes used across the API.
 * Every error response is shaped like { error, message, retryAfter? }.
 */
export type ErrorCode =
  | "invalid_input"
  | "oversized_input"
  | "unauthorized"
  | "unprocessable"
  | "rate_limited"
  | "internal";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly retryAfter?: number;

  constructor(status: number, code: ErrorCode, message: string, retryAfter?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export function errorResponse(err: ApiError): Response {
  const body: Record<string, unknown> = { error: err.code, message: err.message };
  if (err.retryAfter !== undefined) body.retryAfter = err.retryAfter;
  return new Response(JSON.stringify(body), {
    status: err.status,
    headers: { "content-type": "application/json" },
  });
}

export const Errors = {
  invalidInput: (msg: string) => new ApiError(400, "invalid_input", msg),
  oversized: (max: number) => new ApiError(400, "oversized_input", `Body exceeds ${max} bytes`),
  unauthorized: () => new ApiError(401, "unauthorized", "Missing or invalid RapidAPI proxy secret"),
  unprocessable: (msg: string) => new ApiError(422, "unprocessable", msg),
  rateLimited: (retryAfter: number) =>
    new ApiError(429, "rate_limited", "Rate limit exceeded", retryAfter),
  internal: () => new ApiError(500, "internal", "Internal server error"),
};
