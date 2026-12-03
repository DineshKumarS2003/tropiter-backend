import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreateChapterDto } from './chapter.dto';

export class CreateCourseDto {
  @ApiProperty({ example: 'Soil Science Fundamentals' })
  @IsString()
  @MinLength(1)
  title!: string;

  @ApiPropertyOptional({ example: 'course_soil_101' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  id?: string;

  @ApiPropertyOptional({ example: 'Core soil science modules' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example:
      'https://firebasestorage.googleapis.com/v0/b/.../o/course_logos%2F...',
  })
  @IsOptional()
  @IsString()
  @ValidateIf((_, value) => value !== undefined && value !== '')
  @IsUrl({ require_tld: false })
  logoUrl?: string;

  @ApiPropertyOptional({
    example: 'course_logos/course_soil_101/1730000000000-soil.png',
  })
  @IsOptional()
  @IsString()
  logoPath?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ type: [CreateChapterDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateChapterDto)
  chapters?: CreateChapterDto[];
}
