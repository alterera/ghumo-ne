import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Patch,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { PrismaService } from '../../database/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { toUserView } from './users.mapper.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  @ApiOperation({ summary: 'Current user profile' })
  async me(@CurrentUser() auth: AuthUser) {
    const user = await this.prisma.user.findUnique({ where: { id: auth.id } });
    if (!user) throw new NotFoundException('User not found');
    return { data: toUserView(user) };
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update name or email' })
  async update(@CurrentUser() auth: AuthUser, @Body() dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: auth.id },
      data: dto,
    });
    return { data: toUserView(user) };
  }
}
