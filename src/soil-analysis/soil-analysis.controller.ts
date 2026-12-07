import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SOIL_ANALYSIS_MAX_IMAGE_BYTES } from '../common/constants/soil-analysis.constants';
import { AttachSoilAnalysisDto } from './dto/attach-soil-analysis.dto';
import { CreateSoilAnalysisProjectDto } from './dto/create-soil-analysis-project.dto';
import { SoilAnalysisService } from './soil-analysis.service';

@ApiTags('soil-analysis')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('soil-analysis')
export class SoilAnalysisController {
  constructor(private readonly soilAnalysisService: SoilAnalysisService) {}

  @Post('analyze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analyze a soil image via Gemini + classification engine' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: { type: 'string', format: 'binary' },
        preprocess: { type: 'boolean', default: true },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: SOIL_ANALYSIS_MAX_IMAGE_BYTES },
    }),
  )
  analyze(
    @UploadedFile() file: Express.Multer.File,
    @Body('preprocess') preprocessRaw?: string,
  ) {
    const preprocess =
      preprocessRaw === undefined ||
      preprocessRaw === null ||
      preprocessRaw === ''
        ? true
        : !['false', '0', 'no'].includes(String(preprocessRaw).toLowerCase());
    return this.soilAnalysisService.analyze(file, preprocess);
  }

  @Post('attach')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Attach soil analysis result to an owned project' })
  attach(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: AttachSoilAnalysisDto,
  ) {
    return this.soilAnalysisService.attach(user.sub, dto);
  }

  @Post('projects')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a sparse project with soil analysis result',
  })
  createProject(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateSoilAnalysisProjectDto,
  ) {
    return this.soilAnalysisService.createFromAnalysis(user.sub, dto);
  }

  @Get('projects/:projectId')
  @ApiOperation({
    summary: 'Get project soil analysis fields for the current user',
  })
  getProject(
    @CurrentUser() user: AuthUserPayload,
    @Param('projectId') projectId: string,
  ) {
    return this.soilAnalysisService.getProjectAnalysis(user.sub, projectId);
  }
}
