-- Saved sections are snapshots with no versions. Saving a section from a build copies it. Inserting one
-- copies it again. Editing the copy never changes the saved section, and editing the saved section
-- never changes a copy. build_section_usages stays, so the library can still show where one was used.
--
-- Drops what only versions needed: the published history, the published version number, the unpublished
-- draft, and source_version on the usage rows (there is no newer version to be behind).
-- `revision` stays, as the counter that stops two people editing the same section from overwriting
-- each other. Safe to run twice.

DROP TABLE IF EXISTS saved_section_versions;

-- If a section has an unpublished draft, it is the newest content. Keep it as the content before the
-- column goes, so nobody loses edits.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'saved_sections' AND column_name = 'draft_content'
  ) THEN
    UPDATE saved_sections SET content = draft_content WHERE draft_content IS NOT NULL;
  END IF;
END $$;

ALTER TABLE saved_sections DROP COLUMN IF EXISTS draft_content;
ALTER TABLE saved_sections DROP COLUMN IF EXISTS current_version;
ALTER TABLE build_section_usages DROP COLUMN IF EXISTS source_version;
