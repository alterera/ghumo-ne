import type { Prisma } from '../../generated/prisma/client.js';
import { formatDateOnly } from '../../common/utils/date.util.js';

export const tripInclude = {
  destinations: {
    include: { destination: true },
    orderBy: { sortOrder: 'asc' },
  },
  itinerary: { orderBy: { dayNumber: 'asc' } },
  images: { orderBy: { sortOrder: 'asc' } },
  faqs: { orderBy: { sortOrder: 'asc' } },
  departures: { orderBy: { startDate: 'asc' } },
} satisfies Prisma.TripInclude;

export type TripWithRelations = Prisma.TripGetPayload<{
  include: typeof tripInclude;
}>;
type DepartureRow = TripWithRelations['departures'][number];

export interface PublicDepartureView {
  id: string;
  startDate: string;
  endDate: string;
  seatsTotal: number;
  seatsAvailable: number;
  pricePaise: number;
}

export interface AdminDepartureView extends PublicDepartureView {
  seatsBooked: number;
  priceOverridePaise: number | null;
  status: DepartureRow['status'];
}

export function toPublicDeparture(
  d: DepartureRow,
  basePricePaise: number,
): PublicDepartureView {
  return {
    id: d.id,
    startDate: formatDateOnly(d.startDate),
    endDate: formatDateOnly(d.endDate),
    seatsTotal: d.seatsTotal,
    seatsAvailable: Math.max(0, d.seatsTotal - d.seatsBooked),
    pricePaise: d.pricePaise ?? basePricePaise,
  };
}

function baseView(t: TripWithRelations) {
  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    tagline: t.tagline,
    summary: t.summary,
    type: t.type,
    durationDays: t.durationDays,
    durationNights: t.durationNights,
    difficulty: t.difficulty,
    groupSize: t.groupSize,
    basePricePaise: t.basePricePaise,
    startPoint: t.startPoint,
    highlights: t.highlights,
    inclusions: t.inclusions,
    exclusions: t.exclusions,
    documents: t.documents,
    isFeatured: t.isFeatured,
    seoTitle: t.seoTitle,
    seoDescription: t.seoDescription,
    destinations: t.destinations.map(({ destination }) => ({
      slug: destination.slug,
      name: destination.name,
    })),
    itinerary: t.itinerary.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      description: d.description,
      meals: d.meals,
      stay: d.stay,
    })),
    images: t.images.map((i) => ({ url: i.url, alt: i.alt })),
    faqs: t.faqs.map((f) => ({ question: f.question, answer: f.answer })),
    updatedAt: t.updatedAt.toISOString(),
  };
}

/**
 * Public trip: only bookable departures (scheduled, starting after `today`).
 * `today` is the IST calendar date (see todayInIndia()).
 */
export function toPublicTrip(t: TripWithRelations, today: Date) {
  const departures = t.departures
    .filter((d) => d.status === 'SCHEDULED' && d.startDate > today)
    .map((d) => toPublicDeparture(d, t.basePricePaise));
  const prices = departures.map((d) => d.pricePaise);
  return {
    ...baseView(t),
    fromPricePaise: prices.length ? Math.min(...prices) : t.basePricePaise,
    departures,
  };
}

export type PublicTripView = ReturnType<typeof toPublicTrip>;

export function toAdminTrip(t: TripWithRelations) {
  return {
    ...baseView(t),
    status: t.status,
    publishedAt: t.publishedAt?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
    departures: t.departures.map((d): AdminDepartureView => ({
      ...toPublicDeparture(d, t.basePricePaise),
      seatsBooked: d.seatsBooked,
      priceOverridePaise: d.pricePaise,
      status: d.status,
    })),
  };
}
