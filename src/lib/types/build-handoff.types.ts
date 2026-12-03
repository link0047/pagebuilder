// What the live lock stream tells a browser about one build. See lib/api/build-handoff.remote.ts.

/** How long a request waits for an answer. Matches expires_at in migration 0019. */
export const EDIT_REQUEST_WAIT_MS = 2 * 60 * 1000;

export type EditRequestStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "cancelled"
  | "superseded"
  /** Still marked pending in the database, but nobody answered in time. */
  | "expired";

/** A request from someone else, shown to the person editing. */
export type IncomingEditRequest = {
  id: string;
  requesterId: string;
  requesterName: string;
  createdAt: string;
  expiresAt: string;
};

/** The signed-in person's own latest request for this build. */
export type MyEditRequest = {
  id: string;
  status: EditRequestStatus;
  createdAt: string;
  expiresAt: string;
  respondedAt: string | null;
  /** Who was editing when it was made. */
  holderName: string | null;
};

/** How the signed-in person lost the build, for the person who lost it. */
export type LockHandoff = {
  kind: "accepted" | "taken_over";
  byId: string;
  byName: string;
  at: string;
};

export type BuildLockState = {
  /** Who holds the lock, if anyone does. Still set when the lock has gone stale. */
  holderId: string | null;
  holderName: string | null;
  /** The holder has been seen lately. False once the lock is stale, when anyone may take it. */
  active: boolean;
  lockedAt: string | null;
  /** Only filled in for the person who holds the lock. */
  incoming: IncomingEditRequest[];
  mine: MyEditRequest | null;
  handoff: LockHandoff | null;
};
