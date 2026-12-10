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
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { AdminUsersService } from './admin-users.service.js';
import {
  AdminCreateUserDto,
  AdminUpdateUserDto,
  ListUsersQueryDto,
} from './dto/admin-user.dto.js';

@ApiTags('admin / users')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  @ApiOperation({ summary: 'Users, newest first (paginated, searchable)' })
  list(@Query() query: ListUsersQueryDto) {
    return this.users.list(query);
  }

  @Get(':id')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.users.get(id) };
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Add a user (e.g. a staff member) by phone' })
  async create(@Body() dto: AdminCreateUserDto) {
    return { data: await this.users.create(dto) };
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Edit details, change role, or (de)activate' })
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return { data: await this.users.update(actor, id, dto) };
  }
}
