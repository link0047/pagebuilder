import type { Component } from "svelte";
import type { ComponentNode, ComponentMeta } from "#lib/components/page-tree.types.ts";
import type { ComponentSchema } from "./control-schema.ts";
import type { PageType } from "#lib/types/builds.types.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PartialComponentNode = {
  id?: string;
  type: "component";
  name: string;
  props: ComponentNode["props"];
  data: ComponentNode["data"];
  meta?: Partial<ComponentMeta>;
  children?: PartialComponentNode[];
};

export type ChildOption = {
  label: string;
  /** Sprite id of the icon shown in the add menu, e.g. "text". */
  icon?: string;
  /** One line under the label in the add menu. */
  description?: string;
  childName: string;
  defaultProps: ComponentNode["props"];
  defaultMeta: Partial<ComponentMeta>;
  defaultChildren?: PartialComponentNode[];
};

export type ChildConfig = {
  label: string;
  options: ChildOption[];
};

export type SectionConfig = {
  label: string;
  name: string;
  disabled?: boolean;
  defaultProps: ComponentNode["props"];
  defaultData?: ComponentNode["data"];
  defaultMeta?: Partial<ComponentMeta>;
  defaultChildren?: PartialComponentNode[];
  /** What the Add section picker shows under the name. */
  description?: string;
  /** The kinds of build this can be added to. Missing means all of them. */
  pageTypes?: readonly PageType[];
  /** ISO date the section shipped. The picker shows New for 60 days after it. */
  addedOn?: string;
  /** Decorative preview from ./section-thumbnails. */
  thumbnail?: Component;
};

/**
 * Everything the builder knows about one component, in one place. The registry,
 * the properties-panel schemas, the "Add" menus and the `ComponentName` type
 * are all derived from a list of these.
 */
export type ComponentDefinition<N extends string = string> = {
  name: N;
  /** The Svelte component the preview renders. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any, any, any>;
  /** Controls shown in the properties panel. Omit for components with none. */
  schema?: ComponentSchema;
  /** What the "Add" menu on this component offers as children. */
  addChildren?: ChildConfig;
  /** Lists the component in the top-level "Add section" menu. `name` is filled in. */
  section?: Omit<SectionConfig, "name">;
  /** Runs on a new node before it is inserted, e.g. to generate an id. */
  onCreate?: (node: ComponentNode) => void;
};

/** Identity function. It exists so `name` keeps its literal type. */
export function defineComponent<const N extends string>(
  definition: ComponentDefinition<N>
): ComponentDefinition<N> {
  return definition;
}

// ---------------------------------------------------------------------------
// Consistency checks
// ---------------------------------------------------------------------------

/**
 * Returns a description of every problem found: duplicate names, and child
 * options or default children that name a component that isn't defined.
 * Empty when everything is consistent.
 */
export function findDefinitionProblems(definitions: readonly ComponentDefinition[]): string[] {
  const problems: string[] = [];
  const names = new Set<string>();

  for (const definition of definitions) {
    if (names.has(definition.name)) problems.push(`Duplicate component name "${definition.name}".`);
    names.add(definition.name);
  }

  const checkNodes = (owner: string, nodes: PartialComponentNode[] | undefined) => {
    for (const node of nodes ?? []) {
      if (!names.has(node.name)) {
        problems.push(`${owner}: default child "${node.name}" is not a defined component.`);
      }
      checkNodes(owner, node.children);
    }
  };

  for (const definition of definitions) {
    for (const option of definition.addChildren?.options ?? []) {
      if (!names.has(option.childName)) {
        problems.push(`${definition.name}: add-child option "${option.label}" names unknown component "${option.childName}".`);
      }
      checkNodes(`${definition.name} / ${option.label}`, option.defaultChildren);
    }
    checkNodes(`${definition.name} (section)`, definition.section?.defaultChildren);
  }

  return problems;
}
