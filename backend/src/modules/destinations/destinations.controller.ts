import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import {
  CreateDestinationDto,
  UpdateDestinationDto,
} from './dto/destination.dto.js';
import { DestinationsService } from './destinations.service.js';

@ApiTags('destinations')
@Public()
@Controller('destinations')
export class DestinationsController {
  constructor(private readonly destinations: DestinationsService) {}

  @Get()
  @ApiOperation({ summary: 'List published destinations' })
  async list() {
    return { data: await this.destinations.listPublished() };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get a published destination' })
  async get(@Param('slug') slug: string) {
    return { data: await this.destinations.getPublishedBySlug(slug) };
  }
}

@ApiTags('admin / destinations')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/destinations')
export class AdminDestinationsController {
  constructor(private readonly destinations: DestinationsService) {}

  @Get()
  async list() {
    return { data: await this.destinations.listAll() };
  }

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateDestinationDto) {
    return { data: await this.destinations.create(dto) };
  }

  @Patch(':id')
  @Roles('ADMIN')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDestinationDto,
  ) {
    return { data: await this.destinations.update(id, dto) };
  }
}
