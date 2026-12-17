import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LECTURE_NOTES_CURRENCY,
  LECTURE_NOTES_PURCHASE_AMOUNT,
} from '../../common/constants/lecture-notes.constants';
import { toPublicPurchase } from '../../common/mappers/lecture-notes.mapper';
import { notDeletedWhere } from '../../common/utils/soft-delete.util';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getMine(userId: string) {
    const purchase = await this.prisma.lectureNotesPurchase.findFirst({
      where: { userId, ...notDeletedWhere },
    });
    if (!purchase || !purchase.purchased) {
      return { purchased: false };
    }
    return toPublicPurchase(purchase);
  }

  async createMine(
    userId: string,
    email: string | undefined,
    dto: CreatePurchaseDto,
  ) {
    const existing = await this.prisma.lectureNotesPurchase.findFirst({
      where: { userId, ...notDeletedWhere, purchased: true },
    });
    if (existing) {
      return { statusCode: 200 as const, body: toPublicPurchase(existing) };
    }

    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { email: true, fullName: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const now = new Date();
    const purchaseEmail = dto.email ?? email ?? user.email;
    const transactionId = dto.transactionId.trim();
    const purchase = await this.prisma.lectureNotesPurchase.upsert({
      where: { userId },
      create: {
        userId,
        purchased: true,
        purchaseDate: now,
        transactionId,
        amount: LECTURE_NOTES_PURCHASE_AMOUNT,
        email: purchaseEmail,
        currency: LECTURE_NOTES_CURRENCY,
      },
      update: {
        purchased: true,
        purchaseDate: now,
        transactionId,
        amount: LECTURE_NOTES_PURCHASE_AMOUNT,
        email: purchaseEmail,
        currency: LECTURE_NOTES_CURRENCY,
        isDeleted: false,
        deletedAt: null,
      },
    });

    await this.notificationsService.createCoursePurchaseNotification({
      userId,
      actorName: user.fullName,
      actorEmail: purchaseEmail,
      entityId: transactionId,
      transactionId,
      amount: LECTURE_NOTES_PURCHASE_AMOUNT,
      currency: LECTURE_NOTES_CURRENCY,
    });

    return { statusCode: 201 as const, body: toPublicPurchase(purchase) };
  }

  async hasPurchased(userId: string): Promise<boolean> {
    const purchase = await this.prisma.lectureNotesPurchase.findFirst({
      where: {
        userId,
        ...notDeletedWhere,
        purchased: true,
      },
      select: { userId: true },
    });
    return Boolean(purchase);
  }
}
