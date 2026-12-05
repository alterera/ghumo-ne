"use server";

import { destroySession, sendOtp, verifyOtp } from "@/lib/auth";

export async function requestOtpAction(phone: string) {
  return sendOtp(phone);
}

export async function verifyOtpAction(phone: string, code: string) {
  return verifyOtp(phone, code);
}

export async function logoutAction() {
  await destroySession();
}
