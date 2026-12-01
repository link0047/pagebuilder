-- Recent activity on the My account page: your copies and edits, kept for 90 days.
--
--   kind   copy  someone pressed Copy code on the build
--          edit  someone saved changes to the build. At most one row per person per build per hour
--
-- Rows older than 90 days are deleted the next time that person copies or saves (see lib/server/activity.ts).
-- Deleting a build or a person removes their rows. brand is stored so the list doesn't change if the build moves.
--
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS build_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  build_id uuid NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('copy', 'edit')),
  brand text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_build_activity_user_time ON build_activity (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_build_activity_user_build ON build_activity (user_id, build_id, kind, created_at DESC);
