import { Body, Controller, Delete, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { DevicesService } from './devices.service';
import {
  RegisterFcmTokenDto,
  UnregisterFcmTokenDto,
} from './dto/fcm-token.dto';

@ApiTags('devices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post('fcm-token')
  @ApiOperation({ summary: 'Register or refresh FCM device token' })
  register(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: RegisterFcmTokenDto,
  ) {
    return this.devicesService.registerToken(user.sub, dto.token, dto.platform);
  }

  @Delete('fcm-token')
  @ApiOperation({ summary: 'Unregister FCM device token' })
  unregister(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UnregisterFcmTokenDto,
  ) {
    return this.devicesService.unregisterToken(user.sub, dto.token);
  }
}
