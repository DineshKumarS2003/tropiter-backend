import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ActivityService } from './activity.service';
import { ActivityBodyDto } from './dto/activity.dto';

@ApiTags('activity')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Post('heartbeat')
  @ApiOperation({ summary: 'Record app open / foreground activity (DAU)' })
  heartbeat(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: ActivityBodyDto,
  ) {
    return this.activityService.heartbeat(user.sub, dto.deviceType);
  }

  @Post('login')
  @ApiOperation({ summary: 'Record sign-in / sign-up activity (DAU + lastLoginAt)' })
  login(@CurrentUser() user: AuthUserPayload, @Body() dto: ActivityBodyDto) {
    return this.activityService.login(user.sub, dto.deviceType);
  }
}
