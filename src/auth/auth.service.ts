import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../generated/prisma/client';
import {
  AUTH_ERROR,
  OTP_PURPOSES,
  OTP_TTL_MS,
} from '../common/constants/auth-otp.constants';
import { PDF_DOWNLOAD_STATUS } from '../common/constants/pdf-downloads.constants';
import { toPublicUser } from '../common/mappers/user.mapper';
import {
  parseExpiresInToSeconds,
  throwAuthError,
} from '../common/utils/auth-error.util';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import {
  validateIdentificationNumber,
  validatePhoneNumber,
} from '../common/utils/user-validation.util';
import { MailService } from '../mail/mail.service';
import { MailTemplateId } from '../mail/mail.types';
import { PrismaService } from '../prisma/prisma.service';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SignupDto } from './dto/signup.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { OtpService } from './otp.service';

const SALT_ROUNDS = 10;

type RequestMeta = {
  requestIp?: string | null;
  userAgent?: string | null;
};

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
    private readonly otpService: OtpService,
  ) {}

  async signup(dto: SignupDto, meta: RequestMeta = {}) {
    const email = this.otpService.normalizeEmail(dto.email);
    const existing = await this.prisma.user.findFirst({
      where: { email, ...notDeletedWhere },
    });
    if (existing) {
      throwAuthError(
        HttpStatus.CONFLICT,
        AUTH_ERROR.EMAIL_ALREADY_IN_USE,
        'Email is already registered',
      );
    }

    const nationality = dto.nationality;
    const deviceType = dto.deviceType ?? 'unknown';
    const isAndroid = deviceType === 'android';

    const phoneNumber = validatePhoneNumber(dto.phoneNumber, nationality, {
      required: isAndroid,
    });
    const identificationNumber = validateIdentificationNumber(
      dto.identificationNumber,
      nationality,
      { required: isAndroid && nationality === 'Malaysian' },
    );

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const now = new Date();

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName,
        phoneNumber,
        nationality,
        country: nationality,
        identificationNumber,
        role: UserRole.user,
        institution: '',
        programme: '',
        occupation: '',
        experienceLevel: '',
        areasOfInterest: [],
        professionalMembership: '',
        deviceType,
        isEmailVerified: false,
        lastLoginAt: now,
        lastActiveAt: now,
      },
    });

    const { expiresInSec } = await this.sendOtpEmail({
      user,
      purpose: OTP_PURPOSES.EMAIL_VERIFY,
      meta,
    });

    return {
      uid: user.id,
      email: user.email,
      fullName: user.fullName,
      isEmailVerified: false,
      otpSent: true,
      otpExpiresInSec: expiresInSec,
      message:
        'Account created. Enter the verification code sent to your email.',
    };
  }

  async verifyOtp(dto: VerifyOtpDto, meta: RequestMeta = {}) {
    const email = this.otpService.normalizeEmail(dto.email);
    const verified = await this.otpService.verifyOtp({
      email,
      otp: dto.otp,
      purpose: dto.purpose,
    });

    if (dto.purpose === OTP_PURPOSES.EMAIL_VERIFY) {
      const user = await this.prisma.user.findFirst({
        where: { email, ...notDeletedWhere },
      });
      if (!user) {
        throwAuthError(
          HttpStatus.NOT_FOUND,
          AUTH_ERROR.USER_NOT_FOUND,
          'User not found',
        );
      }

      const now = new Date();
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          lastLoginAt: now,
          lastActiveAt: now,
        },
      });

      const tokens = await this.issueTokenPair(updated, meta);
      return {
        verified: true,
        isEmailVerified: true,
        ...tokens,
        user: {
          uid: updated.id,
          email: updated.email,
          fullName: updated.fullName,
          role: updated.role,
          isEmailVerified: true,
        },
      };
    }

    if (!dto.newPassword) {
      throwAuthError(
        HttpStatus.BAD_REQUEST,
        AUTH_ERROR.VALIDATION_ERROR,
        'newPassword is required for password reset',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { email, ...notDeletedWhere },
    });
    if (!user) {
      throwAuthError(
        HttpStatus.NOT_FOUND,
        AUTH_ERROR.USER_NOT_FOUND,
        'User not found',
      );
    }

    await this.applyPasswordReset(user.id, dto.newPassword);
    return {
      verified: true,
      passwordReset: true,
      message: 'Password updated successfully. You can now log in.',
      userId: verified.userId ?? user.id,
    };
  }

  async resendOtp(dto: ResendOtpDto, meta: RequestMeta = {}) {
    const email = this.otpService.normalizeEmail(dto.email);
    const user = await this.prisma.user.findFirst({
      where: { email, ...notDeletedWhere },
    });

    if (!user) {
      throwAuthError(
        HttpStatus.NOT_FOUND,
        AUTH_ERROR.USER_NOT_FOUND,
        'User not found',
      );
    }

    if (
      dto.purpose === OTP_PURPOSES.EMAIL_VERIFY &&
      user.isEmailVerified
    ) {
      throwAuthError(
        HttpStatus.BAD_REQUEST,
        AUTH_ERROR.ALREADY_VERIFIED,
        'Email is already verified.',
      );
    }

    const { expiresInSec, retryAfterSec } = await this.sendOtpEmail({
      user,
      purpose: dto.purpose,
      meta,
    });

    return {
      otpSent: true,
      otpExpiresInSec: expiresInSec,
      retryAfterSec,
      message: 'Verification code sent.',
    };
  }

  async login(dto: LoginDto, meta: RequestMeta = {}) {
    const email = this.otpService.normalizeEmail(dto.email);
    const user = await this.prisma.user.findFirst({
      where: { email, ...notDeletedWhere },
    });
    if (!user) {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.INVALID_CREDENTIALS,
        'Invalid email or password',
      );
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.INVALID_CREDENTIALS,
        'Invalid email or password',
      );
    }

    if (!user.isEmailVerified) {
      throwAuthError(
        HttpStatus.FORBIDDEN,
        AUTH_ERROR.EMAIL_NOT_VERIFIED,
        'Please verify your email with the OTP code before logging in.',
        { email: user.email },
      );
    }

    const now = new Date();
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: now,
        lastActiveAt: now,
        ...(dto.deviceType ? { deviceType: dto.deviceType } : {}),
      },
    });

    const tokens = await this.issueTokenPair(updated, meta);
    return {
      ...tokens,
      role: updated.role,
      user: toPublicUser(updated),
    };
  }

  async forgotPassword(dto: ForgotPasswordDto, meta: RequestMeta = {}) {
    const email = this.otpService.normalizeEmail(dto.email);
    const user = await this.prisma.user.findFirst({
      where: { email, ...notDeletedWhere },
    });

    if (user) {
      try {
        await this.sendOtpEmail({
          user,
          purpose: OTP_PURPOSES.PASSWORD_RESET,
          meta,
        });
      } catch {
        // Keep response generic to avoid account enumeration / provider leaks.
      }
    }

    return {
      otpSent: true,
      message:
        'If an account exists for this email, a reset code has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestMeta = {}) {
    return this.verifyOtp(
      {
        email: dto.email,
        otp: dto.otp,
        purpose: OTP_PURPOSES.PASSWORD_RESET,
        newPassword: dto.newPassword,
        confirmPassword: dto.confirmPassword,
      },
      meta,
    );
  }

  async refresh(dto: RefreshTokenDto, meta: RequestMeta = {}) {
    const refreshSecret = this.getRefreshSecret();
    let payload: { sub: string; email: string; role: string; typ?: string };

    try {
      payload = await this.jwtService.verifyAsync(dto.refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.UNAUTHORIZED,
        'Invalid or expired refresh token',
      );
    }

    if (payload.typ !== 'refresh') {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.UNAUTHORIZED,
        'Invalid or expired refresh token',
      );
    }

    const tokenHash = this.otpService.hashToken(dto.refreshToken);
    const stored = await this.prisma.authRefreshToken.findFirst({
      where: {
        tokenHash,
        userId: payload.sub,
        revokedAt: null,
        ...notDeletedWhere,
      },
    });

    if (!stored || stored.expiresAt.getTime() <= Date.now()) {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.UNAUTHORIZED,
        'Invalid or expired refresh token',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, ...notDeletedWhere },
    });
    if (!user) {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.UNAUTHORIZED,
        'Invalid or expired refresh token',
      );
    }

    await this.prisma.authRefreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), ...softDeleteData() },
    });

    const tokens = await this.issueTokenPair(user, meta);
    return {
      ...tokens,
      user: {
        uid: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    };
  }

  async logout(userId: string, refreshToken?: string) {
    const now = new Date();
    if (refreshToken) {
      const tokenHash = this.otpService.hashToken(refreshToken);
      await this.prisma.authRefreshToken.updateMany({
        where: {
          userId,
          tokenHash,
          revokedAt: null,
          ...notDeletedWhere,
        },
        data: {
          revokedAt: now,
          ...softDeleteData(),
        },
      });
    } else {
      await this.prisma.authRefreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...notDeletedWhere,
        },
        data: {
          revokedAt: now,
          ...softDeleteData(),
        },
      });
    }

    return { message: 'Logged out successfully' };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toPublicUser(user);
  }

  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throwAuthError(
        HttpStatus.UNAUTHORIZED,
        AUTH_ERROR.INVALID_CREDENTIALS,
        'Invalid password',
      );
    }

    const deleted = softDeleteData();
    await this.prisma.$transaction([
      this.prisma.project.updateMany({
        where: { userId, ...notDeletedWhere },
        data: deleted,
      }),
      this.prisma.lectureNotesPurchase.updateMany({
        where: { userId, ...notDeletedWhere },
        data: deleted,
      }),
      this.prisma.pdfDownload.updateMany({
        where: { userId, ...notDeletedWhere },
        data: {
          ...deleted,
          isActive: false,
          status: PDF_DOWNLOAD_STATUS.DELETED,
        },
      }),
      this.prisma.authOtp.updateMany({
        where: {
          OR: [{ userId }, { email: user.email }],
          ...notDeletedWhere,
        },
        data: deleted,
      }),
      this.prisma.authRefreshToken.updateMany({
        where: { userId, ...notDeletedWhere },
        data: {
          ...deleted,
          revokedAt: new Date(),
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: deleted,
      }),
    ]);

    return { message: 'Account deleted successfully' };
  }

  private async sendOtpEmail(input: {
    user: User;
    purpose: (typeof OTP_PURPOSES)[keyof typeof OTP_PURPOSES];
    meta: RequestMeta;
  }) {
    const { otp, expiresInSec, retryAfterSec } =
      await this.otpService.createAndStoreOtp({
        email: input.user.email,
        purpose: input.purpose,
        userId: input.user.id,
        requestIp: input.meta.requestIp,
        userAgent: input.meta.userAgent,
      });

    const expiresInMinutes = Math.floor(
      (Number(this.config.get<string>('OTP_TTL_MS')) || OTP_TTL_MS) / 60000,
    );
    const isVerify = input.purpose === OTP_PURPOSES.EMAIL_VERIFY;
    const template = isVerify
      ? MailTemplateId.EMAIL_VERIFY_OTP
      : MailTemplateId.PASSWORD_RESET_OTP;
    const subject = isVerify
      ? 'Your Tropiter verification code'
      : 'Your Tropiter password reset code';

    const debugReturn =
      this.config.get<string>('OTP_DEBUG_RETURN') === 'true' &&
      (this.config.get<string>('NODE_ENV') ?? 'development') !== 'production';

    try {
      await this.mailService.sendEmail({
        to: input.user.email,
        subject,
        template,
        context: {
          fullName: input.user.fullName,
          otp,
          expiresInMinutes,
          appName: 'Tropiter',
        },
        tags: [
          { name: 'template', value: template },
          { name: 'purpose', value: input.purpose },
        ],
      });
    } catch {
      throwAuthError(
        HttpStatus.SERVICE_UNAVAILABLE,
        AUTH_ERROR.EMAIL_DELIVERY_FAILED,
        'Unable to send email right now. Please try again later.',
      );
    }

    return {
      expiresInSec,
      retryAfterSec,
      ...(debugReturn ? { debugOtp: otp } : {}),
    };
  }

  private async applyPasswordReset(userId: string, newPassword: string) {
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.authRefreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...notDeletedWhere,
        },
        data: {
          revokedAt: now,
          ...softDeleteData(),
        },
      }),
    ]);
  }

  private async issueTokenPair(
    user: User,
    meta: RequestMeta = {},
  ): Promise<TokenPair> {
    const accessExpiresIn =
      this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ??
      this.config.get<string>('JWT_EXPIRES_IN') ??
      '7d';
    const refreshExpiresIn =
      this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '30d';
    const accessSecret = this.getAccessSecret();
    const refreshSecret = this.getRefreshSecret();

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: user.id,
          email: user.email,
          role: user.role,
          typ: 'access',
        },
        {
          secret: accessSecret,
          expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
      this.jwtService.signAsync(
        {
          sub: user.id,
          email: user.email,
          role: user.role,
          typ: 'refresh',
        },
        {
          secret: refreshSecret,
          expiresIn: refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      ),
    ]);

    const refreshSeconds = parseExpiresInToSeconds(refreshExpiresIn);
    await this.prisma.authRefreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.otpService.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshSeconds * 1000),
        requestIp: meta.requestIp ?? null,
        userAgent: meta.userAgent ?? null,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: parseExpiresInToSeconds(accessExpiresIn),
    };
  }

  private getAccessSecret(): string {
    return (
      this.config.get<string>('JWT_ACCESS_SECRET') ??
      this.config.get<string>('JWT_SECRET') ??
      'tropiter-dev-secret'
    );
  }

  private getRefreshSecret(): string {
    return (
      this.config.get<string>('JWT_REFRESH_SECRET') ??
      this.config.get<string>('JWT_SECRET') ??
      'tropiter-dev-secret'
    );
  }
}
