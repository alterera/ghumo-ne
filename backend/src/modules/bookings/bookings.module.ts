import { Module } from '@nestjs/common';
import { BookingMaintenanceTask } from './booking-maintenance.task.js';
import {
  AdminBookingsController,
  BookingsController,
} from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({
  controllers: [BookingsController, AdminBookingsController],
  providers: [BookingsService, BookingMaintenanceTask],
  exports: [BookingsService],
})
export class BookingsModule {}
