import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class SoilAnalysisResultDto {
  @ApiProperty({ example: '10YR 3/2' })
  @IsString()
  munsell_code!: string;

  @ApiProperty({ example: 'Dark brown' })
  @IsString()
  soil_color!: string;

  @ApiProperty({ example: 'High' })
  @IsString()
  organic_matter!: string;

  @ApiProperty({ example: 'Hemic' })
  @IsString()
  degree_of_decomposition!: string;

  @ApiProperty({ example: 'Woody peat' })
  @IsString()
  peat_type!: string;

  @ApiProperty({
    example: 1730000000000,
    description: 'Analysis timestamp as epoch milliseconds',
  })
  @IsNumber()
  analyzedAt!: number;
}
