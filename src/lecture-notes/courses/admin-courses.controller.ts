import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
} from 'class-validator';
import { AdminGuard } from '../../common/guards/admin.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CoursesService } from './courses.service';
import {
  CreateChapterDto,
  ReorderChaptersDto,
  UpdateChapterDto,
} from './dto/chapter.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

class AdminCoursesQueryDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    if (value === true || value === 'true' || value === '1') {
      return true;
    }
    if (value === false || value === 'false' || value === '0') {
      return false;
    }
    return value;
  })
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  q?: string;
}

@ApiTags('admin-courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/courses')
export class AdminCoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List all courses including disabled' })
  list(@Query() query: AdminCoursesQueryDto) {
    return this.coursesService.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a course' })
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.adminCreate(dto);
  }

  @Get(':courseId')
  @ApiOperation({ summary: 'Get one course (admin)' })
  getOne(@Param('courseId') courseId: string) {
    return this.coursesService.adminGet(courseId);
  }

  @Patch(':courseId')
  @ApiOperation({ summary: 'Update course metadata / logo URLs / order / enabled' })
  update(@Param('courseId') courseId: string, @Body() dto: UpdateCourseDto) {
    return this.coursesService.adminUpdate(courseId, dto);
  }

  @Delete(':courseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a course and its materials' })
  remove(@Param('courseId') courseId: string) {
    return this.coursesService.adminRemove(courseId);
  }

  @Post(':courseId/chapters')
  @ApiOperation({ summary: 'Add a chapter to a course' })
  addChapter(
    @Param('courseId') courseId: string,
    @Body() dto: CreateChapterDto,
  ) {
    return this.coursesService.adminAddChapter(courseId, dto);
  }

  @Put(':courseId/chapters/reorder')
  @ApiOperation({ summary: 'Bulk reorder chapters' })
  reorderChapters(
    @Param('courseId') courseId: string,
    @Body() dto: ReorderChaptersDto,
  ) {
    return this.coursesService.adminReorderChapters(courseId, dto);
  }

  @Patch(':courseId/chapters/:chapterId')
  @ApiOperation({ summary: 'Update a chapter' })
  updateChapter(
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
    @Body() dto: UpdateChapterDto,
  ) {
    return this.coursesService.adminUpdateChapter(courseId, chapterId, dto);
  }

  @Delete(':courseId/chapters/:chapterId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a chapter and soft-delete its materials' })
  removeChapter(
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
  ) {
    return this.coursesService.adminRemoveChapter(courseId, chapterId);
  }
}
