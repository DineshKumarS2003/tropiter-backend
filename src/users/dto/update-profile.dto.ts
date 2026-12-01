import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';
import {
  DEVICE_TYPES,
  EXPERIENCE_LEVELS,
  NATIONALITIES,
} from '../../common/constants/user.constants';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  institution?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  programme?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiPropertyOptional({
    enum: [...EXPERIENCE_LEVELS, ''],
    description: 'Experience level enum, or empty string',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v !== undefined)
  @IsIn(EXPERIENCE_LEVELS)
  experienceLevel?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  areasOfInterest?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  professionalMembership?: string;

  @ApiPropertyOptional({ enum: NATIONALITIES })
  @IsOptional()
  @IsIn(NATIONALITIES)
  nationality?: string;

  @ApiPropertyOptional({
    enum: NATIONALITIES,
    description: 'Synced with nationality when nationality is sent',
  })
  @IsOptional()
  @IsIn(NATIONALITIES)
  country?: string;

  @ApiPropertyOptional({
    description: 'Required on Android; empty allowed on iOS',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  identificationNumber?: string | null;

  @ApiPropertyOptional({ enum: DEVICE_TYPES })
  @IsOptional()
  @IsIn(DEVICE_TYPES)
  deviceType?: (typeof DEVICE_TYPES)[number];
}
