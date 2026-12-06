import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserAssessmentResult } from '../../generated/prisma/client';
import {
  CERTIFICATE_CREDIT_HOURS,
  CERTIFICATE_EXCELLENCE_THRESHOLD,
  CERTIFICATE_ISSUER_NAME,
  CERTIFICATE_ISSUER_TITLE,
  CERTIFICATE_STUDENT_LEARNING_HOURS,
} from '../common/constants/assessments.constants';
import {
  filterEnabledChapters,
  parseChapters,
} from '../common/mappers/lecture-notes.mapper';
import {
  sanitizeCertificateKeyPart,
  toPublicCertificate,
} from '../common/mappers/assessments.mapper';
import { CertificateType } from '../common/types/assessments.types';
import { percentageScore } from '../common/utils/assessment-grading.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from '../lecture-notes/courses/courses.service';
import { IssueCertificateDto } from './dto/issue-certificate.dto';

@Injectable()
export class CertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coursesService: CoursesService,
  ) {}

  async getAdminEligibility(courseId: string, userId: string) {
    const course = await this.coursesService.findCourseOrThrow(courseId);

    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, courseIds: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const courseIds = user.courseIds ?? [];
    const enrolled =
      this.coursesService.isEnrolled(courseIds, course.id) ||
      this.coursesService.isEnrolled(courseIds, course.docId);

    const assessments = await this.prisma.assessment.findMany({
      where: {
        ...notDeletedWhere,
        isActive: true,
        OR: [{ courseId: course.id }, { courseId: course.docId }],
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalCount = assessments.length;
    const qualifying = await this.resolveQualifyingResults(
      userId,
      assessments.map((assessment) => assessment.id),
    );

    const completedCount = qualifying.size;
    const eligible = enrolled && completedCount === totalCount && totalCount > 0;

    const qualifyingResults = assessments
      .map((assessment) => qualifying.get(assessment.id))
      .filter((result): result is UserAssessmentResult => Boolean(result));

    const averageScore = this.meanQualifyingScore(qualifyingResults);
    const certificateType = this.resolveCertificateType(averageScore);

    const certificateKey = `${sanitizeCertificateKeyPart(userId)}__${sanitizeCertificateKeyPart(course.docId)}`;
    const existingCertificate = await this.prisma.certificate.findFirst({
      where: { id: certificateKey, ...notDeletedWhere },
      select: { id: true },
    });

    return {
      userId,
      courseId: course.id,
      courseDocId: course.docId,
      enrolled,
      eligible,
      totalAssessments: totalCount,
      completedCount,
      assessmentIds: assessments.map((assessment) => assessment.id),
      qualifyingResultIds: qualifyingResults.map((result) => result.id),
      averageScore,
      certificateType,
      existingCertificateId: existingCertificate?.id ?? null,
    };
  }

  async issue(
    courseId: string,
    userId: string,
    dto: IssueCertificateDto,
    adminEmail: string,
  ) {
    const snapshot = await this.getAdminEligibility(courseId, userId);
    if (!snapshot.eligible && dto.force !== true) {
      throw new ConflictException('User is not eligible for a certificate');
    }

    const course = await this.coursesService.findCourseOrThrow(courseId);

    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, email: true, fullName: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const assessments = await this.prisma.assessment.findMany({
      where: {
        id: { in: snapshot.assessmentIds },
        ...notDeletedWhere,
      },
      select: { id: true, title: true },
    });

    const qualifying = await this.resolveQualifyingResults(
      userId,
      snapshot.assessmentIds,
    );
    const qualifyingResults = snapshot.assessmentIds
      .map((assessmentId) => qualifying.get(assessmentId))
      .filter((result): result is UserAssessmentResult => Boolean(result));

    const averageScore =
      dto.averageScore ?? snapshot.averageScore ?? this.meanQualifyingScore(qualifyingResults);
    const certificateType =
      (dto.certificateType?.trim() as CertificateType) ||
      snapshot.certificateType ||
      this.resolveCertificateType(averageScore);

    const modules =
      dto.modules ??
      filterEnabledChapters(parseChapters(course.chapters)).map(
        (chapter) => chapter.title,
      );

    const certificateUrl = dto.certificateUrl?.trim() ?? '';
    const storagePath = dto.storagePath?.trim() ?? '';
    const fileName = dto.fileName?.trim() ?? '';
    const awardedAtMillis = dto.awardedAtMillis ?? Date.now();
    const awardedAt = new Date(awardedAtMillis);
    const now = new Date();

    const certificateId = `${sanitizeCertificateKeyPart(userId)}__${sanitizeCertificateKeyPart(course.docId)}`;

    const certificate = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.certificate.upsert({
        where: { id: certificateId },
        create: {
          id: certificateId,
          userId: user.id,
          userEmail: user.email,
          userName: user.fullName,
          courseId: course.id,
          courseDocId: course.docId,
          courseTitle: course.title,
          assessmentIds: assessments.map((assessment) => assessment.id),
          assessmentTitles: assessments.map((assessment) => assessment.title),
          assessmentResultIds: qualifyingResults.map((result) => result.id),
          assessmentCount: assessments.length,
          averageScore,
          certificateType,
          certificateUrl,
          downloadUrl: certificateUrl,
          pdfUrl: certificateUrl,
          storagePath,
          fileName,
          creditHours: CERTIFICATE_CREDIT_HOURS,
          studentLearningHours: CERTIFICATE_STUDENT_LEARNING_HOURS,
          issuerName: CERTIFICATE_ISSUER_NAME,
          issuerTitle: CERTIFICATE_ISSUER_TITLE,
          modules,
          status: 'issued',
          isActive: true,
          generatedBy: adminEmail,
          awardedAt,
          createdAt: now,
          updatedAt: now,
        },
        update: {
          userEmail: user.email,
          userName: user.fullName,
          courseId: course.id,
          courseDocId: course.docId,
          courseTitle: course.title,
          assessmentIds: assessments.map((assessment) => assessment.id),
          assessmentTitles: assessments.map((assessment) => assessment.title),
          assessmentResultIds: qualifyingResults.map((result) => result.id),
          assessmentCount: assessments.length,
          averageScore,
          certificateType,
          certificateUrl,
          downloadUrl: certificateUrl,
          pdfUrl: certificateUrl,
          storagePath,
          fileName,
          modules,
          status: 'issued',
          isActive: true,
          generatedBy: adminEmail,
          awardedAt,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
        },
      });

      if (qualifyingResults.length > 0) {
        await tx.userAssessmentResult.updateMany({
          where: {
            id: { in: qualifyingResults.map((result) => result.id) },
            ...notDeletedWhere,
          },
          data: {
            certificateIssued: true,
            certificateIssuedAt: awardedAt,
            certificateId: saved.id,
            certificateUrl: certificateUrl || null,
            updatedAt: now,
          },
        });
      }

      return saved;
    });

    return toPublicCertificate(certificate);
  }

  private async resolveQualifyingResults(
    userId: string,
    assessmentIds: string[],
  ) {
    const latestByAssessment = new Map<string, UserAssessmentResult>();

    if (assessmentIds.length === 0) {
      return latestByAssessment;
    }

    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        userId,
        assessmentId: { in: assessmentIds },
        passed: true,
        ...notDeletedWhere,
      },
      orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
    });

    for (const result of results) {
      if (!latestByAssessment.has(result.assessmentId)) {
        latestByAssessment.set(result.assessmentId, result);
      }
    }

    return latestByAssessment;
  }

  private meanQualifyingScore(results: UserAssessmentResult[]): number {
    if (results.length === 0) {
      return 0;
    }

    const sum = results.reduce(
      (total, result) => total + this.qualifyingScorePercent(result),
      0,
    );
    return Math.round((sum / results.length) * 100) / 100;
  }

  private qualifyingScorePercent(result: UserAssessmentResult): number {
    if (result.maxScore > 0) {
      return (result.totalScore / result.maxScore) * 100;
    }
    return percentageScore(result.correctAnswers, result.totalQuestions);
  }

  private resolveCertificateType(averageScore: number): CertificateType {
    return averageScore >= CERTIFICATE_EXCELLENCE_THRESHOLD
      ? 'excellence'
      : 'completion';
  }
}