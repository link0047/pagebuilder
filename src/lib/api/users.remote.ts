import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireCan } from "#lib/server/session.js";
import { watchHealth } from "#lib/server/live.ts";
import { withErrors } from "#lib/server/errors.js";
import {
  deleteUserSchema,
  resolveAccessRequestSchema,
  setUserAccessSchema,
  setUserDetailsSchema,
  setUserRoleSchema,
} from "#lib/schema/users.js";
import { parseRole, type AccessRequest, type ManagedUser, type UserStatus } from "#lib/types/roles.types.js";

// Everything here is for admins. requireCan("manageUsers") runs first in every function.

const USER_STATUS = new Set<string>(["active", "pending", "denied"]);

/**
 * The statements that make someone's brands exactly this list: clear the old rows, then add the new ones.
 * Run together with sql.transaction. The Neon driver has no interactive transactions and no row-list helper,
 * so the brands go in as one array.
 */
function replaceBrands(userId: string, brands: string[]) {
  return [
    sql`DELETE FROM user_brands WHERE user_id = ${userId}`,
    sql`
      INSERT INTO user_brands (user_id, brand)
      SELECT ${userId}, b FROM unnest(${brands}::text[]) AS b
      ON CONFLICT DO NOTHING
    `,
  ];
}

/** Everyone, with their team, brands and when they were last active. */
export const getUsers = query(async (): Promise<ManagedUser[]> => {
  requireCan("manageUsers");
  return withErrors("Failed to load users", async () => {
    const rows = await sql`
      SELECT
        u.id, u.name, u.email, u.image, u.role, u.status,
        p.team, p.requested_team, p.requested_brands,
        COALESCE(
          (SELECT array_agg(b.brand ORDER BY b.brand) FROM user_brands b WHERE b.user_id = u.id),
          '{}'
        ) AS brands,
        -- better-auth refreshes a session's updatedAt while the person keeps using the app.
        (SELECT MAX(s."updatedAt") FROM "session" s WHERE s."userId" = u.id) AS last_active
      FROM "user" u
      LEFT JOIN user_profiles p ON p.user_id = u.id
      ORDER BY u.name
    `;

    return rows.map((row) => ({
      id: row.id as string,
      name: (row.name as string) ?? "",
      email: row.email as string,
      image: (row.image as string | null) ?? null,
      role: parseRole(row.role),
      status: (USER_STATUS.has(row.status as string) ? row.status : "active") as UserStatus,
      team: (row.team as string | null) ?? null,
      brands: (row.brands as string[]) ?? [],
      lastActive: row.last_active ? new Date(row.last_active as string).toISOString() : null,
      requestedTeam: (row.requested_team as string | null) ?? null,
      requestedBrands: (row.requested_brands as string[]) ?? [],
    }));
  });
});

/** True when somebody other than this person is an active admin, so nobody can lock the team out. */
async function anotherAdminExists(userId: string): Promise<boolean> {
  const [row] = await sql`
    SELECT 1 AS found FROM "user" WHERE role = 'admin' AND status = 'active' AND id <> ${userId} LIMIT 1
  `;
  return Boolean(row);
}

export const setUserRole = command(setUserRoleSchema, async ({ userId, role }) => {
  const admin = requireCan("manageUsers");
  return withErrors("Failed to change role", async () => {
    // The last admin can't step down, or nobody could manage users any more.
    if (role !== "admin" && !(await anotherAdminExists(userId))) {
      const [target] = await sql`SELECT role FROM "user" WHERE id = ${userId}`;
      if (target?.role === "admin") error(409, "Make someone else an admin first. There must always be one.");
    }
    const rows = await sql`UPDATE "user" SET role = ${role} WHERE id = ${userId} RETURNING id`;
    if (rows.length === 0) error(404, "That person wasn't found");
    // Their open sessions can carry the old role for a short while, so end them. It signs the person out once.
    if ((admin as { id: string }).id !== userId) await sql`DELETE FROM "session" WHERE "userId" = ${userId}`;
    return { ok: true };
  });
});

export const setUserDetails = command(setUserDetailsSchema, async ({ userId, team, brands }) => {
  requireCan("manageUsers");
  return withErrors("Failed to save details", async () => {
    await sql.transaction([
      sql`
        INSERT INTO user_profiles (user_id, team) VALUES (${userId}, ${team})
        ON CONFLICT (user_id) DO UPDATE SET team = EXCLUDED.team, updated_at = now()
      `,
      ...replaceBrands(userId, brands),
    ]);
    return { ok: true };
  });
});

/** Removing access blocks the person and signs them out. Their builds and history stay. Restoring is the same call. */
export const setUserAccess = command(setUserAccessSchema, async ({ userId, allowed }) => {
  const admin = requireCan("manageUsers") as { id: string };
  return withErrors("Failed to change access", async () => {
    if (admin.id === userId && !allowed) error(400, "You can't remove your own access.");
    if (!allowed && !(await anotherAdminExists(userId))) {
      const [target] = await sql`SELECT role FROM "user" WHERE id = ${userId}`;
      if (target?.role === "admin") error(409, "Make someone else an admin first. There must always be one.");
    }
    const status: UserStatus = allowed ? "active" : "denied";
    const rows = await sql`UPDATE "user" SET status = ${status} WHERE id = ${userId} RETURNING id`;
    if (rows.length === 0) error(404, "That person wasn't found");
    if (!allowed) await sql`DELETE FROM "session" WHERE "userId" = ${userId}`;
    return { ok: true };
  });
});

/** Approve or deny someone who asked for access. Approving also sets the team and brands the admin chose. */
export const resolveAccessRequest = command(resolveAccessRequestSchema, async ({ userId, decision, team, brands }) => {
  requireCan("manageUsers");
  return withErrors("Failed to answer the request", async () => {
    // The status change comes first and only matches a request still waiting, so two admins can't both answer it.
    const rows = await sql`
      UPDATE "user" SET status = ${decision === "approve" ? "active" : "denied"}
      WHERE id = ${userId} AND status = 'pending'
      RETURNING id
    `;
    if (rows.length === 0) error(409, "That request was already answered.");

    if (decision === "approve") {
      await sql.transaction([
        sql`
          INSERT INTO user_profiles (user_id, team) VALUES (${userId}, ${team})
          ON CONFLICT (user_id) DO UPDATE SET team = EXCLUDED.team, updated_at = now()
        `,
        ...replaceBrands(userId, brands),
      ]);
    }
    return { ok: true };
  });
});

/** How many people are waiting for an answer, for the badge on the Users item. */
export const getPendingCount = query(async (): Promise<number> => {
  requireCan("manageUsers");
  const [row] = await sql`SELECT COUNT(*)::int AS count FROM "user" WHERE status = 'pending'`;
  return (row?.count as number) ?? 0;
});

/**
 * Deletes a person for good: their sign-ins and settings go with them. Their builds stay, listed as written by
 * nobody. Meant for accounts that should not exist (a test, a mistake, someone who left); Remove access is the
 * reversible one. Nobody can delete themselves, and the last admin can't be deleted.
 */
export const deleteUser = command(deleteUserSchema, async ({ userId }) => {
  const admin = requireCan("manageUsers") as { id: string };
  return withErrors("Failed to delete the user", async () => {
    if (admin.id === userId) error(400, "You can't delete your own account.");

    const [target] = await sql`SELECT role FROM "user" WHERE id = ${userId}`;
    if (!target) error(404, "That person wasn't found");
    if (target.role === "admin" && !(await anotherAdminExists(userId))) {
      error(409, "Make someone else an admin first. There must always be one.");
    }

    try {
      await sql.transaction([
        sql`DELETE FROM "session" WHERE "userId" = ${userId}`,
        sql`DELETE FROM "account" WHERE "userId" = ${userId}`,
        sql`DELETE FROM "user" WHERE id = ${userId}`,
      ]);
    } catch (cause) {
      // 23503: something still points at this person and can't let go of them.
      if ((cause as { code?: string })?.code === "23503") {
        error(409, "This person still has work attached to them. Remove their access instead.");
      }
      throw cause;
    }
    return { ok: true };
  });
});

// How often the live list of requests looks again. The list is a handful of rows, so it is compared in full.
const REQUESTS_POLL_MS = 5_000;
const sleepFor = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Everyone waiting for access, streamed to admins. It feeds the badge on Users, the bell and the Users page, so a
 * new request shows without a refresh and an answered one disappears everywhere. Each value is the whole list.
 */
export const watchAccessRequests = query.live(async function* (): AsyncGenerator<AccessRequest[]> {
  requireCan("manageUsers");

  const health = watchHealth("access requests");
  let last: string | null = null;
  while (true) {
    try {
      const rows = await sql`
        SELECT u.id, u.name, u.email, u."createdAt" AS created_at, p.requested_team, p.requested_brands
        FROM "user" u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.status = 'pending'
        ORDER BY u."createdAt", u.id
      `;
      const requests: AccessRequest[] = rows.map((row) => ({
        id: row.id as string,
        name: (row.name as string) ?? "",
        email: row.email as string,
        createdAt: new Date(row.created_at as string).toISOString(),
        requestedTeam: (row.requested_team as string | null) ?? null,
        requestedBrands: ((row.requested_brands as string[] | null) ?? []).filter(Boolean),
      }));

      const fingerprint = JSON.stringify(requests);
      if (fingerprint !== last) {
        last = fingerprint;
        yield requests;
      }
      health.succeeded();
    } catch (error) {
      health.failed(error);
    }
    await sleepFor(health.delay(REQUESTS_POLL_MS));
  }
});
