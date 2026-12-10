import * as v from "valibot";
import { IMAGE_PROTOCOLS, isSafeUrl } from "#lib/utils/url.ts";
import { BRAND_IDS, BUILD_STATUSES, PAGE_TYPES } from "#lib/types/builds.types.ts";

// Page types come from builds.types.ts so the schema, the TS type and the DB enum stay in step.
export const buildTypeSchema = v.picklist(PAGE_TYPES);
export type BuildType = v.InferOutput<typeof buildTypeSchema>;

export const brandSchema = v.picklist(BRAND_IDS);
export const buildStatusSchema = v.picklist(BUILD_STATUSES);

export const uuidSchema = v.pipe(v.string(), v.uuid());

// Page content (the RootNode tree). One definition for all four create/update
// endpoints, so the registry-driven validator can replace it in one place.
export const contentSchema = v.record(v.string(), v.unknown());

// v.url() accepts any protocol the URL parser knows, including javascript:.
// Thumbnails are images, so they must be absolute http(s) URLs.
export const thumbnailUrlSchema = v.pipe(
  v.string(),
  v.url("Must be a valid URL"),
  v.check(
    (value) => isSafeUrl(value, { allowRelative: false, protocols: IMAGE_PROTOCOLS }),
    "Thumbnail must be an http or https URL"
  )
);

// Search text. Trimmed so a box containing only spaces counts as empty.
export const searchTextSchema = v.pipe(v.string(), v.trim(), v.maxLength(100));

// Keyset cursor: the (created_at, id) of the last row from the previous page.
const cursorSchema = v.object({
  created_at: v.string(),
  id: uuidSchema
});

export const listBuildsSchema = v.optional(
  v.object({
    cursor: v.optional(cursorSchema),
    limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100))),
    q: v.optional(searchTextSchema),
    authorId: v.optional(v.string()),
    brand: v.optional(brandSchema),
    status: v.optional(buildStatusSchema),
    buildType: v.optional(buildTypeSchema),
    dateField: v.optional(v.picklist(["created", "updated"])),
    // from is inclusive, to is exclusive. The client sends local day boundaries as ISO timestamps.
    from: v.optional(v.pipe(v.string(), v.isoTimestamp())),
    to: v.optional(v.pipe(v.string(), v.isoTimestamp()))
  }),
  {}
);

export const getBuildSchema = v.object({
  id: uuidSchema
});

export const recentBuildsSchema = v.optional(
  v.object({
    limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50)), 5)
  }),
  { limit: 5 }
);

export const createBuildSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1, "Name is required"), v.maxLength(255)),
  buildType: buildTypeSchema,
  brand: brandSchema,
  content: v.optional(contentSchema, {}),
  thumbnailUrl: v.optional(thumbnailUrlSchema),
  goesLiveAt: v.optional(v.pipe(v.string(), v.isoTimestamp()))
});

export const updateBuildSchema = v.object({
  id: uuidSchema,
  // The version this edit was based on. A save only applies if the row is still at this version.
  baseVersion: v.pipe(v.number(), v.integer(), v.minValue(1)),
  name: v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(255))),
  buildType: v.optional(buildTypeSchema),
  brand: v.optional(brandSchema),
  content: v.optional(contentSchema),
  thumbnailUrl: v.optional(thumbnailUrlSchema),
  // Where the save came from. Auto-saves in the same stretch of editing share one history entry; a manual save gets its own.
  source: v.optional(v.picklist(["auto", "manual"]), "auto")
});

// Thumbnails are regenerated after every save and don't take part in version checks.
export const setBuildThumbnailSchema = v.object({
  id: uuidSchema,
  thumbnailUrl: thumbnailUrlSchema
});

// Where a build's picture failed, so the server log shows it. The picture is a screenshot, an upload and a save,
// and a failure in any of them is otherwise only in that person's browser console.
export const THUMBNAIL_FAILURE_STAGES = ["screenshot", "upload", "save"] as const;
export const reportThumbnailFailureSchema = v.object({
  buildId: uuidSchema,
  stage: v.picklist(THUMBNAIL_FAILURE_STAGES, "Invalid stage"),
  message: v.pipe(v.string(), v.maxLength(300)),
});

// Status goes through its own command so it can check transitions and roles.
export const setBuildStatusSchema = v.object({
  id: uuidSchema,
  baseVersion: v.pipe(v.number(), v.integer(), v.minValue(1)),
  status: buildStatusSchema
});

export const createTemplateSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1, "Name is required"), v.maxLength(255)),
  description: v.optional(v.pipe(v.string(), v.maxLength(500))),
  buildType: buildTypeSchema,
  brand: brandSchema,
  content: contentSchema,
  thumbnailUrl: v.optional(thumbnailUrlSchema)
});

export const updateTemplateSchema = v.object({
  id: uuidSchema,
  // The revision the template was opened at. A save made on an older one is refused.
  baseRevision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  name: v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(255))),
  description: v.optional(v.pipe(v.string(), v.maxLength(500))),
  buildType: v.optional(buildTypeSchema),
  brand: v.optional(brandSchema),
  content: v.optional(contentSchema),
  thumbnailUrl: v.optional(thumbnailUrlSchema)
});

export const listTemplatesSchema = v.optional(
  v.object({
    brand: v.optional(brandSchema),
    q: v.optional(searchTextSchema)
  }),
  {}
);

export const setBuildArchivedSchema = v.object({
  id: uuidSchema,
  archived: v.boolean()
});

export const deleteBuildSchema = v.object({
  id: uuidSchema
});

export const deleteTemplateSchema = v.object({
  id: uuidSchema
});

export const duplicateBuildSchema = v.object({
  id: uuidSchema
});

export const lockBuildSchema = v.object({
  id: uuidSchema
});

// Length of the base64 string, not the decoded image. About 1.5 MB decoded.
// Raise it if real thumbnails are larger.
const MAX_THUMBNAIL_BASE64_LENGTH = 2_000_000;

/** Where thumbnails may be stored: build thumbnails and template thumbnails. */
export const THUMBNAIL_FOLDERS = ["builds", "templates"] as const;

export const uploadThumbnailSchema = v.object({
  buildId: uuidSchema,
  // A fixed list, not free text. The file is stored at folder/buildId, so a free folder let someone write over
  // another path, such as avatars/<someone's id>. Avatars have their own upload and path.
  folder: v.picklist(THUMBNAIL_FOLDERS, "Invalid folder"),
  // Raster formats only. data:image/svg+xml can carry scripts.
  base64: v.pipe(
    v.string(),
    v.maxLength(MAX_THUMBNAIL_BASE64_LENGTH),
    v.regex(/^data:image\/(png|jpeg|webp);base64,/, "Thumbnail must be a PNG, JPEG or WebP image")
  ),
});

// Asking to edit a build someone else is editing. These take the id of a request.
export const editRequestIdSchema = v.object({
  id: uuidSchema
});

export const respondToEditRequestSchema = v.object({
  id: uuidSchema,
  accept: v.boolean()
});
