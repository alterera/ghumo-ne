import "server-only";
import { api } from "./api/client";
import type { ApiBooking, BookingStatus } from "./api/types";

export async function getMyBookings(token: string) {
  return api<ApiBooking[]>("/bookings", { token });
}

export const bookingStatusLabel: Record<BookingStatus, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Hold expired",
  COMPLETED: "Completed",
};
