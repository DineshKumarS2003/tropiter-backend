import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionsService } from './questions.service';

@ApiTags('admin-assessment-questions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/questions')
export class AdminQuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get(':questionId')
  @ApiOperation({ summary: 'Get one assessment question with answer keys' })
  getOne(@Param('questionId') questionId: string) {
    return this.questionsService.adminGet(questionId);
  }

  @Patch(':questionId')
  @ApiOperation({ summary: 'Update an assessment question' })
  update(
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.adminUpdate(questionId, dto);
  }

  @Delete(':questionId')
  @ApiOperation({
    summary: 'Soft-delete a question and return image path for Storage cleanup',
  })
  remove(@Param('questionId') questionId: string) {
    return this.questionsService.adminRemove(questionId);
  }
}