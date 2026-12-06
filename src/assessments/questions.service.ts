import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  CHOICE_QUESTION_TYPES,
  QUESTION_TYPES,
} from '../common/constants/assessments.constants';
import {
  nextSequentialId,
  parseBlanks,
  parseOptions,
  parsePairs,
  toPublicQuestion,
} from '../common/mappers/assessments.mapper';
import {
  QuestionBlank,
  QuestionOption,
  QuestionPair,
  QuestionType,
} from '../common/types/assessments.types';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

type NormalizedQuestionFields = {
  questionType: QuestionType;
  options: QuestionOption[];
  pairs: QuestionPair[];
  blanks: QuestionBlank[];
  imageUrl: string;
  imagePath: string;
  correctAnswer: string;
};

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async adminList(assessmentId: string) {
    await this.findAssessmentOrThrow(assessmentId);

    const questions = await this.prisma.assessmentQuestion.findMany({
      where: { assessmentId, ...notDeletedWhere },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });

    return questions.map((question) => toPublicQuestion(question));
  }

  async adminGet(questionId: string) {
    const question = await this.findQuestionOrThrow(questionId);
    return toPublicQuestion(question);
  }

  async adminCreate(assessmentId: string, dto: CreateQuestionDto) {
    await this.findAssessmentOrThrow(assessmentId);

    const requestedId = dto.id?.trim();
    if (requestedId) {
      const duplicate = await this.prisma.assessmentQuestion.findUnique({
        where: { id: requestedId },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException(`Question id "${requestedId}" already exists`);
      }
    }

    const existingIds = await this.prisma.assessmentQuestion.findMany({
      select: { id: true },
    });
    const id =
      requestedId ??
      nextSequentialId(
        'question',
        existingIds.map((row) => row.id),
      );

    const normalized = this.normalizeQuestionFields(dto.questionType, {
      questionText: dto.questionText,
      options: dto.options,
      pairs: dto.pairs,
      blanks: dto.blanks,
      imageUrl: dto.imageUrl,
      imagePath: dto.imagePath,
      correctAnswer: dto.correctAnswer,
    });

    const now = new Date();
    let order = dto.order;
    if (order === undefined) {
      const maxOrder = await this.prisma.assessmentQuestion.aggregate({
        where: { assessmentId, ...notDeletedWhere },
        _max: { order: true },
      });
      order = (maxOrder._max.order ?? 0) + 1;
    }

    const question = await this.prisma.assessmentQuestion.create({
      data: {
        id,
        assessmentId,
        questionText: dto.questionText.trim(),
        questionType: normalized.questionType,
        options: normalized.options as unknown as Prisma.InputJsonValue,
        pairs: normalized.pairs as unknown as Prisma.InputJsonValue,
        blanks: normalized.blanks as unknown as Prisma.InputJsonValue,
        imageUrl: normalized.imageUrl,
        imagePath: normalized.imagePath,
        correctAnswer: normalized.correctAnswer,
        explanation: dto.explanation?.trim() ?? '',
        points: dto.points ?? 1,
        difficulty: dto.difficulty?.trim() || 'medium',
        order,
        createdAt: now,
        updatedAt: null,
      },
    });

    await this.syncAssessmentTotalQuestions(assessmentId);

    return toPublicQuestion(question);
  }

  async adminUpdate(questionId: string, dto: UpdateQuestionDto) {
    const existing = await this.findQuestionOrThrow(questionId);

    const mergedType =
      dto.questionType?.trim() || existing.questionType || 'multiple_choice';
    const mergedOptions =
      dto.options !== undefined
        ? dto.options
        : parseOptions(existing.options).map((option) => ({
            id: option.id,
            text: option.text,
            isCorrect: option.isCorrect,
          }));
    const mergedPairs =
      dto.pairs !== undefined
        ? dto.pairs
        : parsePairs(existing.pairs).map((pair) => ({
            id: pair.id,
            left: pair.left,
            right: pair.right ?? '',
          }));
    const mergedBlanks =
      dto.blanks !== undefined
        ? dto.blanks
        : parseBlanks(existing.blanks).map((blank) => ({
            id: blank.id,
            acceptedAnswers: blank.acceptedAnswers ?? [],
          }));

    const normalized = this.normalizeQuestionFields(mergedType, {
      questionText: dto.questionText ?? existing.questionText,
      options: mergedOptions,
      pairs: mergedPairs,
      blanks: mergedBlanks,
      imageUrl:
        dto.imageUrl !== undefined ? dto.imageUrl : existing.imageUrl,
      imagePath:
        dto.imagePath !== undefined ? dto.imagePath : existing.imagePath,
      correctAnswer:
        dto.correctAnswer !== undefined
          ? dto.correctAnswer
          : existing.correctAnswer,
    });

    const previousImagePath = existing.imagePath?.trim() ?? '';
    const imageChanged =
      (dto.imageUrl !== undefined || dto.imagePath !== undefined) &&
      (normalized.imagePath !== previousImagePath ||
        normalized.imageUrl !== (existing.imageUrl?.trim() ?? ''));

    const updated = await this.prisma.assessmentQuestion.update({
      where: { id: existing.id },
      data: {
        ...(dto.questionText !== undefined
          ? { questionText: dto.questionText.trim() }
          : {}),
        questionType: normalized.questionType,
        options: normalized.options as unknown as Prisma.InputJsonValue,
        pairs: normalized.pairs as unknown as Prisma.InputJsonValue,
        blanks: normalized.blanks as unknown as Prisma.InputJsonValue,
        imageUrl: normalized.imageUrl,
        imagePath: normalized.imagePath,
        correctAnswer: normalized.correctAnswer,
        ...(dto.explanation !== undefined
          ? { explanation: dto.explanation.trim() }
          : {}),
        ...(dto.points !== undefined ? { points: dto.points } : {}),
        ...(dto.difficulty !== undefined
          ? { difficulty: dto.difficulty.trim() }
          : {}),
        ...(dto.order !== undefined ? { order: dto.order } : {}),
        updatedAt: new Date(),
      },
    });

    const publicQuestion = toPublicQuestion(updated);
    if (imageChanged && previousImagePath) {
      return { ...publicQuestion, replacedImagePath: previousImagePath };
    }
    return publicQuestion;
  }

  async adminRemove(questionId: string) {
    const question = await this.findQuestionOrThrow(questionId);

    await this.prisma.assessmentQuestion.update({
      where: { id: question.id },
      data: softDeleteData(),
    });

    await this.syncAssessmentTotalQuestions(question.assessmentId);

    return {
      id: question.id,
      assessmentId: question.assessmentId,
      imagePath: question.imagePath ?? '',
      imageUrl: question.imageUrl ?? '',
    };
  }

  async adminReorder(assessmentId: string, orderedQuestionIds: string[]) {
    await this.findAssessmentOrThrow(assessmentId);

    const questions = await this.prisma.assessmentQuestion.findMany({
      where: { assessmentId, ...notDeletedWhere },
      select: { id: true },
    });

    if (orderedQuestionIds.length !== questions.length) {
      throw new BadRequestException(
        'orderedQuestionIds must include every question exactly once',
      );
    }

    const known = new Set(questions.map((question) => question.id));
    const seen = new Set<string>();
    for (const id of orderedQuestionIds) {
      if (!known.has(id)) {
        throw new BadRequestException(`Unknown question id "${id}"`);
      }
      if (seen.has(id)) {
        throw new BadRequestException(`Duplicate question id "${id}"`);
      }
      seen.add(id);
    }

    await this.prisma.$transaction(
      orderedQuestionIds.map((id, index) =>
        this.prisma.assessmentQuestion.update({
          where: { id },
          data: { order: index + 1, updatedAt: new Date() },
        }),
      ),
    );

    return this.adminList(assessmentId);
  }

  async listForAssessment(assessmentId: string) {
    return this.prisma.assessmentQuestion.findMany({
      where: { assessmentId, ...notDeletedWhere },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
  }

  private normalizeQuestionFields(
    questionTypeInput: string | undefined,
    input: {
      questionText: string;
      options?: CreateQuestionDto['options'];
      pairs?: CreateQuestionDto['pairs'];
      blanks?: CreateQuestionDto['blanks'];
      imageUrl?: string;
      imagePath?: string;
      correctAnswer?: string;
    },
  ): NormalizedQuestionFields {
    const questionType = (questionTypeInput?.trim() || 'multiple_choice') as QuestionType;
    if (!(QUESTION_TYPES as readonly string[]).includes(questionType)) {
      throw new BadRequestException('Invalid questionType');
    }

    if (!input.questionText?.trim()) {
      throw new BadRequestException('questionText is required');
    }

    const options = this.normalizeOptions(input.options, questionType);
    const pairs = this.normalizePairs(input.pairs, questionType);
    const blanks = this.normalizeBlanks(input.blanks, questionType);

    let imageUrl = input.imageUrl?.trim() ?? '';
    let imagePath = input.imagePath?.trim() ?? '';

    if (questionType === 'image_based') {
      if (options.length < 2) {
        throw new BadRequestException(
          'image_based questions require at least 2 options',
        );
      }
      if (!this.isHttpUrl(imageUrl) && !imagePath) {
        throw new BadRequestException(
          'image_based questions require imageUrl (http/https) or imagePath',
        );
      }
    } else {
      imageUrl = '';
      imagePath = '';
    }

    const correctAnswer = this.deriveCorrectAnswer(
      questionType,
      options,
      pairs,
      blanks,
      input.correctAnswer,
    );

    return {
      questionType,
      options,
      pairs,
      blanks,
      imageUrl,
      imagePath,
      correctAnswer,
    };
  }

  private normalizeOptions(
    raw: CreateQuestionDto['options'],
    questionType: QuestionType,
  ): QuestionOption[] {
    if (
      questionType === 'matching' ||
      questionType === 'fill_in_the_blank'
    ) {
      return [];
    }

    const items = (raw ?? [])
      .map((option, index) => ({
        id: option.id?.trim() || `option${index + 1}`,
        text: option.text?.trim() ?? '',
        isCorrect: option.isCorrect === true,
      }))
      .filter((option) => option.text.length > 0);

    if (!(CHOICE_QUESTION_TYPES as readonly string[]).includes(questionType)) {
      return items.map((option, index) => ({
        ...option,
        id: `option${index + 1}`,
      }));
    }

    if (items.length < 2) {
      throw new BadRequestException(
        'At least 2 non-empty options are required',
      );
    }

    const reindexed = items.map((option, index) => ({
      ...option,
      id: `option${index + 1}`,
    }));

    const correctCount = reindexed.filter((option) => option.isCorrect).length;
    if (correctCount === 0) {
      throw new BadRequestException(
        'At least one option must be marked isCorrect',
      );
    }

    return reindexed;
  }

  private normalizePairs(
    raw: CreateQuestionDto['pairs'],
    questionType: QuestionType,
  ): QuestionPair[] {
    if (questionType !== 'matching') {
      return [];
    }

    const items = (raw ?? [])
      .map((pair, index) => ({
        id: pair.id?.trim() || `pair${index + 1}`,
        left: pair.left?.trim() ?? '',
        right: pair.right?.trim() ?? '',
      }))
      .filter((pair) => pair.left.length > 0 && pair.right.length > 0);

    if (items.length < 2) {
      throw new BadRequestException(
        'matching questions require at least 2 complete pairs',
      );
    }

    return items.map((pair, index) => ({
      id: `pair${index + 1}`,
      left: pair.left,
      right: pair.right,
    }));
  }

  private normalizeBlanks(
    raw: CreateQuestionDto['blanks'],
    questionType: QuestionType,
  ): QuestionBlank[] {
    if (questionType !== 'fill_in_the_blank') {
      return [];
    }

    const items = (raw ?? [])
      .map((blank, index) => {
        const acceptedAnswers = (blank.acceptedAnswers ?? [])
          .map((answer) => answer.trim())
          .filter((answer) => answer.length > 0);
        return {
          id: blank.id?.trim() || `blank${index + 1}`,
          acceptedAnswers,
        };
      })
      .filter((blank) => blank.acceptedAnswers.length > 0);

    if (items.length < 1) {
      throw new BadRequestException(
        'fill_in_the_blank questions require at least 1 blank with accepted answers',
      );
    }

    return items.map((blank, index) => ({
      id: `blank${index + 1}`,
      acceptedAnswers: blank.acceptedAnswers,
    }));
  }

  private deriveCorrectAnswer(
    questionType: QuestionType,
    options: QuestionOption[],
    pairs: QuestionPair[],
    blanks: QuestionBlank[],
    explicit?: string,
  ): string {
    if (explicit?.trim()) {
      return explicit.trim();
    }

    if ((CHOICE_QUESTION_TYPES as readonly string[]).includes(questionType)) {
      const correct = options.find((option) => option.isCorrect);
      return correct?.text ?? '';
    }

    if (questionType === 'matching') {
      return pairs.map((pair) => `${pair.left} → ${pair.right}`).join('; ');
    }

    if (questionType === 'fill_in_the_blank') {
      const first = blanks[0];
      return (first?.acceptedAnswers ?? []).join(' | ');
    }

    return '';
  }

  private isHttpUrl(value: string): boolean {
    return /^https?:\/\//i.test(value.trim());
  }

  private async syncAssessmentTotalQuestions(assessmentId: string) {
    const count = await this.prisma.assessmentQuestion.count({
      where: { assessmentId, ...notDeletedWhere },
    });

    await this.prisma.assessment.update({
      where: { id: assessmentId },
      data: { totalQuestions: count, updatedAt: new Date() },
    });
  }

  private async findAssessmentOrThrow(assessmentId: string) {
    const assessment = await this.prisma.assessment.findFirst({
      where: { id: assessmentId, ...notDeletedWhere },
    });
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    return assessment;
  }

  private async findQuestionOrThrow(questionId: string) {
    const question = await this.prisma.assessmentQuestion.findFirst({
      where: { id: questionId, ...notDeletedWhere },
    });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }
}