-- Asking to edit a build someone else is editing, and taking one over.
--
--   status  pending     waiting for the person editing. Open for two minutes (expires_at), then it counts as unanswered
--           accepted    they said yes, saved their changes and let go of the lock
--           declined    they said not now
--           cancelled   the person asking withdrew it
--           superseded  the build went to someone else (another request was accepted, or an admin took over)
--           taken_over  an admin took the build over. requested_by is the admin, holder_id the person who lost it.
--                       No request came first; the row is the record, and how the person who lost it finds out
--
-- holder_id is who held the lock when the row was made. Deleting a build or a person removes their rows
-- (holder_id is only cleared, so the record of a take-over survives the person who lost the build).
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS build_edit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  requested_by text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  holder_id text REFERENCES "user"(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'superseded', 'taken_over')),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  expires_at timestamptz NOT NULL DEFAULT NOW() + INTERVAL '2 minutes',
  responded_at timestamptz
);

-- One open request per person per build. Asking again while one is open does nothing.
CREATE UNIQUE INDEX IF NOT EXISTS idx_build_edit_requests_one_pending
  ON build_edit_requests (build_id, requested_by) WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_build_edit_requests_build ON build_edit_requests (build_id, created_at DESC);
