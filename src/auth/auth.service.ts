import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../generated/prisma/client';
import { toPublicUser } from '../common/mappers/user.mapper';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import {
  validateIdentificationNumber,
  validatePhoneNumber,
} from '../common/utils/user-validation.util';
import { PrismaService } from '../prisma/prisma.service';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SignupDto } from './dto/signup.dto';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async signup(dto: SignupDto) {
    const existing = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase(), ...notDeletedWhere },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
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
        email: dto.email.toLowerCase(),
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

    const accessToken = await this.signToken(user);
    return {
      accessToken,
      role: user.role,
      user: toPublicUser(user),
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase(), ...notDeletedWhere },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const now = new Date();
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: user.isEmailVerified,
        lastLoginAt: now,
        lastActiveAt: now,
        ...(dto.deviceType ? { deviceType: dto.deviceType } : {}),
      },
    });

    const accessToken = await this.signToken(updated);
    return {
      accessToken,
      role: updated.role,
      user: toPublicUser(updated),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase(), ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { message: 'Password reset successfully' };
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
      throw new UnauthorizedException('Invalid password');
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
      this.prisma.user.update({
        where: { id: userId },
        data: deleted,
      }),
    ]);


    return { message: 'Account deleted successfully' };
  }

  private async signToken(user: User) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }
}
