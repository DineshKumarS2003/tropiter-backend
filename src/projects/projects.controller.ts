import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { SaveCalculationDto } from './dto/save-calculation.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a soil calculator project' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my soil calculator projects' })
  findAll(@CurrentUser() user: AuthUserPayload) {
    return this.projectsService.findAll(user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Aggregate counts for my projects list UI' })
  getStats(@CurrentUser() user: AuthUserPayload) {
    return this.projectsService.getStats(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one soil calculator project' })
  findOne(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.projectsService.findOne(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Partially update project metadata / soil analysis' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(user.sub, id, dto);
  }

  @Patch(':id/calculations')
  @ApiOperation({ summary: 'Save one calculation result on a project' })
  saveCalculation(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
    @Body() dto: SaveCalculationDto,
  ) {
    return this.projectsService.saveCalculation(user.sub, id, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft-delete all projects for the current user' })
  removeAll(@CurrentUser() user: AuthUserPayload) {
    return this.projectsService.removeAll(user.sub);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete one soil calculator project' })
  remove(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.projectsService.remove(user.sub, id);
  }
}
