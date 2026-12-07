import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  SOIL_ANALYSIS_ALLOWED_MIME_TYPES,
  SOIL_ANALYSIS_MAX_IMAGE_BYTES,
} from '../common/constants/soil-analysis.constants';
import { toPublicProject } from '../common/mappers/project.mapper';
import type {
  PersistedSoilAnalysisResult,
  SoilAnalysisAnalyzeResponse,
} from '../common/types/soil-analysis.types';
import { classifyFromMunsell } from '../common/utils/soil-classification.util';
import { preprocessSoilImage } from '../common/utils/soil-image.util';
import { notDeletedWhere } from '../common/utils/soft-delete.util';
import { GeminiService } from '../gemini/gemini.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { AttachSoilAnalysisDto } from './dto/attach-soil-analysis.dto';
import { CreateSoilAnalysisProjectDto } from './dto/create-soil-analysis-project.dto';
import { SoilAnalysisResultBodyDto } from './dto/soil-analysis-result-body.dto';

@Injectable()
export class SoilAnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiService,
    private readonly projectsService: ProjectsService,
  ) {}

  async analyze(
    file: Express.Multer.File | undefined,
    preprocess = true,
  ): Promise<SoilAnalysisAnalyzeResponse> {
    if (!file?.buffer?.length) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'image is required',
        details: [{ field: 'image', issue: 'required' }],
      });
    }

    const mimeType = (file.mimetype || '').toLowerCase();
    if (
      !(SOIL_ANALYSIS_ALLOWED_MIME_TYPES as readonly string[]).includes(
        mimeType,
      )
    ) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'image must be jpeg, png, or webp',
        details: [{ field: 'image', issue: 'invalid_type' }],
      });
    }

    if (file.size > SOIL_ANALYSIS_MAX_IMAGE_BYTES) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'image exceeds 8 MB limit',
        details: [{ field: 'image', issue: 'too_large' }],
      });
    }

    let imageBytes = file.buffer;
    let imageMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;

    if (preprocess) {
      try {
        const processed = await preprocessSoilImage(file.buffer);
        imageBytes = processed.buffer;
        imageMime = processed.mimeType;
      } catch {
        throw new BadRequestException({
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Unable to decode selected image',
          details: [{ field: 'image', issue: 'invalid' }],
        });
      }
    }

    const munsell = await this.gemini.detectMunsellFromImage(
      imageBytes,
      imageMime,
    );
    const classified = classifyFromMunsell({
      hue: munsell.hue,
      value: munsell.value,
      chroma: munsell.chroma,
      munsellCode: munsell.munsell_code,
    });

    return {
      hue: classified.hue,
      value: classified.value,
      chroma: classified.chroma,
      munsell_code: classified.munsell_code,
      soil_color: classified.soil_color,
      organic_matter: classified.organic_matter,
      degree_of_decomposition: classified.degree_of_decomposition,
      peat_type: classified.peat_type,
      analyzedAt: Date.now(),
      unidentified: classified.unidentified,
    };
  }

  async attach(userId: string, dto: AttachSoilAnalysisDto) {
    const now = Date.now();
    const result = this.toPersistedResult(dto.result, now);

    await this.projectsService.findOne(userId, dto.projectId);

    const data: Prisma.ProjectUpdateInput = {
      soilColor: result.soil_color,
      soilAnalysisResult: result as unknown as Prisma.InputJsonValue,
      updatedAt: new Date(now),
    };

    if (dto.sampleId !== undefined && dto.sampleId.trim() !== '') {
      data.sampleId = dto.sampleId.trim();
    }

    const updated = await this.prisma.project.update({
      where: { id: dto.projectId },
      data,
    });

    return toPublicProject(updated);
  }

  async createFromAnalysis(userId: string, dto: CreateSoilAnalysisProjectDto) {
    const owner = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!owner) {
      throw new NotFoundException('User not found');
    }

    const now = Date.now();
    const id = `proj_${now}_${userId.slice(0, 6)}`;
    const result = this.toPersistedResult(dto.result, now);

    const project = await this.prisma.project.create({
      data: {
        id,
        name: dto.name,
        description: 'Created from soil analysis',
        userId,
        createdAt: new Date(now),
        updatedAt: null,
        latitude: null,
        longitude: null,
        address: null,
        sampleId: dto.sampleId?.trim() || null,
        samplingDate: null,
        samplingDepth: null,
        soilTexture: null,
        soilColor: result.soil_color,
        soilMoisture: null,
        soilPh: null,
        soilOdor: null,
        sitePhotos: Prisma.DbNull,
        additionalNotes: '',
        clientName: null,
        siteDescription: null,
        waterContent: null,
        specificGravity: null,
        sieveAnalysisResult: Prisma.DbNull,
        soilAnalysisResult: result as unknown as Prisma.InputJsonValue,
        liquidLimit: null,
        plasticLimit: null,
        organicContent: null,
        fiberContent: null,
        isWaterContentCompleted: false,
        isSpecificGravityCompleted: false,
        isSieveAnalysisCompleted: false,
        isLiquidLimitCompleted: false,
        isPlasticLimitCompleted: false,
        isOrganicContentCompleted: false,
        isFiberContentCompleted: false,
        isProjectCompleted: false,
      },
    });

    return toPublicProject(project);
  }

  async getProjectAnalysis(userId: string, projectId: string) {
    const project = await this.projectsService.findOne(userId, projectId);
    return {
      id: project.id,
      name: project.name,
      sampleId: project.sampleId,
      soilColor: project.soilColor,
      soilAnalysisResult: project.soilAnalysisResult,
      updatedAt: project.updatedAt,
    };
  }

  private toPersistedResult(
    result: SoilAnalysisResultBodyDto,
    analyzedAt: number,
  ): PersistedSoilAnalysisResult {
    return {
      munsell_code: result.munsell_code,
      soil_color: result.soil_color,
      organic_matter: result.organic_matter,
      degree_of_decomposition: result.degree_of_decomposition,
      peat_type: result.peat_type,
      analyzedAt,
    };
  }
}
