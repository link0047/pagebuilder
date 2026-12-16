import {
  cancelEditRequest,
  requestEdit,
  respondToEditRequest,
  takeOverBuild,
  watchBuildLock
} from "#lib/api/build-handoff.remote.ts";
import type { getAppState } from "#lib/components/app/app-state.svelte.ts";
import type { BuildLockState, IncomingEditRequest } from "#lib/types/build-handoff.types.ts";
import { reportClientMessage, reasonOf } from "#lib/utils/report-client.ts";

type AppState = ReturnType<typeof getAppState>;

export type HandoffHooks = {
  /** Saves what is unsaved. True when nothing is left unsaved afterwards. */
  flushSave(): Promise<boolean>;
  /** Opens the build as its editor (takes the lock, loads it). True when it worked. */
  openAsEditor(id: string): Promise<boolean>;
  notify(message: string): void;
};

/** Shown to the person who was editing when the build went to someone else. */
export type LostBuild = {
  kind: "taken_over" | "other";
  byName: string;
  /** Their unsaved changes as JSON, so nothing they typed has to be lost. Null when there were none. */
  unsaved: string | null;
};

const messageOf = (failure: unknown, fallback: string) =>
  (failure as { body?: { message?: string } })?.body?.message ?? fallback;

/**
 * Handing a build over. Watches the open build's lock and covers three people:
 *   the one editing  sees requests, answers them, and learns at once if the build was taken from them
 *   the one asking   asks, waits, and opens the build for editing as soon as it is handed over
 *   an admin         may take the build over
 * Call it while the layout starts up, because it sets up an effect.
 */
export function createHandoff(appState: AppState, hooks: HandoffHooks) {
  let lock = $state.raw<BuildLockState | null>(null);
  let lost = $state.raw<LostBuild | null>(null);
  // An id while answering that request, otherwise what is being sent.
  let busy = $state<string | null>(null);
  let takeOverOpen = $state(false);

  // Per open build. Plain values, because nothing draws from them.
  let wasHolder = false;
  let requestedHere = new Set<string>();
  let reported = new Set<string>();
  let opening = false;

  const myId = () => appState.user?.id ?? null;

  function handle(value: BuildLockState) {
    const me = myId();
    if (!me) return;

    // Only someone who was seen holding the lock can lose it. A value from just before taking it doesn't count.
    if (!appState.isViewOnly && value.holderId === me) wasHolder = true;

    if (!appState.isViewOnly && wasHolder && value.holderId && value.holderId !== me && value.active) {
      loseBuild(value);
      return;
    }

    if (appState.isViewOnly) outcomeOfMyRequest(value);
  }

  function loseBuild(value: BuildLockState) {
    wasHolder = false;
    const unsaved = appState.isDirty ? JSON.stringify(appState.pageTree, null, 2) : null;
    const byName = value.handoff?.byName ?? value.holderName ?? "Someone";
    lost = { kind: value.handoff?.kind === "taken_over" ? "taken_over" : "other", byName, unsaved };
    appState.enterViewOnly(value.holderName ?? byName);
  }

  async function outcomeOfMyRequest(value: BuildLockState) {
    const mine = value.mine;
    const id = appState.currentBuildId;
    // Only what this browser asked for. An old answer from earlier doesn't open the build by itself.
    if (!mine || !id || !requestedHere.has(mine.id)) return;

    const key = `${mine.id}:${mine.status}`;
    if (mine.status === "pending" || mine.status === "cancelled" || reported.has(key)) return;
    reported.add(key);

    const who = mine.holderName ?? "They";
    switch (mine.status) {
      case "accepted": {
        if (opening) return;
        opening = true;
        const ok = await hooks.openAsEditor(id);
        opening = false;
        hooks.notify(ok ? `${who} handed the build over. You can edit it now.` : "Couldn't open the build for editing. Try again.");
        return;
      }
      case "declined":
        return hooks.notify(`${who} isn't ready to hand it over. You can ask again in a minute.`);
      case "expired":
        return hooks.notify(`${who} didn't answer. You can ask again, or ask an admin to take over.`);
      case "superseded":
        return hooks.notify("The build went to someone else.");
    }
  }

  // Follows the open build.
  $effect(() => {
    const id = appState.currentBuildId;
    lock = null;
    wasHolder = false;
    requestedHere = new Set();
    reported = new Set();
    opening = false;
    if (!id) return;

    const iterator = (watchBuildLock({ id }) as unknown as AsyncIterable<BuildLockState>)[Symbol.asyncIterator]();
    let closed = false;

    (async () => {
      try {
        while (!closed) {
          const next = await iterator.next();
          if (next.done || closed) break;
          lock = next.value;
          handle(next.value);
        }
      } catch (failure) {
        if (!closed) {
          console.error("Live build lock stopped:", failure);
          reportClientMessage("Live build lock stopped", "live.build-lock", { reason: reasonOf(failure) });
        }
      }
    })();

    return () => {
      closed = true;
      void iterator.return?.();
    };
  });

  return {
    get lock() {
      return lock;
    },
    get lost() {
      return lost;
    },
    get busy() {
      return busy;
    },
    get takeOverOpen() {
      return takeOverOpen;
    },
    set takeOverOpen(value: boolean) {
      takeOverOpen = value;
    },

    /** Requests for the person editing, while they are the one editing. */
    get incoming(): IncomingEditRequest[] {
      const me = myId();
      return lock && me && !appState.isViewOnly && lock.holderId === me ? lock.incoming : [];
    },

    /** The signed-in person has asked and is waiting for an answer. */
    get waiting(): boolean {
      return appState.isViewOnly && lock?.mine?.status === "pending";
    },

    /** Someone is editing and has been seen lately, so there is something to ask. */
    get holderActive(): boolean {
      return Boolean(lock?.active);
    },

    /** When the person editing was last seen, as an ISO time. */
    get lastSeen(): string | null {
      return lock?.lockedAt ?? null;
    },

    dismissLost() {
      lost = null;
    },

    async request() {
      const id = appState.currentBuildId;
      if (!id || busy) return;

      busy = "request";
      try {
        const { id: requestId } = await requestEdit({ id });
        requestedHere.add(requestId);
        const holderName = lock?.holderName ?? null;
        const now = new Date();
        // Shown now rather than at the next check a few seconds on.
        if (lock) {
          lock = {
            ...lock,
            mine: {
              id: requestId,
              status: "pending",
              createdAt: now.toISOString(),
              expiresAt: new Date(now.getTime() + 2 * 60 * 1000).toISOString(),
              respondedAt: null,
              holderName
            }
          };
        }
        hooks.notify(`Asked ${holderName ?? "them"} to hand it over. They have two minutes to answer.`);
      } catch (failure) {
        hooks.notify(messageOf(failure, "Couldn't send the request. Try again."));
      } finally {
        busy = null;
      }
    },

    async cancel() {
      const mine = lock?.mine;
      if (!mine || mine.status !== "pending" || busy) return;

      busy = "cancel";
      try {
        await cancelEditRequest({ id: mine.id });
        if (lock) lock = { ...lock, mine: { ...mine, status: "cancelled" } };
      } catch (failure) {
        hooks.notify(messageOf(failure, "Couldn't cancel the request. Try again."));
      } finally {
        busy = null;
      }
    },

    /** Yes saves what is unsaved first, so the next person starts from everything. */
    async respond(request: IncomingEditRequest, accept: boolean) {
      if (busy) return;

      busy = request.id;
      try {
        if (accept && !(await hooks.flushSave())) {
          hooks.notify("Couldn't save your changes, so the build can't be handed over yet.");
          return;
        }
        await respondToEditRequest({ id: request.id, accept });
        if (lock) lock = { ...lock, incoming: lock.incoming.filter((entry) => entry.id !== request.id) };
        if (accept) {
          wasHolder = false;
          appState.enterViewOnly(request.requesterName);
          hooks.notify(`${request.requesterName} can edit now.`);
        }
      } catch (failure) {
        hooks.notify(messageOf(failure, "Couldn't send your answer. Try again."));
      } finally {
        busy = null;
      }
    },

    /** An admin takes the build. Whatever the person editing had not saved is gone. */
    async takeOver() {
      const id = appState.currentBuildId;
      if (!id || busy) return;

      busy = "takeover";
      try {
        await takeOverBuild({ id });
        takeOverOpen = false;
        const ok = await hooks.openAsEditor(id);
        hooks.notify(ok ? "You took over the build." : "Couldn't open the build for editing. Try again.");
      } catch (failure) {
        hooks.notify(messageOf(failure, "Couldn't take over the build. Try again."));
      } finally {
        busy = null;
      }
    }
  };
}

export type Handoff = ReturnType<typeof createHandoff>;
