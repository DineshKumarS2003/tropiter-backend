import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ActivityModule } from './activity/activity.module';
import { AiTutorModule } from './ai-tutor/ai-tutor.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AssessmentsModule } from './assessments/assessments.module';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DevicesModule } from './devices/devices.module';
import { LectureNotesModule } from './lecture-notes/lecture-notes.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PaymentsModule } from './payments/payments.module';
import { PdfDownloadsModule } from './pdf-downloads/pdf-downloads.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProjectsModule } from './projects/projects.module';
import { SoilAnalysisModule } from './soil-analysis/soil-analysis.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    LectureNotesModule,
    AssessmentsModule,
    SoilAnalysisModule,
    AiTutorModule,
    PdfDownloadsModule,
    DashboardModule,
    AnalyticsModule,
    ActivityModule,
    PaymentsModule,
    NotificationsModule,
    DevicesModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}



