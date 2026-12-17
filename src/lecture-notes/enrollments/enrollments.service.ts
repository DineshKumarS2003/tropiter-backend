import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '../../../generated/prisma/client';
import { notDeletedWhere } from '../../common/utils/soft-delete.util';
import { PrismaService } from '../../prisma/prisma.service';
import { BulkEnrollmentsDto } from './dto/bulk-enrollments.dto';
import { UpdateEnrollmentsDto } from './dto/update-enrollments.dto';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMine(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { courseIds: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { courseIds: user.courseIds ?? [] };
  }

  async adminUpdate(userId: string, dto: UpdateEnrollmentsDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { id: true, courseIds: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const hasReplace = dto.courseIds !== undefined;
    const hasPatch = dto.add !== undefined || dto.remove !== undefined;
    if (!hasReplace && !hasPatch) {
      throw new BadRequestException(
        'Provide courseIds or add/remove enrollment fields',
      );
    }
    if (hasReplace && hasPatch) {
      throw new BadRequestException(
        'Provide either courseIds or add/remove, not both',
      );
    }

    let nextCourseIds: string[];
    if (hasReplace) {
      nextCourseIds = this.uniqueIds(dto.courseIds ?? []);
    } else {
      const current = new Set(user.courseIds ?? []);
      for (const id of dto.add ?? []) {
        if (id.trim()) {
          current.add(id.trim());
        }
      }
      for (const id of dto.remove ?? []) {
        current.delete(id.trim());
      }
      nextCourseIds = [...current];
    }

    const previous = new Set(user.courseIds ?? []);
    const newlyAdded = nextCourseIds.filter((id) => !previous.has(id));
    await this.assertKnownCourseIds(newlyAdded);

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { courseIds: nextCourseIds },
      select: { id: true, courseIds: true },
    });

    return {
      userId: updated.id,
      courseIds: updated.courseIds,
    };
  }

  async adminBulkUpdate(dto: BulkEnrollmentsDto) {
    const courseId = dto.courseId.trim();
    await this.assertKnownCourseIds([courseId]);

    let users: { id: string; courseIds: string[] }[];
    if (dto.mode === 'add_to_all') {
      users = await this.prisma.user.findMany({
        where: { ...notDeletedWhere, role: UserRole.user },
        select: { id: true, courseIds: true },
      });
    } else {
      const userIds = this.uniqueIds(dto.userIds ?? []);
      if (userIds.length === 0) {
        throw new BadRequestException('userIds is required for this mode');
      }
      users = await this.prisma.user.findMany({
        where: { id: { in: userIds }, ...notDeletedWhere },
        select: { id: true, courseIds: true },
      });
      if (users.length !== userIds.length) {
        throw new BadRequestException('One or more userIds were not found');
      }
    }

    let updatedCount = 0;
    let skippedCount = 0;

    for (const user of users) {
      const current = new Set(user.courseIds ?? []);
      const had = current.has(courseId);

      if (dto.mode === 'remove') {
        if (!had) {
          skippedCount += 1;
          continue;
        }
        current.delete(courseId);
      } else {
        if (had) {
          skippedCount += 1;
          continue;
        }
        current.add(courseId);
      }

      await this.prisma.user.update({
        where: { id: user.id },
        data: { courseIds: [...current] },
      });
      updatedCount += 1;
    }

    return {
      courseId,
      updatedCount,
      skippedCount,
    };
  }

  private async assertKnownCourseIds(courseIds: string[]) {
    if (courseIds.length === 0) {
      return;
    }

    const courses = await this.prisma.course.findMany({
      where: {
        ...notDeletedWhere,
        OR: [{ id: { in: courseIds } }, { docId: { in: courseIds } }],
      },
      select: { id: true, docId: true },
    });

    const known = new Set<string>();
    for (const course of courses) {
      known.add(course.id);
      known.add(course.docId);
    }

    const unknown = courseIds.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Unknown course id(s): ${unknown.join(', ')}`,
      );
    }
  }

  private uniqueIds(ids: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const id of ids) {
      const trimmed = id.trim();
      if (!trimmed || seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
      out.push(trimmed);
    }
    return out;
  }
}
