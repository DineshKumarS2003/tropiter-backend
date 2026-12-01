import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { DEVICE_TYPES, NATIONALITIES } from '../../common/constants/user.constants';
import { Match } from '../../common/decorators/match.decorator';

export class SignupDto {
  @ApiProperty({ example: 'Jane Doe', minLength: 2 })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty({ example: 'jane@example.com' })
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

  @ApiProperty({ example: 'Test123' })
  @IsString()
  @Match('password', { message: 'confirmPassword must match password' })
  confirmPassword!: string;

  @ApiProperty({
    enum: NATIONALITIES,
    default: 'Malaysian',
    example: 'Malaysian',
  })
  @IsIn(NATIONALITIES)
  nationality!: string;

  @ApiPropertyOptional({
    example: '0123456789',
    description: 'Required on Android; empty allowed on iOS',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({
    example: '900101015678',
    description: 'Required for Malaysian + Android; otherwise null/omit',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  identificationNumber?: string | null;

  @ApiProperty({ example: true, description: 'Must be true; not persisted' })
  @IsBoolean()
  @Equals(true, { message: 'acceptTerms must be true' })
  acceptTerms!: boolean;

  @ApiPropertyOptional({ enum: DEVICE_TYPES, example: 'android' })
  @IsOptional()
  @IsIn(DEVICE_TYPES)
  deviceType?: (typeof DEVICE_TYPES)[number];
}
