import { Module } from '@nestjs/common';
import { AdminTripsController, TripsController } from './trips.controller.js';
import { TripsService } from './trips.service.js';

@Module({
  controllers: [TripsController, AdminTripsController],
  providers: [TripsService],
})
export class TripsModule {}
