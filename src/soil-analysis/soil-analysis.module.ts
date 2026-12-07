import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GeminiModule } from '../gemini/gemini.module';
import { ProjectsModule } from '../projects/projects.module';
import { SoilAnalysisController } from './soil-analysis.controller';
import { SoilAnalysisService } from './soil-analysis.service';

@Module({
  imports: [AuthModule, GeminiModule, ProjectsModule],
  controllers: [SoilAnalysisController],
  providers: [SoilAnalysisService],
})
export class SoilAnalysisModule {}
