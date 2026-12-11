import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import {
  PDF_DOWNLOAD_AMOUNT,
  PDF_DOWNLOAD_CURRENCY,
} from '../../common/constants/pdf-downloads.constants';

export class CreatePdfDownloadDto {
  @ApiProperty({ example: 'pay_abc123' })
  @IsString()
  @MinLength(1)
  paymentId!: string;

  @ApiProperty({ example: PDF_DOWNLOAD_AMOUNT })
  @IsNumber()
  @Min(0)
  amount!: number;

  @ApiPropertyOptional({ example: PDF_DOWNLOAD_CURRENCY, default: PDF_DOWNLOAD_CURRENCY })
  @IsOptional()
  @IsString()
  @MinLength(1)
  currency?: string;

  @ApiProperty({ example: 245760 })
  @IsNumber()
  @Min(0)
  pdfSizeBytes!: number;

  @ApiPropertyOptional({
    example: 'Soil_Classification_Jane_Doe_1730000000000.pdf',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  pdfFileName?: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      classificationResult: 'Organic Soil',
      groupName: 'Organic Soils',
      groupSymbol: 'O',
    },
  })
  @IsObject()
  classificationData!: Record<string, unknown>;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
  @IsOptional()
  @IsObject()
  projectData?: Record<string, unknown> | null;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
  @IsOptional()
  @IsObject()
  projectInformation?: Record<string, unknown> | null;
}
