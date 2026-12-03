import { Body, Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../common/guards/admin.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UpdateEnrollmentsDto } from './dto/update-enrollments.dto';
import { EnrollmentsService } from './enrollments.service';

@ApiTags('admin-enrollments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/users')
export class AdminEnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Patch(':userId/enrollments')
  @ApiOperation({ summary: 'Set or patch a user courseIds enrollment list' })
  update(
    @Param('userId') userId: string,
    @Body() dto: UpdateEnrollmentsDto,
  ) {
    return this.enrollmentsService.adminUpdate(userId, dto);
  }
}
