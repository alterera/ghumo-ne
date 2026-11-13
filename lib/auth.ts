import "server-only";
import { cookies } from "next/headers";

// MOCK AUTH. Replace sendOtp/verifyOtp with the WhatsApp OTP provider API, and
// replace the plain cookie with a signed/encrypted session (e.g. jose) before launch.

export const SESSION_COOKIE = "gn_session";
export const DEV_OTP = "123456";

export async function sendOtp(phone: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: "Enter a valid 10-digit mobile number." };
  // TODO: call WhatsApp OTP API here.
  return { ok: true };
}

export async function verifyOtp(phone: string, code: string): Promise<{ ok: boolean; error?: string }> {
  if (code !== DEV_OTP) return { ok: false, error: "That code is not correct. Try again." };
  const jar = await cookies();
  jar.set(SESSION_COOKIE, JSON.stringify({ phone }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return { ok: true };
}

export async function getSession(): Promise<{ phone: string } | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    return typeof s.phone === "string" ? { phone: s.phone } : null;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
