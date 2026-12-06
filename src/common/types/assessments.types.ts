export type AssessmentType = 'quiz' | 'assignment' | 'project' | string;

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'matching'
  | 'fill_in_the_blank'
  | 'image_based'
  | string;

export type AttemptStatus =
  | 'started'
  | 'in_progress'
  | 'completed'
  | 'abandoned';

export type CertificateType = 'completion' | 'excellence' | '';

export type QuestionOption = {
  id: string;
  text: string;
  isCorrect?: boolean;
};

export type QuestionPair = {
  id: string;
  left: string;
  right?: string;
};

export type QuestionBlank = {
  id: string;
  acceptedAnswers?: string[];
};

export type QuestionAnswer = {
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  timeSpent: number;
};

export type PublicAssessment = {
  id: string;
  title: string;
  description: string;
  type: AssessmentType;
  category: string;
  courseId: string;
  duration: number;
  totalQuestions: number;
  passingScore: number;
  isActive: boolean;
  createdAt: number;
  updatedAt: number | null;
  createdBy: string;
  tags: string[];
  instructions: string;
  allowRetake: boolean;
  maxAttempts: number;
};

export type AssessmentListItem = PublicAssessment & {
  attemptCount: number;
  hasPassed: boolean;
  bestPercentageScore: number | null;
  canTake: boolean;
  purchaseRequired: boolean;
  questionCount?: number;
  courseTitle?: string | null;
};

export type PublicAssessmentQuestion = {
  id: string;
  assessmentId: string;
  questionText: string;
  questionType: QuestionType;
  options: QuestionOption[];
  pairs: QuestionPair[];
  blanks: QuestionBlank[];
  imageUrl: string;
  imagePath: string;
  correctAnswer?: string;
  explanation?: string;
  points: number;
  difficulty: string;
  order: number;
  createdAt: number;
  updatedAt: number | null;
};

export type SanitizedAssessmentQuestion = {
  id: string;
  questionText: string;
  questionType: QuestionType;
  options: Array<{ id: string; text: string }>;
  pairs: Array<{ id: string; left: string }>;
  rightOptions: string[];
  blanks: Array<{ id: string }>;
  imageUrl: string;
  points: number;
  difficulty: string;
  order: number;
};

export type PublicUserAssessmentResult = {
  id: string;
  userId: string;
  assessmentId: string;
  assessmentTitle: string;
  attemptNumber: number;
  startedAt: number;
  completedAt: number | null;
  timeSpent: number;
  totalScore: number;
  maxScore: number;
  correctAnswers: number;
  totalQuestions: number;
  passed: boolean;
  answers: QuestionAnswer[];
  status: AttemptStatus;
  createdAt: number;
  updatedAt: number | null;
  percentageScore: number;
  certificateIssued?: boolean;
  certificateId?: string | null;
  certificateUrl?: string | null;
};

export type PublicCertificate = {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  user_id: string;
  user_email: string;
  user_name: string;
  courseId: string;
  courseDocId: string;
  courseTitle: string;
  assessmentIds: string[];
  assessmentTitles: string[];
  assessmentResultIds: string[];
  assessmentCount: number;
  averageScore: number;
  certificateType: CertificateType;
  certificateUrl: string;
  downloadUrl: string;
  pdfUrl: string;
  storagePath: string;
  fileName: string;
  creditHours: number;
  studentLearningHours: number;
  issuerName: string;
  issuerTitle: string;
  modules: string[];
  status: string;
  isActive: boolean;
  generatedBy: string;
  awardedAt: number | null;
  awardedAtMillis: number | null;
  createdAt: number;
  updatedAt: number | null;
};
