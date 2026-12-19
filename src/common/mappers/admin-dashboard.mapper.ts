import {
  AdminNotification,
  Payment,
  StudentNotification,
  User,
} from '../../../generated/prisma/client';
import { Prisma } from '../../../generated/prisma/client';
import type {
  PublicAdminNotification,
  PublicAdminUserDetail,
  PublicAdminUserListItem,
  PublicPayment,
  PublicStudentNotification,
} from '../types/admin-dashboard.types';
import { toEpochMs } from '../utils/user-validation.util';

function asRecord(value: Prisma.JsonValue | null | undefined): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function toAdminUserListItem(user: User): PublicAdminUserListItem {
  const country =
    (user.country && user.country.trim()) ||
    (user.nationality && user.nationality.trim()) ||
    'Unknown';
  return {
    userId: user.id,
    email: user.email,
    name: user.fullName,
    phoneNumber: user.phoneNumber ?? '',
    courseIds: user.courseIds ?? [],
    deviceType: user.deviceType,
    country,
  };
}

export function toAdminUserDetail(user: User): PublicAdminUserDetail {
  const country =
    (user.country && user.country.trim()) ||
    (user.nationality && user.nationality.trim()) ||
    'Unknown';
  return {
    userId: user.id,
    email: user.email,
    name: user.fullName,
    phoneNumber: user.phoneNumber ?? '',
    role: user.role,
    courseIds: user.courseIds ?? [],
    country,
    deviceType: user.deviceType,
    institution: user.institution,
    programme: user.programme,
    occupation: user.occupation,
    experienceLevel: user.experienceLevel,
    areasOfInterest: user.areasOfInterest ?? [],
    professionalMembership: user.professionalMembership,
    identificationNumber: user.identificationNumber,
    lastLoginAt: toEpochMs(user.lastLoginAt),
    lastActiveAt: toEpochMs(user.lastActiveAt),
    createdAt: toEpochMs(user.createdAt)!,
  };
}

export function toPublicPayment(payment: Payment): PublicPayment {
  return {
    id: payment.id,
    userId: payment.userId,
    transactionId: payment.transactionId,
    fullName: payment.fullName,
    email: payment.email,
    phoneNumber: payment.phoneNumber ?? '',
    paymentType: payment.paymentType,
    paymentMode: payment.paymentMode ?? '',
    amount: payment.amount,
    currency: payment.currency,
    platform: payment.platform,
    status: payment.status,
    orderId: payment.orderId ?? null,
    pdfDownloadId: payment.pdfDownloadId ?? null,
    timestamp: toEpochMs(payment.timestamp)!,
    isPaymentReceiptSent: payment.isPaymentReceiptSent,
    paymentReceiptSentAt: toEpochMs(payment.paymentReceiptSentAt),
  };
}

export function toPublicAdminNotification(
  row: AdminNotification,
): PublicAdminNotification {
  return {
    id: row.id,
    eventType: row.eventType,
    action: row.action,
    message: row.message,
    actorId: row.actorId,
    actorName: row.actorName,
    actorEmail: row.actorEmail,
    entityId: row.entityId,
    entityName: row.entityName,
    entityType: row.entityType,
    metadata: asRecord(row.metadata),
    priority: row.priority,
    source: row.source,
    status: row.status,
    isRead: row.isRead,
    readAt: toEpochMs(row.readAt),
    createdAt: toEpochMs(row.createdAt)!,
    updatedAt: toEpochMs(row.updatedAt),
  };
}

export function toPublicStudentNotification(
  row: StudentNotification,
): PublicStudentNotification {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    body: row.body,
    data: asRecord(row.data),
    isRead: row.isRead,
    createdAt: toEpochMs(row.createdAt)!,
  };
}
