import { command, form, getRequestEvent, query } from "$app/server";
import { auth } from "#lib/server/auth.js";
import { requireAuth } from "#lib/server/session.js";
import { report } from "#lib/server/report.js";
import { uploadToCloudinary } from "#lib/server/cloudinary.js";
import { InvalidImageError, readRasterDataUrl } from "#lib/server/image-upload.ts";
import { sql } from "#lib/server/database/index.js";
import { ACTIVITY_DAYS, recordActivity } from "#lib/server/activity.js";
import {
  changePasswordSchema,
  logCopySchema,
  recentActivitySchema,
  signOutDeviceSchema,
  updateProfileSchema,
  uploadAvatarSchema,
} from "#lib/schema/account.js";

export type AccountResult = {
  ok: boolean;
  error?: string;
  /** The saved name, so the page can update the header menu without another request. */
  name?: string;
  /** The saved photo address, or null once it is removed. */
  image?: string | null;
  /** True when the current password was wrong, so the message goes on that field. */
  wrongPassword?: boolean;
};

// better-auth refuses its sensitive actions (changing a password, signing out other devices) when the session is older
// than its freshAge (a day by default), answering "Session is not fresh". The person has to sign in again first.
const SIGN_IN_AGAIN = "For your security, sign out and sign back in first, then try again.";
function isNotFresh(error: unknown): boolean {
  const message = (error as { body?: { message?: unknown }; message?: unknown })?.body?.message ?? (error as { message?: unknown })?.message;
  return typeof message === "string" && message.toLowerCase().includes("not fresh");
}

export const updateProfile = form(updateProfileSchema, async ({ name }): Promise<AccountResult> => {
  requireAuth();
  const { request } = getRequestEvent();

  try {
    await auth.api.updateUser({ body: { name }, headers: request.headers });
    return { ok: true, name };
  } catch (error) {
    console.error("Failed to update profile", error);
    report(error, "account.updateProfile");
    return { ok: false, error: "Couldn't save your name. Try again." };
  }
});

export const changePassword = form(changePasswordSchema, async (data): Promise<AccountResult> => {
  requireAuth();
  const { request } = getRequestEvent();

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: data._currentPassword,
        newPassword: data._newPassword,
        // A changed password signs out every other device, which is the point of changing it.
        revokeOtherSessions: true,
      },
      headers: request.headers,
    });
    return { ok: true };
  } catch (error) {
    const code = (error as { body?: { code?: string } })?.body?.code;
    if (code === "INVALID_PASSWORD") {
      return { ok: false, wrongPassword: true, error: "That isn't your current password." };
    }
    if (isNotFresh(error)) return { ok: false, error: SIGN_IN_AGAIN };
    console.error("Failed to change password", error);
    report(error, "account.changePassword");
    return { ok: false, error: "Couldn't change your password. Try again." };
  }
});

// The most a photo may be once decoded. The page shrinks it to a 512 px square first, so a real one is far under this.
const MAX_AVATAR_BYTES = 300_000;

export const uploadAvatar = command(uploadAvatarSchema, async ({ base64 }): Promise<AccountResult> => {
  const user = requireAuth();
  const { request } = getRequestEvent();

  try {
    // The bytes are checked here, not just the data URL header. See image-upload.ts.
    const { blob } = readRasterDataUrl(base64, { maxBytes: MAX_AVATAR_BYTES });

    // One photo per person: a new upload replaces the old one under the same name.
    const url = await uploadToCloudinary(blob, `avatars/${user.id}`);
    await auth.api.updateUser({ body: { image: url }, headers: request.headers });
    return { ok: true, image: url };
  } catch (error) {
    if (error instanceof InvalidImageError) return { ok: false, error: error.message };
    console.error("Failed to upload profile photo", error);
    report(error, "account.uploadAvatar");
    return { ok: false, error: "Couldn't save your photo. Try again." };
  }
});

export const removeAvatar = command(async (): Promise<AccountResult> => {
  requireAuth();
  const { request } = getRequestEvent();

  try {
    // The file stays in Cloudinary until the next upload replaces it. Nothing points at it any more.
    await auth.api.updateUser({ body: { image: null }, headers: request.headers });
    return { ok: true, image: null };
  } catch (error) {
    console.error("Failed to remove profile photo", error);
    report(error, "account.removeAvatar");
    return { ok: false, error: "Couldn't remove your photo. Try again." };
  }
});

// ── Devices ──────────────────────────────────────────────────────────────────

export type Device = {
  /** The session id. The session's token never leaves the server. */
  id: string;
  /** "Chrome on macOS". */
  name: string;
  /** Picks the icon. */
  kind: "desktop" | "phone" | "tablet";
  current: boolean;
  /** ISO time the session was last used. */
  lastActive: string;
};

/** "Chrome on macOS" from a user-agent string. Not exact, only enough to recognise your own devices. */
function describeAgent(agent: string | null | undefined): string {
  if (!agent) return "Unknown device";
  const browser =
    /Edg\//.test(agent) ? "Edge"
    : /OPR\/|Opera/.test(agent) ? "Opera"
    : /Firefox\//.test(agent) ? "Firefox"
    : /Chrome\//.test(agent) ? "Chrome"
    : /Safari\//.test(agent) ? "Safari"
    : "Browser";
  const system =
    /iPhone|iPad/.test(agent) ? "iOS"
    : /Android/.test(agent) ? "Android"
    : /Windows/.test(agent) ? "Windows"
    : /Mac OS X|Macintosh/.test(agent) ? "macOS"
    : /CrOS/.test(agent) ? "ChromeOS"
    : /Linux/.test(agent) ? "Linux"
    : null;
  return system ? `${browser} on ${system}` : browser;
}

function kindOf(agent: string | null | undefined): Device["kind"] {
  if (!agent) return "desktop";
  if (/iPad|Tablet/.test(agent) || (/Android/.test(agent) && !/Mobile/.test(agent))) return "tablet";
  if (/iPhone|iPod|Android|Mobile/.test(agent)) return "phone";
  return "desktop";
}

/** When the password was last changed, or null if it never has been (or there is no password account). */
export const getPasswordChanged = query(async (): Promise<string | null> => {
  const user = requireAuth();
  // better-auth keeps the password on the credential account row and updates it when the password changes.
  const [row] = await sql`
    SELECT "updatedAt" FROM "account" WHERE "userId" = ${user.id} AND "providerId" = 'credential' LIMIT 1
  `;
  return row?.updatedAt ? new Date(row.updatedAt as string).toISOString() : null;
});

/** Every device that is signed in as you, newest use first. */
export const getDevices = query(async (): Promise<Device[]> => {
  const user = requireAuth();
  const { request } = getRequestEvent();

  // Read from the session table, not auth.api.listSessions: that one counts as a sensitive action and answers
  // "Session is not fresh" to anyone who signed in more than a day ago, which is most people. Seeing your own devices
  // is not sensitive. Signing one out still goes through better-auth below.
  const [sessions, current] = await Promise.all([
    sql`
      SELECT id, "userAgent", "updatedAt"
      FROM "session"
      WHERE "userId" = ${user.id} AND "expiresAt" > NOW()
    `,
    auth.api.getSession({ headers: request.headers }),
  ]);

  return sessions
    .map((session) => ({
      id: session.id as string,
      name: describeAgent((session.userAgent as string | null) ?? ""),
      kind: kindOf((session.userAgent as string | null) ?? ""),
      current: session.id === current?.session.id,
      lastActive: new Date(session.updatedAt as string).toISOString(),
    }))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.lastActive.localeCompare(a.lastActive));
});

/** Signs one other device out. The device you are using is signed out with Sign out, not here. */
export const signOutDevice = command(signOutDeviceSchema, async ({ id }): Promise<AccountResult> => {
  requireAuth();
  const { request } = getRequestEvent();

  try {
    const [sessions, current] = await Promise.all([
      auth.api.listSessions({ headers: request.headers }),
      auth.api.getSession({ headers: request.headers }),
    ]);
    // Only one of your own sessions can be found here, and never the one making this request.
    const target = sessions.find((session) => session.id === id);
    if (!target || target.id === current?.session.id) return { ok: false, error: "That device can't be signed out here." };

    await auth.api.revokeSession({ body: { token: target.token }, headers: request.headers });
    return { ok: true };
  } catch (error) {
    if (isNotFresh(error)) return { ok: false, error: SIGN_IN_AGAIN };
    console.error("Failed to sign out a device", error);
    report(error, "account.signOutDevice");
    return { ok: false, error: "Couldn't sign that device out. Try again." };
  }
});

export const signOutOtherDevices = command(async (): Promise<AccountResult> => {
  requireAuth();
  const { request } = getRequestEvent();

  try {
    await auth.api.revokeOtherSessions({ headers: request.headers });
    return { ok: true };
  } catch (error) {
    if (isNotFresh(error)) return { ok: false, error: SIGN_IN_AGAIN };
    console.error("Failed to sign out other devices", error);
    report(error, "account.signOutOtherDevices");
    return { ok: false, error: "Couldn't sign out your other devices. Try again." };
  }
});

// ── Recent activity ──────────────────────────────────────────────────────────

export type ActivityKind = "copy" | "edit";

export type ActivityItem = {
  /** The activity row. Not the build: one build can have many rows. */
  id: string;
  buildId: string;
  name: string;
  brand: string;
  kind: ActivityKind;
  /** ISO time the copy or edit happened. */
  at: string;
};

export type ActivityCounts = { all: number; copy: number; edit: number };

/**
 * Your copies and edits from the last 90 days, newest first. Builds that were deleted are left out.
 * The counts cover everything in the window, so the filter chips stay the same while one is chosen.
 */
export const getRecentActivity = query(recentActivitySchema, async ({ filter, offset, limit }) => {
  const user = requireAuth();
  const kind = filter === "all" ? null : filter;

  const [counts] = await sql`
    SELECT
      COUNT(*) FILTER (WHERE a.kind = 'copy')::int AS copy,
      COUNT(*) FILTER (WHERE a.kind = 'edit')::int AS edit
    FROM build_activity a
    JOIN builds b ON b.id = a.build_id AND b.deleted_at IS NULL
    WHERE a.user_id = ${user.id} AND a.created_at > NOW() - make_interval(days => ${ACTIVITY_DAYS})
  `;

  // One extra row says whether there is another page.
  const rows = await sql`
    SELECT
      a.id, a.build_id, a.kind, b.name, b.brand,
      to_char(a.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
    FROM build_activity a
    JOIN builds b ON b.id = a.build_id AND b.deleted_at IS NULL
    WHERE a.user_id = ${user.id}
      AND a.created_at > NOW() - make_interval(days => ${ACTIVITY_DAYS})
      AND (${kind}::text IS NULL OR a.kind = ${kind})
    ORDER BY a.created_at DESC, a.id DESC
    LIMIT ${limit + 1} OFFSET ${offset}
  `;

  const items: ActivityItem[] = rows.slice(0, limit).map((row) => ({
    id: row.id as string,
    buildId: row.build_id as string,
    name: row.name as string,
    brand: row.brand as string,
    kind: row.kind as ActivityKind,
    at: row.created_at as string,
  }));

  const total: ActivityCounts = { copy: counts.copy as number, edit: counts.edit as number, all: (counts.copy as number) + (counts.edit as number) };
  return { items, hasMore: rows.length > limit, counts: total };
});

/** Called when someone copies a build's code. Anyone who can see a build can copy it, so this needs sign-in only. */
export const logCopy = command(logCopySchema, async ({ id }): Promise<{ ok: boolean }> => {
  const user = requireAuth();
  await recordActivity(user.id, id, "copy");
  return { ok: true };
});
