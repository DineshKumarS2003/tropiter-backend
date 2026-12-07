export type AiTutorRole = 'user' | 'assistant';

export type PublicAiTutorSession = {
  id: string;
  userId: string;
  slug: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  clearedAt: number | null;
  messageCount: number;
};

export type PublicAiTutorMessage = {
  id: string;
  sessionId: string;
  role: 'user' | 'ai';
  message: string;
  createdAt: number;
  model?: string | null;
  error?: boolean;
};
