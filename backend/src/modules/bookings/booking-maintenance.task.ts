import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { todayInIndia } from '../../common/utils/date.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import { BookingsService } from './bookings.service.js';

/**
 * Background housekeeping. Each update is status-guarded, so running it twice
 * (or alongside an admin action) is safe.
 */
@Injectable()
export class BookingMaintenanceTask {
  private readonly logger = new Logger(BookingMaintenanceTask.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
  ) {}

  /** Releases seats held by unpaid pending bookings whose hold has run out. */
  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'expire-pending-bookings' })
  async expireStaleHolds(): Promise<void> {
    const stale = await this.prisma.booking.findMany({
      where: {
        status: 'PENDING',
        amountPaidPaise: 0,
        holdExpiresAt: { lt: new Date() },
      },
      select: { id: true, reference: true },
      take: 200,
    });
    for (const b of stale) {
      try {
        await this.bookings.transition(b.id, 'EXPIRED');
        this.logger.log({ reference: b.reference }, 'Pending booking expired');
      } catch (err) {
        this.logger.warn(
          { err, reference: b.reference },
          'Could not expire booking',
        );
      }
    }
  }

  /** Marks finished trips as completed. Runs daily at 02:00 IST. */
  @Cron('0 2 * * *', {
    name: 'complete-finished-trips',
    timeZone: 'Asia/Kolkata',
  })
  async completeFinishedTrips(): Promise<void> {
    const today = todayInIndia();
    const bookings = await this.prisma.booking.updateMany({
      where: { status: 'CONFIRMED', departure: { endDate: { lt: today } } },
      data: { status: 'COMPLETED' },
    });
    const departures = await this.prisma.departure.updateMany({
      where: { status: 'SCHEDULED', endDate: { lt: today } },
      data: { status: 'COMPLETED' },
    });
    if (bookings.count || departures.count) {
      this.logger.log(
        { bookings: bookings.count, departures: departures.count },
        'Marked finished trips as completed',
      );
    }
  }
}
