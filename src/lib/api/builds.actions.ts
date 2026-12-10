import { goto } from "$app/navigation";
import type { RemoteQuery } from "$app/server";
import { deleteBuild, duplicateBuild, getBuild, setBuildArchived } from "#lib/api/builds.remote.js";
import { acquireLock, releaseLock } from "#lib/api/build-locks.remote.js";
import { getAppState } from "#lib/components/app/app-state.svelte.ts";
import type { BuildListItem } from "#lib/types/builds.types.js";

// The list queries return BuildListItem rows (no content), so that is the type used here.

export type ActionResult =
  | { ok: true }
  | { ok: false; error: unknown };

// Both actions used to swallow errors and return nothing, so a caller could not tell a failed
// delete (e.g. 423, someone is editing the build) from a successful one and removed the card anyway.
// They still never throw. Callers branch on `ok`.
// `queries` is optional: pass list queries to refresh them, or omit it and update your own state.

export async function duplicateBuildAction(
  id: string,
  queries: RemoteQuery<BuildListItem[]>[] = [],
): Promise<ActionResult> {
  try {
    await duplicateBuild({ id });
    await Promise.all(queries.map((q) => q.refresh()));
    return { ok: true };
  } catch (error) {
    console.error("Failed to duplicate build:", error);
    return { ok: false, error };
  }
}

export async function deleteBuildAction(
  id: string,
  queries: RemoteQuery<BuildListItem[]>[] = [],
): Promise<ActionResult> {
  try {
    await deleteBuild({ id });
    await Promise.all(queries.map((q) => q.refresh()));
    return { ok: true };
  } catch (error) {
    console.error("Failed to delete build:", error);
    return { ok: false, error };
  }
}

export async function archiveBuildAction(id: string): Promise<ActionResult> {
  try {
    await setBuildArchived({ id, archived: true });
    return { ok: true };
  } catch (error) {
    console.error("Failed to archive build:", error);
    return { ok: false, error };
  }
}

/** Also brings back a deleted build. */
export async function restoreBuildAction(id: string): Promise<ActionResult> {
  try {
    await setBuildArchived({ id, archived: false });
    return { ok: true };
  } catch (error) {
    console.error("Failed to restore build:", error);
    return { ok: false, error };
  }
}

export type OpenBuildResult = ActionResult;

export type OpenBuildOptions = {
  /** Open without taking the lock, for a build someone else is editing. Nothing can be changed. */
  viewOnly?: boolean;
};

// The page this was called from, so Exit editing can go back to it (the Builds list keeps its filters in the address).
function rememberOrigin(appState: ReturnType<typeof getAppState>) {
  if (typeof location === "undefined") return;
  appState.setReturnTo(location.pathname + location.search);
}

// Opens an existing, persisted build into the editor:
// acquire the lock (unless viewing), fetch full content, load into app state, navigate.
// Never throws. Callers branch on `ok`.
export async function openBuildAction(
  appState: ReturnType<typeof getAppState>,
  build: { id: string; locked_by_name?: string | null },
  options: OpenBuildOptions = {},
): Promise<OpenBuildResult> {
  const viewOnly = options.viewOnly ?? false;

  // A saved section or template with changes that aren't saved: opening a build would replace them.
  if (appState.libraryItem && appState.isDirty) {
    const message = "Save or discard your changes to the saved section or template first.";
    appState.setStatusMessage(message);
    return { ok: false, error: new Error(message) };
  }

  rememberOrigin(appState);

  // Already open the way it was asked for: go back to it as it is. Loading it again would replace
  // unsaved edits with the saved copy.
  if (appState.currentBuildId === build.id && appState.isViewOnly === viewOnly) {
    await goto("/editor");
    return { ok: true };
  }

  // Opening something else lets go of the lock on the build being left. A viewer holds no lock.
  const previousId = appState.currentBuildId;
  const releasePrevious =
    previousId && previousId !== build.id && !appState.isViewOnly ? previousId : null;

  let locked = false;
  try {
    if (!viewOnly) {
      await acquireLock({ id: build.id });
      locked = true;
    }

    // getBuild is cached by its arguments, so ask for a fresh copy. Otherwise a build someone has
    // edited since you last opened it would load as it was then.
    const request = getBuild({ id: build.id });
    await request.refresh();
    const full = await request;

    // version is sent back as baseVersion on save. build_type was previously not passed,
    // which loaded every build as "homepage".
    appState.loadBuild(full.content, full.id, full.name, full.build_type, full.version, full.brand, full.status);

    if (viewOnly) {
      appState.enterViewOnly(full.locked_by_name ?? build.locked_by_name ?? "");
      // Nobody holds it any more: the banner offers to take over.
      if (!full.locked_by) appState.setViewOnlyHolder(null);
    } else {
      appState.acquireLock(appState.user?.id ?? "");
    }

    if (releasePrevious) releaseLock({ id: releasePrevious }).catch(() => {});
    await goto("/editor");
    return { ok: true };
  } catch (error) {
    // Don't leave the build locked if opening failed after the lock was taken.
    if (locked) releaseLock({ id: build.id }).catch(() => {});

    const status = (error as { status?: number })?.status;
    appState.setStatusMessage(
      status === 423
        ? `This build is being edited by ${build.locked_by_name ?? "another user"}`
        : "Couldn't open this build. Try again.",
    );
    return { ok: false, error };
  }
}
