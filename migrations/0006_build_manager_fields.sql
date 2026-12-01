-- Fields the builds page shows beyond what 0004 added: CMS copy tracking, go-live date,
-- archive and soft delete.

ALTER TABLE builds
  ADD COLUMN last_copied_to_cms_at timestamptz,
  -- builds.version at the moment of the last copy. "Changes since copy" is version - cms_copied_version,
  -- so no trigger has to count saves.
  ADD COLUMN cms_copied_version    integer,
  ADD COLUMN goes_live_at          timestamptz,
  ADD COLUMN archived_at           timestamptz,
  ADD COLUMN deleted_at            timestamptz;

-- A copy time and a copied version go together.
ALTER TABLE builds
  ADD CONSTRAINT builds_cms_copy_check
  CHECK ((last_copied_to_cms_at IS NULL) = (cms_copied_version IS NULL));

-- The 0004 trigger only fires for name, build_type, content, thumbnail_url, brand, status and updated_by,
-- so setting these columns does not bump version or updated_at. That is intended: copying to the CMS,
-- archiving or scheduling a go-live date is not an edit, and must not make an open editor look stale.

-- Lists only show live rows, newest first. Deleted rows stay for a restore window.
CREATE INDEX idx_builds_active_created
  ON builds (created_at DESC, id DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_builds_goes_live_at
  ON builds (goes_live_at)
  WHERE goes_live_at IS NOT NULL AND deleted_at IS NULL;

CREATE INDEX idx_builds_deleted_at
  ON builds (deleted_at)
  WHERE deleted_at IS NOT NULL;
