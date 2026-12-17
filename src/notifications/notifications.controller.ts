import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationEventDto } from './dto/notification-event.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('events')
  @HttpCode(201)
  @ApiOperation({ summary: 'Report client-side admin-visible event' })
  createEvent(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: NotificationEventDto,
  ) {
    return this.notificationsService.createClientEvent(user.sub, dto);
  }
}
