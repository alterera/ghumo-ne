import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Cache tags understood by the Next.js frontend (see frontend/lib/api/tags.ts). */
export const CacheTags = {
  trips: 'trips',
  trip: (slug: string) => `trip:${slug}`,
  destinations: 'destinations',
  testimonials: 'testimonials',
} as const;

/**
 * Tells the frontend (Vercel) to refresh cached pages after content changes,
 * so trip pages, seat counts and the sitemap stay current without a redeploy.
 */
@Injectable()
export class RevalidationService {
  private readonly logger = new Logger(RevalidationService.name);

  constructor(private readonly config: ConfigService) {}

  /** Fire-and-forget: never blocks or fails the calling request. */
  revalidate(tags: string[]): void {
    const url = this.config.get<string>('FRONTEND_REVALIDATE_URL');
    if (!url || tags.length === 0) return;

    void fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-revalidate-secret': this.config.getOrThrow<string>(
          'FRONTEND_REVALIDATE_SECRET',
        ),
      },
      body: JSON.stringify({ tags: [...new Set(tags)] }),
      signal: AbortSignal.timeout(5_000),
    })
      .then((res) => {
        if (!res.ok)
          this.logger.warn(
            { status: res.status, tags },
            'Frontend revalidation rejected',
          );
      })
      .catch((err: unknown) =>
        this.logger.warn({ err, tags }, 'Frontend revalidation failed'),
      );
  }
}
