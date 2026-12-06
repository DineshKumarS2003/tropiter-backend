export const ASSESSMENT_PASS_FALLBACK = 40;
export const CERTIFICATE_EXCELLENCE_THRESHOLD = 80;
export const CERTIFICATE_CREDIT_HOURS = 3;
export const CERTIFICATE_STUDENT_LEARNING_HOURS = 120;
export const CERTIFICATE_ISSUER_NAME = 'Ir. Ts. Dr. Youventharan Duraisamy';
export const CERTIFICATE_ISSUER_TITLE = 'Founder, TROPITER';

export const QUESTION_TYPES = [
  'multiple_choice',
  'true_false',
  'short_answer',
  'matching',
  'fill_in_the_blank',
  'image_based',
] as const;

export const CHOICE_QUESTION_TYPES = [
  'multiple_choice',
  'true_false',
  'short_answer',
  'image_based',
] as const;

export const ATTEMPT_STATUSES = [
  'started',
  'in_progress',
  'completed',
  'abandoned',
] as const;
