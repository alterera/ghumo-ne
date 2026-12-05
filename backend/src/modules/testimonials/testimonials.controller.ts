import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { PrismaService } from '../../database/prisma.service.js';
import {
  CacheTags,
  RevalidationService,
} from '../revalidation/revalidation.service.js';
import {
  CreateTestimonialDto,
  UpdateTestimonialDto,
} from './dto/testimonial.dto.js';

const publicSelect = {
  id: true,
  authorName: true,
  authorLocation: true,
  tripTitle: true,
  quote: true,
};

@ApiTags('testimonials')
@Controller()
export class TestimonialsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidation: RevalidationService,
  ) {}

  @Public()
  @Get('testimonials')
  async list() {
    const data = await this.prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: publicSelect,
    });
    return { data };
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'STAFF')
  @Get('admin/testimonials')
  async listAll() {
    return {
      data: await this.prisma.testimonial.findMany({
        orderBy: { sortOrder: 'asc' },
      }),
    };
  }

  @ApiBearerAuth()
  @Roles('ADMIN')
  @Post('admin/testimonials')
  async create(@Body() dto: CreateTestimonialDto) {
    const data = await this.prisma.testimonial.create({ data: dto });
    this.revalidation.revalidate([CacheTags.testimonials]);
    return { data };
  }

  @ApiBearerAuth()
  @Roles('ADMIN')
  @Patch('admin/testimonials/:id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTestimonialDto,
  ) {
    const data = await this.prisma.testimonial.update({
      where: { id },
      data: dto,
    });
    this.revalidation.revalidate([CacheTags.testimonials]);
    return { data };
  }

  @ApiBearerAuth()
  @Roles('ADMIN')
  @Delete('admin/testimonials/:id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.prisma.testimonial.delete({ where: { id } });
    this.revalidation.revalidate([CacheTags.testimonials]);
  }
}
