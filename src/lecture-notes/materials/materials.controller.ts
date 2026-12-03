import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { MaterialsService } from './materials.service';

@ApiTags('materials')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class MaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @Get('courses/:courseId/chapters/:chapterId/materials')
  @ApiOperation({
    summary: 'List materials for a chapter (enrollment + purchase gated)',
  })
  listForChapter(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
  ) {
    return this.materialsService.listForStudent(user.sub, courseId, chapterId);
  }

  @Get('materials/:materialId')
  @ApiOperation({ summary: 'Get one material with download URL' })
  getOne(
    @CurrentUser() user: AuthUserPayload,
    @Param('materialId') materialId: string,
  ) {
    return this.materialsService.getForStudent(user.sub, materialId);
  }

  @Get('materials/:materialId/download-url')
  @ApiOperation({ summary: 'Return stored Firebase download URL' })
  downloadUrl(
    @CurrentUser() user: AuthUserPayload,
    @Param('materialId') materialId: string,
  ) {
    return this.materialsService.getDownloadUrl(user.sub, materialId);
  }
}
