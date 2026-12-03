import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import {
  extensionFromName,
  parseChapters,
  randomSuffix,
  toPublicMaterial,
} from '../../common/mappers/lecture-notes.mapper';
import {
  notDeletedWhere,
  softDeleteData,
} from '../../common/utils/soft-delete.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CoursesService } from '../courses/courses.service';
import { PurchasesService } from '../purchases/purchases.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';

export type AdminMaterialListQuery = {
  courseId?: string;
  chapterId?: string;
  enabled?: boolean;
  q?: string;
};

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coursesService: CoursesService,
    private readonly purchasesService: PurchasesService,
  ) {}

  async listForStudent(userId: string, courseId: string, chapterId: string) {
    await this.assertStudentMaterialAccess(userId, courseId, chapterId);

    const course = await this.coursesService.findEnrolledEnabledCourse(
      userId,
      courseId,
    );

    const materials = await this.prisma.material.findMany({
      where: {
        ...notDeletedWhere,
        enabled: true,
        courseId: course.id,
        chapterId,
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });

    return materials.map((material) => toPublicMaterial(material));
  }

  async getForStudent(userId: string, materialId: string) {
    const material = await this.findMaterialOrThrow(materialId);
    await this.assertStudentMaterialAccess(
      userId,
      material.courseId,
      material.chapterId,
    );
    if (!material.enabled) {
      throw new NotFoundException('Material not found');
    }

    return toPublicMaterial(material);
  }

  async getDownloadUrl(userId: string, materialId: string) {
    const material = await this.getForStudent(userId, materialId);
    return {
      materialId: material.id,
      url: material.url,
      expiresAt: null,
    };
  }

  async adminList(query: AdminMaterialListQuery = {}) {
    let courseIdFilter = query.courseId?.trim();
    if (courseIdFilter) {
      const course =
        await this.coursesService.findCourseOrThrow(courseIdFilter);
      courseIdFilter = course.id;
    }

    const where: Prisma.MaterialWhereInput = {
      ...notDeletedWhere,
      ...(courseIdFilter ? { courseId: courseIdFilter } : {}),
      ...(query.chapterId?.trim()
        ? { chapterId: query.chapterId.trim() }
        : {}),
      ...(query.enabled !== undefined ? { enabled: query.enabled } : {}),
      ...(query.q?.trim()
        ? { name: { contains: query.q.trim(), mode: 'insensitive' } }
        : {}),
    };

    const materials = await this.prisma.material.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
    });

    return materials.map((material) => toPublicMaterial(material));
  }

  async adminListForChapter(courseId: string, chapterId: string) {
    const course = await this.coursesService.findCourseOrThrow(courseId);
    this.assertChapterExists(course.chapters, chapterId);

    const materials = await this.prisma.material.findMany({
      where: {
        ...notDeletedWhere,
        courseId: course.id,
        chapterId,
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });

    return materials.map((material) => toPublicMaterial(material));
  }

  async adminGet(materialId: string) {
    const material = await this.findMaterialOrThrow(materialId);
    return toPublicMaterial(material);
  }

  async adminCreate(
    courseId: string,
    chapterId: string,
    dto: CreateMaterialDto,
    adminUserId: string,
  ) {
    const course = await this.coursesService.findCourseOrThrow(courseId);
    this.assertChapterExists(course.chapters, chapterId);

    const name = dto.name.trim();
    const materialPath = dto.path.trim();
    const url = dto.url.trim();

    const duplicate = await this.prisma.material.findFirst({
      where: {
        ...notDeletedWhere,
        path: materialPath,
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException(`Material path "${materialPath}" already exists`);
    }

    const now = Date.now();
    const id = `mat_${now}_${randomSuffix()}`;
    const extension =
      dto.extension?.trim().toLowerCase() || extensionFromName(name);

    const material = await this.prisma.material.create({
      data: {
        id,
        courseId: course.id,
        chapterId,
        name,
        path: materialPath,
        url,
        extension,
        contentType: dto.contentType?.trim() || '',
        sizeBytes: dto.sizeBytes ?? null,
        order: dto.order ?? 0,
        enabled: dto.enabled ?? true,
        uploadedBy: adminUserId,
        createdAt: new Date(now),
        updatedAt: null,
      },
    });

    return toPublicMaterial(material);
  }

  async adminUpdate(materialId: string, dto: UpdateMaterialDto) {
    const material = await this.findMaterialOrThrow(materialId);
    const nextName = dto.name?.trim() ?? material.name;
    const nextPath = dto.path?.trim() ?? material.path;

    if (dto.path !== undefined && nextPath !== material.path) {
      const duplicate = await this.prisma.material.findFirst({
        where: {
          ...notDeletedWhere,
          path: nextPath,
          NOT: { id: material.id },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException(`Material path "${nextPath}" already exists`);
      }
    }

    const updated = await this.prisma.material.update({
      where: { id: material.id },
      data: {
        ...(dto.name !== undefined
          ? {
              name: nextName,
              extension:
                dto.extension?.trim().toLowerCase() ||
                extensionFromName(nextName),
            }
          : {}),
        ...(dto.path !== undefined ? { path: nextPath } : {}),
        ...(dto.url !== undefined ? { url: dto.url.trim() } : {}),
        ...(dto.order !== undefined ? { order: dto.order } : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(dto.contentType !== undefined
          ? { contentType: dto.contentType }
          : {}),
        ...(dto.sizeBytes !== undefined ? { sizeBytes: dto.sizeBytes } : {}),
        ...(dto.extension !== undefined && dto.name === undefined
          ? { extension: dto.extension.trim().toLowerCase() }
          : {}),
        updatedAt: new Date(),
      },
    });

    return toPublicMaterial(updated);
  }

  async adminRemove(materialId: string) {
    const material = await this.findMaterialOrThrow(materialId);
    await this.prisma.material.update({
      where: { id: material.id },
      data: softDeleteData(),
    });

    return {
      id: material.id,
      path: material.path,
      url: material.url ?? '',
    };
  }

  private async assertStudentMaterialAccess(
    userId: string,
    courseId: string,
    chapterId: string,
  ) {
    const courseIds = await this.coursesService.getUserCourseIds(userId);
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

    const enrolled =
      this.coursesService.isEnrolled(courseIds, course.id) ||
      this.coursesService.isEnrolled(courseIds, course.docId);
    if (!enrolled) {
      throw new ForbiddenException('Not enrolled in this course');
    }

    this.coursesService.findEnabledChapter(course.chapters, chapterId);

    const purchased = await this.purchasesService.hasPurchased(userId);
    if (!purchased) {
      throw new ForbiddenException({
        code: 'PURCHASE_REQUIRED',
        purchased: false,
      });
    }
  }

  private assertChapterExists(rawChapters: unknown, chapterId: string) {
    const exists = parseChapters(rawChapters).some(
      (chapter) => chapter.id === chapterId,
    );
    if (!exists) {
      throw new NotFoundException('Chapter not found');
    }
  }

  private async findMaterialOrThrow(materialId: string) {
    const material = await this.prisma.material.findFirst({
      where: { id: materialId, ...notDeletedWhere },
    });
    if (!material) {
      throw new NotFoundException('Material not found');
    }
    return material;
  }
}
