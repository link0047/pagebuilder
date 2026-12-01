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
  getSavedSectionVersionsSchema,
  listSavedSectionsSchema,
  publishSavedSectionSchema,
  renameSavedSectionSchema,
  saveSectionDraftSchema,
  savedSectionTypesSchema,
  setSavedSectionSharingSchema,
} from "#lib/schema/saved-sections.js";
import type {
  SavedSectionDetail,
  SavedSectionListItem,
  SavedSectionUsage,
  SavedSectionVersion,
} from "#lib/types/builds.types.js";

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

// Explains why publishing matched no rows.
async function failPublish(id: string, user: User, baseRevision: number): Promise<never> {
  const [row] = await sql`
    SELECT created_by, revision, draft_content IS NOT NULL AS has_draft
    FROM saved_sections
    WHERE id = ${id}
  `;
  if (!row) error(404, "Saved section not found");
  if (row.created_by !== user.id && !isAdmin(user)) {
    error(403, "Only the owner or an admin can publish this section");
  }
  if (row.revision !== baseRevision) error(409, "This section was changed by someone else");
  error(400, "There are no changes to publish");
}

// Library list with usage counts. Excludes archived rows and other people's private sections.
export const getSavedSections = query(
  listSavedSectionsSchema,
  async ({ brand, sectionType, ownerId, visibility, q, unusedOnly, sort = "updated", limit = 100 }) => {
    const user = requireAuth();
    return (await sql`
      SELECT
        s.id, s.name, s.section_type, s.brand, s.visibility, s.thumbnail_url,
        s.current_version, to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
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

// Detail view: published content, the "Used in N builds" list, and update-available flags.
export const getSavedSection = query(getSavedSectionSchema, async ({ id }) => {
  const user = requireAuth();
  const admin = isAdmin(user);

  const [section] = await sql`
    SELECT
      s.id, s.name, s.section_type, s.brand, s.visibility, s.thumbnail_url,
      s.content, s.current_version, s.revision, s.created_by,
      to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
      s.draft_content IS NOT NULL AS has_draft,
      CASE WHEN s.created_by = ${user.id} OR ${admin}::boolean THEN s.draft_content END AS draft_content,
      u.name AS author
    FROM saved_sections s
    LEFT JOIN "user" u ON u.id = s.created_by
    WHERE s.id = ${id}
      AND (s.visibility = 'brand' OR s.created_by = ${user.id})
  `;
  if (!section) error(404, "Saved section not found");

  const usages = (await sql`
    SELECT
      b.id AS build_id,
      b.name AS build_name,
      b.status AS build_status,
      bu.source_version,
      (bu.source_version < s.current_version) AS update_available
    FROM build_section_usages bu
    JOIN builds b ON b.id = bu.build_id
    JOIN saved_sections s ON s.id = bu.saved_section_id
    WHERE bu.saved_section_id = ${id}
    ORDER BY b.updated_at DESC
  `) as unknown as SavedSectionUsage[];

  return { ...section, usages } as unknown as SavedSectionDetail;
});

export const getSavedSectionVersions = query(getSavedSectionVersionsSchema, async ({ id }) => {
  const user = requireAuth();
  return (await sql`
    SELECT v.version, to_char(v.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS published_at, u.name AS published_by_name
    FROM saved_section_versions v
    JOIN saved_sections s ON s.id = v.saved_section_id
    LEFT JOIN "user" u ON u.id = v.published_by
    WHERE v.saved_section_id = ${id}
      AND (s.visibility = 'brand' OR s.created_by = ${user.id})
    ORDER BY v.version DESC
  `) as unknown as SavedSectionVersion[];
});

// "Save to library". Copies the section; the source build is not linked to the new entry.
// The id is generated here so the section row and its version 1 row go in one transaction.
export const createSavedSection = command(
  createSavedSectionSchema,
  async ({ name, sectionType, brand, visibility, content, thumbnailUrl }) => {
    const user = requireCan("edit");
    return withErrors("Failed to save section", async () => {
      const id = crypto.randomUUID();
      await sql.transaction([
        sql`
          INSERT INTO saved_sections
            (id, name, section_type, brand, visibility, thumbnail_url, content, created_by, updated_by)
          VALUES
            (${id}, ${name}, ${sectionType}, ${brand}, ${visibility ?? "private"}, ${thumbnailUrl ?? null},
             ${jsonb(content)}::jsonb, ${user.id}, ${user.id})
        `,
        sql`
          INSERT INTO saved_section_versions (saved_section_id, version, content, published_by)
          VALUES (${id}, 1, ${jsonb(content)}::jsonb, ${user.id})
        `,
      ]);
      return { id, name, current_version: 1 };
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

// Copies the published content into a new private section owned by the caller.
export const duplicateSavedSection = command(duplicateSavedSectionSchema, async ({ id }) => {
  const user = requireCan("edit");
  return withErrors("Failed to duplicate section", async () => {
    const [src] = await sql`
      SELECT name, section_type, brand, thumbnail_url, content
      FROM saved_sections
      WHERE id = ${id} AND (visibility = 'brand' OR created_by = ${user.id})
    `;
    if (!src) error(404, "Saved section not found");

    const newId = crypto.randomUUID();
    const name = `${src.name} (Copy)`;
    await sql.transaction([
      sql`
        INSERT INTO saved_sections
          (id, name, section_type, brand, visibility, thumbnail_url, content, created_by, updated_by)
        VALUES
          (${newId}, ${name}, ${src.section_type}, ${src.brand}, 'private', ${src.thumbnail_url},
           ${jsonb(src.content)}::jsonb, ${user.id}, ${user.id})
      `,
      sql`
        INSERT INTO saved_section_versions (saved_section_id, version, content, published_by)
        VALUES (${newId}, 1, ${jsonb(src.content)}::jsonb, ${user.id})
      `,
    ]);
    return { id: newId, name };
  });
});

// Autosave for the focused section editor. Checked against `revision`, which is separate
// from the published `current_version`.
export const saveSectionDraft = command(saveSectionDraftSchema, async ({ id, baseRevision, content }) => {
  const user = requireCan("edit");
  return withErrors("Failed to save draft", async () => {
    const rows = await sql`
      UPDATE saved_sections
      SET draft_content = ${jsonb(content)}::jsonb, revision = revision + 1, updated_by = ${user.id}
      WHERE id = ${id}
        AND revision = ${baseRevision}
        AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
      RETURNING revision
    `;
    if (rows.length === 0) await failEdit(id, user);
    return rows[0] as { revision: number };
  });
});

// Draft becomes the published content, a version row is written, and current_version goes up
// by one. One statement, so it is atomic without an interactive transaction.
export const publishSavedSection = command(
  publishSavedSectionSchema,
  async ({ id, baseRevision, thumbnailUrl }) => {
    const user = requireCan("edit");
    return withErrors("Failed to publish section", async () => {
      const rows = await sql`
        WITH pub AS (
          UPDATE saved_sections
          SET content = draft_content,
              draft_content = NULL,
              current_version = current_version + 1,
              revision = revision + 1,
              thumbnail_url = COALESCE(${thumbnailUrl ?? null}, thumbnail_url),
              updated_by = ${user.id}
          WHERE id = ${id}
            AND revision = ${baseRevision}
            AND draft_content IS NOT NULL
            AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
          RETURNING id, current_version, content
        )
        INSERT INTO saved_section_versions (saved_section_id, version, content, published_by)
        SELECT id, current_version, content, ${user.id}::text FROM pub
        RETURNING version
      `;
      if (rows.length === 0) await failPublish(id, user, baseRevision);
      return { id, current_version: rows[0].version as number, revision: baseRevision + 1 };
    });
  },
);

// Hides the section from the library. Builds that already use it are unaffected.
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

// Usage rows cascade away. Builds keep their copy; nodes still carry the stamp, so treat a
// stamp that points at a missing section as a plain section when rendering.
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
