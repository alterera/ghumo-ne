import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { resolve } from 'node:path';
import { AppModule } from './app.module.js';
import { clientIpMiddleware } from './common/middleware/client-ip.middleware.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  const config = app.get(ConfigService);

  app.useLogger(app.get(Logger));
  // Behind Nginx on the same host: trust it for the client IP (rate limits, audit).
  app.set('trust proxy', 'loopback');
  // Requests from the website's servers forward the real visitor IP (shared secret).
  app.use(clientIpMiddleware(config.get<string>('INTERNAL_API_SECRET')));
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(compression());

  app.enableCors({
    origin: config
      .getOrThrow<string>('CORS_ORIGINS')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
    exposedHeaders: ['x-request-id'],
  });

  // URLs look like https://api.ghumone.com/v1/trips. /health stays unversioned for monitors.
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (config.get<boolean>('UPLOADS_SERVE_STATIC')) {
    // Local development only (STORAGE_DRIVER=local). Production media is served from R2.
    app.useStaticAssets(resolve(config.getOrThrow<string>('UPLOADS_DIR')), {
      prefix: '/uploads/',
      maxAge: '30d',
      immutable: true,
    });
  }

  if (config.get<boolean>('SWAGGER_ENABLED')) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Ghumo Northeast API')
        .setDescription(
          'Trips, departures, bookings and admin operations for ghumone.com',
        )
        .setVersion('1.0')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('docs', app, document);
  }

  app.enableShutdownHooks();
  await app.listen(config.get<number>('PORT', 4000), '127.0.0.1');
}

await bootstrap();
