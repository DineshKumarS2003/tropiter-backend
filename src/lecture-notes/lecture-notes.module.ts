import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { MaterialsModule } from './materials/materials.module';
import { PurchasesModule } from './purchases/purchases.module';

@Module({
  imports: [CoursesModule, MaterialsModule, PurchasesModule, EnrollmentsModule],
})
export class LectureNotesModule {}
