-- Templates get a revision counter, the way saved sections have one. Saving a template in the editor sends the
-- revision it was opened at (baseRevision), and the save is refused if someone else saved in between, so two people
-- editing the same template can't silently overwrite each other.
--
-- Existing templates start at revision 1. Safe to run twice.

ALTER TABLE templates ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
