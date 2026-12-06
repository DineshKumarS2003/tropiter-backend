import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsString } from 'class-validator';

export class ReorderQuestionsDto {
  @ApiProperty({ example: ['question00003', 'question00001', 'question00002'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  orderedQuestionIds!: string[];
}
