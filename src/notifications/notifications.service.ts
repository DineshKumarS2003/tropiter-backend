import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  ADMIN_NOTIFICATION_PAGE_SIZE,
  DEFAULT_PAGE_SIZE,
} from '../common/constants/admin-dashboard.constants';
import { LECTURE_NOTES_PRODUCT_LABEL } from '../common/constants/lecture-notes.constants';
import {
  toPublicAdminNotification,
  toPublicStudentNotification,
} from '../common/mappers/admin-dashboard.mapper';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { ListAdminNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { NotificationEventDto } from './dto/notification-event.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async adminList(query: ListAdminNotificationsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? ADMIN_NOTIFICATION_PAGE_SIZE;
    const where: Prisma.AdminNotificationWhereInput = {
      ...notDeletedWhere,
      ...(query.unreadOnly ? { isRead: false } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.adminNotification.count({ where }),
      this.prisma.adminNotification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map(toPublicAdminNotification),
      page,
      pageSize,
      hasNextPage: page * pageSize < total,
      total,
    };
  }

  async unreadCount() {
    const count = await this.prisma.adminNotification.count({
      where: { ...notDeletedWhere, isRead: false },
    });
    return { count };
  }

  async markRead(id: string) {
    const row = await this.prisma.adminNotification.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!row) {
      throw new NotFoundException('Notification not found');
    }
    if (row.isRead) {
      return toPublicAdminNotification(row);
    }
    const now = new Date();
    const updated = await this.prisma.adminNotification.update({
      where: { id: row.id },
      data: { isRead: true, readAt: now },
    });
    return toPublicAdminNotification(updated);
  }

  async markAllRead() {
    const now = new Date();
    const result = await this.prisma.adminNotification.updateMany({
      where: { ...notDeletedWhere, isRead: false },
      data: { isRead: true, readAt: now },
    });
    return { updatedCount: result.count };
  }

  async createClientEvent(userId: string, dto: NotificationEventDto) {
    const message = dto.message?.trim();
    if (!message) {
      throw new BadRequestException('message is required');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, fullName: true, email: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const created = await this.prisma.adminNotification.create({
      data: {
        eventType: dto.eventType,
        action: dto.action?.trim() || '',
        message,
        actorId: user.id,
        actorName: user.fullName,
        actorEmail: user.email,
        entityId: dto.entityId?.trim() || null,
        entityName: dto.entityName?.trim() || '',
        entityType: dto.entityType?.trim() || '',
        metadata: (dto.metadata ?? {}) as Prisma.InputJsonValue,
        priority: dto.priority?.trim() || 'normal',
        source: 'mobile_app',
        isRead: false,
      },
    });

    return toPublicAdminNotification(created);
  }

  async createCoursePurchaseNotification(input: {
    userId: string;
    actorName: string;
    actorEmail: string;
    entityId?: string | null;
    transactionId?: string | null;
    amount?: number | null;
    currency?: string | null;
  }) {
    const created = await this.prisma.adminNotification.create({
      data: {
        eventType: 'course_purchase',
        action: 'purchased',
        message: `${input.actorName} purchased lecture notes`,
        actorId: input.userId,
        actorName: input.actorName,
        actorEmail: input.actorEmail,
        entityId: input.entityId ?? input.transactionId ?? null,
        entityName: LECTURE_NOTES_PRODUCT_LABEL,
        entityType: 'payment',
        metadata: {
          transactionId: input.transactionId ?? null,
          amount: input.amount ?? null,
          currency: input.currency ?? null,
        } as Prisma.InputJsonValue,
        priority: 'normal',
        source: 'payments',
        isRead: false,
      },
    });
    return toPublicAdminNotification(created);
  }

  async listStudentNotifications(
    userId: string,
    page = 1,
    pageSize = DEFAULT_PAGE_SIZE,
  ) {
    const where: Prisma.StudentNotificationWhereInput = {
      userId,
      ...notDeletedWhere,
    };
    const [total, rows] = await Promise.all([
      this.prisma.studentNotification.count({ where }),
      this.prisma.studentNotification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      items: rows.map(toPublicStudentNotification),
      page,
      pageSize,
      total,
    };
  }

  async markStudentNotificationRead(userId: string, id: string) {
    const row = await this.prisma.studentNotification.findFirst({
      where: { id, userId, ...notDeletedWhere },
    });
    if (!row) {
      throw new NotFoundException('Notification not found');
    }
    if (row.isRead) {
      return toPublicStudentNotification(row);
    }
    const updated = await this.prisma.studentNotification.update({
      where: { id: row.id },
      data: { isRead: true },
    });
    return toPublicStudentNotification(updated);
  }
}
