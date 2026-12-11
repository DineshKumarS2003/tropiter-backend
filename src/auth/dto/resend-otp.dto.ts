import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn } from 'class-validator';
import { OTP_PURPOSES } from '../../common/constants/auth-otp.constants';

export class ResendOtpDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    enum: [OTP_PURPOSES.EMAIL_VERIFY, OTP_PURPOSES.PASSWORD_RESET],
    example: OTP_PURPOSES.EMAIL_VERIFY,
  })
  @IsIn([OTP_PURPOSES.EMAIL_VERIFY, OTP_PURPOSES.PASSWORD_RESET])
  purpose!: (typeof OTP_PURPOSES)[keyof typeof OTP_PURPOSES];
}
