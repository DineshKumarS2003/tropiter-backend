import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { BULK_ENROLL_MODES } from '../../../common/constants/admin-dashboard.constants';

export class BulkEnrollmentsDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  courseId!: string;

  @ApiProperty({ enum: BULK_ENROLL_MODES })
  @IsString()
  @IsIn([...BULK_ENROLL_MODES])
  mode!: string;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((dto: BulkEnrollmentsDto) => dto.mode !== 'add_to_all')
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  userIds?: string[];
}
