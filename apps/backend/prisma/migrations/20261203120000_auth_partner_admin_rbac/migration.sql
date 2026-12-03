-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "onboarding_tour_completed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "doctor_profiles"
  ADD COLUMN IF NOT EXISTS "years_experience" INTEGER,
  ADD COLUMN IF NOT EXISTS "license_document_url" TEXT,
  ADD COLUMN IF NOT EXISTS "availability_schedule" JSONB,
  ADD COLUMN IF NOT EXISTS "profile_completed" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE IF NOT EXISTS "partner_profiles" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "facility_name" TEXT NOT NULL,
  "facility_type" TEXT NOT NULL DEFAULT 'PHARMACY',
  "license_number" TEXT,
  "address" TEXT,
  "city" TEXT,
  "state" TEXT,
  "contact_person" TEXT,
  "license_document_url" TEXT,
  "availability_schedule" JSONB,
  "profile_completed" BOOLEAN NOT NULL DEFAULT false,
  "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "rejection_reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "partner_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "admin_profiles" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "rbac_role" TEXT NOT NULL DEFAULT 'OPS_DISPATCH',
  "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "invited_by_user_id" UUID,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "admin_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "partner_profiles_user_id_key" ON "partner_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "admin_profiles_user_id_key" ON "admin_profiles"("user_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partner_profiles_user_id_fkey') THEN
    ALTER TABLE "partner_profiles"
      ADD CONSTRAINT "partner_profiles_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'admin_profiles_user_id_fkey') THEN
    ALTER TABLE "admin_profiles"
      ADD CONSTRAINT "admin_profiles_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
