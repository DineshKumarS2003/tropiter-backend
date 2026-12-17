import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ADMIN_EVENT_TYPES } from '../../common/constants/admin-dashboard.constants';

export class NotificationEventDto {
  @ApiProperty({ enum: ADMIN_EVENT_TYPES })
  @IsString()
  @IsIn([...ADMIN_EVENT_TYPES])
  eventType!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  action?: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  message!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @ApiPropertyOptional({ default: 'normal' })
  @IsOptional()
  @IsString()
  priority?: string;
}
