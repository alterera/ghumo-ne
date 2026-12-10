import type { BookingStatus } from "./api/types";

/** Safe for client components (lib/bookings.ts is server-only). */
export const bookingStatusLabel: Record<BookingStatus, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Hold expired",
  COMPLETED: "Completed",
};

export const paymentMethods = [
  ["UPI", "UPI"],
  ["BANK_TRANSFER", "Bank transfer"],
  ["CASH", "Cash"],
  ["CARD", "Card"],
  ["OTHER", "Other"],
] as const;
