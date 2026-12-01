-- The Builds page remembers how a person last looked at it: list or grid, and the sort order.
-- Saved on user_settings next to the other preferences, so it follows the person to any computer.
-- Search, status filters and the tabs are not saved: they describe what someone is looking for, not how they like to look.
--
-- Safe to run more than once.

ALTER TABLE user_settings
  ADD COLUMN IF NOT EXISTS builds_view text NOT NULL DEFAULT 'list' CHECK (builds_view IN ('list', 'grid')),
  ADD COLUMN IF NOT EXISTS builds_sort text NOT NULL DEFAULT 'updated' CHECK (builds_sort IN ('updated', 'oldest', 'name', 'goes-live'));
