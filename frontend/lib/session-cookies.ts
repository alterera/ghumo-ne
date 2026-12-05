// Shared by proxy.ts and lib/auth.ts — must not import "server-only" or next/headers.
import type { ApiTokenPair } from "./api/types";

export const ACCESS_COOKIE = "gn_at";
export const REFRESH_COOKIE = "gn_rt";

export type TokenClaims = { sub: string; phone: string; role: "CUSTOMER" | "STAFF" | "ADMIN"; exp: number };

type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
};

const base = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" } as const;

/**
 * Reads the JWT payload for routing and UI decisions only.
 * The signature is verified by the API on every request that uses the token.
 */
export function readClaims(token: string | undefined): TokenClaims | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const claims = JSON.parse(json) as TokenClaims;
    return typeof claims.sub === "string" && typeof claims.exp === "number" ? claims : null;
  } catch {
    return null;
  }
}

/** True when the token is missing, invalid, or expires within `skewSeconds`. */
export function isExpiring(token: string | undefined, skewSeconds = 60): boolean {
  const claims = readClaims(token);
  return !claims || claims.exp * 1000 - Date.now() < skewSeconds * 1000;
}

export function sessionCookies(tokens: ApiTokenPair): [string, string, CookieOptions][] {
  const seconds = (iso: string) => Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000));
  return [
    [ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: seconds(tokens.accessTokenExpiresAt) }],
    [REFRESH_COOKIE, tokens.refreshToken, { ...base, maxAge: seconds(tokens.refreshTokenExpiresAt) }],
  ];
}

/** First-touch ad attribution (utm_* from the landing URL), attached to bookings. */
export const UTM_COOKIE = "gn_utm";
export const UTM_MAX_AGE = 60 * 60 * 24 * 30;
