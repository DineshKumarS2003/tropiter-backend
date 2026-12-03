import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { SoilAnalysisResultDto } from './soil-analysis-result.dto';

export class UpdateProjectDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 50 })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  name?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sampleId?: string;

  @ApiPropertyOptional({ description: 'Sampling date as epoch milliseconds' })
  @IsOptional()
  @IsNumber()
  samplingDate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  samplingDepth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  soilTexture?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  soilColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  soilMoisture?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 14, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsNumber()
  @Min(0)
  @Max(14)
  soilPh?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  soilOdor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  additionalNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  clientName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  siteDescription?: string;

  @ApiPropertyOptional({ type: [String], nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsArray()
  @IsString({ each: true })
  sitePhotos?: string[] | null;

  @ApiPropertyOptional({ type: SoilAnalysisResultDto, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @ValidateNested()
  @Type(() => SoilAnalysisResultDto)
  soilAnalysisResult?: SoilAnalysisResultDto | null;
}
