import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateMaterialDto {
  @ApiPropertyOptional({ example: 'Chapter1-Notes.pdf' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @ApiPropertyOptional({
    example: 'course_materials/course_soil_101/ch_intro_soil/Chapter1-Notes.pdf',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  path?: string;

  @ApiPropertyOptional({
    example:
      'https://firebasestorage.googleapis.com/v0/b/YOUR_BUCKET/o/course_materials%2F...',
  })
  @IsOptional()
  @IsString()
  @ValidateIf((_, value) => value !== undefined && value !== '')
  @IsUrl({ require_tld: false })
  url?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ example: 'application/pdf' })
  @IsOptional()
  @IsString()
  contentType?: string;

  @ApiPropertyOptional({ example: 245760 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sizeBytes?: number;

  @ApiPropertyOptional({ example: 'pdf' })
  @IsOptional()
  @IsString()
  extension?: string;
}
