-- Roles and access, kept on better-auth's "user" table so the signed-in user carries them and the server can
-- check a permission without another query.
--
--   role    viewer | editor | reviewer | lead | admin   (what each can do: lib/types/roles.types.ts)
--   status  active | pending | denied
--           pending = asked for access and waiting for an admin, denied = access removed
--
-- Everyone who already has an account becomes an editor. New accounts start as viewers, so nobody gets more access
-- than an admin gave them. Jamaal is the admin. Safe to run more than once: the existing people are only
-- changed in the step that adds the column, and later runs leave the roles alone.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS role   text NOT NULL DEFAULT 'editor';
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- From here on, new accounts start with the least access.
ALTER TABLE "user" ALTER COLUMN role SET DEFAULT 'viewer';

DO $$ BEGIN
  ALTER TABLE "user" ADD CONSTRAINT user_role_check CHECK (role IN ('viewer', 'editor', 'reviewer', 'lead', 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "user" ADD CONSTRAINT user_status_check CHECK (status IN ('active', 'pending', 'denied'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

UPDATE "user" SET role = 'admin' WHERE lower(email) = 'jamaal.williams@spencergifts.com';

-- The role now lives on "user", so the column added in 0011 goes.
ALTER TABLE user_profiles DROP COLUMN IF EXISTS role;

-- What a person asked for when they requested access, shown to the admin who approves them.
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS requested_team   text;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS requested_brands text[] NOT NULL DEFAULT '{}';
