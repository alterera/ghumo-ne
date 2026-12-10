"use server";

import { refresh, updateTag } from "next/cache";
import { api, ApiError } from "@/lib/api/client";
import { API_URL, CacheTags } from "@/lib/api/config";
import type {
  ApiAdminBooking,
  ApiAdminTrip,
  ApiAdminUser,
  ApiDestination,
  ApiSubscriber,
  EnquiryStatus,
  UserRole,
} from "@/lib/api/types";
import { getFreshAccessToken } from "@/lib/auth";

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** Runs an authenticated API call; on success refreshes the admin page the user is on. */
async function withToken<T>(fn: (token: string) => Promise<T>, tags: string[] = []): Promise<Result<T>> {
  const token = await getFreshAccessToken();
  if (!token) return { ok: false, error: "Your session expired. Please log in again." };
  try {
    const data = await fn(token);
    for (const tag of tags) updateTag(tag);
    refresh();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Something went wrong." };
  }
}

// ─── Trips ───────────────────────────────────────────────────────────────────

export type TripPayload = Record<string, unknown>;

export async function createTripAction(payload: TripPayload) {
  return withToken((token) => api<ApiAdminTrip>("/admin/trips", { method: "POST", token, body: payload }), [CacheTags.trips]);
}

export async function updateTripAction(id: string, slug: string, payload: TripPayload) {
  return withToken(
    (token) => api<ApiAdminTrip>(`/admin/trips/${id}`, { method: "PATCH", token, body: payload }),
    [CacheTags.trips, CacheTags.trip(slug)],
  );
}

export async function setTripStatusAction(id: string, slug: string, status: "DRAFT" | "PUBLISHED") {
  return updateTripAction(id, slug, { status });
}

export async function archiveTripAction(id: string, slug: string) {
  return withToken(
    (token) => api<ApiAdminTrip>(`/admin/trips/${id}/archive`, { method: "POST", token }),
    [CacheTags.trips, CacheTags.trip(slug)],
  );
}

/** Deletes a never-booked trip; a trip with bookings is archived instead (see `deleted`). */
export async function deleteTripAction(id: string, slug: string) {
  return withToken(
    (token) => api<{ deleted: boolean }>(`/admin/trips/${id}`, { method: "DELETE", token }),
    [CacheTags.trips, CacheTags.trip(slug)],
  );
}

export async function addDepartureAction(tripId: string, slug: string, input: { startDate: string; seatsTotal: number; priceRupees?: number }) {
  return withToken(
    (token) =>
      api<ApiAdminTrip>(`/admin/trips/${tripId}/departures`, {
        method: "POST",
        token,
        body: {
          startDate: input.startDate,
          seatsTotal: input.seatsTotal,
          pricePaise: input.priceRupees ? Math.round(input.priceRupees * 100) : undefined,
        },
      }),
    [CacheTags.trips, CacheTags.trip(slug)],
  );
}

export async function updateDepartureAction(
  departureId: string,
  slug: string,
  input: { startDate?: string; seatsTotal?: number; priceRupees?: number | null; status?: "SCHEDULED" | "CANCELLED" | "COMPLETED" },
) {
  return withToken(
    (token) =>
      api<ApiAdminTrip>(`/admin/departures/${departureId}`, {
        method: "PATCH",
        token,
        body: {
          startDate: input.startDate,
          seatsTotal: input.seatsTotal,
          pricePaise: input.priceRupees === null ? null : input.priceRupees ? Math.round(input.priceRupees * 100) : undefined,
          status: input.status,
        },
      }),
    [CacheTags.trips, CacheTags.trip(slug)],
  );
}

// ─── Destinations ────────────────────────────────────────────────────────────

export type DestinationPayload = {
  slug: string;
  name: string;
  region: string;
  blurb: string;
  description: string;
  imageUrl: string;
  mapX?: number;
  mapY?: number;
  sortOrder?: number;
  isPublished?: boolean;
};

export async function saveDestinationAction(id: string | null, payload: DestinationPayload) {
  return withToken(
    (token) =>
      id
        ? api<ApiDestination>(`/admin/destinations/${id}`, { method: "PATCH", token, body: payload })
        : api<ApiDestination>("/admin/destinations", { method: "POST", token, body: payload }),
    [CacheTags.destinations, CacheTags.trips],
  );
}

// ─── Bookings ────────────────────────────────────────────────────────────────

export async function createBookingAction(input: {
  departureId: string;
  phone: string;
  contactName: string;
  contactEmail?: string;
  travellersCount: number;
  source: "WHATSAPP" | "ADMIN";
  unitPriceRupees?: number;
  confirm: boolean;
  internalNotes?: string;
}) {
  return withToken(
    (token) =>
      api<ApiAdminBooking>("/admin/bookings", {
        method: "POST",
        token,
        body: {
          departureId: input.departureId,
          phone: input.phone,
          contactName: input.contactName,
          contactEmail: input.contactEmail || undefined,
          travellersCount: input.travellersCount,
          source: input.source,
          unitPricePaise: input.unitPriceRupees ? Math.round(input.unitPriceRupees * 100) : undefined,
          confirm: input.confirm,
          internalNotes: input.internalNotes || undefined,
        },
      }),
    [CacheTags.trips],
  );
}

export async function updateBookingStatusAction(id: string, status: "CONFIRMED" | "CANCELLED" | "COMPLETED", reason?: string) {
  return withToken(
    (token) => api<ApiAdminBooking>(`/admin/bookings/${id}/status`, { method: "PATCH", token, body: { status, reason } }),
    [CacheTags.trips],
  );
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

// ─── Users ───────────────────────────────────────────────────────────────────

export async function createUserAction(input: { phone: string; name?: string; email?: string; role: UserRole }) {
  return withToken((token) =>
    api<ApiAdminUser>("/admin/users", {
      method: "POST",
      token,
      body: { phone: input.phone, name: input.name || undefined, email: input.email || undefined, role: input.role },
    }),
  );
}

export async function updateUserAction(
  id: string,
  input: { name?: string | null; email?: string | null; role?: UserRole; isActive?: boolean },
) {
  return withToken((token) => api<ApiAdminUser>(`/admin/users/${id}`, { method: "PATCH", token, body: input }));
}

// ─── Subscribers & enquiries ─────────────────────────────────────────────────

export async function setSubscriberAction(id: string, subscribed: boolean) {
  return withToken((token) =>
    api<ApiSubscriber>(`/admin/subscribers/${id}`, { method: "PATCH", token, body: { subscribed } }),
  );
}

export async function setEnquiryStatusAction(id: string, status: EnquiryStatus) {
  return withToken((token) => api(`/admin/enquiries/${id}`, { method: "PATCH", token, body: { status } }));
}

// ─── Uploads ─────────────────────────────────────────────────────────────────

/** Forwards an admin image upload to the API (stored in Cloudflare R2) and returns its public URL. */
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
  }).catch(() => null);
  if (!res) return { ok: false, error: "We could not reach the server. Please try again." };
  const json = (await res.json().catch(() => null)) as { data?: { url: string }; message?: string | string[] } | null;
  if (!res.ok || !json?.data) {
    const message = Array.isArray(json?.message) ? json.message[0] : json?.message;
    return { ok: false, error: message ?? "Upload failed." };
  }
  return { ok: true, data: { url: json.data.url } };
}
