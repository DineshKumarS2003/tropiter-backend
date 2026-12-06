import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CertificatesService } from './certificates.service';
import { IssueCertificateDto } from './dto/issue-certificate.dto';

@ApiTags('admin-assessment-certificates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/courses')
export class AdminCertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Get(':courseId/certificate-eligibility/:userId')
  @ApiOperation({ summary: 'Certificate eligibility for a user and course' })
  getEligibility(
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
  ) {
    return this.certificatesService.getAdminEligibility(courseId, userId);
  }

  @Post(':courseId/certificates/:userId')
  @ApiOperation({ summary: 'Issue or upsert a course certificate' })
  issue(
    @CurrentUser() user: AuthUserPayload,
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
    @Body() dto: IssueCertificateDto,
  ) {
    return this.certificatesService.issue(courseId, userId, dto, user.email);
  }
}