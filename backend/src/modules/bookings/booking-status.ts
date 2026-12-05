import { BadRequestException } from '@nestjs/common';
import type { BookingStatus } from '../../generated/prisma/enums.js';

/**
 * Allowed booking status changes.
 *
 *   PENDING ──► CONFIRMED ──► COMPLETED
 *      │            │
 *      ├──► CANCELLED ◄┘
 *      └──► EXPIRED   (automatic, when the seat hold runs out)
 */
const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED', 'EXPIRED'],
  CONFIRMED: ['CANCELLED', 'COMPLETED'],
  CANCELLED: [],
  EXPIRED: [],
  COMPLETED: [],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransition(from, to)) {
    throw new BadRequestException(
      `A ${from.toLowerCase()} booking cannot be marked ${to.toLowerCase()}.`,
    );
  }
}

/** Seats go back on sale when an active booking is cancelled or expires. */
export function releasesSeats(from: BookingStatus, to: BookingStatus): boolean {
  const active = from === 'PENDING' || from === 'CONFIRMED';
  return active && (to === 'CANCELLED' || to === 'EXPIRED');
}
