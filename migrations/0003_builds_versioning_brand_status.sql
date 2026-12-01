ALTER TABLE builds ADD COLUMN version integer NOT NULL DEFAULT 1;

ALTER TYPE build_type RENAME VALUE 'custom' TO 'freeform';

ALTER TABLE builds
  ADD COLUMN brand text NOT NULL DEFAULT 'spencers',
  ADD COLUMN status text NOT NULL DEFAULT 'Draft',  -- backfill as 'Live' if existing builds are live
  ADD CONSTRAINT builds_brand_check CHECK (brand IN ('spencers', 'spirit')),
  ADD CONSTRAINT builds_status_check
    CHECK (status IN ('Draft', 'In Review', 'Approved', 'Ready', 'Live'));
ALTER TABLE builds ALTER COLUMN brand DROP DEFAULT;

ALTER TABLE templates
  ADD COLUMN brand text NOT NULL DEFAULT 'spencers',
  ADD CONSTRAINT templates_brand_check CHECK (brand IN ('spencers', 'spirit'));
ALTER TABLE templates ALTER COLUMN brand DROP DEFAULT;

-- Lock heartbeats shouldn't bump updated_at
DROP TRIGGER update_builds_updated_at ON builds;
CREATE TRIGGER update_builds_updated_at
  BEFORE UPDATE OF name, build_type, content, thumbnail_url, brand, status, updated_by ON builds
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_builds_brand_status ON builds(brand, status);
CREATE INDEX idx_templates_brand ON templates(brand);
