import * as v from "valibot";

// Fields that hold a password start with an underscore, so SvelteKit never sends them back to the page
// when a submit fails.
export const updateProfileSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "Enter a display name"),
    v.maxLength(120, "Use 120 characters or fewer")
  ),
});

// Match this to the password rule in your signup schema.
const newPasswordSchema = v.pipe(
  v.string(),
  v.minLength(8, "Use at least 8 characters"),
  v.maxLength(128, "Use 128 characters or fewer")
);

export const changePasswordSchema = v.pipe(
  v.object({
    _currentPassword: v.pipe(v.string(), v.minLength(1, "Enter your current password")),
    _newPassword: newPasswordSchema,
    _confirmPassword: v.pipe(v.string(), v.minLength(1, "Confirm your new password")),
  }),
  v.forward(
    v.partialCheck(
      [["_newPassword"], ["_confirmPassword"]],
      (input) => input._newPassword === input._confirmPassword,
      "The passwords don't match"
    ),
    ["_confirmPassword"]
  ),
  v.forward(
    v.partialCheck(
      [["_currentPassword"], ["_newPassword"]],
      (input) => input._currentPassword !== input._newPassword,
      "Choose a password you haven't used here before"
    ),
    ["_newPassword"]
  )
);

// The page shrinks the photo to a 512 px square before sending it, so a real upload is well under this.
// Raster formats only. data:image/svg+xml can carry scripts.
const MAX_AVATAR_BASE64_LENGTH = 400_000;

export const uploadAvatarSchema = v.object({
  base64: v.pipe(
    v.string(),
    v.maxLength(MAX_AVATAR_BASE64_LENGTH, "That photo is too large"),
    v.regex(/^data:image\/(png|jpeg|webp);base64,/, "Use a PNG, JPEG or WebP photo")
  ),
});

export const signOutDeviceSchema = v.object({ id: v.pipe(v.string(), v.minLength(1), v.maxLength(200)) });

export const ACTIVITY_FILTERS = ["all", "copy", "edit"] as const;

export const recentActivitySchema = v.object({
  filter: v.optional(v.picklist(ACTIVITY_FILTERS), "all"),
  // How many rows have been shown already. The next page starts after them.
  offset: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)), 0),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50)), 10),
});

export const logCopySchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
