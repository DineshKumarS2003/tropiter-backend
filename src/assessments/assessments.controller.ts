import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AssessmentsService } from './assessments.service';
import { AttemptsService } from './attempts.service';
import {
  ProgressAttemptDto,
  SubmitAttemptDto,
} from './dto/submit-attempt.dto';

class StudentAssessmentsQueryDto {
  @IsOptional()
  @IsString()
  category?: string;
}

class MyAttemptsQueryDto {
  @IsOptional()
  @IsString()
  assessmentId?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

@ApiTags('assessments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessments')
export class AssessmentsController {
  constructor(
    private readonly assessmentsService: AssessmentsService,
    private readonly attemptsService: AttemptsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List my visible active assessments' })
  list(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: StudentAssessmentsQueryDto,
  ) {
    return this.assessmentsService.listForStudent(user.sub, query);
  }

  @Get('performance')
  @ApiOperation({ summary: 'My assessment performance aggregate' })
  performance(@CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.getPerformance(user.sub);
  }

  @Get('certificate-eligibility')
  @ApiOperation({ summary: 'Student certificate eligibility' })
  certificateEligibility(@CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.getCertificateEligibility(user.sub);
  }

  @Post('certificate-request')
  @ApiOperation({ summary: 'Request certificate notification' })
  certificateRequest(@CurrentUser() user: AuthUserPayload) {
    return this.assessmentsService.requestCertificate(user.sub);
  }

  @Get('attempts')
  @ApiOperation({ summary: 'List my assessment attempts' })
  listAttempts(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: MyAttemptsQueryDto,
  ) {
    return this.attemptsService.listMine(user.sub, query);
  }

  @Get('attempts/:resultId')
  @ApiOperation({ summary: 'Get one attempt / result with review if completed' })
  getAttempt(
    @CurrentUser() user: AuthUserPayload,
    @Param('resultId') resultId: string,
  ) {
    return this.attemptsService.getMine(user.sub, resultId);
  }

  @Get('attempts/:resultId/questions')
  @ApiOperation({ summary: 'Sanitized questions for an active attempt' })
  attemptQuestions(
    @CurrentUser() user: AuthUserPayload,
    @Param('resultId') resultId: string,
  ) {
    return this.attemptsService.getQuestionsForAttempt(user.sub, resultId);
  }

  @Patch('attempts/:resultId/progress')
  @ApiOperation({ summary: 'Update attempt progress heartbeat' })
  attemptProgress(
    @CurrentUser() user: AuthUserPayload,
    @Param('resultId') resultId: string,
    @Body() dto: ProgressAttemptDto,
  ) {
    return this.attemptsService.updateProgress(user.sub, resultId, dto);
  }

  @Post('attempts/:resultId/submit')
  @ApiOperation({ summary: 'Submit answers for server-side grading' })
  submitAttempt(
    @CurrentUser() user: AuthUserPayload,
    @Param('resultId') resultId: string,
    @Body() dto: SubmitAttemptDto,
  ) {
    return this.attemptsService.submit(user.sub, resultId, dto);
  }

  @Get(':assessmentId')
  @ApiOperation({ summary: 'Get one visible assessment' })
  getOne(
    @CurrentUser() user: AuthUserPayload,
    @Param('assessmentId') assessmentId: string,
  ) {
    return this.assessmentsService.getForStudent(user.sub, assessmentId);
  }

  @Get(':assessmentId/eligibility')
  @ApiOperation({ summary: 'Check if I can take an assessment' })
  eligibility(
    @CurrentUser() user: AuthUserPayload,
    @Param('assessmentId') assessmentId: string,
  ) {
    return this.assessmentsService.getEligibility(user.sub, assessmentId);
  }

  @Post(':assessmentId/attempts')
  @ApiOperation({ summary: 'Start an assessment attempt' })
  startAttempt(
    @CurrentUser() user: AuthUserPayload,
    @Param('assessmentId') assessmentId: string,
  ) {
    return this.attemptsService.start(user.sub, assessmentId);
  }

  @Get(':assessmentId/best-result')
  @ApiOperation({ summary: 'My best result for an assessment' })
  bestResult(
    @CurrentUser() user: AuthUserPayload,
    @Param('assessmentId') assessmentId: string,
  ) {
    return this.attemptsService.getBestResult(user.sub, assessmentId);
  }
}
