import "server-only";
import { redirect } from "next/navigation";
import { api, apiPage } from "./api/client";
import type { ApiAdminBooking, ApiAdminTrip, ApiDashboardSummary, ApiDestination } from "./api/types";
import { getSession } from "./auth";

/** Data Access Layer for the admin panel. Every call is authorised again by the API. */
export async function requireStaff() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role === "CUSTOMER") redirect("/account");
  return session;
}

export async function getDashboardSummary() {
  const { accessToken } = await requireStaff();
  return api<ApiDashboardSummary>("/admin/dashboard/summary", { token: accessToken });
}

export async function getAdminTrips() {
  const { accessToken } = await requireStaff();
  return api<ApiAdminTrip[]>("/admin/trips", { token: accessToken });
}

export async function getAdminDestinations() {
  const { accessToken } = await requireStaff();
  return api<ApiDestination[]>("/admin/destinations", { token: accessToken });
}

export async function getAdminBookings(params: { status?: string; search?: string; page?: number }) {
  const { accessToken } = await requireStaff();
  const qs = new URLSearchParams({ limit: "30", page: String(params.page ?? 1) });
  if (params.status) qs.set("status", params.status);
  if (params.search) qs.set("search", params.search);
  return apiPage<ApiAdminBooking>(`/admin/bookings?${qs}`, accessToken);
}

export async function getAdminBooking(id: string) {
  const { accessToken } = await requireStaff();
  return api<ApiAdminBooking>(`/admin/bookings/${encodeURIComponent(id)}`, { token: accessToken });
}
