import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { SoilAnalysisResultBodyDto } from './soil-analysis-result-body.dto';

export class AttachSoilAnalysisDto {
  @ApiProperty({ example: 'proj_1730000000000_abc123' })
  @IsString()
  @MinLength(1)
  projectId!: string;

  @ApiPropertyOptional({ example: 'SP-001' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  sampleId?: string;

  @ApiProperty({ type: SoilAnalysisResultBodyDto })
  @ValidateNested()
  @Type(() => SoilAnalysisResultBodyDto)
  result!: SoilAnalysisResultBodyDto;
}
