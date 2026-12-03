import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CoursesService } from './courses.service';

@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List my enrolled, enabled courses with chapters' })
  list(@CurrentUser() user: AuthUserPayload) {
    return this.coursesService.listForStudent(user.sub);
  }

  @Get(':courseId')
  @ApiOperation({ summary: 'Get one enrolled course with chapters' })
  getOne(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.coursesService.getForStudent(user.sub, courseId);
  }

  @Get(':courseId/chapters')
  @ApiOperation({ summary: 'List enabled chapters for an enrolled course' })
  listChapters(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.coursesService.listChaptersForStudent(user.sub, courseId);
  }

  @Get(':courseId/chapters/:chapterId')
  @ApiOperation({ summary: 'Get one enabled chapter for an enrolled course' })
  getChapter(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
  ) {
    return this.coursesService.getChapterForStudent(
      user.sub,
      courseId,
      chapterId,
    );
  }
}
