import type { Build } from "./build.types";

/** What opening a build from the list does. */
export type OpenAction = "edit" | "view";

/**
 * What clicking a build's row or card does, or null when clicking it does nothing.
 *
 * It is the main button of that row, chosen by what this person can do with the build:
 * - a build in Recently deleted can only be restored, so a click does nothing
 * - an archived build opens view only
 * - a build someone else is editing opens view only, and so does anything for someone who can't edit
 * - anything else opens for editing
 */
export function openActionFor(build: Build, options: { lockedByOther: boolean; canEdit: boolean }): OpenAction | null {
  if (build.deletedAt) return null;
  if (build.archived || options.lockedByOther || !options.canEdit) return "view";
  return "edit";
}
