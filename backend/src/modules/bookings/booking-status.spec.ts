import { canTransition, releasesSeats } from './booking-status.js';

describe('booking status rules', () => {
  it('allows the normal lifecycle', () => {
    expect(canTransition('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'COMPLETED')).toBe(true);
    expect(canTransition('PENDING', 'EXPIRED')).toBe(true);
  });

  it('never reopens a closed booking', () => {
    for (const closed of ['CANCELLED', 'EXPIRED', 'COMPLETED'] as const) {
      expect(canTransition(closed, 'CONFIRMED')).toBe(false);
      expect(canTransition(closed, 'PENDING')).toBe(false);
    }
    expect(canTransition('CONFIRMED', 'EXPIRED')).toBe(false);
  });

  it('releases seats only when an active booking ends early', () => {
    expect(releasesSeats('PENDING', 'CANCELLED')).toBe(true);
    expect(releasesSeats('PENDING', 'EXPIRED')).toBe(true);
    expect(releasesSeats('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(releasesSeats('CONFIRMED', 'COMPLETED')).toBe(false);
    expect(releasesSeats('PENDING', 'CONFIRMED')).toBe(false);
  });
});
