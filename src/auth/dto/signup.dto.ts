import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../../generated/prisma/client';

export class SignupDto {
  @ApiProperty({ example: 'user@test.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'Test123',
    description: 'Min 6 chars, at least one uppercase letter and one digit',
  })
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'password must contain at least one uppercase letter and one digit',
  })
  password!: string;

  @ApiProperty({ example: 'Tropiter' })
  @IsString()
  @MinLength(1)
  fullName!: string;

  @ApiPropertyOptional({ example: '035484548' })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({ example: 'Malaysian' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ example: 'Malaysian' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: '121212121212' })
  @IsOptional()
  @IsString()
  identificationNumber?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    default: UserRole.user,
    description: 'Defaults to user if omitted',
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  experienceLevel?: string;

  @ApiPropertyOptional({ type: [String], example: ['Soil Engineering'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  areasOfInterest?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  professionalMembership?: string;

  @ApiPropertyOptional({ example: 'android' })
  @IsOptional()
  @IsString()
  deviceType?: string;

  @ApiPropertyOptional({ type: [String], example: ['000001', '000002'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  courseIds?: string[];

  @ApiPropertyOptional({ description: 'Firebase Auth UID for migration' })
  @IsOptional()
  @IsString()
  firebaseId?: string;
}
