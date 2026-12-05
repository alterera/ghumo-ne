import { BadRequestException, Injectable } from '@nestjs/common';
import { normalizeIndianMobile } from '../../common/utils/phone.util.js';
import { PrismaService } from '../../database/prisma.service.js';
import { toUserView } from '../users/users.mapper.js';
import { OtpService } from './otp.service.js';
import { TokenService } from './token.service.js';

interface ClientInfo {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
  ) {}

  async requestOtp(rawPhone: string, client: ClientInfo) {
    const phone = this.normalize(rawPhone);
    return this.otp.issue(phone, client.ipAddress);
  }

  async verifyOtp(rawPhone: string, code: string, client: ClientInfo) {
    const phone = this.normalize(rawPhone);
    await this.otp.verify(phone, code);

    const user = await this.prisma.user.upsert({
      where: { phone },
      create: { phone, lastLoginAt: new Date() },
      update: { lastLoginAt: new Date() },
    });
    if (!user.isActive) {
      throw new BadRequestException(
        'This account is disabled. Please contact support.',
      );
    }

    const tokens = await this.tokens.issue(user, client);
    return { ...tokens, user: toUserView(user) };
  }

  refresh(refreshToken: string, client: ClientInfo) {
    return this.tokens.rotate(refreshToken, client);
  }

  logout(refreshToken: string) {
    return this.tokens.revoke(refreshToken);
  }

  private normalize(raw: string): string {
    const phone = normalizeIndianMobile(raw);
    if (!phone)
      throw new BadRequestException(
        'Enter a valid 10-digit Indian mobile number.',
      );
    return phone;
  }
}
