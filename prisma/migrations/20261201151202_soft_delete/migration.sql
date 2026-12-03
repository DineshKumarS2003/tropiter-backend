-- AlterTable
ALTER TABLE "users" ADD COLUMN "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deleted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "projects" ADD COLUMN "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deleted_at" TIMESTAMP(3);

-- DropTable unique email constraint and replace with active-only unique index
DROP INDEX IF EXISTS "users_email_key";
CREATE INDEX "users_email_idx" ON "users"("email");
CREATE UNIQUE INDEX "users_email_active_key" ON "users"("email") WHERE "is_deleted" = false;

-- CreateIndex
CREATE INDEX "projects_is_deleted_idx" ON "projects"("is_deleted");
