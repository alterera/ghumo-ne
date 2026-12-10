"use server";

import { api, ApiError } from "@/lib/api/client";
import { getClientIp } from "@/lib/client-ip";

export async function submitEnquiryAction(input: {
  name: string;
  phone: string;
  email?: string;
  message: string;
  tripSlug?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    await api("/enquiries", {
      method: "POST",
      body: {
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || undefined,
        message: input.message.trim(),
        tripSlug: input.tripSlug,
      },
      clientIp: await getClientIp(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not send your message." };
  }
}
