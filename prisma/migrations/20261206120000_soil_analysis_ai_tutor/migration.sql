-- CreateTable
CREATE TABLE "ai_tutor_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL DEFAULT 'ai_tutor',
    "title" TEXT NOT NULL DEFAULT 'AI Tutor',
    "message_count" INTEGER NOT NULL DEFAULT 0,
    "cleared_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_tutor_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_tutor_messages" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "client_message_id" TEXT,
    "model" TEXT,
    "error" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_tutor_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_tutor_sessions_user_id_idx" ON "ai_tutor_sessions"("user_id");

-- CreateIndex
CREATE INDEX "ai_tutor_sessions_is_deleted_idx" ON "ai_tutor_sessions"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "ai_tutor_sessions_user_id_slug_key" ON "ai_tutor_sessions"("user_id", "slug");

-- CreateIndex
CREATE INDEX "ai_tutor_messages_session_id_created_at_idx" ON "ai_tutor_messages"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_tutor_messages_user_id_client_message_id_idx" ON "ai_tutor_messages"("user_id", "client_message_id");

-- CreateIndex
CREATE INDEX "ai_tutor_messages_is_deleted_idx" ON "ai_tutor_messages"("is_deleted");

-- AddForeignKey
ALTER TABLE "ai_tutor_sessions" ADD CONSTRAINT "ai_tutor_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_tutor_messages" ADD CONSTRAINT "ai_tutor_messages_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "ai_tutor_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
