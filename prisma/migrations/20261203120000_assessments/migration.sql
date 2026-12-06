-- CreateTable
CREATE TABLE "assessments" (
    "id" TEXT NOT NULL,
    "firebase_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'quiz',
    "category" TEXT NOT NULL DEFAULT '',
    "course_id" TEXT NOT NULL DEFAULT '',
    "duration" INTEGER NOT NULL DEFAULT 0,
    "total_questions" INTEGER NOT NULL DEFAULT 0,
    "passing_score" INTEGER NOT NULL DEFAULT 40,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT NOT NULL DEFAULT '',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "instructions" TEXT NOT NULL DEFAULT '',
    "allow_retake" BOOLEAN NOT NULL DEFAULT false,
    "max_attempts" INTEGER NOT NULL DEFAULT 1,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_questions" (
    "id" TEXT NOT NULL,
    "firebase_id" TEXT,
    "assessment_id" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "question_type" TEXT NOT NULL DEFAULT 'multiple_choice',
    "options" JSONB NOT NULL DEFAULT '[]',
    "pairs" JSONB NOT NULL DEFAULT '[]',
    "blanks" JSONB NOT NULL DEFAULT '[]',
    "image_url" TEXT NOT NULL DEFAULT '',
    "image_path" TEXT NOT NULL DEFAULT '',
    "correct_answer" TEXT NOT NULL DEFAULT '',
    "explanation" TEXT NOT NULL DEFAULT '',
    "points" INTEGER NOT NULL DEFAULT 1,
    "difficulty" TEXT NOT NULL DEFAULT 'medium',
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "assessment_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_assessment_results" (
    "id" TEXT NOT NULL,
    "firebase_id" TEXT,
    "user_id" TEXT NOT NULL,
    "assessment_id" TEXT NOT NULL,
    "assessment_title" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),
    "time_spent" INTEGER NOT NULL DEFAULT 0,
    "total_score" INTEGER NOT NULL DEFAULT 0,
    "max_score" INTEGER NOT NULL DEFAULT 0,
    "correct_answers" INTEGER NOT NULL DEFAULT 0,
    "total_questions" INTEGER NOT NULL DEFAULT 0,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "answers" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'started',
    "certificate_issued" BOOLEAN NOT NULL DEFAULT false,
    "certificate_issued_at" TIMESTAMP(3),
    "certificate_id" TEXT,
    "certificate_url" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "user_assessment_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "user_name" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "course_doc_id" TEXT NOT NULL,
    "course_title" TEXT NOT NULL,
    "assessment_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "assessment_titles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "assessment_result_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "assessment_count" INTEGER NOT NULL DEFAULT 0,
    "average_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "certificate_type" TEXT NOT NULL,
    "certificate_url" TEXT NOT NULL DEFAULT '',
    "download_url" TEXT NOT NULL DEFAULT '',
    "pdf_url" TEXT NOT NULL DEFAULT '',
    "storage_path" TEXT NOT NULL DEFAULT '',
    "file_name" TEXT NOT NULL DEFAULT '',
    "credit_hours" INTEGER NOT NULL DEFAULT 3,
    "student_learning_hours" INTEGER NOT NULL DEFAULT 120,
    "issuer_name" TEXT NOT NULL,
    "issuer_title" TEXT NOT NULL,
    "modules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL DEFAULT 'issued',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "generated_by" TEXT NOT NULL DEFAULT '',
    "awarded_at" TIMESTAMP(3),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assessments_firebase_id_key" ON "assessments"("firebase_id");

-- CreateIndex
CREATE INDEX "assessments_is_active_created_at_idx" ON "assessments"("is_active", "created_at" DESC);

-- CreateIndex
CREATE INDEX "assessments_course_id_idx" ON "assessments"("course_id");

-- CreateIndex
CREATE INDEX "assessments_is_deleted_idx" ON "assessments"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "assessment_questions_firebase_id_key" ON "assessment_questions"("firebase_id");

-- CreateIndex
CREATE INDEX "assessment_questions_assessment_id_order_idx" ON "assessment_questions"("assessment_id", "order");

-- CreateIndex
CREATE INDEX "assessment_questions_is_deleted_idx" ON "assessment_questions"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "user_assessment_results_firebase_id_key" ON "user_assessment_results"("firebase_id");

-- CreateIndex
CREATE INDEX "user_assessment_results_user_id_created_at_idx" ON "user_assessment_results"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "user_assessment_results_user_id_assessment_id_idx" ON "user_assessment_results"("user_id", "assessment_id");

-- CreateIndex
CREATE INDEX "user_assessment_results_assessment_id_status_idx" ON "user_assessment_results"("assessment_id", "status");

-- CreateIndex
CREATE INDEX "user_assessment_results_is_deleted_idx" ON "user_assessment_results"("is_deleted");

-- CreateIndex
CREATE INDEX "certificates_user_id_course_id_idx" ON "certificates"("user_id", "course_id");

-- CreateIndex
CREATE INDEX "certificates_is_deleted_idx" ON "certificates"("is_deleted");

-- AddForeignKey
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assessment_results" ADD CONSTRAINT "user_assessment_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assessment_results" ADD CONSTRAINT "user_assessment_results_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
