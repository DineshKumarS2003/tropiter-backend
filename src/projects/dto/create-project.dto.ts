import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'Site A Peat Study', minLength: 3, maxLength: 50 })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  name!: string;

  @ApiProperty({ example: 'SP-001', minLength: 2 })
  @IsString()
  @MinLength(2)
  sampleId!: string;

  @ApiProperty({
    example: 1729900000000,
    description: 'Sampling date as epoch milliseconds',
  })
  @IsNumber()
  samplingDate!: number;

  @ApiProperty({ example: '0.5-1.0 m' })
  @IsString()
  @MinLength(1)
  samplingDepth!: string;

  @ApiProperty({ example: 3.139 })
  @IsNumber()
  latitude!: number;

  @ApiProperty({ example: 101.6869 })
  @IsNumber()
  longitude!: number;

  @ApiProperty({ example: 'Kuala Lumpur, Malaysia' })
  @IsString()
  @MinLength(1)
  address!: string;

  @ApiPropertyOptional({ maxLength: 200, example: 'Optional notes' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({ example: 'ACME Corp' })
  @IsOptional()
  @IsString()
  clientName?: string;

  @ApiPropertyOptional({ example: 'Sandy clay loam' })
  @IsOptional()
  @IsString()
  soilTexture?: string;

  @ApiPropertyOptional({ example: 'Brown' })
  @IsOptional()
  @IsString()
  soilColor?: string;

  @ApiPropertyOptional({ example: 'Moist' })
  @IsOptional()
  @IsString()
  soilMoisture?: string;

  @ApiPropertyOptional({ example: 5.5, minimum: 0, maximum: 14, nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(14)
  soilPh?: number | null;

  @ApiPropertyOptional({ example: 'Earthy' })
  @IsOptional()
  @IsString()
  soilOdor?: string;

  @ApiPropertyOptional({ example: 'Wetland margin' })
  @IsOptional()
  @IsString()
  siteDescription?: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  additionalNotes?: string;
}
