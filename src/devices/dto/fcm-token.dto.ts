import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';
import { FCM_PLATFORMS } from '../../common/constants/admin-dashboard.constants';

export class RegisterFcmTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  token!: string;

  @ApiProperty({ enum: FCM_PLATFORMS })
  @IsString()
  @IsIn([...FCM_PLATFORMS])
  platform!: string;
}

export class UnregisterFcmTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  token!: string;
}
