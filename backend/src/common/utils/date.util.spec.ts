import {
  addDays,
  formatDateOnly,
  parseDateOnly,
  todayInIndia,
} from './date.util.js';

describe('date utils', () => {
  it('uses the Indian calendar date, not UTC', () => {
    // 20:00 UTC on 5 Dec is 01:30 IST on 6 Dec.
    expect(formatDateOnly(todayInIndia(new Date('2026-12-05T20:00:00Z')))).toBe(
      '2026-12-06',
    );
    expect(formatDateOnly(todayInIndia(new Date('2026-12-05T10:00:00Z')))).toBe(
      '2026-12-05',
    );
  });

  it('round-trips date-only strings', () => {
    expect(formatDateOnly(parseDateOnly('2027-01-10'))).toBe('2027-01-10');
    expect(formatDateOnly(addDays(parseDateOnly('2026-12-30'), 3))).toBe(
      '2027-01-02',
    );
  });

  it('rejects malformed dates', () => {
    expect(() => parseDateOnly('10-01-2027')).toThrow();
    expect(() => parseDateOnly('2027-13-45')).toThrow();
  });
});
