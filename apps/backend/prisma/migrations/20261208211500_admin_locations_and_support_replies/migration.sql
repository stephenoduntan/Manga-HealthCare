-- Admin Location Configuration & Support Ticket Email Replies

ALTER TABLE "support_tickets"
  ADD COLUMN IF NOT EXISTS "admin_reply" TEXT,
  ADD COLUMN IF NOT EXISTS "replied_by_id" UUID,
  ADD COLUMN IF NOT EXISTS "replied_at" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "service_locations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "state" TEXT NOT NULL,
  "cities" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "emergency_number" TEXT,
  "ambulance_number" TEXT,
  "is_general_fallback" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "service_locations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "service_locations_state_key"
  ON "service_locations"("state");

CREATE INDEX IF NOT EXISTS "service_locations_is_active_idx"
  ON "service_locations"("is_active");
