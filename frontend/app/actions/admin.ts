"use server";

import { updateTag } from "next/cache";
import { api, ApiError } from "@/lib/api/client";
import { API_URL, CacheTags } from "@/lib/api/config";
import type { ApiAdminBooking, ApiAdminTrip } from "@/lib/api/types";
import { getFreshAccessToken } from "@/lib/auth";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function withToken<T>(fn: (token: string) => Promise<T>): Promise<Result<T>> {
  const token = await getFreshAccessToken();
  if (!token) return { ok: false, error: "Your session expired. Please log in again." };
  try {
    return { ok: true, data: await fn(token) };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Something went wrong." };
  }
}

export async function createTripAction(payload: Record<string, unknown>) {
  const res = await withToken((token) => api<ApiAdminTrip>("/admin/trips", { method: "POST", token, body: payload }));
  if (res.ok) updateTag(CacheTags.trips);
  return res;
}

export async function updateBookingStatusAction(id: string, status: "CONFIRMED" | "CANCELLED" | "COMPLETED", reason?: string) {
  const res = await withToken((token) =>
    api<ApiAdminBooking>(`/admin/bookings/${id}/status`, { method: "PATCH", token, body: { status, reason } }),
  );
  if (res.ok) updateTag(CacheTags.trips);
  return res;
}

export async function recordPaymentAction(
  id: string,
  input: { amountRupees: number; method: string; reference?: string; notes?: string },
) {
  return withToken((token) =>
    api<ApiAdminBooking>(`/admin/bookings/${id}/payments`, {
      method: "POST",
      token,
      body: {
        amountPaise: Math.round(input.amountRupees * 100),
        method: input.method,
        reference: input.reference || undefined,
        notes: input.notes || undefined,
      },
    }),
  );
}

export async function updateBookingNotesAction(id: string, internalNotes: string) {
  return withToken((token) =>
    api<ApiAdminBooking>(`/admin/bookings/${id}/notes`, { method: "PATCH", token, body: { internalNotes } }),
  );
}

/** Forwards an admin image upload to the API and returns its public URL. */
export async function uploadImageAction(formData: FormData): Promise<Result<{ url: string }>> {
  const token = await getFreshAccessToken();
  if (!token) return { ok: false, error: "Your session expired. Please log in again." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image first." };

  const body = new FormData();
  body.set("file", file);
  const res = await fetch(`${API_URL}/v1/admin/uploads/images`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body,
  });
  const json = (await res.json().catch(() => null)) as { data?: { url: string }; message?: string | string[] } | null;
  if (!res.ok || !json?.data) {
    const message = Array.isArray(json?.message) ? json.message[0] : json?.message;
    return { ok: false, error: message ?? "Upload failed." };
  }
  return { ok: true, data: { url: json.data.url } };
}
