import {
  ASSESSMENT_PASS_FALLBACK,
  CHOICE_QUESTION_TYPES,
} from '../constants/assessments.constants';
import {
  QuestionAnswer,
  QuestionBlank,
  QuestionOption,
  QuestionPair,
  QuestionType,
} from '../types/assessments.types';

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function isChoiceType(questionType: QuestionType): boolean {
  return (CHOICE_QUESTION_TYPES as readonly string[]).includes(
    questionType || 'multiple_choice',
  );
}

export function resolvePassingScore(passingScore: number): number {
  return passingScore > 0 ? passingScore : ASSESSMENT_PASS_FALLBACK;
}

export function percentageScore(
  correctAnswers: number,
  totalQuestions: number,
): number {
  if (totalQuestions <= 0) {
    return 0;
  }
  return (correctAnswers / totalQuestions) * 100;
}

export function gradeChoiceAnswer(
  selectedAnswer: string,
  options: QuestionOption[],
  correctAnswer: string,
): boolean {
  const selected = selectedAnswer.trim();
  if (!selected) {
    return false;
  }

  const byId = options.find((option) => option.id === selected && option.isCorrect);
  if (byId) {
    return true;
  }

  const selectedNorm = normalizeText(selected);
  const byText = options.find(
    (option) =>
      option.isCorrect && normalizeText(option.text) === selectedNorm,
  );
  if (byText) {
    return true;
  }

  if (correctAnswer && normalizeText(correctAnswer) === selectedNorm) {
    return true;
  }

  return false;
}

export function gradeMatchingAnswer(
  selectedAnswer: string,
  pairs: QuestionPair[],
): boolean {
  if (pairs.length === 0) {
    return false;
  }

  let parsed: Record<string, string>;
  try {
    const value = JSON.parse(selectedAnswer) as unknown;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    parsed = value as Record<string, string>;
  } catch {
    return false;
  }

  if (Object.keys(parsed).length !== pairs.length) {
    return false;
  }

  return pairs.every((pair) => {
    const chosen = parsed[pair.id];
    if (typeof chosen !== 'string' || !pair.right) {
      return false;
    }
    return normalizeText(chosen) === normalizeText(pair.right);
  });
}

export function gradeFillBlankAnswer(
  selectedAnswer: string,
  blanks: QuestionBlank[],
): boolean {
  if (blanks.length === 0) {
    return false;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(selectedAnswer);
  } catch {
    return false;
  }

  if (!Array.isArray(parsed) || parsed.length !== blanks.length) {
    return false;
  }

  return blanks.every((blank, index) => {
    const answer = parsed[index];
    if (typeof answer !== 'string') {
      return false;
    }
    const accepted = blank.acceptedAnswers ?? [];
    const answerNorm = normalizeText(answer);
    return accepted.some(
      (candidate) => normalizeText(candidate) === answerNorm,
    );
  });
}

export function gradeQuestion(input: {
  questionType: QuestionType;
  selectedAnswer: string;
  options: QuestionOption[];
  pairs: QuestionPair[];
  blanks: QuestionBlank[];
  correctAnswer: string;
  points: number;
  timeSpent?: number;
  questionId: string;
}): QuestionAnswer {
  const questionType = input.questionType || 'multiple_choice';
  let isCorrect = false;

  if (questionType === 'matching') {
    isCorrect = gradeMatchingAnswer(input.selectedAnswer, input.pairs);
  } else if (questionType === 'fill_in_the_blank') {
    isCorrect = gradeFillBlankAnswer(input.selectedAnswer, input.blanks);
  } else if (isChoiceType(questionType)) {
    isCorrect = gradeChoiceAnswer(
      input.selectedAnswer,
      input.options,
      input.correctAnswer,
    );
  } else {
    isCorrect = gradeChoiceAnswer(
      input.selectedAnswer,
      input.options,
      input.correctAnswer,
    );
  }

  return {
    questionId: input.questionId,
    selectedAnswer: input.selectedAnswer ?? '',
    isCorrect,
    pointsEarned: isCorrect ? input.points : 0,
    timeSpent: input.timeSpent ?? 0,
  };
}

export function shuffleStrings(values: string[]): string[] {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
