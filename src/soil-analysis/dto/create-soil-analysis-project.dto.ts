import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { SoilAnalysisResultBodyDto } from './soil-analysis-result-body.dto';

export class CreateSoilAnalysisProjectDto {
  @ApiProperty({ example: 'Peat sample A', minLength: 3, maxLength: 50 })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  name!: string;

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
