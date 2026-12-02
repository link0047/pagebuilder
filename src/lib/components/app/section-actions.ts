import { getContext, setContext } from "svelte";

// What the editor layout gives the section menus: the dialogs live there, so a menu in the Page structure or in
// the properties panel only asks for one to open.
export type SectionActions = {
  /** Opens the Save to library dialog for the top-level section at this path. */
  saveToLibrary: (path: number[]) => void;
};

const KEY = Symbol("section-actions");

export function setSectionActions(actions: SectionActions): SectionActions {
  return setContext(KEY, actions);
}

/** Undefined where nothing provides it, so the menu leaves the item out. */
export function getSectionActions(): SectionActions | undefined {
  return getContext<SectionActions | undefined>(KEY);
}
