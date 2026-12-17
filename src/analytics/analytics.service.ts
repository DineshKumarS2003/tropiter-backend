import { BadRequestException, Injectable } from '@nestjs/common';
import { UserRole } from '../../generated/prisma/client';
import { DEFAULT_WAU_TREND_WEEKS } from '../common/constants/admin-dashboard.constants';
import {
  addUtcDays,
  dayMonthLabel,
  eachUtcDateInclusive,
  parseUtcDateString,
  toUtcDateString,
  weekdayShortLabel,
} from '../common/utils/date.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async dau(date?: string) {
    const resolved = this.resolveDate(date);
    const dau = await this.prisma.dailyActiveUser.count({
      where: { date: resolved, ...notDeletedWhere },
    });
    return { date: resolved, dau };
  }

  async dauTrend(start: string, end: string) {
    const startDate = this.parseDateOrThrow(start, 'start');
    const endDate = this.parseDateOrThrow(end, 'end');
    if (startDate.getTime() > endDate.getTime()) {
      throw new BadRequestException('start must be on or before end');
    }

    const dates = eachUtcDateInclusive(startDate, endDate);
    const rows = await this.prisma.dailyActiveUser.groupBy({
      by: ['date'],
      where: {
        date: { in: dates },
        ...notDeletedWhere,
      },
      _count: { _all: true },
    });
    const counts = new Map(rows.map((row) => [row.date, row._count._all]));

    return {
      points: dates.map((date) => ({
        date,
        dau: counts.get(date) ?? 0,
        label: weekdayShortLabel(date),
      })),
    };
  }

  async wau(endDate?: string) {
    const end = this.resolveDate(endDate);
    const endParsed = parseUtcDateString(end);
    const startParsed = addUtcDays(endParsed, -6);
    const dates = eachUtcDateInclusive(startParsed, endParsed);

    const rows = await this.prisma.dailyActiveUser.findMany({
      where: { date: { in: dates }, ...notDeletedWhere },
      select: { userId: true },
      distinct: ['userId'],
    });

    return {
      endDate: end,
      wau: rows.length,
      dates,
    };
  }

  async wauTrend(weeks = DEFAULT_WAU_TREND_WEEKS) {
    const today = parseUtcDateString(toUtcDateString());
    const points: { date: string; wau: number; label: string }[] = [];

    for (let i = weeks - 1; i >= 0; i -= 1) {
      const end = addUtcDays(today, -i * 7);
      const start = addUtcDays(end, -6);
      const dates = eachUtcDateInclusive(start, end);
      const rows = await this.prisma.dailyActiveUser.findMany({
        where: { date: { in: dates }, ...notDeletedWhere },
        select: { userId: true },
        distinct: ['userId'],
      });
      const date = toUtcDateString(end);
      points.push({
        date,
        wau: rows.length,
        label: dayMonthLabel(date),
      });
    }

    return { points };
  }

  async userDistribution() {
    const users = await this.prisma.user.findMany({
      where: { ...notDeletedWhere, role: UserRole.user },
      select: { country: true, nationality: true, deviceType: true },
    });

    const byCountryMap = new Map<string, number>();
    const byDeviceMap = new Map<string, number>();

    for (const user of users) {
      const country =
        (user.country && user.country.trim()) ||
        (user.nationality && user.nationality.trim()) ||
        'Unknown';
      byCountryMap.set(country, (byCountryMap.get(country) ?? 0) + 1);

      const deviceType =
        (user.deviceType && user.deviceType.trim()) || 'unknown';
      byDeviceMap.set(deviceType, (byDeviceMap.get(deviceType) ?? 0) + 1);
    }

    const byCountry = [...byCountryMap.entries()]
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);
    const byDevice = [...byDeviceMap.entries()]
      .map(([deviceType, count]) => ({ deviceType, count }))
      .sort((a, b) => b.count - a.count);

    return { byCountry, byDevice };
  }

  private resolveDate(value?: string): string {
    if (!value?.trim()) {
      return toUtcDateString();
    }
    return toUtcDateString(this.parseDateOrThrow(value, 'date'));
  }

  private parseDateOrThrow(value: string, field: string): Date {
    try {
      return parseUtcDateString(value);
    } catch {
      throw new BadRequestException(`Invalid ${field}`);
    }
  }
}
