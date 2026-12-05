import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module.js';
import { AdminPaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

// Online gateways (Razorpay / Cashfree) will be registered here under PAYMENT_GATEWAY
// based on the PAYMENT_GATEWAY env var. See gateways/payment-gateway.ts.
@Module({
  imports: [BookingsModule],
  controllers: [AdminPaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
