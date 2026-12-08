-- Admin Platform Communications (Announcements, Alerts & Notifications)

CREATE TABLE IF NOT EXISTS "platform_announcements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'ANNOUNCEMENT',
  "target_audience" TEXT NOT NULL DEFAULT 'ALL',
  "send_email" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_by_id" UUID,
  "delivered_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "platform_announcements_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "platform_announcements_target_audience_idx"
  ON "platform_announcements"("target_audience");

CREATE INDEX IF NOT EXISTS "platform_announcements_is_active_idx"
  ON "platform_announcements"("is_active");

CREATE INDEX IF NOT EXISTS "platform_announcements_created_at_idx"
  ON "platform_announcements"("created_at");
