import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { CoursesModule } from '../courses/courses.module';
import { PurchasesModule } from '../purchases/purchases.module';
import { AdminMaterialsController } from './admin-materials.controller';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';

@Module({
  imports: [AuthModule, CoursesModule, PurchasesModule],
  controllers: [MaterialsController, AdminMaterialsController],
  providers: [MaterialsService],
  exports: [MaterialsService],
})
export class MaterialsModule {}
