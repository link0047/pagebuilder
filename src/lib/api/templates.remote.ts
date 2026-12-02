import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, requireCan, isAdmin } from "#lib/server/session.js";
import { withErrors } from "#lib/server/errors.js";
import { jsonb } from "#lib/server/builds/queries.js";
import { nameMatch } from "#lib/server/search.js";
import {
  createTemplateSchema,
  deleteTemplateSchema,
  listTemplatesSchema,
  updateTemplateSchema,
} from "#lib/schema/builds.js";
import type { TemplateResult } from "#lib/types/builds.types.js";

// The built-in Blank template is BLANK_TEMPLATE in builds.types.ts, not a row here.
//
// A template starts every new build of its brand, so creating one, changing one and deleting one need the
// manageTemplates capability (Lead and Admin). A Lead changes only the templates they made. An Admin can change
// or delete any, so a template does not outlive the person who made it.
export const getTemplates = query(listTemplatesSchema, async ({ brand, q }) => {
  requireAuth();
  return (await sql`
    SELECT
      t.id, t.name, t.description, t.build_type, t.brand, t.content, t.thumbnail_url, u.name AS author,
      to_char(t.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at, to_char(t.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at
    FROM templates t
    LEFT JOIN "user" u ON t.created_by = u.id
    WHERE ${brand ? sql`t.brand = ${brand}` : sql`TRUE`}
      AND ${q ? nameMatch(sql`t.name`, q) : sql`TRUE`}
    ORDER BY t.created_at DESC
  `) as unknown as TemplateResult[];
});

export const createTemplate = command(
  createTemplateSchema,
  async ({ name, description, buildType, brand, content, thumbnailUrl }) => {
    const user = requireCan("manageTemplates");
    return withErrors("Failed to create template", async () => {
      const result = await sql`
        INSERT INTO templates (name, description, build_type, brand, content, thumbnail_url, created_by, updated_by)
        VALUES (${name}, ${description ?? null}, ${buildType}, ${brand}, ${jsonb(content)}::jsonb, ${thumbnailUrl}, ${user.id}, ${user.id})
        RETURNING id, name
      `;
      return result[0] as { id: string; name: string };
    });
  },
);

export const updateTemplate = command(
  updateTemplateSchema,
  async ({ id, name, description, buildType, brand, content, thumbnailUrl }) => {
    const user = requireCan("manageTemplates");
    return withErrors("Failed to update template", async () => {
      const result = await sql`
        UPDATE templates
        SET
          name = COALESCE(${name ?? null}, name),
          description = COALESCE(${description ?? null}, description),
          build_type = COALESCE(${buildType ?? null}, build_type),
          brand = COALESCE(${brand ?? null}, brand),
          content = COALESCE(${content ? jsonb(content) : null}::jsonb, content),
          thumbnail_url = COALESCE(${thumbnailUrl ?? null}, thumbnail_url),
          updated_by = ${user.id}
        WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean)
        RETURNING id, name, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at
      `;
      if (result.length === 0) error(404, "Template not found or unauthorized");
      return result[0];
    });
  },
);

export const deleteTemplate = command(deleteTemplateSchema, async ({ id }) => {
  const user = requireCan("manageTemplates");
  return withErrors("Failed to delete template", async () => {
    const result = await sql`
      DELETE FROM templates WHERE id = ${id} AND (created_by = ${user.id} OR ${isAdmin(user)}::boolean) RETURNING id
    `;
    if (result.length === 0) error(404, "Template not found or unauthorized");
    return { success: true };
  });
});
