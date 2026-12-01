import { sql } from "#lib/server/database/index.js";

// Case-insensitive "contains" match. LIKE wildcards in the input are escaped.
// Backed by the pg_trgm GIN indexes from 0006_search_indexes.sql.
export function nameMatch(column: ReturnType<typeof sql>, q: string) {
  const escaped = q.trim().replace(/[\\%_]/g, "\\$&");
  return sql`${column} ILIKE ${`%${escaped}%`}`;
}
