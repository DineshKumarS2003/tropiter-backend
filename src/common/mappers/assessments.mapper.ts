import {
  Assessment,
  AssessmentQuestion,
  Certificate,
  UserAssessmentResult,
} from '../../../generated/prisma/client';
import {
  PublicAssessment,
  PublicAssessmentQuestion,
  PublicCertificate,
  PublicUserAssessmentResult,
  QuestionAnswer,
  QuestionBlank,
  QuestionOption,
  QuestionPair,
  SanitizedAssessmentQuestion,
} from '../types/assessments.types';
import { shuffleStrings } from '../utils/assessment-grading.util';
import { toEpochMs } from '../utils/user-validation.util';
import { percentageScore } from '../utils/assessment-grading.util';

function asRecordArray(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(
    (item): item is Record<string, unknown> =>
      item !== null && typeof item === 'object' && !Array.isArray(item),
  );
}

export function parseOptions(raw: unknown): QuestionOption[] {
  return asRecordArray(raw).map((item, index) => ({
    id: typeof item.id === 'string' && item.id ? item.id : `option${index + 1}`,
    text: typeof item.text === 'string' ? item.text : '',
    isCorrect: item.isCorrect === true,
  }));
}

export function parsePairs(raw: unknown): QuestionPair[] {
  return asRecordArray(raw).map((item, index) => ({
    id: typeof item.id === 'string' && item.id ? item.id : `pair${index + 1}`,
    left: typeof item.left === 'string' ? item.left : '',
    right: typeof item.right === 'string' ? item.right : '',
  }));
}

export function parseBlanks(raw: unknown): QuestionBlank[] {
  return asRecordArray(raw).map((item, index) => ({
    id: typeof item.id === 'string' && item.id ? item.id : `blank${index + 1}`,
    acceptedAnswers: Array.isArray(item.acceptedAnswers)
      ? item.acceptedAnswers.filter(
          (answer): answer is string => typeof answer === 'string',
        )
      : [],
  }));
}

export function parseAnswers(raw: unknown): QuestionAnswer[] {
  return asRecordArray(raw).map((item) => ({
    questionId: typeof item.questionId === 'string' ? item.questionId : '',
    selectedAnswer:
      typeof item.selectedAnswer === 'string' ? item.selectedAnswer : '',
    isCorrect: item.isCorrect === true,
    pointsEarned:
      typeof item.pointsEarned === 'number' && Number.isFinite(item.pointsEarned)
        ? Math.trunc(item.pointsEarned)
        : 0,
    timeSpent:
      typeof item.timeSpent === 'number' && Number.isFinite(item.timeSpent)
        ? Math.trunc(item.timeSpent)
        : 0,
  }));
}

export function toPublicAssessment(assessment: Assessment): PublicAssessment {
  return {
    id: assessment.id,
    title: assessment.title,
    description: assessment.description,
    type: assessment.type,
    category: assessment.category,
    courseId: assessment.courseId,
    duration: assessment.duration,
    totalQuestions: assessment.totalQuestions,
    passingScore: assessment.passingScore,
    isActive: assessment.isActive,
    createdAt: toEpochMs(assessment.createdAt)!,
    updatedAt: toEpochMs(assessment.updatedAt),
    createdBy: assessment.createdBy,
    tags: assessment.tags ?? [],
    instructions: assessment.instructions,
    allowRetake: assessment.allowRetake,
    maxAttempts: assessment.maxAttempts,
  };
}

export function toPublicQuestion(
  question: AssessmentQuestion,
): PublicAssessmentQuestion {
  return {
    id: question.id,
    assessmentId: question.assessmentId,
    questionText: question.questionText,
    questionType: question.questionType,
    options: parseOptions(question.options),
    pairs: parsePairs(question.pairs),
    blanks: parseBlanks(question.blanks),
    imageUrl: question.imageUrl,
    imagePath: question.imagePath,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    points: question.points,
    difficulty: question.difficulty,
    order: question.order,
    createdAt: toEpochMs(question.createdAt)!,
    updatedAt: toEpochMs(question.updatedAt),
  };
}

export function toSanitizedQuestion(
  question: AssessmentQuestion,
): SanitizedAssessmentQuestion {
  const questionType = question.questionType || 'multiple_choice';
  const options = parseOptions(question.options).map((option) => ({
    id: option.id,
    text: option.text,
  }));
  const pairs = parsePairs(question.pairs);
  const blanks = parseBlanks(question.blanks);

  return {
    id: question.id,
    questionText: question.questionText,
    questionType,
    options,
    pairs:
      questionType === 'matching'
        ? pairs.map((pair) => ({ id: pair.id, left: pair.left }))
        : [],
    rightOptions:
      questionType === 'matching'
        ? shuffleStrings(pairs.map((pair) => pair.right ?? '').filter(Boolean))
        : [],
    blanks:
      questionType === 'fill_in_the_blank'
        ? blanks.map((blank) => ({ id: blank.id }))
        : [],
    imageUrl: question.imageUrl,
    points: question.points,
    difficulty: question.difficulty,
    order: question.order,
  };
}

export function toPublicResult(
  result: UserAssessmentResult,
): PublicUserAssessmentResult {
  const answers = parseAnswers(result.answers);
  const totalQuestions =
    result.totalQuestions > 0
      ? result.totalQuestions
      : answers.length > 0
        ? answers.length
        : 0;

  return {
    id: result.id,
    userId: result.userId,
    assessmentId: result.assessmentId,
    assessmentTitle: result.assessmentTitle,
    attemptNumber: result.attemptNumber,
    startedAt: toEpochMs(result.startedAt)!,
    completedAt: toEpochMs(result.completedAt),
    timeSpent: result.timeSpent,
    totalScore: result.totalScore,
    maxScore: result.maxScore,
    correctAnswers: result.correctAnswers,
    totalQuestions,
    passed: result.passed,
    answers,
    status: result.status as PublicUserAssessmentResult['status'],
    createdAt: toEpochMs(result.createdAt)!,
    updatedAt: toEpochMs(result.updatedAt),
    percentageScore: percentageScore(result.correctAnswers, totalQuestions),
    certificateIssued: result.certificateIssued,
    certificateId: result.certificateId,
    certificateUrl: result.certificateUrl,
  };
}

export function toPublicCertificate(
  certificate: Certificate,
): PublicCertificate {
  const awardedAt = toEpochMs(certificate.awardedAt);
  return {
    id: certificate.id,
    userId: certificate.userId,
    userEmail: certificate.userEmail,
    userName: certificate.userName,
    user_id: certificate.userId,
    user_email: certificate.userEmail,
    user_name: certificate.userName,
    courseId: certificate.courseId,
    courseDocId: certificate.courseDocId,
    courseTitle: certificate.courseTitle,
    assessmentIds: certificate.assessmentIds ?? [],
    assessmentTitles: certificate.assessmentTitles ?? [],
    assessmentResultIds: certificate.assessmentResultIds ?? [],
    assessmentCount: certificate.assessmentCount,
    averageScore: certificate.averageScore,
    certificateType:
      certificate.certificateType as PublicCertificate['certificateType'],
    certificateUrl: certificate.certificateUrl,
    downloadUrl: certificate.downloadUrl,
    pdfUrl: certificate.pdfUrl,
    storagePath: certificate.storagePath,
    fileName: certificate.fileName,
    creditHours: certificate.creditHours,
    studentLearningHours: certificate.studentLearningHours,
    issuerName: certificate.issuerName,
    issuerTitle: certificate.issuerTitle,
    modules: certificate.modules ?? [],
    status: certificate.status,
    isActive: certificate.isActive,
    generatedBy: certificate.generatedBy,
    awardedAt,
    awardedAtMillis: awardedAt,
    createdAt: toEpochMs(certificate.createdAt)!,
    updatedAt: toEpochMs(certificate.updatedAt),
  };
}

export function nextSequentialId(
  prefix: string,
  existingIds: string[],
  pad = 5,
): string {
  let max = 0;
  const pattern = new RegExp(`^${prefix}(\\d+)$`);
  for (const id of existingIds) {
    const match = pattern.exec(id);
    if (match) {
      max = Math.max(max, Number.parseInt(match[1], 10));
    }
  }
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

export function buildResultId(userId: string, now = Date.now()): string {
  const suffix = userId.replace(/[^a-zA-Z0-9]/g, '').slice(-6) || 'user00';
  return `result_${now}_${suffix}`;
}

export function sanitizeCertificateKeyPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}
