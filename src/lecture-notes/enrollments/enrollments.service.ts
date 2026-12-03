import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { notDeletedWhere } from '../../common/utils/soft-delete.util';
import { PrismaService } from '../../prisma/prisma.service';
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
