import * as v from "valibot";
import { SAVED_SECTION_SORTS, SAVED_SECTION_VISIBILITIES } from "#lib/types/builds.types.ts";
import {
  brandSchema,
  contentSchema,
  searchTextSchema,
  thumbnailUrlSchema,
  uuidSchema
} from "#lib/schema/builds.ts";

const nameSchema = v.pipe(v.string(), v.trim(), v.minLength(1, "Name is required"), v.maxLength(120));
const visibilitySchema = v.picklist(SAVED_SECTION_VISIBILITIES);

// Component key. Replace the regex with a picklist of your component registry when you can.
const sectionTypeSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(64),
  v.regex(/^[a-z0-9-]+$/, "Invalid section type")
);

const revisionSchema = v.pipe(v.number(), v.integer(), v.minValue(1));

const idOnly = v.object({ id: uuidSchema });

export const getSavedSectionSchema = idOnly;
export const duplicateSavedSectionSchema = idOnly;
export const deleteSavedSectionSchema = idOnly;
export const getSavedSectionVersionsSchema = idOnly;

export const createSavedSectionSchema = v.object({
  name: nameSchema,
  sectionType: sectionTypeSchema,
  brand: brandSchema,
  visibility: v.optional(visibilitySchema),
  content: contentSchema,
  thumbnailUrl: v.optional(thumbnailUrlSchema)
});

export const listSavedSectionsSchema = v.optional(
  v.object({
    brand: v.optional(brandSchema),
    sectionType: v.optional(sectionTypeSchema),
    ownerId: v.optional(v.string()),
    visibility: v.optional(visibilitySchema),
    q: v.optional(searchTextSchema),
    unusedOnly: v.optional(v.boolean()),
    sort: v.optional(v.picklist(SAVED_SECTION_SORTS)),
    limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200)))
  }),
  {}
);

export const savedSectionTypesSchema = v.optional(
  v.object({
    brand: v.optional(brandSchema)
  }),
  {}
);

export const renameSavedSectionSchema = v.object({
  id: uuidSchema,
  name: nameSchema
});

export const setSavedSectionSharingSchema = v.object({
  id: uuidSchema,
  visibility: visibilitySchema
});

export const saveSectionDraftSchema = v.object({
  id: uuidSchema,
  baseRevision: revisionSchema,
  content: contentSchema
});

export const publishSavedSectionSchema = v.object({
  id: uuidSchema,
  baseRevision: revisionSchema,
  thumbnailUrl: v.optional(thumbnailUrlSchema)
});

export const archiveSavedSectionSchema = v.object({
  id: uuidSchema,
  archived: v.boolean()
});
