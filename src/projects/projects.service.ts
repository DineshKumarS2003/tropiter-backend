import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Project } from '../../generated/prisma/client';
import { CalculationTypeTitle } from '../common/constants/project.constants';
import { toPublicProject } from '../common/mappers/project.mapper';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { SaveCalculationDto } from './dto/save-calculation.dto';
import { SieveAnalysisResultDto } from './dto/sieve-analysis-result.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

const MIN_SAMPLING_DATE = Date.UTC(2020, 0, 1);

const SIEVE_RESULT_NUMBER_KEYS = [
  'totalPercentGravel',
  'totalPercentSand',
  'percentFines',
  'd10',
  'd30',
  'd60',
  'cu',
  'cc',
] as const;

const SIEVE_ENTRY_NUMBER_KEYS = [
  'sieveSize',
  'massRetained',
  'cumulativeMassRetained',
  'percentRetained',
  'cumulativePercentRetained',
  'percentPassing',
] as const;

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateProjectDto) {
    this.assertSamplingDate(dto.samplingDate);

    const owner = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
    });
    if (!owner) {
      throw new NotFoundException('User not found');
    }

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

  async findAll(userId: string) {
    const projects = await this.prisma.project.findMany({
      where: { userId, ...notDeletedWhere },
      orderBy: { createdAt: 'desc' },
    });
    return projects.map(toPublicProject);
  }

  async getStats(userId: string) {
    const projects = await this.prisma.project.findMany({
      where: { userId, ...notDeletedWhere },
      select: {
        isProjectCompleted: true,
        isWaterContentCompleted: true,
        isSpecificGravityCompleted: true,
        isSieveAnalysisCompleted: true,
        isLiquidLimitCompleted: true,
        isPlasticLimitCompleted: true,
        isOrganicContentCompleted: true,
        isFiberContentCompleted: true,
      },
    });

    let completed = 0;
    let inProgress = 0;

    for (const project of projects) {
      if (project.isProjectCompleted) {
        completed += 1;
        continue;
      }

      const started =
        project.isWaterContentCompleted ||
        project.isSpecificGravityCompleted ||
        project.isSieveAnalysisCompleted ||
        project.isLiquidLimitCompleted ||
        project.isPlasticLimitCompleted ||
        project.isOrganicContentCompleted ||
        project.isFiberContentCompleted;

      if (started) {
        inProgress += 1;
      }
    }

    const total = projects.length;
    return {
      total,
      completed,
      inProgress,
      notStarted: total - completed - inProgress,
    };
  }

  async findOne(userId: string, id: string) {
    const project = await this.findOwnedProject(id, userId);
    return toPublicProject(project);
  }

  async update(userId: string, id: string, dto: UpdateProjectDto) {
    await this.findOwnedProject(id, userId);

    if (dto.samplingDate !== undefined) {
      this.assertSamplingDate(dto.samplingDate);
    }

    const data: Prisma.ProjectUpdateInput = {
      updatedAt: new Date(),
    };

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.latitude !== undefined) data.latitude = dto.latitude;
    if (dto.longitude !== undefined) data.longitude = dto.longitude;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.sampleId !== undefined) data.sampleId = dto.sampleId;
    if (dto.samplingDate !== undefined) {
      data.samplingDate = new Date(dto.samplingDate);
    }
    if (dto.samplingDepth !== undefined) data.samplingDepth = dto.samplingDepth;
    if (dto.soilTexture !== undefined) data.soilTexture = dto.soilTexture;
    if (dto.soilColor !== undefined) data.soilColor = dto.soilColor;
    if (dto.soilMoisture !== undefined) data.soilMoisture = dto.soilMoisture;
    if (dto.soilPh !== undefined) data.soilPh = dto.soilPh;
    if (dto.soilOdor !== undefined) data.soilOdor = dto.soilOdor;
    if (dto.additionalNotes !== undefined) {
      data.additionalNotes = dto.additionalNotes;
    }
    if (dto.clientName !== undefined) data.clientName = dto.clientName;
    if (dto.siteDescription !== undefined) {
      data.siteDescription = dto.siteDescription;
    }
    if (dto.sitePhotos !== undefined) {
      data.sitePhotos =
        dto.sitePhotos === null
          ? Prisma.DbNull
          : (dto.sitePhotos as Prisma.InputJsonValue);
    }
    if (dto.soilAnalysisResult !== undefined) {
      data.soilAnalysisResult =
        dto.soilAnalysisResult === null
          ? Prisma.DbNull
          : (dto.soilAnalysisResult as unknown as Prisma.InputJsonValue);
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data,
    });

    return toPublicProject(updated);
  }

  async saveCalculation(userId: string, id: string, dto: SaveCalculationDto) {
    const project = await this.findOwnedProject(id, userId);
    const { data, completedFlag } = this.buildCalculationUpdate(
      dto.type,
      dto.result,
    );

    const nextFlags = {
      isWaterContentCompleted: project.isWaterContentCompleted,
      isSpecificGravityCompleted: project.isSpecificGravityCompleted,
      isSieveAnalysisCompleted: project.isSieveAnalysisCompleted,
      isLiquidLimitCompleted: project.isLiquidLimitCompleted,
      isPlasticLimitCompleted: project.isPlasticLimitCompleted,
      isOrganicContentCompleted: project.isOrganicContentCompleted,
      isFiberContentCompleted: project.isFiberContentCompleted,
      [completedFlag]: true,
    };

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        ...data,
        ...nextFlags,
        isProjectCompleted: Object.values(nextFlags).every(Boolean),
        updatedAt: new Date(),
      },
    });

    return toPublicProject(updated);
  }

  async remove(userId: string, id: string) {
    await this.findOwnedProject(id, userId);
    await this.prisma.project.update({
      where: { id },
      data: softDeleteData(),
    });
  }

  async removeAll(userId: string) {
    const result = await this.prisma.project.updateMany({
      where: { userId, ...notDeletedWhere },
      data: softDeleteData(),
    });
    return { deleted: result.count };
  }

  private async findOwnedProject(id: string, userId: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.userId !== userId) {
      throw new ForbiddenException('You do not own this project');
    }
    return project;
  }

  private buildCalculationUpdate(
    type: CalculationTypeTitle,
    result: SaveCalculationDto['result'],
  ): {
    data: Prisma.ProjectUpdateInput;
    completedFlag:
      | 'isWaterContentCompleted'
      | 'isSpecificGravityCompleted'
      | 'isSieveAnalysisCompleted'
      | 'isLiquidLimitCompleted'
      | 'isPlasticLimitCompleted'
      | 'isOrganicContentCompleted'
      | 'isFiberContentCompleted';
  } {
    if (type === 'Sieve Analysis') {
      const sieveResult = this.assertSieveAnalysisResult(result);
      return {
        data: {
          sieveAnalysisResult: sieveResult as unknown as Prisma.InputJsonValue,
        },
        completedFlag: 'isSieveAnalysisCompleted',
      };
    }

    if (typeof result !== 'number' || !Number.isFinite(result)) {
      throw new BadRequestException(
        `result must be a number for calculation type "${type}"`,
      );
    }

    switch (type) {
      case 'Water Content':
        return {
          data: { waterContent: result },
          completedFlag: 'isWaterContentCompleted',
        };
      case 'Specific Gravity':
        return {
          data: { specificGravity: result },
          completedFlag: 'isSpecificGravityCompleted',
        };
      case 'Liquid Limit':
        return {
          data: { liquidLimit: result },
          completedFlag: 'isLiquidLimitCompleted',
        };
      case 'Plastic Limit':
        return {
          data: { plasticLimit: result },
          completedFlag: 'isPlasticLimitCompleted',
        };
      case 'Organic Content':
        return {
          data: { organicContent: result },
          completedFlag: 'isOrganicContentCompleted',
        };
      case 'Fiber Content':
        return {
          data: { fiberContent: result },
          completedFlag: 'isFiberContentCompleted',
        };
      default:
        throw new BadRequestException(`Invalid calculation type "${type}"`);
    }
  }

  private assertSieveAnalysisResult(
    result: SaveCalculationDto['result'],
  ): SieveAnalysisResultDto {
    if (result === null || typeof result !== 'object' || Array.isArray(result)) {
      throw new BadRequestException(
        'result must be a sieve analysis object for calculation type "Sieve Analysis"',
      );
    }

    const value = result as unknown as Record<string, unknown>;

    if (typeof value.soilClassification !== 'string') {
      throw new BadRequestException(
        'sieveAnalysisResult.soilClassification must be a string',
      );
    }
    if (typeof value.gradingDescription !== 'string') {
      throw new BadRequestException(
        'sieveAnalysisResult.gradingDescription must be a string',
      );
    }

    for (const key of SIEVE_RESULT_NUMBER_KEYS) {
      if (typeof value[key] !== 'number' || !Number.isFinite(value[key])) {
        throw new BadRequestException(
          `sieveAnalysisResult.${key} must be a number`,
        );
      }
    }

    if (!Array.isArray(value.sieveData)) {
      throw new BadRequestException(
        'sieveAnalysisResult.sieveData must be an array',
      );
    }

    for (const [index, entry] of value.sieveData.entries()) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new BadRequestException(
          `sieveAnalysisResult.sieveData[${index}] must be an object`,
        );
      }

      const row = entry as Record<string, unknown>;
      if (typeof row.label !== 'string') {
        throw new BadRequestException(
          `sieveAnalysisResult.sieveData[${index}].label must be a string`,
        );
      }

      for (const key of SIEVE_ENTRY_NUMBER_KEYS) {
        if (typeof row[key] !== 'number' || !Number.isFinite(row[key])) {
          throw new BadRequestException(
            `sieveAnalysisResult.sieveData[${index}].${key} must be a number`,
          );
        }
      }
    }

    return result as SieveAnalysisResultDto;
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
