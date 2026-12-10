import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Rate limits per visitor IP (see clientIpMiddleware). Requests from the website's own
 * servers that act for no particular visitor (page prerendering, cache refresh) are not
 * limited: they are trusted via the shared secret and would otherwise share one bucket.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override async shouldSkip(
    context: ExecutionContext,
  ): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.internalCaller && !req.clientIpForwarded) return true;
    return super.shouldSkip(context);
  }
}
