import { paymentStatusFor } from './payments.service.js';

describe('paymentStatusFor', () => {
  it('derives the payment status from amounts', () => {
    expect(paymentStatusFor(0, 1_000_00)).toBe('UNPAID');
    expect(paymentStatusFor(500_00, 1_000_00)).toBe('PARTIALLY_PAID');
    expect(paymentStatusFor(1_000_00, 1_000_00)).toBe('PAID');
    expect(paymentStatusFor(1_200_00, 1_000_00)).toBe('PAID');
  });
});
