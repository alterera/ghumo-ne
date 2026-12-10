import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CreateDepartureDto, UpdateDepartureDto } from './dto/departure.dto.js';
import {
  CreateTripDto,
  ListTripsQueryDto,
  UpdateTripDto,
} from './dto/trip.dto.js';
import { TripsService } from './trips.service.js';

@ApiTags('trips')
@Public()
@Controller()
export class TripsController {
  constructor(private readonly trips: TripsService) {}

  @Get('trips')
  @ApiOperation({ summary: 'List published trips with bookable departures' })
  async list(@Query() query: ListTripsQueryDto) {
    return { data: await this.trips.listPublished(query) };
  }

  @Get('trips/:slug')
  @ApiOperation({ summary: 'Get a published trip by slug' })
  async get(@Param('slug') slug: string) {
    return { data: await this.trips.getPublishedBySlug(slug) };
  }

  @Get('departures/upcoming')
  @ApiOperation({ summary: 'Next departures with seats available' })
  async upcoming(
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
  ) {
    return {
      data: await this.trips.upcomingDepartures(
        Math.min(Math.max(limit, 1), 20),
      ),
    };
  }
}

@ApiTags('admin / trips')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin')
export class AdminTripsController {
  constructor(private readonly trips: TripsService) {}

  @Get('trips')
  async list() {
    return { data: await this.trips.listAll() };
  }

  @Get('trips/:id')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.trips.getById(id) };
  }

  @Post('trips')
  @Roles('ADMIN')
  async create(@Body() dto: CreateTripDto) {
    return { data: await this.trips.create(dto) };
  }

  @Patch('trips/:id')
  @Roles('ADMIN')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTripDto,
  ) {
    return { data: await this.trips.update(id, dto) };
  }

  @Delete('trips/:id')
  @Roles('ADMIN')
  @ApiOperation({
    summary:
      'Delete a trip that was never booked; trips with bookings are archived instead',
  })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.trips.remove(id) };
  }

  @Post('trips/:id/archive')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Archive a trip (hidden from the site, kept for bookings)',
  })
  async archive(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.trips.archive(id) };
  }

  @Post('trips/:id/departures')
  @Roles('ADMIN')
  async addDeparture(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDepartureDto,
  ) {
    return { data: await this.trips.addDeparture(id, dto) };
  }

  @Patch('departures/:id')
  @Roles('ADMIN')
  async updateDeparture(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartureDto,
  ) {
    return { data: await this.trips.updateDeparture(id, dto) };
  }
}
