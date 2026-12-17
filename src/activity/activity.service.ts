import { Injectable, NotFoundException } from '@nestjs/common';
import { toUtcDateString } from '../common/utils/date.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async heartbeat(userId: string, deviceType?: string) {
    return this.recordActivity(userId, { deviceType, isLogin: false });
  }

  async login(userId: string, deviceType?: string) {
    return this.recordActivity(userId, { deviceType, isLogin: true });
  }

  private async recordActivity(
    userId: string,
    options: { deviceType?: string; isLogin: boolean },
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, deviceType: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const now = new Date();
    const date = toUtcDateString(now);
    const resolvedDeviceType = options.deviceType ?? user.deviceType ?? undefined;

    const existing = await this.prisma.dailyActiveUser.findUnique({
      where: { date_userId: { date, userId } },
    });

    if (existing) {
      await this.prisma.dailyActiveUser.update({
        where: { id: existing.id },
        data: {
          activeAt: now,
          deviceType: resolvedDeviceType ?? existing.deviceType,
          isLogin: options.isLogin ? true : existing.isLogin,
          isDeleted: false,
          deletedAt: null,
        },
      });
    } else {
      await this.prisma.dailyActiveUser.create({
        data: {
          date,
          userId,
          deviceType: resolvedDeviceType,
          activeAt: now,
          isLogin: options.isLogin,
        },
      });
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        lastActiveAt: now,
        ...(options.isLogin ? { lastLoginAt: now } : {}),
        ...(options.deviceType ? { deviceType: options.deviceType } : {}),
      },
    });

    return { ok: true, date };
  }
}
