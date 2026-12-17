import { Injectable } from '@nestjs/common';
import { UserRole } from '../../generated/prisma/client';
import { ResultsService } from '../assessments/results.service';
import {
  DASHBOARD_COURSES_OVERVIEW_LIMIT,
  DASHBOARD_RECENT_PAYMENTS_LIMIT,
  DEFAULT_CURRENCY,
} from '../common/constants/admin-dashboard.constants';
import { toPublicPayment } from '../common/mappers/admin-dashboard.mapper';
import { parseChapters } from '../common/mappers/lecture-notes.mapper';
import {
  addUtcDays,
  eachUtcDateInclusive,
  parseUtcDateString,
  toUtcDateString,
} from '../common/utils/date.util';
import { normalizePaymentStatus } from '../common/utils/payment-status.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly resultsService: ResultsService,
  ) {}

  async summary() {
    const today = toUtcDateString();
    const wauDates = eachUtcDateInclusive(
      addUtcDays(parseUtcDateString(today), -6),
      parseUtcDateString(today),
    );

    const [
      payments,
      studentsCount,
      coursesCount,
      materialsCount,
      dauToday,
      wauUsers,
      completion,
      recentPayments,
      courses,
    ] = await Promise.all([
      this.prisma.payment.findMany({
        where: notDeletedWhere,
        select: { amount: true, status: true },
      }),
      this.prisma.user.count({
        where: { ...notDeletedWhere, role: UserRole.user },
      }),
      this.prisma.course.count({ where: notDeletedWhere }),
      this.prisma.material.count({ where: notDeletedWhere }),
      this.prisma.dailyActiveUser.count({
        where: { date: today, ...notDeletedWhere },
      }),
      this.prisma.dailyActiveUser.findMany({
        where: { date: { in: wauDates }, ...notDeletedWhere },
        select: { userId: true },
        distinct: ['userId'],
      }),
      this.resultsService.adminCompletionStats(),
      this.prisma.payment.findMany({
        where: notDeletedWhere,
        orderBy: { timestamp: 'desc' },
        take: DASHBOARD_RECENT_PAYMENTS_LIMIT,
      }),
      this.prisma.course.findMany({
        where: notDeletedWhere,
        orderBy: { order: 'asc' },
        take: DASHBOARD_COURSES_OVERVIEW_LIMIT,
        select: { id: true, title: true, order: true, chapters: true },
      }),
    ]);

    let totalAmount = 0;
    let successCount = 0;
    for (const payment of payments) {
      totalAmount += payment.amount;
      if (normalizePaymentStatus(payment.status) === 'Success') {
        successCount += 1;
      }
    }

    return {
      revenue: {
        totalAmount,
        currency: DEFAULT_CURRENCY,
        successCount,
        allPaymentsCount: payments.length,
      },
      studentsCount,
      coursesCount,
      materialsCount,
      dauToday,
      wau: wauUsers.length,
      completion: {
        completedStudents: completion.completedStudents,
        usersCount: completion.totalUsers,
        completionRate: completion.completionRate,
      },
      recentPayments: recentPayments.map(toPublicPayment).map((payment) => ({
        id: payment.id,
        fullName: payment.fullName,
        paymentType: payment.paymentType,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        timestamp: payment.timestamp,
      })),
      coursesOverview: courses.map((course) => ({
        id: course.id,
        title: course.title,
        order: course.order,
        chaptersCount: parseChapters(course.chapters).length,
      })),
    };
  }
}
