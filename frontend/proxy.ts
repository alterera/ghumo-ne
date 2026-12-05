import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { API_URL } from "@/lib/api/config";
import type { ApiTokenPair } from "@/lib/api/types";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  UTM_COOKIE,
  UTM_MAX_AGE,
  isExpiring,
  readClaims,
  sessionCookies,
} from "@/lib/session-cookies";

/**
 * 1. Keeps the session alive: when the access token is missing or about to expire and a
 *    refresh token exists, rotate them before the page renders.
 * 2. Guards private areas (optimistic — the API enforces access on every call).
 * 3. Remembers which ad brought the visitor (utm_* parameters, first touch, 30 days).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let rotated: ApiTokenPair | null = null;
  let clear = false;

  if (refresh && isExpiring(access)) {
    try {
      const res = await fetch(`${API_URL}/v1/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken: refresh }),
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) {
        rotated = ((await res.json()) as { data: ApiTokenPair }).data;
        access = rotated.accessToken;
        // Make the new tokens visible to Server Components rendering this same request.
        request.cookies.set(ACCESS_COOKIE, rotated.accessToken);
        request.cookies.set(REFRESH_COOKIE, rotated.refreshToken);
      } else if (res.status === 401) {
        clear = true;
        access = undefined;
        request.cookies.delete(ACCESS_COOKIE);
        request.cookies.delete(REFRESH_COOKIE);
      }
    } catch {
      // API unreachable: carry on; pages render as signed-out where needed.
    }
  }

  const claims = isExpiring(access, 0) ? null : readClaims(access);
  const isAdminArea = pathname.startsWith("/admin");
  const isPrivate = isAdminArea || pathname.startsWith("/account");

  let response: NextResponse;
  if (isPrivate && !claims) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    response = NextResponse.redirect(url);
  } else if (isAdminArea && claims && claims.role === "CUSTOMER") {
    response = NextResponse.redirect(new URL("/account", request.url));
  } else {
    response = NextResponse.next({ request });
  }

  const utmSource = request.nextUrl.searchParams.get("utm_source");
  if (utmSource && !request.cookies.has(UTM_COOKIE)) {
    const pick = (k: string) => request.nextUrl.searchParams.get(k)?.slice(0, 100) || undefined;
    response.cookies.set(
      UTM_COOKIE,
      JSON.stringify({ source: utmSource.slice(0, 100), medium: pick("utm_medium"), campaign: pick("utm_campaign") }),
      { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: UTM_MAX_AGE },
    );
  }

  if (rotated) {
    for (const [name, value, options] of sessionCookies(rotated)) response.cookies.set(name, value, options);
  } else if (clear) {
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
  }
  return response;
}

export const config = {
  // Everything except static files, images, metadata files and route handlers.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|opengraph-image|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:jpg|jpeg|png|webp|avif|svg|ico)$).*)",
  ],
};
