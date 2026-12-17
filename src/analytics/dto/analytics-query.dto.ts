import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { DEFAULT_WAU_TREND_WEEKS } from '../../common/constants/admin-dashboard.constants';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class DauQueryDto {
  @ApiPropertyOptional({ description: 'yyyy-MM-dd (UTC)' })
  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN)
  date?: string;
}

export class DauTrendQueryDto {
  @ApiProperty({ description: 'yyyy-MM-dd (UTC)' })
  @IsString()
  @Matches(DATE_PATTERN)
  start!: string;

  @ApiProperty({ description: 'yyyy-MM-dd (UTC)' })
  @IsString()
  @Matches(DATE_PATTERN)
  end!: string;
}

export class WauQueryDto {
  @ApiPropertyOptional({ description: 'yyyy-MM-dd (UTC)' })
  @IsOptional()
  @IsString()
  @Matches(DATE_PATTERN)
  endDate?: string;
}

export class WauTrendQueryDto {
  @ApiPropertyOptional({ default: DEFAULT_WAU_TREND_WEEKS })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(52)
  weeks?: number = DEFAULT_WAU_TREND_WEEKS;
}
