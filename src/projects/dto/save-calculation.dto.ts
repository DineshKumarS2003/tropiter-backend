import { ApiProperty } from '@nestjs/swagger';
import { Allow, IsIn } from 'class-validator';
import {
  CALCULATION_TYPE_TITLES,
  type CalculationTypeTitle,
} from '../../common/constants/project.constants';
import { SieveAnalysisResultDto } from './sieve-analysis-result.dto';

export class SaveCalculationDto {
  @ApiProperty({
    enum: CALCULATION_TYPE_TITLES,
    example: 'Water Content',
  })
  @IsIn(CALCULATION_TYPE_TITLES)
  type!: CalculationTypeTitle;

  @ApiProperty({
    oneOf: [
      { type: 'number', example: 24.56 },
      { $ref: '#/components/schemas/SieveAnalysisResultDto' },
    ],
  })
  @Allow()
  result!: number | SieveAnalysisResultDto;
}
