import { Course, LectureNotesPurchase, Material } from '../../../generated/prisma/client';
import {
  ChapterRecord,
  PublicCourse,
  PublicLectureNotesPurchase,
  PublicMaterial,
} from '../types/lecture-notes.types';
import { toEpochMs } from '../utils/user-validation.util';

function parseOrder(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function parseChapters(raw: unknown): ChapterRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter((item): item is Record<string, unknown> => {
      return item !== null && typeof item === 'object' && !Array.isArray(item);
    })
    .map((chapter) => {
      const keyPoints = Array.isArray(chapter.keyPoints)
        ? chapter.keyPoints.filter((point): point is string => typeof point === 'string')
        : [];

      return {
        id: typeof chapter.id === 'string' ? chapter.id : '',
        title: typeof chapter.title === 'string' ? chapter.title : '',
        briefIntroduction:
          typeof chapter.briefIntroduction === 'string'
            ? chapter.briefIntroduction
            : '',
        keyPoints,
        order: parseOrder(chapter.order),
        enabled: chapter.enabled !== false,
        createdAt:
          typeof chapter.createdAt === 'number' && Number.isFinite(chapter.createdAt)
            ? chapter.createdAt
            : 0,
        updatedAt:
          typeof chapter.updatedAt === 'number' && Number.isFinite(chapter.updatedAt)
            ? chapter.updatedAt
            : null,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function filterEnabledChapters(chapters: ChapterRecord[]): ChapterRecord[] {
  return chapters.filter((chapter) => chapter.enabled).sort((a, b) => a.order - b.order);
}

export function toPublicCourse(
  course: Course,
  options?: { includeDisabledChapters?: boolean },
): PublicCourse {
  const chapters = parseChapters(course.chapters);
  return {
    id: course.id,
    docId: course.docId,
    title: course.title,
    description: course.description,
    logoUrl: course.logoUrl,
    logoPath: course.logoPath,
    enabled: course.enabled,
    order: course.order,
    chapters: options?.includeDisabledChapters
      ? chapters
      : filterEnabledChapters(chapters),
    createdAt: toEpochMs(course.createdAt)!,
    updatedAt: toEpochMs(course.updatedAt),
  };
}

export function toPublicMaterial(material: Material): PublicMaterial {
  return {
    id: material.id,
    courseId: material.courseId,
    chapterId: material.chapterId,
    name: material.name,
    path: material.path,
    url: material.url ?? '',
    extension: material.extension,
    contentType: material.contentType,
    sizeBytes: material.sizeBytes,
    order: material.order,
    enabled: material.enabled,
    createdAt: toEpochMs(material.createdAt)!,
    updatedAt: toEpochMs(material.updatedAt),
    uploadedBy: material.uploadedBy,
  };
}

export function toPublicPurchase(
  purchase: LectureNotesPurchase | null,
): PublicLectureNotesPurchase {
  if (!purchase || !purchase.purchased) {
    return { purchased: false, userId: purchase?.userId ?? '' };
  }

  return {
    userId: purchase.userId,
    purchased: true,
    purchaseDate: toEpochMs(purchase.purchaseDate) ?? undefined,
    transactionId: purchase.transactionId ?? undefined,
    amount: purchase.amount ?? undefined,
    email: purchase.email ?? undefined,
    currency: purchase.currency,
  };
}

export function extensionFromName(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx < 0 || idx === name.length - 1) {
    return '';
  }
  return name.slice(idx + 1).toLowerCase();
}

export function slugifyId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export function randomSuffix(length = 6): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}
