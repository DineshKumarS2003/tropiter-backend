import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SignupDto } from './dto/signup.dto';

const SALT_ROUNDS = 10;

export type AuthUserResponse = Omit<User, 'passwordHash'>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async signup(dto: SignupDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    if (dto.firebaseId) {
      const byFirebase = await this.prisma.user.findUnique({
        where: { firebaseId: dto.firebaseId },
      });
      if (byFirebase) {
        throw new ConflictException('Firebase user is already registered');
      }
    }

    const role = dto.role === UserRole.admin ? UserRole.admin : UserRole.user;
    const nationality = dto.nationality ?? dto.country;
    const country = dto.country ?? dto.nationality;
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
        phoneNumber: dto.phoneNumber,
        nationality,
        country,
        identificationNumber: dto.identificationNumber,
        role,
        institution: dto.institution ?? '',
        programme: dto.programme ?? '',
        occupation: dto.occupation ?? '',
        experienceLevel: dto.experienceLevel ?? '',
        areasOfInterest: dto.areasOfInterest ?? [],
        professionalMembership: dto.professionalMembership ?? '',
        deviceType: dto.deviceType,
        courseIds: dto.courseIds ?? [],
        firebaseId: dto.firebaseId,
        isEmailVerified: false,
      },
    });

    const accessToken = await this.signToken(user);
    return { accessToken, role: user.role, user: this.toPublicUser(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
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
        lastLoginAt: now,
        lastActiveAt: now,
      },
    });

    const accessToken = await this.signToken(updated);
    return {
      accessToken,
      role: updated.role,
      user: this.toPublicUser(updated),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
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

  private async signToken(user: User) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  private toPublicUser(user: User): AuthUserResponse {
    const { passwordHash: _, ...publicUser } = user;
    return publicUser;
  }
}
