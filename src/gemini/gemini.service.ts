import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AI_TUTOR_DEFAULT_MODEL,
  AI_TUTOR_SYSTEM_PROMPT,
} from '../common/constants/ai-tutor.constants';
import { DEFAULT_SOIL_ANALYSIS_MODEL } from '../common/constants/soil-analysis.constants';

type GeminiGenerateResult = {
  text: string;
  model: string;
};

type MunsellVisionResult = {
  hue: string;
  value: number;
  chroma: number;
  munsell_code: string;
};

@Injectable()
export class GeminiService {
  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.getApiKey());
  }

  getSoilAnalysisModel(): string {
    return (
      this.config.get<string>('SOIL_ANALYSIS_MODEL')?.trim() ||
      DEFAULT_SOIL_ANALYSIS_MODEL
    );
  }

  getAiTutorModel(): string {
    return (
      this.config.get<string>('AI_TUTOR_MODEL')?.trim() ||
      AI_TUTOR_DEFAULT_MODEL
    );
  }

  getAiTutorSystemPrompt(): string {
    return (
      this.config.get<string>('AI_TUTOR_SYSTEM_PROMPT')?.trim() ||
      AI_TUTOR_SYSTEM_PROMPT
    );
  }

  isSoilAnalysisEnabled(): boolean {
    const flag = this.config.get<string>('SOIL_ANALYSIS_ENABLED');
    if (flag === undefined || flag === null || flag === '') return true;
    return flag.toLowerCase() !== 'false';
  }

  isAiTutorEnabled(): boolean {
    const flag = this.config.get<string>('AI_TUTOR_ENABLED');
    if (flag === undefined || flag === null || flag === '') return true;
    return flag.toLowerCase() !== 'false';
  }

  async detectMunsellFromImage(
    imageBytes: Buffer,
    mimeType: string,
  ): Promise<MunsellVisionResult> {
    this.assertFeatureReady(this.isSoilAnalysisEnabled());

    const prompt = `Analyze this soil image and determine the closest Munsell Soil Color.

Then determine whether the soil qualifies as peat soil based on Munsell color characteristics.

Peat classification must follow BOTH conditions:

1) The detected Munsell code must resemble typical peat colors (brown to very dark brown/black tones such as 10YR, 7.5YR, 5YR, or neutral).
2) Classification must follow the Value-Chroma rule:

- If value >= 4 AND chroma >= 3 → Fibric
- If value is between 3 and 4 AND chroma between 2 and 3 → Hemic
- If value <= 2 AND chroma <= 2 → Sapric

If the detected color does NOT satisfy these rules or does NOT resemble peat soil colors:
→ peat_type must be "unidentified"

Return ONLY JSON with this exact schema:
{
  "hue": "string",
  "value": number,
  "chroma": number,
  "munsell_code": "string",
  "peat_type": "string"
}

Rules:
- value must be integer between 0 and 10
- chroma must be integer between 0 and 8
- munsell_code format example: 10YR 5/6
- peat_type must be one of:
  ["Fibric", "Hemic", "Sapric", "unidentified"]
- if soil color cannot be identified confidently, set munsell_code to "Unidentified"
- if soil color is unidentified, peat_type must be "unidentified"
- Do NOT classify peat type unless BOTH peat color AND value-chroma rules match
- If uncertain, return "unidentified"
- Do not include markdown or explanation`;

    const model = this.getSoilAnalysisModel();
    const text = await this.generateContent({
      model,
      temperature: 0.1,
      responseMimeType: 'application/json',
      parts: [
        { text: prompt },
        {
          inline_data: {
            mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: imageBytes.toString('base64'),
          },
        },
      ],
    });

    const parsed = this.parseJsonObject(text);
    return {
      hue: String(parsed.hue ?? '').trim(),
      value: this.toInt(parsed.value),
      chroma: this.toInt(parsed.chroma),
      munsell_code: String(parsed.munsell_code ?? '').trim(),
    };
  }

  async generateTutorReply(
    userMessage: string,
    studentName: string,
  ): Promise<GeminiGenerateResult> {
    this.assertFeatureReady(this.isAiTutorEnabled());

    const model = this.getAiTutorModel();
    const systemInstruction = this.getAiTutorSystemPrompt();
    const prompt = `${systemInstruction}

User question:
${userMessage}

Student name:
${studentName}

Address the student by name naturally when helpful.`;

    const text = await this.generateContent({
      model,
      parts: [{ text: prompt }],
    });

    return { text, model };
  }

  private assertFeatureReady(enabled: boolean) {
    if (!enabled || !this.isConfigured()) {
      throw new ServiceUnavailableException({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'FEATURE_DISABLED',
        message: 'AI feature is disabled or Gemini API key is not configured',
      });
    }
  }

  private getApiKey(): string {
    return this.config.get<string>('GEMINI_API_KEY')?.trim() ?? '';
  }

  private async generateContent(options: {
    model: string;
    parts: Array<Record<string, unknown>>;
    temperature?: number;
    responseMimeType?: string;
  }): Promise<string> {
    const apiKey = this.getApiKey();
    const uri = `https://generativelanguage.googleapis.com/v1beta/models/${options.model}:generateContent?key=${apiKey}`;

    const body: Record<string, unknown> = {
      contents: [{ parts: options.parts }],
    };

    if (
      options.temperature !== undefined ||
      options.responseMimeType !== undefined
    ) {
      body.generationConfig = {
        ...(options.temperature !== undefined
          ? { temperature: options.temperature }
          : {}),
        ...(options.responseMimeType
          ? { responseMimeType: options.responseMimeType }
          : {}),
      };
    }

    let response: Response;
    try {
      response = await fetch(uri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini request failed',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }

    if (!response.ok) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini request failed',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text =
      payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    if (!text) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }

    return text;
  }

  private parseJsonObject(raw: string): Record<string, unknown> {
    const cleaned = this.stripCodeFence(raw);
    try {
      return JSON.parse(cleaned) as Record<string, unknown>;
    } catch {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned invalid JSON',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  private stripCodeFence(value: string): string {
    let text = value.trim();
    if (text.startsWith('```')) {
      text = text.replace(/^```[a-zA-Z]*\s*/, '');
      text = text.replace(/\s*```$/, '');
    }
    return text.trim();
  }

  private toInt(value: unknown): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return Math.round(value);
    }
    return Number.parseInt(String(value ?? ''), 10) || 0;
  }
}
