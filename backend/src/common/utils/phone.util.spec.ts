import { formatIndianMobile, normalizeIndianMobile } from './phone.util.js';

describe('normalizeIndianMobile', () => {
  it.each([
    ['9876543210', '919876543210'],
    ['+91 98765 43210', '919876543210'],
    ['919876543210', '919876543210'],
    ['09876543210', '919876543210'],
    ['98765-43210', '919876543210'],
  ])('normalises %s', (input, expected) => {
    expect(normalizeIndianMobile(input)).toBe(expected);
  });

  it.each(['12345', '5876543210', '98765432101', '+1 415 555 0100', ''])(
    'rejects %s',
    (input) => {
      expect(normalizeIndianMobile(input)).toBeNull();
    },
  );

  it('formats for display', () => {
    expect(formatIndianMobile('919876543210')).toBe('98765 43210');
  });
});
