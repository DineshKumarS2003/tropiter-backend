import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  DEFAULT_CURRENCY,
  DEFAULT_PAGE_SIZE,
} from '../common/constants/admin-dashboard.constants';
import {
  LECTURE_NOTES_CURRENCY,
  LECTURE_NOTES_PAYMENT_TYPE,
  LECTURE_NOTES_PURCHASE_AMOUNT,
} from '../common/constants/lecture-notes.constants';
import { toPublicPayment } from '../common/mappers/admin-dashboard.mapper';
import {
  normalizePaymentStatus,
  parsePaymentAmount,
} from '../common/utils/payment-status.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async adminList(query: ListPaymentsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const where = this.buildListWhere(query);
    const orderBy = this.parseSort(query.sort);

    const [total, rows] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map(toPublicPayment),
      page,
      pageSize,
      total,
    };
  }

  async summary() {
    const payments = await this.prisma.payment.findMany({
      where: notDeletedWhere,
      select: { amount: true, status: true, timestamp: true },
    });

    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );

    let totalRevenueSuccess = 0;
    let thisMonthRevenueSuccess = 0;
    let pendingAmount = 0;
    let pendingCount = 0;
    let refundedAmount = 0;
    let refundedCount = 0;

    for (const payment of payments) {
      const status = normalizePaymentStatus(payment.status);
      if (status === 'Success') {
        totalRevenueSuccess += payment.amount;
        if (payment.timestamp >= monthStart) {
          thisMonthRevenueSuccess += payment.amount;
        }
      } else if (status === 'Pending') {
        pendingAmount += payment.amount;
        pendingCount += 1;
      } else if (status === 'Refunded') {
        refundedAmount += payment.amount;
        refundedCount += 1;
      }
    }

    return {
      currency: DEFAULT_CURRENCY,
      totalRevenueSuccess,
      thisMonthRevenueSuccess,
      pendingAmount,
      pendingCount,
      refundedAmount,
      refundedCount,
    };
  }

  async adminGet(paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, ...notDeletedWhere },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    return toPublicPayment(payment);
  }

  async queueReceipt(paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, ...notDeletedWhere },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const now = new Date();
    await this.prisma.paymentReceipt.upsert({
      where: { paymentId: payment.id },
      create: {
        paymentId: payment.id,
        userId: payment.userId,
        userEmail: payment.email,
        userName: payment.fullName,
        transactionId: payment.transactionId,
        paymentType: payment.paymentType,
        amount: payment.amount,
        currency: payment.currency,
        platform: payment.platform,
        status: payment.status,
        transactionDate: payment.timestamp,
        isPaymentReceiptSent: true,
        sentAt: now,
      },
      update: {
        userId: payment.userId,
        userEmail: payment.email,
        userName: payment.fullName,
        transactionId: payment.transactionId,
        paymentType: payment.paymentType,
        amount: payment.amount,
        currency: payment.currency,
        platform: payment.platform,
        status: payment.status,
        transactionDate: payment.timestamp,
        isPaymentReceiptSent: true,
        sentAt: now,
        isDeleted: false,
        deletedAt: null,
      },
    });

    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        isPaymentReceiptSent: true,
        paymentReceiptSentAt: now,
      },
    });

    return {
      paymentId: updated.id,
      isPaymentReceiptSent: true,
      paymentReceiptSentAt: updated.paymentReceiptSentAt!.getTime(),
    };
  }

  async ingest(dto: CreatePaymentDto, fallbackUserId?: string) {
    const userId =
      dto.userId?.trim() ||
      dto.user_id?.trim() ||
      dto.uid?.trim() ||
      fallbackUserId ||
      null;
    const transactionId =
      dto.transactionId?.trim() ||
      dto.transaction_id?.trim() ||
      dto.id?.trim() ||
      '';
    if (!transactionId) {
      throw new BadRequestException('transactionId is required');
    }

    const amount = parsePaymentAmount(dto.amount);
    const status = normalizePaymentStatus(dto.status);
    const paymentType =
      dto.paymentType?.trim() ||
      dto.payment_type?.trim() ||
      dto.product_id?.trim() ||
      '';
    const fullName = dto.fullName?.trim() || dto.full_name?.trim() || '';
    const email = dto.email?.trim() || '';
    const currency = dto.currency?.trim() || DEFAULT_CURRENCY;
    const platform = dto.platform?.trim() || '';
    const timestamp = this.parseTimestamp(dto.timestamp, dto.transaction_date);
    const isPaymentReceiptSent = Boolean(
      dto.isPaymentReceiptSent ?? dto.isPaymentReciptSent ?? false,
    );
    const id =
      dto.id?.trim() ||
      dto.firebaseId?.trim() ||
      `pay_${Date.now()}_${transactionId.slice(0, 8)}`;

    const existing = await this.prisma.payment.findFirst({
      where: {
        ...notDeletedWhere,
        OR: [
          { id },
          ...(dto.firebaseId ? [{ firebaseId: dto.firebaseId.trim() }] : []),
          { transactionId },
        ],
      },
    });

    let payment;
    if (existing) {
      payment = await this.prisma.payment.update({
        where: { id: existing.id },
        data: {
          userId,
          transactionId,
          fullName,
          email,
          paymentType,
          amount,
          currency,
          platform,
          status,
          timestamp,
          isPaymentReceiptSent,
          firebaseId: dto.firebaseId?.trim() || existing.firebaseId,
          isDeleted: false,
          deletedAt: null,
        },
      });
    } else {
      payment = await this.prisma.payment.create({
        data: {
          id,
          firebaseId: dto.firebaseId?.trim() || null,
          userId,
          transactionId,
          fullName,
          email,
          paymentType,
          amount,
          currency,
          platform,
          status,
          timestamp,
          isPaymentReceiptSent,
        },
      });
    }

    if (
      status === 'Success' &&
      paymentType === LECTURE_NOTES_PAYMENT_TYPE &&
      userId
    ) {
      await this.unlockLectureNotes(userId, payment);
    }

    return toPublicPayment(payment);
  }

  private async unlockLectureNotes(
    userId: string,
    payment: {
      id: string;
      transactionId: string;
      amount: number;
      currency: string;
      email: string;
      fullName: string;
    },
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, email: true, fullName: true },
    });
    if (!user) {
      return;
    }

    const now = new Date();
    const existingPurchase = await this.prisma.lectureNotesPurchase.findFirst({
      where: { userId, ...notDeletedWhere, purchased: true },
    });

    await this.prisma.lectureNotesPurchase.upsert({
      where: { userId },
      create: {
        userId,
        purchased: true,
        purchaseDate: now,
        transactionId: payment.transactionId,
        amount: payment.amount || LECTURE_NOTES_PURCHASE_AMOUNT,
        email: payment.email || user.email,
        currency: payment.currency || LECTURE_NOTES_CURRENCY,
      },
      update: {
        purchased: true,
        purchaseDate: now,
        transactionId: payment.transactionId,
        amount: payment.amount || LECTURE_NOTES_PURCHASE_AMOUNT,
        email: payment.email || user.email,
        currency: payment.currency || LECTURE_NOTES_CURRENCY,
        isDeleted: false,
        deletedAt: null,
      },
    });

    if (!existingPurchase) {
      await this.notificationsService.createCoursePurchaseNotification({
        userId: user.id,
        actorName: payment.fullName || user.fullName,
        actorEmail: payment.email || user.email,
        entityId: payment.id,
        transactionId: payment.transactionId,
        amount: payment.amount || LECTURE_NOTES_PURCHASE_AMOUNT,
        currency: payment.currency || LECTURE_NOTES_CURRENCY,
      });
    }
  }

  private buildListWhere(
    query: ListPaymentsQueryDto,
  ): Prisma.PaymentWhereInput {
    const where: Prisma.PaymentWhereInput = { ...notDeletedWhere };
    if (query.status?.trim()) {
      where.status = normalizePaymentStatus(query.status);
    }
    if (query.q?.trim()) {
      const q = query.q.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { transactionId: { contains: q, mode: 'insensitive' } },
        { paymentType: { contains: q, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private parseSort(sort?: string): Prisma.PaymentOrderByWithRelationInput {
    const value = (sort ?? '-timestamp').trim();
    const desc = value.startsWith('-');
    const field = desc ? value.slice(1) : value.startsWith('+') ? value.slice(1) : value;
    if (field === 'amount') {
      return { amount: desc ? 'desc' : 'asc' };
    }
    if (field === 'status') {
      return { status: desc ? 'desc' : 'asc' };
    }
    return { timestamp: desc ? 'desc' : 'asc' };
  }

  private parseTimestamp(
    timestamp?: number | string,
    transactionDate?: string,
  ): Date {
    if (typeof timestamp === 'number' && Number.isFinite(timestamp)) {
      return new Date(timestamp);
    }
    if (typeof timestamp === 'string' && timestamp.trim()) {
      const asNumber = Number(timestamp);
      if (Number.isFinite(asNumber)) {
        return new Date(asNumber);
      }
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    if (transactionDate?.trim()) {
      const asNumber = Number(transactionDate);
      if (Number.isFinite(asNumber)) {
        return new Date(asNumber);
      }
      const parsed = new Date(transactionDate);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    return new Date();
  }
}
