import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole } from '../../generated/prisma/client';
import { DEFAULT_PAGE_SIZE } from '../common/constants/admin-dashboard.constants';
import {
  toAdminUserDetail,
  toAdminUserListItem,
} from '../common/mappers/admin-dashboard.mapper';
import { toPublicUser } from '../common/mappers/user.mapper';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import {
  validateIdentificationNumber,
  validatePhoneNumber,
} from '../common/utils/user-validation.util';
import { PrismaService } from '../prisma/prisma.service';
import { ListAdminUsersQueryDto } from './dto/list-admin-users-query.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async adminList(query: ListAdminUsersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const where: Prisma.UserWhereInput = { ...notDeletedWhere };

    const roleFilter = (query.role ?? 'user').trim().toLowerCase();
    if (roleFilter !== 'all') {
      if (roleFilter === 'admin') {
        where.role = UserRole.admin;
      } else {
        where.role = UserRole.user;
      }
    }

    if (query.q?.trim()) {
      const q = query.q.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phoneNumber: { contains: q, mode: 'insensitive' } },
        { id: { contains: q, mode: 'insensitive' } },
      ];
    }

    const enrolled = query.enrolled ?? 'all';
    if (enrolled === 'enrolled') {
      where.NOT = { courseIds: { isEmpty: true } };
    } else if (enrolled === 'not_enrolled') {
      where.courseIds = { isEmpty: true };
    }

    const [total, rows] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map(toAdminUserListItem),
      page,
      pageSize,
      total,
    };
  }

  async adminGet(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toAdminUserDetail(user);
  }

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
