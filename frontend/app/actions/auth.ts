"use server";

import { destroySession, homeFor, sendOtp, verifyOtp } from "@/lib/auth";

export async function requestOtpAction(phone: string) {
  return sendOtp(phone);
}

/**
 * Verifies the code and starts the session. Returns where to go next: the requested
 * page, or the user's home (admin panel for the team, account page for customers).
 */
export async function verifyOtpAction(phone: string, code: string, next: string | null) {
  const res = await verifyOtp(phone, code);
  if (!res.ok || !res.user) return { ok: false as const, error: res.error ?? "Verification failed." };
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const isStaff = res.user.role !== "CUSTOMER";
  // A customer cannot use the admin panel even if a link pointed there.
  const target = safeNext && (isStaff || !safeNext.startsWith("/admin")) ? safeNext : homeFor(res.user.role);
  return { ok: true as const, redirectTo: target };
}

export async function logoutAction() {
  await destroySession();
}
