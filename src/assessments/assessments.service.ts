import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Assessment, Prisma, UserAssessmentResult } from '../../generated/prisma/client';
import {
  CERTIFICATE_EXCELLENCE_THRESHOLD,
} from '../common/constants/assessments.constants';
import {
  buildResultId,
  nextSequentialId,
  toPublicAssessment,
  toPublicResult,
} from '../common/mappers/assessments.mapper';
import {
  AssessmentListItem,
  CertificateType,
  PublicAssessment,
} from '../common/types/assessments.types';
import {
  percentageScore,
  resolvePassingScore,
} from '../common/utils/assessment-grading.util';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from '../lecture-notes/courses/courses.service';
import { PurchasesService } from '../lecture-notes/purchases/purchases.service';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { UpdateAssessmentDto } from './dto/update-assessment.dto';

export type AdminAssessmentListQuery = {
  courseId?: string;
  isActive?: boolean;
  type?: string;
  category?: string;
  q?: string;
};

@Injectable()
export class AssessmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coursesService: CoursesService,
    private readonly purchasesService: PurchasesService,
  ) {}

  async listForStudent(
    userId: string,
    query: { category?: string } = {},
  ): Promise<AssessmentListItem[]> {
    const courseIds = await this.coursesService.getUserCourseIds(userId);
    const purchased = await this.purchasesService.hasPurchased(userId);
    const assessments = await this.findVisibleAssessments(courseIds, {
      category: query.category,
      activeOnly: true,
    });

    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        assessmentId: { in: assessments.map((item) => item.id) },
      },
      orderBy: { createdAt: 'desc' },
    });

    const byAssessment = this.groupResultsByAssessment(results);

    return assessments.map((assessment) =>
      this.toListItem(assessment, byAssessment.get(assessment.id) ?? [], purchased),
    );
  }

  async getForStudent(userId: string, assessmentId: string): Promise<PublicAssessment> {
    const courseIds = await this.coursesService.getUserCourseIds(userId);
    const assessment = await this.findVisibleAssessmentOrThrow(
      assessmentId,
      courseIds,
      true,
    );
    return toPublicAssessment(assessment);
  }

  async getEligibility(userId: string, assessmentId: string) {
    const courseIds = await this.coursesService.getUserCourseIds(userId);
    const purchased = await this.purchasesService.hasPurchased(userId);
    const assessment = await this.prisma.assessment.findFirst({
      where: { id: assessmentId, ...notDeletedWhere },
    });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    const enrolled = this.isAssessmentVisible(assessment, courseIds);
    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        assessmentId: assessment.id,
      },
      orderBy: { createdAt: 'desc' },
    });

    const gate = this.evaluateCanTake(assessment, results, purchased, enrolled);

    return {
      assessmentId: assessment.id,
      purchased,
      enrolled,
      attemptCount: results.length,
      maxAttempts: assessment.maxAttempts,
      hasPassed: results.some((item) => item.passed),
      allowRetake: assessment.allowRetake,
      canTake: gate.canTake,
      reason: gate.reason,
    };
  }

  async getPerformance(userId: string) {
    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        status: 'completed',
      },
    });

    if (results.length === 0) {
      return {
        totalAssessments: 0,
        passedAssessments: 0,
        averageScore: 0,
        totalTimeSpent: 0,
        bestScore: 0,
      };
    }

    const percentages = results.map((result) =>
      percentageScore(result.correctAnswers, result.totalQuestions),
    );

    return {
      totalAssessments: results.length,
      passedAssessments: results.filter((result) => result.passed).length,
      averageScore:
        percentages.reduce((sum, value) => sum + value, 0) / percentages.length,
      totalTimeSpent: results.reduce((sum, result) => sum + result.timeSpent, 0),
      bestScore: Math.max(...percentages),
    };
  }

  async getCertificateEligibility(userId: string) {
    const assessments = await this.listForStudent(userId);
    const totalAssessments = assessments.length;
    if (totalAssessments === 0) {
      return {
        eligible: false,
        certificateType: '' as CertificateType,
        averageScore: 0,
        hasAttemptedAllAssessments: false,
        totalAssessments: 0,
        passedCount: 0,
      };
    }

    const hasAttemptedAllAssessments = assessments.every(
      (item) => item.attemptCount > 0 && item.bestPercentageScore !== null,
    );
    const passedCount = assessments.filter((item) => item.hasPassed).length;
    const allPassed = passedCount === totalAssessments;

    if (!hasAttemptedAllAssessments || !allPassed) {
      return {
        eligible: false,
        certificateType: '' as CertificateType,
        averageScore: 0,
        hasAttemptedAllAssessments,
        totalAssessments,
        passedCount,
      };
    }

    const averageScore =
      assessments.reduce(
        (sum, item) => sum + (item.bestPercentageScore ?? 0),
        0,
      ) / totalAssessments;
    const certificateType: CertificateType =
      averageScore >= CERTIFICATE_EXCELLENCE_THRESHOLD
        ? 'excellence'
        : 'completion';

    return {
      eligible: true,
      certificateType,
      averageScore,
      hasAttemptedAllAssessments: true,
      totalAssessments,
      passedCount,
    };
  }

  async requestCertificate(userId: string) {
    const eligibility = await this.getCertificateEligibility(userId);
    return {
      requested: eligibility.eligible,
      ...eligibility,
    };
  }

  async adminList(query: AdminAssessmentListQuery = {}) {
    const where: Prisma.AssessmentWhereInput = {
      ...notDeletedWhere,
      ...(query.courseId?.trim() ? { courseId: query.courseId.trim() } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.type?.trim() ? { type: query.type.trim() } : {}),
      ...(query.category?.trim() ? { category: query.category.trim() } : {}),
    };

    if (query.q?.trim()) {
      const q = query.q.trim();
      where.AND = [
        {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { category: { contains: q, mode: 'insensitive' } },
            { type: { contains: q, mode: 'insensitive' } },
            { id: { contains: q, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const assessments = await this.prisma.assessment.findMany({
      where,
      include: {
        _count: {
          select: {
            questions: { where: notDeletedWhere },
          },
        },
      },
    });

    assessments.sort((a, b) => {
      const aTime = (a.updatedAt ?? a.createdAt).getTime();
      const bTime = (b.updatedAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });

    const courseIds = [
      ...new Set(assessments.map((item) => item.courseId).filter(Boolean)),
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

    return assessments.map((assessment) => ({
      ...toPublicAssessment(assessment),
      questionCount: assessment._count.questions,
      courseTitle: courseTitleById.get(assessment.courseId) ?? null,
    }));
  }

  async adminGet(assessmentId: string) {
    const assessment = await this.findAssessmentOrThrow(assessmentId);
    return toPublicAssessment(assessment);
  }

  async adminCreate(dto: CreateAssessmentDto, adminUserId: string) {
    const now = new Date();
    const existing = await this.prisma.assessment.findMany({
      select: { id: true },
    });
    const id = dto.id?.trim() || nextSequentialId(
      'assessment',
      existing.map((item) => item.id),
    );

    const conflict = await this.prisma.assessment.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (conflict) {
      throw new ConflictException(`Assessment id "${id}" already exists`);
    }

    const assessment = await this.prisma.assessment.create({
      data: {
        id,
        title: dto.title.trim(),
        description: dto.description ?? '',
        type: dto.type?.trim() || 'quiz',
        category: dto.category ?? '',
        courseId: dto.courseId.trim(),
        duration: dto.duration ?? 0,
        totalQuestions: dto.totalQuestions ?? 0,
        passingScore: dto.passingScore ?? 60,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy?.trim() || adminUserId,
        tags: dto.tags ?? [],
        instructions: dto.instructions ?? '',
        allowRetake: dto.allowRetake ?? true,
        maxAttempts: dto.maxAttempts ?? 1,
        createdAt: now,
        updatedAt: now,
      },
    });

    return toPublicAssessment(assessment);
  }

  async adminUpdate(assessmentId: string, dto: UpdateAssessmentDto) {
    const assessment = await this.findAssessmentOrThrow(assessmentId);
    const updated = await this.prisma.assessment.update({
      where: { id: assessment.id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.courseId !== undefined ? { courseId: dto.courseId } : {}),
        ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
        ...(dto.totalQuestions !== undefined
          ? { totalQuestions: dto.totalQuestions }
          : {}),
        ...(dto.passingScore !== undefined
          ? { passingScore: dto.passingScore }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.createdBy !== undefined ? { createdBy: dto.createdBy } : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
        ...(dto.instructions !== undefined
          ? { instructions: dto.instructions }
          : {}),
        ...(dto.allowRetake !== undefined
          ? { allowRetake: dto.allowRetake }
          : {}),
        ...(dto.maxAttempts !== undefined
          ? { maxAttempts: dto.maxAttempts }
          : {}),
        updatedAt: new Date(),
      },
    });
    return toPublicAssessment(updated);
  }

  async adminRemove(assessmentId: string) {
    const assessment = await this.findAssessmentOrThrow(assessmentId);
    const questions = await this.prisma.assessmentQuestion.findMany({
      where: { assessmentId: assessment.id, ...notDeletedWhere },
      select: { id: true, imagePath: true },
    });
    const deleted = softDeleteData();
    await this.prisma.$transaction([
      this.prisma.assessmentQuestion.updateMany({
        where: { assessmentId: assessment.id, ...notDeletedWhere },
        data: deleted,
      }),
      this.prisma.assessment.update({
        where: { id: assessment.id },
        data: deleted,
      }),
    ]);

    return {
      id: assessment.id,
      deleted: true,
      deletedQuestionIds: questions.map((item) => item.id),
      imagePaths: questions
        .map((item) => item.imagePath)
        .filter((path) => Boolean(path)),
    };
  }

  async findAssessmentOrThrow(assessmentId: string) {
    const assessment = await this.prisma.assessment.findFirst({
      where: { id: assessmentId, ...notDeletedWhere },
    });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    return assessment;
  }

  async findVisibleAssessmentOrThrow(
    assessmentId: string,
    courseIds: string[],
    activeOnly: boolean,
  ) {
    const assessment = await this.prisma.assessment.findFirst({
      where: {
        id: assessmentId,
        ...notDeletedWhere,
        ...(activeOnly ? { isActive: true } : {}),
      },
    });
    if (!assessment || !this.isAssessmentVisible(assessment, courseIds)) {
      throw new NotFoundException('Assessment not found');
    }
    return assessment;
  }

  isAssessmentVisible(assessment: Assessment, courseIds: string[]): boolean {
    if (!assessment.courseId) {
      return true;
    }
    return courseIds.includes(assessment.courseId);
  }

  evaluateCanTake(
    assessment: Assessment,
    results: UserAssessmentResult[],
    purchased: boolean,
    enrolled: boolean,
  ): { canTake: boolean; reason: string | null } {
    if (!assessment.isActive) {
      return { canTake: false, reason: 'inactive' };
    }
    if (!enrolled) {
      return { canTake: false, reason: 'not_enrolled' };
    }
    if (!purchased) {
      return { canTake: false, reason: 'purchase_required' };
    }
    if (results.some((item) => item.passed)) {
      return { canTake: false, reason: 'already_passed' };
    }
    if (results.length >= assessment.maxAttempts) {
      return { canTake: false, reason: 'max_attempts' };
    }
    if (
      !assessment.allowRetake &&
      results.some((item) => item.status === 'completed')
    ) {
      return { canTake: false, reason: 'retake_disabled' };
    }
    if (
      results.some(
        (item) => item.status === 'started' || item.status === 'in_progress',
      )
    ) {
      return { canTake: false, reason: 'active_attempt' };
    }
    return { canTake: true, reason: null };
  }

  assertCanStart(
    assessment: Assessment,
    results: UserAssessmentResult[],
    purchased: boolean,
    enrolled: boolean,
  ) {
    const gate = this.evaluateCanTake(
      assessment,
      results,
      purchased,
      enrolled,
    );
    if (gate.canTake) {
      return;
    }
    if (gate.reason === 'purchase_required') {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'purchase_required',
        message: 'Lecture notes purchase required to start assessment',
      });
    }
    if (gate.reason === 'not_enrolled' || gate.reason === 'inactive') {
      throw new ForbiddenException({
        statusCode: 403,
        error: gate.reason,
        message:
          gate.reason === 'not_enrolled'
            ? 'Not enrolled for this assessment'
            : 'Assessment is inactive',
      });
    }
    throw new ConflictException({
      statusCode: 409,
      error: gate.reason,
      message: this.conflictMessage(gate.reason),
    });
  }

  private conflictMessage(reason: string | null): string {
    switch (reason) {
      case 'already_passed':
        return 'Assessment already passed';
      case 'max_attempts':
        return 'Maximum attempts reached for this assessment';
      case 'retake_disabled':
        return 'Retakes are disabled for this assessment';
      case 'active_attempt':
        return 'An active attempt already exists for this assessment';
      default:
        return 'Cannot start assessment';
    }
  }

  private async findVisibleAssessments(
    courseIds: string[],
    options: { category?: string; activeOnly: boolean },
  ) {
    const where: Prisma.AssessmentWhereInput = {
      ...notDeletedWhere,
      ...(options.activeOnly ? { isActive: true } : {}),
      ...(options.category?.trim()
        ? { category: options.category.trim() }
        : {}),
      OR: [{ courseId: '' }, { courseId: { in: courseIds } }],
    };

    return this.prisma.assessment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  private groupResultsByAssessment(results: UserAssessmentResult[]) {
    const map = new Map<string, UserAssessmentResult[]>();
    for (const result of results) {
      const list = map.get(result.assessmentId) ?? [];
      list.push(result);
      map.set(result.assessmentId, list);
    }
    return map;
  }

  private toListItem(
    assessment: Assessment,
    results: UserAssessmentResult[],
    purchased: boolean,
  ): AssessmentListItem {
    const percentages = results
      .filter((item) => item.status === 'completed')
      .map((item) => percentageScore(item.correctAnswers, item.totalQuestions));
    const hasPassed = results.some((item) => item.passed);
    const bestPercentageScore =
      percentages.length > 0 ? Math.max(...percentages) : null;
    const gate = this.evaluateCanTake(assessment, results, purchased, true);

    return {
      ...toPublicAssessment(assessment),
      attemptCount: results.length,
      hasPassed,
      bestPercentageScore,
      canTake: gate.canTake,
      purchaseRequired: !purchased,
    };
  }

  createStartedResultId(userId: string, now = Date.now()) {
    return buildResultId(userId, now);
  }

  toPublicResult = toPublicResult;

  resolvePassingScore = resolvePassingScore;
}
