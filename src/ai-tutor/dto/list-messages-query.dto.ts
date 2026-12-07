import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { AI_TUTOR_DEFAULT_MESSAGE_LIMIT } from '../../common/constants/ai-tutor.constants';

export class ListAiTutorMessagesQueryDto {
  @ApiPropertyOptional({ default: AI_TUTOR_DEFAULT_MESSAGE_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number = AI_TUTOR_DEFAULT_MESSAGE_LIMIT;

  @ApiPropertyOptional({
    description: 'Return messages created before this epoch ms cursor',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  before?: number;
}
