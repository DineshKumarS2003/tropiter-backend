import { Injectable, NotFoundException } from '@nestjs/common';
import { toPublicUser } from '../common/mappers/user.mapper';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import {
  validateIdentificationNumber,
  validatePhoneNumber,
} from '../common/utils/user-validation.util';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toPublicUser(user);
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const nationality =
      dto.nationality ?? dto.country ?? user.nationality ?? 'Malaysian';
    const deviceType = dto.deviceType ?? user.deviceType ?? 'unknown';
    const isAndroid = deviceType === 'android';

    const phoneNumber =
      dto.phoneNumber !== undefined
        ? validatePhoneNumber(dto.phoneNumber, nationality, {
            required: isAndroid,
          })
        : validatePhoneNumber(user.phoneNumber, nationality, {
            required: isAndroid,
          });

    const identificationNumber =
      dto.identificationNumber !== undefined
        ? validateIdentificationNumber(dto.identificationNumber, nationality, {
            required: isAndroid && nationality === 'Malaysian',
          })
        : validateIdentificationNumber(user.identificationNumber, nationality, {
            required: isAndroid && nationality === 'Malaysian',
          });

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.institution !== undefined
          ? { institution: dto.institution }
          : {}),
        ...(dto.programme !== undefined ? { programme: dto.programme } : {}),
        ...(dto.occupation !== undefined ? { occupation: dto.occupation } : {}),
        ...(dto.experienceLevel !== undefined
          ? { experienceLevel: dto.experienceLevel }
          : {}),
        ...(dto.areasOfInterest !== undefined
          ? { areasOfInterest: dto.areasOfInterest }
          : {}),
        ...(dto.professionalMembership !== undefined
          ? { professionalMembership: dto.professionalMembership }
          : {}),
        ...(dto.nationality !== undefined || dto.country !== undefined
          ? { nationality, country: nationality }
          : {}),
        phoneNumber,
        identificationNumber,
        ...(dto.deviceType !== undefined ? { deviceType: dto.deviceType } : {}),
        lastActiveAt: new Date(),
      },
    });

    return toPublicUser(updated);
  }
}
