import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';

export class UpdateEnrollmentsDto {
  @ApiPropertyOptional({
    type: [String],
    example: ['course_soil_101', 'course_peat_201'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  courseIds?: string[];

  @ApiPropertyOptional({ type: [String], example: ['course_soil_101'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  add?: string[];

  @ApiPropertyOptional({ type: [String], example: ['course_old'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  remove?: string[];
}
