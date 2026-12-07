import type {
  DecompositionClass,
  OrganicMatterLevel,
  PeatType,
  SoilColor,
} from '../constants/soil-analysis.constants';

export type MunsellComponents = {
  hue: string;
  value: number;
  chroma: number;
  munsellCode: string;
};

export type SoilClassificationResult = {
  hue: string;
  value: number;
  chroma: number;
  munsell_code: string;
  soil_color: SoilColor;
  organic_matter: OrganicMatterLevel;
  degree_of_decomposition: DecompositionClass;
  peat_type: PeatType;
  unidentified: boolean;
};

export function classifySoilColor(
  hue: string,
  value: number,
  chroma: number,
): SoilColor {
  const normalizedHue = hue.trim().toUpperCase();
  if (value >= 0 && value <= 2) return 'Black';
  if (value >= 3 && value <= 4 && chroma <= 3) return 'Dark Brown';
  if (
    value >= 4 &&
    value <= 5 &&
    chroma >= 3 &&
    chroma <= 5 &&
    normalizedHue.includes('YR')
  ) {
    return 'Brown';
  }
  if (value >= 6 && value <= 8 && chroma <= 4) return 'Light Brown';
  if (normalizedHue.includes('YR') && chroma >= 5) return 'Yellowish Brown';
  return 'Unidentified';
}

export function classifyOrganicMatter(value: number): OrganicMatterLevel {
  if (value >= 0 && value <= 2) return 'High';
  if (value >= 3 && value <= 5) return 'Moderate';
  if (value >= 6 && value <= 8) return 'Low';
  return 'Unidentified';
}

export function classifyDecomposition(
  value: number,
  chroma: number,
): DecompositionClass {
  if (value >= 6 && value <= 8 && chroma <= 3) return 'H1-H3';
  if ((value >= 3 && value <= 5) || (chroma >= 4 && chroma <= 5)) {
    return 'H4-H6';
  }
  if ((value >= 0 && value <= 2) || chroma >= 6) return 'H7-H10';
  return 'Unidentified';
}

export function classifyPeatType(
  decompositionClass: DecompositionClass,
): PeatType {
  if (decompositionClass === 'H1-H3') return 'Fibric';
  if (decompositionClass === 'H4-H6') return 'Hemic';
  if (decompositionClass === 'H7-H10') return 'Sapric';
  return 'Unidentified';
}

function isUnidentifiedText(value: string): boolean {
  return value.trim().toLowerCase().includes('unidentified');
}

export function classifyFromMunsell(
  components: MunsellComponents,
): SoilClassificationResult {
  const hue = components.hue;
  const value = components.value;
  const chroma = components.chroma;
  const munsellCode = components.munsellCode;

  const unidentifiedFromModel =
    isUnidentifiedText(hue) || isUnidentifiedText(munsellCode);
  const inferredSoilColor = classifySoilColor(hue, value, chroma);
  const unidentified =
    unidentifiedFromModel ||
    inferredSoilColor.toLowerCase() === 'unidentified';

  if (unidentified) {
    return {
      hue,
      value,
      chroma,
      munsell_code: munsellCode,
      soil_color: 'Unidentified',
      organic_matter: 'Unidentified',
      degree_of_decomposition: 'Unidentified',
      peat_type: 'Unidentified',
      unidentified: true,
    };
  }

  const organicMatter = classifyOrganicMatter(value);
  const decompositionClass = classifyDecomposition(value, chroma);
  const peatType = classifyPeatType(decompositionClass);

  return {
    hue,
    value,
    chroma,
    munsell_code: munsellCode,
    soil_color: inferredSoilColor,
    organic_matter: organicMatter,
    degree_of_decomposition: decompositionClass,
    peat_type: peatType,
    unidentified: false,
  };
}
