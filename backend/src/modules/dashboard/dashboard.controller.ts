import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import {
  addDays,
  formatDateOnly,
  todayInIndia,
} from '../../common/utils/date.util.js';
import { PrismaService } from '../../database/prisma.service.js';

@ApiTags('admin / dashboard')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/dashboard')
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Headline numbers for the admin dashboard' })
  async summary() {
    const today = todayInIndia();
    const monthStart = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
    );

    const [
      publishedTrips,
      pendingBookings,
      confirmedThisMonth,
      newEnquiries,
      revenue,
      upcoming,
      customers,
      subscribers,
    ] = await this.prisma.$transaction([
      this.prisma.trip.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.booking.count({ where: { status: 'PENDING' } }),
      this.prisma.booking.count({
        where: { status: 'CONFIRMED', confirmedAt: { gte: monthStart } },
      }),
      this.prisma.enquiry.count({ where: { status: 'NEW' } }),
      this.prisma.payment.aggregate({
        _sum: { amountPaise: true },
        where: { status: 'SUCCEEDED', paidAt: { gte: monthStart } },
      }),
      this.prisma.departure.findMany({
        where: {
          status: 'SCHEDULED',
          startDate: { gt: today, lte: addDays(today, 30) },
        },
        orderBy: { startDate: 'asc' },
        take: 10,
        include: { trip: { select: { title: true, slug: true } } },
      }),
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.whatsappSubscriber.count({ where: { unsubscribedAt: null } }),
    ]);

    return {
      data: {
        publishedTrips,
        pendingBookings,
        confirmedThisMonth,
        newEnquiries,
        revenueThisMonthPaise: revenue._sum.amountPaise ?? 0,
        customers,
        subscribers,
        upcomingDepartures: upcoming.map((d) => ({
          id: d.id,
          trip: d.trip,
          startDate: formatDateOnly(d.startDate),
          seatsTotal: d.seatsTotal,
          seatsBooked: d.seatsBooked,
        })),
      },
    };
  }
}
