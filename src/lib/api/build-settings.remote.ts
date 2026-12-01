import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, requireCan } from "#lib/server/session.js";
import { withErrors } from "#lib/server/errors.js";
import { jsonb, lockAvailableFor } from "#lib/server/builds/queries.js";
import {
  getBuildReviewSettingsSchema,
  setBuildReviewSettingsSchema,
  type BuildReviewSettings,
} from "#lib/schema/build-settings.js";

// Approvers are stored as ids. The names are looked up here, so a rename shows up and a deleted user drops out.
export const getBuildReviewSettings = query(getBuildReviewSettingsSchema, async ({ id }) => {
  requireAuth();
  const [row] = await sql`SELECT review_settings FROM builds WHERE id = ${id} AND deleted_at IS NULL`;
  if (!row) error(404, "Build not found");

  const stored = row.review_settings as {
    requireApproval?: boolean;
    approverIds?: string[];
    quorum?: "any" | "all";
    resetOnChange?: boolean;
  };
  const ids = stored.approverIds ?? [];
  const people = ids.length
    ? ((await sql`SELECT id, name FROM "user" WHERE id = ANY(${ids}::text[])`) as unknown as { id: string; name: string }[])
    : [];

  // Keep the stored order.
  const approvers = ids.flatMap((approverId) => people.filter((p) => p.id === approverId));

  return {
    requireApproval: stored.requireApproval ?? false,
    approvers,
    quorum: stored.quorum ?? "any",
    resetOnChange: stored.resetOnChange ?? false,
  } satisfies BuildReviewSettings;
});

// Who can be chosen as an approver. There is no role on the user table yet, so nobody can be chosen.
// When roles exist, return the users whose role can approve (reviewer, lead, admin), for example:
//   SELECT id, name FROM "user" WHERE role IN ('reviewer', 'lead', 'admin') ORDER BY name
export const getApproverOptions = query(async () => {
  requireAuth();
  return [] as { id: string; name: string }[];
});

// Like archive and thumbnails, this does not bump `version` or `updated_at`, so an open editor is not made stale.
export const setBuildReviewSettings = command(
  setBuildReviewSettingsSchema,
  async ({ id, requireApproval, approverIds, quorum, resetOnChange }) => {
    const user = requireCan("edit");
    return withErrors("Failed to save review settings", async () => {
      const value = { requireApproval, approverIds: [...new Set(approverIds)], quorum, resetOnChange };
      const rows = await sql`
        UPDATE builds b
        SET review_settings = ${jsonb(value)}::jsonb
        WHERE b.id = ${id} AND b.deleted_at IS NULL AND ${lockAvailableFor(user.id)}
        RETURNING b.id
      `;

      if (rows.length === 0) {
        const [existing] = await sql`
          SELECT u.name AS locked_by_name FROM builds b LEFT JOIN "user" u ON u.id = b.locked_by WHERE b.id = ${id}
        `;
        if (!existing) error(404, "Build not found");
        error(423, `Build is locked by ${existing.locked_by_name ?? "another user"}`);
      }
      return { success: true };
    });
  },
);
