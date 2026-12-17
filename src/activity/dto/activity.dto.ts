import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { DEVICE_TYPES } from '../../common/constants/user.constants';

export class ActivityBodyDto {
  @ApiPropertyOptional({ enum: DEVICE_TYPES })
  @IsOptional()
  @IsString()
  @IsIn([...DEVICE_TYPES])
  deviceType?: string;
}
