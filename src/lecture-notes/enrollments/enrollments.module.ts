import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { AdminEnrollmentsController } from './admin-enrollments.controller';
import { EnrollmentsController } from './enrollments.controller';
import { EnrollmentsService } from './enrollments.service';

@Module({
  imports: [AuthModule],
  controllers: [EnrollmentsController, AdminEnrollmentsController],
  providers: [EnrollmentsService],
  exports: [EnrollmentsService],
})
export class EnrollmentsModule {}
