import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, User } from '../../generated/prisma/client.js';
import { paginate, toSkipTake } from '../../common/dto/pagination.dto.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { normalizeIndianMobile } from '../../common/utils/phone.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import type {
  AdminCreateUserDto,
  AdminUpdateUserDto,
  ListUsersQueryDto,
} from './dto/admin-user.dto.js';

export interface AdminUserView {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: User['role'];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  bookingsCount: number;
}

type UserWithCount = User & { _count: { bookings: number } };

function toAdminUser(u: UserWithCount): AdminUserView {
  return {
    id: u.id,
    phone: u.phone,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    bookingsCount: u._count.bookings,
  };
}

const withCount = { _count: { select: { bookings: true } } } as const;

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListUsersQueryDto) {
    const where: Prisma.UserWhereInput = {};
    if (query.role) where.role = query.role;
    if (query.active !== undefined) where.isActive = query.active;
    const q = query.search?.trim();
    if (q) {
      const digits = q.replace(/\D/g, '');
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
      ];
    }
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: withCount,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(query),
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginate(rows.map(toAdminUser), total, query);
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: withCount,
    });
    if (!user) throw new NotFoundException('User not found');
    return toAdminUser(user);
  }

  async create(dto: AdminCreateUserDto) {
    const phone = normalizeIndianMobile(dto.phone);
    if (!phone)
      throw new BadRequestException(
        'Enter a valid 10-digit Indian mobile number.',
      );
    const exists = await this.prisma.user.findUnique({ where: { phone } });
    if (exists)
      throw new ConflictException('A user with this phone already exists.');
    const user = await this.prisma.user.create({
      data: {
        phone,
        name: dto.name,
        email: dto.email,
        role: dto.role ?? 'CUSTOMER',
      },
      include: withCount,
    });
    return toAdminUser(user);
  }

  async update(actor: AuthUser, id: string, dto: AdminUpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    if (id === actor.id) {
      if (dto.isActive === false)
        throw new ForbiddenException('You cannot deactivate your own account.');
      if (dto.role && dto.role !== 'ADMIN')
        throw new ForbiddenException('You cannot remove your own admin role.');
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: {
          name: dto.name,
          email: dto.email,
          role: dto.role,
          isActive: dto.isActive,
        },
        include: withCount,
      });
      // A disabled account or a role change ends every session: the next login
      // picks up the new state, and old access tokens expire within minutes.
      const roleChanged = dto.role !== undefined && dto.role !== existing.role;
      if (dto.isActive === false || roleChanged) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return updated;
    });
    return toAdminUser(user);
  }
}
