import type { SaveResult } from "#lib/types/settings.types.js";

export type SaveStatus = { kind: "saving" | "saved" | "error"; text: string };

/**
 * Tracks the save of the setting that changed last. The status shows on that row and stays there, in plain text,
 * until another setting changes, so it is not a toast and nothing disappears on a timer.
 */
export function createSettingsSaver() {
  let current = $state<{ key: string } & SaveStatus | null>(null);
  // Two quick changes can finish out of order. Only the newest one is allowed to set the status.
  let latest = 0;

  return {
    /** The status for one row, or null when another row changed last. */
    statusFor(key: string): SaveStatus | null {
      return current?.key === key ? current : null;
    },

    /**
     * Saves one change. `revert` puts the control back if the save fails, so the screen never shows a value that was not kept.
     */
    async run(key: string, label: string, save: () => Promise<SaveResult>, revert: () => void): Promise<void> {
      const mine = ++latest;
      current = { key, kind: "saving", text: "Saving…" };

      const fail = (text: string) => {
        revert();
        if (mine === latest) current = { key, kind: "error", text };
      };

      try {
        const result = await save();
        if (!result.ok) return fail(result.error ?? `Couldn't save ${label}. Try again.`);
        if (mine === latest) current = { key, kind: "saved", text: "Saved" };
      } catch (error) {
        console.error("Failed to save setting", key, error);
        fail(`Couldn't save ${label}. Try again.`);
      }
    },
  };
}
