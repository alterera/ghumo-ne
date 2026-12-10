"use server";

import { api, ApiError } from "@/lib/api/client";
import { getClientIp } from "@/lib/client-ip";

/** Opt-in to trip updates on WhatsApp (website pop-up). */
export async function subscribeAction(input: { phone: string; name?: string }): Promise<{ ok: boolean; error?: string }> {
  const phone = input.phone.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: "Enter a valid 10-digit mobile number." };
  try {
    await api("/subscribers", { method: "POST", body: { phone, name: input.name?.trim() || undefined, source: "popup" }, clientIp: await getClientIp() });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not save your number. Please try again." };
  }
}
