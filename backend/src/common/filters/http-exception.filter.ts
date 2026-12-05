import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { Prisma } from '../../generated/prisma/client.js';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  requestId?: string;
  timestamp: string;
  path: string;
}

/**
 * Turns every thrown error into one JSON shape:
 * { statusCode, error, message, requestId, timestamp, path }
 * Internal details are logged, never sent to the client.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { id?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'Something went wrong. Please try again.';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      error = STATUS_CODES[status] ?? 'Error';
      if (typeof body === 'string') {
        message = body;
      } else {
        const b = body as { message?: string | string[] };
        message = b.message ?? exception.message;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        error = 'Conflict';
        message = 'A record with these details already exists.';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        error = 'Not Found';
        message = 'The requested record was not found.';
      }
    }

    if (status >= 500) {
      this.logger.error(
        { err: exception, path: request.url, method: request.method },
        exception instanceof Error ? exception.message : 'Unhandled error',
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error,
      message,
      requestId: request.id ? String(request.id) : undefined,
      timestamp: new Date().toISOString(),
      path: request.url,
    };
    response.status(status).json(body);
  }
}
