import {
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
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { BookingsService } from './bookings.service.js';
import {
  AdminCreateBookingDto,
  ListBookingsQueryDto,
  UpdateBookingNotesDto,
  UpdateBookingStatusDto,
} from './dto/admin-booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Book seats on a departure (held until confirmed)' })
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return {
      data: await this.bookings.createForCustomer(user.id, user.phone, dto),
    };
  }

  @Get()
  @ApiOperation({ summary: 'My bookings' })
  async list(@CurrentUser() user: AuthUser) {
    return { data: await this.bookings.listForCustomer(user.id) };
  }

  @Get(':reference')
  @ApiOperation({ summary: 'One of my bookings' })
  async get(
    @CurrentUser() user: AuthUser,
    @Param('reference') reference: string,
  ) {
    return {
      data: await this.bookings.getForCustomer(
        user.id,
        reference.toUpperCase(),
      ),
    };
  }

  @Post(':reference/cancel')
  @ApiOperation({ summary: 'Cancel a pending, unpaid booking' })
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('reference') reference: string,
  ) {
    return {
      data: await this.bookings.cancelForCustomer(
        user.id,
        reference.toUpperCase(),
      ),
    };
  }
}

@ApiTags('admin / bookings')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  async list(@Query() query: ListBookingsQueryDto) {
    return this.bookings.listForAdmin(query);
  }

  @Get(':id')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.bookings.getForAdmin(id) };
  }

  @Post()
  @ApiOperation({ summary: 'Enter a booking taken over WhatsApp or phone' })
  async create(@Body() dto: AdminCreateBookingDto) {
    return { data: await this.bookings.createForAdmin(dto) };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return { data: await this.bookings.updateStatus(id, dto) };
  }

  @Patch(':id/notes')
  async updateNotes(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingNotesDto,
  ) {
    return { data: await this.bookings.updateNotes(id, dto.internalNotes) };
  }
}
