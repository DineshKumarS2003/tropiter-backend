import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class SieveEntryDto {
  @ApiProperty({ example: 4.75 })
  @IsNumber()
  sieveSize!: number;

  @ApiProperty({ example: '4.75 mm' })
  @IsString()
  label!: string;

  @ApiProperty({ example: 10.0 })
  @IsNumber()
  massRetained!: number;

  @ApiProperty({ example: 10.0 })
  @IsNumber()
  cumulativeMassRetained!: number;

  @ApiProperty({ example: 5.0 })
  @IsNumber()
  percentRetained!: number;

  @ApiProperty({ example: 5.0 })
  @IsNumber()
  cumulativePercentRetained!: number;

  @ApiProperty({ example: 95.0 })
  @IsNumber()
  percentPassing!: number;
}
