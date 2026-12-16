import { query, command } from "$app/server";
import { sql } from "#lib/server/database/index.js";
import { requireAuth } from "#lib/server/session.js";
import { jsonb } from "#lib/server/builds/queries.js";
import { report } from "#lib/server/report.js";
import { savePreferenceSchema, saveNotificationSchema } from "#lib/schema/settings.js";
import {
  rowToSettings,
  type Profile,
  type SaveResult,
  type Settings,
} from "#lib/types/settings.types.js";

/** The signed-in person's Preferences and Notifications, with defaults filled in for anything not saved yet. */
export const getSettings = query(async (): Promise<Settings> => {
  const user = requireAuth();
  const [row] = await sql`SELECT * FROM user_settings WHERE user_id = ${user.id}`;
  return rowToSettings(row);
});

/** Team and brands for the Profile page. Read only: an admin changes them. */
export const getProfile = query(async (): Promise<Profile> => {
  const user = requireAuth();
  const [profile] = await sql`SELECT team FROM user_profiles WHERE user_id = ${user.id}`;
  const brands = await sql`SELECT brand FROM user_brands WHERE user_id = ${user.id} ORDER BY brand`;
  return { team: (profile?.team as string | null) ?? null, brands: brands.map((row) => row.brand as string) };
});

// One fixed statement per preference. The Neon driver only takes values as ${...} placeholders, never column names,
// so each column is written out here. The key is checked by savePreferenceSchema before this runs.
const SAVE_PREFERENCE = {
  autoSave: (userId: string, value: boolean) => sql`
    INSERT INTO user_settings (user_id, auto_save) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET auto_save = EXCLUDED.auto_save, updated_at = now()`,
  checkBeforeCopy: (userId: string, value: boolean) => sql`
    INSERT INTO user_settings (user_id, check_before_copy) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET check_before_copy = EXCLUDED.check_before_copy, updated_at = now()`,
  datePrefixBuildNames: (userId: string, value: boolean) => sql`
    INSERT INTO user_settings (user_id, date_prefix_build_names) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET date_prefix_build_names = EXCLUDED.date_prefix_build_names, updated_at = now()`,
  startSectionsCollapsed: (userId: string, value: boolean) => sql`
    INSERT INTO user_settings (user_id, start_sections_collapsed) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET start_sections_collapsed = EXCLUDED.start_sections_collapsed, updated_at = now()`,
  defaultBrandFilter: (userId: string, value: string) => sql`
    INSERT INTO user_settings (user_id, default_brand_filter) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET default_brand_filter = EXCLUDED.default_brand_filter, updated_at = now()`,
  defaultPreviewSize: (userId: string, value: string) => sql`
    INSERT INTO user_settings (user_id, default_preview_size) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET default_preview_size = EXCLUDED.default_preview_size, updated_at = now()`,
  buildsView: (userId: string, value: string) => sql`
    INSERT INTO user_settings (user_id, builds_view) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET builds_view = EXCLUDED.builds_view, updated_at = now()`,
  buildsSort: (userId: string, value: string) => sql`
    INSERT INTO user_settings (user_id, builds_sort) VALUES (${userId}, ${value})
    ON CONFLICT (user_id) DO UPDATE SET builds_sort = EXCLUDED.builds_sort, updated_at = now()`,
};

export const savePreference = command(savePreferenceSchema, async ({ key, value }): Promise<SaveResult> => {
  const user = requireAuth();

  try {
    // The schema ties each key to its own value type, so this call is safe. TypeScript can't follow that link.
    await (SAVE_PREFERENCE[key] as (userId: string, value: unknown) => PromiseLike<unknown>)(user.id, value);
    return { ok: true };
  } catch (error) {
    console.error("Failed to save preference", key, error);
    report(error, "settings.savePreference", { key });
    return { ok: false, error: "Couldn't save that. Try again." };
  }
});

export const saveNotification = command(saveNotificationSchema, async ({ group, key, value }): Promise<SaveResult> => {
  const user = requireAuth();

  try {
    // Sets one key inside one group and leaves the rest of the notifications alone.
    await sql`
      INSERT INTO user_settings (user_id, notifications)
      VALUES (${user.id}, ${jsonb({ [group]: { [key]: value } })}::jsonb)
      ON CONFLICT (user_id) DO UPDATE
        SET notifications = jsonb_set(
              user_settings.notifications,
              ARRAY[${group}]::text[],
              COALESCE(user_settings.notifications -> ${group}::text, '{}'::jsonb) || ${jsonb({ [key]: value })}::jsonb,
              true
            ),
            updated_at = now()
    `;
    return { ok: true };
  } catch (error) {
    console.error("Failed to save notification", group, key, error);
    report(error, "settings.saveNotification", { group, key });
    return { ok: false, error: "Couldn't save that. Try again." };
  }
});
