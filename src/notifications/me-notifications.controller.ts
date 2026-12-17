import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ListStudentNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('me-notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me/notifications')
export class MeNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List student in-app notifications' })
  list(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: ListStudentNotificationsQueryDto,
  ) {
    return this.notificationsService.listStudentNotifications(
      user.sub,
      query.page,
      query.pageSize,
    );
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark student notification as read' })
  markRead(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
  ) {
    return this.notificationsService.markStudentNotificationRead(user.sub, id);
  }
}
