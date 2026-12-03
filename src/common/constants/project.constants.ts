export const CALCULATION_TYPE_TITLES = [
  'Water Content',
  'Specific Gravity',
  'Sieve Analysis',
  'Liquid Limit',
  'Plastic Limit',
  'Organic Content',
  'Fiber Content',
] as const;

export type CalculationTypeTitle = (typeof CALCULATION_TYPE_TITLES)[number];
