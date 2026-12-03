-- CreateTable
CREATE TABLE "courses" (
    "id" TEXT NOT NULL,
    "doc_id" TEXT NOT NULL,
    "firebase_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "logo_url" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "chapters" JSONB NOT NULL DEFAULT '[]',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "url" TEXT,
    "extension" TEXT NOT NULL DEFAULT '',
    "content_type" TEXT NOT NULL DEFAULT '',
    "size_bytes" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "uploaded_by" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lecture_notes_purchases" (
    "user_id" TEXT NOT NULL,
    "purchased" BOOLEAN NOT NULL DEFAULT false,
    "purchase_date" TIMESTAMP(3),
    "transaction_id" TEXT,
    "amount" DOUBLE PRECISION,
    "email" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lecture_notes_purchases_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "courses_doc_id_key" ON "courses"("doc_id");

-- CreateIndex
CREATE UNIQUE INDEX "courses_firebase_id_key" ON "courses"("firebase_id");

-- CreateIndex
CREATE INDEX "courses_enabled_order_idx" ON "courses"("enabled", "order");

-- CreateIndex
CREATE INDEX "courses_is_deleted_idx" ON "courses"("is_deleted");

-- CreateIndex
CREATE INDEX "materials_course_id_chapter_id_enabled_idx" ON "materials"("course_id", "chapter_id", "enabled");

-- CreateIndex
CREATE INDEX "materials_is_deleted_idx" ON "materials"("is_deleted");

-- CreateIndex
CREATE INDEX "lecture_notes_purchases_purchased_idx" ON "lecture_notes_purchases"("purchased");

-- CreateIndex
CREATE INDEX "lecture_notes_purchases_is_deleted_idx" ON "lecture_notes_purchases"("is_deleted");

-- AddForeignKey
ALTER TABLE "materials" ADD CONSTRAINT "materials_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_notes_purchases" ADD CONSTRAINT "lecture_notes_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
