import { parseDateOnly } from '../../common/utils/date.util.js';
import { toPublicTrip, type TripWithRelations } from './trips.mapper.js';

const departure = (
  id: string,
  date: string,
  extra: Partial<TripWithRelations['departures'][number]> = {},
) => ({
  id,
  tripId: 't1',
  startDate: parseDateOnly(date),
  endDate: parseDateOnly(date),
  seatsTotal: 10,
  seatsBooked: 0,
  pricePaise: null,
  status: 'SCHEDULED' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

const trip = {
  id: 't1',
  slug: 'demo',
  basePricePaise: 500_000,
  destinations: [],
  itinerary: [],
  images: [],
  faqs: [],
  updatedAt: new Date(),
  departures: [
    departure('past', '2026-12-01'),
    departure('today', '2026-12-05'),
    departure('cancelled', '2026-12-20', { status: 'CANCELLED' }),
    departure('cheap', '2026-12-21', { pricePaise: 400_000, seatsBooked: 7 }),
    departure('full', '2026-12-22', { seatsBooked: 10 }),
  ],
} as unknown as TripWithRelations;

describe('toPublicTrip', () => {
  const view = toPublicTrip(trip, parseDateOnly('2026-12-05'));

  it('lists only scheduled departures after today', () => {
    expect(view.departures.map((d) => d.id)).toEqual(['cheap', 'full']);
  });

  it('computes availability and effective price', () => {
    expect(view.departures[0]).toMatchObject({
      seatsAvailable: 3,
      pricePaise: 400_000,
    });
    expect(view.departures[1]).toMatchObject({
      seatsAvailable: 0,
      pricePaise: 500_000,
    });
    expect(view.fromPricePaise).toBe(400_000);
  });
});
