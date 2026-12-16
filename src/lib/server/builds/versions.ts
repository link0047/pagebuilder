import * as Sentry from "@sentry/sveltekit";
import { sql } from "#lib/server/database/index.js";
import { attempt } from "#lib/utils/attempt.js";
import { jsonb } from "./queries.js";
import { summarizeChange } from "./version-summary.js";

// Saves by the same person this close together share one auto-save row.
const AUTO_GROUP_WINDOW = "5 minutes";
// Unnamed auto-saves older than this are deleted. Everything else is kept until someone deletes it.
const AUTO_KEEP = "90 days";

export type RecordVersionInput = {
  buildId: string;
  /** The builds.version the content was saved as. */
  version: number;
  kind: "created" | "auto" | "manual" | "restore";
  userId: string;
  status: string;
  content: unknown;
  /** Used instead of the computed summary, for example when restoring. */
  summary?: string | null;
};

/**
 * Records a snapshot after a content save. Never throws: history is a record of the save, so a problem here
 * must not make the save itself fail. It is logged instead.
 */
export async function recordVersion(input: RecordVersionInput): Promise<void> {
  const [error] = await attempt(writeVersion(input));
  if (error) {
    console.error("Failed to record a version", error);
    // Never throws to the caller, so without this a missing history entry would go unnoticed
    Sentry.captureException(error, { tags: { area: "versions.record" }, extra: { kind: input.kind, version: input.version } });
  }
}

async function writeVersion(input: RecordVersionInput): Promise<void> {
  const { buildId, version, kind, userId, status, content } = input;

  // The two newest rows: the one this save may join, and the one before it, which the summary compares with.
  const latest = (await sql`
    SELECT id, kind, name, created_by, content,
           (updated_at >= NOW() - (${AUTO_GROUP_WINDOW})::interval) AS fresh
    FROM build_versions
    WHERE build_id = ${buildId}
    ORDER BY version DESC
    LIMIT 2
  `) as unknown as { id: string; kind: string; name: string | null; created_by: string | null; content: unknown; fresh: boolean }[];

  const [newest, before] = latest;
  const joins = kind === "auto" && newest?.kind === "auto" && !newest.name && newest.created_by === userId && newest.fresh;

  if (joins) {
    // Same stretch of editing: keep one row and move it forward. Its summary compares with what came before it.
    await sql`
      UPDATE build_versions
      SET version = ${version}, status = ${status}, content = ${jsonb(content)}::jsonb,
          summary = ${summarizeChange(before?.content, content)}, updated_at = NOW()
      WHERE id = ${newest.id}
    `;
  } else {
    await sql`
      INSERT INTO build_versions (build_id, version, kind, summary, status, content, created_by)
      VALUES (
        ${buildId}, ${version}, ${kind},
        ${input.summary !== undefined ? input.summary : summarizeChange(newest?.content, content)},
        ${status}, ${jsonb(content)}::jsonb, ${userId}
      )
      ON CONFLICT (build_id, version) DO NOTHING
    `;
  }

  await sql`
    DELETE FROM build_versions
    WHERE build_id = ${buildId} AND kind = 'auto' AND name IS NULL
      AND created_at < NOW() - (${AUTO_KEEP})::interval
  `;
}

/** Records a status change. The content is the build's current content, which the change did not touch. */
export async function recordStatusVersion(buildId: string, version: number, userId: string, from: string, to: string): Promise<void> {
  const [error] = await attempt(
    sql`
      INSERT INTO build_versions (build_id, version, kind, summary, status, content, created_by)
      SELECT b.id, ${version}, 'status', ${`Moved from ${from} to ${to}`}, ${to}, b.content, ${userId}
      FROM builds b
      WHERE b.id = ${buildId}
      ON CONFLICT (build_id, version) DO NOTHING
    `
  );
  if (error) {
    console.error("Failed to record a status version", error);
    Sentry.captureException(error, { tags: { area: "versions.status" }, extra: { version } });
  }
}
