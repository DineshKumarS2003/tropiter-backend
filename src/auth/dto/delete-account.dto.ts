import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class DeleteAccountDto {
  @ApiProperty({ example: 'Test123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password!: string;
}
