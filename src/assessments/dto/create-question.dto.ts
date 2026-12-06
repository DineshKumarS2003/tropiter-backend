import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class QuestionOptionDto {
  @ApiPropertyOptional({ example: 'option1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'Clay' })
  @IsString()
  @MinLength(1)
  text!: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isCorrect?: boolean;
}

export class QuestionPairDto {
  @ApiPropertyOptional({ example: 'pair1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'Sand' })
  @IsString()
  @MinLength(1)
  left!: string;

  @ApiProperty({ example: 'Coarsest particles' })
  @IsString()
  @MinLength(1)
  right!: string;
}

export class QuestionBlankDto {
  @ApiPropertyOptional({ example: 'blank1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: ['photosynthesis'] })
  @IsArray()
  @IsString({ each: true })
  acceptedAnswers!: string[];
}

export class CreateQuestionDto {
  @ApiProperty({ example: 'Which soil texture has the smallest particle size?' })
  @IsString()
  @MinLength(1)
  questionText!: string;

  @ApiPropertyOptional({ example: 'multiple_choice' })
  @IsOptional()
  @IsString()
  questionType?: string;

  @ApiPropertyOptional({ type: [QuestionOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @ApiPropertyOptional({ type: [QuestionPairDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionPairDto)
  pairs?: QuestionPairDto[];

  @ApiPropertyOptional({ type: [QuestionBlankDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionBlankDto)
  blanks?: QuestionBlankDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imagePath?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  correctAnswer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  explanation?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  points?: number;

  @ApiPropertyOptional({ example: 'medium' })
  @IsOptional()
  @IsString()
  difficulty?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ example: 'question00001' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  id?: string;
}
