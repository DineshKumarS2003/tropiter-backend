-- CreateTable
CREATE TABLE "pdf_downloads" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "user_name" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "download_date" TIMESTAMP(3) NOT NULL,
    "last_downloaded_at" TIMESTAMP(3),
    "download_count" INTEGER NOT NULL DEFAULT 1,
    "classification_data" JSONB NOT NULL,
    "project_data" JSONB,
    "project_information" JSONB,
    "pdf_file_name" TEXT NOT NULL,
    "pdf_url" TEXT,
    "pdf_size_bytes" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "pdf_downloads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pdf_downloads_user_id_created_at_idx" ON "pdf_downloads"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "pdf_downloads_user_id_payment_id_idx" ON "pdf_downloads"("user_id", "payment_id");

-- CreateIndex
CREATE INDEX "pdf_downloads_is_deleted_idx" ON "pdf_downloads"("is_deleted");

-- CreateIndex
CREATE INDEX "pdf_downloads_is_active_idx" ON "pdf_downloads"("is_active");

-- AddForeignKey
ALTER TABLE "pdf_downloads" ADD CONSTRAINT "pdf_downloads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
