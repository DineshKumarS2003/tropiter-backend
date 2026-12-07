export type PersistedSoilAnalysisResult = {
  munsell_code: string;
  soil_color: string;
  organic_matter: string;
  degree_of_decomposition: string;
  peat_type: string;
  analyzedAt: number;
};

export type SoilAnalysisAnalyzeResponse = PersistedSoilAnalysisResult & {
  hue: string;
  value: number;
  chroma: number;
  unidentified: boolean;
};
