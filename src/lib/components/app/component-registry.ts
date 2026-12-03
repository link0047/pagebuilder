import type { Component } from "svelte";
import type { ComponentDefinition, ChildConfig, SectionConfig } from "./defineComponent";

import { findDefinitionProblems } from "./defineComponent";
import { componentDefinitions } from "./definitions";

export type {
  PartialComponentNode,
  ChildOption,
  ChildConfig,
  SectionConfig,
} from "./defineComponent";

// Everything below is derived from the definitions in ./definitions. To add or
// change a component, edit its `*.definition.ts` file. This file has no
// per-component code.

const definitions: readonly ComponentDefinition[] = componentDefinitions;

if (import.meta.env?.DEV) {
  const problems = findDefinitionProblems(definitions);
  if (problems.length > 0) {
    console.error(`Component definitions are inconsistent:\n- ${problems.join("\n- ")}`);
  }
}

const byName = new Map(definitions.map((definition) => [definition.name, definition]));

export function getComponentDefinition(name: string): ComponentDefinition | undefined {
  return byName.get(name);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const componentRegistry: Record<string, Component<any, any, any>> = Object.fromEntries(
  definitions.map((definition) => [definition.name, definition.component])
);

/**
 * What the Add section picker shows beyond SectionConfig. Set these in a definition's
 * `section` block. Add them to SectionConfig in defineComponent.ts and this type can go.
 */
export type SectionPickerInfo = {
  description?: string;
  /** ISO date the section shipped. The picker shows New for 60 days after it. */
  addedOn?: string;
  /** Decorative preview from ./section-thumbnails. */
  thumbnail?: Component;
};

export type SectionEntry = SectionConfig & SectionPickerInfo;

/** Menu order follows the order of the definitions list. */
export const sectionConfigs: SectionEntry[] = definitions.flatMap((definition) =>
  definition.section ? [{ name: definition.name, ...definition.section }] : []
);

if (import.meta.env?.DEV) {
  const incomplete = sectionConfigs
    .filter((section) => !section.disabled && (!section.description || !section.thumbnail))
    .map((section) => `${section.name} is missing ${[!section.description && "a description", !section.thumbnail && "a thumbnail"].filter(Boolean).join(" and ")}`);
  if (incomplete.length > 0) {
    console.warn(`Add section picker is missing details (set them in the definition's section block):\n- ${incomplete.join("\n- ")}`);
  }
}

/**
 * The icon the page structure shows beside a component. A component that an "Add" menu can create
 * uses the icon from that menu option; the top-level sections below have no such menu, so they are
 * listed here. A component with neither shows no icon.
 */
const sectionIcons: Record<string, string> = {
  Hero: "image",
  EditorialBlock: "layout",
  CollectionBlock: "carousel",
  RecommendationBlock: "carousel",
  FeaturedCategories: "layout",
  CategoryNav: "layout",
  HeadingAndText: "heading",
};

export const componentIcons: Record<string, string> = {
  ...sectionIcons,
  ...Object.fromEntries(
    definitions.flatMap((definition) =>
      (definition.addChildren?.options ?? []).flatMap((option) =>
        option.icon ? [[option.childName, option.icon]] : []
      )
    )
  ),
};

// The fixed type name shown under the title in the properties panel. The title is the name the user gave the
// section, so this is what tells them what kind of section it is. Names missing here are made readable
// automatically (EditorialBlock becomes "Editorial block").
const TYPE_LABELS: Record<string, string> = {
  Hero: "Hero banner",
};

export function componentTypeLabel(name: string): string {
  const custom = TYPE_LABELS[name];
  if (custom) return custom;

  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const childConfigs: Record<string, ChildConfig> = Object.fromEntries(
  definitions.flatMap((definition) =>
    definition.addChildren ? [[definition.name, definition.addChildren]] : []
  )
);
