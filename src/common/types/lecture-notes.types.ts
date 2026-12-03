export type ChapterRecord = {
  id: string;
  title: string;
  briefIntroduction: string;
  keyPoints: string[];
  order: number;
  enabled: boolean;
  createdAt: number;
  updatedAt: number | null;
};

export type PublicChapter = ChapterRecord;

export type PublicCourse = {
  id: string;
  docId: string;
  title: string;
  description: string;
  logoUrl: string;
  logoPath: string;
  enabled: boolean;
  order: number;
  chapters: PublicChapter[];
  createdAt: number;
  updatedAt: number | null;
};

export type PublicMaterial = {
  id: string;
  courseId: string;
  chapterId: string;
  name: string;
  path: string;
  url: string;
  extension: string;
  contentType: string;
  sizeBytes: number | null;
  order: number;
  enabled: boolean;
  createdAt: number;
  updatedAt: number | null;
  uploadedBy?: string | null;
};

export type PublicLectureNotesPurchase = {
  userId: string;
  purchased: boolean;
  purchaseDate?: number;
  transactionId?: string;
  amount?: number;
  email?: string;
  currency?: string;
};
