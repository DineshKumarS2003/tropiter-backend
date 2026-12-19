import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  PDF_DOWNLOAD_AMOUNT,
  PDF_DOWNLOAD_CURRENCY,
  PDF_DOWNLOAD_DEFAULT_LIST_LIMIT,
  PDF_DOWNLOAD_STATUS,
} from '../common/constants/pdf-downloads.constants';
import { toPublicPdfDownload } from '../common/mappers/pdf-downloads.mapper';
import type {
  PublicPdfDownloadList,
  PublicPdfDownloadStats,
} from '../common/types/pdf-downloads.types';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PaymentsService } from '../payments/payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePdfDownloadDto } from './dto/create-pdf-download.dto';
import { ListPdfDownloadsQueryDto } from './dto/list-pdf-downloads-query.dto';

@Injectable()
export class PdfDownloadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentsService: PaymentsService,
  ) {}

  async create(userId: string, dto: CreatePdfDownloadDto) {
    this.assertClassificationData(dto.classificationData);

    if (dto.amount !== PDF_DOWNLOAD_AMOUNT) {
      throw new BadRequestException(
        `amount must be ${PDF_DOWNLOAD_AMOUNT}`,
      );
    }

    const owner = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, email: true, fullName: true },
    });
    if (!owner) {
      throw new NotFoundException('User not found');
    }

    const paymentId = dto.paymentId.trim();
    if (!paymentId) {
      throw new BadRequestException('paymentId is required');
    }

    const existing = await this.prisma.pdfDownload.findFirst({
      where: {
        userId,
        paymentId,
        ...notDeletedWhere,
        isActive: true,
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'A PDF download already exists for this paymentId',
      );
    }

    const nowMs = Date.now();
    const now = new Date(nowMs);
    const id = `pdf_${nowMs}_${userId.slice(0, 6)}`;
    const currency = dto.currency?.trim() || PDF_DOWNLOAD_CURRENCY;
    const pdfFileName =
      dto.pdfFileName?.trim() ||
      this.buildPdfFileName(owner.fullName, nowMs);

    const row = await this.prisma.pdfDownload.create({
      data: {
        id,
        userId,
        userEmail: owner.email,
        userName: owner.fullName,
        paymentId,
        amount: PDF_DOWNLOAD_AMOUNT,
        currency,
        downloadDate: now,
        lastDownloadedAt: now,
        downloadCount: 1,
        classificationData: dto.classificationData as Prisma.InputJsonValue,
        projectData:
          dto.projectData === undefined || dto.projectData === null
            ? Prisma.DbNull
            : (dto.projectData as Prisma.InputJsonValue),
        projectInformation:
          dto.projectInformation === undefined ||
          dto.projectInformation === null
            ? Prisma.DbNull
            : (dto.projectInformation as Prisma.InputJsonValue),
        pdfFileName,
        pdfUrl: null,
        pdfSizeBytes: Math.trunc(dto.pdfSizeBytes),
        isActive: true,
        status: PDF_DOWNLOAD_STATUS.ACTIVE,
        expiresAt: null,
        createdAt: now,
        updatedAt: now,
      },
    });

    // Keep Payments table as analytics source of truth (idempotent upsert).
    await this.paymentsService.recordPdfDownloadPayment({
      userId,
      transactionId: paymentId,
      pdfDownloadId: row.id,
      amount: PDF_DOWNLOAD_AMOUNT,
      currency,
      email: owner.email,
      fullName: owner.fullName,
    });

    return toPublicPdfDownload(row);
  }

  async findAll(
    userId: string,
    query: ListPdfDownloadsQueryDto,
  ): Promise<PublicPdfDownloadList> {
    const activeOnly = query.activeOnly !== false;
    const limit = query.limit ?? PDF_DOWNLOAD_DEFAULT_LIST_LIMIT;
    const offset = query.offset ?? 0;

    const where: Prisma.PdfDownloadWhereInput = {
      userId,
      ...notDeletedWhere,
      ...(activeOnly
        ? { isActive: true, status: PDF_DOWNLOAD_STATUS.ACTIVE }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.pdfDownload.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { downloadDate: 'desc' }],
        take: limit,
        skip: offset,
      }),
      this.prisma.pdfDownload.count({ where }),
    ]);

    return {
      items: rows.map(toPublicPdfDownload),
      total,
    };
  }

  async getStats(userId: string): Promise<PublicPdfDownloadStats> {
    const rows = await this.prisma.pdfDownload.findMany({
      where: {
        userId,
        ...notDeletedWhere,
        isActive: true,
        status: PDF_DOWNLOAD_STATUS.ACTIVE,
      },
      select: {
        amount: true,
        downloadCount: true,
        lastDownloadedAt: true,
        downloadDate: true,
      },
    });

    let totalAmountSpent = 0;
    let totalDownloads = 0;
    let lastDownload: number | null = null;

    for (const row of rows) {
      totalAmountSpent += row.amount;
      totalDownloads += row.downloadCount;
      const candidate = (
        row.lastDownloadedAt ?? row.downloadDate
      ).getTime();
      if (lastDownload === null || candidate > lastDownload) {
        lastDownload = candidate;
      }
    }

    return {
      totalPdfs: rows.length,
      totalAmountSpent,
      totalDownloads,
      lastDownload,
    };
  }

  async findOne(userId: string, id: string) {
    const row = await this.findOwnedActive(userId, id);
    return toPublicPdfDownload(row);
  }

  async markDownloaded(userId: string, id: string) {
    const row = await this.findOwnedActive(userId, id);

    if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('PDF download entitlement has expired');
    }

    const now = new Date();
    const updated = await this.prisma.pdfDownload.update({
      where: { id: row.id },
      data: {
        downloadCount: row.downloadCount + 1,
        lastDownloadedAt: now,
        updatedAt: now,
      },
    });

    return toPublicPdfDownload(updated);
  }

  async remove(userId: string, id: string) {
    const row = await this.prisma.pdfDownload.findFirst({
      where: { id, userId, ...notDeletedWhere },
    });
    if (!row) {
      throw new NotFoundException('PDF download not found');
    }

    const deleted = softDeleteData();
    await this.prisma.pdfDownload.update({
      where: { id: row.id },
      data: {
        ...deleted,
        isActive: false,
        status: PDF_DOWNLOAD_STATUS.DELETED,
        updatedAt: new Date(),
      },
    });
  }

  private async findOwnedActive(userId: string, id: string) {
    const row = await this.prisma.pdfDownload.findFirst({
      where: {
        id,
        userId,
        ...notDeletedWhere,
        isActive: true,
        status: PDF_DOWNLOAD_STATUS.ACTIVE,
      },
    });
    if (!row) {
      throw new NotFoundException('PDF download not found');
    }
    return row;
  }

  private assertClassificationData(data: Record<string, unknown>) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new UnprocessableEntityException(
        'classificationData is required',
      );
    }
    if (Object.keys(data).length === 0) {
      throw new UnprocessableEntityException(
        'classificationData must be a non-empty object',
      );
    }
  }

  private buildPdfFileName(fullName: string, epochMs: number): string {
    const sanitized =
      fullName
        .trim()
        .replace(/\s+/g, '_')
        .replace(/[^A-Za-z0-9_-]/g, '') || 'User';
    return `Soil_Classification_${sanitized}_${epochMs}.pdf`;
  }
}
