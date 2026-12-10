import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { api, ApiError } from "./api/client";
import { getClientIp } from "./client-ip";
import type { ApiTokenPair, ApiUser } from "./api/types";
import { ACCESS_COOKIE, REFRESH_COOKIE, isExpiring, readClaims, sessionCookies } from "./session-cookies";

export type Session = {
  userId: string;
  /** 10-digit national number, e.g. 9876543210 */
  phone: string;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
  accessToken: string;
};

const PHONE_RE = /^[6-9]\d{9}$/;

export async function sendOtp(phone: string): Promise<{ ok: boolean; error?: string }> {
  if (!PHONE_RE.test(phone)) return { ok: false, error: "Enter a valid 10-digit mobile number." };
  try {
    await api("/auth/otp/request", { method: "POST", body: { phone }, clientIp: await getClientIp() });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not send the code." };
  }
}

export async function verifyOtp(
  phone: string,
  code: string,
): Promise<{ ok: boolean; error?: string; user?: ApiUser }> {
  try {
    const result = await api<ApiTokenPair & { user: ApiUser }>("/auth/otp/verify", {
      method: "POST",
      body: { phone, code },
      clientIp: await getClientIp(),
    });
    await storeTokens(result);
    return { ok: true, user: result.user };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Verification failed." };
  }
}

/**
 * The current session, read from the access-token cookie.
 * proxy.ts refreshes the token before pages render, so an expired token here means "signed out".
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const jar = await cookies();
  const token = jar.get(ACCESS_COOKIE)?.value;
  if (!token || isExpiring(token, 0)) return null;
  const claims = readClaims(token)!;
  return {
    userId: claims.sub,
    phone: claims.phone.startsWith("91") ? claims.phone.slice(2) : claims.phone,
    role: claims.role,
    accessToken: token,
  };
});

/** Where to send someone right after they sign in, when no page was requested. */
export function homeFor(role: Session["role"]): string {
  return role === "CUSTOMER" ? "/account" : "/admin";
}

/**
 * For Server Actions: returns a valid access token, refreshing it if needed
 * (a visitor may keep the booking form open longer than the token lives).
 */
export async function getFreshAccessToken(): Promise<string | null> {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  if (access && !isExpiring(access, 30)) return access;

  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (!refresh) return null;
  try {
    const tokens = await api<ApiTokenPair>("/auth/refresh", {
      method: "POST",
      body: { refreshToken: refresh },
      clientIp: await getClientIp(),
    });
    await storeTokens(tokens);
    return tokens.accessToken;
  } catch {
    jar.delete(ACCESS_COOKIE);
    jar.delete(REFRESH_COOKIE);
    return null;
  }
}

export async function destroySession() {
  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    await api("/auth/logout", { method: "POST", body: { refreshToken: refresh } }).catch(() => undefined);
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

async function storeTokens(tokens: ApiTokenPair) {
  const jar = await cookies();
  for (const [name, value, options] of sessionCookies(tokens)) jar.set(name, value, options);
}
