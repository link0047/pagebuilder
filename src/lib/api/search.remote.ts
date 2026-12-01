import { query } from "$app/server";
import { sql } from "#lib/server/database/index.ts";
import { requireAuth } from "#lib/server/session.ts";
import { buildFilters, buildListSelect } from "#lib/server/builds/queries.ts";
import { nameMatch } from "#lib/server/search.ts";
import { searchSchema } from "#lib/schema/search.ts";
import type { BuildListItem } from "#lib/types/builds.types.ts";

// Global search. Three parallel queries, grouped results, one limit per group.
export const search = query(searchSchema, async ({ q, brand, limit = 8 }) => {
  const user = requireAuth();

  const [builds, templates, sections] = await Promise.all([
    // Matches build name or author name, same as the builds list.
    sql`
      ${buildListSelect}
      WHERE ${buildFilters({ q, brand })}
      ORDER BY b.updated_at DESC
      LIMIT ${limit}
    ` as unknown as Promise<BuildListItem[]>,

    sql`
      SELECT t.id, t.name, t.brand, t.thumbnail_url
      FROM templates t
      WHERE ${nameMatch(sql`t.name`, q)}
        AND ${brand ? sql`t.brand = ${brand}` : sql`TRUE`}
      ORDER BY t.updated_at DESC
      LIMIT ${limit}
    `,

    sql`
      SELECT s.id, s.name, s.section_type, s.brand, s.thumbnail_url
      FROM saved_sections s
      WHERE (${nameMatch(sql`s.name`, q)} OR ${nameMatch(sql`s.section_type`, q)})
        AND s.archived_at IS NULL
        AND (s.visibility = 'brand' OR s.created_by = ${user.id})
        AND ${brand ? sql`s.brand = ${brand}` : sql`TRUE`}
      ORDER BY s.updated_at DESC
      LIMIT ${limit}
    `,
  ]);

  return { builds, templates, sections };
});
