import "server-only";
import { redirect } from "next/navigation";
import { api, apiPage } from "./api/client";
import type {
  ApiAdminBooking,
  ApiAdminTrip,
  ApiAdminUser,
  ApiDashboardSummary,
  ApiDestination,
  ApiEnquiry,
  ApiSubscriber,
} from "./api/types";
import { getSession } from "./auth";

/** Data Access Layer for the admin panel. Every call is authorised again by the API. */
export async function requireStaff() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role === "CUSTOMER") redirect("/account");
  return session;
}

/** Builds `?a=1&b=2`, skipping empty values. */
function query(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
  return qs.size ? `?${qs}` : "";
}

export const PAGE_SIZE = 20;

export async function getDashboardSummary() {
  const { accessToken } = await requireStaff();
  return api<ApiDashboardSummary>("/admin/dashboard/summary", { token: accessToken });
}

export async function getAdminTrips() {
  const { accessToken } = await requireStaff();
  return api<ApiAdminTrip[]>("/admin/trips", { token: accessToken });
}

export async function getAdminTrip(id: string) {
  const { accessToken } = await requireStaff();
  return api<ApiAdminTrip>(`/admin/trips/${encodeURIComponent(id)}`, { token: accessToken });
}

export async function getAdminDestinations() {
  const { accessToken } = await requireStaff();
  return api<ApiDestination[]>("/admin/destinations", { token: accessToken });
}

export async function getAdminBookings(params: { status?: string; search?: string; departureId?: string; page?: number }) {
  const { accessToken } = await requireStaff();
  return apiPage<ApiAdminBooking>(
    `/admin/bookings${query({ limit: PAGE_SIZE, page: params.page ?? 1, status: params.status, search: params.search, departureId: params.departureId })}`,
    accessToken,
  );
}

export async function getAdminBooking(id: string) {
  const { accessToken } = await requireStaff();
  return api<ApiAdminBooking>(`/admin/bookings/${encodeURIComponent(id)}`, { token: accessToken });
}

export async function getAdminUsers(params: { search?: string; role?: string; active?: string; page?: number }) {
  const { accessToken } = await requireStaff();
  return apiPage<ApiAdminUser>(
    `/admin/users${query({ limit: PAGE_SIZE, page: params.page ?? 1, search: params.search, role: params.role, active: params.active })}`,
    accessToken,
  );
}

export async function getAdminSubscribers(params: { search?: string; active?: string; page?: number }) {
  const { accessToken } = await requireStaff();
  return apiPage<ApiSubscriber>(
    `/admin/subscribers${query({ limit: PAGE_SIZE, page: params.page ?? 1, search: params.search, active: params.active })}`,
    accessToken,
  );
}

export async function getAdminEnquiries(params: { status?: string; page?: number }) {
  const { accessToken } = await requireStaff();
  return apiPage<ApiEnquiry>(
    `/admin/enquiries${query({ limit: PAGE_SIZE, page: params.page ?? 1, status: params.status })}`,
    accessToken,
  );
}
