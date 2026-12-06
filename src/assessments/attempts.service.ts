import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  parseAnswers,
  parseBlanks,
  parseOptions,
  parsePairs,
  toPublicResult,
  toSanitizedQuestion,
} from '../common/mappers/assessments.mapper';
import {
  gradeQuestion,
  percentageScore,
  resolvePassingScore,
} from '../common/utils/assessment-grading.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from '../lecture-notes/courses/courses.service';
import { PurchasesService } from '../lecture-notes/purchases/purchases.service';
import { AssessmentsService } from './assessments.service';
import { QuestionsService } from './questions.service';
import {
  ProgressAttemptDto,
  SubmitAttemptDto,
} from './dto/submit-attempt.dto';

@Injectable()
export class AttemptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assessmentsService: AssessmentsService,
    private readonly questionsService: QuestionsService,
    private readonly coursesService: CoursesService,
    private readonly purchasesService: PurchasesService,
  ) {}

  async start(userId: string, assessmentId: string) {
    const courseIds = await this.coursesService.getUserCourseIds(userId);
    const purchased = await this.purchasesService.hasPurchased(userId);
    const assessment =
      await this.assessmentsService.findVisibleAssessmentOrThrow(
        assessmentId,
        courseIds,
        true,
      );

    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        assessmentId: assessment.id,
      },
      orderBy: { attemptNumber: 'desc' },
    });

    this.assessmentsService.assertCanStart(
      assessment,
      results,
      purchased,
      true,
    );

    const now = Date.now();
    const attemptNumber =
      results.length > 0 ? results[0].attemptNumber + 1 : 1;
    const id = this.assessmentsService.createStartedResultId(userId, now);

    const created = await this.prisma.userAssessmentResult.create({
      data: {
        id,
        userId,
        assessmentId: assessment.id,
        assessmentTitle: assessment.title,
        attemptNumber,
        startedAt: new Date(now),
        completedAt: null,
        timeSpent: 0,
        totalScore: 0,
        maxScore: 0,
        correctAnswers: 0,
        totalQuestions: assessment.totalQuestions,
        passed: false,
        answers: [],
        status: 'started',
        createdAt: new Date(now),
        updatedAt: null,
      },
    });

    return toPublicResult(created);
  }

  async getQuestionsForAttempt(userId: string, resultId: string) {
    const result = await this.findOwnedAttemptOrThrow(userId, resultId);
    if (result.status !== 'started' && result.status !== 'in_progress') {
      throw new ConflictException({
        statusCode: 409,
        error: 'attempt_not_active',
        message: 'Questions are only available for active attempts',
      });
    }

    const assessment = await this.assessmentsService.findAssessmentOrThrow(
      result.assessmentId,
    );
    const questions = await this.questionsService.listForAssessment(
      assessment.id,
    );
    const now = Date.now();

    return {
      assessmentId: assessment.id,
      attemptId: result.id,
      durationMinutes: assessment.duration,
      startedAt: result.startedAt.getTime(),
      timeLimitSeconds: assessment.duration * 60,
      serverNow: now,
      questions: questions.map((question) => toSanitizedQuestion(question)),
    };
  }

  async updateProgress(
    userId: string,
    resultId: string,
    dto: ProgressAttemptDto,
  ) {
    const result = await this.findOwnedAttemptOrThrow(userId, resultId);
    if (result.status === 'completed') {
      throw new ConflictException({
        statusCode: 409,
        error: 'already_submitted',
        message: 'Attempt already completed',
      });
    }

    const nextStatus =
      dto.status === 'in_progress' || dto.status === 'abandoned'
        ? dto.status
        : 'in_progress';

    const updated = await this.prisma.userAssessmentResult.update({
      where: { id: result.id },
      data: {
        status: nextStatus,
        ...(dto.timeSpent !== undefined ? { timeSpent: dto.timeSpent } : {}),
        updatedAt: new Date(),
      },
    });

    return toPublicResult(updated);
  }

  async submit(userId: string, resultId: string, dto: SubmitAttemptDto) {
    const result = await this.findOwnedAttemptOrThrow(userId, resultId);
    if (result.status === 'completed') {
      throw new ConflictException({
        statusCode: 409,
        error: 'already_submitted',
        message: 'Attempt already submitted',
      });
    }

    const assessment = await this.assessmentsService.findAssessmentOrThrow(
      result.assessmentId,
    );
    const questions = await this.questionsService.listForAssessment(
      assessment.id,
    );
    const questionById = new Map(questions.map((item) => [item.id, item]));

    const unknownIds = dto.answers
      .map((answer) => answer.questionId)
      .filter((questionId) => !questionById.has(questionId));
    if (unknownIds.length > 0) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        error: 'invalid_answers',
        message: `Unknown questionIds: ${unknownIds.join(', ')}`,
      });
    }

    const answerByQuestion = new Map(
      dto.answers.map((answer) => [answer.questionId, answer]),
    );

    const graded = questions.map((question) => {
      const submitted = answerByQuestion.get(question.id);
      return gradeQuestion({
        questionId: question.id,
        questionType: question.questionType,
        selectedAnswer: submitted?.selectedAnswer ?? '',
        options: parseOptions(question.options),
        pairs: parsePairs(question.pairs),
        blanks: parseBlanks(question.blanks),
        correctAnswer: question.correctAnswer ?? '',
        points: question.points,
        timeSpent: submitted?.timeSpent ?? 0,
      });
    });

    const correctAnswers = graded.filter((item) => item.isCorrect).length;
    const totalQuestions = questions.length;
    const totalScore = graded.reduce((sum, item) => sum + item.pointsEarned, 0);
    const maxScore = questions.reduce((sum, item) => sum + item.points, 0);
    const percent = percentageScore(correctAnswers, totalQuestions);
    const passingScore = resolvePassingScore(assessment.passingScore);
    const passed = percent >= passingScore;
    const completedAt = new Date();

    const updated = await this.prisma.userAssessmentResult.update({
      where: { id: result.id },
      data: {
        answers: graded as unknown as Prisma.InputJsonValue,
        correctAnswers,
        totalQuestions,
        totalScore,
        maxScore,
        passed,
        timeSpent: dto.timeSpent,
        status: 'completed',
        completedAt,
        updatedAt: completedAt,
      },
    });

    const publicResult = toPublicResult(updated);
    return {
      ...publicResult,
      review: questions.map((question) => {
        const answer = graded.find((item) => item.questionId === question.id);
        return {
          questionId: question.id,
          questionText: question.questionText,
          questionType: question.questionType,
          selectedAnswer: answer?.selectedAnswer ?? '',
          isCorrect: answer?.isCorrect ?? false,
          pointsEarned: answer?.pointsEarned ?? 0,
          points: question.points,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          options: parseOptions(question.options),
          pairs: parsePairs(question.pairs),
          blanks: parseBlanks(question.blanks),
        };
      }),
    };
  }

  async listMine(
    userId: string,
    query: { assessmentId?: string; status?: string } = {},
  ) {
    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        ...(query.assessmentId?.trim()
          ? { assessmentId: query.assessmentId.trim() }
          : {}),
        ...(query.status?.trim() ? { status: query.status.trim() } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return results.map((result) => toPublicResult(result));
  }

  async getMine(userId: string, resultId: string) {
    const result = await this.findOwnedAttemptOrThrow(userId, resultId);
    const publicResult = toPublicResult(result);

    if (result.status !== 'completed') {
      return publicResult;
    }

    const questions = await this.questionsService.listForAssessment(
      result.assessmentId,
    );
    const answers = parseAnswers(result.answers);
    const answerById = new Map(
      answers.map((answer) => [answer.questionId, answer]),
    );

    return {
      ...publicResult,
      review: questions.map((question) => {
        const answer = answerById.get(question.id);
        return {
          questionId: question.id,
          questionText: question.questionText,
          questionType: question.questionType,
          selectedAnswer: answer?.selectedAnswer ?? '',
          isCorrect: answer?.isCorrect ?? false,
          pointsEarned: answer?.pointsEarned ?? 0,
          points: question.points,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          options: parseOptions(question.options),
          pairs: parsePairs(question.pairs),
          blanks: parseBlanks(question.blanks),
        };
      }),
    };
  }

  async getBestResult(userId: string, assessmentId: string) {
    const results = await this.prisma.userAssessmentResult.findMany({
      where: {
        ...notDeletedWhere,
        userId,
        assessmentId,
        status: 'completed',
      },
    });
    if (results.length === 0) {
      throw new NotFoundException('No results found');
    }

    const sorted = [...results].sort((a, b) => {
      const aScore = percentageScore(a.correctAnswers, a.totalQuestions);
      const bScore = percentageScore(b.correctAnswers, b.totalQuestions);
      return bScore - aScore;
    });

    return toPublicResult(sorted[0]);
  }

  private async findOwnedAttemptOrThrow(userId: string, resultId: string) {
    const result = await this.prisma.userAssessmentResult.findFirst({
      where: { id: resultId, ...notDeletedWhere },
    });
    if (!result) {
      throw new NotFoundException('Attempt not found');
    }
    if (result.userId !== userId) {
      throw new ForbiddenException('Not allowed to access this attempt');
    }
    return result;
  }
}
