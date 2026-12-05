import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Creates a challenge and sends the code. Returns seconds until a resend is allowed. */
  async issue(
    phone: string,
    ipAddress?: string,
  ): Promise<{ resendAfterSeconds: number }> {
    const cooldown = this.config.get<number>('OTP_RESEND_COOLDOWN_SECONDS', 30);
    const maxPerHour = this.config.get<number>('OTP_MAX_PER_HOUR', 5);
    const now = Date.now();

    const latest = await this.prisma.otpChallenge.findFirst({
      where: { phone },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (latest) {
      const waited = (now - latest.createdAt.getTime()) / 1000;
      if (waited < cooldown) {
        throw new HttpException(
          `Please wait ${Math.ceil(cooldown - waited)} seconds before requesting another code.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const sentLastHour = await this.prisma.otpChallenge.count({
      where: { phone, createdAt: { gte: new Date(now - 60 * 60 * 1000) } },
    });
    if (sentLastHour >= maxPerHour) {
      throw new HttpException(
        'Too many codes requested. Please try again in an hour.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const challenge = await this.prisma.otpChallenge.create({
      data: {
        phone,
        codeHash: this.hash(phone, code),
        expiresAt: new Date(
          now + this.config.get<number>('OTP_TTL_SECONDS', 300) * 1000,
        ),
        ipAddress,
      },
    });

    try {
      await this.notifications.sendLoginOtp(phone, code, challenge.id);
    } catch (err) {
      // Do not count an unsent code against the customer's cooldown.
      await this.prisma.otpChallenge.delete({ where: { id: challenge.id } });
      throw err;
    }
    return { resendAfterSeconds: cooldown };
  }

  /** Consumes the latest valid challenge for the phone. Throws if the code is wrong. */
  async verify(phone: string, code: string): Promise<void> {
    const maxAttempts = this.config.get<number>('OTP_MAX_ATTEMPTS', 5);
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: { phone, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge || challenge.attempts >= maxAttempts) {
      throw new BadRequestException(
        'This code has expired. Please request a new one.',
      );
    }

    const expected = Buffer.from(challenge.codeHash, 'hex');
    const actual = Buffer.from(this.hash(phone, code), 'hex');
    if (!timingSafeEqual(expected, actual)) {
      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException(
        'That code is not correct. Please try again.',
      );
    }

    // Conditional update so a code can only be used once, even under concurrent requests.
    const { count } = await this.prisma.otpChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (count === 0) {
      throw new BadRequestException('This code has already been used.');
    }
  }

  private hash(phone: string, code: string): string {
    return createHmac(
      'sha256',
      this.config.getOrThrow<string>('OTP_HASH_SECRET'),
    )
      .update(`${phone}:${code}`)
      .digest('hex');
  }
}
