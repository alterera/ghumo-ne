/**
 * Contract every online payment provider (Razorpay, Cashfree, …) will implement.
 * Not wired to any route yet: online payments are planned for a later phase.
 *
 * Flow once enabled:
 *   1. POST /v1/bookings/:reference/checkout → createOrder() → frontend opens the provider's checkout
 *   2. Provider calls POST /v1/payments/webhooks/:provider → verifyWebhook() → parseWebhook()
 *   3. PaymentsService applies the captured amount to the booking (same path as manual payments)
 */
export interface CreateOrderInput {
  bookingId: string;
  reference: string;
  amountPaise: number;
  customer: { name: string; phone: string; email?: string | null };
}

export interface CreatedOrder {
  providerOrderId: string;
  /** Whatever the frontend needs to open checkout (key id, session id, …). */
  checkout: Record<string, unknown>;
}

export interface WebhookPaymentEvent {
  providerOrderId: string;
  providerPaymentId: string;
  amountPaise: number;
  status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  raw: unknown;
}

export interface PaymentGateway {
  readonly provider: 'RAZORPAY' | 'CASHFREE';
  createOrder(input: CreateOrderInput): Promise<CreatedOrder>;
  verifyWebhook(
    rawBody: Buffer,
    headers: Record<string, string | undefined>,
  ): boolean;
  parseWebhook(rawBody: Buffer): WebhookPaymentEvent | null;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
