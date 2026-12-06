import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
} from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AssessmentsService } from './assessments.service';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateAssessmentDto } from './dto/update-assessment.dto';
import { QuestionsService } from './questions.service';
import { ResultsService } from './results.service';

class AdminAssessmentsQueryDto {
  @IsOptional()
  @IsString()
  courseId?: string;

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
  isActive?: boolean;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  q?: string;
}

class AdminAssessmentResultsQueryDto {
  @IsOptional()
  @IsString()
  status?: string;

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
  passed?: boolean;

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  from?: number;

  @IsOptional()
  @Type(() => Number)
  to?: number;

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
  includeAnswers?: boolean;
}

@ApiTags('admin-assessments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/assessments')
export class AdminAssessmentsController {
  constructor(
    private readonly assessmentsService: AssessmentsService,
    private readonly questionsService: QuestionsService,
    private readonly resultsService: ResultsService,
  ) {}

  @Get('completion-stats')
  @ApiOperation({ summary: 'Dashboard assessment completion stats' })
  completionStats() {
    return this.resultsService.adminCompletionStats();
  }

  @Get()
  @ApiOperation({ summary: 'List all assessments including inactive' })
  list(@Query() query: AdminAssessmentsQueryDto) {
    return this.assessmentsService.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create an assessment' })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateAssessmentDto,
  ) {
    return this.assessmentsService.adminCreate(dto, user.sub);
  }

  @Get(':assessmentId')
  @ApiOperation({ summary: 'Get one assessment (admin)' })
  getOne(@Param('assessmentId') assessmentId: string) {
    return this.assessmentsService.adminGet(assessmentId);
  }

  @Patch(':assessmentId')
  @ApiOperation({ summary: 'Update assessment metadata' })
  update(
    @Param('assessmentId') assessmentId: string,
    @Body() dto: UpdateAssessmentDto,
  ) {
    return this.assessmentsService.adminUpdate(assessmentId, dto);
  }

  @Delete(':assessmentId')
  @ApiOperation({ summary: 'Soft-delete assessment and cascade questions' })
  remove(@Param('assessmentId') assessmentId: string) {
    return this.assessmentsService.adminRemove(assessmentId);
  }

  @Get(':assessmentId/questions')
  @ApiOperation({ summary: 'List questions with answer keys' })
  listQuestions(@Param('assessmentId') assessmentId: string) {
    return this.questionsService.adminList(assessmentId);
  }

  @Post(':assessmentId/questions')
  @ApiOperation({ summary: 'Create a question for an assessment' })
  createQuestion(
    @Param('assessmentId') assessmentId: string,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.adminCreate(assessmentId, dto);
  }

  @Put(':assessmentId/questions/reorder')
  @ApiOperation({ summary: 'Reorder assessment questions' })
  reorderQuestions(
    @Param('assessmentId') assessmentId: string,
    @Body() dto: ReorderQuestionsDto,
  ) {
    return this.questionsService.adminReorder(
      assessmentId,
      dto.orderedQuestionIds,
    );
  }

  @Get(':assessmentId/results')
  @ApiOperation({ summary: 'List results for an assessment' })
  listResults(
    @Param('assessmentId') assessmentId: string,
    @Query() query: AdminAssessmentResultsQueryDto,
  ) {
    return this.resultsService.adminListForAssessment(assessmentId, query);
  }

  @Get(':assessmentId/stats')
  @ApiOperation({ summary: 'Stats for one assessment' })
  stats(@Param('assessmentId') assessmentId: string) {
    return this.resultsService.adminStats(assessmentId);
  }
}
