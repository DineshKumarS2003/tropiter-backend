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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePdfDownloadDto } from './dto/create-pdf-download.dto';
import { ListPdfDownloadsQueryDto } from './dto/list-pdf-downloads-query.dto';
import { PdfDownloadsService } from './pdf-downloads.service';

@ApiTags('pdf-downloads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('pdf-downloads')
export class PdfDownloadsController {
  constructor(private readonly pdfDownloadsService: PdfDownloadsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save PDF download record after paid download' })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreatePdfDownloadDto,
  ) {
    return this.pdfDownloadsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my PDF downloads for Profile' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: ListPdfDownloadsQueryDto,
  ) {
    return this.pdfDownloadsService.findAll(user.sub, query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Aggregate PDF download stats for Profile' })
  getStats(@CurrentUser() user: AuthUserPayload) {
    return this.pdfDownloadsService.getStats(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one PDF download record' })
  findOne(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.pdfDownloadsService.findOne(user.sub, id);
  }

  @Patch(':id/downloaded')
  @ApiOperation({ summary: 'Bump download count after client re-download' })
  markDownloaded(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
  ) {
    return this.pdfDownloadsService.markDownloaded(user.sub, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete my PDF download record' })
  remove(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.pdfDownloadsService.remove(user.sub, id);
  }
}
