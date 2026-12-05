import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import type { AuthUser } from '../../common/types/auth-user.js';
import { RecordPaymentDto } from './dto/record-payment.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('admin / payments')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/bookings/:bookingId/payments')
export class AdminPaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @ApiOperation({
    summary: 'Record a payment received by UPI, bank transfer or cash',
  })
  async record(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() dto: RecordPaymentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return { data: await this.payments.recordManual(bookingId, dto, user.id) };
  }
}
