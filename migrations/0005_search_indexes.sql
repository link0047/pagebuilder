CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_builds_name_trgm ON builds USING gin (name gin_trgm_ops);
CREATE INDEX idx_templates_name_trgm ON templates USING gin (name gin_trgm_ops);
CREATE INDEX idx_saved_sections_name_trgm ON saved_sections USING gin (name gin_trgm_ops);
