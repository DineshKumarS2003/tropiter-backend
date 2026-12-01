export const NATIONALITIES = [
  'Malaysian',
  'Singaporean',
  'Indonesian',
  'Thai',
  'Vietnamese',
  'Filipino',
  'Cambodian',
  'Laotian',
  'Bruneian',
  'Myanmar',
  'Other',
] as const;

export type Nationality = (typeof NATIONALITIES)[number];

export const EXPERIENCE_LEVELS = [
  'Student',
  'Entry Level',
  'Mid Level',
  'Senior Level',
  'Expert',
  'Academic / Researcher',
  'Other',
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const DEVICE_TYPES = ['android', 'ios', 'web', 'unknown'] as const;

export type DeviceType = (typeof DEVICE_TYPES)[number];

export const ISO_TO_NATIONALITY: Record<string, Nationality> = {
  MY: 'Malaysian',
  SG: 'Singaporean',
  ID: 'Indonesian',
  TH: 'Thai',
  VN: 'Vietnamese',
  PH: 'Filipino',
  KH: 'Cambodian',
  LA: 'Laotian',
  BN: 'Bruneian',
  MM: 'Myanmar',
};
