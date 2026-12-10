import * as v from "valibot";
import {
  BRAND_FILTERS,
  EMAIL_NOTIFICATION_OPTIONS,
  IN_APP_NOTIFICATIONS,
  BUILD_SORTS,
  BUILD_VIEWS,
  PREVIEW_SIZES,
  type EmailNotification,
} from "#lib/types/settings.types.js";

// One preference at a time, because each control saves as soon as it changes. The key decides which values are allowed.
export const savePreferenceSchema = v.variant("key", [
  v.object({ key: v.literal("autoSave"), value: v.boolean() }),
  v.object({ key: v.literal("checkBeforeCopy"), value: v.boolean() }),
  v.object({ key: v.literal("datePrefixBuildNames"), value: v.boolean() }),
  v.object({ key: v.literal("startSectionsCollapsed"), value: v.boolean() }),
  v.object({ key: v.literal("defaultBrandFilter"), value: v.picklist(BRAND_FILTERS) }),
  v.object({ key: v.literal("defaultPreviewSize"), value: v.picklist(PREVIEW_SIZES) }),
  v.object({ key: v.literal("buildsView"), value: v.picklist(BUILD_VIEWS) }),
  v.object({ key: v.literal("buildsSort"), value: v.picklist(BUILD_SORTS) }),
]);

const emailVariants = (Object.keys(EMAIL_NOTIFICATION_OPTIONS) as EmailNotification[]).map((key) =>
  v.object({
    group: v.literal("email"),
    key: v.literal(key),
    value: v.picklist(EMAIL_NOTIFICATION_OPTIONS[key] as readonly string[]),
  })
);

export const saveNotificationSchema = v.union([
  v.object({ group: v.literal("inApp"), key: v.picklist(IN_APP_NOTIFICATIONS), value: v.boolean() }),
  ...emailVariants,
]);
