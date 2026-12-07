import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import {
  DECOMPOSITION_CLASSES,
  ORGANIC_MATTER_LEVELS,
  PEAT_TYPES,
  SOIL_COLORS,
} from '../../common/constants/soil-analysis.constants';

export class SoilAnalysisResultBodyDto {
  @ApiProperty({ example: '10YR 3/2' })
  @IsString()
  munsell_code!: string;

  @ApiProperty({ enum: SOIL_COLORS, example: 'Dark Brown' })
  @IsString()
  @IsIn([...SOIL_COLORS])
  soil_color!: string;

  @ApiProperty({ enum: ORGANIC_MATTER_LEVELS, example: 'High' })
  @IsString()
  @IsIn([...ORGANIC_MATTER_LEVELS])
  organic_matter!: string;

  @ApiProperty({ enum: DECOMPOSITION_CLASSES, example: 'H4-H6' })
  @IsString()
  @IsIn([...DECOMPOSITION_CLASSES])
  degree_of_decomposition!: string;

  @ApiProperty({ enum: PEAT_TYPES, example: 'Hemic' })
  @IsString()
  @IsIn([...PEAT_TYPES])
  peat_type!: string;

  @ApiPropertyOptional({
    example: 1730000000000,
    description: 'Optional client timestamp; server may overwrite',
  })
  @IsOptional()
  @IsNumber()
  analyzedAt?: number;
}
