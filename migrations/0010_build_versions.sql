-- Version history. One row per snapshot of a build's content, written by the save and status endpoints.
-- builds.content stays the live draft and builds.version stays the concurrency counter; this table only records
-- what the build looked like at moments worth going back to.
--
--   kind   created  the first save of a new build
--          earlier  the state a build had when this table was added (backfilled below)
--          auto     an auto-save. Saves within 5 minutes by the same person share one row, which is updated in place,
--                   and unnamed ones are deleted after 90 days
--          manual   Save now / Ctrl S, or Save and exit
--          status   a status change (In Review, Approved ...). Content is the same as the version before it
--          restore  an earlier version was restored. It is a new version, so nothing is rewritten
--   name   set when someone names the version. Named versions are never deleted automatically
--
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS build_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  -- The builds.version this snapshot matches. Unique per build, so a version is addressed by its number.
  version integer NOT NULL,
  kind text NOT NULL,
  name text,
  -- One line about what changed, for example: Changed Hero and 3 more
  summary text,
  status text,
  content jsonb NOT NULL,
  created_by text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  -- Moves forward while an auto-save row is reused. This is the time shown in the list.
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT build_versions_kind_check CHECK (kind IN ('created', 'earlier', 'auto', 'manual', 'status', 'restore')),
  CONSTRAINT build_versions_name_check CHECK (name IS NULL OR char_length(name) BETWEEN 1 AND 100)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_build_versions_build_version ON build_versions (build_id, version);
CREATE INDEX IF NOT EXISTS idx_build_versions_build_updated ON build_versions (build_id, updated_at DESC);
-- For deleting old unnamed auto-saves.
CREATE INDEX IF NOT EXISTS idx_build_versions_prune ON build_versions (build_id, created_at) WHERE kind = 'auto' AND name IS NULL;

-- Give every existing build a first entry, so its history starts with what it looks like today.
INSERT INTO build_versions (build_id, version, kind, status, content, created_by, created_at, updated_at)
SELECT b.id, b.version, 'earlier', b.status, b.content, COALESCE(b.updated_by, b.created_by), b.updated_at, b.updated_at
FROM builds b
WHERE b.deleted_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM build_versions v WHERE v.build_id = b.id);
