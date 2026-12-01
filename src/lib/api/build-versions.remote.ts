import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { requireAuth, requireCan } from "#lib/server/session.js";
import { withErrors } from "#lib/server/errors.js";
import { jsonb, lockAvailableFor } from "#lib/server/builds/queries.js";
import { recordVersion } from "#lib/server/builds/versions.js";
import { syncUsages } from "#lib/server/builds/usages.js";
import {
  listBuildVersionsSchema,
  getBuildVersionSchema,
  nameBuildVersionSchema,
  deleteBuildVersionSchema,
  restoreBuildVersionSchema,
  type BuildVersionRow,
  type BuildVersionKind,
} from "#lib/schema/build-versions.js";

// The newest 200 snapshots, without their content, newest first. The first row is always the current version: if
// nothing was recorded for it yet (a build copied before history existed), it is made up from the build itself.
export const listBuildVersions = query(listBuildVersionsSchema, async ({ id }) => {
  requireAuth();

  const [head] = await sql`
    SELECT b.version, b.status, to_char(b.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS at, b.updated_by, u.name AS updated_by_name
    FROM builds b
    LEFT JOIN "user" u ON u.id = b.updated_by
    WHERE b.id = ${id} AND b.deleted_at IS NULL
  `;
  if (!head) error(404, "Build not found");

  const rows = (await sql`
    SELECT v.version, v.kind, v.name, v.summary, v.status, v.created_by, u.name AS author_name,
           to_char(v.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS at
    FROM build_versions v
    LEFT JOIN "user" u ON u.id = v.created_by
    WHERE v.build_id = ${id}
    ORDER BY v.version DESC
    LIMIT 200
  `) as unknown as {
    version: number; kind: BuildVersionKind; name: string | null; summary: string | null; status: string | null;
    created_by: string | null; author_name: string | null; at: string;
  }[];

  const versions: BuildVersionRow[] = rows.map((row) => ({
    version: row.version,
    kind: row.kind,
    name: row.name,
    summary: row.summary,
    status: row.status,
    authorId: row.created_by,
    authorName: row.author_name,
    at: row.at,
    isCurrent: row.version === head.version,
  }));

  if (versions[0]?.version !== head.version) {
    versions.unshift({
      version: head.version as number,
      kind: "earlier",
      name: null,
      summary: null,
      status: head.status as string,
      authorId: (head.updated_by as string | null) ?? null,
      authorName: (head.updated_by_name as string | null) ?? null,
      at: head.at as string,
      isCurrent: true,
    });
  }

  return versions;
});

// One version with its content, for the preview. The current version has no row of its own until it is recorded,
// so ask for it from the build.
export const getBuildVersion = query(getBuildVersionSchema, async ({ id, version }) => {
  requireAuth();
  const [row] = await sql`
    SELECT v.content FROM build_versions v WHERE v.build_id = ${id} AND v.version = ${version}
    UNION ALL
    SELECT b.content FROM builds b WHERE b.id = ${id} AND b.version = ${version} AND b.deleted_at IS NULL
    LIMIT 1
  `;
  if (!row) error(404, "Version not found");
  return { content: row.content as unknown };
});

// Naming does not touch the page, so like archive and thumbnails it does not bump `version`. Naming the current version
// before it has a row records one from the build.
export const nameBuildVersion = command(nameBuildVersionSchema, async ({ id, version, name }) => {
  const user = requireCan("edit");
  return withErrors("Failed to name the version", async () => {
    const [allowed] = await sql`SELECT TRUE AS ok FROM builds b WHERE b.id = ${id} AND b.deleted_at IS NULL AND ${lockAvailableFor(user.id)}`;
    if (!allowed) error(423, "Build is locked by another user");

    const updated = await sql`
      UPDATE build_versions SET name = ${name} WHERE build_id = ${id} AND version = ${version} RETURNING version
    `;
    if (updated.length === 0) {
      const inserted = await sql`
        INSERT INTO build_versions (build_id, version, kind, name, status, content, created_by)
        SELECT b.id, b.version, 'manual', ${name}, b.status, b.content, ${user.id}
        FROM builds b
        WHERE b.id = ${id} AND b.version = ${version}
        ON CONFLICT (build_id, version) DO UPDATE SET name = EXCLUDED.name
        RETURNING version
      `;
      if (inserted.length === 0) error(404, "Version not found");
    }
    return { success: true };
  });
});

// The current version cannot be deleted: it is what the build is.
export const deleteBuildVersion = command(deleteBuildVersionSchema, async ({ id, version }) => {
  const user = requireCan("edit");
  return withErrors("Failed to delete the version", async () => {
    const [allowed] = await sql`SELECT b.version FROM builds b WHERE b.id = ${id} AND b.deleted_at IS NULL AND ${lockAvailableFor(user.id)}`;
    if (!allowed) error(423, "Build is locked by another user");
    if (allowed.version === version) error(400, "The current version can't be deleted");

    const rows = await sql`DELETE FROM build_versions WHERE build_id = ${id} AND version = ${version} RETURNING version`;
    if (rows.length === 0) error(404, "Version not found");
    return { success: true };
  });
});

// Brings an earlier version back as a new version. History is never rewritten. Like any edit, it sends a build that
// was In Review, Approved or Ready back to Draft. Returns the content so the editor can show it.
export const restoreBuildVersion = command(restoreBuildVersionSchema, async ({ id, version, baseVersion }) => {
  const user = requireCan("edit");
  return withErrors("Failed to restore the version", async () => {
    const [source] = await sql`SELECT content, name FROM build_versions WHERE build_id = ${id} AND version = ${version}`;
    if (!source) error(404, "Version not found");

    const rows = await sql`
      UPDATE builds b
      SET content = ${jsonb(source.content)}::jsonb,
          status = CASE WHEN b.status IN ('In Review', 'Approved', 'Ready') THEN 'Draft' ELSE b.status END,
          updated_by = ${user.id},
          version = version + 1
      WHERE b.id = ${id} AND b.deleted_at IS NULL AND b.version = ${baseVersion} AND ${lockAvailableFor(user.id)}
      RETURNING b.version, b.status, to_char(b.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at
    `;

    if (rows.length === 0) {
      const [existing] = await sql`
        SELECT u.name AS locked_by_name, NOT ${lockAvailableFor(user.id)} AS locked_by_other
        FROM builds b LEFT JOIN "user" u ON u.id = b.locked_by
        WHERE b.id = ${id}
      `;
      if (!existing) error(404, "Build not found");
      if (existing.locked_by_other) error(423, `Build is locked by ${existing.locked_by_name ?? "another user"}`);
      error(409, "Build was modified by someone else");
    }

    const saved = rows[0] as { version: number; status: string; updated_at: string };
    await syncUsages(id, source.content);
    await recordVersion({
      buildId: id,
      version: saved.version,
      kind: "restore",
      userId: user.id,
      status: saved.status,
      content: source.content,
      summary: source.name ? `Restored “${source.name}”` : "Restored an earlier version",
    });

    return { version: saved.version, status: saved.status, updatedAt: saved.updated_at, content: source.content as unknown };
  });
});
