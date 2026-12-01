import { getRequestEvent } from "$app/server";
import { error, redirect } from "@sveltejs/kit";
import type { BuildStatus } from "#lib/types/builds.types.js";
import { parseRole, roleCan, type Capability, type Role } from "#lib/types/roles.types.js";

// role and status come from the "user" table (migration 0012) through better-auth's additionalFields.
type SessionUser = { email: string; role?: unknown; status?: unknown };

type AuthOptions = {
  /** For the page that tells a person their access is pending. Everything else refuses them. */
  allowPending?: boolean;
};

export function requireAuth(options: AuthOptions = {}) {
  const { locals } = getRequestEvent();
  if (!locals.user) redirect(307, "/login");

  const status = (locals.user as SessionUser).status;
  if (!options.allowPending && (status === "pending" || status === "denied")) {
    error(403, status === "pending" ? "Your access request is waiting for an admin." : "Your access was removed.");
  }
  return locals.user;
}

/** The person's role. A missing or unknown role is a Viewer. */
export function roleOf(user: SessionUser): Role {
  return parseRole(user.role);
}

export function can(user: SessionUser, capability: Capability): boolean {
  return roleCan(roleOf(user), capability);
}

/** Signs the person in and refuses (403) unless their role allows this. Returns the user. */
export function requireCan(capability: Capability) {
  const user = requireAuth();
  if (!can(user, capability)) error(403, "Your role can't do that.");
  return user;
}

export function isAdmin(user: SessionUser) {
  return roleOf(user) === "admin";
}

// Moving a build between statuses:
//   Draft      anyone who can edit, and reviewers (who send a build back to Draft)
//   In Review  sending for review
//   anything else (Approved, Ready, Live)  approving
export function canChangeStatus(user: SessionUser, to: BuildStatus) {
  if (to === "Draft") return can(user, "edit") || can(user, "approve");
  if (to === "In Review") return can(user, "sendForReview");
  return can(user, "approve");
}
