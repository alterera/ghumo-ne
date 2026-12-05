import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PaymentStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../database/prisma.service.js';
import { BookingsService } from '../bookings/bookings.service.js';
import type { RecordPaymentDto } from './dto/record-payment.dto.js';

export function paymentStatusFor(
  paidPaise: number,
  totalPaise: number,
): PaymentStatus {
  if (paidPaise <= 0) return 'UNPAID';
  return paidPaise >= totalPaise ? 'PAID' : 'PARTIALLY_PAID';
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
  ) {}

  async recordManual(
    bookingId: string,
    dto: RecordPaymentDto,
    recordedById: string,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === 'CANCELLED' || booking.status === 'EXPIRED') {
      throw new BadRequestException(
        `Cannot add a payment to a ${booking.status.toLowerCase()} booking.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          bookingId,
          provider: 'MANUAL',
          method: dto.method,
          amountPaise: dto.amountPaise,
          status: 'SUCCEEDED',
          reference: dto.reference,
          notes: dto.notes,
          paidAt: dto.paidAt ? new Date(dto.paidAt) : new Date(),
          recordedById,
        },
      });
      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: { amountPaidPaise: { increment: dto.amountPaise } },
      });
      await tx.booking.update({
        where: { id: bookingId },
        data: {
          paymentStatus: paymentStatusFor(
            updated.amountPaidPaise,
            updated.totalAmountPaise,
          ),
        },
      });
    });

    if (booking.status === 'PENDING' && dto.confirmBooking !== false) {
      return this.bookings.updateStatus(bookingId, { status: 'CONFIRMED' });
    }
    return this.bookings.getForAdmin(bookingId);
  }
}
