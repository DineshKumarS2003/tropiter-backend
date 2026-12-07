export const SOIL_COLORS = [
  'Black',
  'Dark Brown',
  'Brown',
  'Light Brown',
  'Yellowish Brown',
  'Unidentified',
] as const;

export type SoilColor = (typeof SOIL_COLORS)[number];

export const ORGANIC_MATTER_LEVELS = [
  'High',
  'Moderate',
  'Low',
  'Unidentified',
] as const;

export type OrganicMatterLevel = (typeof ORGANIC_MATTER_LEVELS)[number];

export const DECOMPOSITION_CLASSES = [
  'H1-H3',
  'H4-H6',
  'H7-H10',
  'Unidentified',
] as const;

export type DecompositionClass = (typeof DECOMPOSITION_CLASSES)[number];

export const PEAT_TYPES = [
  'Fibric',
  'Hemic',
  'Sapric',
  'Unidentified',
] as const;

export type PeatType = (typeof PEAT_TYPES)[number];

export const SOIL_ANALYSIS_MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const SOIL_ANALYSIS_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const DEFAULT_SOIL_ANALYSIS_MODEL = 'gemini-2.5-flash';
