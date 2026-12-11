"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { api, ApiError } from "@/lib/api/client";
import { getClientIp } from "@/lib/client-ip";
import { CacheTags } from "@/lib/api/config";
import type { ApiBooking } from "@/lib/api/types";
import { getFreshAccessToken } from "@/lib/auth";
import { UTM_COOKIE } from "@/lib/session-cookies";

export type CreateBookingInput = {
  tripSlug: string;
  departureId: string;
  travellers: number;
  name: string;
  email?: string;
  notes?: string;
  /** Names of the other travellers, if given (the contact is the first traveller). */
  companions?: string[];
};

export type CreateBookingResult =
  | { ok: true; reference: string; totalAmountPaise: number; holdExpiresAt: string | null }
  | { ok: false; error: string; needsLogin?: boolean };

export async function createBookingAction(input: CreateBookingInput): Promise<CreateBookingResult> {
  const token = await getFreshAccessToken();
  if (!token) return { ok: false, needsLogin: true, error: "Please verify your WhatsApp number to continue." };

  const jar = await cookies();
  let utm: { source?: string; medium?: string; campaign?: string } = {};
  try {
    utm = JSON.parse(jar.get(UTM_COOKIE)?.value ?? "{}");
  } catch {
    utm = {};
  }

  try {
    const booking = await api<ApiBooking>("/bookings", {
      method: "POST",
      token,
      clientIp: await getClientIp(),
      body: {
        departureId: input.departureId,
        travellersCount: input.travellers,
        contactName: input.name.trim(),
        contactEmail: input.email?.trim() || undefined,
        customerNotes: input.notes?.trim() || undefined,
        travellers: [input.name, ...(input.companions ?? [])]
          .map((n) => n.trim())
          .filter((n) => n.length >= 2)
          .slice(0, input.travellers)
          .map((fullName) => ({ fullName })),
        utmSource: utm.source,
        utmMedium: utm.medium,
        utmCampaign: utm.campaign,
      },
    });
    // Show the new seat count to this visitor straight away.
    updateTag(CacheTags.trip(input.tripSlug));
    updateTag(CacheTags.trips);
    return {
      ok: true,
      reference: booking.reference,
      totalAmountPaise: booking.totalAmountPaise,
      holdExpiresAt: booking.holdExpiresAt,
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return { ok: false, needsLogin: true, error: "Your session expired. Please verify your number again." };
    }
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not place the booking. Please try again." };
  }
}

export async function cancelBookingAction(reference: string): Promise<{ ok: boolean; error?: string }> {
  const token = await getFreshAccessToken();
  if (!token) return { ok: false, error: "Please log in again." };
  try {
    await api(`/bookings/${encodeURIComponent(reference)}/cancel`, { method: "POST", token });
    updateTag(CacheTags.trips);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not cancel the booking." };
  }
}
