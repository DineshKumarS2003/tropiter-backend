-- AlterTable
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "phone_number" TEXT NOT NULL DEFAULT '';
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "payment_mode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "order_id" TEXT;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "signature" TEXT;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pdf_download_id" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "payments_transaction_id_idx" ON "payments"("transaction_id");
CREATE INDEX IF NOT EXISTS "payments_payment_type_idx" ON "payments"("payment_type");
