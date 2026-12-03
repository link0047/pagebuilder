import type { BrandId } from "#lib/types/builds.types.ts";

/** The corner shape a new card gets for each brand. Spencer's is squared, Spirit is rounded. */
export const CARD_SHAPE_BY_BRAND: Record<BrandId, "squared" | "rounded"> = {
  spencers: "squared",
  spirit: "rounded",
};

/** The chip shape a new category nav gets for each brand. Spirit is pill, Spencer's is rounded. */
export const CATEGORY_NAV_SHAPE_BY_BRAND: Record<BrandId, "pill" | "rounded"> = {
  spencers: "rounded",
  spirit: "pill",
};

/** Components whose Shape setting is the card shape. */
const CARD_NAMES: ReadonlySet<string> = new Set(["CollectionBlockCard", "CollectionBlockProductCard", "EditorialCard"]);

type NodeLike = {
  name?: string;
  props?: Record<string, any>;
  children?: unknown[];
};

/**
 * A copy of a new component, and of its starting children, with the brand's defaults filled in. Today that is
 * the card shape, and the chip shape of a category nav. A shape the definition already sets is left alone.
 *
 * The shape is written into the new component, so it stays when the build's brand is changed later, and a
 * card saved before this existed (no shape) keeps drawing as it always did.
 */
export function withBrandDefaults<T extends NodeLike>(node: T, brand: BrandId): T {
  const props =
    node.name && CARD_NAMES.has(node.name) && node.props?.shape === undefined
      ? { ...node.props, shape: CARD_SHAPE_BY_BRAND[brand] }
      : node.name === "CategoryNav" && node.props?.shape === undefined
        ? { ...node.props, shape: CATEGORY_NAV_SHAPE_BY_BRAND[brand] }
        : node.props;

  const children = node.children?.map((child) =>
    child && typeof child === "object" && "name" in child ? withBrandDefaults(child as NodeLike, brand) : child
  );

  return { ...node, ...(props ? { props } : {}), ...(children ? { children } : {}) };
}
