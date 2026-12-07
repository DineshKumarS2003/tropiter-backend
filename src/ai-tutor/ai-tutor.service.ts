import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { AiTutorMessage } from '../../generated/prisma/client';
import {
  AI_TUTOR_DEFAULT_MESSAGE_LIMIT,
  AI_TUTOR_DEFAULT_SLUG,
  AI_TUTOR_DEFAULT_TITLE,
  AI_TUTOR_RATE_LIMIT_PER_HOUR,
  AI_TUTOR_ROLES,
} from '../common/constants/ai-tutor.constants';
import {
  toPublicAiTutorMessage,
  toPublicAiTutorSession,
} from '../common/mappers/ai-tutor.mapper';
import {
  notDeletedWhere,
  softDeleteData,
} from '../common/utils/soft-delete.util';
import { GeminiService } from '../gemini/gemini.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListAiTutorMessagesQueryDto } from './dto/list-messages-query.dto';
import { SendAiTutorMessageDto } from './dto/send-message.dto';

@Injectable()
export class AiTutorService {
  private readonly rateBuckets = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiService,
  ) {}

  health() {
    return {
      enabled: this.gemini.isAiTutorEnabled() && this.gemini.isConfigured(),
      model: this.gemini.getAiTutorModel(),
    };
  }

  async getOrCreateSession(userId: string) {
    const session = await this.ensureDefaultSession(userId);
    return toPublicAiTutorSession(session);
  }

  async listMessages(userId: string, query: ListAiTutorMessagesQueryDto) {
    const session = await this.ensureDefaultSession(userId);
    const limit = query.limit ?? AI_TUTOR_DEFAULT_MESSAGE_LIMIT;

    const messages = await this.prisma.aiTutorMessage.findMany({
      where: {
        sessionId: session.id,
        userId,
        ...notDeletedWhere,
        ...(query.before !== undefined
          ? { createdAt: { lt: new Date(query.before) } }
          : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    return {
      sessionId: session.id,
      messages: messages.map(toPublicAiTutorMessage),
    };
  }

  async sendMessage(userId: string, dto: SendAiTutorMessageDto) {
    const message = dto.message.trim();
    if (!message) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'message must not be empty',
        details: [{ field: 'message', issue: 'empty' }],
      });
    }

    const session = await this.ensureDefaultSession(userId);

    let userMessage: AiTutorMessage | null = null;

    if (dto.clientMessageId) {
      const existingUser = await this.prisma.aiTutorMessage.findFirst({
        where: {
          userId,
          clientMessageId: dto.clientMessageId,
          role: AI_TUTOR_ROLES.USER,
          ...notDeletedWhere,
        },
      });
      if (existingUser) {
        const assistant = await this.findAssistantAfter(existingUser);
        if (assistant) {
          return {
            userMessage: toPublicAiTutorMessage(existingUser),
            assistantMessage: toPublicAiTutorMessage(assistant),
          };
        }
        userMessage = existingUser;
      }
    }

    if (!userMessage) {
      this.assertRateLimit(userId);

      const now = Date.now();
      const userMessageId =
        dto.clientMessageId?.trim() || `u_${now}${String(now).slice(-3)}`;

      userMessage = await this.prisma.aiTutorMessage.create({
        data: {
          id: userMessageId,
          sessionId: session.id,
          userId,
          role: AI_TUTOR_ROLES.USER,
          message,
          clientMessageId: dto.clientMessageId?.trim() || null,
          createdAt: new Date(now),
        },
      });

      this.recordRateLimitHit(userId);

      await this.prisma.aiTutorSession.update({
        where: { id: session.id },
        data: {
          messageCount: { increment: 1 },
          updatedAt: new Date(now),
        },
      });
    }

    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...notDeletedWhere },
      select: { fullName: true },
    });
    const studentName = user?.fullName?.trim() || 'Student';

    let replyText: string;
    let model: string;
    try {
      const reply = await this.gemini.generateTutorReply(message, studentName);
      replyText = reply.text;
      model = reply.model;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini request failed',
        },
        HttpStatus.BAD_GATEWAY,
      );
    }

    const assistantNow = Date.now();
    const assistantMessage = await this.prisma.aiTutorMessage.create({
      data: {
        id: `a_${assistantNow}${String(assistantNow).slice(-3)}`,
        sessionId: session.id,
        userId,
        role: AI_TUTOR_ROLES.ASSISTANT,
        message: replyText,
        model,
        createdAt: new Date(assistantNow),
      },
    });

    await this.prisma.aiTutorSession.update({
      where: { id: session.id },
      data: {
        messageCount: { increment: 1 },
        updatedAt: new Date(assistantNow),
      },
    });

    return {
      userMessage: toPublicAiTutorMessage(userMessage),
      assistantMessage: toPublicAiTutorMessage(assistantMessage),
    };
  }

  async clearMessages(userId: string) {
    const session = await this.ensureDefaultSession(userId);
    const now = new Date();

    await this.prisma.aiTutorMessage.updateMany({
      where: { sessionId: session.id, userId, ...notDeletedWhere },
      data: softDeleteData(),
    });

    await this.prisma.aiTutorSession.update({
      where: { id: session.id },
      data: {
        messageCount: 0,
        clearedAt: now,
        updatedAt: now,
      },
    });

    return { cleared: true };
  }

  private async ensureDefaultSession(userId: string) {
    const existing = await this.prisma.aiTutorSession.findFirst({
      where: {
        userId,
        slug: AI_TUTOR_DEFAULT_SLUG,
        ...notDeletedWhere,
      },
    });
    if (existing) {
      return existing;
    }

    const now = Date.now();
    return this.prisma.aiTutorSession.create({
      data: {
        id: `sess_${now}_${userId.slice(0, 6)}`,
        userId,
        slug: AI_TUTOR_DEFAULT_SLUG,
        title: AI_TUTOR_DEFAULT_TITLE,
        messageCount: 0,
        createdAt: new Date(now),
        updatedAt: new Date(now),
      },
    });
  }

  private async findAssistantAfter(
    userMessage: AiTutorMessage,
  ): Promise<AiTutorMessage | null> {
    return this.prisma.aiTutorMessage.findFirst({
      where: {
        sessionId: userMessage.sessionId,
        userId: userMessage.userId,
        role: AI_TUTOR_ROLES.ASSISTANT,
        createdAt: { gte: userMessage.createdAt },
        ...notDeletedWhere,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  private assertRateLimit(userId: string) {
    const windowMs = 60 * 60 * 1000;
    const now = Date.now();
    const hits = (this.rateBuckets.get(userId) ?? []).filter(
      (ts) => now - ts < windowMs,
    );
    this.rateBuckets.set(userId, hits);

    if (hits.length >= AI_TUTOR_RATE_LIMIT_PER_HOUR) {
      const oldest = hits[0] ?? now;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((windowMs - (now - oldest)) / 1000),
      );
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'RATE_LIMITED',
          message: 'AI Tutor rate limit exceeded',
          retryAfterSec,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private recordRateLimitHit(userId: string) {
    const hits = this.rateBuckets.get(userId) ?? [];
    hits.push(Date.now());
    this.rateBuckets.set(userId, hits);
  }
}
