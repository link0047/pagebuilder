-- Freeform builds are the sections alone, with no page around them. The page wrapper is a setting on the build's
-- tree (settings.wrapper, true when missing), so a freeform build that has no setting yet gets it turned off.
-- New freeform builds are saved with it off (createBuild). This brings the ones that already exist in line.
--
-- Safe to run twice: only a build with no wrapper setting is touched. A build that was set either way is left alone.
-- The "updated" trigger is switched off for the update so a change nobody made by hand doesn't move every build to
-- the top of "recently updated". Version history is not touched either, so an old version still opens as it was.

ALTER TABLE builds DISABLE TRIGGER update_builds_updated_at;

UPDATE builds
SET content = jsonb_set(
  content,
  '{settings}',
  COALESCE(content -> 'settings', '{}'::jsonb) || '{"wrapper": false}'::jsonb,
  true
)
WHERE build_type = 'freeform'
  AND content ->> 'type' = 'root'
  AND jsonb_typeof(COALESCE(content -> 'settings', '{}'::jsonb)) = 'object'
  AND (content -> 'settings' -> 'wrapper') IS NULL;

ALTER TABLE builds ENABLE TRIGGER update_builds_updated_at;

-- Templates for freeform builds, the same way
UPDATE templates
SET content = jsonb_set(
  content,
  '{settings}',
  COALESCE(content -> 'settings', '{}'::jsonb) || '{"wrapper": false}'::jsonb,
  true
)
WHERE build_type = 'freeform'
  AND content ->> 'type' = 'root'
  AND jsonb_typeof(COALESCE(content -> 'settings', '{}'::jsonb)) = 'object'
  AND (content -> 'settings' -> 'wrapper') IS NULL;
