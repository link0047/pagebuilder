import { WebStorageManager } from "#lib/utils/WebStorageManager.ts";

// Which sections are open in the Page structure, for each build, for as long as the tab lives. Session storage, so
// it is gone when the tab closes, and each tab has its own: nothing is saved to the account, and nothing goes stale.
//
// A section is found by its id, not its place in the page, so moving, adding and deleting sections leaves the rest
// as they were. A section with no saved entry takes the person's default (the "start sections collapsed" preference).

/** Section id to open (true) or closed (false). */
export type Expansion = Record<string, boolean>;

const store = new WebStorageManager("pagebuilder", {
  type: "sessionStorage",
  onError: (error, { operation, key }) => console.warn(`Section state: ${operation} ${key ?? ""} failed`, error),
});

const keyFor = (buildId: string) => `expanded-${buildId}`;

function isExpansion(value: unknown): value is Expansion {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((open) => typeof open === "boolean")
  );
}

/** What was saved for this build in this tab, or nothing. Safe on the server and when storage is blocked. */
export function loadExpansion(buildId: string | null | undefined): Expansion {
  if (!buildId) return {};
  return store.getJSON(keyFor(buildId), {} as Expansion, isExpansion);
}

/**
 * Saves the state for this build. Only ids that are still in the page are kept, so the entry can't grow past the size
 * of the page however many sections were added and deleted.
 */
export function saveExpansion(buildId: string | null | undefined, expansion: Expansion, existingIds: Iterable<string>): void {
  if (!buildId) return;
  const present = new Set(existingIds);
  const kept = Object.fromEntries(Object.entries(expansion).filter(([id]) => present.has(id)));
  if (Object.keys(kept).length === 0) store.removeItem(keyFor(buildId));
  else store.setJSON(keyFor(buildId), kept);
}
