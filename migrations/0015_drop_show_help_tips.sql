-- The "Show help tips in panels" preference was removed, so its column is no longer used.
-- Run this after the new code is deployed. Safe to run more than once.
ALTER TABLE user_settings DROP COLUMN IF EXISTS show_help_tips;
