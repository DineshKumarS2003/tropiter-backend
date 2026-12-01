import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { toPublicProject } from '../common/mappers/project.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';

const MIN_SAMPLING_DATE = Date.UTC(2020, 0, 1);

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateProjectDto) {
    this.assertSamplingDate(dto.samplingDate);

    const now = Date.now();
    const id = `proj_${now}_${userId.slice(0, 6)}`;

    const project = await this.prisma.project.create({
      data: {
        id,
        name: dto.name,
        description: dto.description ?? '',
        userId,
        createdAt: new Date(now),
        updatedAt: null,
        latitude: dto.latitude,
        longitude: dto.longitude,
        address: dto.address,
        sampleId: dto.sampleId,
        samplingDate: new Date(dto.samplingDate),
        samplingDepth: dto.samplingDepth,
        soilTexture: dto.soilTexture,
        soilColor: dto.soilColor,
        soilMoisture: dto.soilMoisture,
        soilPh: dto.soilPh ?? null,
        soilOdor: dto.soilOdor,
        sitePhotos: Prisma.DbNull,
        additionalNotes: dto.additionalNotes ?? '',
        clientName: dto.clientName,
        siteDescription: dto.siteDescription,
        waterContent: null,
        specificGravity: null,
        sieveAnalysisResult: Prisma.DbNull,
        soilAnalysisResult: Prisma.DbNull,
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

  private assertSamplingDate(samplingDateMs: number) {
    const now = Date.now();
    if (
      !Number.isFinite(samplingDateMs) ||
      samplingDateMs < MIN_SAMPLING_DATE ||
      samplingDateMs > now
    ) {
      throw new BadRequestException(
        'samplingDate must be an epoch ms between 2020-01-01 and today',
      );
    }
  }
}
