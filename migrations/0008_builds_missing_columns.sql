ALTER TABLE builds ADD COLUMN IF NOT EXISTS is_template boolean NOT NULL DEFAULT false;
ALTER TABLE builds ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE builds ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
