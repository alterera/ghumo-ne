import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  addDays,
  parseDateOnly,
  todayInIndia,
} from '../../common/utils/date.util.js';
import { slugify } from '../../common/utils/slug.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  CacheTags,
  RevalidationService,
} from '../revalidation/revalidation.service.js';
import type {
  CreateDepartureDto,
  UpdateDepartureDto,
} from './dto/departure.dto.js';
import type {
  CreateTripDto,
  ItineraryDayDto,
  ListTripsQueryDto,
  TripFaqDto,
  TripImageDto,
  UpdateTripDto,
} from './dto/trip.dto.js';
import { toAdminTrip, toPublicTrip, tripInclude } from './trips.mapper.js';

@Injectable()
export class TripsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidation: RevalidationService,
  ) {}

  // ─── Public ───────────────────────────────────────────────────────────────

  async listPublished(query: ListTripsQueryDto) {
    const today = todayInIndia();
    const where: Prisma.TripWhereInput = { status: 'PUBLISHED' };
    if (query.type) where.type = query.type;
    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.featured !== undefined) where.isFeatured = query.featured;
    if (query.destination) {
      where.destinations = {
        some: { destination: { slug: query.destination } },
      };
    }
    if (query.month) {
      const start = parseDateOnly(`${query.month}-01`);
      const end = new Date(
        Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
      );
      where.departures = {
        some: {
          status: 'SCHEDULED',
          startDate: { gte: start, lt: end, gt: today },
        },
      };
    }

    const trips = await this.prisma.trip.findMany({
      where,
      include: tripInclude,
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
    });
    return trips.map((t) => toPublicTrip(t, today));
  }

  async getPublishedBySlug(slug: string) {
    const trip = await this.prisma.trip.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: tripInclude,
    });
    if (!trip) throw new NotFoundException('Trip not found');
    return toPublicTrip(trip, todayInIndia());
  }

  async upcomingDepartures(limit: number) {
    const today = todayInIndia();
    const departures = await this.prisma.departure.findMany({
      where: {
        status: 'SCHEDULED',
        startDate: { gt: today },
        trip: { status: 'PUBLISHED' },
      },
      orderBy: { startDate: 'asc' },
      // Over-fetch: sold-out departures are dropped below.
      take: limit * 3,
      include: { trip: { include: tripInclude } },
    });

    return departures
      .filter((d) => d.seatsBooked < d.seatsTotal)
      .slice(0, limit)
      .map((d) => {
        const trip = toPublicTrip(d.trip, today);
        return { trip, departure: trip.departures.find((x) => x.id === d.id)! };
      });
  }

  // ─── Admin ────────────────────────────────────────────────────────────────

  async listAll() {
    const trips = await this.prisma.trip.findMany({
      include: tripInclude,
      orderBy: { updatedAt: 'desc' },
    });
    return trips.map(toAdminTrip);
  }

  async getById(id: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      include: tripInclude,
    });
    if (!trip) throw new NotFoundException('Trip not found');
    return toAdminTrip(trip);
  }

  async create(dto: CreateTripDto) {
    this.assertDuration(dto.durationDays, dto.durationNights);
    const slug = dto.slug ?? slugify(dto.title);
    if (!slug)
      throw new BadRequestException('Could not build a slug from the title');
    if (await this.prisma.trip.count({ where: { slug } })) {
      throw new ConflictException(
        `A trip with the slug "${slug}" already exists`,
      );
    }
    const destinationIds = await this.resolveDestinations(dto.destinationSlugs);
    const status = dto.status ?? 'DRAFT';

    const trip = await this.prisma.trip.create({
      data: {
        slug,
        title: dto.title,
        tagline: dto.tagline,
        summary: dto.summary,
        type: dto.type,
        durationDays: dto.durationDays,
        durationNights: dto.durationNights,
        difficulty: dto.difficulty,
        groupSize: dto.groupSize,
        basePricePaise: dto.basePricePaise,
        startPoint: dto.startPoint,
        highlights: dto.highlights,
        inclusions: dto.inclusions,
        exclusions: dto.exclusions,
        documents: dto.documents,
        isFeatured: dto.isFeatured ?? false,
        status,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        destinations: {
          create: destinationIds.map((destinationId, sortOrder) => ({
            destinationId,
            sortOrder,
          })),
        },
        itinerary: { create: this.itineraryRows(dto.itinerary) },
        images: { create: this.imageRows(dto.images) },
        faqs: { create: this.faqRows(dto.faqs) },
        departures: {
          create: dto.departures.map((d) =>
            this.departureRow(d, dto.durationDays),
          ),
        },
      },
      include: tripInclude,
    });

    this.revalidateTrip(trip.slug);
    return toAdminTrip(trip);
  }

  async update(id: string, dto: UpdateTripDto) {
    const existing = await this.prisma.trip.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Trip not found');

    this.assertDuration(
      dto.durationDays ?? existing.durationDays,
      dto.durationNights ?? existing.durationNights,
    );
    if (dto.slug && dto.slug !== existing.slug) {
      if (await this.prisma.trip.count({ where: { slug: dto.slug } })) {
        throw new ConflictException(
          `A trip with the slug "${dto.slug}" already exists`,
        );
      }
    }
    const destinationIds = dto.destinationSlugs
      ? await this.resolveDestinations(dto.destinationSlugs)
      : undefined;

    const { destinationSlugs: _d, itinerary, images, faqs, ...scalars } = dto;
    const publishedAt =
      dto.status === 'PUBLISHED' && !existing.publishedAt
        ? new Date()
        : undefined;

    const trip = await this.prisma.$transaction(async (tx) => {
      if (destinationIds) {
        await tx.tripDestination.deleteMany({ where: { tripId: id } });
        await tx.tripDestination.createMany({
          data: destinationIds.map((destinationId, sortOrder) => ({
            tripId: id,
            destinationId,
            sortOrder,
          })),
        });
      }
      if (itinerary) {
        await tx.tripItineraryDay.deleteMany({ where: { tripId: id } });
        await tx.tripItineraryDay.createMany({
          data: this.itineraryRows(itinerary).map((r) => ({
            ...r,
            tripId: id,
          })),
        });
      }
      if (images) {
        await tx.tripImage.deleteMany({ where: { tripId: id } });
        await tx.tripImage.createMany({
          data: this.imageRows(images).map((r) => ({ ...r, tripId: id })),
        });
      }
      if (faqs) {
        await tx.tripFaq.deleteMany({ where: { tripId: id } });
        await tx.tripFaq.createMany({
          data: this.faqRows(faqs).map((r) => ({ ...r, tripId: id })),
        });
      }
      return tx.trip.update({
        where: { id },
        data: { ...scalars, ...(publishedAt ? { publishedAt } : {}) },
        include: tripInclude,
      });
    });

    this.revalidateTrip(trip.slug, existing.slug);
    return toAdminTrip(trip);
  }

  /**
   * Deletes a trip that has never been booked. Trips with bookings are archived instead
   * (hidden from the site, kept for booking history).
   */
  async remove(id: string): Promise<{ deleted: boolean }> {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      select: { slug: true },
    });
    if (!trip) throw new NotFoundException('Trip not found');
    const bookings = await this.prisma.booking.count({
      where: { departure: { tripId: id } },
    });
    if (bookings > 0) {
      await this.archive(id);
      return { deleted: false };
    }
    await this.prisma.trip.delete({ where: { id } });
    this.revalidateTrip(trip.slug);
    return { deleted: true };
  }

  /** Hides a trip from the site without touching its bookings. */
  async archive(id: string) {
    const trip = await this.prisma.trip.update({
      where: { id },
      data: { status: 'ARCHIVED', isFeatured: false },
      include: tripInclude,
    });
    this.revalidateTrip(trip.slug);
    return toAdminTrip(trip);
  }

  async addDeparture(tripId: string, dto: CreateDepartureDto) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) throw new NotFoundException('Trip not found');
    await this.prisma.departure.create({
      data: { tripId, ...this.departureRow(dto, trip.durationDays) },
    });
    this.revalidateTrip(trip.slug);
    return this.getById(tripId);
  }

  async updateDeparture(departureId: string, dto: UpdateDepartureDto) {
    const departure = await this.prisma.departure.findUnique({
      where: { id: departureId },
      include: { trip: true },
    });
    if (!departure) throw new NotFoundException('Departure not found');

    if (
      dto.seatsTotal !== undefined &&
      dto.seatsTotal < departure.seatsBooked
    ) {
      throw new BadRequestException(
        `${departure.seatsBooked} seats are already booked; total seats cannot be lower than that.`,
      );
    }
    if (dto.status === 'CANCELLED') {
      const active = await this.prisma.booking.count({
        where: { departureId, status: { in: ['PENDING', 'CONFIRMED'] } },
      });
      if (active > 0) {
        throw new BadRequestException(
          `Cancel or move the ${active} active booking(s) on this departure first.`,
        );
      }
    }

    const data: Prisma.DepartureUpdateInput = {
      seatsTotal: dto.seatsTotal,
      pricePaise: dto.pricePaise,
      status: dto.status,
    };
    if (dto.startDate) {
      const start = parseDateOnly(dto.startDate);
      data.startDate = start;
      data.endDate = addDays(start, departure.trip.durationDays - 1);
    }

    await this.prisma.departure.update({ where: { id: departureId }, data });
    this.revalidateTrip(departure.trip.slug);
    return this.getById(departure.tripId);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async resolveDestinations(slugs: string[]): Promise<string[]> {
    const unique = [...new Set(slugs)];
    const rows = await this.prisma.destination.findMany({
      where: { slug: { in: unique } },
      select: { id: true, slug: true },
    });
    const bySlug = new Map(rows.map((r) => [r.slug, r.id]));
    const missing = unique.filter((s) => !bySlug.has(s));
    if (missing.length) {
      throw new BadRequestException(
        `Unknown destination(s): ${missing.join(', ')}`,
      );
    }
    return unique.map((s) => bySlug.get(s)!);
  }

  private assertDuration(days: number, nights: number) {
    if (nights > days || nights < days - 1) {
      throw new BadRequestException(
        'Nights must be equal to days or one less than days',
      );
    }
  }

  private departureRow(d: CreateDepartureDto, durationDays: number) {
    const startDate = parseDateOnly(d.startDate);
    if (startDate <= todayInIndia()) {
      throw new BadRequestException(
        `Departure ${d.startDate} must be in the future`,
      );
    }
    return {
      startDate,
      endDate: addDays(startDate, durationDays - 1),
      seatsTotal: d.seatsTotal,
      pricePaise: d.pricePaise,
    };
  }

  private itineraryRows(days: ItineraryDayDto[]) {
    const numbers = days.map((d) => d.dayNumber);
    if (new Set(numbers).size !== numbers.length) {
      throw new BadRequestException('Itinerary day numbers must be unique');
    }
    return days.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      description: d.description,
      meals: d.meals ?? [],
      stay: d.stay,
    }));
  }

  private imageRows(images: TripImageDto[]) {
    return images.map((i, sortOrder) => ({
      url: i.url,
      alt: i.alt,
      sortOrder,
    }));
  }

  private faqRows(faqs: TripFaqDto[]) {
    return faqs.map((f, sortOrder) => ({
      question: f.question,
      answer: f.answer,
      sortOrder,
    }));
  }

  private revalidateTrip(...slugs: string[]) {
    this.revalidation.revalidate([
      CacheTags.trips,
      ...slugs.map(CacheTags.trip),
    ]);
  }
}
