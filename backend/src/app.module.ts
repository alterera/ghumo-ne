import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { AppThrottlerGuard } from './common/guards/app-throttler.guard.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { DestinationsModule } from './modules/destinations/destinations.module.js';
import { EnquiriesModule } from './modules/enquiries/enquiries.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { RevalidationModule } from './modules/revalidation/revalidation.module.js';
import { SubscribersModule } from './modules/subscribers/subscribers.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
import { TestimonialsModule } from './modules/testimonials/testimonials.module.js';
import { TripsModule } from './modules/trips/trips.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { UsersModule } from './modules/users/users.module.js';

const isDev = process.env.NODE_ENV !== 'production';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        genReqId: (req, res) => {
          const incoming = req.headers['x-request-id'];
          const id =
            typeof incoming === 'string' && incoming.length <= 100
              ? incoming
              : randomUUID();
          res.setHeader('x-request-id', id);
          return id;
        },
        redact: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.body.code',
          'req.body.refreshToken',
        ],
        autoLogging: {
          ignore: (req) => req.url?.startsWith('/health') ?? false,
        },
        transport: isDev
          ? { target: 'pino-pretty', options: { singleLine: true } }
          : undefined,
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL_MS ?? 60_000),
        limit: Number(process.env.THROTTLE_LIMIT ?? 120),
      },
    ]),
    ScheduleModule.forRoot(),
    DatabaseModule,
    NotificationsModule,
    RevalidationModule,
    HealthModule,
    AuthModule,
    UsersModule,
    DestinationsModule,
    TripsModule,
    BookingsModule,
    PaymentsModule,
    EnquiriesModule,
    TestimonialsModule,
    SubscribersModule,
    StorageModule,
    UploadsModule,
    DashboardModule,
  ],
  providers: [
    // Order matters: rate-limit first, then authenticate, then authorise.
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
