-- Backfill existing NULLs before enforcing NOT NULL
UPDATE "users"
SET
  "phone_number" = COALESCE("phone_number", ''),
  "nationality" = COALESCE("nationality", 'Malaysian'),
  "country" = COALESCE("country", COALESCE("nationality", 'Malaysian'));

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "phone_number" SET NOT NULL,
ALTER COLUMN "phone_number" SET DEFAULT '',
ALTER COLUMN "nationality" SET NOT NULL,
ALTER COLUMN "nationality" SET DEFAULT 'Malaysian',
ALTER COLUMN "country" SET NOT NULL,
ALTER COLUMN "country" SET DEFAULT 'Malaysian';

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "address" TEXT,
    "sample_id" TEXT,
    "sampling_date" TIMESTAMP(3),
    "sampling_depth" TEXT,
    "soil_texture" TEXT,
    "soil_color" TEXT,
    "soil_moisture" TEXT,
    "soil_ph" DOUBLE PRECISION,
    "soil_odor" TEXT,
    "site_photos" JSONB,
    "additional_notes" TEXT DEFAULT '',
    "client_name" TEXT,
    "site_description" TEXT,
    "water_content" DOUBLE PRECISION,
    "specific_gravity" DOUBLE PRECISION,
    "sieve_analysis_result" JSONB,
    "soil_analysis_result" JSONB,
    "liquid_limit" DOUBLE PRECISION,
    "plastic_limit" DOUBLE PRECISION,
    "organic_content" DOUBLE PRECISION,
    "fiber_content" DOUBLE PRECISION,
    "is_water_content_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_specific_gravity_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_sieve_analysis_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_liquid_limit_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_plastic_limit_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_organic_content_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_fiber_content_completed" BOOLEAN NOT NULL DEFAULT false,
    "is_project_completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "projects_user_id_created_at_idx" ON "projects"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
