import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PaymentsModule } from '../payments/payments.module';
import { PdfDownloadsController } from './pdf-downloads.controller';
import { PdfDownloadsService } from './pdf-downloads.service';

@Module({
  imports: [AuthModule, PaymentsModule],
  controllers: [PdfDownloadsController],
  providers: [PdfDownloadsService],
  exports: [PdfDownloadsService],
})
export class PdfDownloadsModule {}
