import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  USER_ENROLLED_FILTERS,
} from '../../common/constants/admin-dashboard.constants';

export class ListAdminUsersQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: USER_ENROLLED_FILTERS, default: 'all' })
  @IsOptional()
  @IsString()
  @IsIn([...USER_ENROLLED_FILTERS])
  enrolled?: string = 'all';

  @ApiPropertyOptional({
    description: 'Filter by role. Default: user (students only). Use "all" for every role.',
  })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: DEFAULT_PAGE_SIZE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  pageSize?: number = DEFAULT_PAGE_SIZE;
}
