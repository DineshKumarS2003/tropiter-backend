import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import {
  AUTH_ERROR,
  OTP_DIGITS,
  OTP_EXPIRES_IN_SEC,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_RESENDS_PER_HOUR,
  OTP_PURPOSES,
  OTP_RESEND_COOLDOWN_MS,
  OTP_RETRY_AFTER_SEC,
  OTP_TTL_MS,
  type OtpPurpose,
} from '../common/constants/auth-otp.constants';
import { throwAuthError } from '../common/utils/auth-error.util';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';

const SALT_ROUNDS = 10;

export type CreateOtpOptions = {
  email: string;
  purpose: OtpPurpose;
  userId?: string | null;
  requestIp?: string | null;
  userAgent?: string | null;
};

export type VerifyOtpResult = {
  otpId: string;
  userId: string | null;
  email: string;
  purpose: OtpPurpose;
};

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  getExpiresInSec(): number {
    return Math.floor(this.getTtlMs() / 1000) || OTP_EXPIRES_IN_SEC;
  }

  getRetryAfterSec(): number {
    return Math.floor(this.getCooldownMs() / 1000) || OTP_RETRY_AFTER_SEC;
  }

  generateOtpCode(): string {
    const min = 10 ** (OTP_DIGITS - 1);
    const max = 10 ** OTP_DIGITS;
    return randomInt(min, max).toString();
  }

  async hashOtp(otp: string): Promise<string> {
    const pepper = this.config.get<string>('OTP_PEPPER') ?? '';
    return bcrypt.hash(`${otp}${pepper}`, SALT_ROUNDS);
  }

  async compareOtp(otp: string, otpHash: string): Promise<boolean> {
    const pepper = this.config.get<string>('OTP_PEPPER') ?? '';
    return bcrypt.compare(`${otp}${pepper}`, otpHash);
  }

  async createAndStoreOtp(options: CreateOtpOptions): Promise<{
    otp: string;
    expiresInSec: number;
    retryAfterSec: number;
  }> {
    const email = this.normalizeEmail(options.email);
    const now = new Date();
    const ttlMs = this.getTtlMs();
    const cooldownMs = this.getCooldownMs();

    await this.enforceResendLimits(email, options.purpose, now, cooldownMs);

    await this.invalidateActiveOtps(email, options.purpose, now);

    const otp = this.generateOtpCode();
    const otpHash = await this.hashOtp(otp);

    await this.prisma.authOtp.create({
      data: {
        email,
        userId: options.userId ?? null,
        purpose: options.purpose,
        otpHash,
        expiresAt: new Date(now.getTime() + ttlMs),
        attempts: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
        consumedAt: null,
        lastSentAt: now,
        sendCount: 1,
        requestIp: options.requestIp ?? null,
        userAgent: options.userAgent ?? null,
      },
    });

    return {
      otp,
      expiresInSec: this.getExpiresInSec(),
      retryAfterSec: this.getRetryAfterSec(),
    };
  }

  async verifyOtp(input: {
    email: string;
    otp: string;
    purpose: OtpPurpose;
  }): Promise<VerifyOtpResult> {
    const email = this.normalizeEmail(input.email);
    const now = new Date();

    const record = await this.prisma.authOtp.findFirst({
      where: {
        email,
        purpose: input.purpose,
        consumedAt: null,
        ...notDeletedWhere,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throwAuthError(
        HttpStatus.BAD_REQUEST,
        AUTH_ERROR.OTP_INVALID,
        'Invalid or expired verification code.',
      );
    }

    if (record.expiresAt.getTime() <= now.getTime()) {
      throwAuthError(
        HttpStatus.BAD_REQUEST,
        AUTH_ERROR.OTP_EXPIRED,
        'Verification code has expired.',
      );
    }

    if (record.attempts >= record.maxAttempts) {
      throwAuthError(
        HttpStatus.TOO_MANY_REQUESTS,
        AUTH_ERROR.OTP_LOCKED,
        'Too many invalid attempts. Request a new verification code.',
      );
    }

    const valid = await this.compareOtp(input.otp, record.otpHash);
    if (!valid) {
      const attempts = record.attempts + 1;
      await this.prisma.authOtp.update({
        where: { id: record.id },
        data: { attempts, updatedAt: now },
      });

      if (attempts >= record.maxAttempts) {
        throwAuthError(
          HttpStatus.TOO_MANY_REQUESTS,
          AUTH_ERROR.OTP_LOCKED,
          'Too many invalid attempts. Request a new verification code.',
        );
      }

      throwAuthError(
        HttpStatus.BAD_REQUEST,
        AUTH_ERROR.OTP_INVALID,
        'Invalid or expired verification code.',
      );
    }

    await this.prisma.authOtp.update({
      where: { id: record.id },
      data: { consumedAt: now, updatedAt: now },
    });

    return {
      otpId: record.id,
      userId: record.userId,
      email: record.email,
      purpose: record.purpose as OtpPurpose,
    };
  }

  async softDeleteForUser(userId: string, email: string): Promise<void> {
    const deleted = softDeleteData();
    await this.prisma.authOtp.updateMany({
      where: {
        OR: [{ userId }, { email: this.normalizeEmail(email) }],
        ...notDeletedWhere,
      },
      data: deleted,
    });
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  safeEqualHex(a: string, b: string): boolean {
    const aBuf = Buffer.from(a);
    const bBuf = Buffer.from(b);
    if (aBuf.length !== bBuf.length) return false;
    return timingSafeEqual(aBuf, bBuf);
  }

  isValidPurpose(purpose: string): purpose is OtpPurpose {
    return (
      purpose === OTP_PURPOSES.EMAIL_VERIFY ||
      purpose === OTP_PURPOSES.PASSWORD_RESET
    );
  }

  private getTtlMs(): number {
    const configured = Number(this.config.get<string>('OTP_TTL_MS'));
    return Number.isFinite(configured) && configured > 0
      ? configured
      : OTP_TTL_MS;
  }

  private getCooldownMs(): number {
    const configured = Number(
      this.config.get<string>('OTP_RESEND_COOLDOWN_MS'),
    );
    return Number.isFinite(configured) && configured > 0
      ? configured
      : OTP_RESEND_COOLDOWN_MS;
  }

  private async enforceResendLimits(
    email: string,
    purpose: OtpPurpose,
    now: Date,
    cooldownMs: number,
  ): Promise<void> {
    const latest = await this.prisma.authOtp.findFirst({
      where: { email, purpose, ...notDeletedWhere },
      orderBy: { createdAt: 'desc' },
    });

    if (latest) {
      const elapsed = now.getTime() - latest.lastSentAt.getTime();
      if (elapsed < cooldownMs) {
        const retryAfterSec = Math.ceil((cooldownMs - elapsed) / 1000);
        throwAuthError(
          HttpStatus.TOO_MANY_REQUESTS,
          AUTH_ERROR.RESEND_COOLDOWN,
          'Please wait before requesting another verification code.',
          { retryAfterSec },
        );
      }
    }

    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const sentLastHour = await this.prisma.authOtp.count({
      where: {
        email,
        purpose,
        createdAt: { gte: hourAgo },
        ...notDeletedWhere,
      },
    });

    if (sentLastHour >= OTP_MAX_RESENDS_PER_HOUR) {
      throwAuthError(
        HttpStatus.TOO_MANY_REQUESTS,
        AUTH_ERROR.RESEND_LIMIT,
        'Hourly verification code limit reached. Try again later.',
      );
    }
  }

  private async invalidateActiveOtps(
    email: string,
    purpose: OtpPurpose,
    now: Date,
  ): Promise<void> {
    await this.prisma.authOtp.updateMany({
      where: {
        email,
        purpose,
        consumedAt: null,
        ...notDeletedWhere,
      },
      data: {
        consumedAt: now,
        updatedAt: now,
      },
    });
  }
}
