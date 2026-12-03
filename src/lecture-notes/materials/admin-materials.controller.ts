import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../../common/decorators/current-user.decorator';
import { AdminGuard } from '../../common/guards/admin.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';
import { MaterialsService } from './materials.service';

class AdminMaterialsQueryDto {
  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  chapterId?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    if (value === true || value === 'true' || value === '1') {
      return true;
    }
    if (value === false || value === 'false' || value === '0') {
      return false;
    }
    return value;
  })
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  q?: string;
}

@ApiTags('admin-materials')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin')
export class AdminMaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @Get('materials')
  @ApiOperation({ summary: 'List all materials with optional filters' })
  listAll(@Query() query: AdminMaterialsQueryDto) {
    return this.materialsService.adminList(query);
  }

  @Get('materials/:materialId')
  @ApiOperation({ summary: 'Get one material (admin)' })
  getOne(@Param('materialId') materialId: string) {
    return this.materialsService.adminGet(materialId);
  }

  @Get('courses/:courseId/chapters/:chapterId/materials')
  @ApiOperation({ summary: 'List materials for a chapter (incl. disabled)' })
  listForChapter(
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
  ) {
    return this.materialsService.adminListForChapter(courseId, chapterId);
  }

  @Post('courses/:courseId/chapters/:chapterId/materials')
  @ApiOperation({
    summary: 'Create material metadata after Firebase upload (JSON only)',
  })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
    @Param('chapterId') chapterId: string,
    @Body() dto: CreateMaterialDto,
  ) {
    return this.materialsService.adminCreate(
      courseId,
      chapterId,
      dto,
      user.sub,
    );
  }

  @Patch('materials/:materialId')
  @ApiOperation({ summary: 'Update material metadata' })
  update(
    @Param('materialId') materialId: string,
    @Body() dto: UpdateMaterialDto,
  ) {
    return this.materialsService.adminUpdate(materialId, dto);
  }

  @Delete('materials/:materialId')
  @ApiOperation({
    summary: 'Soft-delete material metadata and return path for Storage cleanup',
  })
  remove(@Param('materialId') materialId: string) {
    return this.materialsService.adminRemove(materialId);
  }
}
