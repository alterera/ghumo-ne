import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import {
  CacheTags,
  RevalidationService,
} from '../revalidation/revalidation.service.js';
import type {
  CreateDestinationDto,
  UpdateDestinationDto,
} from './dto/destination.dto.js';
import { toDestinationView } from './destinations.mapper.js';

@Injectable()
export class DestinationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidation: RevalidationService,
  ) {}

  async listPublished() {
    const rows = await this.prisma.destination.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toDestinationView);
  }

  async getPublishedBySlug(slug: string) {
    const row = await this.prisma.destination.findFirst({
      where: { slug, isPublished: true },
    });
    if (!row) throw new NotFoundException('Destination not found');
    return toDestinationView(row);
  }

  async listAll() {
    const rows = await this.prisma.destination.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toDestinationView);
  }

  async create(dto: CreateDestinationDto) {
    const row = await this.prisma.destination.create({ data: dto });
    this.revalidation.revalidate([CacheTags.destinations]);
    return toDestinationView(row);
  }

  async update(id: string, dto: UpdateDestinationDto) {
    await this.ensureExists(id);
    const row = await this.prisma.destination.update({
      where: { id },
      data: dto,
    });
    this.revalidation.revalidate([CacheTags.destinations, CacheTags.trips]);
    return toDestinationView(row);
  }

  private async ensureExists(id: string) {
    const exists = await this.prisma.destination.count({ where: { id } });
    if (!exists) throw new NotFoundException('Destination not found');
  }
}
