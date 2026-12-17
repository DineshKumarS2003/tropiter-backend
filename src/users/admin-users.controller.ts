import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { BulkEnrollmentsDto } from '../lecture-notes/enrollments/dto/bulk-enrollments.dto';
import { EnrollmentsService } from '../lecture-notes/enrollments/enrollments.service';
import { ListAdminUsersQueryDto } from './dto/list-admin-users-query.dto';
import { UsersService } from './users.service';

@ApiTags('admin-users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List students (directory)' })
  list(@Query() query: ListAdminUsersQueryDto) {
    return this.usersService.adminList(query);
  }

  @Post('bulk-enrollments')
  @ApiOperation({ summary: 'Bulk assign or remove a course for users' })
  bulkEnrollments(@Body() dto: BulkEnrollmentsDto) {
    return this.enrollmentsService.adminBulkUpdate(dto);
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get one user with enrollments and profile' })
  getOne(@Param('userId') userId: string) {
    return this.usersService.adminGet(userId);
  }
}
