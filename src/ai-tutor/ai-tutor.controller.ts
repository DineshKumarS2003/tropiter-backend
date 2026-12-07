import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AiTutorService } from './ai-tutor.service';
import { ListAiTutorMessagesQueryDto } from './dto/list-messages-query.dto';
import { SendAiTutorMessageDto } from './dto/send-message.dto';

@ApiTags('ai-tutor')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai-tutor')
export class AiTutorController {
  constructor(private readonly aiTutorService: AiTutorService) {}

  @Get('health')
  @ApiOperation({ summary: 'AI Tutor health without secrets' })
  health() {
    return this.aiTutorService.health();
  }

  @Get('session')
  @ApiOperation({ summary: 'Get or create my default AI Tutor session' })
  getSession(@CurrentUser() user: AuthUserPayload) {
    return this.aiTutorService.getOrCreateSession(user.sub);
  }

  @Get('session/messages')
  @ApiOperation({ summary: 'List messages in my default AI Tutor session' })
  listMessages(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: ListAiTutorMessagesQueryDto,
  ) {
    return this.aiTutorService.listMessages(user.sub, query);
  }

  @Post('session/messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send a message and receive an AI Tutor reply' })
  sendMessage(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: SendAiTutorMessageDto,
  ) {
    return this.aiTutorService.sendMessage(user.sub, dto);
  }

  @Delete('session/messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear all messages in my default AI Tutor session' })
  clearMessages(@CurrentUser() user: AuthUserPayload) {
    return this.aiTutorService.clearMessages(user.sub);
  }
}
