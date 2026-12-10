import { BRAND_IDS } from "#lib/types/builds.types.js";

// ── Preferences ──────────────────────────────────────────────────────────────

export const PREVIEW_SIZES = ["desktop", "tablet", "mobile"] as const;
export type PreviewSize = (typeof PREVIEW_SIZES)[number];

export const BRAND_FILTERS = ["all", ...BRAND_IDS] as const;
export type BrandFilter = (typeof BRAND_FILTERS)[number];

export const BUILD_VIEWS = ["list", "grid"] as const;
export type BuildView = (typeof BUILD_VIEWS)[number];

// The same keys as SortKey in build-filters.ts.
export const BUILD_SORTS = ["updated", "oldest", "name", "goes-live"] as const;
export type BuildSort = (typeof BUILD_SORTS)[number];

export type Preferences = {
  autoSave: boolean;
  checkBeforeCopy: boolean;
  datePrefixBuildNames: boolean;
  /** Sections with items in them start closed in the Page structure. Where a build was left in this tab wins. */
  startSectionsCollapsed: boolean;
  defaultBrandFilter: BrandFilter;
  defaultPreviewSize: PreviewSize;
  /** The Builds page's last view and sort. Saved by the page itself, with no control on Preferences. */
  buildsView: BuildView;
  buildsSort: BuildSort;
};

export const DEFAULT_PREFERENCES: Preferences = {
  autoSave: true,
  checkBeforeCopy: true,
  datePrefixBuildNames: true,
  startSectionsCollapsed: false,
  defaultBrandFilter: "all",
  defaultPreviewSize: "desktop",
  buildsView: "list",
  buildsSort: "updated",
};

/** The column each preference is saved in. */
export const PREFERENCE_COLUMNS = {
  autoSave: "auto_save",
  checkBeforeCopy: "check_before_copy",
  datePrefixBuildNames: "date_prefix_build_names",
  startSectionsCollapsed: "start_sections_collapsed",
  defaultBrandFilter: "default_brand_filter",
  defaultPreviewSize: "default_preview_size",
  buildsView: "builds_view",
  buildsSort: "builds_sort",
} as const satisfies Record<keyof Preferences, string>;

// ── Notifications ────────────────────────────────────────────────────────────

/** In the app: on or off. */
export const IN_APP_NOTIFICATIONS = [
  "editRequests",
  "lockReleased",
  "comments",
  "reviews",
  "changedAfterApproval",
  "editsToCreated",
] as const;
export type InAppNotification = (typeof IN_APP_NOTIFICATIONS)[number];

/** Email: each notification allows only the choices that make sense for it. */
export const EMAIL_NOTIFICATION_OPTIONS = {
  comments: ["instant", "daily", "off"],
  // Only ever a once-a-day summary.
  editsToMine: ["daily", "off"],
  buildLive: ["instant", "off"],
  // A reminder, so it is on or off. It never publishes anything.
  goLiveReminder: ["on", "off"],
} as const;
export type EmailNotification = keyof typeof EMAIL_NOTIFICATION_OPTIONS;
export type EmailChoice<K extends EmailNotification = EmailNotification> = (typeof EMAIL_NOTIFICATION_OPTIONS)[K][number];

export type Notifications = {
  inApp: Record<InAppNotification, boolean>;
  email: { [K in EmailNotification]: EmailChoice<K> };
};

export const DEFAULT_NOTIFICATIONS: Notifications = {
  inApp: {
    editRequests: true,
    lockReleased: true,
    comments: true,
    reviews: true,
    changedAfterApproval: true,
    editsToCreated: false,
  },
  email: { comments: "instant", editsToMine: "off", buildLive: "off", goLiveReminder: "on" },
};

export type Settings = { preferences: Preferences; notifications: Notifications };

export type Profile = { team: string | null; brands: string[] };

export type SaveResult = { ok: boolean; error?: string };

// ── Reading what is stored ───────────────────────────────────────────────────

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Stored notifications with the defaults filled in. A missing key, an unknown key or a value that is no longer
 * allowed falls back to the default, so an old row never breaks the page after a notification is added or renamed.
 */
export function mergeNotifications(stored: unknown): Notifications {
  const source = isObject(stored) ? stored : {};
  const inApp = isObject(source.inApp) ? source.inApp : {};
  const email = isObject(source.email) ? source.email : {};

  const result: Notifications = structuredClone(DEFAULT_NOTIFICATIONS);
  for (const key of IN_APP_NOTIFICATIONS) {
    if (typeof inApp[key] === "boolean") result.inApp[key] = inApp[key];
  }
  for (const key of Object.keys(EMAIL_NOTIFICATION_OPTIONS) as EmailNotification[]) {
    const options: readonly unknown[] = EMAIL_NOTIFICATION_OPTIONS[key];
    if (options.includes(email[key])) (result.email as Record<string, unknown>)[key] = email[key];
  }
  return result;
}

/** A row from user_settings (or none) as the Settings the page uses. */
export function rowToSettings(row: Record<string, unknown> | undefined): Settings {
  const preferences: Preferences = { ...DEFAULT_PREFERENCES };
  if (row) {
    for (const [key, column] of Object.entries(PREFERENCE_COLUMNS) as [keyof Preferences, string][]) {
      const value = row[column];
      if (typeof DEFAULT_PREFERENCES[key] === "boolean" && typeof value === "boolean") {
        (preferences as Record<string, unknown>)[key] = value;
      }
    }
    if ((BRAND_FILTERS as readonly unknown[]).includes(row.default_brand_filter)) {
      preferences.defaultBrandFilter = row.default_brand_filter as BrandFilter;
    }
    if ((PREVIEW_SIZES as readonly unknown[]).includes(row.default_preview_size)) {
      preferences.defaultPreviewSize = row.default_preview_size as PreviewSize;
    }
    if ((BUILD_VIEWS as readonly unknown[]).includes(row.builds_view)) {
      preferences.buildsView = row.builds_view as BuildView;
    }
    if ((BUILD_SORTS as readonly unknown[]).includes(row.builds_sort)) {
      preferences.buildsSort = row.builds_sort as BuildSort;
    }
  }
  return { preferences, notifications: mergeNotifications(row?.notifications) };
}
