import { randomInt } from 'node:crypto';

// No 0/O/1/I/L to keep codes easy to read out over the phone.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Booking reference shared with customers, e.g. GNE-7K3QX9. */
export function generateBookingReference(): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `GNE-${code}`;
}
