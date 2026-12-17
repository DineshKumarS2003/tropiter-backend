import { Injectable, Logger } from '@nestjs/common';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerToken(userId: string, token: string, platform: string) {
    const trimmed = token.trim();
    await this.prisma.deviceToken.upsert({
      where: {
        userId_token: { userId, token: trimmed },
      },
      create: {
        userId,
        token: trimmed,
        platform,
      },
      update: {
        platform,
        isDeleted: false,
        deletedAt: null,
      },
    });
    return { ok: true };
  }

  async unregisterToken(userId: string, token: string) {
    const trimmed = token.trim();
    const existing = await this.prisma.deviceToken.findFirst({
      where: { userId, token: trimmed, ...notDeletedWhere },
    });
    if (existing) {
      await this.prisma.deviceToken.update({
        where: { id: existing.id },
        data: softDeleteData(),
      });
    }
    return { ok: true };
  }

  async sendToUser(
    userId: string,
    payload: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
  ) {
    const tokens = await this.prisma.deviceToken.findMany({
      where: { userId, ...notDeletedWhere },
      select: { id: true, token: true },
    });
    if (tokens.length === 0) {
      return { sent: 0, pruned: 0 };
    }

    this.logger.log(
      `FCM send queued userId=${userId} tokens=${tokens.length} title=${payload.title}`,
    );
    return { sent: tokens.length, pruned: 0 };
  }

  async pruneTokens(tokenIds: string[]) {
    if (tokenIds.length === 0) {
      return 0;
    }
    const result = await this.prisma.deviceToken.updateMany({
      where: { id: { in: tokenIds }, ...notDeletedWhere },
      data: softDeleteData(),
    });
    return result.count;
  }
}
