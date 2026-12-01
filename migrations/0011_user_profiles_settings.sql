-- Per-person data that better-auth's "user" table doesn't hold. Name, email and the photo address (image)
-- stay on "user". Safe to run more than once.
--
--   user_profiles  team and role, one row per person. Changed by an admin.
--   user_brands    which brands a person can edit. Rows, not a list, so "who can edit Spirit?" is a query.
--   user_settings  the person's own Preferences and Notifications.
--
-- Times are stored as timestamptz (UTC) and shown in the viewer's time zone, so there is no time zone setting.

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id    text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  team       text,
  -- 'admin' can approve and publish. This is meant to replace the ADMIN_EMAILS list in session.ts.
  role       text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_brands (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  brand   text NOT NULL,
  PRIMARY KEY (user_id, brand)
);
-- "Who can edit this brand?"
CREATE INDEX IF NOT EXISTS user_brands_brand_idx ON user_brands (brand);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id                 text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,

  -- Preferences. Real columns, because there are few of them and the app reads them on every page.
  auto_save               boolean NOT NULL DEFAULT true,
  check_before_copy       boolean NOT NULL DEFAULT true,
  date_prefix_build_names boolean NOT NULL DEFAULT true,
  show_help_tips          boolean NOT NULL DEFAULT true,
  -- 'all' or a brand id
  default_brand_filter    text NOT NULL DEFAULT 'all',
  default_preview_size    text NOT NULL DEFAULT 'desktop' CHECK (default_preview_size IN ('desktop', 'tablet', 'mobile')),

  -- Notifications: { "inApp": { "comments": true, ... }, "email": { "comments": "instant", ... } }.
  -- jsonb, so adding a notification later needs no migration. Missing keys use the defaults in settings.types.ts.
  notifications           jsonb NOT NULL DEFAULT '{}'::jsonb,

  updated_at              timestamptz NOT NULL DEFAULT now()
);

-- Everyone who already has an account gets the defaults without having to open Preferences first. New people
-- get a row the first time they change something, and the code fills in the defaults until then.
INSERT INTO user_settings (user_id)
SELECT id FROM "user"
ON CONFLICT (user_id) DO NOTHING;
