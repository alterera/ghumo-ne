import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Prisma } from '../../generated/prisma/client.js';
import { paginate, toSkipTake } from '../../common/dto/pagination.dto.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { normalizeIndianMobile } from '../../common/utils/phone.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  ListSubscribersQueryDto,
  SubscribeDto,
  UpdateSubscriberDto,
} from './dto/subscriber.dto.js';

@ApiTags('subscribers')
@Controller()
export class SubscribersController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Post('subscribers')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Opt in to trip updates on WhatsApp' })
  async subscribe(@Body() dto: SubscribeDto) {
    const phone = normalizeIndianMobile(dto.phone);
    if (!phone)
      throw new BadRequestException(
        'Enter a valid 10-digit Indian mobile number.',
      );
    // Re-subscribing renews consent; the response never reveals whether the number existed.
    await this.prisma.whatsappSubscriber.upsert({
      where: { phone },
      create: { phone, name: dto.name, source: dto.source ?? 'popup' },
      update: {
        name: dto.name ?? undefined,
        consentAt: new Date(),
        unsubscribedAt: null,
      },
    });
    return { data: { subscribed: true } };
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'STAFF')
  @Get('admin/subscribers')
  async list(@Query() query: ListSubscribersQueryDto) {
    const where: Prisma.WhatsappSubscriberWhereInput = {};
    if (query.active !== undefined)
      where.unsubscribedAt = query.active ? null : { not: null };
    const q = query.search?.trim();
    if (q) {
      const digits = q.replace(/\D/g, '');
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
      ];
    }
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.whatsappSubscriber.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.whatsappSubscriber.count({ where }),
    ]);
    return paginate(rows, total, query);
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'STAFF')
  @Patch('admin/subscribers/:id')
  @ApiOperation({ summary: 'Unsubscribe (or re-subscribe) a number' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubscriberDto,
  ) {
    return {
      data: await this.prisma.whatsappSubscriber.update({
        where: { id },
        data: { unsubscribedAt: dto.subscribed ? null : new Date() },
      }),
    };
  }
}
