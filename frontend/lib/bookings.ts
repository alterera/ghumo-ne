import "server-only";
import { api } from "./api/client";
import type { ApiBooking } from "./api/types";

export async function getMyBookings(token: string) {
  return api<ApiBooking[]>("/bookings", { token });
}

export { bookingStatusLabel } from "./booking-labels";
