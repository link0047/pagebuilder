import * as Sentry from "@sentry/sveltekit";
import { attempt } from "#lib/utils/attempt.js";
import { sql } from "#lib/server/database/index.js";

/** How long Recent activity is kept. Older rows are deleted the next time that person does something. */
export const ACTIVITY_DAYS = 90;

/** An edit is logged at most once per build per person in this window, so auto-save doesn't fill the list. */
const EDIT_WINDOW_MINUTES = 60;

/**
 * Records a copy or an edit for Recent activity. Never throws: a logging problem must not fail a save or a copy.
 * The brand is read from the build, so the caller doesn't need to know it.
 */
export async function recordActivity(userId: string, buildId: string, kind: "copy" | "edit"): Promise<void> {
  const [error] = await attempt(
    (async () => {
      await sql`
        INSERT INTO build_activity (user_id, build_id, kind, brand)
        SELECT ${userId}, b.id, ${kind}, b.brand
        FROM builds b
        WHERE b.id = ${buildId}
          AND b.deleted_at IS NULL
          AND (
            ${kind} = 'copy'
            OR NOT EXISTS (
              SELECT 1 FROM build_activity a
              WHERE a.user_id = ${userId} AND a.build_id = b.id AND a.kind = 'edit'
                AND a.created_at > NOW() - make_interval(mins => ${EDIT_WINDOW_MINUTES})
            )
          )
      `;
      await sql`
        DELETE FROM build_activity
        WHERE user_id = ${userId} AND created_at < NOW() - make_interval(days => ${ACTIVITY_DAYS})
      `;
    })()
  );

  if (error) {
    console.error("Failed to record activity", error);
    // This function never throws, so without this the failure would not reach Sentry
    Sentry.captureException(error, { tags: { area: "activity.record" }, extra: { kind } });
  }
}
