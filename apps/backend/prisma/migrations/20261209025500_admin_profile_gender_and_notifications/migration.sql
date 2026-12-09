-- Admin Profile Gender & Role-Based Operational Notification Preferences

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "gender" TEXT;

ALTER TABLE "admin_profiles"
  ADD COLUMN IF NOT EXISTS "notification_preferences" JSONB;
