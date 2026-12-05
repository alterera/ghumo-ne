import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { paginate, toSkipTake } from '../../common/dto/pagination.dto.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { normalizeIndianMobile } from '../../common/utils/phone.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  CreateEnquiryDto,
  ListEnquiriesQueryDto,
  UpdateEnquiryDto,
} from './dto/enquiry.dto.js';

@ApiTags('enquiries')
@Controller()
export class EnquiriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Post('enquiries')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Contact form submission' })
  async create(@Body() dto: CreateEnquiryDto) {
    const phone = normalizeIndianMobile(dto.phone);
    if (!phone)
      throw new BadRequestException(
        'Enter a valid 10-digit Indian mobile number.',
      );
    const trip = dto.tripSlug
      ? await this.prisma.trip.findUnique({
          where: { slug: dto.tripSlug },
          select: { id: true },
        })
      : null;
    const enquiry = await this.prisma.enquiry.create({
      data: {
        name: dto.name,
        phone,
        email: dto.email,
        message: dto.message,
        tripId: trip?.id,
      },
      select: { id: true, createdAt: true },
    });
    return { data: enquiry };
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'STAFF')
  @Get('admin/enquiries')
  async list(@Query() query: ListEnquiriesQueryDto) {
    const where = query.status ? { status: query.status } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.enquiry.findMany({
        where,
        include: { trip: { select: { slug: true, title: true } } },
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.enquiry.count({ where }),
    ]);
    return paginate(rows, total, query);
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'STAFF')
  @Patch('admin/enquiries/:id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEnquiryDto,
  ) {
    return {
      data: await this.prisma.enquiry.update({
        where: { id },
        data: { status: dto.status },
      }),
    };
  }
}
