-- Additive migration for Portal Shell Preferences, Comprehensive Patient Bio-Data, and Support Tickets
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "location_state" TEXT DEFAULT 'Lagos';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "location_city" TEXT DEFAULT 'Lagos';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "theme_preference" TEXT NOT NULL DEFAULT 'LIGHT';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_suspended" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "biological_sex" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "marital_status" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "occupation" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "blood_group" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "genotype" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "height_cm" DOUBLE PRECISION;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "weight_kg" DOUBLE PRECISION;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "residential_state" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "residential_city" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "no_known_allergies" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "drug_allergies" JSONB;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "food_allergies" JSONB;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "environmental_allergies" JSONB;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "past_surgeries" JSONB;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "emergency_contact" JSONB;
ALTER TABLE "patient_profiles" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS "support_tickets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "portal_role" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "support_tickets_user_id_idx" ON "support_tickets"("user_id");
CREATE INDEX IF NOT EXISTS "support_tickets_status_idx" ON "support_tickets"("status");
CREATE INDEX IF NOT EXISTS "support_tickets_created_at_idx" ON "support_tickets"("created_at");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_user_id_fkey'
  ) THEN
    ALTER TABLE "support_tickets"
      ADD CONSTRAINT "support_tickets_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
