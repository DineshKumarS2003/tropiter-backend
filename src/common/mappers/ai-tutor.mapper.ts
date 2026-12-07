import { AiTutorMessage, AiTutorSession } from '../../../generated/prisma/client';
import { AI_TUTOR_ROLES } from '../constants/ai-tutor.constants';
import type {
  PublicAiTutorMessage,
  PublicAiTutorSession,
} from '../types/ai-tutor.types';
import { toEpochMs } from '../utils/user-validation.util';

export function toPublicAiTutorSession(
  session: AiTutorSession,
): PublicAiTutorSession {
  return {
    id: session.id,
    userId: session.userId,
    slug: session.slug,
    title: session.title,
    createdAt: toEpochMs(session.createdAt)!,
    updatedAt: toEpochMs(session.updatedAt)!,
    clearedAt: toEpochMs(session.clearedAt),
    messageCount: session.messageCount,
  };
}

export function toPublicAiTutorMessage(
  message: AiTutorMessage,
): PublicAiTutorMessage {
  const role =
    message.role === AI_TUTOR_ROLES.ASSISTANT ? 'ai' : ('user' as const);

  return {
    id: message.id,
    sessionId: message.sessionId,
    role,
    message: message.message,
    createdAt: toEpochMs(message.createdAt)!,
    model: message.model,
    error: message.error || undefined,
  };
}
