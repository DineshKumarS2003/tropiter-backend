import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PdfDownloadsController } from './pdf-downloads.controller';
import { PdfDownloadsService } from './pdf-downloads.service';

@Module({
  imports: [AuthModule],
  controllers: [PdfDownloadsController],
  providers: [PdfDownloadsService],
  exports: [PdfDownloadsService],
})
export class PdfDownloadsModule {}
