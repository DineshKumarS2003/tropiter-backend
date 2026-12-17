import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CoursesModule } from '../lecture-notes/courses/courses.module';
import { PurchasesModule } from '../lecture-notes/purchases/purchases.module';
import { AdminAssessmentsController } from './admin-assessments.controller';
import { AdminCertificatesController } from './admin-certificates.controller';
import { AdminQuestionsController } from './admin-questions.controller';
import { AdminResultsController } from './admin-results.controller';
import { AssessmentsController } from './assessments.controller';
import { AssessmentsService } from './assessments.service';
import { AttemptsService } from './attempts.service';
import { CertificatesService } from './certificates.service';
import { QuestionsService } from './questions.service';
import { ResultsService } from './results.service';

@Module({
  imports: [AuthModule, CoursesModule, PurchasesModule],
  controllers: [
    AssessmentsController,
    AdminAssessmentsController,
    AdminQuestionsController,
    AdminResultsController,
    AdminCertificatesController,
  ],
  providers: [
    AssessmentsService,
    QuestionsService,
    AttemptsService,
    ResultsService,
    CertificatesService,
  ],
  exports: [
    AssessmentsService,
    QuestionsService,
    AttemptsService,
    ResultsService,
  ],
})
export class AssessmentsModule {}
