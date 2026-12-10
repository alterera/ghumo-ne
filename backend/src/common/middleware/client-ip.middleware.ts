import type { NextFunction, Request, Response } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export const INTERNAL_SECRET_HEADER = 'x-internal-secret';
export const CLIENT_IP_HEADER = 'x-client-ip';

function sameSecret(a: string, b: string): boolean {
  // Hash first so the comparison is constant-time regardless of length.
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * The website calls the API from its own servers (Vercel), so every request would look
 * like it came from a handful of Vercel IPs and share one rate limit. When the request
 * carries the shared INTERNAL_API_SECRET, trust the visitor IP it forwards instead:
 * rate limits and OTP audit logs then apply per real visitor.
 *
 * Without the secret the headers are ignored, so nobody can spoof an IP from outside.
 */
export function clientIpMiddleware(secret: string | undefined) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const provided = req.headers[INTERNAL_SECRET_HEADER];
    const forwarded = req.headers[CLIENT_IP_HEADER];
    delete req.headers[INTERNAL_SECRET_HEADER];
    delete req.headers[CLIENT_IP_HEADER];

    if (
      !secret ||
      typeof provided !== 'string' ||
      !sameSecret(provided, secret)
    )
      return next();

    req.internalCaller = true;
    const ip = typeof forwarded === 'string' ? forwarded.trim() : '';
    if (isIP(ip)) {
      // Express exposes req.ip as a getter; shadow it for this request only.
      Object.defineProperty(req, 'ip', { value: ip, configurable: true });
      req.clientIpForwarded = true;
    }
    next();
  };
}
