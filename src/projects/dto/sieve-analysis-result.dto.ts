import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';
import { SieveEntryDto } from './sieve-entry.dto';

export class SieveAnalysisResultDto {
  @ApiProperty({ example: 'Well graded sand' })
  @IsString()
  soilClassification!: string;

  @ApiProperty({ example: 'string' })
  @IsString()
  gradingDescription!: string;

  @ApiProperty({ example: 12.5 })
  @IsNumber()
  totalPercentGravel!: number;

  @ApiProperty({ example: 70.0 })
  @IsNumber()
  totalPercentSand!: number;

  @ApiProperty({ example: 17.5 })
  @IsNumber()
  percentFines!: number;

  @ApiProperty({ example: 0.12 })
  @IsNumber()
  d10!: number;

  @ApiProperty({ example: 0.35 })
  @IsNumber()
  d30!: number;

  @ApiProperty({ example: 0.85 })
  @IsNumber()
  d60!: number;

  @ApiProperty({ example: 7.08 })
  @IsNumber()
  cu!: number;

  @ApiProperty({ example: 1.2 })
  @IsNumber()
  cc!: number;

  @ApiProperty({ type: [SieveEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SieveEntryDto)
  sieveData!: SieveEntryDto[];
}
