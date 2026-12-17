import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ListAdminNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('admin-notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/notifications')
export class AdminNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Paginated admin notification inbox' })
  list(@Query() query: ListAdminNotificationsQueryDto) {
    return this.notificationsService.adminList(query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Unread admin notification count' })
  unreadCount() {
    return this.notificationsService.unreadCount();
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one admin notification as read' })
  markRead(@Param('id') id: string) {
    return this.notificationsService.markRead(id);
  }

  @Post('mark-all-read')
  @ApiOperation({ summary: 'Mark all unread admin notifications as read' })
  markAllRead() {
    return this.notificationsService.markAllRead();
  }
}
