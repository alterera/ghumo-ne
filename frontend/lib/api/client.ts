import "server-only";
import { API_URL } from "./config";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  /** Abort after this many ms (default 10s). */
  timeoutMs?: number;
  /** The visitor's IP (see lib/client-ip.ts), so the API rate-limits per visitor. */
  clientIp?: string;
};

/**
 * Headers proving the call comes from our own servers. INTERNAL_API_SECRET is a server-only
 * variable (no NEXT_PUBLIC_ prefix), so it never reaches the browser.
 */
export function internalHeaders(clientIp?: string): Record<string, string> {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) return {};
  return clientIp ? { "x-internal-secret": secret, "x-client-ip": clientIp } : { "x-internal-secret": secret };
}

/**
 * Server-side fetch to the API. Unwraps `{ data }`, throws ApiError with the API's
 * human-readable message on failure. Never call from client components.
 */
export async function api<T>(
  path: string,
  { method = "GET", body, token, timeoutMs = 10_000, clientIp }: Options = {},
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json", ...internalHeaders(clientIp) };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError(503, "We could not reach our servers. Please try again in a moment.");
  }

  if (res.status === 204) return undefined as T;
  const json = (await res.json().catch(() => null)) as
    | { data?: T; message?: string | string[]; requestId?: string }
    | null;

  if (!res.ok) {
    const message = Array.isArray(json?.message) ? json.message[0] : json?.message;
    throw new ApiError(res.status, message ?? "Something went wrong. Please try again.", json?.requestId);
  }
  return json?.data as T;
}

/** For list endpoints that return `{ data, meta }`. */
export async function apiPage<T>(path: string, token: string) {
  const res = await fetch(`${API_URL}/v1${path}`, {
    headers: { accept: "application/json", authorization: `Bearer ${token}`, ...internalHeaders() },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new ApiError(res.status, "Could not load data.");
  return (await res.json()) as { data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } };
}
