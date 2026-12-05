import { generateBookingReference } from './reference.util.js';

describe('generateBookingReference', () => {
  it('produces readable, unambiguous codes', () => {
    for (let i = 0; i < 500; i++) {
      expect(generateBookingReference()).toMatch(/^GNE-[2-9A-HJKMNP-Z]{6}$/);
    }
  });
});
