/**
 * Phone numbers are stored as E.164 digits without the "+" (e.g. 919876543210).
 * Only Indian mobile numbers are accepted for now.
 */
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let national = digits;
  if (digits.length === 12 && digits.startsWith('91'))
    national = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0'))
    national = digits.slice(1);
  if (!INDIAN_MOBILE.test(national)) return null;
  return `91${national}`;
}

/** 919876543210 → "98765 43210" for display. */
export function formatIndianMobile(e164: string): string {
  const national = e164.startsWith('91') ? e164.slice(2) : e164;
  return `${national.slice(0, 5)} ${national.slice(5)}`;
}
