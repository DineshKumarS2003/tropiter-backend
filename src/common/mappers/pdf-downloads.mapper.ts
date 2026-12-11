import { PdfDownload } from '../../../generated/prisma/client';
import type { PublicPdfDownload } from '../types/pdf-downloads.types';
import { toEpochMs } from '../utils/user-validation.util';

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function toPublicPdfDownload(row: PdfDownload): PublicPdfDownload {
  const classificationData = asRecord(row.classificationData) ?? {};
  return {
    id: row.id,
    userId: row.userId,
    userEmail: row.userEmail,
    userName: row.userName,
    paymentId: row.paymentId,
    amount: row.amount,
    currency: row.currency,
    downloadDate: toEpochMs(row.downloadDate)!,
    lastDownloadedAt: toEpochMs(row.lastDownloadedAt),
    downloadCount: row.downloadCount,
    classificationData,
    projectData: asRecord(row.projectData),
    projectInformation: asRecord(row.projectInformation),
    pdfFileName: row.pdfFileName,
    pdfUrl: row.pdfUrl,
    pdfSizeBytes: row.pdfSizeBytes,
    isActive: row.isActive,
    status: row.status,
    expiresAt: toEpochMs(row.expiresAt),
    createdAt: toEpochMs(row.createdAt)!,
    updatedAt: toEpochMs(row.updatedAt),
  };
}
