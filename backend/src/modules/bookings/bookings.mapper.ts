import type { Prisma } from '../../generated/prisma/client.js';
import { formatDateOnly } from '../../common/utils/date.util.js';

export const bookingInclude = {
  departure: {
    include: {
      trip: {
        select: {
          id: true,
          slug: true,
          title: true,
          images: { take: 1, orderBy: { sortOrder: 'asc' } },
        },
      },
    },
  },
  travellers: true,
} satisfies Prisma.BookingInclude;

export const adminBookingInclude = {
  ...bookingInclude,
  user: { select: { id: true, phone: true, name: true, email: true } },
  payments: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.BookingInclude;

type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
type AdminBookingRow = Prisma.BookingGetPayload<{
  include: typeof adminBookingInclude;
}>;

export function toBookingView(b: BookingRow) {
  const trip = b.departure.trip;
  return {
    reference: b.reference,
    status: b.status,
    paymentStatus: b.paymentStatus,
    travellersCount: b.travellersCount,
    unitPricePaise: b.unitPricePaise,
    totalAmountPaise: b.totalAmountPaise,
    amountPaidPaise: b.amountPaidPaise,
    balancePaise: Math.max(0, b.totalAmountPaise - b.amountPaidPaise),
    contactName: b.contactName,
    contactPhone: b.contactPhone,
    contactEmail: b.contactEmail,
    customerNotes: b.customerNotes,
    holdExpiresAt: b.holdExpiresAt?.toISOString() ?? null,
    confirmedAt: b.confirmedAt?.toISOString() ?? null,
    cancelledAt: b.cancelledAt?.toISOString() ?? null,
    createdAt: b.createdAt.toISOString(),
    trip: {
      slug: trip.slug,
      title: trip.title,
      image: trip.images[0]
        ? { url: trip.images[0].url, alt: trip.images[0].alt }
        : null,
    },
    departure: {
      id: b.departure.id,
      startDate: formatDateOnly(b.departure.startDate),
      endDate: formatDateOnly(b.departure.endDate),
    },
    travellers: b.travellers.map((t) => ({
      fullName: t.fullName,
      age: t.age,
      gender: t.gender,
    })),
  };
}

export function toAdminBookingView(b: AdminBookingRow) {
  return {
    ...toBookingView(b),
    id: b.id,
    source: b.source,
    internalNotes: b.internalNotes,
    cancellationReason: b.cancellationReason,
    utm: { source: b.utmSource, medium: b.utmMedium, campaign: b.utmCampaign },
    user: b.user,
    payments: b.payments.map((p) => ({
      id: p.id,
      provider: p.provider,
      method: p.method,
      amountPaise: p.amountPaise,
      status: p.status,
      reference: p.reference,
      notes: p.notes,
      paidAt: p.paidAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}
