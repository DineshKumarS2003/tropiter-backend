import { Project } from '../../../generated/prisma/client';
import { toEpochMs } from '../utils/user-validation.util';

/** Flutter-compatible project JSON (camelCase, epoch ms timestamps). */
export type PublicProject = {
  id: string;
  name: string;
  description: string;
  userId: string;
  createdAt: number;
  updatedAt: number | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  sampleId: string | null;
  samplingDate: number | null;
  samplingDepth: string | null;
  soilTexture: string | null;
  soilColor: string | null;
  soilMoisture: string | null;
  soilPh: number | null;
  soilOdor: string | null;
  sitePhotos: string[] | null;
  additionalNotes: string | null;
  clientName: string | null;
  siteDescription: string | null;
  waterContent: number | null;
  specificGravity: number | null;
  sieveAnalysisResult: unknown | null;
  soilAnalysisResult: unknown | null;
  liquidLimit: number | null;
  plasticLimit: number | null;
  organicContent: number | null;
  fiberContent: number | null;
  isWaterContentCompleted: boolean;
  isSpecificGravityCompleted: boolean;
  isSieveAnalysisCompleted: boolean;
  isLiquidLimitCompleted: boolean;
  isPlasticLimitCompleted: boolean;
  isOrganicContentCompleted: boolean;
  isFiberContentCompleted: boolean;
  isProjectCompleted: boolean;
};

export function toPublicProject(project: Project): PublicProject {
  const sitePhotos = project.sitePhotos;
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    userId: project.userId,
    createdAt: toEpochMs(project.createdAt)!,
    updatedAt: toEpochMs(project.updatedAt),
    latitude: project.latitude,
    longitude: project.longitude,
    address: project.address,
    sampleId: project.sampleId,
    samplingDate: toEpochMs(project.samplingDate),
    samplingDepth: project.samplingDepth,
    soilTexture: project.soilTexture,
    soilColor: project.soilColor,
    soilMoisture: project.soilMoisture,
    soilPh: project.soilPh,
    soilOdor: project.soilOdor,
    sitePhotos: Array.isArray(sitePhotos)
      ? (sitePhotos as string[])
      : sitePhotos === null || sitePhotos === undefined
        ? null
        : null,
    additionalNotes: project.additionalNotes,
    clientName: project.clientName,
    siteDescription: project.siteDescription,
    waterContent: project.waterContent,
    specificGravity: project.specificGravity,
    sieveAnalysisResult: project.sieveAnalysisResult ?? null,
    soilAnalysisResult: project.soilAnalysisResult ?? null,
    liquidLimit: project.liquidLimit,
    plasticLimit: project.plasticLimit,
    organicContent: project.organicContent,
    fiberContent: project.fiberContent,
    isWaterContentCompleted: project.isWaterContentCompleted,
    isSpecificGravityCompleted: project.isSpecificGravityCompleted,
    isSieveAnalysisCompleted: project.isSieveAnalysisCompleted,
    isLiquidLimitCompleted: project.isLiquidLimitCompleted,
    isPlasticLimitCompleted: project.isPlasticLimitCompleted,
    isOrganicContentCompleted: project.isOrganicContentCompleted,
    isFiberContentCompleted: project.isFiberContentCompleted,
    isProjectCompleted: project.isProjectCompleted,
  };
}
