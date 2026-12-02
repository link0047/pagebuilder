import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, isAdmin, requireCan } from "#lib/server/session.js";
import { withErrors } from "#lib/server/errors.js";
import { jsonb } from "#lib/server/builds/queries.js";
import { nameMatch } from "#lib/server/search.js";
import {
  archiveSavedSectionSchema,
  createSavedSectionSchema,
  deleteSavedSectionSchema,
  duplicateSavedSectionSchema,
  getSavedSectionSchema,
  listSavedSectionsSchema,
  renameSavedSectionSchema,
  savedSectionTypesSchema,
  setSavedSectionSharingSchema,
  updateSavedSectionSchema,
} from "#lib/schema/saved-sections.js";
import type { SavedSectionDetail, SavedSectionListItem, SavedSectionUsage } from "#lib/types/builds.types.js";

// A saved section is a snapshot. Inserting one into a build copies its content and stamps the copy with
// { savedSection: { id } }, which is only used to list where it was inserted ("Used in N builds"). The copy
// and the saved section never change each other: editing either leaves the other alone.

const SORTS = {
  name: sql`s.name ASC`,
  type: sql`s.section_type ASC, s.name ASC`,
  updated: sql`s.updated_at DESC`,
  used: sql`used_in_builds DESC, s.name ASC`,
} as const;

type User = ReturnType<typeof requireAuth>;

// Explains why an owner-only UPDATE matched no rows.
async function failEdit(id: string, user: User): Promise<never> {
  const [row] = await sql`SELECT created_by FROM saved_sections WHERE id = ${id}`;
  if (!row) error(404, "Saved section not found");
  if (row.created_by !== user.id && !isAdmin(user)) {
    error(403, "Only the owner or an admin can change this section");
  }
  error(409, "This section was changed by someone else");
}

// Library list with usage counts. Excludes archived rows and other people's private sections.
export const getSavedSections = query(
  listSavedSectionsSchema,
  async ({ brand, sectionType, ownerId, visibility, q, unusedOnly, sort = "updated", limit = 100 }) => {
    const user = requireAuth();
    return (await sql`
      SELECT
        s.id, s.name, s.section_type, s.brand, s.visibility, s.thumbnail_url,
        to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
        u.name AS author,
        COUNT(DISTINCT bu.build_id)::int AS used_in_builds
      FROM saved_sections s
      LEFT JOIN "user" u ON u.id = s.created_by
      LEFT JOIN build_section_usages bu ON bu.saved_section_id = s.id
      WHERE s.archived_at IS NULL
        AND (s.visibility = 'brand' OR s.created_by = ${user.id})
        AND ${brand ? sql`s.brand = ${brand}` : sql`TRUE`}
        AND ${sectionType ? sql`s.section_type = ${sectionType}` : sql`TRUE`}
        AND ${ownerId ? sql`s.created_by = ${ownerId}` : sql`TRUE`}
        AND ${visibility ? sql`s.visibility = ${visibility}` : sql`TRUE`}
        AND ${q ? sql`(${nameMatch(sql`s.name`, q)} OR ${nameMatch(sql`s.section_type`, q)})` : sql`TRUE`}
        AND ${unusedOnly ? sql`NOT EXISTS (SELECT 1 FROM build_section_usages x WHERE x.saved_section_id = s.id)` : sql`TRUE`}
      GROUP BY s.id, u.name
      ORDER BY ${SORTS[sort]}
      LIMIT ${limit}
    `) as unknown as SavedSectionListItem[];
  },
);

// Section types with counts, for the type filter and for grouping.
export const getSavedSectionTypes = query(savedSectionTypesSchema, async ({ brand }) => {
  const user = requireAuth();
  return (await sql`
    SELECT s.section_type, COUNT(*)::int AS count
    FROM saved_sections s
    WHERE s.archived_at IS NULL
      AND (s.visibility = 'brand' OR s.created_by = ${user.id})
      AND ${brand ? sql`s.brand = ${brand}` : sql`TRUE`}
    GROUP BY s.section_type
    ORDER BY s.section_type
  `) as unknown as { section_type: string; count: number }[];
});

// Detail view: the content for the preview and for inserting, the revision an edit is checked against, and
// the "Used in N builds" list.
export const getSavedSection = query(getSavedSectionSchema, async ({ id }) => {
  const user = requireAuth();

  const [section] = await sql`
    SELECT
      s.id, s.name, s.section_type, s.brand, s.visibility, s.thumbnail_url,
      s.content, s.revision, s.created_by,
      to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
      u.name AS author
    FROM saved_sections s
    LEFT JOIN "user" u ON u.id = s.created_by
    WHERE s.id = ${id}
      AND (s.visibility = 'brand' OR s.created_by = ${user.id})
  `;
  if (!section) error(404, "Saved section not found");

  const usages = (await sql`
    SELECT b.id AS build_id, b.name AS build_name, b.status AS build_status
    FROM build_section_usages bu
    JOIN builds b ON b.id = bu.build_id
    WHERE bu.saved_section_id = ${id}
    ORDER BY b.updated_at DESC
  `) as unknown as SavedSectionUsage[];

  return { ...section, usages } as unknown as SavedSectionDetail;
});

// "Save to library". Copies the section; the source build is not connected to the new entry.
export const createSavedSection = command(
  createSavedSectionSchema,
  async ({ name, sectionType, brand, visibility, content, thumbnailUrl }) => {
    const user = requireCan("edit");
    return withErrors("Failed to save section", async () => {
      const [row] = await sql`
        INSERT INTO saved_sections
          (name, section_type, brand, visibility, thumbnail_url, content, created_by, updated_by)
        VALUES
          (${name}, ${sectionType}, ${brand}, ${visibility ?? "private"}, ${thumbnailUrl ?? null},
           ${jsonb(content)}::jsonb, ${user.id}, ${user.id})
        RETURNING id, name
      `;
      return row as { id: string; name: string };
    });
  },
);

export const renameSavedSection = command(renameSavedSectionSchema, async ({ id, name }) => {
  const user = requireCan("edit");
  return withErrors("Failed to rename section", async () => {
    const rows = await sql`
      UPDATE saved_sections
      SET name = ${name}, updated_by = ${user.id}
      WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
      RETURNING id, name
    `;
    if (rows.length === 0) await failEdit(id, user);
    return rows[0];
  });
});

export const setSavedSectionSharing = command(
  setSavedSectionSharingSchema,
  async ({ id, visibility }) => {
    const user = requireCan("edit");
    return withErrors("Failed to update sharing", async () => {
      const rows = await sql`
        UPDATE saved_sections
        SET visibility = ${visibility}, updated_by = ${user.id}
        WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
        RETURNING id, visibility
      `;
      if (rows.length === 0) await failEdit(id, user);
      return rows[0];
    });
  },
);

// Copies the content into a new private section owned by the caller.
export const duplicateSavedSection = command(duplicateSavedSectionSchema, async ({ id }) => {
  const user = requireCan("edit");
  return withErrors("Failed to duplicate section", async () => {
    const [src] = await sql`
      SELECT name, section_type, brand, thumbnail_url, content
      FROM saved_sections
      WHERE id = ${id} AND (visibility = 'brand' OR created_by = ${user.id})
    `;
    if (!src) error(404, "Saved section not found");

    const [row] = await sql`
      INSERT INTO saved_sections
        (name, section_type, brand, visibility, thumbnail_url, content, created_by, updated_by)
      VALUES
        (${`${src.name} (Copy)`}, ${src.section_type}, ${src.brand}, 'private', ${src.thumbnail_url},
         ${jsonb(src.content)}::jsonb, ${user.id}, ${user.id})
      RETURNING id, name
    `;
    return row as { id: string; name: string };
  });
});

// Saves the focused section editor's content. Checked against `revision`, so two people editing the
// same section can't silently overwrite each other. Builds that already hold a copy are not affected.
export const updateSavedSection = command(
  updateSavedSectionSchema,
  async ({ id, baseRevision, content, thumbnailUrl }) => {
    const user = requireCan("edit");
    return withErrors("Failed to save section", async () => {
      const rows = await sql`
        UPDATE saved_sections
        SET content = ${jsonb(content)}::jsonb,
            revision = revision + 1,
            thumbnail_url = COALESCE(${thumbnailUrl ?? null}, thumbnail_url),
            updated_by = ${user.id}
        WHERE id = ${id}
          AND revision = ${baseRevision}
          AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
        RETURNING revision
      `;
      if (rows.length === 0) await failEdit(id, user);
      return rows[0] as { revision: number };
    });
  },
);

// Hides the section from the library. Builds that hold a copy are unaffected.
export const archiveSavedSection = command(archiveSavedSectionSchema, async ({ id, archived }) => {
  const user = requireCan("edit");
  return withErrors("Failed to archive section", async () => {
    const rows = await sql`
      UPDATE saved_sections
      SET archived_at = ${archived ? sql`NOW()` : sql`NULL`}, updated_by = ${user.id}
      WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
      RETURNING id
    `;
    if (rows.length === 0) await failEdit(id, user);
    return { success: true };
  });
});

// Usage rows cascade away. Builds keep their copy; the stamp on it points at a missing section, which is
// treated as a plain section.
export const deleteSavedSection = command(deleteSavedSectionSchema, async ({ id }) => {
  const user = requireCan("edit");
  return withErrors("Failed to delete section", async () => {
    const rows = await sql`
      DELETE FROM saved_sections
      WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
      RETURNING id
    `;
    if (rows.length === 0) await failEdit(id, user);
    return { success: true };
  });
});
