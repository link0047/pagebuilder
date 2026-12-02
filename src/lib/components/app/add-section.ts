import type { getAppState } from "./app-state.svelte.ts";
import { sectionConfigs } from "./component-registry.ts";
import { withBrandDefaults } from "./brand-defaults.ts";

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
