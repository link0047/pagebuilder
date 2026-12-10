-- A preference: sections with items in them start closed in the editor's Page structure.
-- Saved on user_settings next to the other preferences. Off by default, which is how the editor has always opened.
-- Where a section was left open or closed in a tab is kept in that tab's session storage, not here.
--
-- Safe to run more than once.

ALTER TABLE user_settings
  ADD COLUMN IF NOT EXISTS start_sections_collapsed boolean NOT NULL DEFAULT false;
