-- Per-build review settings, shown in Build settings > Review. One jsonb column, because the four values are
-- always read and written together:
--   requireApproval  a named approver must approve before the build is Ready
--   approverIds      user ids, chosen from people an admin marked as approvers
--   quorum           'any' (one approver is enough) or 'all'
--   resetOnChange    editing the page clears earlier approvals
-- Safe to run more than once.

ALTER TABLE builds
  ADD COLUMN IF NOT EXISTS review_settings jsonb NOT NULL
  DEFAULT '{"requireApproval": false, "approverIds": [], "quorum": "any", "resetOnChange": false}'::jsonb;
