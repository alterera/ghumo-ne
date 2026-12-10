import type { NextFunction, Request, Response } from 'express';
import { clientIpMiddleware } from './client-ip.middleware.js';

const SECRET = 's'.repeat(40);

function run(headers: Record<string, string>, secret = SECRET) {
  const req = { headers: { ...headers }, ip: '10.0.0.1' } as unknown as Request;
  const next = vi.fn() as NextFunction;
  clientIpMiddleware(secret)(req, {} as Response, next);
  expect(next).toHaveBeenCalledOnce();
  return req;
}

describe('clientIpMiddleware', () => {
  it('uses the forwarded visitor IP when the secret matches', () => {
    const req = run({
      'x-internal-secret': SECRET,
      'x-client-ip': '203.0.113.7',
    });
    expect(req.ip).toBe('203.0.113.7');
    expect(req.internalCaller).toBe(true);
    expect(req.clientIpForwarded).toBe(true);
  });

  it('ignores the forwarded IP when the secret is wrong', () => {
    const req = run({
      'x-internal-secret': 'nope',
      'x-client-ip': '203.0.113.7',
    });
    expect(req.ip).toBe('10.0.0.1');
    expect(req.internalCaller).toBeUndefined();
  });

  it('ignores everything when no secret is configured', () => {
    const req = run(
      { 'x-internal-secret': SECRET, 'x-client-ip': '203.0.113.7' },
      '',
    );
    expect(req.ip).toBe('10.0.0.1');
  });

  it('marks a trusted server call without a visitor IP, and rejects malformed IPs', () => {
    const req = run({
      'x-internal-secret': SECRET,
      'x-client-ip': 'not-an-ip',
    });
    expect(req.ip).toBe('10.0.0.1');
    expect(req.internalCaller).toBe(true);
    expect(req.clientIpForwarded).toBeUndefined();
  });

  it('strips the internal headers so they are never logged or reused', () => {
    const req = run({
      'x-internal-secret': SECRET,
      'x-client-ip': '203.0.113.7',
    });
    expect(req.headers['x-internal-secret']).toBeUndefined();
    expect(req.headers['x-client-ip']).toBeUndefined();
  });
});
