import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../../database/prisma.service.js';
import { REUSE_GRACE_SECONDS, TokenService } from './token.service.js';

const user = {
  id: 'u1',
  phone: '919876543210',
  role: 'CUSTOMER',
  isActive: true,
};

function setup(stored: Record<string, unknown> | null) {
  const prisma = {
    refreshToken: {
      findUnique: vi.fn().mockResolvedValue(stored),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      create: vi.fn().mockResolvedValue({}),
    },
  };
  const jwt = {
    signAsync: vi.fn().mockResolvedValue('access'),
    decode: vi
      .fn()
      .mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 900 }),
  };
  const config = { get: (_k: string, d: unknown) => d };
  const service = new TokenService(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    config as unknown as ConfigService,
  );
  return { service, prisma };
}

const future = () => new Date(Date.now() + 86_400_000);

describe('TokenService.rotate', () => {
  it('rotates a live token and marks it rotated', async () => {
    const { service, prisma } = setup({
      id: 't1',
      userId: 'u1',
      user,
      revokedAt: null,
      rotatedAt: null,
      expiresAt: future(),
    });
    const pair = await service.rotate('rt', {});
    expect(pair.accessToken).toBe('access');
    const data = prisma.refreshToken.updateMany.mock.calls[0][0].data;
    expect(data.revokedAt).toBeInstanceOf(Date);
    expect(data.rotatedAt).toBeInstanceOf(Date);
  });

  it('accepts a token rotated moments ago (concurrent requests) without ending sessions', async () => {
    const justNow = new Date(Date.now() - 2_000);
    const { service, prisma } = setup({
      id: 't1',
      userId: 'u1',
      user,
      revokedAt: justNow,
      rotatedAt: justNow,
      expiresAt: future(),
    });
    await expect(service.rotate('rt', {})).resolves.toHaveProperty(
      'refreshToken',
    );
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('treats an old rotated token as theft and revokes every session', async () => {
    const old = new Date(Date.now() - (REUSE_GRACE_SECONDS + 5) * 1000);
    const { service, prisma } = setup({
      id: 't1',
      userId: 'u1',
      user,
      revokedAt: old,
      rotatedAt: old,
      expiresAt: future(),
    });
    await expect(service.rotate('rt', {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany.mock.calls[0][0].where).toEqual({
      userId: 'u1',
      revokedAt: null,
    });
  });

  it('rejects a logged-out token without the theft response', async () => {
    const { service, prisma } = setup({
      id: 't1',
      userId: 'u1',
      user,
      revokedAt: new Date(),
      rotatedAt: null,
      expiresAt: future(),
    });
    await expect(service.rotate('rt', {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('rejects tokens of disabled users', async () => {
    const { service } = setup({
      id: 't1',
      userId: 'u1',
      user: { ...user, isActive: false },
      revokedAt: null,
      rotatedAt: null,
      expiresAt: future(),
    });
    await expect(service.rotate('rt', {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
