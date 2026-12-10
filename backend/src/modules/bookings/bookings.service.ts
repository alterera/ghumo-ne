import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Prisma,
  type BookingSource,
  type BookingStatus,
} from '../../generated/prisma/client.js';
import { paginate, toSkipTake } from '../../common/dto/pagination.dto.js';
import {
  formatDateOnly,
  parseDateOnly,
  todayInIndia,
} from '../../common/utils/date.util.js';
import { normalizeIndianMobile } from '../../common/utils/phone.util.js';
import { generateBookingReference } from '../../common/utils/reference.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  CacheTags,
  RevalidationService,
} from '../revalidation/revalidation.service.js';
import type {
  AdminCreateBookingDto,
  ListBookingsQueryDto,
  UpdateBookingStatusDto,
} from './dto/admin-booking.dto.js';
import type { CreateBookingDto } from './dto/create-booking.dto.js';
import {
  adminBookingInclude,
  bookingInclude,
  toAdminBookingView,
  toBookingView,
} from './bookings.mapper.js';
import { assertTransition, releasesSeats } from './booking-status.js';

type Tx = Prisma.TransactionClient;

interface PlaceBookingInput extends CreateBookingDto {
  userId: string;
  contactPhone: string;
  source: BookingSource;
  unitPricePaise?: number;
  confirm?: boolean;
  internalNotes?: string;
}

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
    private readonly revalidation: RevalidationService,
  ) {}

  // ─── Customer ─────────────────────────────────────────────────────────────

  async createForCustomer(
    userId: string,
    phone: string,
    dto: CreateBookingDto,
  ) {
    const duplicate = await this.prisma.booking.findFirst({
      where: { userId, departureId: dto.departureId, status: 'PENDING' },
      select: { reference: true },
    });
    if (duplicate) {
      throw new ConflictException(
        `You already have a pending booking (${duplicate.reference}) for this departure.`,
      );
    }

    const booking = await this.place({
      ...dto,
      userId,
      contactPhone: phone,
      source: 'WEBSITE',
    });

    // Fill in the profile from the first booking so the customer does not retype it.
    await this.prisma.user.updateMany({
      where: { id: userId, name: null },
      data: { name: dto.contactName, email: dto.contactEmail },
    });

    void this.notifications.bookingReceived(this.notice(booking));
    return toBookingView(booking);
  }

  async listForCustomer(userId: string) {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(toBookingView);
  }

  async getForCustomer(userId: string, reference: string) {
    const row = await this.prisma.booking.findFirst({
      where: { userId, reference },
      include: bookingInclude,
    });
    if (!row) throw new NotFoundException('Booking not found');
    return toBookingView(row);
  }

  /** Customers may cancel a booking themselves only while it is pending and unpaid. */
  async cancelForCustomer(userId: string, reference: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { userId, reference },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'PENDING' || booking.amountPaidPaise > 0) {
      throw new BadRequestException(
        'This booking can no longer be cancelled online. Please contact us on WhatsApp.',
      );
    }
    await this.transition(booking.id, 'CANCELLED', 'Cancelled by customer');
    return this.getForCustomer(userId, reference);
  }

  // ─── Admin ────────────────────────────────────────────────────────────────

  async createForAdmin(dto: AdminCreateBookingDto) {
    const phone = normalizeIndianMobile(dto.phone);
    if (!phone)
      throw new BadRequestException(
        'Enter a valid 10-digit Indian mobile number.',
      );

    const user = await this.prisma.user.upsert({
      where: { phone },
      create: { phone, name: dto.contactName, email: dto.contactEmail },
      update: {},
    });

    const booking = await this.place({
      ...dto,
      userId: user.id,
      contactPhone: phone,
      source: dto.source,
    });
    if (booking.status === 'CONFIRMED')
      void this.notifications.bookingConfirmed(this.notice(booking));
    return this.getForAdmin(booking.id);
  }

  async listForAdmin(query: ListBookingsQueryDto) {
    const where: Prisma.BookingWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.departureId) where.departureId = query.departureId;
    if (query.tripId) where.departure = { tripId: query.tripId };
    if (query.from) {
      where.departure = {
        ...(where.departure as Prisma.DepartureWhereInput),
        startDate: { gte: parseDateOnly(query.from) },
      };
    }
    if (query.search) {
      const term = query.search.trim();
      const phone = normalizeIndianMobile(term);
      where.OR = [
        { reference: { equals: term.toUpperCase() } },
        { contactName: { contains: term, mode: 'insensitive' } },
        {
          departure: {
            trip: { title: { contains: term, mode: 'insensitive' } },
          },
        },
        ...(phone ? [{ contactPhone: phone }] : []),
      ];
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: adminBookingInclude,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.booking.count({ where }),
    ]);
    return paginate(rows.map(toAdminBookingView), total, query);
  }

  async getForAdmin(id: string) {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      include: adminBookingInclude,
    });
    if (!row) throw new NotFoundException('Booking not found');
    return toAdminBookingView(row);
  }

  async updateStatus(id: string, dto: UpdateBookingStatusDto) {
    await this.transition(id, dto.status, dto.reason);
    const booking = await this.getForAdmin(id);
    if (dto.status === 'CONFIRMED') {
      void this.notifications.bookingConfirmed({
        phone: booking.contactPhone,
        name: booking.contactName,
        reference: booking.reference,
        tripTitle: booking.trip.title,
        startDate: booking.departure.startDate,
        travellers: booking.travellersCount,
      });
    }
    return booking;
  }

  async updateNotes(id: string, internalNotes: string) {
    await this.prisma.booking.update({
      where: { id },
      data: { internalNotes },
    });
    return this.getForAdmin(id);
  }

  // ─── Core ─────────────────────────────────────────────────────────────────

  /**
   * Reserves seats and creates the booking in one transaction.
   * The seat update is conditional, so two customers can never take the last seat.
   */
  private async place(input: PlaceBookingInput) {
    const maxTravellers = this.config.get<number>('BOOKING_MAX_TRAVELLERS', 12);
    if (input.source === 'WEBSITE' && input.travellersCount > maxTravellers) {
      throw new BadRequestException(
        `Online bookings are limited to ${maxTravellers} travellers. Please contact us for larger groups.`,
      );
    }
    if (input.travellers && input.travellers.length > input.travellersCount) {
      throw new BadRequestException('More traveller names than travellers');
    }

    const departure = await this.prisma.departure.findUnique({
      where: { id: input.departureId },
      include: {
        trip: { select: { status: true, basePricePaise: true, slug: true } },
      },
    });
    if (!departure || departure.trip.status !== 'PUBLISHED') {
      throw new NotFoundException('This departure is not available.');
    }
    if (
      departure.status !== 'SCHEDULED' ||
      departure.startDate <= todayInIndia()
    ) {
      throw new BadRequestException('Bookings for this departure are closed.');
    }

    const unitPricePaise =
      input.unitPricePaise ??
      departure.pricePaise ??
      departure.trip.basePricePaise;
    const confirm = input.confirm === true;
    const holdHours = this.config.get<number>('BOOKING_HOLD_HOURS', 48);
    const now = new Date();

    const booking = await this.withUniqueReference((reference) =>
      this.prisma.$transaction(async (tx) => {
        await this.reserveSeats(tx, departure.id, input.travellersCount);
        return tx.booking.create({
          data: {
            reference,
            userId: input.userId,
            departureId: departure.id,
            travellersCount: input.travellersCount,
            unitPricePaise,
            totalAmountPaise: unitPricePaise * input.travellersCount,
            status: confirm ? 'CONFIRMED' : 'PENDING',
            confirmedAt: confirm ? now : null,
            holdExpiresAt: confirm
              ? null
              : new Date(now.getTime() + holdHours * 3_600_000),
            source: input.source,
            contactName: input.contactName,
            contactPhone: input.contactPhone,
            contactEmail: input.contactEmail,
            customerNotes: input.customerNotes,
            internalNotes: input.internalNotes,
            utmSource: input.utmSource,
            utmMedium: input.utmMedium,
            utmCampaign: input.utmCampaign,
            travellers: input.travellers?.length
              ? { create: input.travellers.map((t) => ({ ...t })) }
              : undefined,
          },
          include: bookingInclude,
        });
      }),
    );

    this.logger.log(
      {
        reference: booking.reference,
        departureId: departure.id,
        seats: input.travellersCount,
      },
      'Booking placed',
    );
    this.revalidation.revalidate([
      CacheTags.trips,
      CacheTags.trip(departure.trip.slug),
    ]);
    return booking;
  }

  /**
   * Moves a booking to a new status. Guarded by the current status so concurrent
   * updates (an admin and the expiry job) cannot both release the same seats.
   */
  async transition(id: string, to: BookingStatus, reason?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        departure: {
          select: { id: true, endDate: true, trip: { select: { slug: true } } },
        },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    assertTransition(booking.status, to);

    if (to === 'COMPLETED' && booking.departure.endDate >= todayInIndia()) {
      throw new BadRequestException(
        'A booking can be completed only after the trip has ended.',
      );
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.booking.updateMany({
        where: { id, status: booking.status },
        data: {
          status: to,
          holdExpiresAt: to === 'PENDING' ? booking.holdExpiresAt : null,
          ...(to === 'CONFIRMED' ? { confirmedAt: now } : {}),
          ...(to === 'CANCELLED'
            ? { cancelledAt: now, cancellationReason: reason }
            : {}),
        },
      });
      if (count === 0) {
        throw new ConflictException(
          'This booking was just updated by someone else. Refresh and try again.',
        );
      }
      if (releasesSeats(booking.status, to)) {
        await this.releaseSeats(
          tx,
          booking.departure.id,
          booking.travellersCount,
        );
      }
    });

    if (releasesSeats(booking.status, to)) {
      this.revalidation.revalidate([
        CacheTags.trips,
        CacheTags.trip(booking.departure.trip.slug),
      ]);
    }
  }

  private async reserveSeats(tx: Tx, departureId: string, seats: number) {
    const updated = await tx.$executeRaw`
      UPDATE departures
         SET seats_booked = seats_booked + ${seats}, updated_at = now()
       WHERE id = ${departureId}::uuid
         AND status = 'SCHEDULED'
         AND seats_booked + ${seats} <= seats_total`;
    if (updated === 0) {
      throw new ConflictException(
        'Not enough seats left on this departure. Please pick fewer travellers or another date.',
      );
    }
  }

  async releaseSeats(tx: Tx, departureId: string, seats: number) {
    await tx.$executeRaw`
      UPDATE departures
         SET seats_booked = GREATEST(seats_booked - ${seats}, 0), updated_at = now()
       WHERE id = ${departureId}::uuid`;
  }

  private async withUniqueReference<T>(
    fn: (reference: string) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn(generateBookingReference());
      } catch (err) {
        const collision =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002' &&
          JSON.stringify(err.meta ?? {}).includes('reference');
        if (!collision || attempt >= 4) throw err;
      }
    }
  }

  private notice(b: {
    contactPhone: string;
    contactName: string;
    reference: string;
    travellersCount: number;
    departure: { startDate: Date; trip: { title: string } };
  }) {
    return {
      phone: b.contactPhone,
      name: b.contactName,
      reference: b.reference,
      tripTitle: b.departure.trip.title,
      startDate: formatDateOnly(b.departure.startDate),
      travellers: b.travellersCount,
    };
  }
}
