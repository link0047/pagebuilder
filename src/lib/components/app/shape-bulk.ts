import type { ComponentNode, PageTreeNode } from "#lib/components/page-tree.types.ts";

/**
 * Changing the corner shape of every card or every button on the page at once (Page settings, Corners).
 * Cards are the three card components. Buttons are the call to action components, which share one shape setting.
 */
export type ShapeKind = "cards" | "buttons";

type KindInfo = {
  /** Components that carry the shape. */
  components: ReadonlySet<string>;
  /** The shapes the author can choose, which are the values the Shape controls write. */
  shapes: readonly string[];
  /** What a component with no stored shape looks like. */
  fallback: string;
};

export const SHAPE_KINDS: Record<ShapeKind, KindInfo> = {
  cards: {
    components: new Set(["CollectionBlockCard", "CollectionBlockProductCard", "EditorialCard"]),
    shapes: ["squared", "rounded", "curved"],
    fallback: "rounded",
  },
  buttons: {
    components: new Set(["CTAButton", "Link"]),
    shapes: ["default", "pill"],
    fallback: "pill",
  },
};

/** The shape a component draws with, whether or not one is stored. */
export function effectiveShape(node: ComponentNode, kind: ShapeKind): string {
  const stored = node.props?.shape;
  return typeof stored === "string" && stored ? stored : SHAPE_KINDS[kind].fallback;
}

export type ShapeCounts = {
  /** Every card or button on the page. */
  total: number;
  /** How many would change to the chosen shape. */
  change: number;
  /** Locked ones. They are never changed, so they are left out of `change`. */
  locked: number;
};

/** Walks the page and gives back the nodes of one kind, and the same for every nested one. */
function collect(nodes: PageTreeNode[] | undefined, kind: ShapeKind, found: ComponentNode[]): ComponentNode[] {
  for (const node of nodes ?? []) {
    if (node.type === "component" && SHAPE_KINDS[kind].components.has(node.name)) found.push(node);
    collect(node.children, kind, found);
  }
  return found;
}

/** The components that would change to `shape`: not locked, and not already that shape. */
export function nodesToChange(root: { children?: PageTreeNode[] }, kind: ShapeKind, shape: string): ComponentNode[] {
  if (!SHAPE_KINDS[kind].shapes.includes(shape)) return [];
  return collect(root.children, kind, []).filter((node) => !node.meta?.locked && effectiveShape(node, kind) !== shape);
}

export function shapeCounts(root: { children?: PageTreeNode[] }, kind: ShapeKind, shape: string): ShapeCounts {
  const all = collect(root.children, kind, []);
  return {
    total: all.length,
    change: nodesToChange(root, kind, shape).length,
    locked: all.filter((node) => node.meta?.locked).length,
  };
}
