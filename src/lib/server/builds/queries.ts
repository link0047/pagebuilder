import { sql } from "#lib/server/database/index.js";
import { nameMatch } from "#lib/server/search.js";
import type { BuildFilters, Cursor } from "#lib/types/builds.types.js";

export const LOCK_STALE_INTERVAL = "5 minutes";
export const DEFAULT_PAGE_SIZE = 20;

// Serialize a value for a jsonb column. Always pair it with an explicit cast:
//   ${jsonb(content)}::jsonb
export function jsonb(value: unknown): string {
  return JSON.stringify(value);
}

// Shared SELECT for list rows. No `content` (fetched lazily via getBuild).
export const buildListSelect = sql`
  SELECT
    b.id,
    b.name,
    b.build_type,
    b.brand,
    b.status,
    to_char(b.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at,
    to_char(b.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
    b.thumbnail_url,
    b.locked_by,
    to_char(b.locked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS locked_at,
    (b.locked_by IS NOT NULL AND b.locked_at >= NOW() - (${LOCK_STALE_INTERVAL})::interval) AS lock_active,
    to_char(b.last_copied_to_cms_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS last_copied_to_cms_at,
    COALESCE(b.version - b.cms_copied_version, 0) AS changes_since_copy,
    to_char(b.goes_live_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS goes_live_at,
    to_char(b.archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS archived_at,
    to_char(b.deleted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS deleted_at,
    b.is_template,
    b.created_by,
    u1.name AS author,
    u2.name AS updated_by_name,
    u3.name AS locked_by_name
  FROM builds b
  LEFT JOIN "user" u1 ON b.created_by = u1.id
  LEFT JOIN "user" u2 ON b.updated_by = u2.id
  LEFT JOIN "user" u3 ON b.locked_by = u3.id
`;

// Keyset clause. Order columns/directions MUST match the ORDER BY in each caller.
export function keysetClause(cursor?: Cursor) {
  return cursor
    ? sql`(b.created_at, b.id) < (${cursor.created_at}, ${cursor.id})`
    : sql`TRUE`;
}

// True when `userId` may edit: nobody holds the lock, they hold it, or it has gone stale.
// Expects the builds table to be aliased as `b`.
export function lockAvailableFor(userId: string) {
  return sql`(
    b.locked_by IS NULL
    OR b.locked_by = ${userId}
    OR b.locked_at < NOW() - (${LOCK_STALE_INTERVAL})::interval
  )`;
}

// Filters for build lists and search. Expects `b` (builds) and `u1` (author) in scope.
export function buildFilters(f: BuildFilters) {
  const dateCol = f.dateField === "updated" ? sql`b.updated_at` : sql`b.created_at`;
  return sql`
    b.deleted_at IS NULL
    AND ${f.q ? sql`(${nameMatch(sql`b.name`, f.q)} OR ${nameMatch(sql`u1.name`, f.q)})` : sql`TRUE`}
    AND ${f.authorId ? sql`b.created_by = ${f.authorId}` : sql`TRUE`}
    AND ${f.brand ? sql`b.brand = ${f.brand}` : sql`TRUE`}
    AND ${f.status ? sql`b.status = ${f.status}` : sql`TRUE`}
    AND ${f.buildType ? sql`b.build_type = ${f.buildType}` : sql`TRUE`}
    AND ${f.from ? sql`${dateCol} >= ${f.from}::timestamptz` : sql`TRUE`}
    AND ${f.to ? sql`${dateCol} < ${f.to}::timestamptz` : sql`TRUE`}
  `;
}
