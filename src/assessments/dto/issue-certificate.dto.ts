import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class IssueCertificateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certificateUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  storagePath?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileName?: string;

  @ApiPropertyOptional({ example: 'excellence' })
  @IsOptional()
  @IsString()
  certificateType?: string;

  @ApiPropertyOptional({ example: 86.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  averageScore?: number;

  @ApiPropertyOptional({ example: ['Intro', 'Texture'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  modules?: string[];

  @ApiPropertyOptional({ example: 1730002000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  awardedAtMillis?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}
