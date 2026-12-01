CREATE TABLE saved_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  section_type text NOT NULL,                  -- component key, e.g. "featured-categories"
  brand text NOT NULL CHECK (brand IN ('spencers', 'spirit')),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'brand')),
  thumbnail_url text,
  content jsonb NOT NULL,                      -- currently published content
  current_version integer NOT NULL DEFAULT 1,  -- published version
  draft_content jsonb,                         -- unpublished edits, NULL when none
  revision integer NOT NULL DEFAULT 1,         -- concurrency counter for draft saves
  archived_at timestamptz,
  created_by text REFERENCES "user"(id) ON DELETE SET NULL,
  updated_by text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE saved_section_versions (
  saved_section_id uuid NOT NULL REFERENCES saved_sections(id) ON DELETE CASCADE,
  version integer NOT NULL,
  content jsonb NOT NULL,
  published_by text REFERENCES "user"(id) ON DELETE SET NULL,
  published_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  PRIMARY KEY (saved_section_id, version)
);

-- Derived index of where sections were inserted. builds.content stays the source of truth.
CREATE TABLE build_section_usages (
  build_id uuid NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  node_id text NOT NULL,
  saved_section_id uuid NOT NULL REFERENCES saved_sections(id) ON DELETE CASCADE,
  source_version integer NOT NULL,
  PRIMARY KEY (build_id, node_id)
);

CREATE INDEX idx_build_section_usages_section ON build_section_usages(saved_section_id);
CREATE INDEX idx_saved_sections_brand_type ON saved_sections(brand, section_type);
CREATE INDEX idx_saved_sections_created_by ON saved_sections(created_by);

CREATE TRIGGER update_saved_sections_updated_at BEFORE UPDATE ON saved_sections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
