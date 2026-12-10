import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';

export interface JwtPayload {
  sub: string;
  phone: string;
  role: User['role'];
}

export interface TokenPair {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

/** How long a just-rotated refresh token may still be exchanged (concurrent requests). */
export const REUSE_GRACE_SECONDS = 30;

interface ClientInfo {
  userAgent?: string;
  ipAddress?: string;
}

/**
 * Access tokens: short-lived JWTs.
 * Refresh tokens: random opaque strings, stored hashed, rotated on every use.
 * Re-using a rotated refresh token revokes every session of that user (theft detection).
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async issue(
    user: Pick<User, 'id' | 'phone' | 'role'>,
    client: ClientInfo,
  ): Promise<TokenPair> {
    const payload: JwtPayload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
    };
    const accessToken = await this.jwt.signAsync(payload);
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken);

    const refreshToken = randomBytes(48).toString('base64url');
    const ttlDays = this.config.get<number>('REFRESH_TOKEN_TTL_DAYS', 30);
    const refreshExpiresAt = new Date(
      Date.now() + ttlDays * 24 * 60 * 60 * 1000,
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hash(refreshToken),
        expiresAt: refreshExpiresAt,
        userAgent: client.userAgent?.slice(0, 300),
        ipAddress: client.ipAddress,
      },
    });

    return {
      accessToken,
      accessTokenExpiresAt: new Date(exp * 1000).toISOString(),
      refreshToken,
      refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
    };
  }

  async rotate(refreshToken: string, client: ClientInfo): Promise<TokenPair> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(refreshToken) },
      include: { user: true },
    });

    if (!stored)
      throw new UnauthorizedException('Session expired. Please log in again.');

    if (stored.expiresAt <= new Date() || !stored.user.isActive) {
      throw new UnauthorizedException('Session expired. Please log in again.');
    }

    if (stored.revokedAt) {
      // Several requests from the same browser can refresh at once (page + prefetches).
      // The losers present a token that was rotated a moment ago: give them a pair too.
      if (this.withinGrace(stored.rotatedAt)) {
        return this.issue(stored.user, client);
      }
      // A token rotated long ago being replayed means it was copied: end every session.
      if (stored.rotatedAt) await this.revokeAllForUser(stored.userId);
      throw new UnauthorizedException('Session expired. Please log in again.');
    }

    const now = new Date();
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: now, rotatedAt: now },
    });
    if (count === 0) {
      // Revoked between our read and write: fine only if a parallel refresh rotated it.
      const latest = await this.prisma.refreshToken.findUnique({
        where: { id: stored.id },
        select: { rotatedAt: true },
      });
      if (!this.withinGrace(latest?.rotatedAt ?? null))
        throw new UnauthorizedException(
          'Session expired. Please log in again.',
        );
    }

    return this.issue(stored.user, client);
  }

  async revoke(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private withinGrace(rotatedAt: Date | null): boolean {
    return (
      rotatedAt !== null &&
      Date.now() - rotatedAt.getTime() < REUSE_GRACE_SECONDS * 1000
    );
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
