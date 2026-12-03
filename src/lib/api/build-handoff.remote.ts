import { command, query } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, requireCan } from "#lib/server/session.js";
import { watchHealth } from "#lib/server/live.ts";
import { LOCK_STALE_INTERVAL } from "#lib/server/builds/queries.js";
import { editRequestIdSchema, lockBuildSchema, respondToEditRequestSchema } from "#lib/schema/builds.js";
import type { BuildLockState, EditRequestStatus } from "#lib/types/build-handoff.types.js";

// Asking to edit a build someone else is editing, answering, and an admin taking it over.
//
//   requestEdit            someone who can edit asks the person editing
//   cancelEditRequest      they change their mind
//   respondToEditRequest   the person editing says yes (this lets go of the lock) or not now
//   takeOverBuild          an admin takes the build. The person editing finds out from the live stream
//   watchBuildLock         everything the open build needs to know about its lock, as it changes

const POLL_MS = 4000;
// After a no, asking again straight away is nagging.
const ASK_AGAIN_AFTER_DECLINE = "1 minute";

const sleepFor = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const requestEdit = command(lockBuildSchema, async ({ id }) => {
  const user = requireCan("edit");

  const [build] = await sql`
    SELECT b.locked_by, u.name AS holder_name,
           (b.locked_by IS NOT NULL AND b.locked_at >= NOW() - (${LOCK_STALE_INTERVAL})::interval) AS lock_active
    FROM builds b
    LEFT JOIN "user" u ON u.id = b.locked_by
    WHERE b.id = ${id} AND b.deleted_at IS NULL
  `;
  if (!build) error(404, "Build not found");
  if (build.locked_by === user.id) error(409, "You're already editing this build.");
  if (!build.lock_active) error(409, "Nobody is editing this build now. You can edit it.");

  // Nagging: someone who just said no.
  const [declined] = await sql`
    SELECT 1 AS found FROM build_edit_requests
    WHERE build_id = ${id} AND requested_by = ${user.id} AND status = 'declined'
      AND responded_at > NOW() - (${ASK_AGAIN_AFTER_DECLINE})::interval
    LIMIT 1
  `;
  if (declined) error(429, `${build.holder_name ?? "They"} said not now. Try again in a minute.`);

  // Unanswered requests of this person's are over, which frees the one-open-request-per-build rule.
  await sql`
    UPDATE build_edit_requests SET status = 'cancelled', responded_at = NOW()
    WHERE build_id = ${id} AND requested_by = ${user.id} AND status = 'pending' AND expires_at <= NOW()
  `;
  const rows = await sql`
    INSERT INTO build_edit_requests (build_id, requested_by, holder_id)
    VALUES (${id}, ${user.id}, ${build.locked_by})
    ON CONFLICT (build_id, requested_by) WHERE status = 'pending'
    DO UPDATE SET holder_id = EXCLUDED.holder_id
    RETURNING id
  `;
  return { id: rows[0].id as string };
});

export const cancelEditRequest = command(editRequestIdSchema, async ({ id }) => {
  const user = requireAuth();
  await sql`
    UPDATE build_edit_requests SET status = 'cancelled', responded_at = NOW()
    WHERE id = ${id} AND requested_by = ${user.id} AND status = 'pending'
  `;
  return { success: true };
});

/**
 * The person editing answers. Yes marks the request accepted and lets go of the lock, so the client saves
 * its changes first. The requester's browser sees "accepted" and takes the lock. Anyone else who was
 * waiting is told the build went elsewhere, so nobody can sneak in between.
 */
export const respondToEditRequest = command(respondToEditRequestSchema, async ({ id, accept }) => {
  const user = requireCan("edit");

  // Only the current holder may answer, and only while the request is still open.
  const answered = await sql`
    UPDATE build_edit_requests r
    SET status = ${accept ? "accepted" : "declined"}, responded_at = NOW()
    FROM builds b
    WHERE r.id = ${id}
      AND b.id = r.build_id
      AND b.locked_by = ${user.id}
      AND r.status = 'pending'
      AND r.expires_at > NOW()
    RETURNING r.build_id
  `;
  if (answered.length === 0) error(409, "This request is no longer open.");

  if (accept) {
    const buildId = answered[0].build_id as string;
    await sql.transaction([
      sql`
        UPDATE builds SET locked_by = NULL, locked_at = NULL
        WHERE id = ${buildId} AND locked_by = ${user.id}
      `,
      sql`
        UPDATE build_edit_requests SET status = 'superseded', responded_at = NOW()
        WHERE build_id = ${buildId} AND status = 'pending' AND id <> ${id}
      `
    ]);
  }
  return { success: true };
});

/** An admin takes the build, whether or not its editor is still there. Their unsaved changes are not kept. */
export const takeOverBuild = command(lockBuildSchema, async ({ id }) => {
  const user = requireCan("manageUsers");

  const rows = await sql`
    WITH prev AS (
      SELECT id, locked_by FROM builds WHERE id = ${id} AND deleted_at IS NULL FOR UPDATE
    )
    UPDATE builds b SET locked_by = ${user.id}, locked_at = NOW()
    FROM prev
    WHERE b.id = prev.id
    RETURNING prev.locked_by AS previous_holder
  `;
  if (rows.length === 0) error(404, "Build not found");

  const previous = rows[0].previous_holder as string | null;
  const statements = [
    sql`
      UPDATE build_edit_requests SET status = 'superseded', responded_at = NOW()
      WHERE build_id = ${id} AND status = 'pending'
    `
  ];
  // The record the person who lost the build reads. Nothing is recorded when the build was free or already theirs.
  if (previous && previous !== user.id) {
    statements.push(sql`
      INSERT INTO build_edit_requests (build_id, requested_by, holder_id, status, responded_at, expires_at)
      VALUES (${id}, ${user.id}, ${previous}, 'taken_over', NOW(), NOW())
    `);
  }
  await sql.transaction(statements);
  return { success: true };
});

/**
 * Everything the open build needs to know about its lock: who holds it, requests for the person who holds it,
 * the signed-in person's own request, and how they lost the build if they just did. Each value is the whole
 * state, sent only when something in it changed.
 */
export const watchBuildLock = query.live(lockBuildSchema, async function* ({ id }): AsyncGenerator<BuildLockState> {
  const user = requireAuth();

  const health = watchHealth("build lock");
  let last: string | null = null;
  while (true) {
    try {
      const [lock] = await sql`
        SELECT b.locked_by, u.name AS holder_name, to_char(b.locked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS locked_at,
               (b.locked_by IS NOT NULL AND b.locked_at >= NOW() - (${LOCK_STALE_INTERVAL})::interval) AS active
        FROM builds b
        LEFT JOIN "user" u ON u.id = b.locked_by
        WHERE b.id = ${id}
      `;

      const state: BuildLockState = {
        holderId: (lock?.locked_by as string | null) ?? null,
        holderName: (lock?.holder_name as string | null) ?? null,
        active: Boolean(lock?.active),
        lockedAt: (lock?.locked_at as string | null) ?? null,
        incoming: [],
        mine: null,
        handoff: null
      };

      if (lock) {
        if (state.holderId === user.id) {
          const incoming = await sql`
            SELECT r.id, r.requested_by, ru.name, to_char(r.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at,
                   to_char(r.expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS expires_at
            FROM build_edit_requests r
            JOIN "user" ru ON ru.id = r.requested_by
            WHERE r.build_id = ${id} AND r.status = 'pending' AND r.expires_at > NOW()
            ORDER BY r.created_at
          `;
          state.incoming = incoming.map((row) => ({
            id: row.id as string,
            requesterId: row.requested_by as string,
            requesterName: (row.name as string) ?? "Someone",
            createdAt: row.created_at as string,
            expiresAt: row.expires_at as string
          }));
        }

        const [mine] = await sql`
          SELECT r.id,
                 CASE WHEN r.status = 'pending' AND r.expires_at <= NOW() THEN 'expired' ELSE r.status END AS status,
                 to_char(r.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at, to_char(r.expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS expires_at,
                 to_char(r.responded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS responded_at, hu.name AS holder_name
          FROM build_edit_requests r
          LEFT JOIN "user" hu ON hu.id = r.holder_id
          WHERE r.build_id = ${id} AND r.requested_by = ${user.id} AND r.status <> 'taken_over'
            AND r.created_at > NOW() - INTERVAL '15 minutes'
          ORDER BY r.created_at DESC
          LIMIT 1
        `;
        if (mine) {
          state.mine = {
            id: mine.id as string,
            status: mine.status as EditRequestStatus,
            createdAt: mine.created_at as string,
            expiresAt: mine.expires_at as string,
            respondedAt: (mine.responded_at as string | null) ?? null,
            holderName: (mine.holder_name as string | null) ?? null
          };
        }

        const [handoff] = await sql`
          SELECT r.status, r.requested_by, ru.name, to_char(r.responded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS at
          FROM build_edit_requests r
          JOIN "user" ru ON ru.id = r.requested_by
          WHERE r.build_id = ${id} AND r.holder_id = ${user.id} AND r.status IN ('accepted', 'taken_over')
            AND r.responded_at > NOW() - INTERVAL '10 minutes'
          ORDER BY r.responded_at DESC
          LIMIT 1
        `;
        if (handoff) {
          state.handoff = {
            kind: handoff.status as "accepted" | "taken_over",
            byId: handoff.requested_by as string,
            byName: (handoff.name as string) ?? "Someone",
            at: handoff.at as string
          };
        }
      }

      const fingerprint = JSON.stringify(state);
      if (fingerprint !== last) {
        last = fingerprint;
        yield state;
      }
      health.succeeded();
    } catch (failure) {
      health.failed(failure);
    }
    await sleepFor(health.delay(POLL_MS));
  }
});
