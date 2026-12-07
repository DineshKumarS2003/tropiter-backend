import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AI_TUTOR_MAX_MESSAGE_LENGTH } from '../../common/constants/ai-tutor.constants';

export class SendAiTutorMessageDto {
  @ApiProperty({
    example: 'Explain Mohr-Coulomb failure criterion',
    maxLength: AI_TUTOR_MAX_MESSAGE_LENGTH,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(AI_TUTOR_MAX_MESSAGE_LENGTH)
  message!: string;

  @ApiPropertyOptional({ example: 'u_1730000000000123' })
  @IsOptional()
  @IsString()
  clientMessageId?: string;
}
