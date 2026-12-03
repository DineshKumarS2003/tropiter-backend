import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import {
  filterEnabledChapters,
  parseChapters,
  randomSuffix,
  slugifyId,
  toPublicCourse,
} from '../../common/mappers/lecture-notes.mapper';
import { ChapterRecord } from '../../common/types/lecture-notes.types';
import {
  notDeletedWhere,
  softDeleteData,
} from '../../common/utils/soft-delete.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateChapterDto,
  ReorderChaptersDto,
  UpdateChapterDto,
} from './dto/chapter.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

export type AdminCourseListQuery = {
  enabled?: boolean;
  q?: string;
};

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForStudent(userId: string) {
    const courseIds = await this.getUserCourseIds(userId);
    if (courseIds.length === 0) {
      return [];
    }

    const courses = await this.prisma.course.findMany({
      where: {
        ...notDeletedWhere,
        enabled: true,
        OR: [{ id: { in: courseIds } }, { docId: { in: courseIds } }],
      },
      orderBy: { order: 'asc' },
    });

    return courses.map((course) => toPublicCourse(course));
  }

  async getForStudent(userId: string, courseId: string) {
    const course = await this.findEnrolledEnabledCourse(userId, courseId);
    return toPublicCourse(course);
  }

  async listChaptersForStudent(userId: string, courseId: string) {
    const course = await this.findEnrolledEnabledCourse(userId, courseId);
    return filterEnabledChapters(parseChapters(course.chapters));
  }

  async getChapterForStudent(
    userId: string,
    courseId: string,
    chapterId: string,
  ) {
    const chapters = await this.listChaptersForStudent(userId, courseId);
    const chapter = chapters.find((item) => item.id === chapterId);
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    return chapter;
  }

  async adminList(query: AdminCourseListQuery = {}) {
    const where: Prisma.CourseWhereInput = {
      ...notDeletedWhere,
      ...(query.enabled !== undefined ? { enabled: query.enabled } : {}),
    };

    if (query.q?.trim()) {
      const q = query.q.trim();
      where.AND = [
        {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { id: { contains: q, mode: 'insensitive' } },
            { docId: { contains: q, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const courses = await this.prisma.course.findMany({
      where,
      orderBy: { order: 'asc' },
    });
    return courses.map((course) =>
      toPublicCourse(course, { includeDisabledChapters: true }),
    );
  }

  async adminGet(courseId: string) {
    const course = await this.findCourseOrThrow(courseId);
    return toPublicCourse(course, { includeDisabledChapters: true });
  }

  async adminCreate(dto: CreateCourseDto) {
    const now = Date.now();
    const baseId =
      dto.id?.trim() ||
      `course_${slugifyId(dto.title) || randomSuffix()}`;
    const existing = await this.prisma.course.findFirst({
      where: {
        ...notDeletedWhere,
        OR: [{ id: baseId }, { docId: baseId }],
      },
    });
    if (existing) {
      throw new ConflictException(`Course id "${baseId}" already exists`);
    }

    const existingIds = new Set<string>();
    const chapters = (dto.chapters ?? []).map((chapter, index) => {
      const record = this.buildChapterRecord(
        chapter,
        now,
        index + 1,
        existingIds,
      );
      existingIds.add(record.id);
      return record;
    });

    const course = await this.prisma.course.create({
      data: {
        id: baseId,
        docId: baseId,
        title: dto.title.trim(),
        description: dto.description ?? '',
        logoUrl: dto.logoUrl ?? '',
        logoPath: dto.logoPath ?? '',
        enabled: dto.enabled ?? true,
        order: dto.order ?? 0,
        chapters: chapters as unknown as Prisma.InputJsonValue,
        createdAt: new Date(now),
        updatedAt: null,
      },
    });

    return toPublicCourse(course, { includeDisabledChapters: true });
  }

  async adminUpdate(courseId: string, dto: UpdateCourseDto) {
    const course = await this.findCourseOrThrow(courseId);

    const updated = await this.prisma.course.update({
      where: { id: course.id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
        ...(dto.logoPath !== undefined ? { logoPath: dto.logoPath } : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(dto.order !== undefined ? { order: dto.order } : {}),
        updatedAt: new Date(),
      },
    });

    return toPublicCourse(updated, { includeDisabledChapters: true });
  }

  async adminRemove(courseId: string) {
    const course = await this.findCourseOrThrow(courseId);
    const deleted = softDeleteData();
    await this.prisma.$transaction([
      this.prisma.material.updateMany({
        where: { courseId: course.id, ...notDeletedWhere },
        data: deleted,
      }),
      this.prisma.course.update({
        where: { id: course.id },
        data: deleted,
      }),
    ]);
  }

  async adminAddChapter(courseId: string, dto: CreateChapterDto) {
    const course = await this.findCourseOrThrow(courseId);
    const chapters = parseChapters(course.chapters);
    const now = Date.now();
    const existingIds = new Set(chapters.map((item) => item.id));
    const chapter = this.buildChapterRecord(
      dto,
      now,
      chapters.length + 1,
      existingIds,
    );

    const next = [...chapters, chapter];
    await this.prisma.course.update({
      where: { id: course.id },
      data: {
        chapters: next as unknown as Prisma.InputJsonValue,
        updatedAt: new Date(now),
      },
    });

    return {
      courseId: course.id,
      chapter,
    };
  }

  async adminUpdateChapter(
    courseId: string,
    chapterId: string,
    dto: UpdateChapterDto,
  ) {
    const course = await this.findCourseOrThrow(courseId);
    const chapters = parseChapters(course.chapters);
    const index = chapters.findIndex((item) => item.id === chapterId);
    if (index < 0) {
      throw new NotFoundException('Chapter not found');
    }

    const now = Date.now();
    const current = chapters[index];
    chapters[index] = {
      ...current,
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.briefIntroduction !== undefined
        ? { briefIntroduction: dto.briefIntroduction }
        : {}),
      ...(dto.keyPoints !== undefined ? { keyPoints: dto.keyPoints } : {}),
      ...(dto.order !== undefined ? { order: dto.order } : {}),
      ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
      updatedAt: now,
    };

    await this.prisma.course.update({
      where: { id: course.id },
      data: {
        chapters: chapters as unknown as Prisma.InputJsonValue,
        updatedAt: new Date(now),
      },
    });

    return chapters[index];
  }

  async adminRemoveChapter(courseId: string, chapterId: string) {
    const course = await this.findCourseOrThrow(courseId);
    const chapters = parseChapters(course.chapters);
    const next = chapters.filter((item) => item.id !== chapterId);
    if (next.length === chapters.length) {
      throw new NotFoundException('Chapter not found');
    }

    const deleted = softDeleteData();
    await this.prisma.$transaction([
      this.prisma.material.updateMany({
        where: { courseId: course.id, chapterId, ...notDeletedWhere },
        data: deleted,
      }),
      this.prisma.course.update({
        where: { id: course.id },
        data: {
          chapters: next as unknown as Prisma.InputJsonValue,
          updatedAt: new Date(),
        },
      }),
    ]);
  }

  async adminReorderChapters(courseId: string, dto: ReorderChaptersDto) {
    const course = await this.findCourseOrThrow(courseId);
    const chapters = parseChapters(course.chapters);
    const byId = new Map(chapters.map((chapter) => [chapter.id, chapter]));

    if (dto.orderedChapterIds.length !== chapters.length) {
      throw new BadRequestException(
        'orderedChapterIds must include every chapter exactly once',
      );
    }

    const reordered: ChapterRecord[] = [];
    for (const [index, id] of dto.orderedChapterIds.entries()) {
      const chapter = byId.get(id);
      if (!chapter) {
        throw new BadRequestException(`Unknown chapter id "${id}"`);
      }
      if (reordered.some((item) => item.id === id)) {
        throw new BadRequestException(`Duplicate chapter id "${id}"`);
      }
      reordered.push({
        ...chapter,
        order: index + 1,
        updatedAt: Date.now(),
      });
    }

    await this.prisma.course.update({
      where: { id: course.id },
      data: {
        chapters: reordered as unknown as Prisma.InputJsonValue,
        updatedAt: new Date(),
      },
    });

    return reordered;
  }

  async findEnrolledEnabledCourse(userId: string, courseId: string) {
    const courseIds = await this.getUserCourseIds(userId);
    if (!this.isEnrolled(courseIds, courseId)) {
      throw new NotFoundException('Course not found');
    }

    const course = await this.prisma.course.findFirst({
      where: {
        ...notDeletedWhere,
        enabled: true,
        OR: [{ id: courseId }, { docId: courseId }],
      },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (
      !this.isEnrolled(courseIds, course.id) &&
      !this.isEnrolled(courseIds, course.docId)
    ) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async findCourseOrThrow(courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        ...notDeletedWhere,
        OR: [{ id: courseId }, { docId: courseId }],
      },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async getUserCourseIds(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { courseIds: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user.courseIds ?? [];
  }

  isEnrolled(courseIds: string[], courseId: string): boolean {
    return courseIds.includes(courseId);
  }

  findEnabledChapter(courseChapters: unknown, chapterId: string): ChapterRecord {
    const chapter = filterEnabledChapters(parseChapters(courseChapters)).find(
      (item) => item.id === chapterId,
    );
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    return chapter;
  }

  private buildChapterRecord(
    dto: CreateChapterDto,
    now: number,
    fallbackOrder: number,
    existingIds: Set<string>,
  ): ChapterRecord {
    const providedId = dto.id?.trim();
    let id = providedId;

    if (!id) {
      const base = `ch_${slugifyId(dto.title) || now}`;
      id = base;
      while (existingIds.has(id)) {
        id = `${base}_${randomSuffix(4)}`;
      }
    } else if (existingIds.has(id)) {
      throw new ConflictException(`Chapter id "${id}" already exists`);
    }

    return {
      id,
      title: dto.title.trim(),
      briefIntroduction: dto.briefIntroduction ?? '',
      keyPoints: dto.keyPoints ?? [],
      order: dto.order ?? fallbackOrder,
      enabled: dto.enabled ?? true,
      createdAt: now,
      updatedAt: null,
    };
  }
}
