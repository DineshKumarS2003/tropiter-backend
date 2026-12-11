import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { OTP_PURPOSES } from '../../common/constants/auth-otp.constants';
import { Match } from '../../common/decorators/match.decorator';

export class VerifyOtpDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'otp must be a 6-digit code' })
  otp!: string;

  @ApiProperty({
    enum: [OTP_PURPOSES.EMAIL_VERIFY, OTP_PURPOSES.PASSWORD_RESET],
    example: OTP_PURPOSES.EMAIL_VERIFY,
  })
  @IsIn([OTP_PURPOSES.EMAIL_VERIFY, OTP_PURPOSES.PASSWORD_RESET])
  purpose!: (typeof OTP_PURPOSES)[keyof typeof OTP_PURPOSES];

  @ApiPropertyOptional({
    example: 'Secret1',
    description: 'Required when purpose is password_reset',
  })
  @ValidateIf((o: VerifyOtpDto) => o.purpose === OTP_PURPOSES.PASSWORD_RESET)
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, {
    message:
      'newPassword must contain at least one uppercase letter and one digit',
  })
  newPassword?: string;

  @ApiPropertyOptional({
    example: 'Secret1',
    description: 'Required when purpose is password_reset',
  })
  @ValidateIf((o: VerifyOtpDto) => o.purpose === OTP_PURPOSES.PASSWORD_RESET)
  @IsString()
  @Match('newPassword', { message: 'confirmPassword must match newPassword' })
  confirmPassword?: string;
}
