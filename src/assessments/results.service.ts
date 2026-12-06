import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { toPublicResult } from '../common/mappers/assessments.mapper';
import { percentageScore } from '../common/utils/assessment-grading.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { AssessmentsService } from './assessments.service';

export type AdminResultsQuery = {
  assessmentId?: string;
  courseId?: string;
  status?: string;
  passed?: boolean;
  userId?: string;
  q?: string;
  from?: number;
  to?: number;
  includeAnswers?: boolean;
};

@Injectable()
export class ResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assessmentsService: AssessmentsService,
  ) {}

  async adminListForAssessment(
    assessmentId: string,
    query: AdminResultsQuery = {},
  ) {
    await this.assessmentsService.findAssessmentOrThrow(assessmentId);
    const items = await this.adminList({
      ...query,
      assessmentId,
    });
    return {
      assessmentId,
      total: items.length,
      items,
    };
  }

  async adminList(query: AdminResultsQuery = {}) {
    const where: Prisma.UserAssessmentResultWhereInput = {
      ...notDeletedWhere,
      ...(query.assessmentId?.trim()
        ? { assessmentId: query.assessmentId.trim() }
        : {}),
      ...(query.status?.trim() ? { status: query.status.trim() } : {}),
      ...(query.passed !== undefined ? { passed: query.passed } : {}),
      ...(query.userId?.trim() ? { userId: query.userId.trim() } : {}),
    };

    if (query.from !== undefined || query.to !== undefined) {
      where.OR = [
        {
          completedAt: {
            ...(query.from !== undefined
              ? { gte: new Date(query.from) }
              : {}),
            ...(query.to !== undefined ? { lte: new Date(query.to) } : {}),
          },
        },
        {
          completedAt: null,
          createdAt: {
            ...(query.from !== undefined
              ? { gte: new Date(query.from) }
              : {}),
            ...(query.to !== undefined ? { lte: new Date(query.to) } : {}),
          },
        },
      ];
    }

    if (query.courseId?.trim()) {
      const courseId = query.courseId.trim();
      const course = await this.prisma.course.findFirst({
        where: {
          ...notDeletedWhere,
          OR: [{ id: courseId }, { docId: courseId }],
        },
        select: { id: true, docId: true },
      });
      where.assessment = {
        ...notDeletedWhere,
        OR: course
          ? [{ courseId: course.id }, { courseId: course.docId }]
          : [{ courseId }],
      };
    }

    const results = await this.prisma.userAssessmentResult.findMany({
      where,
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            institution: true,
          },
        },
        assessment: {
          select: {
            courseId: true,
            title: true,
          },
        },
      },
    });

    results.sort((a, b) => {
      const aTime = (a.completedAt ?? a.updatedAt ?? a.createdAt).getTime();
      const bTime = (b.completedAt ?? b.updatedAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });

    const courseIds = [
      ...new Set(
        results
          .map((item) => item.assessment.courseId)
          .filter((value) => Boolean(value)),
      ),
    ];
    const courses =
      courseIds.length > 0
        ? await this.prisma.course.findMany({
            where: {
              ...notDeletedWhere,
              OR: [{ id: { in: courseIds } }, { docId: { in: courseIds } }],
            },
            select: { id: true, docId: true, title: true },
          })
        : [];
    const courseTitleById = new Map<string, string>();
    for (const course of courses) {
      courseTitleById.set(course.id, course.title);
      courseTitleById.set(course.docId, course.title);
    }

    let items = results.map((result) => {
      const publicResult = toPublicResult(result);
      return {
        ...publicResult,
        answers: query.includeAnswers ? publicResult.answers : [],
        userName: result.user.fullName,
        userEmail: result.user.email,
        institution: result.user.institution,
        courseId: result.assessment.courseId,
        courseTitle: courseTitleById.get(result.assessment.courseId) ?? null,
        certificateIssued: result.certificateIssued,
      };
    });

    if (query.q?.trim()) {
      const q = query.q.trim().toLowerCase();
      items = items.filter((item) => {
        return (
          item.userName?.toLowerCase().includes(q) ||
          item.userEmail?.toLowerCase().includes(q) ||
          item.userId.toLowerCase().includes(q) ||
          item.assessmentTitle.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q)
        );
      });
    }

    return items;
  }

  async adminGet(resultId: string) {
    const result = await this.prisma.userAssessmentResult.findFirst({
      where: { id: resultId, ...notDeletedWhere },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            institution: true,
          },
        },
        assessment: {
          select: {
            courseId: true,
            title: true,
          },
        },
      },
    });
    if (!result) {
      throw new NotFoundException('Result not found');
    }

    let courseTitle: string | null = null;
    if (result.assessment.courseId) {
      const course = await this.prisma.course.findFirst({
        where: {
          ...notDeletedWhere,
          OR: [
            { id: result.assessment.courseId },
            { docId: result.assessment.courseId },
          ],
        },
        select: { title: true },
      });
      courseTitle = course?.title ?? null;
    }

    return {
      ...toPublicResult(result),
      userName: result.user.fullName,
      userEmail: result.user.email,
      institution: result.user.institution,
      courseId: result.assessment.courseId,
      courseTitle,
      certificateIssued: result.certificateIssued,
    };
  }

  async adminStats(assessmentId: string) {
    await this.assessmentsService.findAssessmentOrThrow(assessmentId);
    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        assessmentId,
      },
    });

    const completed = results.filter((item) => item.status === 'completed');
    const passed = completed.filter((item) => item.passed);
    const percentages = completed.map((item) =>
      percentageScore(item.correctAnswers, item.totalQuestions),
    );
    const uniqueStudents = new Set(results.map((item) => item.userId)).size;

    return {
      assessmentId,
      attemptCount: results.length,
      uniqueStudents,
      completedCount: completed.length,
      passedCount: passed.length,
      passRate:
        completed.length > 0 ? (passed.length / completed.length) * 100 : 0,
      averagePercentageScore:
        percentages.length > 0
          ? percentages.reduce((sum, value) => sum + value, 0) /
            percentages.length
          : 0,
      averageTimeSpent:
        completed.length > 0
          ? completed.reduce((sum, item) => sum + item.timeSpent, 0) /
            completed.length
          : 0,
      bestPercentageScore: percentages.length > 0 ? Math.max(...percentages) : 0,
    };
  }

  async adminCompletionStats() {
    const [totalUsers, results] = await Promise.all([
      this.prisma.user.count({ where: notDeletedWhere }),
      this.prisma.userAssessmentResult.findMany({
        where: notDeletedWhere,
        select: {
          userId: true,
          passed: true,
          status: true,
          certificateIssued: true,
        },
      }),
    ]);

    const completedRows = results.filter(
      (item) =>
        item.passed ||
        item.status === 'completed' ||
        item.status === 'complete' ||
        item.certificateIssued,
    );
    const completedStudents = new Set(
      completedRows.map((item) => item.userId),
    ).size;

    return {
      totalUsers,
      completedStudents,
      completionRate:
        totalUsers > 0 ? Math.round((completedStudents / totalUsers) * 100) : 0,
      completedResultRows: completedRows.length,
    };
  }
}
