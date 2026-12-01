import { command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, requireCan } from "#lib/server/session.js";
import { lockAvailableFor } from "#lib/server/builds/queries.js";
import { lockBuildSchema } from "#lib/schema/builds.js";

export const acquireLock = command(lockBuildSchema, async ({ id }) => {
  const user = requireCan("edit");
  const result = await sql`
    UPDATE builds b
    SET locked_by = ${user.id}, locked_at = NOW()
    WHERE b.id = ${id}
      AND b.deleted_at IS NULL
      AND ${lockAvailableFor(user.id)}
    RETURNING b.id, b.locked_by, to_char(b.locked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS locked_at
  `;
  if (result.length === 0) {
    const [existing] = await sql`
      SELECT u.name AS locked_by_name
      FROM builds b
      LEFT JOIN "user" u ON b.locked_by = u.id
      WHERE b.id = ${id}
    `;
    if (!existing) error(404, "Build not found");
    error(423, `Build is locked by ${existing.locked_by_name ?? "another user"}`);
  }
  return result[0];
});

export const releaseLock = command(lockBuildSchema, async ({ id }) => {
  const user = requireAuth();
  await sql`
    UPDATE builds SET locked_by = NULL, locked_at = NULL
    WHERE id = ${id} AND locked_by = ${user.id}
  `;
  return { success: true };
});

// Heartbeat. Returns 423 when the lock was lost (for example, taken over after going stale),
// so the editor finds out within one heartbeat instead of at its next save.
export const refreshLock = command(lockBuildSchema, async ({ id }) => {
  const user = requireCan("edit");
  const result = await sql`
    UPDATE builds SET locked_at = NOW()
    WHERE id = ${id} AND locked_by = ${user.id}
    RETURNING id
  `;
  if (result.length === 0) error(423, "Lock lost");
  return { success: true };
});
