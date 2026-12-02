import type { getAppState } from "./app-state.svelte.ts";
import { sectionConfigs } from "./component-registry.ts";
import { withBrandDefaults } from "./brand-defaults.ts";
import type { PartialComponentNode } from "./component-registry.ts";
import { getSavedSection } from "#lib/api/saved-sections.remote.ts";

/**
 * Adds a new section of the named kind at `index` among the page's top-level sections, and selects it so its
 * properties open. Returns false when the section is unknown, not available yet, or the page can't change.
 * Shared by the Add section panel and the popover opened from the preview's plus buttons.
 */
export function addSection(appState: ReturnType<typeof getAppState>, name: string, index: number): boolean {
  const config = sectionConfigs.find((section) => section.name === name);
  if (!config || config.disabled) return false;

  const inserted = appState.insertComponent(
    withBrandDefaults(
      {
        type: "component",
        name: config.name,
        props: config.defaultProps,
        data: config.defaultData ?? {},
        meta: { label: config.label, ...config.defaultMeta },
        children: config.defaultChildren,
      },
      appState.brand
    ),
    [],
    index
  );
  if (!inserted) return false;

  appState.selectComponent([index]);
  return true;
}

/**
 * Adds a copy of a saved section at `index`, the same way the Library page's Insert into build does: the copy
 * is stamped with where it came from (only so the library can list the builds that used it) and is an ordinary
 * section after that. Returns false, with a message in the status line, when it can't be added.
 */
export async function addSavedSection(
  appState: ReturnType<typeof getAppState>,
  id: string,
  index: number
): Promise<boolean> {
  if (appState.isReadOnly) return false;

  let section;
  try {
    section = await getSavedSection({ id });
  } catch (error) {
    console.error("Failed to load the saved section:", error);
    appState.setStatusMessage("Couldn't load that saved section. Try again.");
    return false;
  }

  const content = structuredClone(section.content) as { type?: string } | null;
  if (content?.type !== "component") {
    appState.setStatusMessage("This saved section can't be added.");
    return false;
  }

  const inserted = appState.insertComponent(
    { ...content, savedSection: { id: section.id } } as unknown as PartialComponentNode,
    [],
    index
  );
  if (!inserted) {
    appState.setStatusMessage("Couldn't add it. Try again.");
    return false;
  }

  appState.selectComponent([index]);
  return true;
}
