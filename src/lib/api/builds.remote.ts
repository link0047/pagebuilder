import { query, command } from "$app/server";
import { error } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import { uploadToCloudinary } from "#lib/server/cloudinary.js";
import { InvalidImageError, readRasterDataUrl, sniffRasterType } from "#lib/server/image-upload.ts";
import { requireAuth, requireCan, canChangeStatus, isAdmin } from "#lib/server/session.js";
import { withErrors } from "#lib/server/errors.js";
import {
  DEFAULT_PAGE_SIZE,
  LOCK_STALE_INTERVAL,
  buildFilters,
  buildListSelect,
  jsonb,
  keysetClause,
  lockAvailableFor,
} from "#lib/server/builds/queries.js";
import { syncUsages } from "#lib/server/builds/usages.js";
import { recordVersion, recordStatusVersion } from "#lib/server/builds/versions.js";
import { recordActivity } from "#lib/server/activity.js";
import { report, reportMessage } from "#lib/server/report.js";
import { watchHealth } from "#lib/server/live.ts";
import {
  createBuildSchema,
  deleteBuildSchema,
  duplicateBuildSchema,
  getBuildSchema,
  listBuildsSchema,
  recentBuildsSchema,
  setBuildArchivedSchema,
  setBuildStatusSchema,
  setBuildThumbnailSchema,
  reportThumbnailFailureSchema,
  updateBuildSchema,
  uploadThumbnailSchema,
} from "#lib/schema/builds.js";
import {
  BUILD_STATUS_TRANSITIONS,
  type BuildListItem,
  type BuildResult,
  type BuildStatus,
} from "#lib/types/builds.types.js";

export const getBuilds = query(
  listBuildsSchema,
  async ({ cursor, limit = DEFAULT_PAGE_SIZE, ...filters }) => {
    requireAuth();
    return (await sql`
      ${buildListSelect}
      WHERE ${keysetClause(cursor)}
        AND ${buildFilters(filters)}
      ORDER BY b.created_at DESC, b.id DESC
      LIMIT ${limit}
    `) as unknown as BuildListItem[];
  },
);

// For the builds page. BuildManager scopes, filters and sorts the whole list in the browser, so this takes
// only the cursor and page size, and includes archived and recently deleted builds (the Archived tab).
// Page through it until a page comes back short.
export const getBuildList = query(listBuildsSchema, async ({ cursor, limit = DEFAULT_PAGE_SIZE }) => {
  requireAuth();
  return (await sql`
    ${buildListSelect}
    WHERE ${keysetClause(cursor)}
      AND (b.deleted_at IS NULL OR b.deleted_at > NOW() - INTERVAL '30 days')
    ORDER BY b.created_at DESC, b.id DESC
    LIMIT ${limit}
  `) as unknown as BuildListItem[];
});

// ---- Live list ----
// Streams the list the builds page shows. Every value is the whole list, never a change to apply, because a live
// query keeps only the latest pending value when the browser reads slower than the server yields.
// Each pass asks the database for one short fingerprint of everything that is shown (including whether each lock is
// still live, which changes with the clock and not with any row) and sends the list only when the fingerprint moves.
// The first value goes out straight away. Cost: one small query every LIVE_POLL_MS for each open builds page.
const LIVE_POLL_MS = 5_000;
// The same cap the builds page loads with.
const LIVE_MAX_BUILDS = 1000;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const watchBuildList = query.live(async function* () {
  requireAuth();

  const health = watchHealth("build list");
  let last: string | null = null;
  while (true) {
    try {
      const [{ fingerprint }] = await sql`
        SELECT COALESCE(md5(string_agg(
          ROW(
            b.id, b.version, b.updated_at, b.name, b.status, b.brand, b.thumbnail_url, b.locked_by,
            (b.locked_by IS NOT NULL AND b.locked_at >= NOW() - (${LOCK_STALE_INTERVAL})::interval),
            b.archived_at, b.deleted_at, b.goes_live_at, b.last_copied_to_cms_at, b.cms_copied_version, b.is_template
          )::text,
          ',' ORDER BY b.id
        )), '') AS fingerprint
        FROM (
          SELECT
            id, version, updated_at, name, status, brand, thumbnail_url, locked_by, locked_at, archived_at, deleted_at,
            goes_live_at, last_copied_to_cms_at, cms_copied_version, is_template
          FROM builds
          WHERE deleted_at IS NULL OR deleted_at > NOW() - INTERVAL '30 days'
          ORDER BY created_at DESC, id DESC
          LIMIT ${LIVE_MAX_BUILDS}
        ) b
      `;

      if (fingerprint !== last) {
        last = fingerprint;
        yield (await sql`
          ${buildListSelect}
          WHERE (b.deleted_at IS NULL OR b.deleted_at > NOW() - INTERVAL '30 days')
          ORDER BY b.created_at DESC, b.id DESC
          LIMIT ${LIVE_MAX_BUILDS}
        `) as unknown as BuildListItem[];
      }
      health.succeeded();
    } catch (error) {
      // A database hiccup shouldn't end the stream. The next pass tries again, more slowly while it keeps failing.
      health.failed(error);
    }
    await sleep(health.delay(LIVE_POLL_MS));
  }
});

export const getUserBuilds = query(
  listBuildsSchema,
  async ({ cursor, limit = DEFAULT_PAGE_SIZE, ...filters }) => {
    const user = requireAuth();
    return (await sql`
      ${buildListSelect}
      WHERE b.created_by = ${user.id}
        AND ${keysetClause(cursor)}
        AND ${buildFilters(filters)}
      ORDER BY b.created_at DESC, b.id DESC
      LIMIT ${limit}
    `) as unknown as BuildListItem[];
  },
);

export const getRecentBuilds = query(recentBuildsSchema, async ({ limit = 5 }) => {
  requireAuth();
  return (await sql`
    ${buildListSelect}
    ORDER BY b.created_at DESC, b.id DESC
    LIMIT ${limit}
  `) as unknown as BuildListItem[];
});

// People who have created at least one build. Feeds the author filter dropdown.
export const getBuildAuthors = query(async () => {
  requireAuth();
  return (await sql`
    SELECT u.id, u.name
    FROM "user" u
    WHERE EXISTS (SELECT 1 FROM builds b WHERE b.created_by = u.id)
    ORDER BY u.name
  `) as unknown as { id: string; name: string }[];
});

// Single full row (with content and version) for opening a build in the editor.
export const getBuild = query(getBuildSchema, async ({ id }) => {
  requireAuth();
  const result = (await sql`
    SELECT
      b.id, b.name, b.build_type, b.brand, b.status, b.version,
      to_char(b.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at, to_char(b.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
      b.content, b.thumbnail_url, b.locked_by, to_char(b.locked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS locked_at,
      u1.name AS author,
      u2.name AS updated_by_name,
      u3.name AS locked_by_name
    FROM builds b
    LEFT JOIN "user" u1 ON b.created_by = u1.id
    LEFT JOIN "user" u2 ON b.updated_by = u2.id
    LEFT JOIN "user" u3 ON b.locked_by = u3.id
    WHERE b.id = ${id}
  `) as unknown as BuildResult[];

  if (result.length === 0) error(404, "Build not found");
  return result[0];
});

// Cheap check used while viewing a build someone else is editing: no content, so it can be polled.
// The viewer fetches the full build with getBuild only when `version` has moved. `lock_active` is
// the same stale-lock test the build list uses.
export const getBuildHead = query(getBuildSchema, async ({ id }) => {
  requireAuth();
  const [row] = await sql`
    SELECT
      b.version,
      b.name,
      b.status,
      b.deleted_at IS NOT NULL AS deleted,
      b.locked_by,
      u.name AS locked_by_name,
      (b.locked_by IS NOT NULL AND b.locked_at >= NOW() - (${LOCK_STALE_INTERVAL})::interval) AS lock_active
    FROM builds b
    LEFT JOIN "user" u ON b.locked_by = u.id
    WHERE b.id = ${id}
  `;
  if (!row) error(404, "Build not found");
  return row as {
    version: number;
    name: string;
    status: BuildStatus;
    deleted: boolean;
    locked_by: string | null;
    locked_by_name: string | null;
    lock_active: boolean;
  };
});

// builds.thumbnail_url is NOT NULL. Same placeholder the editor layout uses until a real thumbnail is captured.
const PLACEHOLDER_THUMBNAIL = "https://placehold.co/400x400";

/**
 * A freeform build is the sections alone, with no page around them, so a new one is saved with the page wrapper off
 * (PageSettings.wrapper in components/types.ts). A template or build it was started from that already says
 * otherwise is left as it is.
 */
function withTypeDefaults<T>(buildType: string, content: T): T {
  const tree = content as { type?: string; settings?: { wrapper?: boolean } } | null;
  if (buildType !== "freeform" || !tree || tree.type !== "root" || tree.settings?.wrapper !== undefined) return content;
  return { ...tree, settings: { ...tree.settings, wrapper: false } } as T;
}

export const createBuild = command(
  createBuildSchema,
  async ({ name, buildType, brand, content: submitted, thumbnailUrl, goesLiveAt }) => {
    const user = requireCan("edit");
    const content = withTypeDefaults(buildType, submitted);
    return withErrors("Failed to create build", async () => {
      const [row] = await sql`
        INSERT INTO builds (name, build_type, brand, content, thumbnail_url, goes_live_at, created_by, updated_by)
        VALUES (${name}, ${buildType}, ${brand}, ${jsonb(content)}::jsonb, ${thumbnailUrl ?? PLACEHOLDER_THUMBNAIL}, ${goesLiveAt ?? null}::timestamptz, ${user.id}, ${user.id})
        RETURNING id, name, version
      `;
      await syncUsages(row.id, content);
      await recordVersion({ buildId: row.id, version: row.version, kind: "created", userId: user.id, status: "Draft", content });
      return row as { id: string; name: string; version: number };
    });
  },
);

export const updateBuild = command(
  updateBuildSchema,
  async ({ id, baseVersion, name, buildType, brand, content, thumbnailUrl, source }) => {
    const user = requireCan("edit");
    return withErrors("Failed to update build", async () => {
      // updated_at is set by the trigger. Saving content to a build that is In Review, Approved or Ready sends it back
      // to Draft (EDIT_RESETS_STATUS in builds.types.ts). A rename or other non-content save leaves the status alone.
      const rows = await sql`
        UPDATE builds b
        SET
          name = COALESCE(${name ?? null}, name),
          build_type = COALESCE(${buildType ?? null}, build_type),
          brand = COALESCE(${brand ?? null}, brand),
          content = COALESCE(${content ? jsonb(content) : null}::jsonb, content),
          thumbnail_url = COALESCE(${thumbnailUrl ?? null}, thumbnail_url),
          status = CASE
            WHEN ${content !== undefined}::boolean AND b.status IN ('In Review', 'Approved', 'Ready') THEN 'Draft'
            ELSE b.status
          END,
          updated_by = ${user.id},
          version = version + 1
        WHERE b.id = ${id}
          AND b.version = ${baseVersion}
          AND ${lockAvailableFor(user.id)}
        RETURNING b.id, b.name, b.status, to_char(b.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at, b.version, b.locked_by, to_char(b.locked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS locked_at
      `;

      if (rows.length === 0) {
        // Tell "someone else holds a live lock" (423) apart from "your copy is stale" (409).
        const [existing] = await sql`
          SELECT u.name AS locked_by_name, NOT ${lockAvailableFor(user.id)} AS locked_by_other
          FROM builds b
          LEFT JOIN "user" u ON u.id = b.locked_by
          WHERE b.id = ${id}
        `;
        if (!existing) error(404, "Build not found");
        if (existing.locked_by_other) {
          error(423, `Build is locked by ${existing.locked_by_name ?? "another user"}`);
        }
        error(409, "Build was modified by someone else");
      }

      if (content) {
        await syncUsages(id, content);
        // Shown on Recent activity. Never lets a logging problem fail the save.
        await recordActivity(user.id, id, "edit");
        await recordVersion({
          buildId: id,
          version: rows[0].version,
          kind: source === "manual" ? "manual" : "auto",
          userId: user.id,
          status: rows[0].status,
          content,
        });
      }
      return rows[0];
    });
  },
);

// Called after every save once the new screenshot is uploaded. It does not bump `version`,
// so a thumbnail update can never make the next content save conflict.
export const setBuildThumbnail = command(setBuildThumbnailSchema, async ({ id, thumbnailUrl }) => {
  const user = requireCan("edit");
  return withErrors("Failed to update thumbnail", async () => {
    const rows = await sql`
      UPDATE builds b
      SET thumbnail_url = ${thumbnailUrl}
      WHERE b.id = ${id} AND ${lockAvailableFor(user.id)}
      RETURNING b.id
    `;
    if (rows.length === 0) error(423, "Build is locked by another user");
    return { success: true };
  });
});

// The editor could not take or save a build's picture. Nothing to change, only a line in the server log with who it
// was, so a failure that happens on one person's machine can be found.
export const reportThumbnailFailure = command(reportThumbnailFailureSchema, async ({ buildId, stage, message }) => {
  const user = requireAuth();
  console.error(`[thumbnail] ${stage} failed for build ${buildId}, user ${user.id}: ${message}`);
  reportMessage(`Thumbnail ${stage} failed`, "builds.thumbnail", { stage, buildId, message: String(message).slice(0, 300) });
  return { success: true };
});

export const setBuildStatus = command(setBuildStatusSchema, async ({ id, baseVersion, status }) => {
  const user = requireAuth();
  return withErrors("Failed to change status", async () => {
    const [current] = await sql`SELECT status FROM builds WHERE id = ${id}`;
    if (!current) error(404, "Build not found");

    const from = current.status as BuildStatus;
    if (!BUILD_STATUS_TRANSITIONS[from].includes(status)) {
      error(400, `A build can't move from ${from} to ${status}`);
    }
    if (!canChangeStatus(user, status)) {
      error(403, `Your role can't move a build to ${status}`);
    }

    const rows = await sql`
      UPDATE builds
      SET status = ${status}, updated_by = ${user.id}, version = version + 1
      WHERE id = ${id} AND version = ${baseVersion} AND status = ${from}
      RETURNING id, status, version, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at
    `;
    if (rows.length === 0) error(409, "Build was modified by someone else");
    await recordStatusVersion(id, rows[0].version, user.id, from, status);
    return rows[0];
  });
});

// Why an UPDATE matched no row: there is no such live build (404), the caller isn't allowed to
// change it (403, only when `ownerOnly` names the user who must own it), or someone else holds the lock (423).
async function failMutation(id: string, notFound: string, ownerOnly?: string): Promise<never> {
  const [existing] = await sql`
    SELECT u.name AS locked_by_name, b.created_by
    FROM builds b
    LEFT JOIN "user" u ON b.locked_by = u.id
    WHERE b.id = ${id} AND b.deleted_at IS NULL
  `;
  if (!existing) error(404, notFound);
  if (ownerOnly && String(existing.created_by) !== String(ownerOnly)) {
    error(403, "Only the person who created this build, or an admin, can delete it.");
  }
  error(423, `Build is locked by ${existing.locked_by_name ?? "another user"}`);
}

// Soft delete: the build moves to Archived > Recently deleted and can be restored for 30 days.
// The person who created it can delete it, and so can an admin (the only one who can when its creator's account is gone).
export const deleteBuild = command(deleteBuildSchema, async ({ id }) => {
  const user = requireCan("edit");
  return withErrors("Failed to delete build", async () => {
    const result = await sql`
      UPDATE builds b
      SET deleted_at = NOW(), locked_by = NULL, locked_at = NULL
      WHERE b.id = ${id}
        AND (b.created_by = ${user.id} OR ${isAdmin(user)}::boolean)
        AND b.deleted_at IS NULL
        AND ${lockAvailableFor(user.id)}
      RETURNING b.id
    `;
    if (result.length === 0) {
      // Deleting something you already deleted is a no-op, not an error. This happens when the
      // list on screen is out of date, and the caller refreshes it afterwards.
      const [already] = await sql`
        SELECT 1 AS found FROM builds b
        WHERE b.id = ${id} AND (b.created_by = ${user.id} OR ${isAdmin(user)}::boolean) AND b.deleted_at IS NOT NULL
      `;
      if (already) return { success: true };
      // An admin is never turned away for not being the creator, so for them this can only be missing or locked.
      await failMutation(id, "Build not found", isAdmin(user) ? undefined : user.id);
    }
    return { success: true };
  });
});

// Archive hides a build from the main list. Restore also brings back a deleted build.
// Neither bumps version or updated_at (see the 0004 trigger), so an open editor is not made stale.
export const setBuildArchived = command(setBuildArchivedSchema, async ({ id, archived }) => {
  const user = requireCan("edit");
  return withErrors("Failed to update build", async () => {
    const result = archived
      ? await sql`
          UPDATE builds b
          SET archived_at = NOW()
          WHERE b.id = ${id} AND b.deleted_at IS NULL AND ${lockAvailableFor(user.id)}
          RETURNING b.id
        `
      : await sql`
          UPDATE builds b
          SET archived_at = NULL, deleted_at = NULL
          WHERE b.id = ${id}
          RETURNING b.id
        `;
    if (result.length === 0) await failMutation(id, "Build not found");
    return { success: true };
  });
});

/**
 * Gives a copied build its own screenshot. The copy starts with the original's picture, which is a file stored
 * under the original's id: left alone, the copy would show whatever the original's screenshot becomes the next
 * time the original is edited, and its own screenshot would be saved over nothing it can be told apart from.
 *
 * Best effort. Anything that goes wrong (not one of our pictures, a failed download, bytes that are not an image)
 * returns null and the copy keeps the original's URL until it takes a screenshot of its own.
 */
async function copyThumbnail(url: string | null, newId: string): Promise<string | null> {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    // Only our own picture host. The URL comes from the database, but a fetch from the server is not made to anywhere else.
    if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".cloudinary.com")) return null;

    const response = await fetch(parsed);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_THUMBNAIL_BYTES) return null;
    const type = sniffRasterType(bytes);
    if (!type) return null;

    return await uploadToCloudinary(new Blob([bytes], { type }), `builds/${newId}`);
  } catch (failure) {
    console.error("Failed to copy the thumbnail of a duplicated build", failure);
    report(failure, "builds.copyThumbnail");
    return null;
  }
}

export const duplicateBuild = command(duplicateBuildSchema, async ({ id }) => {
  const user = requireCan("edit");
  return withErrors("Failed to duplicate build", async () => {
    const [build] = await sql`
      SELECT name, build_type, brand, content, thumbnail_url
      FROM builds
      WHERE id = ${id}
    `;
    if (!build) error(404, "Build not found");

    // The copy starts as a Draft at version 1, whatever the original's status.
    const [row] = await sql`
      INSERT INTO builds (name, build_type, brand, content, thumbnail_url, created_by, updated_by)
      VALUES (
        ${`${build.name} (Copy)`},
        ${build.build_type},
        ${build.brand},
        ${jsonb(build.content)}::jsonb,
        ${build.thumbnail_url},
        ${user.id},
        ${user.id}
      )
      RETURNING id, name, version
    `;
    await syncUsages(row.id, build.content);

    // The copy is created by whoever copied it (created_by and updated_by above), and its history says so:
    // it starts with a Created entry from them, as a new build does, not with the next person who edits it.
    await recordVersion({ buildId: row.id, version: row.version, kind: "created", userId: user.id, status: "Draft", content: build.content });

    // Its own screenshot, so it is not tied to the original's.
    const thumbnailUrl = await copyThumbnail(build.thumbnail_url, row.id);
    if (thumbnailUrl) await sql`UPDATE builds SET thumbnail_url = ${thumbnailUrl} WHERE id = ${row.id}`;

    return { id: row.id, name: row.name } as { id: string; name: string };
  });
});

// The most a thumbnail may be once decoded. The base64 text is a third longer, see MAX_THUMBNAIL_BASE64_LENGTH.
const MAX_THUMBNAIL_BYTES = 1_500_000;

export const uploadThumbnail = command(
  uploadThumbnailSchema,
  async ({ base64, buildId, folder }) => {
    // This had no sign-in check before. Saving a thumbnail goes with editing a build.
    requireCan("edit");
    // The bytes are checked here, not just the data URL header. See image-upload.ts.
    let blob: Blob;
    try {
      ({ blob } = readRasterDataUrl(base64, { maxBytes: MAX_THUMBNAIL_BYTES }));
    } catch (failure) {
      if (failure instanceof InvalidImageError) error(400, failure.message);
      throw failure;
    }
    // folder is one of a fixed list (see uploadThumbnailSchema), so it can't point at someone else's files.
    const publicId = `${folder}/${buildId}`;
    const url = await uploadToCloudinary(blob, publicId);
    return { url };
  },
);
